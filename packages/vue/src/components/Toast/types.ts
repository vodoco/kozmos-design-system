import type { VNode } from "vue";

/** toast()'s tones (GAP-167): Notice's with success, and neutral, which draws no icon. */
export type KozmosToastTone =
  | "neutral"
  | "success"
  | "info"
  | "warning"
  | "critical";

/** When a toast's close shows: while hovered or focused, or the whole time (GAP-268). */
export type KozmosToastCloseVisibility = "hover" | "always";

/** The way a toast is swiped, and leaves. */
export type KozmosToastSwipeDirection = "up" | "down" | "left" | "right";

/** A swipe on a toast, as Radix tells it: the pointer's event and how far. */
export type KozmosToastSwipeEvent = CustomEvent<{
  originalEvent: PointerEvent;
  delta: { x: number; y: number };
}>;

/** What `toast()` is given beside its title (React's ToastOptions). */
export interface KozmosToastOptions {
  /** The words under the title: text, or a VNode. */
  description?: string | VNode;
  /** Defaults to `neutral`. */
  tone?: KozmosToastTone;
  /** How a screen reader announces it: assertive for critical, polite for the rest. */
  live?: "polite" | "assertive";
  /** How long it shows, in milliseconds; `Infinity` keeps it until dismissed. */
  duration?: number;
  /** One button beside the words, which closes the toast as it runs. */
  action?: { label: string; onClick?: () => void; altText?: string };
  /** A toast already showing with this id is replaced, in its place. */
  id?: string;
  /** The `id` of the KozmosToaster that draws it. */
  toaster?: string;
  /** When its close shows; the Toaster's `close-visible` by default. */
  closeVisible?: KozmosToastCloseVisibility;
  /** Runs once when it closes, however it closes. */
  onDismiss?: () => void;
}

/** Shows a toast from anywhere; the page's KozmosToaster draws it. */
export interface KozmosToastFunction {
  /** Shows a toast; returns its id. Does nothing on the server. */
  (title: string | VNode, options?: KozmosToastOptions): string;
  /** Closes the toast with this id, or every toast when given none. */
  dismiss(id?: string): void;
}
