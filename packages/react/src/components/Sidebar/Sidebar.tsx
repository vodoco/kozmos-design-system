import React from "react";
import { cn } from "../../utils";
// The recipe is shared with Vue's KozmosSidebar (recipes/sidebar.ts).
import {
  SIDEBAR_FOOTER_CLASS,
  SIDEBAR_HEADER_CLASS,
  SIDEBAR_TOOLS_CLASS,
  sidebarClass,
  sidebarNavigationClass,
} from "../../recipes/sidebar";

export interface SidebarProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  "content"
> {
  collapsed?: boolean;
  collapsible?: boolean;
  header?: React.ReactNode;
  navigation?: React.ReactNode;
  content?: React.ReactNode;
  tools?: React.ReactNode;
  footer?: React.ReactNode;
  /**
   * The room above the first slot (GAP-199). `"default"` pads the top as the
   * bottom is padded, 24; `"flush"` drops it: a rail with no header has its
   * first item flush under a fixed header, as Pointr Cloud draws its side
   * menu. The navigation keeps 16 more above it under a header, and in an
   * expanded sidebar, room for the ring its items draw outside themselves.
   * The bottom keeps its room either way.
   */
  inset?: "default" | "flush";
  variant?: "expanded" | "rail";
}

const Sidebar = React.forwardRef<HTMLElement, SidebarProps>(
  (
    {
      className,
      collapsed = false,
      collapsible,
      header,
      navigation,
      content,
      tools,
      footer,
      inset = "default",
      variant = collapsed ? "rail" : "expanded",
      children,
      ...props
    },
    ref,
  ) => {
    const navigationContent = navigation ?? content ?? children;

    return (
      <aside
        ref={ref}
        data-slot="sidebar"
        data-collapsed={variant === "rail" ? "true" : undefined}
        data-collapsible={collapsible ? "true" : undefined}
        className={cn(sidebarClass({ collapsible, inset, variant }), className)}
        {...props}
      >
        {header ? (
          <div data-slot="sidebar-header" className={SIDEBAR_HEADER_CLASS}>
            {header}
          </div>
        ) : null}
        {navigationContent ? (
          <nav
            data-slot="sidebar-navigation"
            className={sidebarNavigationClass({
              hasHeader: Boolean(header),
              variant,
            })}
          >
            {navigationContent}
          </nav>
        ) : null}
        {tools ? (
          <div data-slot="sidebar-tools" className={SIDEBAR_TOOLS_CLASS}>
            {tools}
          </div>
        ) : null}
        {footer ? (
          <div data-slot="sidebar-footer" className={SIDEBAR_FOOTER_CLASS}>
            {footer}
          </div>
        ) : null}
      </aside>
    );
  },
);
Sidebar.displayName = "Sidebar";

export { Sidebar };
