import { describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import {
  KozmosCheckbox,
  KozmosInput,
  KozmosNumberInput,
  KozmosPasswordInput,
  KozmosRadioGroup,
  KozmosRadioGroupItem,
  KozmosSearch,
  KozmosSwitch,
  KozmosTextarea,
  KozmosThemeProvider,
} from "../../src/index";
import { renderBoth, type Drawn } from "./render";

/**
 * Decision 265 (GAP-469): a form control that draws its own label draws
 * FieldWrapper's required mark beside it when `required` is set: the text
 * fields and RadioGroup through their FieldWrapper, Checkbox and Switch
 * beside their own label, with a description or without. Each is drawn in
 * both, required and not, and the mark is React's, hidden.
 */
const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const part = (
  react: Drawn["react"],
  vue: Drawn["vue"],
  props: Record<string, unknown>,
  children?: Drawn[],
): Drawn => ({ react, vue, props, children });

const parts: [string, (props: Record<string, unknown>) => Drawn][] = [
  ["Input", (p) => part(KozmosReact.Input, KozmosInput, p)],
  ["Search", (p) => part(KozmosReact.Search, KozmosSearch, p)],
  ["Textarea", (p) => part(KozmosReact.Textarea, KozmosTextarea, p)],
  [
    "PasswordInput",
    (p) => part(KozmosReact.PasswordInput, KozmosPasswordInput, p),
  ],
  ["NumberInput", (p) => part(KozmosReact.NumberInput, KozmosNumberInput, p)],
  [
    "RadioGroup",
    (p) =>
      part(KozmosReact.RadioGroup, KozmosRadioGroup, p, [
        part(KozmosReact.RadioGroupItem, KozmosRadioGroupItem, {
          value: "1",
          label: "Level 1",
        }),
      ]),
  ],
  ["Checkbox", (p) => part(KozmosReact.Checkbox, KozmosCheckbox, p)],
  [
    "Checkbox, described",
    (p) =>
      part(KozmosReact.Checkbox, KozmosCheckbox, {
        description: "Shown on the map",
        ...p,
      }),
  ],
  ["Switch", (p) => part(KozmosReact.Switch, KozmosSwitch, p)],
  [
    "Switch, described",
    (p) =>
      part(KozmosReact.Switch, KozmosSwitch, {
        description: "Shown on the map",
        ...p,
      }),
  ],
];

/** The label's words, then the mark, hidden, as the normalised render draws them. */
const LABEL_THEN_MARK =
  /"Level"\s*<span aria-hidden="true" class="kozmos-reset kozmos-field-required" data-slot="required-mark">\s*"\*"/;

describe("the required mark beside a control's own label (decision 265)", () => {
  it.each(parts)("%s, required, draws React's mark", async (_name, draw) => {
    const { react, vue } = await renderBoth(
      inTheme(draw({ label: "Level", required: true })),
    );
    expect(react.split('data-slot="required-mark"')).toHaveLength(2);
    expect(react).toMatch(LABEL_THEN_MARK);
    expect(vue).toBe(react);
  });

  it.each(parts)("%s, not required, draws none", async (_name, draw) => {
    const { react, vue } = await renderBoth(
      inTheme(draw({ label: "Level", required: false })),
    );
    expect(react).not.toContain('data-slot="required-mark"');
    expect(vue).toBe(react);
  });
});
