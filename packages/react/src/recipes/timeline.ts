/**
 * Timeline's recipe: the classes a Kozmos timeline and its parts draw with,
 * for every framework that draws them. React's `Timeline`, `TimelineItem`,
 * `TimelineTime`, `TimelineTitle` and `TimelineDescription` and Vue's
 * `KozmosTimeline…` build their elements from it. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
export const TIMELINE_CLASS = "kozmos-own-spacing relative";

/**
 * The compact density, set on the list for every part inside it: the same
 * sizes (decision 309), 2 between an event's lines and 16 to the next event.
 */
export const TIMELINE_COMPACT_CLASS =
  "[&_:is([data-timeline-time],[data-timeline-title],[data-timeline-description]):not(:last-child)]:mb-0.5 [&_[data-timeline-item]:not(:last-child)]:mb-4";

/**
 * An event: its words 36 in from the start edge, 32 over the next one. Its
 * line runs down its height and that room (owned CSS), and the last event
 * draws none (GAP-247).
 */
export const TIMELINE_ITEM_CLASS = "relative mb-8 ps-9 last:mb-0";

/**
 * The dot's box: 28 wide at the start edge, and as tall as the event's first
 * line, so the dot is level with it. With no time that line is the title's,
 * 4 taller: owned CSS moves the dot and the line 2 down.
 */
export const TIMELINE_MARKER_CLASS =
  "absolute start-0 top-0 flex h-5 w-7 items-center justify-center";

/** The dot every event draws (decision 309). Its border is what forced colours keep of it. */
export const TIMELINE_DOT_CLASS =
  "h-2.5 w-2.5 rounded-pill border-2 border-primary bg-primary";

export const TIMELINE_TIME_CLASS =
  "mb-1 block text-sm font-normal text-muted-foreground";

export const TIMELINE_TITLE_CLASS =
  "kozmos-own-spacing mb-1 flex items-center text-base font-semibold last:mb-0";

export const TIMELINE_DESCRIPTION_CLASS =
  "kozmos-own-spacing mb-1 text-sm font-normal text-muted-foreground last:mb-0";

export type TimelineDensity = "default" | "compact";
