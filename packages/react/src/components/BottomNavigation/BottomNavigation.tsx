import React from "react";
import { cn } from "../../utils";
// The recipe is shared with Vue's KozmosBottomNavigation
// (recipes/bottom-navigation.ts).
import {
  BOTTOM_NAVIGATION_BADGE_CLASS,
  BOTTOM_NAVIGATION_CLASS,
  BOTTOM_NAVIGATION_ICON_CLASS,
  BOTTOM_NAVIGATION_LABEL,
  BOTTOM_NAVIGATION_LABEL_CLASS,
  bottomNavigationItemVariants,
} from "../../recipes/bottom-navigation";
import { useKozmosAnalytics } from "../../utils/analytics";

export interface BottomNavigationProps extends React.HTMLAttributes<HTMLElement> {
  items: {
    badge?: React.ReactNode;
    disabled?: boolean;
    href?: string;
    icon: React.ReactNode;
    label: string;
    onClick?: () => void;
    active?: boolean;
  }[];
  /**
   * How roomy the bar's items are. `compact`, the default, is an item at
   * least 64px tall, 6px in from its edges; `default` is at least 72px tall,
   * 8px in. The bar keeps its own items (decision 42): the rail's side-menu
   * item, which has one size, is not what it draws.
   */
  density?: "default" | "compact" | null;
  /**
   * Space between the bar's top line and its items, 8, so a selected
   * item's fill clears the line (GAP-245). Off by default: the items meet
   * the line, as they always have.
   */
  inset?: boolean;
}

const BottomNavigation = React.forwardRef<HTMLElement, BottomNavigationProps>(
  (
    {
      "aria-label": ariaLabel = BOTTOM_NAVIGATION_LABEL,
      className,
      density = "compact",
      inset = false,
      items,
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();
    return (
      <nav
        ref={ref}
        aria-label={ariaLabel}
        data-slot="bottom-navigation"
        data-inset={inset ? "" : undefined}
        className={cn(BOTTOM_NAVIGATION_CLASS, className)}
        {...props}
      >
        {items.map((item, index) => {
          const disabled = Boolean(item.disabled);
          const selected = Boolean(item.active);
          const Item: React.ElementType = item.href ? "a" : "button";
          return (
            <Item
              key={index}
              aria-current={selected ? "page" : undefined}
              aria-disabled={disabled || undefined}
              className={bottomNavigationItemVariants({
                density: density ?? "compact",
                selected,
              })}
              data-disabled={disabled || undefined}
              data-selected={selected || undefined}
              data-slot="bottom-navigation-item"
              disabled={item.href ? undefined : disabled}
              href={item.href}
              onClick={(event: React.MouseEvent<HTMLElement>) => {
                if (disabled) {
                  event.preventDefault();
                  return;
                }
                trackEvent("BottomNavigation", "bottom_nav_item_clicked", {
                  label: item.label,
                });
                item.onClick?.();
              }}
              tabIndex={disabled ? -1 : undefined}
              type={item.href ? undefined : "button"}
            >
              <span aria-hidden="true" className={BOTTOM_NAVIGATION_ICON_CLASS}>
                {item.icon}
              </span>
              <span className={BOTTOM_NAVIGATION_LABEL_CLASS}>
                {item.label}
              </span>
              {item.badge ? (
                <span className={BOTTOM_NAVIGATION_BADGE_CLASS}>
                  {item.badge}
                </span>
              ) : null}
            </Item>
          );
        })}
      </nav>
    );
  },
);
BottomNavigation.displayName = "BottomNavigation";

export { BottomNavigation };
