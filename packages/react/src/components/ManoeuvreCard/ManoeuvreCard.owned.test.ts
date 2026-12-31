import { readFileSync } from "node:fs";
import { dirname, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import postcss, { type AtRule, type Rule } from "postcss";
import { describe, expect, it } from "vitest";

// The card's sizes live in owned CSS, by its own width (decision 235): jsdom
// lays nothing out and runs no container query, so these read the rules.
const here = dirname(fileURLToPath(import.meta.url));
const OWNED = readFileSync(
  resolvePath(here, "../../../../styles/src/styles/owned-components.css"),
  "utf8",
);
const root = postcss.parse(OWNED);

/** The declarations of `selector`'s rule: at the top, or inside `query`. */
function declarations(selector: string, query?: string) {
  const found: Record<string, string> = {};
  root.walkRules((rule: Rule) => {
    if (!rule.selectors.includes(selector)) return;
    const parent = rule.parent as AtRule | undefined;
    const inQuery =
      parent?.type === "atrule" && parent.name === "container"
        ? parent.params
        : undefined;
    if (inQuery !== query) return;
    rule.walkDecls((decl) => {
      found[decl.prop] = decl.value;
    });
  });
  return found;
}

const LARGE = "kozmos-manoeuvre (width >= 19.4375rem)";

describe("ManoeuvreCard's owned sizes (decision 235)", () => {
  it("measures its instruction row, not the whole card, so a caller's itinerary keeps its own containers", () => {
    expect(declarations(".kozmos-manoeuvre-row").container).toBe(
      "kozmos-manoeuvre / inline-size",
    );
    expect(declarations(".kozmos-manoeuvre-card").container).toBeUndefined();
  });

  it("gives that row its width itself, since a size container is not as wide as its words", () => {
    // By a utility alone, a host without @scope drew the row 16 wide and an
    // instruction a letter to a line (GAP-582).
    expect(declarations(".kozmos-manoeuvre-row").width).toBe("100%");
  });

  it("sizes everything in rem, so it follows the reader's text size", () => {
    for (const query of [undefined, LARGE])
      for (const selector of [
        ".kozmos-manoeuvre-instruction",
        ".kozmos-manoeuvre-detail",
        ".kozmos-manoeuvre-glyph > svg",
      ])
        for (const [prop, value] of Object.entries(
          declarations(selector, query),
        ))
          expect(value, `${selector} ${prop}`).not.toMatch(/px\b|\* 1px/);
  });

  it("is compact below a 375pt phone's card: 20/25 semibold, 14/20, a 24 glyph in a 32 box", () => {
    const instruction = declarations(".kozmos-manoeuvre-instruction");
    expect(instruction["font-size"]).toBe(
      "calc(var(--primitives-typography-font-size-400) * 1rem / 16)",
    );
    expect(instruction["line-height"]).toBe("1.25");
    expect(instruction["font-weight"]).toBe("600");
    expect(declarations(".kozmos-manoeuvre-detail")).toMatchObject({
      "font-size": "0.875rem",
      "line-height": "1.25rem",
    });
    expect(declarations(".kozmos-manoeuvre-glyph").width).toBe(
      "calc(var(--primitives-layout-sizing-400) * 1rem / 16)",
    );
    expect(declarations(".kozmos-manoeuvre-glyph > svg").width).toBe(
      "calc(var(--primitives-layout-sizing-300) * 1rem / 16)",
    );
  });

  it("is large from a 375pt phone's card, 343 wide (311 inside its padding): 24/30 medium, 17/22, a 40 glyph", () => {
    expect(declarations(".kozmos-manoeuvre-instruction", LARGE)).toMatchObject({
      "font-size": "1.5rem",
      "line-height": "1.875rem",
      "font-weight": "500",
    });
    expect(declarations(".kozmos-manoeuvre-detail", LARGE)).toMatchObject({
      "font-size": "1.0625rem",
      "line-height": "1.375rem",
    });
    expect(declarations(".kozmos-manoeuvre-glyph > svg", LARGE).width).toBe(
      "calc(var(--primitives-layout-sizing-500) * 1rem / 16)",
    );
  });
});
