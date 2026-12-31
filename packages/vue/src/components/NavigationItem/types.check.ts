/**
 * Compile-time only: each of NavigationItem's public types equals the shared
 * recipe's (`#kozmos-recipes`). vue-tsc fails here when they differ; nothing
 * here is exported or bundled.
 */
import type {
  NavigationItemBadgeVariantValue,
  NavigationItemContentValue,
  NavigationItemDensityValue,
  NavigationItemPlacementValue,
  NavigationItemStateValue,
  NavigationItemVariantValue,
} from "#kozmos-recipes";
import type {
  KozmosNavigationItemBadgeVariant,
  KozmosNavigationItemContent,
  KozmosNavigationItemDensity,
  KozmosNavigationItemPlacement,
  KozmosNavigationItemState,
  KozmosNavigationItemVariant,
} from "./types";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Expect<T extends true> = T;

export type NavigationItemTypesMatchTheRecipe = [
  Expect<Equal<KozmosNavigationItemPlacement, NavigationItemPlacementValue>>,
  Expect<Equal<KozmosNavigationItemDensity, NavigationItemDensityValue>>,
  Expect<Equal<KozmosNavigationItemState, NavigationItemStateValue>>,
  Expect<Equal<KozmosNavigationItemContent, NavigationItemContentValue>>,
  Expect<Equal<KozmosNavigationItemVariant, NavigationItemVariantValue>>,
  Expect<
    Equal<KozmosNavigationItemBadgeVariant, NavigationItemBadgeVariantValue>
  >,
];
