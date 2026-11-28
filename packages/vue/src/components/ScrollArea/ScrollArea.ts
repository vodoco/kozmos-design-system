import {
  defineComponent,
  h,
  normalizeClass,
  normalizeStyle,
  type HTMLAttributes,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  cn,
  scrollAreaClasses,
  scrollAreaViewportClasses,
} from "#kozmos-recipes";

/**
 * Vue's counterpart of React's ScrollArea: a box that clips, holding a
 * viewport that scrolls and takes focus (with the keyboard's ring), from the
 * shared recipe. `orientation` is the way it scrolls (a vertical one needs a
 * bounded height; a horizontal one does not), `hide-scrollbar` hides the
 * bar (the default), `snap` snaps its children. `viewport-props` are the
 * viewport's attributes (`class` or React's `className`, `style`, a name);
 * an app's other attributes are the outer box's, as React's ref is.
 */
export const KozmosScrollArea = defineComponent({
  name: "KozmosScrollArea",
  inheritAttrs: false,
  props: {
    orientation: {
      type: String as PropType<"vertical" | "horizontal" | "both">,
      default: "vertical",
    },
    hideScrollbar: { type: Boolean, default: true },
    snap: {
      type: String as PropType<"none" | "x" | "y" | "both">,
      default: "none",
    },
    /** The scrolling, keyboard-focusable viewport's attributes. */
    viewportProps: {
      type: Object as PropType<HTMLAttributes & { className?: string }>,
      default: undefined,
    },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      const {
        class: viewportClass,
        className: viewportClassName,
        style: viewportStyle,
        ...viewport
      } = (props.viewportProps ?? {}) as Record<string, unknown>;
      return h(
        "div",
        {
          class: cn(
            scrollAreaClasses(props.orientation),
            normalizeClass(className),
          ),
          ...rest,
        },
        [
          h(
            "div",
            {
              tabindex: 0,
              ...viewport,
              class: cn(
                scrollAreaViewportClasses(
                  props.orientation,
                  props.hideScrollbar,
                  props.snap,
                ),
                normalizeClass(viewportClass),
                normalizeClass(viewportClassName),
              ),
              style: [
                { "-webkit-overflow-scrolling": "touch" },
                normalizeStyle(viewportStyle),
              ],
            },
            slots.default?.(),
          ),
        ],
      );
    };
  },
});
