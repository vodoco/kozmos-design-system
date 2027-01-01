import type {
  POIPresentation,
  POIResultPresentation,
  TravelTimeBand,
} from "@kozmos-ds/product-contracts";
import { poiResultBandLabel, poiResultLocationLabel } from "./poi-result-card";

/**
 * SearchMatchList's recipe: its classes, its words, and which letters of a
 * name are the ones typed, for every framework that draws one. React's
 * `SearchMatchList` and Vue's `KozmosSearchMatchList` draw from it.
 * Framework-free (`recipes.framework-free.test.ts`).
 */

/** One column's matches are ruled apart. */
export const searchMatchesClass = (columns: number) =>
  columns > 1 ? "kozmos-matches" : "kozmos-matches kozmos-matches-ruled";
/** The matches' grid, and the room it keeps when there are fewer. */
export const SEARCH_MATCHES_LIST_CLASS = "kozmos-reset kozmos-matches-list";
export const SEARCH_MATCH_CLASS =
  "kozmos-reset kozmos-quiet-hover kozmos-match";
export const SEARCH_MATCH_ICON_CLASS = "kozmos-match-icon";
/** An option's three-line rule (decision 352), at a match's size. */
export const SEARCH_MATCH_NAME_CLASS =
  "kozmos-reset kozmos-option-label kozmos-match-name";
export const SEARCH_MATCH_LETTERS_CLASS = "kozmos-match-letters";
/** What is said of the matches: seen only when there are none. */
export const searchMatchesStatusClass = (none: boolean) =>
  none ? "kozmos-matches-none" : "sr-only";

export const searchMatchesCountLabel = (count: number) =>
  count === 1 ? "1 match" : `${count} matches`;
export const searchMatchesNoneLabel = (query: string) =>
  `Nothing called “${query}”.`;

/** The grid's columns, for the stylesheet. */
export const searchMatchesStyle = (columns: number) => ({
  "--kz-columns": String(columns),
});

/** What a match says after its name: where it is, and how far. */
export function searchMatchWords(
  poi: Pick<POIPresentation, "floorLabel" | "buildingLabel">,
  result: Pick<
    POIResultPresentation,
    "available" | "travelEstimate" | "unavailableReason" | "unitLabel"
  >,
  bands: Partial<Record<TravelTimeBand, string>> | undefined,
) {
  const open = result.available !== false;
  const time = result.travelEstimate;
  return {
    open,
    where:
      (!open && result.unavailableReason) ||
      poiResultLocationLabel(poi, result),
    far: open
      ? poiResultBandLabel(time?.band, bands) || time?.durationLabel
      : undefined,
  };
}

/** A letter as it is compared: no case, no marks, and "ı" with "i". */
const plain = (letter: string) =>
  letter
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace("ı", "i");

/**
 * A name in stretches, each told whether its letters are the ones typed:
 * "caf" in "Harbour Café". The whole query is looked for first, then each of
 * its words; each at the start of a word before anywhere else. Case and marks
 * don't count, so "cafe" finds "Café". A query that is not in the name, as
 * when its category matched, marks nothing.
 */
export function searchMatchLetters(name: string, query: string) {
  const letters = Array.from(name);
  /** The name as compared, and which of its letters each place came from. */
  let text = "";
  const from: number[] = [];
  letters.forEach((letter, index) => {
    for (const char of plain(letter)) {
      text += char;
      for (let unit = 0; unit < char.length; unit += 1) from.push(index);
    }
  });
  const typed = new Set<number>();
  const find = (words: string) => {
    const want = Array.from(words, plain).join("");
    if (!want) return false;
    let at = text.indexOf(want);
    for (let next = at; next >= 0; next = text.indexOf(want, next + 1))
      if (next === 0 || !/[\p{L}\p{N}]/u.test(letters[from[next] - 1])) {
        at = next;
        break;
      }
    if (at < 0) return false;
    for (let step = 0; step < want.length; step += 1)
      typed.add(from[at + step]);
    return true;
  };
  const words = query.trim();
  if (!find(words)) words.split(/\s+/u).forEach(find);

  const stretches: { text: string; typed: boolean }[] = [];
  letters.forEach((letter, index) => {
    const last = stretches[stretches.length - 1];
    // A mark of its own goes with the letter it stands on.
    const is = last && !plain(letter) ? last.typed : typed.has(index);
    if (last && last.typed === is) last.text += letter;
    else stretches.push({ text: letter, typed: is });
  });
  return stretches;
}
