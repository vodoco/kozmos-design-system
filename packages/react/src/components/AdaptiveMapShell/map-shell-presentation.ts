import * as React from "react";
import type { AdaptiveMapLayoutSnapshot } from "@kozmos-ds/product-contracts";

type Presentation = AdaptiveMapLayoutSnapshot["presentation"];
type Screen = AdaptiveMapLayoutSnapshot["screen"];

/**
 * How the map shell presents its panel: `bottom`, a sheet on a phone-sized
 * frame, or beside or apart from the map. Null outside a shell. Parts that
 * scroll read it to draw their scrollbar the way the presentation does
 * (decision 75, GAP-138/139). Internal: published by the shell, never a
 * product prop.
 */
export const MapShellPresentationContext =
  React.createContext<Presentation | null>(null);

/**
 * The kind of screen the map shell is on, by its own box: a phone on its side
 * has its panel beside the map and is still a phone. Set for the shell's
 * attribution, which draws less on a phone; null elsewhere. Internal: an app
 * reads `screen` from `onLayoutChange`.
 */
export const MapShellScreenContext = React.createContext<Screen | null>(null);

/**
 * The button that opens the map's information, handed by MapInfo to the shell
 * inside it (`triggerPlacement="shell"`), which draws it last in its top end
 * corner. Null with none. Internal.
 */
export const MapInfoTriggerContext =
  React.createContext<React.ReactElement | null>(null);

// Moved to recipes/scrollbar.ts, shared with @kozmos-ds/vue's KozmosCombobox:
// framework-free, so Vue builds it in.
export { scrollbarFor } from "../../recipes/scrollbar";
