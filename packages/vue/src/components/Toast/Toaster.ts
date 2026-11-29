import {
  defineComponent,
  h,
  inject,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  provide,
  shallowRef,
  Teleport,
  watch,
  type PropType,
  type SlotsType,
  type CSSProperties,
} from "vue";
import {
  createToastQueue,
  TOASTER_TOAST_CLASS,
  TOASTER_WORDS_CLASS,
  TOAST_CLOSE_LABEL,
  toastType,
  type ToastQueueRecord,
} from "#kozmos-recipes";
import { ThemeKey } from "../../theme/injection";
import {
  KozmosToast,
  KozmosToastAction,
  KozmosToastClose,
  KozmosToastDescription,
  KozmosToastProvider,
  KozmosToastTitle,
  KozmosToastViewport,
  ToastDrawnKey,
} from "./Toast";
import type { KozmosToastCloseVisibility, KozmosToastFunction } from "./types";

/**
 * Vue's queue for the page, `toast()`'s, which every KozmosToaster draws
 * from (recipes/toast.ts, as React's is React's own). Nothing is added on
 * the server.
 */
const queue = createToastQueue();

/**
 * Shows a toast from anywhere: an event handler, a request's callback, a
 * module outside Vue. The page's KozmosToaster draws it. Returns its id, for
 * `toast.dismiss(id)` or to replace it: a toast with an `id` already showing
 * is replaced in its place and announced again. Does nothing on the server.
 */
export const toast: KozmosToastFunction =
  queue.toast as unknown as KozmosToastFunction;

/** Properties React writes a number into as it is, with no unit. */
const UNITLESS = new Set([
  "zIndex",
  "opacity",
  "order",
  "flex",
  "flexGrow",
  "flexShrink",
  "lineHeight",
  "fontWeight",
]);

/**
 * The list's style as React writes React.CSSProperties: a number is in
 * pixels (`{ insetInlineEnd: 468 }`) unless the property has no unit. Vue
 * writes a number as it is, which a browser drops.
 */
function reactStyle(style: CSSProperties | undefined) {
  if (!style) return style;
  return Object.fromEntries(
    Object.entries(style).map(([name, value]) => [
      name,
      typeof value === "number" && value !== 0 && !UNITLESS.has(name)
        ? `${value}px`
        : value,
    ]),
  ) as CSSProperties;
}

/** One of a Toaster's toasts, as React's ToasterItem draws it. */
const ToasterItem = defineComponent({
  name: "KozmosToasterItem",
  props: {
    record: { type: Object as PropType<ToastQueueRecord>, required: true },
    closeLabel: { type: String, required: true },
    closeVisible: {
      type: String as PropType<KozmosToastCloseVisibility>,
      required: true,
    },
  },
  setup(props) {
    const id = props.record.id;
    // Once as it is drawn and once as it goes, after its exit animation,
    // which is when the queue lets it go.
    provide(ToastDrawnKey, (node) => queue.track(id, node));
    return () => {
      const { title, description, tone, live, duration, action, open } =
        props.record;
      return h(
        KozmosToast,
        {
          open,
          "onUpdate:open": (next: boolean) => next || toast.dismiss(id),
          duration,
          // Radix's announcement: assertive for a foreground toast, polite
          // for a background one.
          type: toastType(live, tone),
          tone: tone ?? "neutral",
          class: TOASTER_TOAST_CLASS,
        },
        () => [
          // The spaces are for the announcement, which joins the toast's
          // text with nothing between: "Could not saveTry again."
          h("div", { class: TOASTER_WORDS_CLASS }, [
            h(KozmosToastTitle, null, () => title as never),
            description ? " " : null,
            description
              ? h(KozmosToastDescription, null, () => description as never)
              : null,
          ]),
          action ? " " : null,
          action
            ? h(
                KozmosToastAction,
                {
                  altText: action.altText ?? action.label,
                  onClick: action.onClick,
                },
                () => action.label,
              )
            : null,
          h(KozmosToastClose, {
            "aria-label": props.closeLabel,
            visible: props.record.closeVisible ?? props.closeVisible,
          }),
        ],
      );
    };
  },
});

/**
 * Vue's counterpart of React's Toaster: draws the toasts `toast()` shows.
 * Mount one, inside a KozmosThemeProvider, and call `toast()` from
 * anywhere. Its list is drawn in the provider's portal, in its theme,
 * direction and density. The toasts queue, `limit` at a time, oldest first;
 * each pauses while the toasts are hovered or focused, closes on a swipe
 * toward the inline end, its close button or Escape, and never takes focus.
 * With an `id` it draws the toasts that name it; two of one id mounted, the
 * first draws.
 */
export const KozmosToaster = defineComponent({
  name: "KozmosToaster",
  inheritAttrs: false,
  props: {
    /** Which toasts it draws: those whose `toaster` option names this id. */
    id: { type: String, default: "" },
    /** Each toast's time, in milliseconds, unless it gives its own. */
    duration: { type: Number, default: 5000 },
    /** How many show at once; the rest wait their turn. */
    limit: { type: Number, default: 3 },
    /** The region's name; `{hotkey}` is replaced by the keys. */
    label: { type: String, default: undefined },
    /** Said before each toast's words as it is announced. */
    toastLabel: { type: String, default: undefined },
    /** Each toast's close button's name. */
    closeLabel: { type: String, default: TOAST_CLOSE_LABEL },
    /** When each toast's close shows, unless the toast says. */
    closeVisible: {
      type: String as PropType<KozmosToastCloseVisibility>,
      default: "hover",
    },
    /** The keys that move focus to the toasts. F8. */
    hotkey: { type: Array as PropType<string[]>, default: undefined },
    /** The list's classes, as React's `className`. */
    className: { type: String, default: undefined },
    /** The list's inline style: move it clear of a panel with a logical offset. */
    style: {
      type: Object as PropType<CSSProperties>,
      default: undefined,
    },
  },
  slots: Object as SlotsType<Record<never, never>>,
  setup(props, { attrs }) {
    const records = shallowRef(queue.serverSnapshot());
    const token = {};
    // The owner, read again whenever the queue tells.
    const owns = shallowRef(false);
    let unsubscribe: (() => void) | undefined;
    let release: (() => void) | undefined;
    onMounted(() => {
      const read = () => {
        records.value = queue.snapshot();
        owns.value = queue.owner(props.id) === token;
      };
      unsubscribe = queue.subscribe(read);
      read();
      watch(
        () => props.id,
        (id) => {
          release?.();
          release = queue.claim(id, token);
        },
        { immediate: true },
      );
    });
    onBeforeUnmount(() => {
      release?.();
      unsubscribe?.();
    });
    const theme = inject(ThemeKey, undefined);
    return () => {
      const viewport = h(KozmosToastViewport, {
        class: [props.className, normalizeClass(attrs.class)],
        style: reactStyle(props.style),
        ...(props.label === undefined ? {} : { label: props.label }),
        ...(props.hotkey === undefined ? {} : { hotkey: props.hotkey }),
      });
      const container = theme ? theme.portalContainer.value : undefined;
      return h(
        KozmosToastProvider,
        {
          duration: props.duration,
          ...(props.toastLabel === undefined
            ? {}
            : { label: props.toastLabel }),
        },
        () => [
          ...(owns.value
            ? records.value
                .filter((record) => (record.toaster ?? "") === props.id)
                .slice(0, props.limit)
                .map((record) =>
                  h(ToasterItem, {
                    key: record.key,
                    record,
                    closeLabel: props.closeLabel,
                    closeVisible: props.closeVisible,
                  }),
                )
            : []),
          !theme
            ? viewport
            : container
              ? h(Teleport, { to: container }, [viewport])
              : null,
        ],
      );
    };
  },
});
