import {
  defineComponent,
  getCurrentInstance,
  h,
  normalizeClass,
  ref,
  watch,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import type { DirectionKind, Instruction } from "@kozmos-ds/product-contracts";
import {
  cn,
  MANOEUVRE_BAR_CLASS,
  MANOEUVRE_DETAIL_CLASS,
  MANOEUVRE_GLYPH_CLASS,
  MANOEUVRE_GRIP_CLASS,
  MANOEUVRE_INSTRUCTION_CLASS,
  MANOEUVRE_ITINERARY_CLASS,
  MANOEUVRE_ROW_CLASS,
  MANOEUVRE_STILL_CLASS,
  MANOEUVRE_WORDS_CLASS,
  manoeuvreAppearance,
  manoeuvreCardClass,
  manoeuvreDescription,
  manoeuvreFocused,
  manoeuvreLines,
  moveManoeuvreFocus,
  scrollbarFor,
} from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { KozmosDirectionIcon } from "../DirectionStep/DirectionStep";
import { instructionSpans } from "../shared/instruction";
import { injectMapShellPresentation } from "../shared/mapShell";
import type { KozmosSurfaceVariant } from "../Surface/types";

const preventDefault = (event: Event) => event.preventDefault();

/**
 * Vue's counterpart of React's ManoeuvreCard: the current manoeuvre, floating
 * over the map during navigation, its arrow, the instruction, how far and how
 * long, and a grab bar that opens the full itinerary in its place. It draws
 * the elements React's draws from the same recipe
 * (`recipes/manoeuvre-card.ts`), under a touch KozmosDensityScope (decision
 * 89). The card owns the toggle and what assistive technology hears of it;
 * the itinerary it opens into, a KozmosItinerary in the products, is the
 * default slot's. The product holds `expanded`, and `toggle` asks it to
 * change. Open, the card is as tall as the itinerary up to
 * `maxItineraryHeight`, past which the itinerary scrolls, with Kozmos's thin
 * scrollbar beside a map and none in the map shell's phone sheet (decision
 * 75).
 *
 * Focus goes with the disclosure (review T4): opening takes away the
 * instruction and closing hides the grab bar, so focus that was on the part
 * that went moves to the part that took its place. Focus anywhere else, or
 * none, is left where it is, whether the change came from the card, a pointer
 * or the product. Attributes land on the card.
 */
export const KozmosManoeuvreCard = defineComponent({
  name: "KozmosManoeuvreCard",
  inheritAttrs: false,
  props: {
    /**
     * Theme-filled by default. Background restores the neutral solid or glass
     * presentation, and is what a `surface` gets unless an appearance is set
     * too.
     */
    appearance: {
      type: String as PropType<"theme" | "background">,
      default: undefined,
    },
    /** Material for background appearance: solid by default. Setting it asks for background. */
    surface: {
      type: String as PropType<KozmosSurfaceVariant>,
      default: undefined,
    },
    type: { type: String as PropType<DirectionKind>, required: true },
    /** Text, or ordered inline parts; the product owns spacing, word order and language. */
    instruction: {
      type: [String, Array] as PropType<Instruction>,
      required: true,
    },
    detail: { type: String, default: undefined },
    /**
     * The most lines the instruction is drawn in before it ends in an
     * ellipsis. Unset, the whole instruction shows and the card grows with
     * it: a cut instruction can lose the turn itself (GAP-094). A value under
     * one line shows the whole instruction. Assistive technology hears the
     * whole instruction either way.
     */
    instructionLines: { type: Number, default: undefined },
    /** Open into the itinerary instead of the manoeuvre. Closed by default. */
    expanded: { type: Boolean, default: false },
    expandLabel: { type: String, default: "Show itinerary" },
    collapseLabel: { type: String, default: "Hide itinerary" },
    /**
     * The card's accessible name in both states, including with custom
     * itinerary content. Use a name distinct from the itinerary's own label.
     */
    manoeuvreLabel: { type: String, default: "Current manoeuvre" },
    /**
     * What the open card's scrolling itinerary is called when it takes focus:
     * the name the product gives the itinerary it holds (KozmosItinerary's
     * `label`).
     */
    itineraryLabel: { type: String, default: "Itinerary" },
    /** Past this height, in pixels, the itinerary scrolls. */
    maxItineraryHeight: { type: Number, default: 320 },
  },
  emits: {
    /**
     * React's onToggle: a press on the closed card, or on the grab bar. With
     * no listener, where the steps are on the screen already as in a desktop's
     * panel, the card only says the turn, with nothing to press and no grab
     * bar.
     */
    toggle: () => true,
  },
  slots: Object as SlotsType<{
    /** The itinerary the card opens into: KozmosItinerary, in the products. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const presentation = injectMapShellPresentation();
    const instance = getCurrentInstance();
    const instruction = ref<HTMLElement | null>(null);
    const itinerary = ref<HTMLElement | null>(null);
    const bar = ref<HTMLElement | null>(null);
    const parts = () =>
      [instruction.value, itinerary.value, bar.value] as const;

    // Which part had focus is read before the change is drawn, and focus
    // moves once it is: a pre watcher runs before this card's own update, a
    // post one after it.
    let focused: ReturnType<typeof manoeuvreFocused> = null;
    watch(
      () => props.expanded,
      () => {
        focused = manoeuvreFocused(...parts());
      },
    );
    watch(
      () => props.expanded,
      (expanded) => moveManoeuvreFocus(!!expanded, focused, ...parts()),
      { flush: "post" },
    );

    const toggle = () => emit("toggle");
    // The itinerary scrolls here past the cap, so the keyboard must be able to
    // reach it (GAP-100): a stop of its own, named after the itinerary it
    // holds. A group, not another landmark: the card already is one.
    const open = () =>
      h(
        "div",
        {
          key: "itinerary",
          ref: itinerary,
          role: "group",
          "aria-label": props.itineraryLabel,
          tabindex: 0,
          class: MANOEUVRE_ITINERARY_CLASS,
          "data-kozmos-scrollbar": scrollbarFor(presentation.value),
          style: { maxHeight: `${props.maxItineraryHeight}px` },
        },
        slots.default?.(),
      );
    const turn = () => [
      h("span", { class: MANOEUVRE_GLYPH_CLASS }, [
        h(KozmosDirectionIcon, { type: props.type }),
      ]),
      h("span", { class: MANOEUVRE_WORDS_CLASS }, [
        h(
          "span",
          {
            class: MANOEUVRE_INSTRUCTION_CLASS,
            ...manoeuvreLines(props.instructionLines),
          },
          instructionSpans(props.instruction),
        ),
        props.detail
          ? h("span", { class: MANOEUVRE_DETAIL_CLASS }, props.detail)
          : null,
      ]),
    ];
    // The instruction row is the button: a click anywhere on it opens the
    // itinerary, and assistive technology hears the manoeuvre.
    const closed = () =>
      h(
        "button",
        {
          key: "instruction",
          ref: instruction,
          type: "button",
          class: MANOEUVRE_ROW_CLASS,
          onClick: toggle,
          "aria-expanded": false,
          // A flattened label would discard the parts' languages: a rich
          // instruction's name comes from its content.
          "aria-label":
            typeof props.instruction === "string"
              ? manoeuvreDescription(props.instruction, props.detail)
              : undefined,
        },
        turn(),
      );
    return () => {
      const { class: className, ...rest } = attrs;
      const { expanded, surface } = props;
      const appearance = manoeuvreAppearance(props.appearance, surface);
      const opens = !!instance?.vnode.props?.onToggle;
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "section",
          {
            "aria-label": props.manoeuvreLabel,
            class: cn(
              manoeuvreCardClass(appearance, surface),
              !opens && MANOEUVRE_STILL_CLASS,
              normalizeClass(className),
            ),
            ...rest,
            "data-appearance": appearance,
          },
          [
            expanded
              ? open()
              : opens
                ? closed()
                : h("div", { key: "turn", class: MANOEUVRE_ROW_CLASS }, turn()),
            // The grab bar: the sign that the card opens, and the way to close
            // it. Closed, the instruction row already offers the way in, so
            // the bar is silent then, and a pointer pressing it leaves focus
            // where it was: focus never rests on something assistive
            // technology cannot hear.
            opens
              ? h(
                  "button",
                  {
                    key: "bar",
                    ref: bar,
                    type: "button",
                    class: MANOEUVRE_BAR_CLASS,
                    onClick: toggle,
                    onMousedown: expanded ? undefined : preventDefault,
                    "aria-label": expanded
                      ? props.collapseLabel
                      : props.expandLabel,
                    "aria-expanded": expanded,
                    "aria-hidden": expanded ? undefined : true,
                    tabindex: expanded ? 0 : -1,
                  },
                  [h("span", { class: MANOEUVRE_GRIP_CLASS })],
                )
              : null,
          ],
        ),
      ]);
    };
  },
});
