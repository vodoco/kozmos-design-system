/**
 * Accordion's recipe: the classes its root, items, headers, triggers and
 * contents are drawn with, in the default form (rows divided by a rule) and
 * the boxed one (decision 149), for every framework that draws one. React's
 * `Accordion` parts build their elements from it, and so do Vue's
 * `KozmosAccordion` parts. Framework-free (`recipes.framework-free.test.ts`).
 */

/** The level a trigger's heading takes when neither it nor its root sets one: Radix's h3. */
export const ACCORDION_DEFAULT_HEADING_LEVEL = 3;

/** The boxed root's class, before the app's own. */
export const ACCORDION_BOXED_CLASS = "kozmos-accordion-boxed";

/** A default form's item: a rule under it. A boxed item draws no class of its own. */
export const ACCORDION_ITEM_CLASS = "border-b";

/** The trigger's heading. */
export const accordionHeaderClass = (boxed: boolean) =>
  boxed ? "kozmos-reset" : "m-0 flex";

/**
 * The trigger, its words from the start, before the app's class. The default
 * form's title is Figma's 14 on 20 in medium: over an answer as large as it
 * is, a regular one would not read as its title. Disabled, or loading, it is
 * grey words and a grey mark (decision 301), and the pointer draws no line.
 */
export const accordionTriggerClass = (boxed: boolean) =>
  boxed
    ? "kozmos-reset kozmos-accordion-trigger"
    : "flex flex-1 items-center justify-between py-4 text-start text-sm font-medium transition-all hover:underline disabled:text-disabled-foreground disabled:no-underline [&[aria-expanded=true]>svg]:rotate-180";

/** The boxed trigger's two lines: its small label over the title. */
export const ACCORDION_TEXT_CLASS = "kozmos-accordion-text";

/** The boxed trigger's small line over the title ("Step 1/5"). */
export const ACCORDION_LABEL_CLASS = "kozmos-accordion-label";

/** The chevron at the trigger's end: the default form's grey, or its disabled trigger's ink. */
export const accordionChevronClass = (boxed: boolean) =>
  boxed
    ? "kozmos-accordion-chevron"
    : "kozmos-accordion-chevron h-4 w-4 shrink-0 text-muted-foreground [:disabled>&]:text-current";

/** The spinner in the chevron's place while a trigger is loading: its class and size. */
export const accordionSpinner = (boxed: boolean) =>
  boxed
    ? { className: undefined, size: 20 }
    : { className: "h-4 w-4 shrink-0", size: 16 };

/**
 * The content. The boxed form holds a form: it clips only while it moves
 * (the keyframes carry the overflow), so a field's focus ring draws whole.
 */
export const accordionContentClass = (boxed: boolean) =>
  boxed
    ? "kozmos-accordion-content text-sm data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
    : "kozmos-accordion-content overflow-hidden text-sm transition-all data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down";

/**
 * The box inside the content that holds what it shows, before the app's
 * class. The default form's answer is grey under its title, as Figma's is.
 */
export const accordionBodyClass = (boxed: boolean) =>
  boxed ? "kozmos-accordion-body" : "pb-4 pt-0 text-muted-foreground";
