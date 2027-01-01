import {
  computed,
  onMounted,
  ref,
  shallowRef,
  watch,
  type ShallowRef,
} from "vue";
import { RENDER_LOCALE } from "../core";
import {
  endsReading,
  pageLocale,
  readerEvents,
  sameSizes,
  watchSize,
  type Reading,
} from "../draw";

/** An element of the chart, and the one function Vue hands it to. */
export function usePart() {
  const element = shallowRef<HTMLElement | null>(null);
  return {
    element,
    tie: (found: unknown) => {
      element.value = found as HTMLElement | null;
    },
  };
}

/** Watches the size of whatever element `part` holds, from before it is painted. */
function whileThere(
  part: ShallowRef<HTMLElement | null>,
  changed: (element: HTMLElement) => void,
  again: () => unknown = () => undefined,
) {
  watch(
    [part, again],
    ([element], _, onCleanup) => {
      if (element) onCleanup(watchSize(element as HTMLElement, changed));
    },
    { flush: "post", immediate: true },
  );
}

/** An element's own width, 0 until it is measured. */
export function useWidth(part: ShallowRef<HTMLElement | null>) {
  const width = ref(0);
  whileThere(part, (element) => {
    width.value = element.offsetWidth;
  });
  return width;
}

/** What `read` measures of an element. `again` measures it again when its own size does not change. */
export function useSizes(
  part: ShallowRef<HTMLElement | null>,
  read: (element: HTMLElement) => readonly number[],
  again?: () => string,
) {
  const sizes = shallowRef<readonly number[]>([]);
  whileThere(
    part,
    (element) => {
      const next = read(element);
      if (!sameSizes(sizes.value, next)) sizes.value = next;
    },
    again,
  );
  return sizes;
}

/** The locale numbers are written in: the app's, or the page's own language. */
export function useLocale(asked: () => string | undefined) {
  const page = ref(RENDER_LOCALE);
  onMounted(() => {
    page.value = pageLocale() ?? RENDER_LOCALE;
  });
  return computed(() => asked() ?? page.value);
}

const HANDLERS = {
  pointerdown: "onPointerdown",
  pointermove: "onPointermove",
  pointerleave: "onPointerleave",
  pointercancel: "onPointercancel",
  focus: "onFocus",
  blur: "onBlur",
  keydown: "onKeydown",
} as const;

/** The step a person reads. `reading` is asked as each event comes. */
export function useReader(reading: () => Omit<Reading, "at">) {
  const step = ref(0);
  const open = ref(false);
  const { element, tie } = usePart();
  const events = readerEvents(
    () => {
      const now = reading();
      return { ...now, at: Math.min(step.value, now.count - 1) };
    },
    (next) => {
      open.value = next >= 0;
      if (next >= 0) step.value = next;
    },
  );
  watch(open, (now, _, onCleanup) => {
    if (now)
      onCleanup(
        endsReading(
          () => element.value,
          () => {
            open.value = false;
          },
        ),
      );
  });
  return {
    step,
    open,
    element,
    control: {
      ref: tie,
      ...Object.fromEntries(
        Object.entries(events).map(([name, listen]) => [
          HANDLERS[name as keyof typeof HANDLERS],
          listen,
        ]),
      ),
    } as Record<string, unknown>,
  };
}
