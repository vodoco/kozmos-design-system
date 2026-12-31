/**
 * Itinerary's recipe: its classes and which step is the current one, for
 * every framework that draws one. React's `Itinerary` and Vue's
 * `KozmosItinerary` draw from it. Framework-free
 * (`recipes.framework-free.test.ts`).
 *
 * The captions and the origin are muted, and on glass, in a glass manoeuvre
 * card, the foreground colour (decision 48). An endpoint's action follows the
 * name, on its baseline, and takes the next line, at the row's end, when the
 * name would keep under 80px beside it: the row's layout is owned CSS
 * (`.kozmos-itinerary-endpoint`), so it holds without `@scope`.
 */

/**
 * The step under way. Two steps that both say they are leave none: the list
 * does not choose between them.
 */
export function itineraryCurrentStep<Step extends { current?: boolean }>(
  steps: readonly Step[],
): Step | undefined {
  const current = steps.filter((step) => step.current);
  return current.length === 1 ? current[0] : undefined;
}

/** The list, a `<section>`, before a caller's classes. */
export const ITINERARY_CLASS = "kozmos-itinerary kozmos-guidance-text";
export const ITINERARY_LIST_CLASS = "m-0 flex list-none flex-col gap-2 p-0";

export const ITINERARY_ENDPOINT_CLASS = "kozmos-itinerary-endpoint text-[15px]";
export const ITINERARY_CAPTION_CLASS =
  "kozmos-itinerary-endpoint-caption kozmos-muted-text text-xs uppercase";
/** An endpoint's name: the destination's is the emphasised one. */
export const itineraryNameClass = (emphasised: boolean): string =>
  `kozmos-itinerary-endpoint-name ${emphasised ? "font-semibold kozmos-guidance-text" : "kozmos-muted-text"}`;

export const itineraryStepClass = (current: boolean): string =>
  `flex items-start gap-3 text-[15px] ${current ? "font-semibold kozmos-guidance-accent" : "kozmos-guidance-text"}`;
/** The symbol's box: 40 wide, its symbol 16 at its start. */
export const itineraryStepMarkClass = (current: boolean): string =>
  `flex h-5 w-10 shrink-0 items-center ${current ? "kozmos-guidance-accent" : "kozmos-muted-text"}`;
export const ITINERARY_STEP_ICON_CLASS = "h-4 w-4";
export const ITINERARY_STEP_WORDS_CLASS = "min-w-0 flex flex-col gap-0.5";
export const ITINERARY_STEP_METRICS_CLASS =
  "kozmos-muted-text text-sm font-normal";
