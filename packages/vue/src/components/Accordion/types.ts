/**
 * Accordion's public prop types, written out so the package's declarations
 * name nothing outside it, as React's Accordion names them.
 */

/**
 * How the sections are drawn: `default`, rows divided by a rule, or
 * `boxed` (decision 149), each header a box of its own.
 */
export type KozmosAccordionVariant = "default" | "boxed";

/** A heading level an Accordion's trigger can take (GAP-248). */
export type KozmosAccordionHeadingLevel = 2 | 3 | 4 | 5 | 6;
