import type {
  POIPresentation,
  POIResultPresentation,
} from "@kozmos-ds/product-contracts";

/** One result in the list, as React's POIResultListItem. */
export interface KozmosPOIResultListItem {
  poi: POIPresentation;
  result: POIResultPresentation;
}

/**
 * Several results that are one place to a visitor, drawn as a
 * KozmosPOIResultGroup: React's POIResultListGroup.
 */
export interface KozmosPOIResultListGroup {
  /** Stable across renders; the group's key. */
  id: string;
  /** Names the group for assistive technology, e.g. "Starbucks, 9 results". */
  label?: string;
  /** Its name in the header it shows when open: its first member's, left out. */
  name?: string;
  /** How many it holds, in that header: the number of members, left out. */
  resultCountLabel?: string;
  /** Members, representative first. The list does not reorder them. */
  items: readonly KozmosPOIResultListItem[];
  /** How many show while collapsed. */
  collapsedCount?: number;
  defaultExpanded?: boolean;
  /**
   * Whether the group is open. Give it to hold the group open yourself: a
   * group's own state cannot survive anything that unmounts the list.
   */
  expanded?: boolean;
}

/** A row or a group: React's POIResultListEntry. */
export type KozmosPOIResultListEntry =
  | KozmosPOIResultListItem
  | KozmosPOIResultListGroup;
