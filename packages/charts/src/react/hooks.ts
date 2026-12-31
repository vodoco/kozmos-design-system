import * as React from "react";
import { RENDER_LOCALE } from "../core";
import {
  endsReading,
  pageLocale,
  readerEvents,
  sameWidths,
  watchSize,
  widthsOf,
  type Reading,
} from "../draw";

/** Before the first paint in the browser, and quiet on a server. */
const useLayout =
  typeof document === "undefined" ? React.useEffect : React.useLayoutEffect;

/** An element's own width, measured before it is painted and as it changes. 0 until then. */
export function useWidth() {
  const [element, ref] = React.useState<HTMLElement | null>(null);
  const [width, setWidth] = React.useState(0);
  useLayout(
    () =>
      element
        ? watchSize(element, (now) => setWidth(now.offsetWidth))
        : undefined,
    [element],
  );
  return [width, ref] as const;
}

/** The names' widths. `names` measures them again when they change and their row does not. */
export function useNameWidths(names: string) {
  const [element, ref] = React.useState<HTMLElement | null>(null);
  const [widths, setWidths] = React.useState<readonly number[]>([]);
  useLayout(
    () =>
      element
        ? watchSize(element, (now) => {
            const next = widthsOf(now);
            setWidths((last) => (sameWidths(last, next) ? last : next));
          })
        : undefined,
    [element, names],
  );
  return [widths, ref] as const;
}

/** The locale numbers are written in: the app's, or the page's own language. */
export function useLocale(locale: string | undefined) {
  const [page, setPage] = React.useState(RENDER_LOCALE);
  React.useEffect(() => setPage(pageLocale() ?? RENDER_LOCALE), []);
  return locale ?? page;
}

/** React's name for each of the reader's events. */
const HANDLERS = {
  pointerdown: "onPointerDown",
  pointermove: "onPointerMove",
  pointerleave: "onPointerLeave",
  pointercancel: "onPointerCancel",
  focus: "onFocus",
  blur: "onBlur",
  keydown: "onKeyDown",
} as const;

/** The step a person reads. `reading` is set on every render, once it is drawn. */
export function useReader() {
  const [step, setStep] = React.useState(0);
  const [open, setOpen] = React.useState(false);
  const control = React.useRef<HTMLElement | null>(null);
  const reading = React.useRef<Reading>({
    count: 0,
    along: "across",
    at: 0,
    under: () => -1,
  });
  const props = React.useMemo(() => {
    const events = readerEvents(
      () => reading.current,
      (next) => {
        setOpen(next >= 0);
        if (next >= 0) setStep(next);
      },
    );
    return Object.fromEntries(
      Object.entries(events).map(([name, listen]) => [
        HANDLERS[name as keyof typeof HANDLERS],
        listen,
      ]),
    );
  }, []);
  React.useEffect(
    () =>
      open
        ? endsReading(
            () => control.current,
            () => setOpen(false),
          )
        : undefined,
    [open],
  );
  return { step, open, reading, control: { ...props, ref: control } };
}
