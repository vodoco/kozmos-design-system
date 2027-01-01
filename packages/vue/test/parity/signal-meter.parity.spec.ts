// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { h } from "vue";
import { KozmosSignalMeter, KozmosThemeProvider } from "../../src/index";
import { FRAMEWORKS, mountIn } from "./in-each";
import { e, useOverlayPage } from "./overlays";
import { renderBoth, type Drawn } from "./render";

/**
 * SignalMeter (GAP-242) drawn in both, as its stories draw it: Default, Tones
 * and Walking put a meter or several in a column, with a heading and a button
 * of the app's. Then mounted, its readings changing as a radio's do: one
 * meter, whose value is the app's words, and nothing live.
 */
type Props = Record<string, unknown>;
const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const meter = (props: Props): Drawn => ({
  react: KozmosReact.SignalMeter,
  vue: KozmosSignalMeter,
  props: { label: "Signal strength", value: 78, ...props },
});
const strong = {
  tone: "success",
  reading: "−58 dBm",
  description: "Strong · about 2 m away",
  valueText: "strong, about 2 metres",
};

describe("SignalMeter", () => {
  it.each<[string, Props[]]>([
    ["Default", [strong]],
    [
      "Tones",
      [
        strong,
        { tone: "alert", reading: "−76 dBm", description: "Fair", value: 41 },
        { tone: "danger", reading: "−92 dBm", description: "Weak", value: 12 },
        { description: "Not heard yet", value: 0 },
      ],
    ],
    ["Walking, its first step", [{ ...strong, valueText: undefined }]],
    ["nothing but its bar", [{}]],
    ["its reading as its words", [{ reading: "−58 dBm" }]],
    [
      "an empty line, then its reading",
      [{ reading: "−58 dBm", description: "" }],
    ],
    ["a value over 100", [{ value: 140 }]],
    ["a value under 0", [{ value: -4 }]],
    ["what is not a number", [{ value: Number.NaN }]],
    ["a tone it does not know", [{ tone: "loud", value: 50 }]],
  ])("draws %s the same", async (_, meters) => {
    const { react, vue } = await renderBoth(inTheme(...meters.map(meter)));
    expect(react.match(/role="meter"/g)).toHaveLength(meters.length);
    expect(vue).toBe(react);
  });

  it("puts an app's class, style and attributes on the meter", async () => {
    const own = { "data-beacon": "7", id: "here" };
    const { react, vue } = await renderBoth({
      ...meter({ ...strong, ...own, className: "mine", style: { width: 200 } }),
      vueProps: {
        label: "Signal strength",
        value: 78,
        ...strong,
        ...own,
        class: "mine",
        style: "width: 200px",
      },
    });
    expect(react).toMatch(/class="[^"]*\bmine\b[^"]*"/);
    expect(vue).toBe(react);
  });
});

describe.each(FRAMEWORKS)("SignalMeter's changes, in %s", (framework) => {
  useOverlayPage();

  it("moves its value, its words and its bar, and tells nobody", async () => {
    const each = await mountIn<{ value: number; reading: string }>(
      framework,
      {
        react: (props) =>
          e(KozmosReact.SignalMeter, { label: "Signal strength", ...props }),
        vue: (props) =>
          h(KozmosSignalMeter, { label: "Signal strength", ...props }),
      },
      { value: 20, reading: "−80 dBm" },
    );
    const meters = () => document.querySelectorAll<HTMLElement>("[role=meter]");
    for (const value of [21, 34, 59])
      await each.set({ value, reading: `−${100 - value} dBm` });
    expect(meters()).toHaveLength(1);
    const [now] = meters();
    expect(now.getAttribute("aria-valuenow")).toBe("59");
    expect(now.getAttribute("aria-valuetext")).toBe("−41 dBm");
    expect(
      now.querySelector<HTMLElement>(".kozmos-progress-bar > *")!.style.width,
    ).toBe("59%");
    expect(
      now.parentElement!.querySelector("[aria-live], [role=status]"),
    ).toBeNull();
  });
});
