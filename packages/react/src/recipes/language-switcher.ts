/**
 * LanguageSwitcher's recipe: the map's language control, a Select of the
 * host's languages, for every framework that draws one. React's
 * `LanguageSwitcher` and Vue's `KozmosLanguageSwitcher` draw from it, each
 * under a touch DensityScope (decision 89). It decides what the control
 * shows and whether it can change, never the locale: the host commits that.
 * Framework-free (`recipes.framework-free.test.ts`).
 */

/** A host-supported language, as the recipe reads it. */
export interface LanguageOptionShape {
  id: string;
  label: string;
  direction?: "ltr" | "rtl";
  disabled?: boolean;
}

/**
 * What the control shows and allows. `display` is the committed language's
 * name, else its id, else the placeholder. It is `unavailable` with nothing
 * else to choose, or nowhere to show the list (the map's popup region has
 * no room); `pending` is not unavailable: the trigger keeps focus while the
 * host applies a choice, aria-disabled rather than disabled, which would
 * drop focus. It `canChange` when neither. `blocked` holds the retry back
 * while anything stands in its way.
 */
export function languageSwitcherState({
  languages,
  selectedLocale,
  placeholder,
  disabled,
  pending,
  regionAvailable,
}: {
  languages: readonly LanguageOptionShape[];
  selectedLocale: string;
  placeholder: string;
  disabled: boolean;
  pending: boolean;
  /** The map's popup region's `available`, undefined outside a shell. */
  regionAvailable: boolean | undefined;
}) {
  const selected = languages.find((language) => language.id === selectedLocale);
  const display = selected?.label ?? (selectedLocale || placeholder);
  const blocked = disabled || pending || regionAvailable === false;
  const unavailable =
    disabled ||
    regionAvailable === false ||
    !languages.some(
      (language) => !language.disabled && language.id !== selectedLocale,
    );
  return {
    selected,
    display,
    blocked,
    unavailable,
    canChange: !unavailable && !pending,
  };
}

/**
 * Whether a choice is asked of the host: only while it can change, of
 * another language, one the host offers and has not closed.
 */
export const languageSwitcherRequests = (
  languages: readonly LanguageOptionShape[],
  locale: string,
  selectedLocale: string,
  canChange: boolean,
): boolean =>
  canChange &&
  locale !== selectedLocale &&
  languages.some((language) => language.id === locale && !language.disabled);

/** The control's box: it may shrink with the corner it sits in. */
export const LANGUAGE_SWITCHER_CLASS = "min-w-0 max-w-full";

/**
 * The trigger, on the map-control surface. Pending looks as unavailable as
 * disabled does, though it keeps focus.
 */
export const LANGUAGE_SWITCHER_TRIGGER_CLASS =
  "h-12 min-w-32 max-w-full border-0 shadow-map-control aria-disabled:cursor-not-allowed aria-disabled:bg-disabled aria-disabled:text-disabled-foreground";

/**
 * The list, straight above the trigger, over the side panel and anything
 * else, as the Web SDK opens it (decision 77, GAP-122), never flipped below:
 * a long list stays above and scrolls in the room there.
 */
export const LANGUAGE_SWITCHER_CONTENT_CLASS =
  "data-[side=top]:translate-y-0 data-[side=bottom]:translate-y-0";
export const LANGUAGE_SWITCHER_CONTENT_STYLE = {
  maxHeight:
    "calc(var(--radix-select-content-available-height) / var(--kozmos-zoom, 1))",
  maxWidth:
    "calc(var(--radix-select-content-available-width) / var(--kozmos-zoom, 1))",
  minWidth:
    "min(8rem, var(--radix-select-content-available-width) / var(--kozmos-zoom, 1))",
} as const;

/** A language of the list: a touch row, its name wrapping rather than cut. */
export const LANGUAGE_SWITCHER_ITEM_CLASS =
  "min-h-11 whitespace-normal break-words";

/**
 * The pending line, mounted throughout: a live region inserted with its
 * text is often not announced.
 */
export const languageSwitcherPendingClass = (pending: boolean): string =>
  pending ? "m-0 mt-2 text-sm text-muted-foreground" : "sr-only";

/** The failure, and its retry. */
export const LANGUAGE_SWITCHER_ERROR_CLASS =
  "mt-2 text-sm text-destructive-text";
export const LANGUAGE_SWITCHER_ERROR_TEXT_CLASS = "m-0";
