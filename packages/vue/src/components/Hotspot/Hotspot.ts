import {
  Teleport,
  defineComponent,
  h,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  shallowRef,
  watch,
  type PropType,
  type SlotsType,
} from "vue";
import { Presence } from "reka-ui";
import {
  cn,
  createHotspot,
  HOTSPOT_CLASS,
  HOTSPOT_DOT_CLASS,
} from "#kozmos-recipes";
import { cutoutTarget } from "../Backdrop/Backdrop";
import { useOverlayContainer, useOverlayPortal } from "../shared/layers";
import type { KozmosHotspotTarget } from "./types";

/**
 * Vue's counterpart of React's Hotspot, a dot on the corner of the control to
 * press (GAP-324), from the same recipe (`createHotspot`): it ripples three
 * times as it arrives and once more when the control is hovered or focused,
 * and is still under reduced motion. It is drawn in the theme's portal (in a
 * modal, in the modal's content), over a KozmosBackdrop, takes no pointer and
 * is hidden from assistive technology. `:visible="false"` fades it out.
 */
export const KozmosHotspot = defineComponent({
  name: "KozmosHotspot",
  inheritAttrs: false,
  props: {
    /** The control: an element, a component, a ref, a virtual element or a rect. */
    target: {
      type: null as unknown as PropType<KozmosHotspotTarget>,
      required: true,
    },
    /** Whether it is drawn. False fades it out. */
    visible: { type: Boolean, default: true },
  },
  slots: Object as SlotsType<Record<never, never>>,
  setup(props, { attrs }) {
    const dot = shallowRef<HTMLElement | null>(null);
    const hotspot = createHotspot();
    const overlay = useOverlayContainer();
    const portal = useOverlayPortal(() =>
      overlay?.value === undefined ? undefined : overlay.value,
    );
    const sync = () => hotspot.sync(dot.value, cutoutTarget(props.target));
    onMounted(sync);
    onUpdated(sync);
    watch(dot, sync, { flush: "post" });
    onBeforeUnmount(hotspot.release);
    const setDot = (node: unknown) => {
      dot.value = node instanceof HTMLElement ? node : null;
    };
    return () => {
      // A modal whose content is still mounting, or a provider's portal.
      const to = portal.to.value;
      if (to === null) return null;
      const { class: className, ...rest } = attrs;
      const density = portal.density.value;
      return h(Teleport, { to: to as HTMLElement | string }, [
        h(Presence, { present: props.visible }, () =>
          h(
            "div",
            {
              ...rest,
              "aria-hidden": "true",
              class: cn(HOTSPOT_CLASS, normalizeClass(className)),
              "data-state": props.visible ? "open" : "closed",
              ...(density === undefined
                ? {}
                : { "data-kozmos-density": density }),
            },
            [h("span", { ref: setDot, class: HOTSPOT_DOT_CLASS })],
          ),
        ),
      ]);
    };
  },
});
