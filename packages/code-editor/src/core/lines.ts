/** A line break as a `<textarea>` keeps it. */
export const plain = (text: string) => text.replace(/\r\n?/g, "\n");

/** Where each line starts. A text always has one line, and one more for each break. */
export function lineStarts(text: string): number[] {
  const starts = [0];
  for (let at = text.indexOf("\n"); at >= 0; at = text.indexOf("\n", at + 1))
    starts.push(at + 1);
  return starts;
}

/** Lines are drawn so many to a block, so a letter typed in one lays out that one again. */
export const BLOCK = 50;

/** The text in blocks of lines, each ending with a break: one that ends a box takes no room. */
export const textBlocks = (text: string, starts: readonly number[]) =>
  Array.from({ length: Math.ceil(starts.length / BLOCK) }, (_, block) => {
    const next = starts[(block + 1) * BLOCK];
    return next === undefined
      ? `${text.slice(starts[block * BLOCK])}\n`
      : text.slice(starts[block * BLOCK], next);
  });

/** The lines' numbers, in the same blocks. */
export const numberBlocks = (lines: number) =>
  Array.from({ length: Math.ceil(lines / BLOCK) }, (_, block) =>
    Array.from(
      { length: Math.min(BLOCK, lines - block * BLOCK) },
      (_, line) => `${block * BLOCK + line + 1}\n`,
    ).join(""),
  );
