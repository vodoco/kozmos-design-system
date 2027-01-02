import React from "react";
import { MarkerPin01 } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { useKozmosAnalytics } from "../../utils/analytics";
import { DensityScope } from "../../theme/DensityScope";
import {
  OPTION_CONTENT_CLASS,
  OPTION_DESCRIPTION_CLASS,
  OPTION_TRAILING_CLASS,
  watchOptionWords,
} from "../../recipes/option";
import { columnsStyle } from "../../recipes/columns";
import {
  SEARCH_MATCH_CLASS,
  SEARCH_MATCH_ICON_CLASS,
  SEARCH_MATCH_LETTERS_CLASS,
  SEARCH_MATCH_NAME_CLASS,
  SEARCH_MATCHES_LIST_CLASS,
  searchMatchesClass,
  searchMatchesCountLabel,
  searchMatchesNoneLabel,
  searchMatchesStatusClass,
  searchMatchLetters,
  searchMatchWords,
} from "../../recipes/search-match-list";
import type { POIResultCardProps } from "../POIResultCard";
import type { POIResultListItem } from "../POIResultList";

export interface SearchMatchListProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "children" | "onSelect"
> {
  /**
   * The places that match what is typed so far, best first: the items
   * `POIResultList` takes. Leave it out while a search runs and the list
   * keeps its room, empty; give an empty array when nothing matches.
   */
  items?: readonly POIResultListItem[];
  /** What is typed so far. Its letters are marked in each name. */
  query: string;
  onSelect: (poiId: string) => void;
  /** How many are drawn, and how many the list always keeps room for. */
  max?: number;
  /**
   * How many stand side by side, in a list wide enough for them: a list with
   * less room, or larger text, takes fewer.
   */
  columns?: 1 | 2 | 3;
  /** Names the list for assistive technology. */
  label?: string;
  /** What a screen reader is told of the matches as they change. */
  countLabel?: (count: number) => string;
  /** What is said when nothing matches, and what to do about it. */
  noMatchLabel?: (query: string) => string;
  noMatchHint?: string;
  /** The words for a walk shown as a band: POIResultCard's. */
  travelTimeBandLabels?: POIResultCardProps["travelTimeBandLabels"];
}

/** One match: a button over the whole row. */
function Match({
  item: { poi, result },
  query,
  bands,
  onSelect,
}: {
  item: POIResultListItem;
  query: string;
  bands: SearchMatchListProps["travelTimeBandLabels"];
  onSelect: (item: POIResultListItem) => void;
}) {
  const name = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => watchOptionWords(name.current!), [poi.name]);
  const { open, where, far } = searchMatchWords(poi, result, bands);
  return (
    <li>
      <button
        type="button"
        className={SEARCH_MATCH_CLASS}
        disabled={!open}
        onClick={() => onSelect({ poi, result })}
      >
        <MarkerPin01 aria-hidden="true" className={SEARCH_MATCH_ICON_CLASS} />
        <span className={OPTION_CONTENT_CLASS}>
          {/* Its language and its direction are its own, as on a result. */}
          <span
            ref={name}
            className={SEARCH_MATCH_NAME_CLASS}
            lang={result.nameLanguage || undefined}
            dir="auto"
          >
            {searchMatchLetters(poi.name, query).map(
              ({ text, typed }, index) =>
                typed ? (
                  <mark key={index} className={SEARCH_MATCH_LETTERS_CLASS}>
                    {text}
                  </mark>
                ) : (
                  text
                ),
            )}
          </span>{" "}
          {where && <span className={OPTION_DESCRIPTION_CLASS}>{where}</span>}
        </span>{" "}
        {far && <span className={OPTION_TRAILING_CLASS}>{far}</span>}
      </button>
    </li>
  );
}

/**
 * The few best matches under a search while someone types: a name with the
 * typed letters marked, where it is and how far. `POIResultList` is the whole
 * answer, once they ask for it; this is the shortcut before.
 *
 * It keeps room for `max` matches however many there are, so what stands
 * under it, a kiosk's `OnScreenKeyboard`, stays where it is as they change.
 */
const SearchMatchList = React.forwardRef<HTMLDivElement, SearchMatchListProps>(
  (
    {
      className,
      style,
      items,
      query,
      onSelect,
      max = 3,
      columns = 1,
      label = "Matches",
      countLabel = searchMatchesCountLabel,
      noMatchLabel = searchMatchesNoneLabel,
      noMatchHint = "Try fewer letters.",
      travelTimeBandLabels,
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();
    const drawn = items?.slice(0, max) ?? [];
    const typed = query.trim();
    const none = !!items && !drawn.length && !!typed;
    const select = ({ poi, result }: POIResultListItem) => {
      trackEvent("SearchMatchList", "poi_result_selected", {
        poiId: poi.id,
        resultIndex: result.resultIndex,
        featured: result.featured,
      });
      onSelect(poi.id);
    };
    /** The room of the matches there are not. */
    const room = Array.from({ length: max - drawn.length }, (_, index) => (
      <li key={`room-${index}`} aria-hidden="true" />
    ));
    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <div
          ref={ref}
          className={cn(searchMatchesClass(columns), className)}
          style={{ ...columnsStyle(columns), ...style }}
          aria-busy={!items || undefined}
          {...props}
        >
          <ul
            // Safari tells no list of one with no markers.
            role={drawn.length ? "list" : "presentation"}
            aria-label={drawn.length ? label : undefined}
            className={SEARCH_MATCHES_LIST_CLASS}
          >
            {drawn.map((item) => (
              <Match
                key={item.poi.id}
                item={item}
                query={typed}
                bands={travelTimeBandLabels}
                onSelect={select}
              />
            ))}
            {room}
          </ul>
          <div role="status" className={searchMatchesStatusClass(none)}>
            {none ? (
              <>
                <strong>{noMatchLabel(typed)}</strong> {noMatchHint}
              </>
            ) : (
              drawn.length > 0 && countLabel(drawn.length)
            )}
          </div>
        </div>
      </DensityScope>
    );
  },
);
SearchMatchList.displayName = "SearchMatchList";
export { SearchMatchList };
