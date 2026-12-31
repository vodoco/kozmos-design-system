import { createContext, useContext } from "react";
import type { ThemeDensity } from "../components/ThemeProvider/ThemeProvider";
import { DensityContext } from "./density-context";

/** The density of the AICompanionPanel an element renders in, if any. */
export const AssistantDensityContext = createContext<ThemeDensity | undefined>(
  undefined,
);

/**
 * The density a part of the assistant draws at (GAP-500). Asked for nothing,
 * it is its panel's, and touch outside one: the SDK's parts are touch on any
 * page (decision 89), and only a product that asks gets another. `inherit` is
 * the density around it, the page's or a DensityScope's, touch where there is
 * none.
 *
 * The one way an SDK part takes a density of its own
 * (scripts/lib/sdk-density-static.mjs).
 */
export function useAssistantDensity(
  asked?: ThemeDensity | "inherit",
): ThemeDensity {
  const around = useContext(DensityContext);
  const panel = useContext(AssistantDensityContext);
  return (asked === "inherit" ? around : (asked ?? panel)) ?? "touch";
}
