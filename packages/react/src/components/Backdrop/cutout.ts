/**
 * Backdrop's cut-out (GAP-189), React's side: what a target can be, a ref
 * among them. The cut-out itself, and the rect and virtual element a target
 * can be, are Backdrop's recipe (`recipes/backdrop.ts`), shared with Vue.
 */
import type React from "react";
import type {
  BackdropRect,
  BackdropVirtualElement,
} from "../../recipes/backdrop";

export type { BackdropRect, BackdropVirtualElement };
export { createCutout } from "../../recipes/backdrop";

/** One thing to light. */
export type BackdropTargetItem =
  | Element
  | React.RefObject<Element | null>
  | BackdropVirtualElement
  | BackdropRect
  | null
  | undefined;

/** What to light: one thing, or a list lit as the one box round them all. */
export type BackdropTarget = BackdropTargetItem | readonly BackdropTargetItem[];
