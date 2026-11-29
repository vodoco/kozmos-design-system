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
  NAVBAR_CLASS,
  NAVBAR_CONTEXT_CLASS,
  NAVBAR_LEADING_CLASS,
  NAVBAR_LOGO_CLASS,
  NAVBAR_NAVIGATION_CLASS,
  NAVBAR_PRIMARY_ACTION_CLASS,
  NAVBAR_TRAILING_CLASS,
  NAVBAR_TRAILING_GROUP_CLASS,
} from "#kozmos-recipes";

/**
 * Vue's counterpart of React's Navbar: the `<header>` React's draws, from
 * the same recipe (`recipes/navbar.ts`) and the stylesheet's
 * `.kozmos-navbar` rules. Its slots are drawn only when given: at the start
 * `logo`, `context` (or the deprecated `site`), `primaryAction` and the
 * `navigation` (or the default slot), a `<nav>` named `navigation-label`;
 * at the end `actions`, `utilities` and `account`. `navigation-align` sets
 * the navigation at the start, the centre or the end (GAP-196), and
 * `logo-inset` sets the logo in a column as wide as Sidebar's rail
 * (GAP-208), both logical, so they follow the reading direction.
 */
export const KozmosNavbar = defineComponent({
  name: "KozmosNavbar",
  inheritAttrs: false,
  props: {
    /** Accessible name for the navigation landmark. */
    navigationLabel: { type: String, default: "Main navigation" },
    logoInset: { type: Boolean, default: false },
    navigationAlign: {
      type: String as PropType<"start" | "center" | "end">,
      default: "center",
    },
  },
  slots: Object as SlotsType<{
    logo?: () => VNode[];
    context?: () => VNode[];
    /** @deprecated Use the `context` slot instead. */
    site?: () => VNode[];
    navigation?: () => VNode[];
    primaryAction?: () => VNode[];
    actions?: () => VNode[];
    utilities?: () => VNode[];
    account?: () => VNode[];
    /** The navigation, when the `navigation` slot is not given. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      const navigation = slots.navigation ?? slots.default;
      const context = slots.context ?? slots.site;
      const hasTrailing = slots.actions || slots.utilities || slots.account;
      const group = (name: string, slot: (() => VNode[]) | undefined) =>
        slot
          ? h(
              "div",
              {
                "data-slot": `navbar-${name}`,
                class: NAVBAR_TRAILING_GROUP_CLASS,
              },
              slot(),
            )
          : null;
      return h(
        "header",
        {
          "data-slot": "navbar",
          class: cn(NAVBAR_CLASS, normalizeClass(className)),
          ...rest,
        },
        [
          h(
            "div",
            { "data-slot": "navbar-leading", class: NAVBAR_LEADING_CLASS },
            [
              slots.logo
                ? h(
                    "div",
                    {
                      "data-slot": "navbar-logo",
                      "data-inset": props.logoInset || undefined,
                      class: NAVBAR_LOGO_CLASS,
                    },
                    slots.logo(),
                  )
                : null,
              context
                ? h(
                    "div",
                    {
                      "data-slot": "navbar-context",
                      class: NAVBAR_CONTEXT_CLASS,
                    },
                    context(),
                  )
                : null,
              slots.primaryAction
                ? h(
                    "div",
                    {
                      "data-slot": "navbar-primary-action",
                      class: NAVBAR_PRIMARY_ACTION_CLASS,
                    },
                    slots.primaryAction(),
                  )
                : null,
              navigation
                ? h(
                    "nav",
                    {
                      "data-slot": "navbar-navigation",
                      "aria-label": props.navigationLabel,
                      "data-align": props.navigationAlign,
                      class: NAVBAR_NAVIGATION_CLASS,
                    },
                    navigation(),
                  )
                : null,
            ],
          ),
          hasTrailing
            ? h(
                "div",
                {
                  "data-slot": "navbar-trailing",
                  class: NAVBAR_TRAILING_CLASS,
                },
                [
                  group("actions", slots.actions),
                  group("utilities", slots.utilities),
                  group("account", slots.account),
                ],
              )
            : null,
        ],
      );
    };
  },
});
