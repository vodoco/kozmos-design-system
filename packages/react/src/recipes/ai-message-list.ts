/**
 * AIMessageList's recipe: the thread's box, its log and its "jump to latest",
 * and how the thread keeps the reader's place (decisions 259, 261 and 262),
 * for every framework that draws one. React's `AIMessageList` and Vue's
 * `KozmosAIMessageList` draw and follow from it. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import { motionReduced } from "./reduced-motion";

/**
 * The thread's box, before a caller's class: its place in the product's
 * layout. In a flex column it takes the room its neighbours leave it, as the
 * list did (flex-1, a basis of 0): a long conversation never takes a header's
 * own height, or a flex-1 neighbour's share. A sheet fitted to the assistant
 * reads it at its content's height (AdaptiveMapShell's measurePanelContent).
 */
export const AI_MESSAGE_LIST_CLASS = "relative flex min-h-0 flex-1 flex-col";

/**
 * The log fills the box, and takes its corners, so its focus ring follows a
 * radius the product gives the box. It is relative: what a turn positions
 * (its hidden "You said") stays in the log's scroll, not in the box. It is
 * the box's one child in flow, so it fills the box from any basis; from its
 * content's (flex-auto), the box's own content height is the conversation's
 * in every engine, where WebKit resolved a basis of 0% against a height the
 * product gave the box. Its scrollbar's room is kept, so its turns wrap the
 * same whether or not it scrolls, and a sheet fitted to them is read at the
 * width it shows them at.
 */
export const AI_MESSAGE_LIST_LOG_CLASS =
  "relative flex min-h-0 flex-auto flex-col gap-4 rounded-[inherit] overflow-y-auto overscroll-contain [scrollbar-gutter:stable] px-4 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

/** The jump control's place: centred, 16 above the thread's bottom. */
export const AI_MESSAGE_LIST_JUMP_CLASS = "absolute inset-x-0 bottom-4 mx-auto";

/**
 * How near the bottom the reader must be to be at the end, in px: the
 * thread's own bottom padding (`py-4`), so the last turn is wholly in view
 * (decision 259). SwiftUI's and Compose's threads use the same 16.
 */
const AT_END = 16;

/**
 * How far below the top of the view the visitor's lowest message stops as a
 * long reply is followed, in px: the thread's own top padding (`py-4`), so
 * the question sits where the first turn does (decision 262). SwiftUI's and
 * Compose's threads use the same 16.
 */
const SENT_TOP = 16;

/**
 * The thread's own bottom padding (`py-4`), in px: its turns end this far
 * above its scrollable extent, so a message added below them starts at that
 * extent (decision 262's sends).
 */
const END_PADDING = 16;

/**
 * What an AIMessageList tells the turns inside it. UserMessage calls `sent`
 * with its own element as it is added, before the page is drawn:
 *
 * - a message the visitor sends brings the thread to its end, however far up
 *   they had scrolled (decision 259, answered by the owner 17 Dec 2026), or
 *   to the message 16 below the top, whichever is higher up (decision 262);
 * - only a message added below the turns that were there is sent: one
 *   inserted above them (older history) or mounted again where one was (a
 *   key changed) is not;
 * - the visitor's lowest message is the one the thread holds in view as it
 *   follows a reply, so a long reply is read from its question (decision
 *   262). The thread reads where each element is when it needs to.
 *
 * `sent` returns what to call as the message leaves the thread. Outside a
 * thread there is none.
 */
export interface AIMessageListThread {
  sent: (message: HTMLElement) => () => void;
}

/**
 * Whether the jump control shows (decision 261): 0 hidden, 1 shown, 2 shown
 * with something new below.
 */
export type AIMessageListJump = 0 | 1 | 2;

/**
 * One thread, for as long as its list is there. `follow` starts keeping the
 * reader's place in its log, and returns what stops it; `toLatest` is what
 * activating the jump control does; `sent` is what the visitor's messages
 * tell it.
 */
export function aiMessageListThread() {
  // The visitor's messages in the thread, as each told it, and every one
  // that ever did: a message is judged a send once (decision 262).
  const messages = new Set<HTMLElement>();
  const known = new WeakSet<HTMLElement>();
  // What `follow` does with a new visitor's message, and with the jump
  // control; nothing while it is off.
  let judge: (message: HTMLElement) => void = () => {};
  let toLatest = () => {};

  /**
   * Keeps the reader's place in `node`, the log. `control` is the jump
   * control while it is drawn, and `show` hears whether it is to be.
   */
  const follow = (
    node: HTMLElement,
    followLatest: boolean,
    control: () => HTMLElement | null,
    show: (jump: AIMessageListJump) => void,
  ) => {
    // Where an element's top is in the thread's content.
    const offset = (element: Element) =>
      element.getBoundingClientRect().top -
      node.getBoundingClientRect().top +
      node.scrollTop;
    // The visitor's lowest message still in the thread, the last in its
    // order, not the last added: older history inserted above does not
    // replace it, and if it is removed the one before it holds (decision
    // 262).
    const latest = () => {
      let top: number | null = null;
      for (const message of messages) {
        if (!node.contains(message)) continue;
        const at = offset(message);
        if (top === null || at >= top) top = at;
      }
      return top;
    };
    const bottom = () => node.scrollHeight - node.clientHeight;
    // How far the reader is from the end.
    const toEnd = () => bottom() - node.scrollTop;

    // Decision 259: follow the thread's growth only while the reader is
    // at its end. Watch the subtree, not the child count: a streaming
    // turn grows its own text without adding one, and a reply below the
    // fold has not been delivered.
    //
    // Whether the reader is at the end is kept, not measured as the thread
    // grows: by then the growth has moved the end away from a reader who
    // was at it — 400px of reply at once leaves them 400 from it. They
    // leave it the moment they scroll up, by any amount: the thread's
    // growth never moves the scroll position, so a smaller one is theirs.
    // They rejoin it when a scroll that does not move up brings them
    // within AT_END of the bottom.
    //
    // `held` is where a move up is judged from (round 6): at the end, the
    // furthest down the reader has been since the thread last moved them,
    // or the content clamped them at its very end; away from it, where
    // they were last measured. A slow drag moves less than a pixel a
    // scroll where the browser reads its place in fractions (half a pixel
    // in a page zoomed to 200%), so judged from the scroll before, it
    // would never leave.
    //
    // `jumped` is decision 261's control at work: 0 until it is activated;
    // 1 once it has been, until the next send: the reader chose the end,
    // so decision 262 no longer holds the question; 2 while its animated
    // scroll is on its way, when following never writes the position (a
    // write stops the scroll) and growth aims it at the new end instead.
    //
    // `width`, `last` and `tall` are the thread's width, its last turn and
    // that turn's height as last measured, for what is new below.
    //
    // `top` is the scroll position as last measured, and `turns` the turns
    // from the first one in view down, each with where it stood: how far
    // what the reader reads has been moved by a change above it (GAP-393).
    const seen = {
      held: 0,
      content: 0,
      window: 0,
      atEnd: true,
      news: false,
      jumped: 0,
      width: 0,
      last: null as HTMLElement | null,
      tall: 0,
      top: 0,
      turns: [] as [turn: Element, at: number][],
    };
    // Whether the browser keeps a reader's place itself (scroll anchoring).
    const anchors =
      typeof CSS !== "undefined" && !!CSS.supports?.("overflow-anchor", "auto");
    // How far the first of `turns` still in the thread has moved down.
    const moved = (turns: [Element, number][]) => {
      const kept = turns.find(([turn]) => turn.parentNode == node);
      return kept ? offset(kept[0]) - kept[1] : 0;
    };
    // Whether the browser says when an animated scroll has ended.
    const ends = "onscrollend" in node;
    // Keyboard focus on the jump control goes to the thread.
    const handOff = () => {
      if (control()?.matches(":focus")) node.focus({ preventScroll: true });
    };
    // Decision 261: the jump control shows while the reader is more than
    // AT_END from the end, and carries its dot once something new has
    // arrived below since they left it. It hides at the end, handing its
    // focus to the thread first.
    const tell = () => {
      const away = toEnd() > AT_END;
      if (!away) {
        seen.news = false;
        handOff();
      }
      show(away ? (seen.news ? 2 : 1) : 0);
    };
    const record = () => {
      // Raised as the reader, or an animated jump, goes down at the end.
      seen.held =
        seen.atEnd && toEnd() > 0.5
          ? Math.max(seen.held, node.scrollTop)
          : node.scrollTop;
      seen.content = node.scrollHeight;
      seen.window = node.clientHeight;
      seen.width = node.clientWidth;
      seen.last = node.lastElementChild as HTMLElement | null;
      seen.tall = seen.last?.offsetHeight ?? 0;
      seen.top = node.scrollTop;
      seen.turns = [...node.children]
        .map((turn): [Element, number] => [turn, offset(turn)])
        .filter(
          ([turn, at]) =>
            at + turn.getBoundingClientRect().height > node.scrollTop,
        );
      tell();
    };
    // The reader moving up leaves the end, and stops a jump on its way. A
    // move up that ends at the very bottom is the thread clamping the
    // scroll as it shrank, not the reader.
    const leave = () => {
      const up = node.scrollTop < seen.held - 0.5 && toEnd() > 0.5;
      if (up) {
        seen.atEnd = false;
        seen.jumped &&= 1;
      }
      return up;
    };
    // What changes above the turns in view moves them down, or up: older
    // history loaded, a row that said it was loading gone, an image come,
    // the thread rewrapping. The scroll position goes with them, so what
    // the reader reads stays where it was (GAP-393). A browser that anchors
    // a scroll does it already, but never at the very top, where a reader
    // of history is, nor once the turn it held to has gone: there its
    // position has not moved. A thread that shrank may have clamped it at
    // its end first: then it is judged from where the reader last was. A
    // pixel is no change: WebKit reads its place in whole ones in a zoomed
    // page, so a scroll of half of one looks like a turn moving.
    const hold = () => {
      const by = moved(seen.turns);
      const clamped = by < 0 && toEnd() < 0.5;
      if (
        Math.abs(by) <= 1 ||
        (anchors && !clamped && node.scrollTop != seen.top)
      )
        return;
      node.scrollTop = (clamped ? seen.top : node.scrollTop) + by;
      seen.held = node.scrollTop;
    };
    const settle = (to: number) => {
      const from = node.scrollTop;
      node.scrollTop = to;
      // The thread moved the reader: from here, they are judged where it
      // left them, as on SwiftUI.
      if (node.scrollTop !== from) seen.held = node.scrollTop;
      seen.atEnd = toEnd() <= AT_END;
      record();
    };
    // A send, and opening (decision 262): the end, or the visitor's
    // lowest message SENT_TOP below the top, whichever is higher up; a
    // message taller than the window lands with its top there. It may
    // move up: "never up" is following's rule.
    const land = () => {
      seen.jumped = 0;
      const sent = latest();
      settle(sent === null ? bottom() : Math.min(bottom(), sent - SENT_TOP));
    };
    // Following (decision 262): it stops where it would move the visitor's
    // lowest message from in view to above the top, less SENT_TOP. In view
    // is judged in the larger of the window before and after a resize, so
    // a window shrinking under a question in view holds it at the top too.
    // Out of view (above the top, where the reader put it; or no message),
    // or once the reader has jumped to the end, decision 259 alone applies.
    const keepUp = () => {
      const sent = latest();
      const window = Math.max(seen.window, node.clientHeight);
      let to = bottom();
      if (
        !seen.jumped &&
        sent !== null &&
        sent >= node.scrollTop &&
        sent < node.scrollTop + window
      )
        // Never up: a message already nearer the top than SENT_TOP stays.
        to = Math.min(to, Math.max(node.scrollTop, sent - SENT_TOP));
      settle(to);
    };
    // A jump, animated, aimed at the end as it is now.
    const aim = () => {
      node.scrollTo({ top: bottom(), behavior: "smooth" });
      record();
    };
    // Something new below a reader the thread does not follow (decision
    // 261): the thread grew since it was last measured, and its last turn
    // is new, or grew at the width the thread had, as on SwiftUI and
    // Compose. Older history inserted above, an earlier turn growing, and
    // turns rewrapping as the box resizes are not.
    const grew = () => {
      const last = node.lastElementChild as HTMLElement | null;
      if (
        (!seen.atEnd || !followLatest) &&
        node.scrollHeight > seen.content + 0.5 &&
        (last != seen.last ||
          (node.clientWidth == seen.width &&
            (last?.offsetHeight ?? 0) > seen.tall))
      )
        seen.news = true;
    };
    const scrolled = () => {
      // Growth the observers have not reported yet is judged first: this
      // scroll's record would hide it from them. A turn below the fold
      // growing by its style paints nothing, and Linux WebKit runs no
      // rendering update for that, so its ResizeObserver reports the
      // growth only in the next one, which may be this scroll's.
      const up = leave();
      if (followLatest) hold();
      grew();
      if (!up && toEnd() <= AT_END) {
        seen.atEnd = true;
        // Where the browser does not say when a scroll ends, a jump has
        // arrived within AT_END of the end.
        if (!ends) seen.jumped &&= 1;
      }
      record();
    };
    // A jump has arrived where its scroll ends at the end. WebKit also
    // ends one on its way each time it is aimed again.
    const ended = () => {
      if (toEnd() <= AT_END) seen.jumped &&= 1;
    };
    // The thread changed: in its DOM, or in a box, its own or a turn's.
    const changed = () => {
      // A move up the scroll event has not reported yet.
      leave();
      // A jump on its way is aimed again instead: a write would stop it.
      if (followLatest && seen.jumped < 2) hold();
      grew();
      if (seen.atEnd && followLatest) {
        if (seen.jumped > 1) aim();
        else keepUp();
      } else record();
    };
    // Decision 261's control: to the end, at once under either reduced
    // motion signal, else as the browser animates a scroll. The dot
    // clears and following resumes: the reader is at the end from now,
    // and the scroll down never reads as a move up. Keyboard focus on it
    // goes to the thread at once, before an animated scroll ends.
    toLatest = () => {
      handOff();
      seen.atEnd = true;
      seen.news = false;
      if (motionReduced(node) || !node.scrollTo) {
        seen.jumped = 1;
        settle(bottom());
      } else {
        seen.jumped = 2;
        // Its way down, from here, raises where a move up is judged from.
        seen.held = node.scrollTop;
        aim();
      }
    };
    // It opens where a send would take it: a panel reopened mid-reply is
    // read from its question too. Not following, it stays where it is.
    if (followLatest) land();
    else record();
    // A visitor's message, added below where the turns ended before this
    // update, less the bottom padding, is sent; one inserted above them, or
    // mounted again where one was, is not. Older history in the same update
    // has moved that end down, by as much as the last turn.
    judge = (message) => {
      const end = seen.content + moved([...seen.turns].reverse());
      if (followLatest && offset(message) >= end - END_PADDING - 0.5) land();
    };
    node.addEventListener("scroll", scrolled, { passive: true });
    node.addEventListener("scrollend", ended);

    // Its own box shrinking (a product resizing its panel) moves the end
    // away too, and a turn can grow with nothing changing in its DOM: an
    // image loading in it, a font swapping, a class or style changing. A
    // reader at the end stays there, as far as decision 262 allows.
    const resizes =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(changed);
    // Its box and each turn's are watched whole, border and padding too (a
    // class can grow a turn by its padding alone), again as turns are
    // added and removed.
    const watch = () => {
      resizes?.disconnect();
      [node, ...node.children].forEach((box) =>
        resizes?.observe(box, { box: "border-box" }),
      );
    };
    watch();
    const mutations =
      typeof MutationObserver === "undefined"
        ? undefined
        : new MutationObserver((records) => {
            if (records.some((record) => record.target == node)) watch();
            changed();
          });
    mutations?.observe(node, {
      characterData: true,
      childList: true,
      subtree: true,
    });
    return () => {
      judge = () => {};
      toLatest = () => {};
      node.removeEventListener("scroll", scrolled);
      node.removeEventListener("scrollend", ended);
      mutations?.disconnect();
      resizes?.disconnect();
    };
  };

  return {
    sent: (message: HTMLElement) => {
      messages.add(message);
      if (!known.has(message)) {
        known.add(message);
        judge(message);
      }
      return () => {
        messages.delete(message);
      };
    },
    follow,
    toLatest: () => toLatest(),
  };
}
