import * as React from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Cursor02, XClose } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { OverlayContainerContext } from "../../theme/overlay-container";
import { Backdrop, type BackdropTargetItem } from "../Backdrop/Backdrop";
import { Button } from "../Button/Button";
import { Heading } from "../Heading/Heading";
import { IconButton } from "../IconButton/IconButton";
import { Notice } from "../Notice/Notice";
import {
  Popover,
  PopoverAnchor,
  PopoverArrow,
  PopoverContent,
} from "../Popover/Popover";
import { ProgressBar } from "../Progress/ProgressBar";
import { Text } from "../Text/Text";
import {
  TOUR_STEP_ACTIONS_CLASS,
  TOUR_STEP_ARROW_CLASS,
  TOUR_STEP_ARROW_HEIGHT,
  TOUR_STEP_ARROW_WIDTH,
  TOUR_STEP_BACKDROP_CLASS,
  TOUR_STEP_BODY_CLASS,
  TOUR_STEP_CLASS,
  TOUR_STEP_CLOSE_CLASS,
  TOUR_STEP_CONTENT_CLASS,
  TOUR_STEP_DISMISS_CLASS,
  TOUR_STEP_EDGE_PADDING,
  TOUR_STEP_EYEBROW_CLASS,
  TOUR_STEP_FOOTER_CLASS,
  TOUR_STEP_HEADER_CLASS,
  TOUR_STEP_INSTRUCTION_CLASS,
  TOUR_STEP_POINTER_CLASS,
  TOUR_STEP_PROGRESS_BAR_CLASS,
  TOUR_STEP_PROGRESS_CLASS,
  TOUR_STEP_PROGRESS_TEXT_CLASS,
  TOUR_STEP_SECTIONS_CLASS,
  TOUR_STEP_STATUS_CLASS,
  TOUR_STEP_TARGET_OFFSET,
  TOUR_STEP_TITLE_CLASS,
  createTourAnchor,
  formatTourPosition,
  tourPlacing,
  tourStepCount,
  type TourMeasurable,
} from "../../recipes/tour-step";

/**
 * What a step points at (GAP-188): an element, a ref to one, a virtual
 * element (anything with `getBoundingClientRect()`, such as a point on a
 * map), a rect in the viewport's coordinates, or nothing. Backdrop's target,
 * one thing at a time.
 */
export type TourStepTarget = BackdropTargetItem;

/** Which side of its target the card prefers; it flips where there is no room. */
export type TourStepSide = "top" | "right" | "bottom" | "left";

/** Where along that side it sits. */
export type TourStepAlign = "start" | "center" | "end";

/** A press outside the card, or focus moving outside it. */
export type TourStepOutsideEvent = Parameters<
  NonNullable<
    React.ComponentPropsWithoutRef<
      typeof PopoverPrimitive.Content
    >["onInteractOutside"]
  >
>[0];

/** The instruction's tone: what to do (info), or that something is wrong (warning). */
export type TourStepInstructionTone = "info" | "warning";

export interface TourStepProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "title" | "children"
> {
  /**
   * Whether the step is shown. Defaults to true: render it to show it, or
   * keep it and pass false to let it leave as a popover does.
   */
  open?: boolean;
  /**
   * What the step points at: the card sits beside it, its arrow pointing at
   * it, and Backdrop's cut-out lights it, while the rest of the page is
   * dimmed. With none, or one that is not on the page (a ref to nothing, an
   * element with no box), the whole page is dimmed and the card, with no
   * arrow, places itself in the middle of the window.
   */
  target?: TourStepTarget;
  /**
   * Where the card is placed, apart from what it lights (decision 198,
   * GAP-220): an element, a ref, a virtual element or a rect, as `target`
   * takes. The card sits beside the anchor, its arrow pointing at it, while
   * Backdrop still lights `target`; where the card overlaps the lit area it
   * stays above the cut-out. A map's lit area with an editor laid over it is
   * one: the card sits beside the editor, on the lit map. Left out, or not on
   * the page, the card is placed by `target`, as before.
   */
  anchor?: TourStepTarget;
  /**
   * The tour's name, the eyebrow's words before the position: "Edit a POI".
   * A closing step with no `stepCount` may carry its own state: "Edit a POI ·
   * completed".
   */
  tourLabel?: React.ReactNode;
  /** This step, from 1. Past `stepCount`, it reads as the last. */
  step?: number;
  /**
   * How many steps the tour has. With it, the position ("2 of 5") and the
   * progress bar are drawn; without it, neither is, and the card is a single
   * hint (a coachmark, GAP-157), a welcome or a closing card.
   */
  stepCount?: number;
  /** The step's title: the dialog's name, a level 2 heading. */
  title: React.ReactNode;
  /** The step's words under the title, in the muted ink. */
  body?: React.ReactNode;
  /**
   * What to do now, as the tour is waiting for it: "Open Settings, then User
   * Management, or select Next to go there." A Notice in `instructionTone`,
   * in a polite live region mounted with each step, so a change while the
   * step is open is read out.
   */
  instruction?: React.ReactNode;
  /**
   * The instruction's tone. Defaults to "info", with a pointer; "warning",
   * with the warning's own mark, says the step cannot go on as it should
   * ("This step can't be shown on this version of the Dashboard").
   */
  instructionTone?: TourStepInstructionTone;
  /** Any content after the instruction: Tags, a Table, a link. */
  children?: React.ReactNode;
  /** Back. With none, there is no Back button. */
  onBack?: () => void;
  /** Next, or Done on the last step. With none, there is no Next button. */
  onNext?: () => void;
  /**
   * Next drawn disabled, not hidden (MAP-64 D11): on a step its own action
   * completes ("Add the user"), or one waiting for a valid value, so the
   * footer keeps one shape on every step. Focus then opens on the card.
   */
  nextDisabled?: boolean;
  /**
   * A second way on, an outline button between Back and Next: "Not now",
   * "Close tour", "Finish without adding". With none, there is none.
   */
  onSecondary?: () => void;
  /**
   * A link at the footer's start: "Don't show again" (MAP-64 D20). With it,
   * the card is wider, so its three actions sit on one line.
   */
  onDismiss?: () => void;
  /**
   * Close and Escape. With none, there is no Close button and Escape does
   * nothing (a welcome card, closed by its own actions). A press outside the
   * card never closes it.
   */
  onClose?: () => void;
  /** Defaults to "Back". */
  backLabel?: string;
  /** Defaults to "Next"; "Done" on the last step is the product's to pass. */
  nextLabel?: string;
  /** The secondary button's words. Defaults to "Not now". */
  secondaryLabel?: string;
  /** The dismiss link's words. Defaults to "Don't show again". */
  dismissLabel?: string;
  /** The close button's name. Defaults to "Close". */
  closeLabel?: string;
  /** The progress bar's name. Defaults to "Tour progress". */
  progressLabel?: string;
  /**
   * The position, drawn after the tour's name, read with the step, and drawn
   * beside the progress bar, whose value it says: a template with `{step}`
   * and `{count}`, or a function of them. Defaults to "{step} of {count}".
   */
  positionLabel?: string | ((step: number, count: number) => string);
  /** The side of the target the card prefers. Defaults to "bottom". */
  side?: TourStepSide;
  /** Where along that side. Defaults to "center". */
  align?: TourStepAlign;
  /**
   * Called on a press outside the card, on the dim or on the lit target, and
   * when focus moves outside it. The step stays open: the dim and the target
   * are part of the tour. To close on one, call `onClose` from here.
   */
  onInteractOutside?: (event: TourStepOutsideEvent) => void;
}

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

const hasContent = (node: React.ReactNode) =>
  node !== undefined && node !== null && node !== false && node !== "";

/**
 * One step of a product tour (GAP-188), as the MAP-64 design draws it: a card
 * beside the control the step points at, its arrow pointing at it, lit by
 * Backdrop's cut-out. The tour's name and position, Close, a title, a body,
 * what to do now as a Notice in a live region, any content, the progress as
 * a bar, and the footer: a dismiss link at the start, then Back, a secondary
 * action and Next.
 *
 * It is one step and it is controlled: the sequence, pausing and resuming
 * are the product's. Keep one TourStep and change its props as the tour
 * moves on: the cut-out glides to the next target, and the card is drawn
 * anew for each `step`, so a reader hears the new one. A non-modal dialog
 * named by its title and described by its tour, position, body and
 * instruction, it takes focus when it opens, on Next (else on itself, as
 * when Next is disabled). Escape and Close call `onClose`; a press on the dim
 * or on the lit target does not. Closed with focus lost, PopoverContent gives
 * focus back (GAP-190): to what had it as the step opened, the button that
 * started the tour, or, once that is gone or a step opened with focus on the
 * last one's Next, to the element the card is placed against, its
 * `anchor` or else its target; a virtual element or a rect has none.
 *
 * With no `stepCount` it draws no position and no progress: with no Back and
 * no Next it is a coachmark (GAP-157), a single hint beside a control.
 */
const TourStep = React.forwardRef<HTMLDivElement, TourStepProps>(
  (
    {
      open = true,
      target,
      anchor: placeBy,
      tourLabel,
      step = 1,
      stepCount,
      title,
      body,
      instruction,
      instructionTone = "info",
      children,
      onBack,
      onNext,
      nextDisabled = false,
      onSecondary,
      onDismiss,
      onClose,
      backLabel = "Back",
      nextLabel = "Next",
      secondaryLabel = "Not now",
      dismissLabel = "Don't show again",
      closeLabel = "Close",
      progressLabel = "Tour progress",
      positionLabel,
      side = "bottom",
      align = "center",
      onInteractOutside,
      className,
      ...props
    },
    forwardedRef,
  ) => {
    const ids = React.useId();
    const titleId = `${ids}-title`;
    const tourId = `${ids}-tour`;
    const positionId = `${ids}-position`;
    const bodyId = `${ids}-body`;
    const statusId = `${ids}-status`;

    const card = React.useRef<HTMLDivElement | null>(null);
    const next = React.useRef<HTMLButtonElement | null>(null);
    const setCard = React.useCallback(
      (node: HTMLDivElement | null) => {
        card.current = node;
        if (typeof forwardedRef === "function") forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef],
    );

    // The anchor Radix places the card by (recipes/tour-step.ts), read
    // as it stands: the anchor when it is on the page, else the target
    // (decision 198).
    const latest = React.useRef(target);
    latest.current = target;
    const latestAnchor = React.useRef(placeBy);
    latestAnchor.current = placeBy;
    const [{ middle, resolve }] = React.useState(() =>
      createTourAnchor(
        () => tourPlacing(latestAnchor.current, latest.current),
        () => card.current?.ownerDocument.defaultView,
      ),
    );
    const [anchor, setAnchor] = React.useState<TourMeasurable>(middle);
    const anchorRef = React.useRef<TourMeasurable>(anchor);
    anchorRef.current = anchor;
    // After every render, and every frame while the step is open: a ref
    // filled later, or a target that leaves the page, moves the card.
    useIsomorphicLayoutEffect(() => {
      const found = resolve();
      if (found !== anchor) setAnchor(found);
    });
    React.useEffect(() => {
      if (!open) return;
      let frame = 0;
      const loop = () => {
        const found = resolve();
        setAnchor((current) => (current === found ? current : found));
        frame = window.requestAnimationFrame(loop);
      };
      frame = window.requestAnimationFrame(loop);
      return () => window.cancelAnimationFrame(frame);
    }, [open, resolve]);
    const placed = anchor === middle;
    // Inside a modal (Dialog, Drawer, BottomSheet) whose content is still
    // mounting, the card waits for it: opened after the modal's own layer,
    // focus trap and hiding of the rest, it is above them, takes focus from
    // the trap and is not hidden, as a popover opened in a modal is.
    const modal = React.useContext(OverlayContainerContext);

    const { count, at, shown } = tourStepCount(stepCount, step);
    const position =
      count > 0 ? formatTourPosition(positionLabel, shown, count) : null;

    const hasTour = hasContent(tourLabel);
    const hasBody = hasContent(body);
    const hasInstruction = hasContent(instruction);
    const hasContentAfter = hasContent(children);
    const hasEyebrow = hasTour || position !== null;
    const describedBy = [
      hasTour && tourId,
      position && positionId,
      hasBody && bodyId,
      statusId,
    ]
      .filter(Boolean)
      .join(" ");
    const hasActions = Boolean(onBack || onSecondary || onNext);

    return (
      <Popover
        open={open}
        onOpenChange={(isOpen) => {
          // Escape: a press outside never asks (onInteractOutside below).
          // With no onClose, Escape leaves the step as it is.
          if (!isOpen) onClose?.();
        }}
      >
        <PopoverAnchor virtualRef={anchorRef} />
        {/* Drawn in the theme's portal by Backdrop itself, beside the card,
            one layer under it. */}
        <Backdrop
          className={TOUR_STEP_BACKDROP_CLASS}
          visible={open}
          target={target ?? null}
        />
        {modal === null ? null : (
          <PopoverContent
            // Each step is a dialog of its own, so moving on is heard as a
            // dialog opening, its title, position and status read again.
            key={at}
            ref={setCard}
            aria-labelledby={titleId}
            aria-describedby={describedBy}
            data-placement={placed ? "centre" : "target"}
            // The dismiss link makes three actions: the card is wider, so
            // they sit on one line (owned-tour-step.css).
            data-width={onDismiss ? "wide" : undefined}
            side={placed ? "bottom" : side}
            align={placed ? "center" : align}
            sideOffset={placed ? 0 : TOUR_STEP_TARGET_OFFSET}
            avoidCollisions={!placed}
            collisionPadding={TOUR_STEP_EDGE_PADDING}
            // The target is read every frame, as Backdrop reads it, so the card
            // and the cut-out move together, whatever moves the target.
            updatePositionStrategy="always"
            className={cn(TOUR_STEP_CLASS, className)}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              // A disabled Next takes no focus: the card does.
              const button = next.current;
              (button && !button.disabled ? button : card.current)?.focus({
                preventScroll: true,
              });
            }}
            onInteractOutside={(event) => {
              onInteractOutside?.(event);
              event.preventDefault();
            }}
            {...props}
          >
            {placed ? null : (
              <PopoverArrow
                width={TOUR_STEP_ARROW_WIDTH}
                height={TOUR_STEP_ARROW_HEIGHT}
                className={TOUR_STEP_ARROW_CLASS}
              />
            )}
            {/* The sections scroll inside the card, so the arrow, drawn
                outside the card's box, is never clipped by the scroll. */}
            <div className={TOUR_STEP_SECTIONS_CLASS}>
              {/* Close takes no row: it is out of the flow in the card's
                  corner, between the eyebrow and the title for the keyboard
                  and a reader (owned-tour-step.css). */}
              <div className={TOUR_STEP_HEADER_CLASS}>
                {hasEyebrow ? (
                  <Text
                    size="xs"
                    weight="semibold"
                    color="primary"
                    className={TOUR_STEP_EYEBROW_CLASS}
                  >
                    {hasTour ? <span id={tourId}>{tourLabel}</span> : null}
                    {hasTour && position ? (
                      <>
                        {" "}
                        <span aria-hidden="true">·</span>{" "}
                      </>
                    ) : null}
                    {position ? <span id={positionId}>{position}</span> : null}
                  </Text>
                ) : null}
                {onClose ? (
                  <IconButton
                    type="button"
                    variant="ghost"
                    size="icon"
                    className={TOUR_STEP_CLOSE_CLASS}
                    aria-label={closeLabel}
                    onClick={onClose}
                  >
                    <XClose aria-hidden="true" size={16} />
                  </IconButton>
                ) : null}
                <Heading
                  level={4}
                  as="h2"
                  id={titleId}
                  className={TOUR_STEP_TITLE_CLASS}
                >
                  {title}
                </Heading>
              </div>
              {hasBody ? (
                <Text
                  as="div"
                  size="sm"
                  color="muted"
                  id={bodyId}
                  className={TOUR_STEP_BODY_CLASS}
                >
                  {body}
                </Text>
              ) : null}
              {/* Mounted with each step, empty or not, so an instruction that
                arrives or changes while the step is open is read out; the one
                it opens with is read in the dialog's description. aria-live is
                written out, not left to the role: a modal opening beside the
                tour (Radix's Select, Dialog, Menu) hides all but [aria-live]
                boxes (GAP-193). The Notice in it is no region of its own. */}
              <div
                id={statusId}
                role="status"
                aria-live="polite"
                className={TOUR_STEP_STATUS_CLASS}
              >
                {hasInstruction ? (
                  <Notice
                    tone={instructionTone}
                    // What to do points; a warning keeps its own mark.
                    icon={
                      instructionTone === "warning" ? undefined : (
                        <Cursor02
                          aria-hidden="true"
                          size={16}
                          className={TOUR_STEP_POINTER_CLASS}
                        />
                      )
                    }
                    iconAlign="center"
                    collapsible={false}
                    live="off"
                    summary={instruction}
                    data-tone={instructionTone}
                    className={TOUR_STEP_INSTRUCTION_CLASS}
                  />
                ) : null}
              </div>
              {hasContentAfter ? (
                <div className={TOUR_STEP_CONTENT_CLASS}>{children}</div>
              ) : null}
              {count > 0 ? (
                <div className={TOUR_STEP_PROGRESS_CLASS}>
                  {/* Progress's bar alone: TourStep has no ring to carry. */}
                  <ProgressBar
                    value={shown}
                    max={count}
                    percentage={(shown / count) * 100}
                    aria-label={progressLabel}
                    // Read as the position, "2 of 5", not as a percentage.
                    getValueLabel={() => position ?? ""}
                    className={TOUR_STEP_PROGRESS_BAR_CLASS}
                  />
                  {/* The bar's own value and the eyebrow say it to a reader. */}
                  <Text
                    as="span"
                    size="xs"
                    color="muted"
                    aria-hidden="true"
                    className={TOUR_STEP_PROGRESS_TEXT_CLASS}
                  >
                    {position}
                  </Text>
                </div>
              ) : null}
              {onDismiss || hasActions ? (
                <div className={TOUR_STEP_FOOTER_CLASS}>
                  {onDismiss ? (
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      className={TOUR_STEP_DISMISS_CLASS}
                      onClick={onDismiss}
                    >
                      {dismissLabel}
                    </Button>
                  ) : null}
                  {hasActions ? (
                    <div className={TOUR_STEP_ACTIONS_CLASS}>
                      {onBack ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={onBack}
                        >
                          {backLabel}
                        </Button>
                      ) : null}
                      {onSecondary ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={onSecondary}
                        >
                          {secondaryLabel}
                        </Button>
                      ) : null}
                      {onNext ? (
                        <Button
                          ref={next}
                          type="button"
                          size="sm"
                          disabled={nextDisabled}
                          onClick={onNext}
                        >
                          {nextLabel}
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </PopoverContent>
        )}
      </Popover>
    );
  },
);
TourStep.displayName = "TourStep";

export { TourStep };
