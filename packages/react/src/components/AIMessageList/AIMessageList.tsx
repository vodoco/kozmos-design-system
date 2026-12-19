import React from "react";
import { useComposedRefs } from "@radix-ui/react-compose-refs";
import { ArrowDown } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { motionReduced } from "../../recipes/reduced-motion";
import { DensityScope } from "../../theme/DensityScope";
import { FloatingActionButton } from "../FloatingActionButton/FloatingActionButton";
import { FLOATING_ACTION_BUTTON_PLUS_CLASS } from "../../recipes/floating-action-button";
import { USER_LEVEL_DOT_CLASS } from "../FloorSelector/user-level-dot";
import {
  AIMessageListThreadContext,
  type AIMessageListThread,
} from "./thread-end";

/**
 * `className` and `style` place the thread's box in the product's layout, as
 * they placed the list before decision 261: a height, a width, a position, a
 * grid cell, `hidden`. The scrolling log fills that box with its own fixed
 * classes, its 16px padding among them, so a padding class pads the box, not
 * the turns. `ref` and every other prop (`aria-*`, `tabIndex`, handlers) are
 * the log's.
 */
export interface AIMessageListProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Names the thread for assistive technology. */
  label?: string;
  /**
   * Keep the newest turn in view while the reader is at the end. On by
   * default: as the thread grows, a turn added or a turn growing however it
   * grows (a reply's words, an image loading in it, a font swapping, a class
   * changing), it follows to the end while the reader is there, within 16px
   * of it, and leaves a reader who has scrolled up, by any amount, exactly
   * where they are, until they scroll back down to it. A message the visitor sends
   * (UserMessage) brings the thread to its end wherever they were, or to the
   * message 16px below the top where the end would put it above, and while
   * that message is in view the thread follows a reply only until the
   * message reaches the top: a long reply is read from its question. Off,
   * the thread never scrolls itself: the product does.
   */
  followLatest?: boolean;
  /**
   * Float a "jump to latest" control over the thread's bottom whenever the
   * reader is more than 16px from its end (decision 261): the small
   * FloatingActionButton, neutral, with an arrow down. Activated, it scrolls
   * to the end (at once under reduced motion), aiming again at the end as
   * the thread grows on its way, and following resumes, no longer held at
   * the visitor's question until they send again; if it had focus, focus
   * goes to the thread. Once the last turn has grown or a turn has been
   * added below it, it carries a dot and says so. On by default, whatever
   * `followLatest` is; off for a product that draws its own.
   */
  jumpToLatest?: boolean;
  /** The jump control's name. "Jump to latest" by default. */
  jumpToLatestLabel?: string;
  /**
   * What the jump control says once something new has arrived below, read
   * as its description. "New messages below" by default.
   */
  newActivityLabel?: string;
}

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
 * The thread.
 *
 * `role="log"` with `aria-live="polite"` because turns arrive over time and
 * the visitor must hear them without losing their place — Story 5 AC2, and
 * Story 10 where a streamed acknowledgement is itself an arrival. Polite, not
 * assertive: an assistant reply never interrupts. The log says every turn
 * wherever the reader has scrolled: nothing it announces depends on the
 * scroll.
 *
 * It keeps the reader's place (decision 259): it follows its growth only
 * while they are at the end, so scrolling up to read an earlier turn, by any
 * amount, is not undone by the next word of a reply. The visitor's own
 * message is the exception: UserMessage tells the thread it was added, and
 * the thread goes to its end, or to the message 16 below the top, whichever
 * is higher up. While the visitor's lowest message is in view, following
 * never moves it above the top (decision 262): a long reply scrolls up as it
 * grows until its question reaches the top, then grows below the fold.
 */
const AIMessageList = React.forwardRef<HTMLDivElement, AIMessageListProps>(
  (
    {
      className,
      style,
      children,
      label = "Assistant conversation",
      followLatest = true,
      jumpToLatest = true,
      jumpToLatestLabel = "Jump to latest",
      newActivityLabel = "New messages below",
      ...props
    },
    ref,
  ) => {
    const inner = React.useRef<HTMLDivElement | null>(null);
    const composed = useComposedRefs(ref, inner);
    // Decision 261: whether the jump control shows, and with its dot; what
    // activating it does, from the follow effect below; and the control.
    // 0 hidden, 1 shown, 2 shown with new activity below.
    const [jump, setJump] = React.useState(0);
    const toLatest = React.useRef<() => void>(() => {});
    const control = React.useRef<HTMLButtonElement | null>(null);
    const newsId = React.useId();
    // The visitor's messages in the thread, as each told it, and every one
    // that ever did: a message is judged a send once (decision 262).
    const messages = React.useRef(new Set<HTMLElement>());
    const known = React.useRef(new WeakSet<HTMLElement>());
    // What the follow effect below does with a new visitor's message;
    // nothing while it is off.
    const judge = React.useRef<(message: HTMLElement) => void>(() => {});
    const thread = React.useMemo<AIMessageListThread>(
      () => ({
        sent: (message) => {
          messages.current.add(message);
          if (!known.current.has(message)) {
            known.current.add(message);
            judge.current(message);
          }
          return () => {
            messages.current.delete(message);
          };
        },
      }),
      [],
    );

    React.useEffect(() => {
      const node = inner.current;
      if (!node) return;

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
        for (const message of messages.current) {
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
      };
      // Whether the browser says when an animated scroll has ended.
      const ends = "onscrollend" in node;
      // Keyboard focus on the jump control goes to the thread.
      const handOff = () => {
        if (control.current?.matches(":focus"))
          node.focus({ preventScroll: true });
      };
      // Decision 261: the jump control shows while the reader is more than
      // AT_END from the end, and carries its dot once something new has
      // arrived below since they left it. It hides at the end, handing its
      // focus to the thread first. React keeps an unchanged state as it was.
      const show = () => {
        const away = toEnd() > AT_END;
        if (!away) {
          seen.news = false;
          handOff();
        }
        setJump(away ? (seen.news ? 2 : 1) : 0);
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
        show();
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
      const follow = () => {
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
      // Compose. Older history inserted above (which Chromium keeps a
      // mid-scroll reader's place over, and WebKit never does), an earlier
      // turn growing, and turns rewrapping as the box resizes are not.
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
        grew();
        if (seen.atEnd && followLatest) {
          if (seen.jumped > 1) aim();
          else follow();
        } else record();
      };
      // Decision 261's control: to the end, at once under either reduced
      // motion signal, else as the browser animates a scroll. The dot
      // clears and following resumes: the reader is at the end from now,
      // and the scroll down never reads as a move up. Keyboard focus on it
      // goes to the thread at once, before an animated scroll ends.
      toLatest.current = () => {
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
      // mounted again where one was, is not.
      judge.current = (message) => {
        if (followLatest && offset(message) >= seen.content - END_PADDING - 0.5)
          land();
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
        judge.current = () => {};
        toLatest.current = () => {};
        node.removeEventListener("scroll", scrolled);
        node.removeEventListener("scrollend", ended);
        mutations?.disconnect();
        resizes?.disconnect();
      };
      // Deliberately NOT keyed on children. The observers already see every
      // change, and children is a fresh value on every render — keeping it
      // here tore down and rebuilt a MutationObserver once per streamed
      // token, in the one component guaranteed to re-render on each of them.
    }, [followLatest]);

    return (
      // The SDK's touch geometry under any density (decision 89).
      <AIMessageListThreadContext.Provider value={thread}>
        {/* The thread's box: its place in the product's layout, which
          the product's className and style give it, and the jump control
          floats in (decision 261). The root, so the log and the control
          both keep the SDK's touch geometry. In a flex column it takes
          the room its neighbours leave it, as the list did (flex-1, a
          basis of 0): a long conversation never takes a header's own
          height, or a flex-1 neighbour's share. A sheet fitted to the
          assistant reads it at its content's height (AdaptiveMapShell's
          measurePanelContent). */}
        <DensityScope density="touch" asChild>
          <div
            className={cn("relative flex min-h-0 flex-1 flex-col", className)}
            style={style}
          >
            {/* The log fills the box, and takes its corners, so its focus
              ring follows a radius the product gives the box. It is
              relative: what a turn positions (its hidden "You said") stays
              in the log's scroll, not in the box. It is the box's one child
              in flow, so it fills the box from any basis; from its
              content's (flex-auto), the box's own content height is the
              conversation's in every engine, where WebKit resolved a basis
              of 0% against a height the product gave the box. Its
              scrollbar's room is kept, so its turns wrap the same whether
              or not it scrolls, and a sheet fitted to them is read at the
              width it shows them at. */}
            <div
              aria-live="polite"
              aria-label={label}
              className="relative flex min-h-0 flex-auto flex-col gap-4 rounded-[inherit] overflow-y-auto overscroll-contain [scrollbar-gutter:stable] px-4 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              // Its height is the room its box gives it: a shell reading its
              // panel at its content's height holds it there and reads what
              // it hides, so its scroll never moves (AdaptiveMapShell).
              data-kozmos-fill-scroller=""
              ref={composed}
              role="log"
              // A Tab stop: a keyboard scrolls the thread from it, which may
              // hold no control. Where the jump control hands focus as it
              // goes (decision 261). A product's own tabIndex wins.
              tabIndex={0}
              {...props}
            >
              {children}
            </div>
            {jumpToLatest && jump ? (
              // Outside the log, so it is never announced as a turn: its name,
              // and the news as its description, are read when it is reached.
              // Centred 16 above the thread's bottom.
              <FloatingActionButton
                aria-describedby={newsId}
                aria-label={jumpToLatestLabel}
                className="absolute inset-x-0 bottom-4 mx-auto"
                onClick={() => toLatest.current()}
                ref={control}
                size="sm"
                type="button"
                variant="secondary"
              >
                <ArrowDown className={FLOATING_ACTION_BUTTON_PLUS_CLASS} />
                {jump > 1 ? (
                  // FloorSelector's dot (decision 38): the theme's primary with
                  // a halo of the surface, at the top end corner.
                  <span aria-hidden="true" className={USER_LEVEL_DOT_CLASS} />
                ) : null}
                <span hidden id={newsId}>
                  {jump > 1 ? newActivityLabel : null}
                </span>
              </FloatingActionButton>
            ) : null}
          </div>
        </DensityScope>
      </AIMessageListThreadContext.Provider>
    );
  },
);
AIMessageList.displayName = "AIMessageList";

export { AIMessageList };
