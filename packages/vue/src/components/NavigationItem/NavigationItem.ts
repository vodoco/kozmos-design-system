import {
  Comment,
  defineComponent,
  h,
  isVNode,
  normalizeClass,
  useId,
  type PropType,
  type SlotsType,
  type VNode,
  type VNodeArrayChildren,
} from "vue";
import { Slot } from "reka-ui";
import {
  AI_BAR_STYLE,
  AI_MARK_CLASS,
  aiPaintId,
  aiPaintStyle,
  cn,
  NAVIGATION_ITEM_INDICATOR_CLASS,
  NAVIGATION_ITEM_MARK_SEPARATOR,
  navigationItemBadgeClass,
  navigationItemContent,
  navigationItemIconClass,
  navigationItemLabelClass,
  navigationItemMarkClass,
  navigationItemTrailingClass,
  navigationItemVariants,
  navigationItemVisualState,
} from "#kozmos-recipes";
import { aiPaint } from "../shared/aiPaint";
import { callAll } from "../shared/listeners";
import { slotText } from "../Progress/slot-text";
import type {
  KozmosNavigationItemBadgeVariant,
  KozmosNavigationItemContent,
  KozmosNavigationItemDensity,
  KozmosNavigationItemPlacement,
  KozmosNavigationItemState,
  KozmosNavigationItemVariant,
} from "./types";

/** The one element an `as-child` item is drawn on: the slot's first. */
function slotChild(nodes: VNode[] | undefined): VNode | null {
  for (const node of nodes ?? []) {
    if (!isVNode(node) || typeof node.type === "symbol") continue;
    return node;
  }
  return null;
}

/** What a child was given to draw inside it: its children, or its slot's. */
function childContent(child: VNode): unknown {
  const { children } = child;
  if (children === null || children === undefined) return undefined;
  if (typeof children === "string" || Array.isArray(children)) return children;
  const slot = (children as { default?: () => unknown }).default;
  return typeof slot === "function" ? slot() : undefined;
}

/** Whether a label draws nothing: none given, or a slot of comments alone. */
const isEmpty = (content: unknown): boolean =>
  content === undefined ||
  content === null ||
  content === "" ||
  content === false ||
  (Array.isArray(content) &&
    content.every(
      (node) => isEmpty(node) || (isVNode(node) && node.type === Comment),
    ));

/**
 * Vue's counterpart of React's NavigationItem: one place in a top bar, a side
 * list or a rail (decision 42), drawn from the same recipe
 * (`recipes/navigation-item.ts`): a `<button>`, or an `<a>` with `href`, its
 * icon, label, badge or trailing content inside, as `content` decides (from
 * what it is given when it is not set). `selected` marks it the page
 * (`aria-current="page"`, unless the app names another) and, on a rail,
 * draws its bar at the inline end, the left in right to left. `disabled`
 * keeps it out of the Tab order, says so, and runs none of its `@click`
 * listeners, preventing the link's navigation, as React's does. `state`
 * draws a state whatever the pointer and focus do, for docs and Figma.
 *
 * `as-child` draws the item on its one child (a router's link), with the
 * icon, label and badge inside it, through Reka UI's Slot as React's does
 * through Radix's. The child's own `@click` runs before the item's, as
 * Radix's Slot runs the child's handler first, where Reka's would run the
 * item's first.
 */
export const KozmosNavigationItem = defineComponent({
  name: "KozmosNavigationItem",
  inheritAttrs: false,
  props: {
    asChild: { type: Boolean, default: false },
    /**
     * How the badge is drawn. `pill`, the default, stands after the label.
     * `count` and `dot` are for a rail, where they stand on the icon's top
     * end corner whatever `content` says (GAP-504): `count` draws the badge
     * as a Counter, "3" or "99+", and `dot` draws a dot in its place. The
     * badge's words are read after the item's name either way, so with `dot`
     * they are what it means. Off a rail, or with no icon, an item draws the
     * pill.
     */
    badgeVariant: {
      type: String as PropType<KozmosNavigationItemBadgeVariant>,
      default: "pill",
    },
    content: {
      type: String as PropType<KozmosNavigationItemContent>,
      default: undefined,
    },
    /**
     * How roomy a top or side item is. A rail item has one size and draws
     * the same with `compact` as without it (decision 42).
     */
    density: {
      type: String as PropType<KozmosNavigationItemDensity>,
      default: "default",
    },
    disabled: { type: Boolean, default: false },
    focusVisible: { type: Boolean, default: false },
    href: { type: String, default: undefined },
    selected: { type: Boolean, default: false },
    state: {
      type: String as PropType<KozmosNavigationItemState>,
      default: "default",
    },
    placement: {
      type: String as PropType<KozmosNavigationItemPlacement>,
      default: "side",
    },
    /**
     * `ai` is the assistant's place (GAP-529): its icon, and the bar of a
     * selected rail item, wear AISearchButton's colours. Give it any icon
     * drawn in `currentColor`, as Kozmos's are; an image keeps its own. The
     * label, the badge and every state are as an item's, and disabled it is
     * the grey.
     */
    variant: {
      type: String as PropType<KozmosNavigationItemVariant>,
      default: "default",
    },
  },
  slots: Object as SlotsType<{
    /**
     * The badge, with `content="badge"`, or on a rail item's icon with
     * `badge-variant="count"` or `"dot"`.
     */
    badge?: () => VNode[];
    /** The label, as React's `children`; with `as-child`, the one child. */
    default?: () => VNode[];
    /** The icon, drawn hidden from assistive technology. */
    icon?: () => VNode[];
    /** The label, in place of the default slot's. */
    label?: () => VNode[];
    /** The trailing content, with `content="trailing"`. */
    trailing?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const badgeId = useId();
    return () => {
      const {
        class: className,
        "aria-current": ariaCurrent,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        onClick,
        tabindex,
        tabIndex,
        ...rest
      } = attrs as Record<string, unknown>;
      const visualState = navigationItemVisualState({
        disabled: props.disabled,
        focusVisible: props.focusVisible,
        selected: props.selected,
        state: props.state,
      });
      const isDisabled = props.disabled || props.state === "disabled";
      const paintId =
        props.variant === "ai" && !isDisabled ? aiPaintId(badgeId) : null;
      const isSelected = props.selected || props.state === "selected";
      const content = navigationItemContent(props.content, {
        badge: Boolean(slots.badge),
        icon: Boolean(slots.icon),
        trailing: Boolean(slots.trailing),
      });
      const isRail = props.placement === "rail";
      const isIconOnly = content === "icon-only";
      const defaultNodes = slots.default?.();
      const child = props.asChild ? slotChild(defaultNodes) : null;
      const labelContent = slots.label
        ? slots.label()
        : child
          ? childContent(child)
          : defaultNodes;

      // A badge on the icon is read after the item's name, wherever the name
      // comes from: from a hidden line after the label, which a name from
      // aria-labelledby joins, or in aria-label itself.
      const badgeOnIcon =
        isRail &&
        props.badgeVariant !== "pill" &&
        content !== "label" &&
        Boolean(slots.icon) &&
        !isEmpty(slots.badge?.());
      const badgeText =
        badgeOnIcon && ariaLabel && !ariaLabelledBy
          ? slotText(slots.badge?.())
          : undefined;

      const handleClick = (event: Event) => {
        if (isDisabled) {
          event.preventDefault();
          return;
        }
        callAll(onClick, event);
      };

      const inner: VNodeArrayChildren = [
        content !== "label" && slots.icon
          ? h(
              "span",
              {
                "aria-hidden": "true",
                class: cn(
                  navigationItemIconClass(isRail),
                  badgeOnIcon && "relative",
                  paintId && AI_MARK_CLASS,
                ),
                // Only when there is one: an empty one is written style="".
                ...(paintId ? { style: aiPaintStyle(paintId) } : {}),
              },
              [
                paintId ? aiPaint(paintId) : null,
                slots.icon(),
                badgeOnIcon
                  ? h(
                      "span",
                      {
                        class: navigationItemMarkClass(
                          props.badgeVariant === "dot",
                          isDisabled,
                        ),
                        "data-slot": "navigation-item-mark",
                      },
                      props.badgeVariant === "dot"
                        ? undefined
                        : slots.badge?.(),
                    )
                  : null,
              ],
            )
          : null,
        !isIconOnly && !isEmpty(labelContent)
          ? h(
              "span",
              { class: navigationItemLabelClass(isRail) },
              labelContent as VNodeArrayChildren,
            )
          : null,
        badgeOnIcon && badgeText === undefined
          ? h(
              "span",
              { class: "sr-only", id: ariaLabelledBy ? badgeId : undefined },
              [NAVIGATION_ITEM_MARK_SEPARATOR, slots.badge?.()],
            )
          : null,
        content === "badge" && slots.badge && !isIconOnly && !badgeOnIcon
          ? h(
              "span",
              { class: navigationItemBadgeClass(isRail) },
              slots.badge(),
            )
          : null,
        content === "trailing" && slots.trailing && !isIconOnly
          ? h(
              "span",
              { class: navigationItemTrailingClass(isRail) },
              slots.trailing(),
            )
          : null,
        isRail && visualState === "selected"
          ? h("span", {
              "aria-hidden": "true",
              class: NAVIGATION_ITEM_INDICATOR_CLASS,
              "data-slot": "navigation-item-indicator",
              ...(paintId ? { style: AI_BAR_STYLE } : {}),
            })
          : null,
      ];

      const ownTabIndex = tabIndex ?? tabindex;
      const drawn = {
        "aria-current": isSelected ? (ariaCurrent ?? "page") : ariaCurrent,
        "aria-disabled": isDisabled || undefined,
        "aria-label":
          badgeText === undefined
            ? ariaLabel
            : `${ariaLabel as string}${NAVIGATION_ITEM_MARK_SEPARATOR}${badgeText}`,
        "aria-labelledby":
          badgeOnIcon && ariaLabelledBy
            ? `${ariaLabelledBy as string} ${badgeId}`
            : ariaLabelledBy,
        class: cn(
          navigationItemVariants({
            density: props.density,
            placement: props.placement,
            state: visualState,
            variant: props.variant,
          }),
          normalizeClass(className),
        ),
        "data-disabled": isDisabled || undefined,
        "data-content": content,
        "data-placement": props.placement,
        "data-selected": isSelected || undefined,
        disabled: !props.asChild && !props.href ? isDisabled : undefined,
        href: props.href,
        tabindex: isDisabled ? -1 : ownTabIndex,
        type: !props.asChild && !props.href ? "button" : undefined,
        ...rest,
      };

      if (props.asChild) {
        if (!child)
          return h(Slot, { ...drawn, onClick: handleClick }, () => inner);
        // The child drawn with the item's content inside it. Each listener
        // the child and the item both have runs the child's first and the
        // item's after, as Radix's Slot composes them (Reka's would run the
        // item's first); Reka's Slot merges the rest of the item's
        // attributes onto it.
        const childProps: Record<string, unknown> = { ...(child.props ?? {}) };
        const slotted: Record<string, unknown> = {};
        const own = { ...drawn, onClick: handleClick } as Record<
          string,
          unknown
        >;
        for (const [key, value] of Object.entries(own)) {
          if (!/^on[A-Z]/.test(key) || childProps[key] === undefined) {
            slotted[key] = value;
            continue;
          }
          const first = childProps[key];
          childProps[key] = (event: Event) => {
            callAll(first, event);
            callAll(value, event);
          };
        }
        const rebuilt =
          typeof child.type === "string"
            ? h(child.type, childProps, inner)
            : h(child.type as never, childProps, { default: () => inner });
        return h(Slot, slotted, () => [rebuilt]);
      }
      return h(
        props.href ? "a" : "button",
        { ...drawn, onClick: handleClick },
        inner,
      );
    };
  },
});
