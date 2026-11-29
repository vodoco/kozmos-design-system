import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  cn,
  SIDEBAR_FOOTER_CLASS,
  SIDEBAR_HEADER_CLASS,
  SIDEBAR_TOOLS_CLASS,
  sidebarClass,
  sidebarNavigationClass,
  sidebarVariant,
} from "#kozmos-recipes";

/**
 * Vue's counterpart of React's Sidebar: the `<aside>` React's draws, from
 * the same recipe (`recipes/sidebar.ts`), on the surface with its edge at
 * the inline end, the left in right to left. Its regions are slots, each
 * drawn only when given: `header`, `navigation` (or `content`, or the
 * default slot) in a `<nav>` that scrolls, `tools` and `footer`. `variant`
 * is `expanded`, 256 wide, or `rail`, 96 wide with its NavigationItems
 * filling it (decision 42); unset, a `collapsed` sidebar is the rail.
 * `inset="flush"` drops the room above the first slot (GAP-199).
 */
export const KozmosSidebar = defineComponent({
  name: "KozmosSidebar",
  inheritAttrs: false,
  props: {
    collapsed: { type: Boolean, default: false },
    collapsible: { type: Boolean, default: undefined },
    /**
     * The room above the first slot (GAP-199). `"default"` pads the top as
     * the bottom is padded; `"flush"` drops it, and on a rail with no header
     * the navigation's own too.
     */
    inset: {
      type: String as PropType<"default" | "flush">,
      default: "default",
    },
    /** Unset, `rail` while `collapsed` and `expanded` otherwise. */
    variant: {
      type: String as PropType<"expanded" | "rail">,
      default: undefined,
    },
  },
  slots: Object as SlotsType<{
    header?: () => VNode[];
    navigation?: () => VNode[];
    content?: () => VNode[];
    tools?: () => VNode[];
    footer?: () => VNode[];
    /** The navigation, when neither `navigation` nor `content` is given. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      const variant = sidebarVariant(props.variant, props.collapsed);
      const navigation = slots.navigation ?? slots.content ?? slots.default;
      return h(
        "aside",
        {
          "data-slot": "sidebar",
          "data-collapsed": variant === "rail" ? "true" : undefined,
          "data-collapsible": props.collapsible ? "true" : undefined,
          class: cn(
            sidebarClass({
              collapsible: props.collapsible,
              inset: props.inset,
              variant,
            }),
            normalizeClass(className),
          ),
          ...rest,
        },
        [
          slots.header
            ? h(
                "div",
                { "data-slot": "sidebar-header", class: SIDEBAR_HEADER_CLASS },
                slots.header(),
              )
            : null,
          navigation
            ? h(
                "nav",
                {
                  "data-slot": "sidebar-navigation",
                  class: sidebarNavigationClass({
                    hasHeader: Boolean(slots.header),
                    inset: props.inset,
                    variant,
                  }),
                },
                navigation(),
              )
            : null,
          slots.tools
            ? h(
                "div",
                { "data-slot": "sidebar-tools", class: SIDEBAR_TOOLS_CLASS },
                slots.tools(),
              )
            : null,
          slots.footer
            ? h(
                "div",
                { "data-slot": "sidebar-footer", class: SIDEBAR_FOOTER_CLASS },
                slots.footer(),
              )
            : null,
        ],
      );
    };
  },
});
