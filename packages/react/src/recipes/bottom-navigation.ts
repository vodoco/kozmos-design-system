/**
 * BottomNavigation's recipe: the classes a Kozmos bottom bar and its items
 * draw with, for every framework that draws one. React's `BottomNavigation`
 * and Vue's `KozmosBottomNavigation` build their elements from it.
 * Framework-free (`recipes.framework-free.test.ts`).
 */
import { cva } from "class-variance-authority";

export type BottomNavigationDensityValue = "default" | "compact";

/** The bar's name when the product gives none. */
export const BOTTOM_NAVIGATION_LABEL = "Bottom navigation";

// As Figma's bar: as tall as its items, 64 compact and 72 at the default
// density, with its top line drawn inside, over the items
// (.kozmos-bottom-navigation). A fixed 64 with a border on top held the
// default density's 72 items spilling out of it, over its top edge, and the
// compact 64 ones by half a pixel (site GAP-68). The same rule keeps the
// items above the bottom safe area.
export const BOTTOM_NAVIGATION_CLASS =
  "kozmos-bottom-navigation fixed bottom-0 left-0 right-0 z-50 flex min-h-16 items-center justify-around gap-1 bg-background px-2";

// The bar's own items (decision 42). They were NavigationItem's compact rail
// tiles until the rail took the dashboard side menu's design; the bar keeps
// the tile it had: an icon over an 11px label on 14px lines, sharing the
// bar's width, 6px in from its edges (8px at the default density), a selected
// one on the muted fill.
export const bottomNavigationItemVariants = cva(
  "relative inline-flex h-full w-auto min-w-0 flex-1 select-none flex-col items-center justify-center gap-1 rounded-control text-center text-[11px] font-medium outline-none ring-offset-background transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
  {
    variants: {
      density: {
        default: "min-h-[72px] px-2 py-2",
        compact: "min-h-16 px-1.5 py-1.5",
      },
      selected: {
        // A named exception (contrast-contract.json's hoverFillExceptions):
        // selected keeps muted, as its theme 600 label reads 3.83:1 on the
        // dark hover fill: the owner's ruling of 9 Nov (decision 173).
        true: "bg-muted text-primary",
        false:
          "text-foreground hover:bg-hover-fill/70 hover:text-foreground active:bg-hover-fill",
      },
    },
    defaultVariants: {
      density: "compact",
      selected: false,
    },
  },
);

export const BOTTOM_NAVIGATION_ICON_CLASS =
  "flex h-6 w-6 shrink-0 items-center justify-center text-current";

export const BOTTOM_NAVIGATION_LABEL_CLASS =
  "line-clamp-2 min-w-0 max-w-full text-balance leading-[14px]";

export const BOTTOM_NAVIGATION_BADGE_CLASS =
  "inline-flex shrink-0 items-center justify-center rounded-pill border border-border bg-background px-1.5 text-xs leading-5 text-foreground";
