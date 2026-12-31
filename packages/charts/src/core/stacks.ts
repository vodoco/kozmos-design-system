import { PART_GAP } from "./bands";

export interface StackPart {
  id: string;
  /** Where the part starts and ends on the value axis; `from` is nearer zero. */
  from: number;
  to: number;
  /** The last part on its side of zero: the one with the rounded end. */
  end: boolean;
}

/**
 * One bar in parts, in the order of `ids`. Values over zero go one way from it
 * and values under it the other, so neither hides the other. A part that is
 * zero, missing or not a number is left out.
 */
export function stack(
  ids: readonly string[],
  values: Readonly<Record<string, number | null | undefined>>,
): StackPart[] {
  let over = 0;
  let under = 0;
  const parts: StackPart[] = [];
  for (const id of ids) {
    const value = values[id];
    if (typeof value !== "number" || !Number.isFinite(value) || value === 0)
      continue;
    const from = value > 0 ? over : under;
    const to = from + value;
    if (value > 0) over = to;
    else under = to;
    parts.push({ id, from, to, end: false });
  }
  for (const side of [1, -1]) {
    const last = parts.filter((part) => (part.to - part.from) * side > 0).pop();
    if (last) last.end = true;
  }
  return parts;
}

/** Both ends of a bar in parts, for its axis. */
export function stackEnds(parts: readonly StackPart[]): [number, number] {
  return [
    Math.min(0, ...parts.map((part) => part.to)),
    Math.max(0, ...parts.map((part) => part.to)),
  ];
}

export interface DrawnPart extends StackPart {
  /** Its nearer end to the start of the length, and how long it is drawn. */
  start: number;
  length: number;
}

/**
 * The parts as lengths, `place` turning a value into its place. Each gives up
 * the gap at the end that touches the next one, and one too small to see is
 * drawn 1 long.
 */
export function drawnParts(
  parts: readonly StackPart[],
  place: (value: number) => number,
): DrawnPart[] {
  return parts.map((part) => {
    const near = place(part.from);
    const far = place(part.to);
    const length = Math.max(
      1,
      Math.abs(far - near) - (part.end ? 0 : PART_GAP),
    );
    return { ...part, start: far < near ? near - length : near, length };
  });
}
