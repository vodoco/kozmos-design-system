import {
  defineComponent,
  h,
  inject,
  normalizeClass,
  provide,
  shallowRef,
  useId,
  type InjectionKey,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  DialogClose as RekaDialogClose,
  DialogContent as RekaDialogContent,
  DialogDescription as RekaDialogDescription,
  DialogOverlay as RekaDialogOverlay,
  DialogPortal as RekaDialogPortal,
  DialogRoot as RekaDialogRoot,
  DialogTitle as RekaDialogTitle,
  DialogTrigger as RekaDialogTrigger,
  injectDialogRootContext,
} from "reka-ui";
import { useDeferredOutsidePress } from "../shared/deferredPress";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  InfoCircle,
  XClose,
} from "@kozmos-ds/icons/vue";
import {
  cn,
  DIALOG_CLOSE_CLASS,
  DIALOG_CONTENT_CLASS,
  DIALOG_DESCRIPTION_CLASS,
  DIALOG_FOOTER_CLASS,
  DIALOG_MEDIA_CLASS,
  DIALOG_OVERLAY_CLASS,
  DIALOG_TITLE_MARK_CLASS,
  DIALOG_TITLE_TONE_CLASS,
  dialogContentSizeClass,
  dialogFooterLayoutClass,
  dialogHeaderClass,
  dialogTitleClass,
  dialogTone,
  dialogToneWords,
  MODAL_CLOSE_ICON_CLASS,
  MODAL_CLOSE_NAME_CLASS,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import {
  layerEscape,
  provideOverlayContainer,
  useOverlayPortal,
  useTouchClicks,
} from "../shared/layers";
import type { KozmosDialogContentSize, KozmosDialogHeaderTone } from "./types";

/** The events Radix's (and Reka's) modal content reports, React's names. */
export const CONTENT_EVENTS = {
  /** Focus is about to move into the content as it opens. */
  openAutoFocus: (_event: Event) => true,
  /** Focus is about to go back as the content closes. */
  closeAutoFocus: (_event: Event) => true,
  /** Escape, while this is the highest layer. */
  escapeKeyDown: (_event: KeyboardEvent) => true,
  /** A press outside the content. */
  pointerDownOutside: (_event: CustomEvent<{ originalEvent: PointerEvent }>) =>
    true,
  /** Focus moving outside the content. */
  focusOutside: (_event: CustomEvent<{ originalEvent: FocusEvent }>) => true,
  /** A press or focus outside the content. */
  interactOutside: (
    _event:
      | CustomEvent<{ originalEvent: PointerEvent }>
      | CustomEvent<{ originalEvent: FocusEvent }>,
  ) => true,
};

/**
 * The listeners that hand Reka's content events on under React's names. With
 * `press`, a press outside is heard on its click, as Radix's Dialog hears it
 * (shared/deferredPress.ts): for a part drawn on Reka's content, not one that
 * hands on another Kozmos part's events.
 */
export function contentListeners(
  emit: (event: keyof typeof CONTENT_EVENTS, payload: never) => void,
  press?: ReturnType<typeof useDeferredOutsidePress>,
) {
  const interact = (event: CustomEvent) =>
    emit("interactOutside", event as never);
  if (press)
    return {
      onOpenAutoFocus: (event: Event) => emit("openAutoFocus", event as never),
      onCloseAutoFocus: (event: Event) =>
        emit("closeAutoFocus", event as never),
      onEscapeKeyDown: layerEscape((event: KeyboardEvent) =>
        emit("escapeKeyDown", event as never),
      ),
      onPointerDownOutside: (event: CustomEvent) =>
        press.pointerDownOutside(event, {
          pointerDownOutside: (told) =>
            emit("pointerDownOutside", told as never),
          interactOutside: interact,
        }),
      onFocusOutside: (event: CustomEvent) =>
        press.focusOutside(event, (told) =>
          emit("focusOutside", told as never),
        ),
      onInteractOutside: (event: CustomEvent) =>
        press.interactOutside(event, interact),
    };
  return {
    onOpenAutoFocus: (event: Event) => emit("openAutoFocus", event as never),
    onCloseAutoFocus: (event: Event) => emit("closeAutoFocus", event as never),
    onEscapeKeyDown: layerEscape((event: KeyboardEvent) =>
      emit("escapeKeyDown", event as never),
    ),
    onPointerDownOutside: (event: CustomEvent) =>
      emit("pointerDownOutside", event as never),
    onFocusOutside: (event: CustomEvent) =>
      emit("focusOutside", event as never),
    onInteractOutside: (event: CustomEvent) =>
      emit("interactOutside", event as never),
  };
}

/**
 * Vue's counterpart of React's Dialog: the root of a modal dialog, on Reka
 * UI's DialogRoot, holding its open state (`v-model:open`, or
 * `default-open`). It draws no element. Each change of the open state reports
 * `dialog_opened` or `dialog_closed`, as React's does.
 */
export const KozmosDialog = defineComponent({
  name: "KozmosDialog",
  inheritAttrs: false,
  props: {
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: undefined },
    modal: { type: Boolean, default: undefined },
  },
  emits: {
    /** React's onOpenChange: the dialog asks to open or to close. */
    "update:open": (_open: boolean) => true,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { emit, slots }) {
    const { trackEvent } = useKozmosAnalytics();
    return () =>
      h(
        RekaDialogRoot,
        {
          open: props.open,
          defaultOpen: props.defaultOpen,
          modal: props.modal,
          "onUpdate:open": (open: boolean) => {
            trackEvent("Dialog", open ? "dialog_opened" : "dialog_closed");
            emit("update:open", open);
          },
        },
        () => slots.default?.(),
      );
  },
});

/**
 * What opens the dialog: a `<button>`, or with `as-child` the element in its
 * slot (a KozmosButton). It names the dialog's content in `aria-controls`
 * whether open or not, as Radix's does (Reka's names it only while open).
 */
export const KozmosDialogTrigger = defineComponent({
  name: "KozmosDialogTrigger",
  inheritAttrs: false,
  props: {
    asChild: { type: Boolean, default: undefined },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = injectDialogRootContext();
    // Named before the first render, the server's too: Reka's trigger names
    // it only as it sets itself up, after this render reads it.
    root.contentId ||= `reka-dialog-content-${useId()}`;
    return () =>
      h(
        RekaDialogTrigger,
        {
          asChild: props.asChild,
          // Radix names the content only while it is open (Dialog 1.1.17).
          "aria-controls": root.open.value ? root.contentId : undefined,
          ...attrs,
        },
        () => slots.default?.(),
      );
  },
});

/**
 * A button that closes the dialog: a `<button>`, or with `as-child` the
 * element in its slot.
 */
export const KozmosDialogClose = defineComponent({
  name: "KozmosDialogClose",
  inheritAttrs: false,
  props: {
    asChild: { type: Boolean, default: undefined },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    return () =>
      h(RekaDialogClose, { asChild: props.asChild, ...attrs }, () =>
        slots.default?.(),
      );
  },
});

/**
 * Whether the dialog draws its close, for its title: the title keeps room for
 * the close at its end only while it is drawn (decision 245), as React's
 * DialogTitle reads it. Outside a content, the title keeps that room.
 */
const DIALOG_CLOSE_SHOWN: InjectionKey<() => boolean> = Symbol(
  "KozmosDialogCloseShown",
);

/**
 * The dialog, in the theme's portal (or `portal-container`) over its scrim,
 * carrying the density where it opened, with its close at its corner unless
 * `show-close` is false: Drawer's borderless grey close (decision 245,
 * GAP-360), named `close-label`. `size="full"`
 * fills the window less 16 each side (decision 202). Modal by default, as
 * Reka's and Radix's are: focus is held in it, the page behind is hidden
 * from assistive technology and takes no pointer, the body does not scroll,
 * and a Select, Combobox, Popover or Tooltip inside it opens a layer above
 * it, which Escape and a press outside close first (`shared/layers.ts`).
 */
export const KozmosDialogContent = defineComponent({
  name: "KozmosDialogContent",
  inheritAttrs: false,
  props: {
    /**
     * The close's name, read by a screen reader: "Close dialog" by default,
     * as Drawer's is "Close drawer" (decision 245). Localize it here.
     */
    closeLabel: { type: String, default: "Close dialog" },
    /**
     * Draws the close, true by default, as React's `showClose` (decision 245,
     * GAP-360). False, for a dialog its own buttons close: the title takes
     * the full width, and Escape and a KozmosDialogClose in the footer still
     * close it.
     */
    showClose: { type: Boolean, default: true },
    portalContainer: {
      type: null as unknown as PropType<Element | DocumentFragment | null>,
      default: undefined,
    },
    /** `default`, at most 512 wide; `full`, the window less 16 each side. */
    size: {
      type: String as PropType<KozmosDialogContentSize>,
      default: "default",
    },
    asChild: { type: Boolean, default: undefined },
    /** Keeps it drawn while closed, for an exit the app animates itself. */
    forceMount: {
      type: Boolean as unknown as PropType<true>,
      default: undefined,
    },
  },
  emits: CONTENT_EVENTS,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    provide(DIALOG_CLOSE_SHOWN, () => props.showClose);
    const portal = useOverlayPortal(() => props.portalContainer);
    // A Backdrop drawn inside is drawn in this content, not beside it, where
    // the modal would make it inert (shared/layers.ts).
    // Its focus scope traps focus while modal, as Radix's does.
    const dialogRoot = injectDialogRootContext();
    // A tap outside heard in mobile WebKit (GAP-315).
    useTouchClicks(() => dialogRoot.open.value);
    const setContainer = provideOverlayContainer(
      () => true,
      () => dialogRoot.modal.value,
    );
    // A press outside is heard on its click (Radix's Dialog 1.1.17); one
    // stopped on the overlay still is, as Radix's overlay is its surface.
    const overlay = shallowRef<{ $el?: unknown } | null>(null);
    const press = useDeferredOutsidePress({
      dismiss: () => dialogRoot.onOpenChange(false),
      surfaces: () => {
        const element = overlay.value?.$el;
        return element instanceof Element ? [element] : [];
      },
    });
    return () => {
      const to = portal.to.value;
      // Not in the body briefly and again once the provider's portal exists.
      if (to === null) return null;
      const { class: className, ...rest } = attrs;
      const density = portal.density.value;
      return h(RekaDialogPortal, { to: to as HTMLElement | string }, () => [
        h(RekaDialogOverlay, {
          ref: overlay,
          class: DIALOG_OVERLAY_CLASS,
          "data-kozmos-density": density,
        }),
        h(
          RekaDialogContent,
          {
            ref: setContainer,
            "data-size": props.size,
            class: cn(
              DIALOG_CONTENT_CLASS,
              dialogContentSizeClass(props.size),
              normalizeClass(className),
            ),
            asChild: props.asChild,
            forceMount: props.forceMount,
            "data-kozmos-density": density,
            ...contentListeners(emit as never, press),
            ...rest,
          },
          () => [
            slots.default?.(),
            props.showClose
              ? h(RekaDialogClose, { class: DIALOG_CLOSE_CLASS }, () => [
                  h(XClose, {
                    "aria-hidden": "true",
                    class: MODAL_CLOSE_ICON_CLASS,
                  }),
                  h(
                    "span",
                    { class: MODAL_CLOSE_NAME_CLASS },
                    props.closeLabel,
                  ),
                ])
              : null,
          ],
        ),
      ]);
    };
  },
});

// Each status's mark (recipes/dialog.ts names it), in the status's ink.
const MARKS = { AlertCircle, AlertTriangle, Check, InfoCircle } as const;

/**
 * A status's mark and its word, for the title in its header: the title is the
 * dialog's name, so a screen reader hears the word as the dialog opens
 * (GAP-531).
 */
const DIALOG_TONE: InjectionKey<
  () => { mark: keyof typeof MARKS; label: string } | undefined
> = Symbol("KozmosDialogTone");

/**
 * The dialog's title and description, and media above them (`#media`, an
 * illustration or photo, decision 195): decorative unless `media-label`
 * names it, and reaching the dialog's edges with `media-bleed`. A `tone` puts
 * its status's mark before the title and a tint of its colour behind it.
 */
export const KozmosDialogHeader = defineComponent({
  name: "KozmosDialogHeader",
  inheritAttrs: false,
  props: {
    /** The media's name, read as one image. Without it the media is decorative. */
    mediaLabel: { type: String, default: undefined },
    /** The media reaches the dialog's edges and top corners, past its padding. */
    mediaBleed: { type: Boolean, default: false },
    /**
     * The status the dialog is about (GAP-531): `warning` for what may be
     * lost, such as changes that are not saved, `critical` for what cannot be
     * undone, `success` and `info`. A tint of the status's colour fades out
     * behind the title, and its mark stands before it. The header is then the
     * dialog's first child, and the KozmosDialogTitle the header's own.
     * `default`, the plain header, without it.
     */
    tone: {
      type: String as PropType<KozmosDialogHeaderTone>,
      default: "default",
    },
    /**
     * The status in words, read before the title as part of the dialog's
     * name: "Warning", "Critical", "Success" or "Information" by default.
     * Localize it here.
     */
    toneLabel: { type: String, default: undefined },
  },
  slots: Object as SlotsType<{
    /** An illustration or a photo above the title. */
    media?: () => VNode[];
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    provide(DIALOG_TONE, () => {
      const status = dialogTone(props.tone);
      return status && { mark: status[0], label: props.toneLabel ?? status[1] };
    });
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        "div",
        {
          class: cn(dialogHeaderClass(props.tone), normalizeClass(className)),
          ...rest,
        },
        [
          slots.media
            ? h(
                "div",
                {
                  class: DIALOG_MEDIA_CLASS,
                  "data-bleed": props.mediaBleed ? "" : undefined,
                  ...(props.mediaLabel
                    ? { role: "img", "aria-label": props.mediaLabel }
                    : { "aria-hidden": "true" }),
                },
                slots.media(),
              )
            : null,
          slots.default?.(),
        ],
      );
    };
  },
});

/** The dialog's actions: a row at the end by default, or `stacked`. */
export const KozmosDialogFooter = defineComponent({
  name: "KozmosDialogFooter",
  inheritAttrs: false,
  props: {
    /** `responsive` is a row at the end, which stacks when its labels do not fit; put the main action last. `stacked` fills the width and keeps DOM, reading and visual order aligned; put the recommended action first. */
    layout: {
      type: String as PropType<"responsive" | "stacked">,
      default: "responsive",
    },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        "div",
        {
          "data-layout": props.layout,
          class: cn(
            DIALOG_FOOTER_CLASS,
            dialogFooterLayoutClass(props.layout),
            normalizeClass(className),
          ),
          ...rest,
        },
        slots.default?.(),
      );
    };
  },
});

/**
 * An `as-child` title's own element, holding the status before its words:
 * Reka's Slot puts the title on the first element it is given, which must be
 * the app's.
 */
function markedChild(child: VNode, marks: VNode[]): VNode {
  const words = child.children;
  return h(
    child.type as string,
    child.props,
    (typeof child.type === "string"
      ? [...marks, words]
      : {
          ...(words as Record<string, unknown> | null),
          default: () => [
            ...marks,
            (words as { default?: () => VNode[] } | null)?.default?.(),
          ],
        }) as never,
  );
}

/** The dialog's name: an `<h2>` its content is labelled by. */
export const KozmosDialogTitle = defineComponent({
  name: "KozmosDialogTitle",
  inheritAttrs: false,
  props: {
    asChild: { type: Boolean, default: undefined },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    // Room for the close at its end only while the close is drawn.
    const closeShown = inject(DIALOG_CLOSE_SHOWN, () => true);
    const tone = inject(DIALOG_TONE, () => undefined);
    const words = () => {
      const status = tone();
      const own = slots.default?.();
      if (!status) return own;
      const marks = [
        h(MARKS[status.mark], {
          "aria-hidden": "true",
          class: DIALOG_TITLE_MARK_CLASS,
        }),
        h(
          "span",
          { class: DIALOG_TITLE_TONE_CLASS },
          dialogToneWords(status.label),
        ),
      ];
      return props.asChild && own?.[0]
        ? [markedChild(own[0], marks)]
        : [...marks, ...(own ?? [])];
    };
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        RekaDialogTitle,
        {
          asChild: props.asChild,
          class: cn(dialogTitleClass(closeShown()), normalizeClass(className)),
          ...rest,
        },
        words,
      );
    };
  },
});

/** What the dialog is for: a `<p>` its content is described by. */
export const KozmosDialogDescription = defineComponent({
  name: "KozmosDialogDescription",
  inheritAttrs: false,
  props: {
    asChild: { type: Boolean, default: undefined },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        RekaDialogDescription,
        {
          asChild: props.asChild,
          class: cn(DIALOG_DESCRIPTION_CLASS, normalizeClass(className)),
          ...rest,
        },
        () => slots.default?.(),
      );
    };
  },
});
