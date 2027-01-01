/**
 * InactivityPrompt's recipe: when it asks, how long it waits for an answer,
 * and its words, for every framework that draws one. React's
 * `InactivityPrompt` and Vue's `KozmosInactivityPrompt` put it in their
 * Dialog. Framework-free (`recipes.framework-free.test.ts`).
 */

/** Why a screen starts over: it was asked to, or nobody answered. */
export type InactivityReason = "pressed" | "timeout";

/** Dialog's classes for it: narrower, its words in the middle. */
export const INACTIVITY_PROMPT_CLASS = "max-w-sm";
export const INACTIVITY_PROMPT_HEADER_CLASS = "text-center";
/** The seconds change under words that stay where they are. */
export const INACTIVITY_PROMPT_DESCRIPTION_CLASS = "tabular-nums";

export const inactivityDescription = (seconds: number) =>
  `Starting over in ${seconds} ${seconds === 1 ? "second" : "seconds"}.`;

/** What tells that someone is there. */
const SIGNS = ["pointerdown", "pointermove", "keydown", "wheel"] as const;

/**
 * Watches the page for a touch, a key or a wheel. After `after` seconds with
 * none it tells how many of `countdown` are left, each second, and at the end
 * says it is over. It reads the time and counts no ticks, as a browser slows
 * the timers of a page it does not show; and the page's own time, which
 * setting the device's clock does not move.
 */
export function watchInactivity({
  after,
  countdown,
  onLeft,
  onOver,
}: {
  after: number;
  countdown: number;
  /** The seconds left to answer in, or undefined once it no longer asks. */
  onLeft: (seconds: number | undefined) => void;
  onOver: () => void;
}) {
  let seen = performance.now();
  let asked: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const look = () => {
    const now = performance.now();
    let left = seen + after * 1000 - now;
    if (left <= 0) {
      asked ??= now;
      left = asked + countdown * 1000 - now;
      if (left <= 0) {
        keep();
        onOver();
        return;
      }
      onLeft(Math.ceil(left / 1000));
      // To the next whole second.
      left = left % 1000 || 1000;
    }
    clearTimeout(timer);
    timer = setTimeout(look, left);
  };
  /** Someone is there: it stops asking and waits `after` seconds again. */
  const keep = () => {
    seen = performance.now();
    if (asked !== undefined) onLeft(undefined);
    asked = undefined;
    look();
  };
  // While it asks, only its answer counts.
  const sign = () => {
    if (asked === undefined) seen = performance.now();
  };
  const options = { capture: true, passive: true };
  for (const name of SIGNS) window.addEventListener(name, sign, options);
  look();
  return {
    keep,
    stop: () => {
      clearTimeout(timer);
      for (const name of SIGNS) window.removeEventListener(name, sign, options);
    },
  };
}
