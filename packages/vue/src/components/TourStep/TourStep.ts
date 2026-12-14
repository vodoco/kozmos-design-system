import {
  Comment,
  defineComponent,
  Fragment,
  h,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  shallowRef,
  Text,
  useId,
  watch,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { Cursor02, XClose } from "@kozmos-ds/icons/vue";
import {
  cn,
  createTourAnchor,
  formatTourPosition,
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
  tourPlacing,
  tourStepCount,
  type TourMeasurable,
} from "#kozmos-recipes";
import { cutoutTarget } from "../Backdrop/Backdrop";
import { KozmosBackdrop } from "../Backdrop/Backdrop";
import { KozmosButton } from "../Button/Button";
import { KozmosHeading } from "../Heading/Heading";
import { KozmosIconButton } from "../IconButton/IconButton";
import { KozmosNotice } from "../Notice/Notice";
import {
  KozmosPopover,
  KozmosPopoverAnchor,
  KozmosPopoverArrow,
  KozmosPopoverContent,
} from "../Popover/Popover";
import { KozmosProgressBar } from "../Progress/ProgressBar";
import { KozmosText } from "../Text/Text";
import { useListens } from "../FieldWrapper/fieldModel";
import { useOverlayContainer } from "../shared/layers";
import type {
  KozmosTourStepAlign,
  KozmosTourStepInstructionTone,
  KozmosTourStepOutsideEvent,
  KozmosTourStepSide,
  KozmosTourStepTarget,
} from "./types";

/** Whether a slot draws anything: React's node that is not empty. */
function drawn(nodes: VNode[] | undefined): boolean {
  return (
    !!nodes &&
    nodes.some(
      (node) =>
        node.type !== Comment &&
        !(node.type === Text && node.children === "") &&
        !(node.type === Fragment && !drawn(node.children as VNode[])),
    )
  );
}

/** The element a target names now, for the anchor: `{ current }` as it stands. */
const readable = (target: unknown) =>
  target === undefined ? undefined : cutoutTarget(target);

/**
 * Vue's counterpart of React's TourStep: one step of a product tour
 * (GAP-188), as the MAP-64 design draws it, from TourStep's recipe. A card
 * beside the control the step points at, its arrow pointing at it, lit by
 * KozmosBackdrop's cut-out: the tour's name and position, Close, a title, a
 * body, what to do now as a Notice in a live region, any content, the
 * progress as a bar, and the footer: a dismiss link at the start, then Back,
 * a secondary action and Next. Each button is drawn only when its event is
 * listened to (`@back`, `@next`, `@secondary`, `@dismiss`, `@close`), as
 * React's for its callback.
 *
 * It is one step and it is controlled: keep one KozmosTourStep and change
 * its props as the tour moves on; the cut-out glides to the next target, and
 * the card is drawn anew for each `step`. A non-modal dialog named by its
 * title and described by its tour, position, body and instruction, it takes
 * focus when it opens, on Next (else on itself). Escape and Close emit
 * `close`; a press on the dim or the lit target emits `interactOutside` and
 * leaves it open. Inside a modal (Dialog, Drawer, BottomSheet) its cut-out
 * is drawn in the modal's content and its card waits for it, so it opens a
 * layer above the modal (`shared/layers.ts`, GAP-298).
 */
export const KozmosTourStep = defineComponent({
  name: "KozmosTourStep",
  inheritAttrs: false,
  props: {
    /** Whether the step is shown. True by default. */
    open: { type: Boolean, default: true },
    /** What the step points at and lights: an element, a component, a ref, a virtual element or a rect. */
    target: {
      type: null as unknown as PropType<KozmosTourStepTarget>,
      default: undefined,
    },
    /** Where the card is placed, apart from what it lights (decision 198). */
    anchor: {
      type: null as unknown as PropType<KozmosTourStepTarget>,
      default: undefined,
    },
    /** This step, from 1. Past `stepCount`, it reads as the last. */
    step: { type: Number, default: 1 },
    /** How many steps the tour has; without it, no position and no progress. */
    stepCount: { type: Number, default: undefined },
    /** The instruction's tone: info (what to do) or warning. */
    instructionTone: {
      type: String as PropType<KozmosTourStepInstructionTone>,
      default: "info",
    },
    /** Next drawn disabled, not hidden (MAP-64 D11); focus then opens on the card. */
    nextDisabled: { type: Boolean, default: false },
    backLabel: { type: String, default: "Back" },
    nextLabel: { type: String, default: "Next" },
    secondaryLabel: { type: String, default: "Not now" },
    dismissLabel: { type: String, default: "Don't show again" },
    closeLabel: { type: String, default: "Close" },
    progressLabel: { type: String, default: "Tour progress" },
    /** The position's words: a template with `{step}` and `{count}`, or a function. */
    positionLabel: {
      type: [String, Function] as PropType<
        string | ((step: number, count: number) => string)
      >,
      default: undefined,
    },
    /** The side of the target the card prefers. */
    side: {
      type: String as PropType<KozmosTourStepSide>,
      default: "bottom",
    },
    /** Where along that side. */
    align: {
      type: String as PropType<KozmosTourStepAlign>,
      default: "center",
    },
  },
  emits: {
    /** Back. Without a listener, there is no Back button. */
    back: () => true,
    /** Next, or Done on the last step. Without a listener, no Next. */
    next: () => true,
    /** The outline button between Back and Next. */
    secondary: () => true,
    /** The link at the footer's start ("Don't show again"). */
    dismiss: () => true,
    /** Close and Escape. Without a listener, no Close, and Escape does nothing. */
    close: () => true,
    /** A press outside the card, or focus moving outside it: the step stays open. */
    interactOutside: (_event: KozmosTourStepOutsideEvent) => true,
  },
  slots: Object as SlotsType<{
    /** The tour's name, the eyebrow's words before the position. */
    tourLabel?: () => VNode[];
    /** The step's title: the dialog's name, a level 2 heading. */
    title: () => VNode[];
    /** The step's words under the title, in the muted ink. */
    body?: () => VNode[];
    /** What to do now, as a Notice in a polite live region. */
    instruction?: () => VNode[];
    /** Any content after the instruction. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const ids = `kozmos-tour-step-${useId()}`;
    const titleId = `${ids}-title`;
    const tourId = `${ids}-tour`;
    const positionId = `${ids}-position`;
    const bodyId = `${ids}-body`;
    const statusId = `${ids}-status`;
    const listens = {
      back: useListens("onBack"),
      next: useListens("onNext"),
      secondary: useListens("onSecondary"),
      dismiss: useListens("onDismiss"),
      close: useListens("onClose"),
    };

    // The card: the element the sections are drawn in (Reka's content).
    const card = shallowRef<HTMLElement | null>(null);
    const setSections = (node: unknown) => {
      card.value =
        node instanceof HTMLElement ? (node.parentElement ?? null) : null;
    };
    const nextButton = shallowRef<{ $el?: unknown } | null>(null);
    // The anchor the card is placed by (recipes/tour-step.ts), read as it
    // stands: the anchor when it is on the page, else the target.
    const { middle, resolve } = createTourAnchor(
      () => tourPlacing(readable(props.anchor), readable(props.target)),
      () => card.value?.ownerDocument.defaultView,
    );
    const anchor = shallowRef<TourMeasurable>(middle);
    const place = () => {
      const found = resolve();
      if (found !== anchor.value) anchor.value = found;
    };
    // After every render, and every frame while the step is open: a ref
    // filled later, or a target that leaves the page, moves the card.
    onMounted(place);
    onUpdated(place);
    let frame = 0;
    const stop = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    };
    onMounted(() =>
      watch(
        () => props.open,
        (open) => {
          stop();
          if (!open) return;
          const loop = () => {
            place();
            frame = window.requestAnimationFrame(loop);
          };
          frame = window.requestAnimationFrame(loop);
        },
        { immediate: true },
      ),
    );
    onBeforeUnmount(stop);
    // Inside a modal whose content is still mounting, the card waits for
    // it: opened after the modal's own layer, focus trap and hiding of the
    // rest, it is above them, takes focus from the trap and is not hidden.
    const modal = useOverlayContainer();

    return () => {
      const { count, at, shown } = tourStepCount(props.stepCount, props.step);
      const position =
        count > 0
          ? formatTourPosition(props.positionLabel, shown, count)
          : null;
      const tourLabel = slots.tourLabel?.();
      const body = slots.body?.();
      const instruction = slots.instruction?.();
      const after = slots.default?.();
      const hasTour = drawn(tourLabel);
      const hasBody = drawn(body);
      const hasInstruction = drawn(instruction);
      const hasContentAfter = drawn(after);
      const hasEyebrow = hasTour || position !== null;
      const describedBy = [
        hasTour && tourId,
        position && positionId,
        hasBody && bodyId,
        statusId,
      ]
        .filter(Boolean)
        .join(" ");
      const onBack = listens.back();
      const onNext = listens.next();
      const onSecondary = listens.secondary();
      const onDismiss = listens.dismiss();
      const onClose = listens.close();
      const hasActions = onBack || onSecondary || onNext;
      const placed = anchor.value === middle;
      const { class: className, ...rest } = attrs;

      const header = h("div", { class: TOUR_STEP_HEADER_CLASS }, [
        hasEyebrow
          ? h(
              KozmosText,
              {
                size: "xs",
                weight: "semibold",
                color: "primary",
                class: TOUR_STEP_EYEBROW_CLASS,
              },
              () => [
                hasTour ? h("span", { id: tourId }, tourLabel) : null,
                hasTour && position
                  ? [" ", h("span", { "aria-hidden": "true" }, "·"), " "]
                  : null,
                position ? h("span", { id: positionId }, position) : null,
              ],
            )
          : null,
        onClose
          ? h(
              KozmosIconButton,
              {
                type: "button",
                variant: "ghost",
                size: "icon",
                class: TOUR_STEP_CLOSE_CLASS,
                "aria-label": props.closeLabel,
                onClick: () => emit("close"),
              },
              () => h(XClose, { "aria-hidden": "true", size: 16 }),
            )
          : null,
        h(
          KozmosHeading,
          { level: 4, as: "h2", id: titleId, class: TOUR_STEP_TITLE_CLASS },
          () => slots.title?.(),
        ),
      ]);

      const content = () => [
        placed
          ? null
          : h(KozmosPopoverArrow, {
              width: TOUR_STEP_ARROW_WIDTH,
              height: TOUR_STEP_ARROW_HEIGHT,
              class: TOUR_STEP_ARROW_CLASS,
            }),
        // The sections scroll inside the card, so the arrow, drawn outside
        // the card's box, is never clipped by the scroll.
        h("div", { ref: setSections, class: TOUR_STEP_SECTIONS_CLASS }, [
          header,
          hasBody
            ? h(
                KozmosText,
                {
                  as: "div",
                  size: "sm",
                  color: "muted",
                  id: bodyId,
                  class: TOUR_STEP_BODY_CLASS,
                },
                () => body,
              )
            : null,
          // Mounted with each step, empty or not, so an instruction that
          // arrives or changes while the step is open is read out; aria-live
          // is written out (GAP-193). The Notice in it is no region of its own.
          h(
            "div",
            {
              id: statusId,
              role: "status",
              "aria-live": "polite",
              class: TOUR_STEP_STATUS_CLASS,
            },
            hasInstruction
              ? [
                  h(
                    KozmosNotice,
                    {
                      tone: props.instructionTone,
                      iconAlign: "center",
                      collapsible: false,
                      live: "off",
                      "data-tone": props.instructionTone,
                      class: TOUR_STEP_INSTRUCTION_CLASS,
                    },
                    {
                      summary: () => instruction,
                      // What to do points; a warning keeps its own mark.
                      ...(props.instructionTone === "warning"
                        ? {}
                        : {
                            icon: () =>
                              h(Cursor02, {
                                "aria-hidden": "true",
                                size: 16,
                                class: TOUR_STEP_POINTER_CLASS,
                              }),
                          }),
                    },
                  ),
                ]
              : [],
          ),
          hasContentAfter
            ? h("div", { class: TOUR_STEP_CONTENT_CLASS }, after)
            : null,
          count > 0
            ? h("div", { class: TOUR_STEP_PROGRESS_CLASS }, [
                // Progress's bar alone: TourStep has no ring to carry.
                h(KozmosProgressBar, {
                  value: shown,
                  max: count,
                  percentage: (shown / count) * 100,
                  "aria-label": props.progressLabel,
                  // Read as the position, "2 of 5", not as a percentage.
                  getValueLabel: () => position ?? "",
                  class: TOUR_STEP_PROGRESS_BAR_CLASS,
                }),
                // The bar's own value and the eyebrow say it to a reader.
                h(
                  KozmosText,
                  {
                    as: "span",
                    size: "xs",
                    color: "muted",
                    "aria-hidden": "true",
                    class: TOUR_STEP_PROGRESS_TEXT_CLASS,
                  },
                  () => position,
                ),
              ])
            : null,
          onDismiss || hasActions
            ? h("div", { class: TOUR_STEP_FOOTER_CLASS }, [
                onDismiss
                  ? h(
                      KozmosButton,
                      {
                        type: "button",
                        variant: "link",
                        size: "sm",
                        class: TOUR_STEP_DISMISS_CLASS,
                        onClick: () => emit("dismiss"),
                      },
                      () => props.dismissLabel,
                    )
                  : null,
                hasActions
                  ? h("div", { class: TOUR_STEP_ACTIONS_CLASS }, [
                      onBack
                        ? h(
                            KozmosButton,
                            {
                              type: "button",
                              variant: "ghost",
                              size: "sm",
                              onClick: () => emit("back"),
                            },
                            () => props.backLabel,
                          )
                        : null,
                      onSecondary
                        ? h(
                            KozmosButton,
                            {
                              type: "button",
                              variant: "outline",
                              size: "sm",
                              onClick: () => emit("secondary"),
                            },
                            () => props.secondaryLabel,
                          )
                        : null,
                      onNext
                        ? h(
                            KozmosButton,
                            {
                              ref: nextButton,
                              type: "button",
                              size: "sm",
                              disabled: props.nextDisabled,
                              onClick: () => emit("next"),
                            },
                            () => props.nextLabel,
                          )
                        : null,
                    ])
                  : null,
              ])
            : null,
        ]),
      ];

      return h(
        KozmosPopover,
        {
          open: props.open,
          // Escape: a press outside never asks (interactOutside below).
          // With no @close, Escape leaves the step as it is.
          "onUpdate:open": (open: boolean) => {
            if (!open) emit("close");
          },
        },
        () => [
          h(KozmosPopoverAnchor, { virtualRef: { current: anchor.value } }),
          // Drawn in the theme's portal by the backdrop itself (or in the
          // modal's content), beside the card, one layer under it.
          h(KozmosBackdrop, {
            class: TOUR_STEP_BACKDROP_CLASS,
            visible: props.open,
            target: props.target ?? null,
          }),
          modal?.value === null
            ? null
            : h(
                KozmosPopoverContent,
                {
                  // Each step is a dialog of its own, so moving on is heard
                  // as a dialog opening, its title, position and status read
                  // again.
                  key: at,
                  "aria-labelledby": titleId,
                  "aria-describedby": describedBy,
                  "data-placement": placed ? "centre" : "target",
                  // The dismiss link makes three actions: the card is wider.
                  "data-width": onDismiss ? "wide" : undefined,
                  side: placed ? "bottom" : props.side,
                  align: placed ? "center" : props.align,
                  sideOffset: placed ? 0 : TOUR_STEP_TARGET_OFFSET,
                  avoidCollisions: !placed,
                  collisionPadding: TOUR_STEP_EDGE_PADDING,
                  // The target is read every frame, as the cut-out reads it,
                  // so the card and the cut-out move together.
                  updatePositionStrategy: "always",
                  class: cn(TOUR_STEP_CLASS, normalizeClass(className)),
                  onOpenAutoFocus: (event: Event) => {
                    event.preventDefault();
                    // A disabled Next takes no focus: the card does.
                    const button = nextButton.value?.$el;
                    (button instanceof HTMLButtonElement && !button.disabled
                      ? button
                      : card.value
                    )?.focus({ preventScroll: true });
                  },
                  onInteractOutside: (event: KozmosTourStepOutsideEvent) => {
                    emit("interactOutside", event);
                    event.preventDefault();
                  },
                  ...rest,
                },
                content,
              ),
        ],
      );
    };
  },
});
