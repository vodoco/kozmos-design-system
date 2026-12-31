// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import type {
  DirectionKind,
  InstructionPart,
} from "@kozmos-ds/product-contracts";
import { h, type VNode } from "vue";
import { KozmosDirectionIcon, KozmosDirectionStep } from "../../src/index";
import { e, serverBoth } from "./overlays";

/**
 * What the stories parity check cannot draw from React's args: the symbol of
 * every direction the contract names, on its own (KozmosDirectionIcon, as
 * GlyphAtlas draws them) and in a step (as Transitions does), and what
 * React's tests ask of both (DirectionStep.test.tsx and
 * InstructionParts.test.tsx): the metrics joined only where given, an
 * instruction in parts with each part's emphasis and language, and nothing
 * for a direction the part does not know.
 */
type Props = Record<string, unknown>;

const reactStep = (props: Props) =>
  e(KozmosReact.DirectionStep, props as never);
const vueStep = (props: Props): VNode => h(KozmosDirectionStep, props as never);
const step = (props: Props) =>
  serverBoth(reactStep(props), () => vueStep(props));
const icon = (type: string, className?: string) =>
  serverBoth(
    e(KozmosReact.DirectionIcon, { type: type as DirectionKind, className }),
    () =>
      h(KozmosDirectionIcon, { type: type as DirectionKind, class: className }),
  );

/** One word order each for German, Japanese and Arabic, as React's tests give them. */
const PARTS: Record<string, readonly InstructionPart[]> = {
  German: [
    { text: "Biegen Sie bei " },
    { text: "Marlow Pharmacy", lang: "en" },
    { text: " auf der linken Seite", role: "secondary" },
    { text: " rechts ab" },
  ],
  Japanese: [
    { text: "左側の", role: "secondary" },
    { text: "Bean & Leaf Café", lang: "en" },
    { text: "で右折してください" },
  ],
  Arabic: [
    { text: "عند " },
    { text: "Lumen Books", lang: "en" },
    { text: " على يسارك", role: "secondary" },
    { text: " انعطف يميناً" },
  ],
};

describe("KozmosDirectionIcon draws what React's DirectionIcon draws", () => {
  it("has every direction the contract names to draw", () => {
    expect(KozmosReact.DIRECTION_TYPES.length).toBe(19);
  });

  it.each([...KozmosReact.DIRECTION_TYPES])(
    "%s: its symbol, silent to assistive technology, with a class of the product's",
    async (type) => {
      for (const className of [undefined, "h-8 w-8"]) {
        const { react, vue } = await icon(type, className);
        expect(react).toContain("<svg");
        expect(react).toContain('aria-hidden="true"');
        if (className) expect(react).toContain("h-8");
        expect(vue).toBe(react);
      }
    },
  );

  it.each(["teleport", "toString", "constructor"])(
    "draws nothing for %s, a direction it does not know",
    async (type) => {
      const { react, vue } = await icon(type);
      expect(vue).not.toContain("<svg");
      expect(vue).toBe(react);
    },
  );
});

describe("KozmosDirectionStep draws what React's DirectionStep draws", () => {
  it.each([...KozmosReact.DIRECTION_TYPES])("%s in a step", async (type) => {
    const { react, vue } = await step({ type, instruction: type });
    expect(react).toContain("<svg");
    expect(vue).toBe(react);
  });

  it.each([
    [undefined, "2 min", "2 min"],
    ["50 m", undefined, "50 m"],
    ["50 m", "2 min", "50 m • 2 min"],
    ["", "0 min", "0 min"],
    [undefined, undefined, undefined],
  ])(
    "joins only the metrics it is given (%s, %s)",
    async (distance, duration, words) => {
      const { react, vue } = await step({
        type: "left",
        instruction: "Turn left",
        distance,
        duration,
      });
      if (words) expect(react).toContain(words);
      else expect(react).not.toContain("•");
      expect(vue).toBe(react);
    },
  );

  it.each(Object.entries(PARTS))(
    "keeps the word order, emphasis and languages of an instruction in %s parts",
    async (_, instruction) => {
      const { react, vue } = await step({ type: "right", instruction });
      expect(react).toContain('lang="en"');
      expect(react).toContain("kozmos-muted-text");
      expect(vue).toBe(react);
    },
  );

  it("keeps a class and the attributes of the product's on the step", async () => {
    const { react, vue } = await serverBoth(
      reactStep({
        type: "left",
        instruction: "Turn left",
        className: "mt-4",
        lang: "de",
        "aria-current": "step",
      }),
      () =>
        vueStep({
          type: "left",
          instruction: "Turn left",
          class: "mt-4",
          lang: "de",
          "aria-current": "step",
        }),
    );
    expect(react).toMatch(/class="[^"]*mt-4/);
    expect(vue).toBe(react);
  });
});
