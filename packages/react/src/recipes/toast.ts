/**
 * Toast's recipe: the classes its viewport, toast, icon, title, description,
 * action and close are drawn with, each tone's icon and ink, the toast's
 * announcement type, and the one queue `toast()` adds to, for every
 * framework that draws one. React's Toast parts and Toaster, and Vue's
 * `KozmosToast` parts and `KozmosToaster`, draw from it; each framework's
 * `toast()` is its own queue (`createToastQueue`). Framework-free
 * (`recipes.framework-free.test.ts`).
 */

/** The tones (GAP-167): Notice's with success, and neutral, which draws no icon. */
export type ToastToneName =
  | "neutral"
  | "success"
  | "info"
  | "warning"
  | "critical";

/**
 * Each tone's icon, the Alert set's for it in Figma, by its icon's name, in
 * the tone's text colour, which holds 3:1 on the toast's background in both
 * themes.
 */
export const TOAST_TONES = {
  success: ["Check", "text-success-text"],
  info: ["InfoCircle", "text-info-text"],
  warning: ["AlertTriangle", "text-warning-text"],
  critical: ["AlertCircle", "text-destructive-text"],
} as const;

/** The tone's icon and its ink, or none for no tone or `neutral`. */
export function toastTone(tone: ToastToneName | undefined) {
  return (tone && tone !== "neutral" && TOAST_TONES[tone]) || undefined;
}

/**
 * The toasts, 16 from the window's bottom and its end, and on a phone from
 * both sides (decision 306), over its safe area, 8 apart. The newest is the
 * lowest, and the one still in view when there are more than the window holds.
 * The list takes no press itself, so what shows round a toast still does.
 */
export const TOAST_VIEWPORT_CLASS =
  "kozmos-own-spacing pointer-events-none fixed bottom-0 end-0 z-toast flex max-h-screen w-full flex-col justify-end gap-2 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:max-w-[420px]";

// The same room at both ends, 24 from the toast's edge with its line of 1 in
// it, as Figma's and the phones', and with a close the room for it, its cross
// 16 from what is before it, as a tone's icon has at the start. Both, and the
// space between the words and the action, follow the reading direction. It
// leaves the way it is swiped: the provider's `swipeDirection`, the inline
// end by default.
export const TOAST_CLASS =
  "group pointer-events-auto relative flex w-full items-center justify-between gap-4 overflow-hidden rounded-control border bg-background p-[calc(1.5rem-1px)] has-[>.kozmos-toast-close]:pe-[calc(3.5rem-1px)] text-foreground shadow-floating transition-all data-[swipe=cancel]:translate-x-0 data-[swipe=end]:translate-x-[calc(var(--radix-toast-swipe-end-x)/var(--kozmos-zoom,1))] data-[swipe=move]:translate-x-[calc(var(--radix-toast-swipe-move-x)/var(--kozmos-zoom,1))] data-[swipe=move]:transition-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[swipe=end]:animate-out data-[state=closed]:fade-out-80 data-[state=closed]:slide-out-to-right-full data-[swipe-direction=left]:data-[state=closed]:slide-out-to-left-full data-[state=open]:slide-in-from-bottom-full";
/**
 * With a tone's icon: the icon sits in the start padding, 16 from the words,
 * so a toast's own layout is the same with a tone and without.
 */
export const TOAST_WITH_ICON_CLASS = "ps-[calc(3.5rem-1px)]";
/** The tone's icon, at the inline start, centred; its ink is the tone's. */
export const TOAST_ICON_CLASS =
  "absolute start-[calc(1.5rem-1px)] top-1/2 h-4 w-4 -translate-y-1/2";

/**
 * Disabled, the action is grey words in its edge, as an outline Button. On a
 * toast the caller marks `destructive`, whose own fill may be red, it takes
 * the disabled fill too, so the grey still reads.
 */
export const TOAST_ACTION_CLASS =
  "kozmos-tap-target inline-flex h-8 shrink-0 items-center justify-center rounded-icon-control border bg-transparent px-3 text-sm font-medium ring-offset-background transition-colors hover:bg-secondary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none disabled:text-disabled-foreground group-[.destructive]:border-muted/40 group-[.destructive]:hover:border-destructive/30 group-[.destructive]:hover:bg-destructive group-[.destructive]:hover:text-destructive-foreground group-[.destructive]:focus:ring-destructive group-[.destructive]:disabled:bg-disabled";

/**
 * In the toast's row, centred at its inline end, its cross as far in as a
 * tone's icon is at the start, in the muted grey of every close (Figma's
 * foreground/400), which the disabled grey is too. On a toast the caller marks `destructive`
 * (and paints with the destructive fill, as the action's hooks assume), the
 * fill's own ink and the fill, never Tailwind's red-300 to red-600 — fixed
 * colours a re-themed product never reached.
 */
export const TOAST_CLOSE_CLASS =
  "kozmos-tap-target kozmos-toast-close absolute end-[calc(1.25rem-1px)] top-1/2 -translate-y-1/2 rounded-icon-control-xs p-1 text-muted-foreground transition-opacity hover:text-foreground focus:outline-none focus:ring-2 disabled:pointer-events-none disabled:text-disabled-foreground group-[.destructive]:text-destructive-foreground/70 group-[.destructive]:hover:text-destructive-foreground group-[.destructive]:focus:ring-destructive-foreground group-[.destructive]:focus:ring-offset-destructive";
/**
 * Hidden at rest only where the primary input can hover, Kozmos's hover
 * query: on a phone nothing hovers it, so it shows as "always".
 */
export const TOAST_CLOSE_HOVER_CLASS =
  "focus:opacity-100 group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:opacity-0";
/** The close's cross. */
export const TOAST_CLOSE_ICON_CLASS = "h-4 w-4";
/** The close's name by default, as SwiftUI's and Compose's `closeLabel`. */
export const TOAST_CLOSE_LABEL = "Dismiss notification";

export const TOAST_TITLE_CLASS = "text-sm font-semibold";
export const TOAST_DESCRIPTION_CLASS = "text-sm text-muted-foreground";
/** The Toaster's words, title over description. */
export const TOASTER_WORDS_CLASS = "grid min-w-0 gap-1";
/** The class the Toaster gives each of its toasts. */
export const TOASTER_TOAST_CLASS = "kozmos-toast";

/**
 * Radix's announcement for a Toaster's toast: `foreground` (assertive) for
 * a critical toast unless told, `background` (polite) for every other.
 */
export function toastType(
  live: "polite" | "assertive" | undefined,
  tone: ToastToneName | undefined,
): "foreground" | "background" {
  return (live ?? (tone === "critical" ? "assertive" : "polite")) ===
    "assertive"
    ? "foreground"
    : "background";
}

/** What `toast()` is given beside its title: React's ToastOptions, its nodes any value. */
export interface ToastQueueOptions {
  description?: unknown;
  tone?: ToastToneName;
  live?: "polite" | "assertive";
  duration?: number;
  action?: { label: string; onClick?: () => void; altText?: string };
  id?: string;
  toaster?: string;
  closeVisible?: "hover" | "always";
  onDismiss?: () => void;
}

/** A toast in the queue. */
export interface ToastQueueRecord extends ToastQueueOptions {
  id: string;
  /** Changes when the toast is replaced, so it is drawn and announced anew. */
  key: string;
  title: unknown;
  open: boolean;
  /**
   * Every `onDismiss` given to this id while it showed, first call first,
   * each once: they all run when it closes.
   */
  dismissals: (() => void)[];
}

/**
 * One queue for the page, as `toast()` and its Toasters share it. Nothing is
 * added on the server: there is no one there to show a toast to, and a
 * module's state on a server is shared by every request it renders.
 */
export function createToastQueue() {
  let records: ToastQueueRecord[] = [];
  const none: ToastQueueRecord[] = [];
  const listeners = new Set<() => void>();
  // The toasts a Toaster has drawn, so one dismissed before it is drawn
  // (queued, or with no Toaster) goes at once, and one drawn goes once it
  // has animated out.
  const drawn = new Set<string>();
  // The Toasters mounted for each id, in mount order: the first draws.
  const owners = new Map<string, object[]>();
  let made = 0;

  function emit(next: ToastQueueRecord[]) {
    records = next;
    listeners.forEach((listener) => listener());
  }

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  const snapshot = () => records;
  const serverSnapshot = () => none;

  function dismiss(id?: string) {
    const closing = records.filter(
      (record) => record.open && (id === undefined || record.id === id),
    );
    if (!closing.length) return;
    emit(
      records.flatMap((record) =>
        !closing.includes(record)
          ? [record]
          : drawn.has(record.id)
            ? [{ ...record, open: false }]
            : [],
      ),
    );
    // After the queue has changed, so a callback that shows the next toast
    // adds to it rather than being overwritten.
    closing.forEach((record) =>
      record.dismissals.forEach((onDismiss) => onDismiss()),
    );
  }

  const toast = Object.assign(
    (title: unknown, options: ToastQueueOptions = {}) => {
      const id = options.id ?? `kozmos-toast-${++made}`;
      if (typeof document !== "undefined") {
        // A toast still showing keeps the callbacks it was given; one already
        // closing has run them.
        const replaced = records.find((other) => other.id === id && other.open);
        const dismissals = [...(replaced?.dismissals ?? [])];
        if (options.onDismiss && !dismissals.includes(options.onDismiss))
          dismissals.push(options.onDismiss);
        const record = {
          ...options,
          id,
          key: `${id}:${++made}`,
          title,
          open: true,
          dismissals,
        };
        emit(
          records.some((other) => other.id === id)
            ? records.map((other) => (other.id === id ? record : other))
            : [...records, record],
        );
      }
      return id;
    },
    { dismiss },
  );

  /** A Toaster's toast was drawn (a node) or taken away (null). */
  function track(id: string, node: unknown) {
    if (node) drawn.add(id);
    else {
      drawn.delete(id);
      // A framework may hand a toast a new ref each time it renders, and
      // detach the old one (null) and attach the new in one commit: as a
      // toast starts to close, too. Only a toast still undrawn once that
      // commit is done has gone; letting it go at the null took it away
      // before its exit animation had run.
      queueMicrotask(() => {
        if (
          !drawn.has(id) &&
          records.some((record) => record.id === id && !record.open)
        )
          emit(records.filter((record) => record.id !== id));
      });
    }
  }

  /** A Toaster mounts for `id`; returns its unmount. The first one draws. */
  function claim(id: string, token: object) {
    owners.set(id, [...(owners.get(id) ?? []), token]);
    emit([...records]);
    return () => {
      owners.set(
        id,
        (owners.get(id) ?? []).filter((other) => other !== token),
      );
      emit([...records]);
    };
  }

  const owner = (id: string) => owners.get(id)?.[0];

  return { subscribe, snapshot, serverSnapshot, toast, track, claim, owner };
}
