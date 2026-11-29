import type { ReactNode } from "react";
import { createToastQueue } from "../../recipes/toast";

/**
 * Notice's tones (warning, info, critical), with the success GAP-160 asks
 * of Notice, and neutral, the default, which draws no icon. A toast keeps
 * its surface, the background (GAP-58), whatever its tone: the tone is its
 * icon, in the tone's text colour.
 */
export type ToastTone = "neutral" | "success" | "info" | "warning" | "critical";

export interface ToastOptions {
  /** The words under the title. */
  description?: ReactNode;
  /** Defaults to `neutral`. */
  tone?: ToastTone;
  /**
   * How a screen reader announces it, in Notice's words. `assertive` for a
   * `critical` toast, which interrupts; `polite` for every other tone.
   */
  live?: "polite" | "assertive";
  /**
   * How long it shows, in milliseconds, from when it is drawn. Defaults to
   * the Toaster's `duration`; `Infinity` keeps it until it is dismissed.
   * Hovering or focusing the toasts pauses it.
   */
  duration?: number;
  /**
   * One button beside the words, which closes the toast as it runs.
   * `altText` says how to do the same without the toast, for a screen
   * reader, which announces it in place of the button (Radix's `altText`);
   * it defaults to `label`.
   */
  action?: { label: string; onClick?: () => void; altText?: string };
  /**
   * A toast already showing with this id is replaced, in its place, and
   * announced again: "Saving…" becomes "Saved". Its `onDismiss` is kept:
   * it still runs once, when the replacement closes.
   */
  id?: string;
  /** The `id` of the Toaster that draws it, when a page has more than one. */
  toaster?: string;
  /**
   * When its close button shows: `hover`, only while the toasts are hovered
   * or it has focus, or `always`. Defaults to the Toaster's `closeVisible`.
   */
  closeVisible?: "hover" | "always";
  /**
   * Runs once when it closes, however it closes. Being replaced is not
   * closing: a replaced toast's `onDismiss` runs when its replacement
   * closes, before the replacement's own (one function given to both runs
   * once).
   */
  onDismiss?: () => void;
}

export interface ToastRecord extends ToastOptions {
  id: string;
  /** Changes when the toast is replaced, so it is drawn and announced anew. */
  key: string;
  title: ReactNode;
  open: boolean;
  /**
   * Every `onDismiss` given to this id while it showed, first call first,
   * each once: they all run when it closes.
   */
  dismissals: (() => void)[];
}

// One queue for the page (recipes/toast.ts). Nothing is added on the
// server: there is no one there to show a toast to, and a module's state on
// a server is shared by every request it renders.
const queue = createToastQueue();

export const subscribe = queue.subscribe;
export const snapshot = queue.snapshot as () => ToastRecord[];
export const serverSnapshot = queue.serverSnapshot as () => ToastRecord[];

export interface ToastFunction {
  /**
   * Shows a toast from anywhere: an event handler, a request's callback, a
   * module outside React. The page's `<Toaster>` draws it. Returns its id,
   * for `toast.dismiss(id)` or to replace it. Does nothing on the server.
   */
  (title: ReactNode, options?: ToastOptions): string;
  /** Closes the toast with this id, or every toast when given none. */
  dismiss(id?: string): void;
}

export const toast: ToastFunction = queue.toast;

/** A Toaster's toast was drawn (a node) or taken away (null). */
export const track = queue.track;

/** A Toaster mounts for `id`; returns its unmount. The first one draws. */
export const claim = queue.claim;

export const owner = queue.owner;
