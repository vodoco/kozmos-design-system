/**
 * Sidebar's recipe: the classes a Kozmos sidebar and its regions draw with,
 * for every framework that draws one. React's `Sidebar` and Vue's
 * `KozmosSidebar` build their elements from it. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import { cn } from "../utils";

export type SidebarVariantValue = "expanded" | "rail";
export type SidebarInsetValue = "default" | "flush";

/** A sidebar's variant: its own, or a rail while it is collapsed. */
export const sidebarVariant = (
  variant: SidebarVariantValue | undefined,
  collapsed: boolean,
): SidebarVariantValue => variant ?? (collapsed ? "rail" : "expanded");

/** The `<aside>`. */
export const sidebarClass = ({
  collapsible,
  inset,
  variant,
}: {
  collapsible?: boolean;
  inset: SidebarInsetValue;
  variant: SidebarVariantValue;
}) =>
  cn(
    // On the surface, its edge at the inline end: the right in LTR,
    // the left in RTL.
    "flex h-full flex-col border-e bg-surface-0 py-6",
    inset === "flush" && "pt-0",
    // The rail is 96px and its NavigationItems fill it (decision 42),
    // so it has no inline padding; its header and footer stay centred.
    variant === "rail" ? "w-24 items-center" : "w-64 px-4",
    collapsible && "transition-[width]",
  );

export const SIDEBAR_HEADER_CLASS = "shrink-0";

/** The navigation's `<nav>`, the region that scrolls. */
export const sidebarNavigationClass = ({
  hasHeader,
  inset,
  variant,
}: {
  hasHeader: boolean;
  inset: SidebarInsetValue;
  variant: SidebarVariantValue;
}) =>
  cn(
    "min-h-0 flex-1 overflow-y-auto py-4",
    // A flush rail's first item at the edge: rail items ring their
    // focus inside themselves, where this scroller cannot clip it.
    // An expanded sidebar's items ring outside, so it keeps 16.
    inset === "flush" && !hasHeader && variant === "rail" && "pt-0",
    variant === "rail" && "self-stretch",
  );

export const SIDEBAR_TOOLS_CLASS = "shrink-0 border-t py-3";

export const SIDEBAR_FOOTER_CLASS = "shrink-0 border-t pt-3";
