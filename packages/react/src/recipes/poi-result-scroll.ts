import { ownBox, zoomOf } from "./kiosk";
import { motionReduced } from "./reduced-motion";
import { standardMotion } from "./standard-motion";

/**
 * How the POI results scroll, for every framework that draws them:
 * POIResultList bringing its selected result into view (row 70), and
 * POIResultGroup opening, scrolling inside itself and closing (decision
 * 293). Framework-free (`recipes.framework-free.test.ts`): it reads the
 * page's DOM, as both frameworks' parts do once they are drawn.
 */

/** The group's box, by which a result finds the group it is in. */
export const POI_RESULT_GROUP_MARK = "kozmos-poi-result-group";
/**
 * On the group's list while it scrolls inside itself: which scrollbar it
 * draws (`scrollbarFor`), and by it that it scrolls (owned CSS).
 */
const SCROLLS = "data-kozmos-scrollbar";

/** What scrolls: a box, or the page. */
interface Scroller {
  node: HTMLElement;
  page: boolean;
  /**
   * How many of its pixels one of the results' is: 1 but where a kiosk's
   * results scroll the page around them. Every length here is the results'.
   */
  zoom: number;
}

/** Room left beside a result brought into view: the gap between two results. */
const REVEAL_MARGIN = 12;

/**
 * Whether a box is one that scrolls down, whatever it holds.
 *
 * One that hides its overflow is only when it says so with
 * `data-kozmos-scroller`. AdaptiveMapShell's sheet does: below its largest
 * detent it hides its overflow and every touch moves the sheet, so a finger
 * cannot scroll it, yet only script can bring a result into it. Any other box
 * that hides its overflow is clipping — a group's rounded corners — and a
 * pixel of rounding must not make it the one that moves.
 */
function canScroll(node: HTMLElement, view: Window) {
  const { overflowY } = view.getComputedStyle(node);
  return (
    /^(auto|scroll|overlay)$/.test(overflowY) ||
    (overflowY === "hidden" && node.hasAttribute("data-kozmos-scroller"))
  );
}

/** The boxes around `element`, inwards out, short of the page. */
function boxesAround(element: HTMLElement) {
  const { body, documentElement } = element.ownerDocument;
  const found: HTMLElement[] = [];
  for (
    let node = element.parentElement;
    node && node !== body && node !== documentElement;
    node = node.parentElement
  )
    found.push(node);
  return found;
}

/**
 * What scrolls around `element`: the nearest box that does, or, when nothing
 * around it does, the page.
 */
function scrollerOf(element: HTMLElement): Scroller | null {
  const document = element.ownerDocument;
  const view = document.defaultView;
  if (!view) return null;
  const node = boxesAround(element).find(
    (box) => box.scrollHeight > box.clientHeight && canScroll(box, view),
  );
  const scroller = (node: HTMLElement, page: boolean) => ({
    node,
    page,
    zoom: zoomOf(element) / zoomOf(node),
  });
  if (node) return scroller(node, false);
  // A page that hides its overflow is an app frame, not a document to scroll.
  const page = document.scrollingElement ?? document.documentElement;
  if (
    page instanceof view.HTMLElement &&
    page.scrollHeight > page.clientHeight &&
    ![document.documentElement, document.body].some(
      (node) =>
        node && /^(hidden|clip)$/.test(view.getComputedStyle(node).overflowY),
    )
  )
    return scroller(page, true);
  return null;
}

/** A computed length: `auto`, and a share of the box, are none. */
const px = (value: string) =>
  /^[\d.]+px$/.test(value) ? parseFloat(value) : 0;

/**
 * Where a result can be read in what scrolls, from the window's top.
 *
 * Not in the scroller's padding: the sheet's bottom padding is the device's
 * home indicator. Nor in its `scroll-padding`, which is how a product says
 * that a bar of its own covers an edge. Both are counted from that edge, as
 * a browser's own `scrollIntoView` counts the second, so the deeper holds.
 */
function viewOf({ node, page, zoom }: Scroller) {
  // The page's own is the root's, whichever element scrolls it.
  const style = getComputedStyle(
    page ? node.ownerDocument.documentElement : node,
  );
  const top = page ? 0 : ownBox(node).top + node.clientTop;
  const inset = (edge: "Top" | "Bottom") =>
    Math.max(
      page ? 0 : px(style[`padding${edge}`]),
      px(style[`scrollPadding${edge}`] ?? ""),
    );
  return {
    top: (top + inset("Top")) / zoom,
    bottom: (top + node.clientHeight - inset("Bottom")) / zoom,
  };
}

/** Moves what scrolls by `distance`, and nothing around it. */
function scrollBy(
  { node, page, zoom }: Scroller,
  target: HTMLElement,
  distance: number,
) {
  if (Math.abs(distance) < 1) return;
  const top = distance * zoom;
  const view = target.ownerDocument.defaultView!;
  const behavior: ScrollBehavior = motionReduced(target, view)
    ? "auto"
    : "smooth";
  if (page) view.scrollBy({ top, behavior });
  else if (typeof node.scrollBy === "function")
    node.scrollBy({ top, behavior });
  else node.scrollTop += top;
}

/**
 * The least distance that brings `target` into view, with `margin` beside
 * it. A target taller than the view keeps its top in view, where its name is.
 */
function distanceTo(scroller: Scroller, target: HTMLElement, margin: number) {
  const view = viewOf(scroller);
  const box = ownBox(target);
  const toTop = box.top - view.top - margin;
  if (box.top < view.top) return toTop;
  return box.bottom > view.bottom
    ? Math.min(box.bottom - view.bottom + margin, toTop)
    : 0;
}

/** How far what scrolls has been. */
const placeOf = ({ node, zoom }: Scroller) => node.scrollTop / zoom;

/** Puts what scrolls at `place`, at once, whatever its own scroll-behavior. */
function place({ node, zoom }: Scroller, to: number) {
  const top = to * zoom;
  if (typeof node.scrollTo === "function")
    node.scrollTo({ top, behavior: "instant" });
  else node.scrollTop = top;
}

/** A drawn group, as what brings a result into view reads it. */
interface DrawnGroup {
  list: HTMLElement;
  /** Whether it is open, as it was last sized. */
  open: boolean;
  /** What its list scrolls in, whether or not it now has to. */
  scroller: Scroller | null;
  /** On its way from open to closed, or back. */
  moving: boolean;
  /** Waits for the group to be sized and still. */
  still?: () => void;
}
const groups = new WeakMap<Element, DrawnGroup>();

/**
 * Scroll `target` into view by the least distance: in what its list scrolls
 * in, and only that. `scrollIntoView` would also move every scrolling
 * ancestor, the sheet and the page included. A member of a group that
 * scrolls inside itself comes into view in the group, and the group in the
 * list; while its group opens or closes, that waits for it to be done.
 */
export function revealWithin(target: HTMLElement) {
  const box = target.closest<HTMLElement>(`.${POI_RESULT_GROUP_MARK}`);
  const group = box && groups.get(box);
  if (group && (group.moving || group.open !== "expanded" in box.dataset)) {
    group.still = () => revealWithin(target.isConnected ? target : box);
    return;
  }
  if (group?.list.hasAttribute(SCROLLS) && group.list.contains(target)) {
    const own = { node: group.list, page: false, zoom: 1 };
    scrollBy(own, target, distanceTo(own, target, REVEAL_MARGIN));
    if (group.scroller)
      scrollBy(group.scroller, box!, distanceTo(group.scroller, box!, 0));
    return;
  }
  const scroller = scrollerOf(target);
  if (scroller)
    scrollBy(scroller, target, distanceTo(scroller, target, REVEAL_MARGIN));
}

/**
 * How much of themselves the open groups that `scroller` scrolls hide. Such a
 * group is as tall as the view there is, so a sheet fitted to its content is
 * to count what it hides: read as drawn, each is as tall as the other, and
 * neither grows. None for one on its way, which the sheet follows.
 */
export function hiddenByPOIResultGroups(scroller: HTMLElement) {
  let hidden = 0;
  scroller
    .querySelectorAll<HTMLElement>(`.${POI_RESULT_GROUP_MARK}`)
    .forEach((box) => {
      const group = groups.get(box);
      if (
        group?.scroller?.node === scroller &&
        !group.moving &&
        group.list.hasAttribute(SCROLLS)
      )
        hidden += group.list.scrollHeight - group.list.clientHeight;
    });
  return hidden;
}

/** A group as it has just been drawn. */
export interface POIResultGroupDrawing {
  open: boolean;
  /** Whether it has members to fold away. */
  foldable: boolean;
  /** How many of its members it shows closed. */
  rows: number;
  /** Whether any of its members takes focus: one that is unavailable does not. */
  reachable: boolean;
  /** The scrollbar it draws while it scrolls inside itself. */
  scrollbar: "hidden" | "thin";
  /** It has closed: the members it folds away are no longer to be drawn. */
  folded: () => void;
}

/**
 * How a group opens, scrolls inside itself and closes (decision 293).
 *
 * Open, it is at most as tall as what its list scrolls in shows, inside that
 * box's padding, so its members scroll between its top and its Hide; at
 * their end the scroll carries on to the list. A group that needs less takes
 * less. Where one whole member and Hide do not fit together (enlarged words,
 * a phone on its side), it is as tall as it needs and the list alone scrolls;
 * but a list that is held, in a sheet below its largest detent, cannot, so
 * there the members give way and Hide stays in what the sheet shows.
 *
 * When that room changes, what is read keeps its place: the member at the
 * group's top, and the list's own scroll as far as Hide stays in view.
 *
 * It opens and closes on the standard motion, its height and the list's move
 * to it as one: a browser's own smooth scroll has a curve of its own. Only a
 * change of `open` moves it. Its first drawing and a change of the room it
 * has are at once.
 *
 * Given its list, in the page. Call `draw` with every drawing that changes
 * one of its values, and `leave` when the group leaves the page.
 */
export function poiResultGroupScroll(list: HTMLElement) {
  const box = list.parentElement!;
  const view = box.ownerDocument.defaultView!;
  const group: DrawnGroup = {
    list,
    open: false,
    scroller: null,
    moving: false,
  };
  groups.set(box, group);
  let drawn: POIResultGroupDrawing | undefined;
  let halt = () => {};
  /**
   * The nearest box around it that is one to scroll, whether or not it now
   * has to. A map shell that has not measured itself is as tall as all it
   * holds, and scrolls once it has: its size is what says so.
   */
  let around: HTMLElement | undefined;
  /**
   * The map shell's panel, when that is what it scrolls in. Fitted to its
   * content, the panel grows and the box inside it stays as tall as the group
   * has made it, so the panel is what says that there is more room.
   */
  const panel = () => {
    const node = group.scroller?.node;
    return node?.hasAttribute("data-kozmos-scroller")
      ? node.parentElement
      : null;
  };

  const control = () => list.nextElementSibling as HTMLElement | null;
  const heightOf = (element: Element) => ownBox(element).height;
  const roomIn = (scroller: Scroller) => {
    const { top, bottom } = viewOf(scroller);
    return bottom - top;
  };
  /** How far down what scrolls an element is, from the top of its view there. */
  const offset = (scroller: Scroller, element: Element) =>
    ownBox(element).top - viewOf(scroller).top + placeOf(scroller);
  /**
   * The gap above it where nothing else is, as under a sheet's grip. There it
   * is at the top with the list at its start: a list scrolled by such a gap
   * would take the next drag down, and the sheet would seem not to follow.
   */
  const gap = (scroller: Scroller) => {
    const above = offset(scroller, box);
    return above > 0 && above <= REVEAL_MARGIN ? above : 0;
  };
  /** As tall as it needs, whether or not it is one that scrolls. */
  const free = () => {
    list.style.height = list.style.maxHeight = list.style.overflow = "";
  };
  /** As tall as it needs, and not scrolling. */
  const whole = () => {
    free();
    list.removeAttribute(SCROLLS);
  };
  /** The height of its list closed: its first rows, whatever else is drawn. */
  const closedHeight = () => {
    const last = list.children[Math.min(drawn!.rows, list.children.length) - 1];
    return last ? ownBox(last).bottom - ownBox(list).top + list.scrollTop : 0;
  };

  /**
   * Finds what the list scrolls in, and the room it has. With the group
   * drawn taller than any view, a box that grows with it is told from one
   * that only has room to spare: the page around that one is not to move.
   */
  const measure = () => {
    list.style.height = "99999px";
    group.scroller = scrollerOf(box);
    around =
      group.scroller && !group.scroller.page
        ? group.scroller.node
        : boxesAround(box).find((node) => canScroll(node, view));
    const room = group.scroller
      ? roomIn(group.scroller) - gap(group.scroller)
      : 0;
    list.style.height = "";
    return room;
  };
  /**
   * Whether what it scrolls in is held, so that only script scrolls it
   * (`canScroll`), or is in a sheet on its way between two detents: how much
   * of a member fits is read where that comes to rest.
   */
  const held = () => {
    const node = group.scroller?.node;
    return (
      !!node &&
      (view.getComputedStyle(node).overflowY === "hidden" ||
        boxesAround(node).some((sheet) =>
          // jsdom has no animations.
          sheet
            .getAnimations?.()
            .some(
              (animation) =>
                (animation as CSSTransition).transitionProperty === "height",
            ),
        ))
    );
  };

  /**
   * A list that scrolls is a Tab stop of its own in Firefox, with no name
   * and nothing drawn. Its members' controls scroll it, so it is none, as a
   * Tree's is not. Where none of them takes focus it is one, everywhere,
   * named as the group is, or a keyboard could not read past the first few.
   */
  const stop = (scrolls: boolean) => {
    const alone = scrolls && !drawn!.reachable;
    if (scrolls) list.tabIndex = alone ? 0 : -1;
    else list.removeAttribute("tabindex");
    const name = alone && box.getAttribute("aria-label");
    if (name) list.setAttribute("aria-label", name);
    else list.removeAttribute("aria-label");
  };

  /** Sizes an open group to the room there is. */
  const fit = () => {
    const at = list.scrollTop;
    // The mark stays on through the measuring: as tall as it needs, the list
    // draws no bar, and each change of the mark styles every member anew. A
    // sheet under a finger is sized at every frame.
    free();
    const room = Math.max(
      0,
      Math.floor(measure() - (box.offsetHeight - list.offsetHeight)),
    );
    const tallest = Array.from(list.children).reduce(
      (most, row) => Math.max(most, (row as HTMLElement).offsetHeight),
      0,
    );
    const scrolls =
      drawn!.foldable &&
      (tallest <= room || held()) &&
      list.offsetHeight > room;
    if (scrolls) {
      list.style.maxHeight = `${room}px`;
      if (list.getAttribute(SCROLLS) !== drawn!.scrollbar)
        list.setAttribute(SCROLLS, drawn!.scrollbar);
      list.scrollTop = at;
    } else list.removeAttribute(SCROLLS);
    stop(scrolls);
  };

  // What an open group is sized by: what its list scrolls in and whether that
  // is held, the window, its own Hide, and its width, as words that wrap need
  // more height.
  const sizes = () =>
    [
      view.document.documentElement.clientHeight,
      view.document.documentElement.clientWidth,
      control()?.offsetHeight,
      box.offsetWidth,
      group.scroller && roomIn(group.scroller),
      held(),
      around?.clientHeight,
      panel()?.clientHeight,
    ].join();
  /** What it was last sized by, the room then, and how far its list was scrolled. */
  let seen = "";
  let room = 0;
  let left = 0;
  const note = () => {
    const { scroller } = group;
    seen = sizes();
    room = scroller ? roomIn(scroller) : 0;
    left = scroller ? placeOf(scroller) : 0;
  };
  // A box that grows cuts its scroll short before the group has grown with
  // it. That is no scroll of the reader's: by then the sizes are others.
  const scrolled = () => {
    if (!group.moving && sizes() === seen) left = placeOf(group.scroller!);
  };

  /** Sizes an open group to a room that has changed, keeping what is read. */
  const refit = () => {
    const { scroller } = group;
    if (!scroller) {
      fit();
      return;
    }
    const { node } = scroller;
    const cut = node.scrollTop >= node.scrollHeight - node.clientHeight - 1;
    const now = placeOf(scroller);
    const from = cut ? Math.max(left, now) : now;
    const scrolls = list.hasAttribute(SCROLLS);
    const inner = list.scrollTop;
    const top = offset(scroller, list);
    const height = box.offsetHeight;
    const end = offset(scroller, box) + height;
    const hide = control();
    const shown = !!hide && end > from && end - hide.offsetHeight < from + room;
    fit();
    if (group.scroller?.node !== node) return;
    const scrolling = list.hasAttribute(SCROLLS);
    let to = from;
    // Read past it, and what is read is below it.
    if (end <= from) to += box.offsetHeight - height;
    // The members' place is the list's now,
    else if (scrolls && !scrolling) to += inner;
    // or the list's is theirs.
    else if (!scrolls && scrolling && from > top) {
      list.scrollTop = from - top;
      to -= list.scrollTop;
    }
    if (to !== placeOf(scroller)) place(scroller, to);
    if (shown && scrolling) {
      const away = distanceTo(scroller, hide, 0);
      if (away) place(scroller, placeOf(scroller) + away);
    }
  };

  let observer: ResizeObserver | null = null;
  let scrolls: EventTarget | undefined;
  const resized = () => {
    // On its way, what is as tall as its content changes with it, as a sheet
    // fitted to it does. Its end sizes it to what there is then.
    if (group.moving || sizes() === seen) return;
    const { scroller } = group;
    const was = around;
    refit();
    // A width can change which box scrolls, and a height whether it has to.
    if (group.scroller?.node !== scroller?.node || around !== was) watch();
    note();
  };
  /** Follows the size of what it is in: called once that is known. */
  const watch = () => {
    unwatch();
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(resized);
      // The page's own box is as tall as all it holds: the window says.
      if (around) observer.observe(around);
      const sheet = panel();
      if (sheet) observer.observe(sheet);
      const hide = control();
      if (hide) observer.observe(hide);
    }
    if (group.scroller) {
      const { node, page } = group.scroller;
      scrolls = page ? node.ownerDocument : node;
      scrolls.addEventListener("scroll", scrolled, { passive: true });
    }
    view.addEventListener("resize", resized);
  };
  const unwatch = () => {
    observer?.disconnect();
    scrolls?.removeEventListener("scroll", scrolled);
    view.removeEventListener("resize", resized);
  };

  const settled = () => {
    const { still } = group;
    group.still = undefined;
    still?.();
  };
  /**
   * Opens or closes it: from what is drawn now, to what `to` draws. Both ends
   * are measured first, then walked between, so wherever the list cannot
   * scroll as far as asked, it moves only as far as it will.
   */
  const turn = (from: number, scroller: Scroller | null, to: () => void) => {
    // A browser that anchors its scroll would move the list against this.
    const anchor = scroller?.node.style.overflowAnchor ?? "";
    if (scroller) scroller.node.style.overflowAnchor = "none";
    const start = scroller ? placeOf(scroller) : 0;
    to();
    const height = heightOf(list);
    const end = scroller ? placeOf(scroller) : 0;
    const { open } = group;
    const scrolls = list.hasAttribute(SCROLLS);
    let left = start;
    let mine = true;
    let frame = 0;
    // A wheel's first tick may move nothing, and the next write would undo it.
    const wheel = (event: Event) => {
      if (!list.contains(event.target as Node)) mine = false;
    };
    scroller?.node.addEventListener("wheel", wheel, { passive: true });
    halt = () => {
      view.cancelAnimationFrame(frame);
      scroller?.node.removeEventListener("wheel", wheel);
      if (scroller) scroller.node.style.overflowAnchor = anchor;
      group.moving = false;
      halt = () => {};
    };
    /** The end: its last height, and what follows. */
    const land = () => {
      mine &&= !scroller || placeOf(scroller) === left;
      halt();
      if (open) fit();
      else list.style.height = `${height}px`;
      if (scroller && mine) place(scroller, end);
      if (open) note();
      // Closed, it is settled by the drawing without its members.
      if (open) settled();
      else drawn!.folded();
    };
    const motion = standardMotion(box, view);
    if (!motion || (Math.abs(height - from) < 1 && Math.abs(end - start) < 1)) {
      left = end;
      land();
      return;
    }
    group.moving = true;
    list.style.height = `${from}px`;
    list.style.maxHeight = "none";
    if (!scrolls) list.style.overflow = "hidden";
    if (scroller) {
      place(scroller, start);
      left = placeOf(scroller);
    }
    let began: number | undefined;
    const step = (now: number) => {
      began ??= now;
      const progress = Math.min(1, (now - began) / motion.ms);
      if (progress === 1) {
        land();
        return;
      }
      const e = motion.ease(progress);
      // The product, or the reader, has moved the list: it is theirs, and
      // only the height goes on.
      if (scroller && placeOf(scroller) !== left) mine = false;
      list.style.height = `${from + (height - from) * e}px`;
      if (scroller && mine) {
        place(scroller, start + (end - start) * e);
        left = placeOf(scroller);
      }
      frame = view.requestAnimationFrame(step);
    };
    frame = view.requestAnimationFrame(step);
  };

  /** The list's scroll that brings the group's top to the top of its view. */
  const toTop = (scroller: Scroller) => offset(scroller, box) - gap(scroller);

  const open = () => {
    const midway = group.moving;
    const from = midway ? heightOf(list) : closedHeight();
    if (!midway) measure();
    const { scroller } = group;
    halt();
    watch();
    turn(from, scroller, () => {
      fit();
      // All of it is in view at the top; one the room cannot hold stays put.
      if (scroller && box.offsetHeight <= roomIn(scroller) + 1)
        place(scroller, toTop(scroller));
    });
  };

  const close = () => {
    const from = heightOf(list);
    const { scroller } = group;
    halt();
    unwatch();
    // Read first: a browser that anchors its scroll would hold Hide where it
    // was, and the groups below out of view.
    const past = !!scroller && ownBox(box).top < viewOf(scroller).top + 1;
    turn(from, scroller, () => {
      whole();
      stop(false);
      list.style.overflow = "hidden";
      list.style.height = `${closedHeight()}px`;
      list.scrollTop = 0;
      if (!scroller) return;
      place(
        scroller,
        past
          ? toTop(scroller)
          : placeOf(scroller) + distanceTo(scroller, box, 0),
      );
    });
  };

  return {
    draw(next: POIResultGroupDrawing) {
      const turned = !!drawn && drawn.open !== next.open && next.foldable;
      drawn = next;
      group.open = next.open;
      if (turned) {
        if (next.open) open();
        else close();
        return;
      }
      // Its own end sizes one on its way.
      if (group.moving) return;
      if (next.open) {
        fit();
        watch();
        note();
      } else {
        unwatch();
        whole();
        stop(false);
        // Closed with nothing to fold, it has still closed.
        next.folded();
      }
      settled();
    },
    leave() {
      halt();
      unwatch();
      groups.delete(box);
    },
  };
}

/**
 * Escape, from a member of an open group: focus goes to its Hide, which a
 * group of 250 keeps in view and Tab alone reaches past every member. It
 * says so (`aria-keyshortcuts`) and folds nothing, so Enter does.
 */
export function leavePOIResultGroup(event: {
  key: string;
  defaultPrevented: boolean;
  currentTarget: EventTarget | null;
  preventDefault: () => void;
}) {
  if (event.key !== "Escape" || event.defaultPrevented) return;
  const control = (event.currentTarget as Element)
    .nextElementSibling as HTMLElement | null;
  if (!control) return;
  event.preventDefault();
  control.focus();
}
