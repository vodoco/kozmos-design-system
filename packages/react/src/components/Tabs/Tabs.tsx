import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { useComposedRefs } from "@radix-ui/react-compose-refs";

import { cn } from "../../utils";
import { useKozmosAnalytics } from "../../utils/analytics";
import {
  revealFocusedTab,
  TABS_CONTENT_CLASS,
  TABS_LIST_CLASS,
  TABS_TRIGGER_CLASS,
  TABS_TRIGGER_ICON_CLASS,
  TABS_TRIGGER_ICON_SLOT,
  TABS_TRIGGER_WITH_ICON_CLASS,
  watchTabsList,
} from "../../recipes/tabs";

const Tabs: React.FC<
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root>
> = ({ onValueChange, ...props }) => {
  const { trackEvent } = useKozmosAnalytics();
  return (
    <TabsPrimitive.Root
      onValueChange={(value) => {
        trackEvent("Tabs", "tab_switched", { value });
        onValueChange?.(value);
      }}
      {...props}
    />
  );
};
Tabs.displayName = "Tabs";

const useLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, onFocus, ...props }, forwardedRef) => {
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const ref = useComposedRefs(forwardedRef, listRef);
  // The list's scrolling track (recipes/tabs.ts, GAP-254): marked
  // data-scrollable while it overflows, its selected tab kept in view.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    return watchTabsList(list);
  }, []);
  return (
    <TabsPrimitive.List
      ref={ref}
      className={cn(TABS_LIST_CLASS, className)}
      // Focus moving to a tab out of view brings it in, as the browser's own
      // focus scroll would, without moving the page (a tab focused with
      // preventScroll included).
      onFocus={(event) => {
        onFocus?.(event);
        revealFocusedTab(listRef.current, event.target);
      }}
      {...props}
    />
  );
});
TabsList.displayName = TabsPrimitive.List.displayName;

export interface TabsTriggerProps extends React.ComponentPropsWithoutRef<
  typeof TabsPrimitive.Trigger
> {
  /**
   * An icon over the tab's words (GAP-152): 20px, 4px above them, in their
   * colour. It is drawn only; the tab is named by its words. The active tab
   * stays decision 65's raised segment, and the list grows to hold it.
   */
  icon?: React.ReactNode;
}

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  TabsTriggerProps
>(({ className, icon, children, asChild, ...props }, ref) => {
  const hasIcon = icon !== undefined && icon !== null && icon !== false;
  const iconSlot = hasIcon ? (
    <span
      aria-hidden="true"
      data-slot={TABS_TRIGGER_ICON_SLOT}
      className={TABS_TRIGGER_ICON_CLASS}
    >
      {icon}
    </span>
  ) : null;
  // An `asChild` tab is the caller's element: with an icon, the icon goes
  // inside it, before its words, and the element stays the one child Radix
  // makes the tab. Without an icon the children pass through untouched.
  const content =
    hasIcon &&
    asChild &&
    React.isValidElement<{ children?: React.ReactNode }>(children) ? (
      React.cloneElement(children, undefined, iconSlot, children.props.children)
    ) : hasIcon && !asChild ? (
      <>
        {iconSlot}
        {children}
      </>
    ) : (
      children
    );
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      asChild={asChild}
      className={cn(
        TABS_TRIGGER_CLASS,
        hasIcon && TABS_TRIGGER_WITH_ICON_CLASS,
        className,
      )}
      {...props}
    >
      {content}
    </TabsPrimitive.Trigger>
  );
});
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(TABS_CONTENT_CLASS, className)}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
