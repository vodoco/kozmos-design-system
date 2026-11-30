/**
 * The destination's picture beside its name (RouteSummary, ArrivalPanel):
 * decorative, 48 square, the control radius, the image covering it, and a
 * map pin on the muted fill when the image fails. Shared with
 * @kozmos-ds/vue's navigation parts, which draw the same elements.
 */
export const destinationImageClasses = {
  frame:
    "flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-control border border-border bg-muted text-foreground",
  fallback: "h-5 w-5",
  image: "h-full w-full object-cover",
} as const;
