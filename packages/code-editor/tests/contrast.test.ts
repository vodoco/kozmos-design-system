import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const read = (path: string) =>
  readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
const own = read("../src/style.css");
const kozmos = read("../../styles/dist/style.css");

/** The stylesheet's custom properties, as each theme has them. */
function theme(name: "light" | "dark") {
  const values = new Map<string, string>();
  const sheets = ["[data-kozmos-root]"];
  if (name === "dark") sheets.push("[data-kozmos-root][data-theme=dark]");
  const plain = (own + kozmos).replace(/\/\*.*?\*\//gs, "").replace(/"/g, "");
  for (const [, selector, body] of plain.matchAll(/([^{}]+)\{([^{}]*)\}/g))
    if (selector.split(",").some((one) => sheets.includes(one.trim())))
      for (const [, key, value] of body.matchAll(/(--[\w-]+):([^;]+)/g))
        values.set(key, value.trim());
  const colour = (value: string): string => {
    const named = /^var\((--[\w-]+)/.exec(value);
    if (!named) return value;
    const next = values.get(named[1]);
    if (!next) throw new Error(`${named[1]} is no token`);
    return colour(next);
  };
  return colour;
}

const light = (hex: string) => {
  const full = hex.length === 4 ? hex.replace(/\w/g, "$&$&") : hex;
  const [r, g, b] = [1, 3, 5].map((at) => {
    const part = parseInt(full.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (one: string, other: string) => {
  const [low, high] = [light(one), light(other)].sort((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
};

/** What a rule of the editor's own stylesheet sets. */
const set = (selector: string, property: string) => {
  const rule = own.slice(own.indexOf(`${selector} {`));
  const found = new RegExp(`[\\s{]${property}:\\s*([^;]+);`).exec(
    rule.slice(0, rule.indexOf("}")),
  );
  if (!found) throw new Error(`${selector} has no ${property}`);
  return found[1];
};

const INKS = {
  key: set("::highlight(kozmos-code-key)", "color"),
  string: set("::highlight(kozmos-code-string)", "color"),
  number: set("::highlight(kozmos-code-number)", "color"),
  literal: set("::highlight(kozmos-code-literal)", "color"),
  punctuation: set(".kozmos-code-editor-lines > [data-inks]", "color"),
  "a line's number": set(".kozmos-code-editor-box", "--kozmos-code-muted"),
};
const FILLS = {
  field: set(".kozmos-code-editor-box", "--kozmos-code-fill"),
  "read-only field": set(
    ".kozmos-code-editor-box[data-readonly]",
    "--kozmos-code-fill",
  ),
  "wrong line": set(".kozmos-code-editor-mark > div", "background-color"),
};

describe.each(["light", "dark"] as const)("in %s", (name) => {
  const colour = theme(name);
  it.each(
    Object.entries(INKS).flatMap(([ink, value]) =>
      Object.entries(FILLS).map(
        ([fill, under]) => [ink, fill, value, under] as const,
      ),
    ),
  )("%s can be read on the %s", (_, __, ink, fill) => {
    expect(contrast(colour(ink), colour(fill))).toBeGreaterThanOrEqual(4.5);
  });

  // The two next to each other that were both nearly white in dark.
  it.each(["key", "string", "number", "literal"] as const)(
    "%s is a colour, not nearly the text's own",
    (ink) => {
      const hex = colour(INKS[ink]);
      const parts = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
      expect(Math.max(...parts) - Math.min(...parts)).toBeGreaterThan(75);
    },
  );

  it("the words of an error, its number and its mark can be read", () => {
    const words = colour(set(".kozmos-code-editor-wrong", "color"));
    const fill = (at: keyof typeof FILLS) => colour(FILLS[at]);
    expect(contrast(words, fill("field"))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(words, fill("wrong line"))).toBeGreaterThanOrEqual(4.5);
    const number =
      ".kozmos-code-editor-numbers > .kozmos-code-editor-mark > div";
    expect(
      contrast(colour(set(number, "color")), fill("wrong line")),
    ).toBeGreaterThanOrEqual(4.5);
    const mark =
      ".kozmos-code-editor-numbers > .kozmos-code-editor-mark > div::before";
    expect(
      contrast(
        colour(set(mark, "color")),
        colour(set(mark, "background-color")),
      ),
    ).toBeGreaterThanOrEqual(4.5);
  });
});
