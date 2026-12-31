import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { type VariantProps } from "class-variance-authority";
import { cn } from "../../utils";
// The recipe is shared with Vue's KozmosNavigationItem
// (recipes/navigation-item.ts).
import {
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
} from "../../recipes/navigation-item";
import {
  AI_BAR_STYLE,
  AI_MARK_CLASS,
  aiPaintId,
  aiPaintStyle,
} from "../../recipes/ai-colors";
import { AIPaint } from "../../utils/ai-paint";

export type NavigationItemState =
  | "default"
  | "hover"
  | "selected"
  | "focus"
  | "disabled";

export type NavigationItemContent =
  | "label"
  | "icon-label"
  | "icon-only"
  | "badge"
  | "trailing";

export type NavigationItemBadgeVariant = "pill" | "count" | "dot";

export interface NavigationItemProps
  extends
    Omit<React.HTMLAttributes<HTMLElement>, "children">,
    Omit<VariantProps<typeof navigationItemVariants>, "state"> {
  asChild?: boolean;
  badge?: React.ReactNode;
  /**
   * How `badge` is drawn. `pill`, the default, stands after the label.
   * `count` and `dot` are for a rail, where they stand on the icon's top end
   * corner whatever `content` says (GAP-504): `count` draws the badge as a
   * Counter, "3" or "99+", and `dot` draws a dot in its place. The badge's
   * words are read after the item's name either way, so with `dot` they are
   * what it means: `badge="New reply"`. Off a rail, or with no icon, an item
   * draws the pill.
   */
  badgeVariant?: NavigationItemBadgeVariant;
  children?: React.ReactNode;
  content?: NavigationItemContent;
  /**
   * How roomy a top or side item is. A rail item has one size and draws the
   * same with `compact` as without it: the 64px compact tile is retired, and
   * a rail item fills its rail (decision 42).
   */
  density?: VariantProps<typeof navigationItemVariants>["density"];
  disabled?: boolean;
  focusVisible?: boolean;
  href?: string;
  icon?: React.ReactNode;
  label?: React.ReactNode;
  selected?: boolean;
  state?: NavigationItemState;
  trailing?: React.ReactNode;
  /**
   * `ai` is the assistant's place (GAP-529): its icon, and the bar of a
   * selected rail item, wear AISearchButton's colours. Give it any icon drawn
   * in `currentColor`, as Kozmos's are; an image keeps its own. The label,
   * the badge and every state are as an item's, and disabled it is the grey.
   */
  variant?: "default" | "ai";
}

const NavigationItem = React.forwardRef<HTMLElement, NavigationItemProps>(
  (
    {
      "aria-current": ariaCurrent,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      asChild = false,
      badge,
      badgeVariant = "pill",
      children,
      className,
      content: contentProp,
      density = "default",
      disabled = false,
      focusVisible = false,
      href,
      icon,
      label,
      onClick,
      placement = "side",
      selected = false,
      state = "default",
      tabIndex,
      trailing,
      variant = "default",
      ...props
    },
    ref,
  ) => {
    const forcedSelected = state === "selected";
    const forcedDisabled = state === "disabled";
    const visualState = navigationItemVisualState({
      disabled,
      focusVisible,
      selected,
      state,
    });
    const isDisabled = disabled || forcedDisabled;
    const isSelected = selected || forcedSelected;
    const content = navigationItemContent(contentProp, {
      badge: Boolean(badge),
      icon: Boolean(icon),
      trailing: Boolean(trailing),
    });
    const isRail = placement === "rail";
    const isIconOnly = content === "icon-only";
    // With `asChild`, the one child (a router's link) becomes the item: it
    // takes the item's props, and the icon, label and badge go inside it.
    // Slot takes a single element, so they cannot be its siblings.
    const slotChild =
      asChild && React.isValidElement<{ children?: React.ReactNode }>(children)
        ? children
        : null;
    const labelContent =
      label ?? (slotChild ? slotChild.props.children : children);
    const shouldRenderIcon = content !== "label" && Boolean(icon);
    const badgeOnIcon =
      isRail && badgeVariant !== "pill" && shouldRenderIcon && Boolean(badge);
    const shouldRenderBadge =
      content === "badge" && Boolean(badge) && !badgeOnIcon;
    const shouldRenderTrailing = content === "trailing" && Boolean(trailing);
    const Comp: React.ElementType = asChild ? Slot : href ? "a" : "button";
    // A badge on the icon is read after the item's name, wherever the name
    // comes from: from a hidden line after the label, which a name from
    // aria-labelledby joins, or in aria-label itself.
    const badgeId = React.useId();
    const paintId = variant === "ai" && !isDisabled ? aiPaintId(badgeId) : null;
    const badgeInLabel =
      badgeOnIcon &&
      Boolean(ariaLabel) &&
      !ariaLabelledBy &&
      (typeof badge === "string" || typeof badge === "number");

    const handleClick = (event: React.MouseEvent<HTMLElement>) => {
      if (isDisabled) {
        event.preventDefault();
        return;
      }
      onClick?.(event);
    };

    const inner = (
      <>
        {shouldRenderIcon ? (
          <span
            aria-hidden="true"
            className={cn(
              navigationItemIconClass(isRail),
              badgeOnIcon && "relative",
              paintId && AI_MARK_CLASS,
            )}
            style={
              paintId
                ? (aiPaintStyle(paintId) as React.CSSProperties)
                : undefined
            }
          >
            {paintId ? <AIPaint id={paintId} /> : null}
            {icon}
            {badgeOnIcon ? (
              <span
                className={navigationItemMarkClass(
                  badgeVariant === "dot",
                  isDisabled,
                )}
                data-slot="navigation-item-mark"
              >
                {badgeVariant === "dot" ? null : badge}
              </span>
            ) : null}
          </span>
        ) : null}
        {!isIconOnly && labelContent ? (
          <span className={navigationItemLabelClass(isRail)}>
            {labelContent}
          </span>
        ) : null}
        {badgeOnIcon && !badgeInLabel ? (
          <span className="sr-only" id={ariaLabelledBy ? badgeId : undefined}>
            {NAVIGATION_ITEM_MARK_SEPARATOR}
            {badge}
          </span>
        ) : null}
        {shouldRenderBadge && !isIconOnly ? (
          <span className={navigationItemBadgeClass(isRail)}>{badge}</span>
        ) : null}
        {shouldRenderTrailing && !isIconOnly ? (
          <span className={navigationItemTrailingClass(isRail)}>
            {trailing}
          </span>
        ) : null}
        {isRail && visualState === "selected" ? (
          <span
            aria-hidden="true"
            className={NAVIGATION_ITEM_INDICATOR_CLASS}
            style={paintId ? AI_BAR_STYLE : undefined}
            data-slot="navigation-item-indicator"
          />
        ) : null}
      </>
    );

    return (
      <Comp
        ref={ref}
        aria-current={isSelected ? (ariaCurrent ?? "page") : ariaCurrent}
        aria-disabled={isDisabled || undefined}
        aria-label={
          badgeInLabel
            ? `${ariaLabel}${NAVIGATION_ITEM_MARK_SEPARATOR}${badge}`
            : ariaLabel
        }
        aria-labelledby={
          badgeOnIcon && ariaLabelledBy
            ? `${ariaLabelledBy} ${badgeId}`
            : ariaLabelledBy
        }
        className={cn(
          navigationItemVariants({
            density,
            placement,
            state: visualState,
            variant,
          }),
          className,
        )}
        data-disabled={isDisabled || undefined}
        data-content={content}
        data-placement={placement}
        data-selected={isSelected || undefined}
        disabled={!asChild && !href ? isDisabled : undefined}
        href={href}
        onClick={handleClick}
        tabIndex={isDisabled ? -1 : tabIndex}
        type={!asChild && !href ? "button" : undefined}
        {...props}
      >
        {slotChild ? React.cloneElement(slotChild, undefined, inner) : inner}
      </Comp>
    );
  },
);

NavigationItem.displayName = "NavigationItem";

export { NavigationItem };
export { navigationItemVariants } from "../../recipes/navigation-item";
