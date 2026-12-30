import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  cn,
  directionMetrics,
  ITINERARY_CAPTION_CLASS,
  ITINERARY_CLASS,
  ITINERARY_ENDPOINT_CLASS,
  ITINERARY_LIST_CLASS,
  ITINERARY_STEP_ICON_CLASS,
  ITINERARY_STEP_METRICS_CLASS,
  ITINERARY_STEP_WORDS_CLASS,
  itineraryCurrentStep,
  itineraryNameClass,
  itineraryStepClass,
  itineraryStepMarkClass,
} from "#kozmos-recipes";
import { KozmosButton } from "../Button/Button";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { KozmosDirectionIcon } from "../DirectionStep/DirectionStep";
import { useListens } from "../FieldWrapper/fieldModel";
import { instructionSpans } from "../shared/instruction";
import type { KozmosItineraryStep } from "./types";

/**
 * Vue's counterpart of React's Itinerary: the whole route as a list, where it
 * starts, every step with the current one emphasised, where it ends. It draws
 * the elements React's draws from the same recipe (`recipes/itinerary.ts`),
 * under a touch KozmosDensityScope (decision 89). Assistive technology reads
 * the endpoints with their captions and each step as one item, the current
 * one `aria-current="step"`; two steps that both say they are leave none.
 *
 * An endpoint's Change button is drawn only while something listens for it:
 * `edit-origin` for the From row, `edit-destination` for the To row. The
 * product opens the place for editing and moves focus there.
 *
 * React's `children` is never drawn (its own children replace them), so the
 * default slot is declared and not drawn, as React's is.
 */
export const KozmosItinerary = defineComponent({
  name: "KozmosItinerary",
  inheritAttrs: false,
  props: {
    origin: { type: String, required: true },
    steps: {
      type: Array as PropType<KozmosItineraryStep[]>,
      required: true,
    },
    destination: { type: String, required: true },
    originLabel: { type: String, default: "From" },
    destinationLabel: { type: String, default: "To" },
    /** What the list is called to assistive technology. */
    label: { type: String, default: "Itinerary" },
    /** The actions' visible verb: RouteLocationField's `changeLabel`, "Change". */
    changeLabel: { type: String, default: "Change" },
    /**
     * The From action's accessible name. Start it with `changeLabel`, the
     * words on the button, so a speech user can say what they see (WCAG
     * 2.5.3). By default it is `changeLabel` and `originLabel`.
     */
    editOriginLabel: { type: String, default: undefined },
    /** The To action's accessible name; by default `changeLabel` and `destinationLabel`. */
    editDestinationLabel: { type: String, default: undefined },
  },
  emits: {
    /** React's onEditOrigin: the From row's Change. Listened for, it is drawn. */
    editOrigin: () => true,
    /** React's onEditDestination, for the To row. */
    editDestination: () => true,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit }) {
    const listensForOrigin = useListens("onEditOrigin");
    const listensForDestination = useListens("onEditDestination");
    const endpoint = (
      caption: string,
      name: string,
      emphasised: boolean,
      edits: boolean,
      onEdit: () => void,
      editLabel: string | undefined,
    ) =>
      h("li", { class: ITINERARY_ENDPOINT_CLASS }, [
        h("span", { class: ITINERARY_CAPTION_CLASS }, caption),
        h("span", { class: itineraryNameClass(emphasised) }, name),
        edits
          ? h(
              KozmosButton,
              {
                type: "button",
                variant: "ghost",
                size: "sm",
                "aria-label": editLabel ?? `${props.changeLabel} ${caption}`,
                onClick: onEdit,
              },
              () => props.changeLabel,
            )
          : null,
      ]);
    return () => {
      const { class: className, ...rest } = attrs;
      const currentStep = itineraryCurrentStep(props.steps);
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "section",
          {
            "aria-label": props.label,
            class: cn(ITINERARY_CLASS, normalizeClass(className)),
            ...rest,
          },
          [
            h("ol", { class: ITINERARY_LIST_CLASS }, [
              endpoint(
                props.originLabel,
                props.origin,
                false,
                listensForOrigin(),
                () => emit("editOrigin"),
                props.editOriginLabel,
              ),
              props.steps.map((step) => {
                const current = step === currentStep;
                const metrics = directionMetrics(step.distance, step.duration);
                return h(
                  "li",
                  {
                    key: step.id,
                    "aria-current": current ? "step" : undefined,
                    class: itineraryStepClass(current),
                  },
                  [
                    h("span", { class: itineraryStepMarkClass(current) }, [
                      h(KozmosDirectionIcon, {
                        type: step.type,
                        class: ITINERARY_STEP_ICON_CLASS,
                      }),
                    ]),
                    h("span", { class: ITINERARY_STEP_WORDS_CLASS }, [
                      h("span", instructionSpans(step.instruction)),
                      metrics
                        ? h(
                            "span",
                            { class: ITINERARY_STEP_METRICS_CLASS },
                            metrics,
                          )
                        : null,
                    ]),
                  ],
                );
              }),
              endpoint(
                props.destinationLabel,
                props.destination,
                true,
                listensForDestination(),
                () => emit("editDestination"),
                props.editDestinationLabel,
              ),
            ]),
          ],
        ),
      ]);
    };
  },
});
