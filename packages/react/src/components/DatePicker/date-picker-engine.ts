import React from "react";
import {
  canReplaceDatePicker,
  markWhileEmpty,
} from "../../recipes/date-picker";
import { useFieldRef } from "../FieldWrapper/mixedValue";

// The engine's answer and the temporal fields' helpers moved to
// recipes/date-picker.ts, shared with @kozmos-ds/vue's pickers:
// framework-free, so Vue builds them in.
export {
  canReplaceDatePicker,
  mixedTemporalValue,
  typeInto,
} from "../../recipes/date-picker";

const noSubscription = () => () => {};
/** False on the server and while hydrating; the engine's answer after. */
export const useCanReplaceDatePicker = () =>
  React.useSyncExternalStore(noSubscription, canReplaceDatePicker, () => false);

/** useFieldRef for a date or time field, marked while it holds nothing. */
export function useTemporalRef(
  own: React.MutableRefObject<HTMLInputElement | null>,
  forwarded: React.ForwardedRef<HTMLInputElement>,
) {
  const setRef = useFieldRef(own, forwarded);
  return React.useCallback(
    (node: HTMLInputElement | null) => {
      markWhileEmpty(node);
      setRef(node);
    },
    [setRef],
  );
}
