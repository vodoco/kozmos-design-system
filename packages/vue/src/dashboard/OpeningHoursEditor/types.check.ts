/**
 * Compile-time only: OpeningHoursEditor's public types equal the shared
 * recipe's (`#kozmos-dashboard-recipes`). vue-tsc fails here when they
 * differ; nothing here is exported or bundled.
 */
import type {
  OpeningHours,
  OpeningHoursDay,
  Weekday,
  WEEKDAYS as RECIPE_WEEKDAYS,
} from "#kozmos-dashboard-recipes";
import type { WEEKDAYS } from "./OpeningHoursEditor";
import type {
  KozmosOpeningHours,
  KozmosOpeningHoursDay,
  KozmosWeekday,
} from "./types";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Expect<T extends true> = T;

export type OpeningHoursEditorTypesMatchTheRecipe = [
  Expect<Equal<KozmosWeekday, Weekday>>,
  Expect<Equal<KozmosOpeningHoursDay, OpeningHoursDay>>,
  Expect<Equal<KozmosOpeningHours, OpeningHours>>,
  Expect<Equal<typeof WEEKDAYS, typeof RECIPE_WEEKDAYS>>,
];
