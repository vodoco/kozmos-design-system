import type { ComponentPublicInstance, Ref } from "vue";

/** A box in the viewport's coordinates, as `getBoundingClientRect()` gives one. */
export interface KozmosBackdropRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** Something that says where it is when asked: a virtual element. */
export interface KozmosBackdropVirtualElement {
  getBoundingClientRect(): KozmosBackdropRect;
}

/**
 * One thing to light: an element, a component (a template ref on a
 * KozmosButton lights its element), a Vue `ref()` of either, React's
 * `{ current }` ref object, a virtual element, or a rect.
 */
export type KozmosBackdropTargetItem =
  | Element
  | ComponentPublicInstance
  | Ref<Element | ComponentPublicInstance | null | undefined>
  | { current: Element | null }
  | KozmosBackdropVirtualElement
  | KozmosBackdropRect
  | null
  | undefined;

/** What to light: one thing, or a list lit as the one box round them all. */
export type KozmosBackdropTarget =
  | KozmosBackdropTargetItem
  | readonly KozmosBackdropTargetItem[];
