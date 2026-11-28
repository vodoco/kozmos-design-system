import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type VNode,
  type VNodeArrayChildren,
} from "vue";
import {
  BOTTOM_NAVIGATION_BADGE_CLASS,
  BOTTOM_NAVIGATION_CLASS,
  BOTTOM_NAVIGATION_ICON_CLASS,
  BOTTOM_NAVIGATION_LABEL,
  BOTTOM_NAVIGATION_LABEL_CLASS,
  bottomNavigationItemVariants,
  cn,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import type {
  KozmosBottomNavigationDensity,
  KozmosBottomNavigationItem,
} from "./types";

/**
 * Vue's counterpart of React's BottomNavigation: the bar fixed to the
 * bottom of the window that React's draws, from the same recipe
 * (`recipes/bottom-navigation.ts`), a `<nav>` named "Bottom navigation"
 * unless the app names it. It draws its own items (decision 42), one per
 * entry of `items`: a `<button>`, or an `<a>` with `href`, an icon over its
 * label and its badge, the `active` one the current page
 * (`aria-current="page"`). A disabled item is out of the Tab order, says so,
 * and runs nothing when pressed. Each press is reported to the nearest
 * KozmosAnalyticsProvider as `bottom_nav_item_clicked`, with its label,
 * before the item's `onClick`, as React's reports it.
 */
export const KozmosBottomNavigation = defineComponent({
  name: "KozmosBottomNavigation",
  inheritAttrs: false,
  props: {
    items: {
      type: Array as PropType<KozmosBottomNavigationItem[]>,
      required: true,
    },
    /**
     * How roomy the bar's items are. `compact`, the default, is an item at
     * least 64px tall, 6px in from its edges; `default` at least 72px, 8px in.
     */
    density: {
      type: String as PropType<KozmosBottomNavigationDensity | null>,
      default: "compact",
    },
    /**
     * Space between the bar's top line and its items, so a selected item's
     * fill clears the line (GAP-245).
     */
    inset: { type: Boolean, default: false },
  },
  slots: Object as SlotsType<{
    /**
     * React's `children`, which its bar takes from its DOM attributes and
     * never draws: the bar draws its `items` alone, so does this.
     */
    default?: () => VNode[];
  }>,
  setup(props, { attrs }) {
    const { trackEvent } = useKozmosAnalytics();
    return () => {
      const {
        class: className,
        "aria-label": ariaLabel,
        ...rest
      } = attrs as Record<string, unknown>;
      return h(
        "nav",
        {
          "aria-label": ariaLabel ?? BOTTOM_NAVIGATION_LABEL,
          "data-slot": "bottom-navigation",
          "data-inset": props.inset ? "" : undefined,
          class: cn(BOTTOM_NAVIGATION_CLASS, normalizeClass(className)),
          ...rest,
        },
        props.items.map((item, index) => {
          const disabled = Boolean(item.disabled);
          const selected = Boolean(item.active);
          return h(
            item.href ? "a" : "button",
            {
              key: index,
              "aria-current": selected ? "page" : undefined,
              "aria-disabled": disabled || undefined,
              class: bottomNavigationItemVariants({
                density: props.density ?? "compact",
                selected,
              }),
              "data-disabled": disabled || undefined,
              "data-selected": selected || undefined,
              "data-slot": "bottom-navigation-item",
              disabled: item.href ? undefined : disabled,
              href: item.href,
              onClick: (event: Event) => {
                if (disabled) {
                  event.preventDefault();
                  return;
                }
                trackEvent("BottomNavigation", "bottom_nav_item_clicked", {
                  label: item.label,
                });
                item.onClick?.();
              },
              tabindex: disabled ? -1 : undefined,
              type: item.href ? undefined : "button",
            },
            [
              h(
                "span",
                { "aria-hidden": "true", class: BOTTOM_NAVIGATION_ICON_CLASS },
                [item.icon] as VNodeArrayChildren,
              ),
              h("span", { class: BOTTOM_NAVIGATION_LABEL_CLASS }, item.label),
              item.badge
                ? h("span", { class: BOTTOM_NAVIGATION_BADGE_CLASS }, [
                    item.badge,
                  ] as VNodeArrayChildren)
                : null,
            ],
          );
        }),
      );
    };
  },
});
