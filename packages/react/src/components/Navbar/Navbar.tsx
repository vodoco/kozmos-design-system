import React from "react";
import { cn } from "../../utils";
// The recipe is shared with Vue's KozmosNavbar (recipes/navbar.ts).
import {
  NAVBAR_CLASS,
  NAVBAR_CONTEXT_CLASS,
  NAVBAR_LEADING_CLASS,
  NAVBAR_LOGO_CLASS,
  NAVBAR_NAVIGATION_CLASS,
  NAVBAR_PRIMARY_ACTION_CLASS,
  NAVBAR_TRAILING_CLASS,
  NAVBAR_TRAILING_GROUP_CLASS,
} from "../../recipes/navbar";

export interface NavbarProps extends React.HTMLAttributes<HTMLElement> {
  /** Accessible name for the navigation landmark. */
  navigationLabel?: string;
  logo?: React.ReactNode;
  /**
   * Sets `logo` in a column as wide as Sidebar's rail, from the bar's edge
   * (GAP-208), over a rail at the page's start: the logo centred over the
   * rail's items, and what follows past the rail. A column is either the
   * rail's or it isn't, so this takes no length. Logical: the column is at
   * the right in right to left.
   */
  logoInset?: boolean;
  context?: React.ReactNode;
  /** @deprecated Use context instead. */
  site?: React.ReactNode;
  navigation?: React.ReactNode;
  /**
   * Where the navigation sits in the room between the leading slots and the
   * trailing ones (GAP-196). `"center"`, the default, centres it; `"start"`
   * sets it right after the logo, context and primary action; `"end"` beside
   * the actions, utilities and account, as Pointr Cloud draws its main
   * sections. Logical: start and end follow the reading direction, so
   * `"end"` is the left in right to left.
   */
  navigationAlign?: "start" | "center" | "end";
  primaryAction?: React.ReactNode;
  actions?: React.ReactNode;
  utilities?: React.ReactNode;
  account?: React.ReactNode;
}

const Navbar = React.forwardRef<HTMLElement, NavbarProps>(
  (
    {
      className,
      context,
      logo,
      logoInset = false,
      site,
      navigation,
      navigationAlign = "center",
      primaryAction,
      actions,
      utilities,
      account,
      children,
      navigationLabel = "Main navigation",
      ...props
    },
    ref,
  ) => {
    const navigationContent = navigation ?? children;
    const contextContent = context ?? site;
    const hasTrailing = actions || utilities || account;

    return (
      <header
        ref={ref}
        data-slot="navbar"
        className={cn(NAVBAR_CLASS, className)}
        {...props}
      >
        <div data-slot="navbar-leading" className={NAVBAR_LEADING_CLASS}>
          {logo ? (
            <div
              data-slot="navbar-logo"
              data-inset={logoInset || undefined}
              className={NAVBAR_LOGO_CLASS}
            >
              {logo}
            </div>
          ) : null}
          {contextContent ? (
            <div data-slot="navbar-context" className={NAVBAR_CONTEXT_CLASS}>
              {contextContent}
            </div>
          ) : null}
          {primaryAction ? (
            <div
              data-slot="navbar-primary-action"
              className={NAVBAR_PRIMARY_ACTION_CLASS}
            >
              {primaryAction}
            </div>
          ) : null}
          {navigationContent ? (
            <nav
              data-slot="navbar-navigation"
              aria-label={navigationLabel}
              data-align={navigationAlign}
              className={NAVBAR_NAVIGATION_CLASS}
            >
              {navigationContent}
            </nav>
          ) : null}
        </div>
        {hasTrailing ? (
          <div data-slot="navbar-trailing" className={NAVBAR_TRAILING_CLASS}>
            {actions ? (
              <div
                data-slot="navbar-actions"
                className={NAVBAR_TRAILING_GROUP_CLASS}
              >
                {actions}
              </div>
            ) : null}
            {utilities ? (
              <div
                data-slot="navbar-utilities"
                className={NAVBAR_TRAILING_GROUP_CLASS}
              >
                {utilities}
              </div>
            ) : null}
            {account ? (
              <div
                data-slot="navbar-account"
                className={NAVBAR_TRAILING_GROUP_CLASS}
              >
                {account}
              </div>
            ) : null}
          </div>
        ) : null}
      </header>
    );
  },
);
Navbar.displayName = "Navbar";

export { Navbar };
