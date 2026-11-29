import {
  Teleport,
  defineComponent,
  h,
  isRef,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  shallowRef,
  toRaw,
  watch,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  BACKDROP_POSITIONING,
  BACKDROP_RING_CLASS,
  BACKDROP_SCRIM_CLASS,
  backdropClasses,
  backdropPositionedWarning,
  cn,
  createCutout,
  type CutoutTarget,
} from "#kozmos-recipes";
import { useOverlayContainer, useOverlayPortal } from "../shared/layers";
import type { KozmosBackdropTarget } from "./types";

/** The element a Vue value names: a component's, a ref's, or itself. */
function element(value: unknown): unknown {
  if (isRef(value)) return element(toRaw(value.value));
  if (
    value &&
    typeof value === "object" &&
    "$el" in value &&
    !("nodeType" in value)
  ) {
    const el = (value as { $el: unknown }).$el;
    return el && (el as Node).nodeType === 1 ? el : null;
  }
  return value;
}

/**
 * What the cut-out reads: React's target, with a template ref on a
 * component, or a `ref()`, read as the element it names each time the
 * cut-out is drawn, so one filled later is lit (GAP-189).
 */
export function cutoutTarget(target: unknown): unknown {
  const item = (value: unknown): unknown =>
    isRef(value) ||
    (value &&
      typeof value === "object" &&
      "$el" in value &&
      !("nodeType" in value))
      ? {
          get current() {
            return element(value);
          },
        }
      : value;
  const raw = toRaw(target);
  return Array.isArray(raw) ? raw.map(item) : item(raw);
}

/**
 * Vue's counterpart of React's Backdrop: a scrim, black at half in both
 * themes, from Backdrop's recipe. Fixed over the window by default, drawn
 * in the theme's portal (or, inside a modal, in the modal's content, which
 * makes everything outside it inert: `shared/layers.ts`); `placement="inline"`
 * covers the nearest positioned box, in place. Given a `target` (an element,
 * a template ref on a component, a `ref()`, a virtual element, a rect, or a
 * list of them), it lights it (GAP-189): the dim is cut round it, ringed in
 * the focus colour, and pointer events pass through to it; the cut-out
 * follows it every frame while it is lit, and glides when the target
 * changes, as React's does. Hidden (`:visible="false"`), it draws nothing.
 */
export const KozmosBackdrop = defineComponent({
  name: "KozmosBackdrop",
  inheritAttrs: false,
  props: {
    /** Whether the scrim is drawn. Hidden, it renders nothing. */
    visible: { type: Boolean, default: true },
    /** What to light: an element, a component, a ref, a virtual element, a rect, or a list. */
    target: {
      type: null as unknown as PropType<KozmosBackdropTarget>,
      default: undefined,
    },
    /** Room between the target and the cut-out's edge, in pixels. 8 by default. */
    targetPadding: { type: Number, default: undefined },
    /** The cut-out's corner radius, in pixels. 16 by default. */
    targetRadius: { type: Number, default: undefined },
    /** `fixed` over the window, in the portal; `inline` over its box. */
    placement: {
      type: String as PropType<"fixed" | "inline">,
      default: "fixed",
    },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const root = shallowRef<HTMLElement | null>(null);
    const scrim = shallowRef<HTMLElement | null>(null);
    const ring = shallowRef<HTMLElement | null>(null);
    const cutout = createCutout();
    // Inside a modal (Dialog, Drawer, BottomSheet), drawn in its content:
    // beside it, the modal would make it inert.
    const overlay = useOverlayContainer();
    const portal = useOverlayPortal(() =>
      overlay?.value === undefined ? undefined : overlay.value,
    );
    // After every render, and every frame while a target is lit.
    const sync = () =>
      cutout.sync(
        root.value,
        scrim.value,
        ring.value,
        props.target === undefined
          ? undefined
          : (cutoutTarget(props.target) as CutoutTarget),
        props.targetPadding,
        props.targetRadius,
      );
    onMounted(sync);
    onUpdated(sync);
    watch([root, scrim], sync, { flush: "post" });
    onBeforeUnmount(cutout.release);
    // Warns once, in development, when a fixed backdrop is given a position.
    let warned = false;
    watch(
      () => [props.placement, normalizeClass(attrs.class)] as const,
      ([placement, className]) => {
        if (
          process.env.NODE_ENV === "production" ||
          warned ||
          placement !== "fixed" ||
          !className ||
          !BACKDROP_POSITIONING.test(className)
        )
          return;
        warned = true;
        console.warn(backdropPositionedWarning(className));
      },
      { immediate: true },
    );
    const setRoot = (node: unknown) => {
      root.value = node instanceof HTMLElement ? node : null;
    };
    const setScrim = (node: unknown) => {
      scrim.value = node instanceof HTMLElement ? node : null;
    };
    const setRing = (node: unknown) => {
      ring.value = node instanceof HTMLElement ? node : null;
    };
    return () => {
      if (!props.visible) return null;
      const { class: className, ...rest } = attrs;
      const inline = props.placement === "inline";
      const density = inline ? undefined : portal.density.value;
      // With no target, the one scrim it always was, its children inside.
      // With one, the dim is an inner scrim that the cut-out is cut from and
      // that takes the pointer outside it; the backdrop's own children sit
      // beside it, never clipped, and take the pointer as they always did.
      const lit = props.target !== undefined;
      const element = h(
        "div",
        {
          ref: setRoot,
          class: cn(
            backdropClasses(props.placement, lit),
            normalizeClass(className),
          ),
          ...rest,
          ...(density === undefined ? {} : { "data-kozmos-density": density }),
        },
        lit
          ? [
              h(
                "div",
                {
                  ref: setScrim,
                  "aria-hidden": "true",
                  class: BACKDROP_SCRIM_CLASS,
                },
                [h("div", { ref: setRing, class: BACKDROP_RING_CLASS })],
              ),
              slots.default?.(),
            ]
          : slots.default?.(),
      );
      if (inline) return element;
      // A modal whose content is still mounting: drawn there once it is;
      // else not in the body briefly before the provider's portal exists.
      const to = portal.to.value;
      if (to === null) return null;
      return h(Teleport, { to: to as HTMLElement | string }, [element]);
    };
  },
});
