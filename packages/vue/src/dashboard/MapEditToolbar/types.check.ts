/**
 * Compile-time only: MapEditToolbar's items hold what the shared recipe
 * (`#kozmos-dashboard-recipes`) reads of them, and only an icon beside it.
 * vue-tsc fails here when they differ; nothing here is exported or bundled.
 */
import type { MapEditToolbarEntry } from "#kozmos-dashboard-recipes";
import type {
  KozmosMapEditToolbarAction,
  KozmosMapEditToolbarDivider,
  KozmosMapEditToolbarItem,
  KozmosMapEditToolbarTool,
} from "./types";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Expect<T extends true> = T;
type Plain<T> = { [K in keyof T]: T[K] };

export type MapEditToolbarTypesMatchTheRecipe = [
  Expect<
    Equal<
      Plain<Omit<KozmosMapEditToolbarTool, "icon">>,
      Plain<Omit<MapEditToolbarEntry, "type"> & { type: "tool" }>
    >
  >,
  Expect<
    Equal<
      Plain<Omit<KozmosMapEditToolbarAction, "icon">>,
      Plain<Omit<MapEditToolbarEntry, "type"> & { type: "action" }>
    >
  >,
  Expect<
    Equal<
      KozmosMapEditToolbarItem["type"],
      MapEditToolbarEntry["type"] | KozmosMapEditToolbarDivider["type"]
    >
  >,
];
