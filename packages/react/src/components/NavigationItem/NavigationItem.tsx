import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { type VariantProps } from "class-variance-authority";
import { cn } from "../../utils";
// The recipe is shared with Vue's KozmosNavigationItem
// (recipes/navigation-item.ts).
import {
  NAVIGATION_ITEM_INDICATOR_CLASS,
  navigationItemBadgeClass,
  navigationItemContent,
  navigationItemIconClass,
  navigationItemLabelClass,
  navigationItemTrailingClass,
  navigationItemVariants,
  navigationItemVisualState,
} from "../../recipes/navigation-item";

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

export interface NavigationItemProps
  extends
    Omit<React.HTMLAttributes<HTMLElement>, "children">,
    Omit<VariantProps<typeof navigationItemVariants>, "state"> {
  asChild?: boolean;
  badge?: React.ReactNode;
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
}

const NavigationItem = React.forwardRef<HTMLElement, NavigationItemProps>(
  (
    {
      "aria-current": ariaCurrent,
      asChild = false,
      badge,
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
    const shouldRenderBadge = content === "badge" && Boolean(badge);
    const shouldRenderTrailing = content === "trailing" && Boolean(trailing);
    const Comp: React.ElementType = asChild ? Slot : href ? "a" : "button";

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
          <span aria-hidden="true" className={navigationItemIconClass(isRail)}>
            {icon}
          </span>
        ) : null}
        {!isIconOnly && labelContent ? (
          <span className={navigationItemLabelClass(isRail)}>
            {labelContent}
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
        className={cn(
          navigationItemVariants({
            density,
            placement,
            state: visualState,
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
