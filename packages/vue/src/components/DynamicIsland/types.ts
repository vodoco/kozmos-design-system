/**
 * DynamicIsland's public prop types, written out so the package's
 * declarations name nothing outside it. `types.check.ts` holds each to the
 * shared recipe's own type, so a state added there fails the typecheck here.
 */
export type KozmosDynamicIslandState = "compact" | "expanded" | "minimal";
