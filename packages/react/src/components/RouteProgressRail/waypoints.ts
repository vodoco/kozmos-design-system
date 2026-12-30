import type { DirectionType } from "../DirectionStep/DirectionStep";

/** A host-owned transition; positions share the rail's distance/time basis. */
export interface RouteProgressWaypoint {
  id: string;
  position: number;
  type: DirectionType;
  /** Localized transport, destination floor and/or landmark description. */
  label: string;
}

// Which of them are valid and which are drawn: recipes/route-progress-rail.ts,
// shared with @kozmos-ds/vue.
export {
  railWaypoints,
  validWaypoints,
  visibleWaypoints,
} from "../../recipes/route-progress-rail";
