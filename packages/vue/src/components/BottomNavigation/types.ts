import type { VNode } from "vue";

/**
 * BottomNavigation's public prop types, written out so the package's
 * declarations name nothing outside it. `types.check.ts` holds the density
 * to the shared recipe's own type.
 */

/** How roomy the bar's items are: `compact`, the default, or `default`. */
export type KozmosBottomNavigationDensity = "default" | "compact";

/**
 * One place in the bar. React's icon and badge are ReactNodes; Vue's are
 * text or a VNode (an icon drawn with `h`), what Vue draws inside the item.
 * The rest is React's to the letter: its words, where it links, whether it
 * is the current page or disabled, and what a press runs.
 */
export type KozmosBottomNavigationItem = {
  badge?: string | number | VNode | VNode[];
  disabled?: boolean;
  href?: string;
  icon: string | number | VNode | VNode[];
  label: string;
  onClick?: () => void;
  active?: boolean;
};
