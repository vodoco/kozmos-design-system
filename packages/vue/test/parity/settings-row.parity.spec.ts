// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import * as KozmosReact from "@kozmos-ds/react";
import { createApp, h, nextTick, ref, type App } from "vue";
import {
  KozmosInput,
  KozmosList,
  KozmosSettingsRow,
  KozmosSwitch,
  KozmosThemeProvider,
} from "../../src/index";
import { normalizeHtml } from "./normalize-html";
import { STEPS_TIMEOUT } from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element, slotted } from "./slotted";

/**
 * SettingsRow's stories, drawn by hand in React's (a List of rows, each
 * with its control), drawn in both: Default, SdkConfiguration and Compact.
 * Then the edges React's tests cover (SettingsRow.test.tsx): the control
 * named by the row and described by its description, state and reason,
 * one named already left so, disabled by the row, the reset only while
 * overridden, listened for and enabled, and an app's id and class. Then,
 * mounted: a reset hands focus to the control, then emits `reset` as
 * React's onReset is called, and goes as the row turns inherited; a control
 * drawn as several nodes is named where it is drawn, and enabled again
 * only by the row.
 */
const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const both = (tree: Drawn) => renderBoth(inTheme(tree));
const NODES = ["label", "description", "disabledReason"];
const row = (props: Record<string, unknown>, control?: Drawn): Drawn => {
  const plain: Record<string, unknown> = {};
  const slots: Record<string, (Drawn | string)[]> = {};
  for (const [key, value] of Object.entries(props))
    if (NODES.includes(key)) slots[key] = [String(value)];
    else plain[key] = value;
  if (control) slots.control = [control];
  const { className, ...rest } = plain;
  return slotted(
    KozmosReact.SettingsRow,
    KozmosSettingsRow,
    plain,
    slots,
    className === undefined ? rest : { ...rest, class: className },
  );
};
const aSwitch = (props: Record<string, unknown> = {}): Drawn => ({
  react: KozmosReact.Switch,
  vue: KozmosSwitch,
  props,
});
const list = (rows: Drawn[], props: Record<string, unknown> = {}): Drawn => ({
  react: KozmosReact.List,
  vue: KozmosList,
  props: { style: { maxInlineSize: 640 }, ...props },
  vueProps: { style: { maxInlineSize: "640px" }, ...props },
  children: rows,
});
const noop = () => {};

describe("KozmosSettingsRow draws what React's SettingsRow draws", () => {
  it("Default: draws what React's story draws", async () => {
    const { react, vue } = await both(
      list([
        row(
          {
            label: "Show the floor selector",
            description: "Lets visitors change levels on the map.",
            state: "inherited",
          },
          aSwitch({ checked: true }),
        ),
      ]),
    );
    expect(react).toContain('aria-labelledby="id-1"');
    expect(vue).toBe(react);
  });

  it("SdkConfiguration: draws what React's story draws", async () => {
    const { react, vue } = await both(
      list([
        row(
          {
            label: "Analytics",
            description: "Send anonymous usage events to Pointr.",
            state: "inherited",
          },
          aSwitch({ checked: true }),
        ),
        row(
          {
            label: "Show the banner",
            description: "A message above the map. Effective once published.",
            state: "overridden",
            onReset: noop,
          },
          aSwitch({ checked: true }),
        ),
        row(
          {
            label: "Location refresh (seconds)",
            description: "How often the blue dot is updated.",
            state: "inherited",
          },
          {
            react: KozmosReact.Input,
            vue: KozmosInput,
            props: {
              type: "number",
              defaultValue: 5,
              style: { inlineSize: 96 },
            },
            vueProps: {
              type: "number",
              defaultValue: 5,
              style: { inlineSize: "96px" },
            },
          },
        ),
        row(
          {
            label: "Geofencing",
            description: "Notify visitors as they enter a zone.",
            state: "overridden",
            onReset: noop,
            disabled: true,
            disabledReason: "Turn on Positioning first.",
          },
          aSwitch(),
        ),
      ]),
    );
    expect(react).toContain("Reset to default");
    expect(react).toContain("Turn on Positioning first.");
    expect(vue).toBe(react);
  });

  it("Compact: draws what React's story draws", async () => {
    const { react, vue } = await both(
      list(
        [
          row(
            {
              label: "Analytics",
              description: "Send anonymous usage events to Pointr.",
              state: "inherited",
            },
            aSwitch({ checked: true }),
          ),
          row(
            { label: "Show the banner", state: "overridden", onReset: noop },
            aSwitch({ checked: true }),
          ),
        ],
        { density: "compact" },
      ),
    );
    expect(vue).toBe(react);
  });

  it.each([
    ["a name alone", { label: "Analytics" }],
    ["inherited", { label: "Analytics", state: "inherited" }],
    [
      "overridden, with no reset listened for",
      { label: "A", state: "overridden" },
    ],
    [
      "overridden, with a reset",
      { label: "A", state: "overridden", onReset: noop },
    ],
    [
      "overridden and disabled: no reset",
      { label: "A", state: "overridden", onReset: noop, disabled: true },
    ],
    [
      "inherited, with a reset listened for: none",
      { label: "A", state: "inherited", onReset: noop },
    ],
    [
      "a reason, shown only while disabled",
      { label: "A", disabledReason: "Turn on Positioning first." },
    ],
    [
      "disabled, with its reason",
      {
        label: "A",
        disabled: true,
        disabledReason: "Turn on Positioning first.",
      },
    ],
    [
      "in the product's words",
      {
        label: "Analyse",
        state: "overridden",
        onReset: noop,
        overriddenLabel: "Geändert",
        resetLabel: "Zurücksetzen",
      },
    ],
    [
      "its own words for inherited",
      { label: "A", state: "inherited", inheritedLabel: "Geerbt" },
    ],
    [
      "an app's id, the ids' root",
      { label: "A", id: "analytics", description: "B", state: "inherited" },
    ],
    [
      "an app's class and attributes",
      { label: "A", className: "kozmos-parity", "data-test": "row" },
    ],
  ] as const)("a row: %s", async (_name, props) => {
    const { react, vue } = await both(
      list([row(props as Record<string, unknown>, aSwitch())]),
    );
    expect(vue).toBe(react);
  });

  it("keeps a control's own name and joins its description", async () => {
    const { react, vue } = await both(
      list([
        row(
          { label: "A", description: "B", state: "inherited" },
          aSwitch({ "aria-label": "Own", "aria-describedby": "note" }),
        ),
        row({ label: "C" }, aSwitch({ "aria-labelledby": "elsewhere" })),
      ]),
    );
    expect(react).toContain('aria-label="Own"');
    expect(vue).toBe(react);
  });

  it("draws no control box without a control, and its content after the rest", async () => {
    const { react, vue } = await both(
      list([
        row({ label: "A", description: "B" }),
        slotted(
          KozmosReact.SettingsRow,
          KozmosSettingsRow,
          {},
          { label: ["C"], default: [element("span", {}, ["more"])] },
        ),
      ]),
    );
    expect(vue).toBe(react);
  });
});

describe(
  "KozmosSettingsRow, mounted, as React's",
  { timeout: STEPS_TIMEOUT },
  () => {
    let reactRoot: Root | undefined;
    let vueApp: App | undefined;
    (
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true;
    afterEach(() => {
      act(() => reactRoot?.unmount());
      vueApp?.unmount();
      reactRoot = undefined;
      vueApp = undefined;
      document.body.replaceChildren();
    });
    const snapshot = (root: HTMLElement) => normalizeHtml(root.innerHTML);

    it("a reset hands focus to the control, then is heard, and goes as the row turns inherited", async () => {
      const heard = { react: [] as string[], vue: [] as string[] };
      function Owner() {
        const [state, setState] = React.useState<"inherited" | "overridden">(
          "overridden",
        );
        return React.createElement(
          KozmosReact.List,
          null,
          React.createElement(KozmosReact.SettingsRow, {
            label: "Show the banner",
            state,
            onReset: () => {
              heard.react.push(
                document.activeElement?.getAttribute("role") ?? "none",
              );
              setState("inherited");
            },
            control: React.createElement(KozmosReact.Switch, { checked: true }),
          }),
        );
      }
      const reactHost = document.body.appendChild(
        document.createElement("div"),
      );
      reactRoot = createRoot(reactHost);
      await act(async () => reactRoot!.render(React.createElement(Owner)));
      const state = ref<"inherited" | "overridden">("overridden");
      const vueHost = document.body.appendChild(document.createElement("div"));
      vueApp = createApp({
        render: () =>
          h(KozmosList, null, () => [
            h(
              KozmosSettingsRow,
              {
                state: state.value,
                onReset: () => {
                  heard.vue.push(
                    document.activeElement?.getAttribute("role") ?? "none",
                  );
                  state.value = "inherited";
                },
              },
              {
                label: () => "Show the banner",
                control: () => h(KozmosSwitch, { checked: true }),
              },
            ),
          ]),
      });
      vueApp.mount(vueHost);
      await nextTick();
      expect(snapshot(vueHost)).toBe(snapshot(reactHost));
      const reset = (root: HTMLElement) =>
        root.querySelector<HTMLButtonElement>('[data-slot="reset"]');
      await act(async () => reset(reactHost)!.click());
      const vueReset = reset(vueHost)!;
      vueReset.click();
      await nextTick();
      expect(heard.react).toEqual(["switch"]);
      expect(heard.vue).toEqual(heard.react);
      expect(reset(reactHost)).toBeNull();
      expect(reset(vueHost)).toBeNull();
      expect(vueHost.querySelector("li")!.getAttribute("data-state")).toBe(
        "inherited",
      );
      expect(snapshot(vueHost)).toBe(snapshot(reactHost));
    });

    it("names a control of several nodes where it is drawn, and disables it only while the row is", async () => {
      const disabled = { react: true, vue: ref(true) };
      let setReact: (next: boolean) => void = () => {};
      function Owner() {
        const [off, setOff] = React.useState(true);
        setReact = setOff;
        return React.createElement(KozmosReact.SettingsRow, {
          label: "Analytics",
          description: "Usage events.",
          state: "inherited",
          disabled: off,
          disabledReason: "Turn on Positioning first.",
          control: React.createElement(
            React.Fragment,
            null,
            React.createElement("input", { type: "checkbox" }),
            React.createElement("span", null, "On"),
          ),
        });
      }
      const reactHost = document.body.appendChild(document.createElement("ul"));
      reactRoot = createRoot(reactHost);
      await act(async () => reactRoot!.render(React.createElement(Owner)));
      const vueHost = document.body.appendChild(document.createElement("ul"));
      vueApp = createApp({
        render: () =>
          h(
            KozmosSettingsRow,
            {
              state: "inherited",
              disabled: disabled.vue.value,
            },
            {
              label: () => "Analytics",
              description: () => "Usage events.",
              disabledReason: () => "Turn on Positioning first.",
              control: () => [
                h("input", { type: "checkbox" }),
                h("span", "On"),
              ],
            },
          ),
      });
      vueApp.mount(vueHost);
      await nextTick();
      const box = (root: HTMLElement) =>
        root.querySelector<HTMLInputElement>("input[type=checkbox]")!;
      const read = (root: HTMLElement) => {
        const input = box(root);
        const text = (ids: string | null) =>
          (ids ?? "")
            .split(" ")
            .map((id) => root.ownerDocument.getElementById(id)?.textContent)
            .join(" | ");
        return {
          name: text(input.getAttribute("aria-labelledby")),
          described: text(input.getAttribute("aria-describedby")),
          disabled: input.disabled,
        };
      };
      expect(read(reactHost)).toEqual({
        name: "Analytics",
        described: "Usage events. | Inherited | Turn on Positioning first.",
        disabled: true,
      });
      expect(read(vueHost)).toEqual(read(reactHost));
      expect(disabled.react).toBe(true);
      await act(async () => setReact(false));
      disabled.vue.value = false;
      await nextTick();
      await nextTick();
      expect(box(reactHost).disabled).toBe(false);
      expect(box(vueHost).disabled).toBe(false);
      expect(snapshot(vueHost)).toBe(snapshot(reactHost));
    });
  },
);
