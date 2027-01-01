/**
 * CompletionBurst's recipe (decision 283, GAP-244): a thing is done, said with
 * sparks round a mark, for every framework that draws one. React's
 * `CompletionBurst` and Vue's `KozmosCompletionBurst` draw these. It is styled
 * here, beside its numbers, but for its icon's size, which is the stylesheet's.
 * Framework-free (`recipes.framework-free.test.ts`).
 */

/** The box holds the sparks too, so nothing beside it is drawn over and no
 *  scroll box cuts them. The mark stands at its foot, in the middle. */
export const COMPLETION_BURST_BOX = {
  position: "relative",
  display: "flex",
  flex: "none",
  alignItems: "flex-end",
  justifyContent: "center",
  width: "260px",
  height: "168px",
  marginInline: "auto",
} as const;

/** The mark: a disc in the success surface, its icon in the success text. */
export const COMPLETION_BURST_DISC_CLASS = "kozmos-completion-burst-disc";

export const COMPLETION_BURST_DISC = {
  display: "grid",
  placeItems: "center",
  width: "96px",
  height: "96px",
  borderRadius: "50%",
  // Seen in forced colours, where the fill is the page's.
  outline: "1px solid transparent",
  backgroundColor: "var(--semantics-emotion-success-surface)",
  color: "var(--semantics-emotion-success-text)",
} as const;

/** The sparks fly out from the mark's centre once, as the part arrives. With
 *  motion reduced they are where they land from the start. */
export const COMPLETION_BURST_SPARKS_CLASS =
  "animate-in fade-in-0 motion-reduce:animate-none";

export const COMPLETION_BURST_SPARKS = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  transformOrigin: "50% 120px",
  animationDuration:
    "calc(var(--semantics-motion-duration-deliberate) * var(--semantics-motion-duration-scale, 1))",
  animationTimingFunction: "var(--semantics-motion-easing-standard)",
  "--tw-enter-scale": 0.55,
} as const;

/** The mark's centre is 0 0. */
export const COMPLETION_BURST_VIEW_BOX = "-130 -120 260 168";

/** The sparks: lines, and dots drawn as lines of no length with round ends.
 *  Each is a path, its emotion and its width. */
export const COMPLETION_BURST_PATHS = [
  ["M-86 0H-101M-24-89L-28-104M74-43L88-51", "success", 3],
  [
    "M-84-39L-104-48M-55-66L-74-88M15-85L19-106M53-76L69-99M92-8L114-10M81 29L108 39",
    "themed",
    3,
  ],
  ["M-111-30h0M0-114h0M111-30h0", "success", 10],
  ["M-63-109h0M63-109h0M124 22h0", "themed", 7],
] as const;
