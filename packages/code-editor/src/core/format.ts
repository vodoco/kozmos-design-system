import { checkJson } from "./check";
import { tokenise } from "./tokens";

/** Brackets in brackets past this many are set no deeper, or a text of brackets alone would grow with its square. */
const DEEPEST = 100;
const DEPTH = Array.from({ length: DEEPEST + 1 }, (_, deep) =>
  "  ".repeat(deep),
);
const newLine = (deep: number) => `\n${DEPTH[Math.min(deep, DEEPEST)]}`;

/**
 * A text set out two spaces deep, piece by piece: a long number, a key that
 * comes twice and the order of keys stay as they were written. A text with an
 * error, or with nothing in it, comes back as it is.
 */
export function formatJson(text: string): string {
  if (checkJson(text)) return text;
  const tokens = tokenise(text);
  if (!tokens.length) return text;
  let set = "";
  let deep = 0;
  tokens.forEach(({ start, end }, index) => {
    const piece = text.slice(start, end);
    const next = text[tokens[index + 1]?.start];
    if (piece === "}" || piece === "]") deep -= 1;
    set += piece;
    if (piece === "{" || piece === "[") deep += 1;
    if (piece === ":") set += " ";
    else if (piece === ",") set += newLine(deep);
    else if (piece === "{" || piece === "[") {
      if (next !== "}" && next !== "]") set += newLine(deep);
    } else if (next === "}" || next === "]") set += newLine(deep - 1);
  });
  return set;
}
