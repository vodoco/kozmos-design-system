// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { defineComponent, h, ref } from "vue";
import {
  KozmosButton,
  KozmosThemeProvider,
  KozmosUserLocationMarker,
} from "../../src/index";
import {
  body,
  e,
  mountReact,
  mountVue,
  settle,
  useOverlayPage,
} from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element } from "./slotted";

/**
 * What the stories parity check cannot draw from React's args, drawn in
 * both: React's Default turns a marker's heading with a Button, and its
 * StaticNoHeading stands the marker in a box. Then the edges React's tests
 * cover (UserLocationMarker.test.tsx): an image named by its label, the
 * halo, ring and cone (or not), the hollow dot off the level in view with
 * its own label, the compact dot, the cone's gradient its own per marker,
 * and where an app's attributes land; all under the SDK's touch density
 * (decision 89).
 */
const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const marker = (props: Record<string, unknown> = {}): Drawn => {
  const { className, ...rest } = props;
  return {
    react: KozmosReact.UserLocationMarker,
    vue: KozmosUserLocationMarker,
    props,
    vueProps: className === undefined ? rest : { ...rest, class: className },
  };
};
const both = (...children: Drawn[]) => renderBoth(inTheme(...children));

/** React's story's DynamicCompass, as each framework draws it. */
function ReactCompass() {
  const [heading, setHeading] = React.useState(45);
  return e("div", { style: { width: 300, maxWidth: "100%" } }, [
    e(
      "div",
      {
        key: "map",
        className:
          "h-[300px] bg-muted/30 border rounded-container flex items-center justify-center relative overflow-hidden",
      },
      e("div", {
        className: "absolute inset-0",
        style: {
          backgroundImage:
            "radial-gradient(var(--primitives-colors-background-200) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        },
      }),
      e(KozmosReact.UserLocationMarker, { heading, showHeading: true }),
    ),
    e(
      KozmosReact.Button,
      {
        key: "rotate",
        variant: "outline",
        onClick: () => setHeading((value) => (value + 45) % 360),
      },
      "Rotate simulated heading",
    ),
    e("p", { key: "status", role: "status" }, `Simulated heading: ${heading}°`),
  ]);
}
const VueCompass = defineComponent({
  setup() {
    const heading = ref(45);
    return () =>
      h("div", { style: { width: "300px", maxWidth: "100%" } }, [
        h(
          "div",
          {
            class:
              "h-[300px] bg-muted/30 border rounded-container flex items-center justify-center relative overflow-hidden",
          },
          [
            h("div", {
              class: "absolute inset-0",
              style: {
                backgroundImage:
                  "radial-gradient(var(--primitives-colors-background-200) 1px, transparent 1px)",
                backgroundSize: "20px 20px",
              },
            }),
            h(KozmosUserLocationMarker, {
              heading: heading.value,
              showHeading: true,
            }),
          ],
        ),
        h(
          KozmosButton,
          {
            variant: "outline",
            onClick: () => (heading.value = (heading.value + 45) % 360),
          },
          () => "Rotate simulated heading",
        ),
        h("p", { role: "status" }, `Simulated heading: ${heading.value}°`),
      ]);
  },
});

describe("KozmosUserLocationMarker draws what React's UserLocationMarker draws", () => {
  useOverlayPage();

  it("Default: draws what React's story draws, and turns as React's does", async () => {
    const click = () =>
      document.querySelector<HTMLButtonElement>("button")!.click();
    const press = async (inReact = false) => {
      if (inReact) await act(async () => click());
      else click();
      await settle();
      return body();
    };
    const react = [await mountReact(() => e(ReactCompass))];
    react.push(await press(true));
    react.push(await press(true));
    const vue = [await mountVue(() => h(VueCompass))];
    vue.push(await press());
    vue.push(await press());
    expect(react[0]).toContain("rotate(45deg)");
    expect(react[2]).toContain("rotate(135deg)");
    expect(react[2]).toContain("Simulated heading: 135°");
    expect(vue).toEqual(react);
  });

  it("StaticNoHeading: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element(
        "div",
        { className: "w-[100px] h-[100px] flex items-center justify-center" },
        [marker({ showHeading: false })],
      ),
    );
    expect(react).toContain('aria-label="User location"');
    expect(react).not.toContain("radialGradient");
    expect(vue).toBe(react);
  });

  it.each([
    ["the full marker", {}],
    ["a heading", { heading: 200 }],
    ["no heading cone", { showHeading: false }],
    ["compact", { compact: true }],
    ["off the level in view", { offFloor: true }],
    ["off the level, compact", { offFloor: true, compact: true }],
    [
      "named by the product",
      { label: "Ihr Standort", offFloorLabel: "Ihr Standort, andere Ebene" },
    ],
    [
      "named by the product, off the level",
      {
        offFloor: true,
        label: "Ihr Standort",
        offFloorLabel: "Ihr Standort, andere Ebene",
      },
    ],
  ])("%s", async (_name, props) => {
    const { react, vue } = await both(marker(props));
    expect(react).toContain('role="img"');
    expect(react).toContain('data-kozmos-density="touch"');
    expect(vue).toBe(react);
  });

  it("keeps each marker's cone gradient its own", async () => {
    const { react, vue, raw } = await both(marker(), marker({ heading: 90 }));
    const ids = (html: string) =>
      [...html.matchAll(/<radialGradient[^>]*id="([^"]+)"/g)].map(
        ([, id]) => id,
      );
    expect(new Set(ids(raw.vue)).size).toBe(2);
    expect(raw.vue).toContain(`url(#${ids(raw.vue)[0]})`);
    expect(vue).toBe(react);
  });

  it("puts an app's attributes, class and style on the marker", async () => {
    const { react, vue } = await both(
      marker({
        id: "kozmos-parity",
        className: "kozmos-parity",
        "data-parity": "",
        title: "You",
      }),
    );
    expect(react).toContain('title="You"');
    expect(vue).toBe(react);
  });
});
