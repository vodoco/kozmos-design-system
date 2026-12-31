/** The way a chart's steps run on the page. */
export type StepDirection = "across" | "down" | "both";

/**
 * The step an arrow key goes to, or undefined when the key is not the chart's.
 * `along` is the way the steps run: across the page, where left and right
 * follow the reading direction, down it, or both, as round a donut whose
 * parts are listed beside it. Nothing is chosen at -1: the first
 * key goes to an end.
 */
export function stepForKey(
  key: string,
  at: number,
  steps: number,
  { along, rtl = false }: { along: StepDirection; rtl?: boolean },
): number | undefined {
  if (steps === 0) return undefined;
  if (key === "Home") return 0;
  if (key === "End") return steps - 1;
  const back: string[] = [];
  const on: string[] = [];
  if (along !== "across") {
    back.push("ArrowUp");
    on.push("ArrowDown");
  }
  if (along !== "down") {
    back.push(rtl ? "ArrowRight" : "ArrowLeft");
    on.push(rtl ? "ArrowLeft" : "ArrowRight");
  }
  if (on.includes(key)) return at < 0 ? 0 : Math.min(steps - 1, at + 1);
  if (back.includes(key)) return at < 0 ? steps - 1 : Math.max(0, at - 1);
  return undefined;
}
