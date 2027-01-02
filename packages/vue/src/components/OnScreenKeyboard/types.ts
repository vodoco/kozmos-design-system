import type { ComponentPublicInstance, Ref } from "vue";

/**
 * OnScreenKeyboard's public prop types, written out so the package's
 * declarations name nothing outside it.
 */

/**
 * The field a KozmosOnScreenKeyboard types in: an input or a textarea, a
 * component that draws one (a template ref on KozmosSearchBar), a Vue `ref()`
 * of either, or React's `{ current }` ref object.
 */
export type KozmosOnScreenKeyboardTarget =
  | Element
  | ComponentPublicInstance
  | Ref<Element | ComponentPublicInstance | null | undefined>
  | { current: Element | null }
  | null
  | undefined;

/** One alphabet's keys. */
export interface KozmosOnScreenKeyboardLayout {
  /** What `layout` and `update:layout` name it by: "de". */
  id: string;
  /** Its language in its own words, said by the key that goes to it. */
  label: string;
  /** The language of its letters, for a screen reader. Defaults to `id`. */
  lang?: string;
  /** Its letters, a row at a time, a space between two keys. Three rows. */
  rows: readonly string[];
}

/** What the keys that are not letters are called, in the page's language. */
export interface KozmosOnScreenKeyboardLabels {
  /** The keyboard's own name. */
  keyboard: string;
  delete: string;
  space: string;
  /** The key that turns to numbers and signs, and the one that turns back:
   *  what is drawn on each, and what each is called. */
  numbers: string;
  numbersName: string;
  letters: string;
  lettersName: string;
  /** The key that goes to the next alphabet, given that one's own label. */
  nextLayout: (label: string) => string;
}
