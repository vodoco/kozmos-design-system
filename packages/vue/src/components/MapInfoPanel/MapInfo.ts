import {
  computed,
  defineComponent,
  h,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  shallowRef,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  DialogContent as RekaDialogContent,
  DialogOverlay as RekaDialogOverlay,
  DialogPortal as RekaDialogPortal,
  DialogRoot as RekaDialogRoot,
  DialogTitle as RekaDialogTitle,
} from "reka-ui";
import { InfoCircle } from "@kozmos-ds/icons/vue";
import {
  cn,
  MAP_INFO_BACKDROP_CLASS,
  MAP_INFO_DIALOG_CLASS,
  MAP_INFO_HOST_CLASS,
  MAP_INFO_MAP_CLASS,
  MAP_INFO_TRIGGER_CLASS,
  densityWithin,
  mapInfoEscapeIsTheMaps,
  mapInfoFocusIsElsewhere,
  mapInfoPresentation,
  watchMapInfoWidth,
} from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import {
  contentListeners,
  KozmosDialogTrigger,
  type CONTENT_EVENTS,
} from "../Dialog/Dialog";
import { KozmosMapControlButton } from "../MapControlButton/MapControlButton";
import { useDeferredOutsidePress } from "../shared/deferredPress";
import {
  afterScopeUnmount,
  useModalRefocus,
  useOverlayPortal,
} from "../shared/layers";
import { provideMapInfoTrigger } from "../shared/mapShell";
import { useKozmosDensity } from "../../theme/injection";
import { MapInfoDialogTitleKey } from "./mapInfoTitle";
import { KozmosMapInfoPanel } from "./MapInfoPanel";
import type { KozmosMapInfoContent } from "./types";

/** The panel's heading as the dialog's title, which names it. */
const DialogHeading = defineComponent({
  name: "KozmosMapInfoDialogHeading",
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_, { slots }) {
    return () => h(RekaDialogTitle, { asChild: true }, () => slots.default?.());
  },
});

/** A component's element, whichever instance or element a ref is given. */
const elementOf = (instance: unknown): HTMLElement | null => {
  const node =
    instance && typeof instance === "object" && "$el" in instance
      ? (instance as { $el: unknown }).$el
      : instance;
  return typeof HTMLElement !== "undefined" && node instanceof HTMLElement
    ? node
    : null;
};

/**
 * Vue's counterpart of React's MapInfo: the map, a control on it that opens
 * what the map says about itself, and that information, a KozmosMapInfoPanel
 * in a dialog. The rules are React's, from the same recipe
 * (`recipes/map-info-panel.ts`), under a touch KozmosDensityScope (decision
 * 89), the map in the default slot and the dialog included.
 *
 * Where the host has room, the information opens over the map, at its
 * logical end, and is not modal: the map keeps its size and its work, and an
 * Escape typed in the map's search or controls, or a press on it, leaves the
 * information open, unless the information covers that control. Where it has not, it is a modal over the whole window. On a
 * wide kiosk it is modal at the map's end too, over a dimmed map, and a press
 * on the map closes it. The map stays
 * mounted as it opens, closes and changes from one to the other, and so do
 * the question it had open.
 *
 * `v-model:open` is React's `open` with `onOpenChange`; the product holds it.
 * Opening gives the close button focus; closing gives it back to the control,
 * unless the visitor has moved it elsewhere. `available` false takes the
 * control and the information away and leaves the map.
 *
 * `class` and `style` land on the host, as React's do, and so does a
 * component ref; every other attribute lands on the panel, while it is open.
 */
export const KozmosMapInfo = defineComponent({
  name: "KozmosMapInfo",
  inheritAttrs: false,
  props: {
    /** Whether the information is open: `v-model:open`. */
    open: { type: Boolean, required: true, default: undefined },
    triggerLabel: { type: String, default: "Information" },
    /**
     * Where the button that opens the information stands: `overlay`, over the
     * top end corner of whatever map is inside, or `shell`, in the top end
     * corner of the KozmosAdaptiveMapShell inside, under what its
     * `controlsTopEnd` slot holds, so that neither covers the other.
     */
    triggerPlacement: {
      type: String as PropType<"overlay" | "shell">,
      default: "overlay",
    },
    /** Hide the capability without hiding map content. */
    available: { type: Boolean, default: true },
    content: {
      type: Object as PropType<KozmosMapInfoContent>,
      required: true,
    },
    // Unset, KozmosMapInfoPanel's own words, as React's.
    closeLabel: { type: String, default: undefined },
    faqLabel: { type: String, default: undefined },
    copyrightLabel: { type: String, default: undefined },
  },
  emits: {
    /** React's onOpenChange: the information asks to open or to close. */
    "update:open": (_open: boolean) => true,
  },
  slots: Object as SlotsType<{
    /** The existing map shell, kept mounted whatever the information does. */
    default: () => VNode[];
    /** Approved artwork above the title, as KozmosMapInfoPanel's. */
    brand?: () => VNode[];
    /** The product's own content at the panel's foot, as KozmosMapInfoPanel's. */
    extra?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const root = shallowRef<HTMLElement | null>(null);
    const trigger = shallowRef<HTMLElement | null>(null);
    const close = shallowRef<HTMLButtonElement | null>(null);
    const pane = shallowRef<HTMLElement | null>(null);
    const around = useKozmosDensity();
    const wide = ref(false);
    const kiosk = ref(false);
    const modal = computed(() => !wide.value || kiosk.value);
    const faq = ref("");
    const shown = computed(() => !!props.open && props.available);
    const setOpen = (open: boolean) => emit("update:open", open);
    provide(MapInfoDialogTitleKey, DialogHeading);

    let unwatch: (() => void) | undefined;
    onMounted(() => {
      unwatch = watchMapInfoWidth(root.value!, (isWide, isKiosk) => {
        wide.value = isWide;
        kiosk.value = isKiosk;
      });
    });
    onBeforeUnmount(() => unwatch?.());

    // At the map's end it is drawn in the host; over the page, in the theme's
    // portal.
    const { to: portal } = useOverlayPortal(() =>
      wide.value ? root.value : undefined,
    );
    // Radix's modal scope takes back focus lost inside it (GAP-298).
    const setModalScope = useModalRefocus(() => modal.value);
    const setPane = (instance: unknown) => {
      pane.value = elementOf(instance);
      setModalScope(instance);
    };
    // A press outside a modal is heard on its click (Radix's Dialog 1.1.17).
    const overlay = shallowRef<HTMLElement | null>(null);
    const press = useDeferredOutsidePress({
      dismiss: () => setOpen(false),
      surfaces: () => [overlay.value],
    });
    const listeners = contentListeners(
      (name: keyof typeof CONTENT_EVENTS, payload: unknown) => {
        const event = payload as Event;
        if (name === "openAutoFocus") {
          event.preventDefault();
          close.value?.focus();
        } else if (name === "closeAutoFocus") {
          event.preventDefault();
          // Once the pane is gone, as Radix tells it: focus that was in it
          // is on the page's body by then.
          afterScopeUnmount(() => {
            if (mapInfoFocusIsElsewhere()) return;
            (trigger.value ?? root.value)?.focus();
          });
        } else if (name === "escapeKeyDown") {
          if (mapInfoEscapeIsTheMaps(!modal.value, pane.value))
            event.preventDefault();
        } else if (name === "interactOutside" && !modal.value)
          event.preventDefault();
      },
      press,
    );

    const dialog = (rest: Record<string, unknown>) => {
      const to = portal.value;
      // Not in the body briefly and again once the provider's portal exists.
      if (to === null) return null;
      // Where it opened is the part's own touch scope (decision 89), whatever
      // the page's density but a kiosk's.
      const density = densityWithin(around?.value, "touch");
      return h(RekaDialogPortal, { to: to as HTMLElement | string }, () => [
        modal.value
          ? h(RekaDialogOverlay, {
              ref: (instance: unknown) => {
                overlay.value = elementOf(instance);
              },
              class: MAP_INFO_BACKDROP_CLASS,
              "data-presentation": mapInfoPresentation(wide.value),
              "data-kozmos-density": density,
            })
          : null,
        h(
          RekaDialogContent,
          {
            ref: setPane,
            class: MAP_INFO_DIALOG_CLASS,
            "data-presentation": mapInfoPresentation(wide.value),
            "aria-modal": modal.value ? "true" : undefined,
            "aria-describedby": undefined,
            "data-kozmos-density": density,
            ...listeners,
          },
          () =>
            h(
              KozmosMapInfoPanel,
              {
                ...rest,
                content: props.content,
                closeLabel: props.closeLabel,
                faqLabel: props.faqLabel,
                copyrightLabel: props.copyrightLabel,
                closeButtonRef: close,
                expandedFAQ: faq.value,
                "onUpdate:expandedFAQ": (id: string) => {
                  faq.value = id;
                },
                onClose: () => setOpen(false),
              },
              {
                ...(slots.brand ? { brand: slots.brand } : {}),
                ...(slots.extra ? { extra: slots.extra } : {}),
              },
            ),
        ),
      ]);
    };

    // In the shell it keeps its place while the information is open, so that
    // what stands round it does not move and focus can come back.
    const inShell = () => props.triggerPlacement === "shell";
    const opener = () =>
      props.available
        ? h(
            "div",
            inShell()
              ? { style: { visibility: shown.value ? "hidden" : undefined } }
              : { class: MAP_INFO_TRIGGER_CLASS, hidden: shown.value },
            [
              h(KozmosDialogTrigger, { asChild: true }, () =>
                h(
                  KozmosMapControlButton,
                  {
                    ref: (instance: unknown) => {
                      trigger.value = elementOf(instance);
                    },
                    label: props.triggerLabel,
                  },
                  { icon: () => h(InfoCircle) },
                ),
              ),
            ],
          )
        : null;
    const drawn = () => {
      const node = opener();
      return node ? [node] : [];
    };
    const handed = computed(() =>
      inShell() && props.available ? drawn : null,
    );
    provideMapInfoTrigger(handed);

    return () => {
      const { class: className, style, ...rest } = attrs;
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "div",
          {
            ref: root,
            tabindex: -1,
            class: cn(MAP_INFO_HOST_CLASS, normalizeClass(className)),
            ...(style === undefined ? {} : { style: style as string }),
            "data-info-open": String(shown.value),
            "data-info-presentation": mapInfoPresentation(wide.value),
          },
          // Reka's root draws nothing of its own, so it goes in the host:
          // round it, a component ref would be its fragment, not the host.
          h(
            RekaDialogRoot,
            {
              open: shown.value,
              modal: modal.value,
              "onUpdate:open": setOpen,
            },
            () => [
              h("div", { class: MAP_INFO_MAP_CLASS }, slots.default?.()),
              inShell() ? null : opener(),
              dialog(rest),
            ],
          ),
        ),
      ]);
    };
  },
});
