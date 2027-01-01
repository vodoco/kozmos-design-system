/**
 * A chart's elements, told once and drawn by React and by Vue. Styles are in
 * `style.css`: here is only what is reckoned.
 */
export interface Element {
  tag: string;
  class?: string;
  /** Custom properties and lengths. */
  style?: Readonly<Record<string, string>>;
  attrs?: Readonly<Record<string, string | number | undefined>>;
  /** What the framework hands back the element of, or listens on. */
  part?: "control" | "numbers" | "names" | "total" | "table";
  children?: readonly Child[];
}

/** What an app put there itself. */
export interface Slot {
  slot: string;
}

export type Child = Element | Slot | string | undefined;

/**
 * An amount, in its own reading direction: in a right-to-left page the sign of
 * "-8" would else stand after it.
 */
export const amount = (words: string, className?: string): Element => ({
  tag: "bdi",
  class: className,
  children: [words],
});

export const px = (length: number) => `${Math.round(length * 100) / 100 + 0}px`;
