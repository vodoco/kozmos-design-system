import {
  defineComponent,
  h,
  normalizeClass,
  ref,
  type PropType,
  type SlotsType,
} from "vue";
import {
  cn,
  createResizeHandle,
  RESIZE_HANDLE_CLASS,
  RESIZE_HANDLE_GRIP_CLASS,
  RESIZE_HANDLE_LINE_CLASS,
  resizeHandleAttributes,
} from "#kozmos-recipes";
import { useControllable } from "../shared/controllable";
import { callAll } from "../shared/listeners";
import type { KozmosResizeHandlePanelPlacement } from "./types";

/**
 * Vue's counterpart of React's ResizeHandle, the edge of a panel, dragged to
 * resize it (GAP-530): the ARIA window splitter's separator, with the panel's
 * width as its value. It draws and behaves from the same recipe
 * (`createResizeHandle`). It is the handle alone: put it between the panel
 * and what is beside it in a row, and give the panel the width `v-model`
 * holds.
 */
export const KozmosResizeHandle = defineComponent({
  name: "KozmosResizeHandle",
  inheritAttrs: false,
  props: {
    /** React's `value`: the width in pixels, 0 for a collapsed panel. */
    modelValue: { type: Number, default: undefined },
    /** The width it starts from without `modelValue`: `min` when unset. */
    defaultValue: { type: Number, default: undefined },
    /** The panel's least width, in pixels. */
    min: { type: Number, required: true },
    /** The panel's greatest width, in pixels. */
    max: { type: Number, required: true },
    /** How far an arrow key moves the handle. */
    step: { type: Number, default: 16 },
    /** The panel can be put away: by a drag, a press or Enter. */
    collapsible: { type: Boolean, default: false },
    /** The side of the handle its panel is on. */
    panelPlacement: {
      type: String as PropType<KozmosResizeHandlePanelPlacement>,
      default: "start",
    },
    /** The handle's name. Localize it here. */
    label: { type: String, default: "Resize panel" },
  },
  emits: {
    /** React's `onValueChange`: the width, as a drag moves and by each key. */
    "update:modelValue": (_value: number) => true,
    /** React's `onValueCommit`: the width once a drag, press or key is done. */
    valueCommit: (_value: number) => true,
  },
  slots: Object as SlotsType<Record<never, never>>,
  setup(props, { attrs, emit }) {
    const dragging = ref(false);
    const { value: size, set } = useControllable(
      () => props.modelValue,
      props.defaultValue ?? props.min,
      (next) => emit("update:modelValue", next),
    );
    const handle = createResizeHandle(() => ({
      size: size.value,
      min: props.min,
      max: props.max,
      step: props.step,
      collapsible: props.collapsible,
      panelPlacement: props.panelPlacement,
      change: set,
      commit: (next) => emit("valueCommit", next),
      drag: (next) => {
        dragging.value = next;
      },
    }));
    /** The app's listener, then the handle's own unless it was prevented. */
    const after =
      (name: string, own: (event: never) => void) => (event: Event) => {
        callAll(attrs[name], event);
        if (!event.defaultPrevented) own(event as never);
      };
    const listeners = {
      onClick: after("onClick", handle.click),
      onKeydown: after("onKeydown", handle.keyDown),
      onLostpointercapture: after("onLostpointercapture", handle.pointerEnd),
      onPointerdown: after("onPointerdown", handle.pointerDown),
      onPointermove: after("onPointermove", handle.pointerMove),
      onPointerup: after("onPointerup", handle.pointerEnd),
    };

    return () => {
      const { class: className, ...rest } = attrs;
      handle.drawn(size.value);
      const { tabIndex, ...attributes } = resizeHandleAttributes({
        size: size.value,
        min: props.min,
        max: props.max,
        collapsible: props.collapsible,
        panelPlacement: props.panelPlacement,
        dragging: dragging.value,
      });
      return h(
        "div",
        {
          ...attributes,
          tabindex: tabIndex,
          "aria-label": rest["aria-labelledby"] ? undefined : props.label,
          class: cn(RESIZE_HANDLE_CLASS, normalizeClass(className)),
          ...rest,
          ...listeners,
        },
        [
          h("span", { "aria-hidden": "true", class: RESIZE_HANDLE_LINE_CLASS }),
          h("span", { "aria-hidden": "true", class: RESIZE_HANDLE_GRIP_CLASS }),
        ],
      );
    };
  },
});
