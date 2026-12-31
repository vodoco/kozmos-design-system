/**
 * The step an arrow key goes to, or undefined when the key is not the chart's.
 * `along` is the way the steps run: across the page, where left and right
 * follow the reading direction, or down it. Nothing is chosen at -1: the first
 * key goes to an end.
 */
export function stepForKey(
  key: string,
  at: number,
  steps: number,
  { along, rtl = false }: { along: "across" | "down"; rtl?: boolean },
): number | undefined {
  if (steps === 0) return undefined;
  if (key === "Home") return 0;
  if (key === "End") return steps - 1;
  const [back, on] =
    along === "down"
      ? ["ArrowUp", "ArrowDown"]
      : rtl
        ? ["ArrowRight", "ArrowLeft"]
        : ["ArrowLeft", "ArrowRight"];
  if (key === on) return at < 0 ? 0 : Math.min(steps - 1, at + 1);
  if (key === back) return at < 0 ? steps - 1 : Math.max(0, at - 1);
  return undefined;
}
