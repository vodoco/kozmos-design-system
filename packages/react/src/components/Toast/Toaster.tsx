"use client";
import React from "react";
import { createPortal } from "react-dom";
import { ThemeProviderContext } from "../../theme/theme-context";
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  type ToastCloseVisibility,
} from "./Toast";
import {
  claim,
  owner,
  serverSnapshot,
  snapshot,
  subscribe,
  toast,
  track,
  type ToastRecord,
} from "./toast-store";
import {
  TOASTER_TOAST_CLASS,
  TOASTER_WORDS_CLASS,
  toastType,
} from "../../recipes/toast";

export { toast } from "./toast-store";
export type { ToastFunction, ToastOptions, ToastTone } from "./toast-store";

export interface ToasterProps {
  /**
   * Which toasts it draws: those whose `toaster` option names this id. One
   * with no id draws the toasts that name none. With two Toasters of one id
   * mounted, the first draws and the other stays empty, so no toast is shown
   * or announced twice.
   */
  id?: string;
  /** Each toast's time, in milliseconds, unless it gives its own. 5000. */
  duration?: number;
  /** How many show at once; the rest wait their turn. 3. */
  limit?: number;
  /**
   * The region's name. Radix's "Notifications ({hotkey})": `{hotkey}` is
   * replaced by the keys that move focus to it.
   */
  label?: string;
  /** Said before each toast's words as it is announced. "Notification". */
  toastLabel?: string;
  /** Each toast's close button. "Dismiss notification". */
  closeLabel?: string;
  /**
   * When each toast's close button shows, unless the toast says:
   * ToastClose's `visible`. `hover`, the default, shows it while the toasts
   * are hovered or it has focus; `always` shows it the whole time (GAP-268).
   */
  closeVisible?: ToastCloseVisibility;
  /** The keys that move focus to the toasts. F8. */
  hotkey?: string[];
  /** The list's classes, as ToastViewport's. */
  className?: string;
  /**
   * The list's inline style, as ToastViewport's. The toasts draw above every
   * Kozmos overlay, an open Drawer's included (layer 100 to its 50), at the
   * window's bottom inline end, and along its bottom under 640 wide. Beside a
   * panel that stays open there, move them clear of it with a logical offset,
   * such as `{ insetInlineEnd: 468 }` beside a 420 panel floating 16 from the
   * edge, and over a bottom bar with its height, `{ bottom: 64 }`. Pass it
   * only while the panel or the bar is there.
   */
  style?: React.CSSProperties;
}

function ToasterItem({
  record,
  closeLabel,
  closeVisible,
}: {
  record: ToastRecord;
  closeLabel: string;
  closeVisible: ToastCloseVisibility;
}) {
  const { id, title, description, tone, live, duration, action, open } = record;
  // Stable, so the node is reported once as it is drawn and once as it goes,
  // after its exit animation, which is when the queue lets it go.
  const ref = React.useCallback(
    (node: HTMLLIElement | null) => track(id, node),
    [id],
  );
  return (
    <Toast
      ref={ref}
      open={open}
      onOpenChange={(next) => next || toast.dismiss(id)}
      duration={duration}
      // Radix's announcement: assertive for a foreground toast, polite for a
      // background one, on a role="status" region that says its aria-live
      // out loud, as every Kozmos live part does (GAP-193).
      type={toastType(live, tone)}
      tone={tone ?? "neutral"}
      className={TOASTER_TOAST_CLASS}
    >
      {/* The spaces are for the announcement, which Radix joins from the
          toast's text with nothing between: "Could not saveTry again." A
          flex or grid box draws no space of its own. */}
      <div className={TOASTER_WORDS_CLASS}>
        <ToastTitle>{title}</ToastTitle>
        {description && " "}
        {description && <ToastDescription>{description}</ToastDescription>}
      </div>
      {action && " "}
      {action && (
        <ToastAction
          altText={action.altText ?? action.label}
          onClick={action.onClick}
        >
          {action.label}
        </ToastAction>
      )}
      <ToastClose
        aria-label={closeLabel}
        visible={record.closeVisible ?? closeVisible}
      />
    </Toast>
  );
}

/**
 * Draws the toasts `toast()` shows: mount one, inside a ThemeProvider, and
 * call `toast()` from anywhere. It is drawn in the provider's portal, in its
 * theme, direction and density, so no box it is rendered in (a map, a panel
 * that clips or isolates) can trap it, and the design config's reduced
 * motion reaches it there. The toasts queue, `limit` at a time, oldest
 * first; each pauses while the toasts are hovered or focused, closes on a
 * swipe toward the inline end, its close button or Escape (the newest, with
 * focus outside the toasts), and never takes focus.
 */
export function Toaster({
  id = "",
  duration = 5000,
  limit = 3,
  label,
  toastLabel,
  closeLabel = "Dismiss notification",
  closeVisible = "hover",
  hotkey,
  className,
  style,
}: ToasterProps) {
  const records = React.useSyncExternalStore(
    subscribe,
    snapshot,
    serverSnapshot,
  );
  const [token] = React.useState({});
  React.useEffect(() => claim(id, token), [id, token]);
  const theme = React.useContext(ThemeProviderContext);
  const viewport = (
    <ToastViewport
      className={className}
      style={style}
      label={label}
      hotkey={hotkey}
    />
  );
  return (
    <ToastProvider duration={duration} label={toastLabel}>
      {owner(id) === token &&
        records
          .filter((record) => (record.toaster ?? "") === id)
          .slice(0, limit)
          .map((record) => (
            <ToasterItem
              key={record.key}
              record={record}
              closeLabel={closeLabel}
              closeVisible={closeVisible}
            />
          ))}
      {!theme
        ? viewport
        : theme.portalContainer &&
          createPortal(viewport, theme.portalContainer)}
    </ToastProvider>
  );
}
