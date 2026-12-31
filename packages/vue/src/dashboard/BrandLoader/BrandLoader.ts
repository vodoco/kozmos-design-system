import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  onUnmounted,
  ref,
  shallowRef,
  watch,
  type SlotsType,
  type VNode,
} from "vue";
import { MarkerPin01 } from "@kozmos-ds/icons/vue";
import { coverPage, watchReducedMotion } from "#kozmos-dashboard-recipes";
import { KozmosBackdrop } from "../../components/Backdrop/Backdrop";

/**
 * The loader itself, its status region, drawn in place or in the overlay's
 * scrim. It is mounted empty and its words go in a task later, as React's
 * passive effect puts them there, so assistive technology meets the region
 * before its words change.
 */
const BrandLoaderStatus = defineComponent({
  name: "KozmosBrandLoaderStatus",
  inheritAttrs: false,
  props: {
    label: { type: String, required: true },
    /** In a scrim: everything on the page but the scrim waits with it. */
    covers: { type: Boolean, required: true },
  },
  setup(props, { attrs }) {
    const root = shallowRef<HTMLElement | null>(null);
    const reduced = ref(false);
    const said = ref<string | null>(null);
    let unwatch: (() => void) | undefined;
    let uncover: (() => void) | undefined;
    let first: ReturnType<typeof setTimeout> | undefined;
    onMounted(() => {
      unwatch = watchReducedMotion((now) => (reduced.value = now));
      first = setTimeout(() => (said.value = props.label));
      // The scrim is what the Backdrop draws the loader straight inside.
      const scrim = props.covers ? root.value?.parentElement : null;
      if (scrim) uncover = coverPage(scrim);
    });
    watch(
      () => props.label,
      (label) => (said.value = label),
    );
    onBeforeUnmount(() => {
      clearTimeout(first);
      unwatch?.();
    });
    // Once the scrim is out of the page, as React's effect undoes it.
    onUnmounted(() => uncover?.());
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        "div",
        {
          ref: root,
          role: "status",
          // Said as well as implied: an open Select or Menu hides every box
          // not marked aria-live (GAP-193).
          "aria-live": "polite",
          "data-motion": reduced.value ? "reduced" : undefined,
          class: ["kozmos-brand-loader", className],
          ...rest,
        },
        [
          h("span", {
            "aria-hidden": "true",
            class: "kozmos-brand-loader-ring",
          }),
          h("span", {
            "aria-hidden": "true",
            class: "kozmos-brand-loader-ring",
            "data-ring": "second",
          }),
          h(MarkerPin01, {
            "aria-hidden": "true",
            focusable: "false",
            width: 32,
            height: 32,
            class: "kozmos-brand-loader-pin",
          }),
          h("span", { class: "kozmos-brand-loader-label" }, said.value ?? ""),
        ],
      );
    };
  },
});

/**
 * Pointer events the overlay keeps to itself, as React's does: a press on
 * the scrim, which hides the page, reaches no handler of the page's.
 */
const stop = (event: Event) => event.stopPropagation();
const SWALLOWED = {
  onClick: stop,
  onDblclick: stop,
  onContextmenu: stop,
  onPointerdown: stop,
  onPointerup: stop,
  onMousedown: stop,
  onMouseup: stop,
  onTouchstartPassive: stop,
  onTouchend: stop,
};

/**
 * Vue's counterpart of React's BrandLoader, Pointr Cloud's brand loader
 * (CLOUD-UI-008): the pin, with two rings rippling out from it in the
 * theme's prominent colour (decision 176), while the product loads.
 *
 * It is said once: a status region, mounted empty, whose words, `label`,
 * arrive after it, and nothing that moves is in it. Under reduced motion,
 * the system's or KozmosDesignConfigProvider's, the rings and the pin stand
 * still. With `overlay` it covers the page in KozmosBackdrop's scrim, which
 * takes every pointer event, and everything else on the page is inert and
 * busy until it goes (`recipes/brand-loader.ts`).
 *
 * A Dashboard module (decision 183): import it from
 * `@kozmos-ds/vue/dashboard`, with `@kozmos-ds/styles/dashboard.css` after
 * the package's style.css.
 */
export const KozmosBrandLoader = defineComponent({
  name: "KozmosBrandLoader",
  inheritAttrs: false,
  props: {
    /**
     * What assistive technology hears, once, when the loader appears: the
     * wait, in the product's words ("Loading Pointr Cloud"). Never shown.
     */
    label: { type: String, default: "Loading" },
    /**
     * Covers the page while it loads: the theme's scrim over the whole
     * window, the loader in its middle, everything else on the page inert
     * and busy. Focus goes back where it was when the loader goes.
     */
    overlay: { type: Boolean, default: false },
  },
  slots: Object as SlotsType<{
    /** Taken and not drawn: React's loader draws its own. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs }) {
    return () => {
      const loader = h(BrandLoaderStatus, {
        label: props.label,
        covers: props.overlay,
        ...attrs,
      });
      if (!props.overlay) return loader;
      return h(
        KozmosBackdrop,
        { class: "kozmos-brand-loader-overlay", ...SWALLOWED },
        () => loader,
      );
    };
  },
});
