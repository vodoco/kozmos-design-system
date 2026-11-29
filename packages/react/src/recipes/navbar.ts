/**
 * Navbar's recipe: the classes a Kozmos navbar and its slots draw with, for
 * every framework that draws one. The bar is drawn by the stylesheet's own
 * rules (`.kozmos-navbar…`). React's `Navbar` and Vue's `KozmosNavbar` build
 * their elements from it. Framework-free (`recipes.framework-free.test.ts`).
 */

export const NAVBAR_CLASS = "kozmos-reset kozmos-navbar";
export const NAVBAR_LEADING_CLASS = "kozmos-reset kozmos-navbar-leading";
export const NAVBAR_LOGO_CLASS = "kozmos-reset kozmos-navbar-logo";
export const NAVBAR_CONTEXT_CLASS = "kozmos-reset kozmos-navbar-context";
export const NAVBAR_PRIMARY_ACTION_CLASS =
  "kozmos-reset kozmos-navbar-primary-action";
export const NAVBAR_NAVIGATION_CLASS = "kozmos-reset kozmos-navbar-navigation";
export const NAVBAR_TRAILING_CLASS = "kozmos-reset kozmos-navbar-trailing";
/** The actions, utilities and account: boxes that draw none of their own. */
export const NAVBAR_TRAILING_GROUP_CLASS = "contents";
