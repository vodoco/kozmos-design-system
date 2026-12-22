import type {
  POIPresentation,
  POIResultPresentation,
} from "@kozmos-ds/product-contracts";

/** One member of a group: a place and its result, as React's POIResultGroupItem. */
export interface KozmosPOIResultGroupItem {
  poi: POIPresentation;
  result: POIResultPresentation;
}
