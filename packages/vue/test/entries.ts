import * as KozmosReactMain from "@kozmos-ds/react";
import * as KozmosReactDashboard from "@kozmos-ds/react/dashboard";
import * as KozmosVueMain from "../src/index";
import * as KozmosVueDashboard from "../src/dashboard/index";
import type { Entry } from "./ports";

/**
 * What each entry of the two packages exports, by the entry's name in
 * `ports.ts` (`Port.entry`): `main` is the package itself, `dashboard` its
 * `./dashboard`. The checks that hold Vue to React read every entry here,
 * so a module of either is held as a core part is.
 */
type Exports = Record<string, unknown>;
export const ENTRIES: Record<
  Entry,
  { react: Exports; vue: Exports; reactName: string; vueName: string }
> = {
  main: {
    react: KozmosReactMain,
    vue: KozmosVueMain,
    reactName: "@kozmos-ds/react",
    vueName: "@kozmos-ds/vue",
  },
  dashboard: {
    react: KozmosReactDashboard,
    vue: KozmosVueDashboard,
    reactName: "@kozmos-ds/react/dashboard",
    vueName: "@kozmos-ds/vue/dashboard",
  },
};

/** Every entry's exports together: no two entries export one name. */
const together = (side: "react" | "vue"): Exports =>
  Object.fromEntries(
    Object.values(ENTRIES).flatMap((entry) => Object.entries(entry[side])),
  );
export const REACT_EXPORTS = together("react");
export const VUE_EXPORTS = together("vue");
