/**
 * RoutingInputGroup's recipe for a route whose points are places (decision
 * 345): each point in a field of its own, marked by a circle, a smaller one
 * and a pin, its name over the place; the field a place is looked for in; and
 * how a point is moved. React's and Vue's groups draw it while something
 * listens for a press on a point. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import { zoomOf } from "./kiosk";
import { cn } from "../utils";
import { nextEnabledIndex } from "./option";
import { surfaceClass, type SurfaceVariant } from "./surface";

/** The group, before a caller's classes: a card, or a part of the panel it is hosted in. */
export const routePointsClass = (
  hosted: boolean,
  surface?: SurfaceVariant,
): string =>
  cn(
    "flex w-full min-w-0 flex-col text-foreground",
    !hosted && `${surfaceClass(surface)} p-4 rounded-panel shadow-overlay`,
  );
/**
 * The points, and the swap beside them: black in the pale edge, as a place's
 * buttons. With large text and no room beside them, it goes under them.
 */
export const ROUTE_POINTS_ROW_CLASS =
  "kozmos-place-actions flex min-w-0 flex-wrap items-center justify-end gap-3";
export const ROUTE_POINTS_LIST_CLASS =
  "flex min-w-0 grow basis-40 flex-col gap-2";
export const ROUTE_POINTS_SWAP_ICON_SIZE = 20;

export const ROUTE_POINT_CLASS = "flex items-center gap-3";
/** A mark's column, 24 wide, in the middle of its own row. */
export const ROUTE_POINT_MARK_CLASS =
  "relative mx-1 flex w-4 shrink-0 items-center justify-center self-stretch";
export const ROUTE_POINT_PIN_CLASS = "h-5 w-5 shrink-0 text-primary";
/** The start's circle, 14 in the theme's colour; a stop's, 12 and grey. */
export const routePointRingClass = (isFirst: boolean): string =>
  cn(
    "shrink-0 rounded-pill border-[3px]",
    isFirst ? "h-3.5 w-3.5 border-primary" : "h-3 w-3 border-muted-foreground",
  );
/**
 * The line from a mark to the next, in halves that meet between the two rows,
 * each 16 from the middle of its mark: 2 wide, and both grow with the text.
 * Its edge is what forced colours keep.
 */
const LINE =
  "absolute inset-x-0 mx-auto w-0.5 rounded-pill border border-border bg-border";
export const ROUTE_POINT_LINE_OVER_CLASS = `${LINE} -top-1.5 bottom-[calc(50%+1rem)]`;
export const ROUTE_POINT_LINE_UNDER_CLASS = `${LINE} -bottom-1.5 top-[calc(50%+1rem)]`;

// The words take a line of their own where large text leaves them no room.
const FIELD =
  "flex min-h-14 min-w-0 grow flex-wrap items-center justify-end rounded-control border border-input bg-background";
/** A point's field: 56, the place in it pressed to change it. */
export const ROUTE_POINT_FIELD_CLASS = FIELD;
/** The field a place is looked for in, which has the focus as any field does. */
export const ROUTE_POINT_SEARCH_CLASS = `${FIELD} ring-offset-background focus-within:outline-none focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2`;
export const ROUTE_POINT_PLACE_CLASS =
  "flex min-w-0 grow basis-24 flex-col justify-center self-stretch rounded-control px-3 py-1.5 text-start hover:bg-hover-fill/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";
export const ROUTE_POINT_LABEL_CLASS =
  "kozmos-muted-text text-xs [overflow-wrap:anywhere]";
/** The place, or what is to be looked for while there is none. */
export const routePointNameClass = (chosen: boolean): string =>
  cn(
    "text-base [overflow-wrap:anywhere]",
    chosen ? "font-semibold" : "kozmos-muted-text",
  );
/** The typed field's room: a press anywhere in it reaches the field. It names nothing. */
export const ROUTE_POINT_INPUT_ROOM_CLASS =
  "flex min-h-11 min-w-0 grow basis-24 cursor-text self-stretch ps-3";
export const ROUTE_POINT_INPUT_CLASS = "kozmos-reset kozmos-searchbar-input";
/** As large as the place it is typed for. Not a class: WebKit gives an <input> no scoped one. */
export const ROUTE_POINT_INPUT_STYLE = { fontSize: "1rem" } as const;
/** A button at a field's end: what takes the point out, moves it or gives up the search. */
export const ROUTE_POINT_ACTION_ICON_CLASS = "h-[18px] w-[18px]";
export const ROUTE_POINT_LAST_ACTION_CLASS = "me-1";
/** A stop's buttons, on one line beside its words or under them. */
export const ROUTE_POINT_ACTIONS_CLASS = "me-1 flex shrink-0";
export const ROUTE_POINT_HANDLE_CLASS = "touch-none select-none";
export const ROUTE_POINT_HANDLE_STYLE = { cursor: "grab" } as const;
/** The handle's six dots: no length each, drawn by their round ends. */
export const ROUTE_POINT_GRIP =
  "M5.5 3.5h.01M10.5 3.5h.01M5.5 8h.01M10.5 8h.01M5.5 12.5h.01M10.5 12.5h.01";
export const ROUTE_POINT_GRIP_CLASS = "h-4 w-4 text-muted-foreground";

export const ROUTE_POINTS_ADD_CLASS =
  "mt-1 justify-start gap-3 self-start px-0 text-base font-semibold";
export const ROUTE_POINTS_ADD_ICON_CLASS =
  "mx-1 flex w-4 shrink-0 justify-center";
export const ROUTE_POINTS_LIST_OF_PLACES_CLASS = "mt-3";
export const ROUTE_POINTS_STATUS_CLASS = "kozmos-muted-text m-0 mt-2 text-sm";

/** A point's words, as its field reads them. */
interface RoutePointWords {
  value: string;
  placeholder?: string;
  label?: string;
  description?: string;
}

/** A point's name by where it stands: it changes as the point is moved. */
export const routePointLabel = (index: number, count: number): string =>
  index === 0
    ? "From"
    : index === count - 1
      ? "To"
      : count > 3
        ? `Stop ${index}`
        : "Stop";
export const routePointPlaceholder = (
  { placeholder }: RoutePointWords,
  index: number,
  count: number,
): string =>
  placeholder ||
  (index === 0
    ? "Search for a starting point"
    : index === count - 1
      ? "Search for a destination"
      : "Search for a stop");
/** The line over a place: "From · Ground floor". */
export const routePointLine = (
  { value, description }: RoutePointWords,
  label: string,
): string => (value && description ? `${label} · ${description}` : label);
/** What the field is called: "From, Door 6, Ground floor". */
export const routePointSaid = (
  { value, description }: RoutePointWords,
  label: string,
  placeholder: string,
): string =>
  [label, value || placeholder, value && description]
    .filter(Boolean)
    .join(", ");
export const routePointRemoveLabel = ({
  value,
  label,
}: RoutePointWords): string => `Remove ${value || label || "stop"}`;
export const routePointMoveLabel = ({
  value,
  label,
}: RoutePointWords): string => `Move ${value || label || "point"}`;
export const routePointMovedLabel = (
  { value, label }: RoutePointWords,
  position: number,
  count: number,
): string => `${value || label || "Point"} moved to ${position} of ${count}`;

/**
 * The place Enter would choose: the one moved to, or with words typed the
 * first that can be chosen. Nothing typed and nothing moved to, it is none:
 * what is on the way is offered, not picked.
 */
export function routeActivePlace(
  options: readonly { value: string; disabled?: boolean }[],
  movedTo: string | null,
  query: string,
): string | null {
  const open = options.filter((option) => !option.disabled);
  if (open.some((option) => option.value === movedTo)) return movedTo;
  return (query.trim() && open[0]?.value) || null;
}

/** The place an arrow moves to from the active one, or from none. */
export function routeNextPlace(
  options: { value: string; disabled?: boolean }[],
  active: string | null,
  direction: 1 | -1,
): string | null {
  const at = options.findIndex((option) => option.value === active);
  const next = nextEnabledIndex(
    options,
    at < 0 && direction < 0 ? 0 : at,
    direction,
  );
  return options[next]?.value ?? null;
}

/** Whether the page lost its focus with a control that went. */
export const routeFocusLost = (list: HTMLElement): boolean => {
  const { activeElement, body } = list.ownerDocument;
  return !activeElement || activeElement === body;
};
/** Gives the focus to a point's field; whether there is one there. */
export function focusRoutePoint(list: HTMLElement, index: number): boolean {
  const field =
    list.children[index]?.querySelector<HTMLElement>("input, button");
  field?.focus();
  return Boolean(field);
}

/** How far a pointer goes before its press is a move. */
const MOVE_THRESHOLD = 4;
/** A point lifted: on a surface of its own, past its row all round. It cuts the line its mark is on. */
const LIFTED =
  "z-10 -mx-2 -my-1 overflow-hidden rounded-panel bg-background px-2 py-1 shadow-overlay";
/** What the points it passes make room by. */
const MAKING_ROOM =
  "transition-transform duration-200 motion-reduce:transition-none";

/** What a handle hears of a pointer, and of a key. */
interface HandlePointer {
  button: number;
  clientY: number;
  currentTarget: EventTarget | null;
  pointerId: number;
  preventDefault: () => void;
}
interface HandlePress {
  currentTarget: EventTarget | null;
  detail: number;
}
interface HandleKey {
  altKey: boolean;
  ctrlKey: boolean;
  currentTarget: EventTarget | null;
  key: string;
  metaKey: boolean;
  preventDefault: () => void;
}

/** The focus a press gives: its ring waits for a key, as on any button pressed. */
const BY_POINTER = { preventScroll: true, focusVisible: false };

/** Hears when a press or the focus goes out of a point's Move up and Move down. */
export function onLeaveRouteSteps(
  { ownerDocument }: HTMLElement,
  leave: () => void,
): () => void {
  const heard = ({ target }: Event) => {
    if (!(target as Element).closest?.("[data-steps]")) leave();
  };
  ownerDocument.addEventListener("pointerdown", heard, true);
  ownerDocument.addEventListener("focusin", heard);
  return () => {
    ownerDocument.removeEventListener("pointerdown", heard, true);
    ownerDocument.removeEventListener("focusin", heard);
  };
}

/**
 * Moves a point by its handle. Framework-free: the group gives it the
 * handles' events, and it tells where a point goes once it is there.
 *
 * - A drag lifts the point's row and carries it along the list, the rows it
 *   passes making room. Let go, it is moved; Escape, or the browser taking
 *   the pointer, puts it back.
 * - ArrowUp and ArrowDown move it one place.
 * - A press that is no drag asks for its steps (`steps`): Move up and Move
 *   down stand where its buttons stood, for a finger that cannot drag and for
 *   a screen reader, until something else is pressed or focused.
 */
export function createRouteMove(
  read: () => {
    move: (from: number, to: number) => void;
    steps: (index: number | null) => void;
  },
) {
  let held:
    | {
        handle: HTMLElement;
        pointer: number;
        y: number;
        list: HTMLElement;
        top: number;
        rows: HTMLElement[];
        from: number;
        to: number;
        /** Each row's top and height, read as it is lifted. */
        at: { top: number; height: number }[];
      }
    | undefined;
  // Whether the press under way, or the one just ended, became a drag: the
  // click that ends a drag opens nothing.
  let dragged = false;
  // Whether a key asked last: the focus then shows its ring.
  let byKey = false;

  const rowOf = (handle: EventTarget | null) => {
    const row = (handle as Element).closest<HTMLElement>("[data-point]")!;
    const list = row.parentElement!;
    const rows = [...list.children] as HTMLElement[];
    return { row, list, rows, from: rows.indexOf(row) };
  };
  const put = (moves: boolean) => {
    if (!held) return;
    const { from, handle, rows, to } = held;
    held = undefined;
    if (!dragged) return;
    // The row's new place and its old look go in one frame.
    if (moves && from !== to) read().move(from, to);
    for (const row of rows) {
      row.classList.remove(...`${LIFTED} ${MAKING_ROOM}`.split(" "));
      row.style.transform = "";
    }
    handle.style.cursor = ROUTE_POINT_HANDLE_STYLE.cursor;
  };

  return {
    pointerDown(event: HandlePointer) {
      if (held || event.button !== 0) return;
      dragged = byKey = false;
      event.preventDefault();
      const handle = event.currentTarget as HTMLElement;
      const { list, rows, from } = rowOf(handle);
      handle.focus(BY_POINTER);
      handle.setPointerCapture?.(event.pointerId);
      held = {
        handle,
        pointer: event.pointerId,
        y: event.clientY,
        list,
        top: list.getBoundingClientRect().top,
        rows,
        from,
        to: from,
        at: [],
      };
    },
    pointerMove(event: HandlePointer) {
      if (held?.pointer !== event.pointerId) return;
      const { from, handle, list, rows } = held;
      // The list may scroll under the finger.
      let by =
        (event.clientY -
          held.y -
          (list.getBoundingClientRect().top - held.top)) /
        zoomOf(list);
      if (!dragged) {
        if (Math.abs(by) < MOVE_THRESHOLD) return;
        dragged = true;
        held.at = rows.map((row) => ({
          top: row.offsetTop,
          height: row.offsetHeight,
        }));
        rows.forEach((row, index) =>
          row.classList.add(
            ...(index === from ? LIFTED : MAKING_ROOM).split(" "),
          ),
        );
        handle.style.cursor = "grabbing";
      }
      const { at } = held;
      const own = at[from];
      const last = at[at.length - 1];
      by = Math.min(
        last.top + last.height - own.top - own.height,
        Math.max(at[0].top - own.top, by),
      );
      // Past the middle of a row, the point takes its place.
      let to = from;
      at.forEach((row, index) => {
        const middle = row.top + row.height / 2;
        if (index > from && own.top + by + own.height > middle) to = index;
        if (index < from && own.top + by < middle) to = Math.min(to, index);
      });
      held.to = to;
      const room = own.height + at[1].top - at[0].top - at[0].height;
      rows.forEach((row, index) => {
        const makes =
          index === from
            ? by
            : index > from && index <= to
              ? -room
              : index < from && index >= to
                ? room
                : 0;
        row.style.transform = makes ? `translateY(${makes}px)` : "";
      });
      rows[from].scrollIntoView?.({ block: "nearest" });
    },
    pointerUp: () => put(true),
    /** The browser took the pointer: nothing is moved. */
    pointerLost: () => put(false),
    click(event: HandlePress) {
      byKey = event.detail === 0;
      if (byKey || !dragged) read().steps(rowOf(event.currentTarget).from);
      dragged = false;
    },
    /** Move up (-1) or Move down (1) was pressed. */
    step(event: HandlePress, by: 1 | -1) {
      byKey = event.detail === 0;
      const { from } = rowOf(event.currentTarget);
      read().move(from, from + by);
    },
    /** Escape in the steps gives the point its own buttons again. */
    stepsKeyDown(event: HandleKey) {
      if (event.key !== "Escape") return;
      byKey = true;
      event.preventDefault();
      read().steps(null);
    },
    /**
     * Gives what moves a point the focus its row lost as it was drawn again:
     * the step pressed (`by`) while there is one that way, or what there is.
     */
    refocus(list: HTMLElement, index: number, by?: number) {
      if (!routeFocusLost(list)) return;
      const row = list.children[index];
      const of = (which: string) =>
        row?.querySelector<HTMLElement>(`[data-moves${which}]`);
      (of(`="${by}"`) ?? of(""))?.focus(byKey ? undefined : BY_POINTER);
    },
    keyDown(event: HandleKey) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      byKey = true;
      if (event.key === "Escape" && held && dragged) put(false);
      else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        const { from, rows } = rowOf(event.currentTarget);
        const to = from + (event.key === "ArrowUp" ? -1 : 1);
        if (!held && rows[to]) read().move(from, to);
      } else return;
      event.preventDefault();
    },
  };
}
