import React from "react";
import type {
  POIPresentation,
  POIResultAction,
  POIResultPresentation,
} from "@kozmos-ds/product-contracts";
import { ChevronDown } from "@kozmos-ds/icons";
import { POIResultCard, type POIResultCardProps } from "../POIResultCard";
import { cn } from "../../utils";
import { DensityScope } from "../../theme/DensityScope";
import {
  defaultPOIResultGroupShowMoreLabel,
  POI_RESULT_GROUP_CLASS,
  POI_RESULT_GROUP_COUNT_CLASS,
  POI_RESULT_GROUP_HIDE_CLASS,
  POI_RESULT_GROUP_LIST_CLASS,
  POI_RESULT_GROUP_NAME_CLASS,
  POI_RESULT_GROUP_TITLE_CLASS,
  POI_RESULT_GROUP_TOGGLE_CLASS,
  POI_RESULT_GROUP_TOGGLE_LABEL_CLASS,
  poiResultGroupChevronClasses,
  poiResultGroupHeading,
  poiResultGroupRowClasses,
  poiResultGroupShown,
} from "../../recipes/poi-result-group";
import {
  clearPOIResultGroupHeader,
  POI_RESULT_GROUP_HEADER_CLASS,
  returnToPOIResultGroup,
  type POIResultGroupReturn,
} from "../../recipes/poi-result-scroll";

export interface POIResultGroupItem {
  poi: POIPresentation;
  result: POIResultPresentation;
}

export interface POIResultGroupProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  "onSelect"
> {
  /**
   * Every member, representative first.
   *
   * Which one represents the group is the product's decision — nearest by
   * walking distance when there is a blue dot, otherwise the one on the
   * current level — so this takes them in the order it should show them and
   * does not reorder.
   */
  items: readonly POIResultGroupItem[];
  onSelect: (poiId: string) => void;
  /** A double tap on a result opens its details: POIResultCard's `onOpen` (decision 72). */
  onOpen?: (poiId: string) => void;
  onAction?: (action: POIResultAction, poiId: string) => void;
  /** Run one of the product's own actions, a member's `hostActions`: POIResultCard's `onHostAction`. */
  onHostAction?: (actionId: string, poiId: string) => void;
  /** The icons the members' host actions draw, by name: POIResultCard's `hostActionIcons`. Web only (decision 140): named imports (decision 121). */
  hostActionIcons?: POIResultCardProps["hostActionIcons"];
  /** How many members show while collapsed. */
  collapsedCount?: number;
  defaultExpanded?: boolean;
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Given the number still hidden. */
  showMoreLabel?: (hidden: number) => string;
  hideLabel?: string;
  /** Names the group for assistive technology, e.g. "Starbucks, 9 results". */
  label?: string;
  /**
   * The group's name, drawn in the header an open group shows above its
   * members (decision 293). Left out, it is the first member's name.
   */
  name?: string;
  /**
   * How many results the group holds, drawn after its name in the header, in
   * the visitor's language. Left out, it is the number of members.
   */
  resultCountLabel?: string;
  featuredLabel?: string;
  /** Localized explicit staff-language disclosure, forwarded to every member. */
  languageNotListedLabel?: string;
  actionsLabel?: string;
  currentFloorId?: string;
  /** Each member's words for a walk shown as a band: POIResultCard's. */
  travelTimeBandLabels?: POIResultCardProps["travelTimeBandLabels"];
  /**
   * Number each member with its `result.resultIndex`, in its corner tab:
   * POIResultCard's `numbered`, given to every member. POIResultList passes
   * its own.
   */
  numbered?: boolean;
  /** Forward the SDK presentation to every member, without changing product numbering. */
  presentationStyle?: POIResultCardProps["presentationStyle"];
  /**
   * Names the members' ids apart from another rendering of the same places
   * on the page: POIResultCard's, given to every member. POIResultList passes
   * its own.
   */
  idPrefix?: string;
}

/**
 * One venue, many branches.
 *
 * An airport has five Starbucks and a visitor asking for coffee does not want
 * five rows, nor the same name scattered through the list. The group shows one
 * — the product's choice of representative — and folds the rest behind a
 * count, which is the count of what is HIDDEN, not of the group.
 *
 * The container draws the border and the members draw none, separated by
 * dividers: nine bordered cards inside one bordered box reads as a mistake.
 * The members are ordinary POIResultCards, so a grouped result opens the same
 * details and offers the same actions as an ungrouped one.
 *
 * Open, it has a header above its members: its name, its count and Hide,
 * which stays at the top of whatever scrolls for as long as the group is in
 * view (decision 293), so a group of 250 is folded from anywhere in it. Hide,
 * there or at the group's end, folds it, goes back to it and puts focus on
 * its Show more. `--kozmos-poi-result-group-header-top` says how far down the
 * header sticks, for a product that pins something of its own there.
 *
 * Nothing here is specific to a brand. A group is a list with a representative
 * and a remainder, which is as true of "other floors" or "similar places" as
 * it is of Starbucks.
 */
const POIResultGroup = React.forwardRef<HTMLElement, POIResultGroupProps>(
  (
    {
      className,
      items,
      onSelect,
      onOpen,
      onAction,
      onHostAction,
      hostActionIcons,
      collapsedCount = 1,
      defaultExpanded = false,
      expanded,
      onExpandedChange,
      showMoreLabel = defaultPOIResultGroupShowMoreLabel,
      hideLabel = "Hide",
      label,
      name,
      resultCountLabel,
      featuredLabel,
      languageNotListedLabel,
      actionsLabel,
      currentFloorId,
      travelTimeBandLabels,
      numbered,
      presentationStyle = "sdk",
      idPrefix,
      onFocus,
      ...props
    },
    ref,
  ) => {
    const [uncontrolled, setUncontrolled] = React.useState(defaultExpanded);
    const isControlled = expanded !== undefined;
    const open = isControlled ? expanded : uncontrolled;
    const listId = React.useId();

    const { hidden, shown } = poiResultGroupShown(items, collapsedCount, open);
    const heading = poiResultGroupHeading(items, name, resultCountLabel);

    // What Hide leaves to do once the group has folded: by its own state at
    // once, or when the product that holds it says so, and never if it does
    // not (recipes/poi-result-scroll.ts, shared with @kozmos-ds/vue).
    const hiding = React.useRef<POIResultGroupReturn | undefined>(undefined);
    const toggle = (event: React.MouseEvent<HTMLButtonElement>) => {
      const next = !open;
      hiding.current?.drop();
      hiding.current = next ? undefined : returnToPOIResultGroup(event);
      if (!isControlled) setUncontrolled(next);
      onExpandedChange?.(next);
    };
    React.useEffect(() => {
      if (!open) hiding.current?.go();
    }, [open]);
    React.useEffect(() => () => hiding.current?.drop(), []);

    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <section
          aria-label={label}
          className={cn(POI_RESULT_GROUP_CLASS, className)}
          data-expanded={open || undefined}
          data-presentation-style={presentationStyle}
          onFocus={(event) => {
            onFocus?.(event);
            clearPOIResultGroupHeader(event.target);
          }}
          ref={ref}
          {...props}
        >
          {open && hidden > 0 && (
            <div className={POI_RESULT_GROUP_HEADER_CLASS}>
              <span className={POI_RESULT_GROUP_TITLE_CLASS}>
                <span
                  className={POI_RESULT_GROUP_NAME_CLASS}
                  dir="auto"
                  id={`${listId}-name`}
                  lang={heading.lang}
                >
                  {heading.name}
                </span>
                <span className={POI_RESULT_GROUP_COUNT_CLASS}>
                  {heading.count}
                </span>
              </span>
              <button
                aria-controls={listId}
                aria-expanded={open}
                // "Hide Starbucks": the word it shows, then which group.
                aria-labelledby={`${listId}-hide ${listId}-name`}
                className={POI_RESULT_GROUP_HIDE_CLASS}
                onClick={toggle}
                type="button"
              >
                <span id={`${listId}-hide`}>{hideLabel}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(poiResultGroupChevronClasses(open))}
                />
              </button>
            </div>
          )}
          <ul className={POI_RESULT_GROUP_LIST_CLASS} id={listId}>
            {shown.map(({ poi, result }, index) => (
              <li className={cn(poiResultGroupRowClasses(index))} key={poi.id}>
                <POIResultCard
                  actionsLabel={actionsLabel}
                  appearance="row"
                  currentFloorId={currentFloorId}
                  featuredLabel={featuredLabel}
                  languageNotListedLabel={languageNotListedLabel}
                  idPrefix={idPrefix}
                  numbered={numbered}
                  presentationStyle={presentationStyle}
                  onAction={onAction}
                  onHostAction={onHostAction}
                  hostActionIcons={hostActionIcons}
                  onOpen={onOpen}
                  onSelect={onSelect}
                  poi={poi}
                  result={result}
                  travelTimeBandLabels={travelTimeBandLabels}
                />
              </li>
            ))}
          </ul>
          {hidden > 0 && (
            <button
              aria-controls={listId}
              aria-expanded={open}
              className={POI_RESULT_GROUP_TOGGLE_CLASS}
              onClick={toggle}
              type="button"
            >
              <span className={POI_RESULT_GROUP_TOGGLE_LABEL_CLASS}>
                {open ? hideLabel : showMoreLabel(hidden)}
                <ChevronDown
                  aria-hidden="true"
                  className={cn(poiResultGroupChevronClasses(open))}
                />
              </span>
            </button>
          )}
        </section>
      </DensityScope>
    );
  },
);
POIResultGroup.displayName = "POIResultGroup";

export { POIResultGroup };
