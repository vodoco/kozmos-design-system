import {
  onScopeDispose,
  readonly,
  ref,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
} from "vue";

/** React's `UseRevealOnChangeOptions`, field for field. */
export interface UseRevealOnChangeOptions {
  /** How long the reveal stays open once it opens, in milliseconds. */
  duration?: number;
  /**
   * How long to wait after the value changes before revealing, in
   * milliseconds: a change that takes time to settle reveals its new state
   * when the work is done.
   */
  delay?: number;
  /** Set false to leave the reveal closed without unmounting the caller. */
  enabled?: boolean;
}

/**
 * React's `useRevealOnChange` (packages/react/src/hooks/useRevealOnChange.ts)
 * as a composable: reveals something for a while after a value changes, then
 * closes it again. A map mode toggle widens to say its new mode, waits long
 * enough to be read, and collapses (MapControlButton).
 *
 * Its rules are React's, held by test/parity/reveal-on-change.parity.spec.ts:
 *
 * - the first value never reveals;
 * - a change (`Object.is`) opens the reveal after `delay`, for `duration`
 *   (2500 and 0 by default); a change while one is pending or open starts
 *   again, and an open reveal stays open through the new delay;
 * - `duration` and `delay` are read when the value changes: a window already
 *   open keeps the timing it opened with;
 * - `enabled` false closes an open reveal and stops a pending one, and a
 *   change while it is false does not reveal; any change of `enabled` stops
 *   what is pending, as React's effect cleanup does.
 *
 * Internal for now: React exports its hook, and whether Vue exports this one
 * is the SDK plan's D5.
 */
export function useRevealOnChange(
  value: MaybeRefOrGetter<unknown>,
  options: MaybeRefOrGetter<UseRevealOnChangeOptions> = {},
): Readonly<Ref<boolean>> {
  const revealed = ref(false);
  let openTimer: ReturnType<typeof setTimeout> | undefined;
  let closeTimer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    if (openTimer) clearTimeout(openTimer);
    if (closeTimer) clearTimeout(closeTimer);
    openTimer = closeTimer = undefined;
  };

  watch(
    [() => toValue(value), () => toValue(options).enabled ?? true] as const,
    ([next, enabled], [previous]) => {
      // React's reveal effect re-runs on `value` or `enabled`, and its
      // cleanup stops what is pending first.
      stop();
      if (!enabled) revealed.value = false;
      if (Object.is(previous, next) || !enabled) return;
      const { duration = 2500, delay = 0 } = toValue(options);
      openTimer = setTimeout(() => {
        revealed.value = true;
        closeTimer = setTimeout(() => (revealed.value = false), duration);
      }, delay);
    },
  );
  onScopeDispose(stop);

  return readonly(revealed);
}
