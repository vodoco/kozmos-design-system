import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  ARRIVAL_DONE_CLASS,
  ARRIVAL_LOCATION_CLASS,
  ARRIVAL_MESSAGE_CLASS,
  ARRIVAL_METRIC_CLASS,
  ARRIVAL_METRIC_LABEL_CLASS,
  ARRIVAL_METRICS_CLASS,
  ARRIVAL_PLACE_CLASS,
  ARRIVAL_PLACE_WORDS_CLASS,
  ARRIVAL_TITLE_CLASS,
  ARRIVAL_VALUE_CLASS,
  arrivalPanelClass,
  cn,
} from "#kozmos-recipes";
import { KozmosButton } from "../Button/Button";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { KozmosDestinationImage } from "../shared/destinationImage";
import type { KozmosSurfaceVariant } from "../Surface/types";

/**
 * Vue's counterpart of React's ArrivalPanel: arrival the product has
 * confirmed, the destination with its picture, what the journey took, and
 * Done. It draws the elements React's draws from the same recipe
 * (`recipes/arrival-panel.ts`), under a touch KozmosDensityScope (decision
 * 89). It does not detect arrival, announce it, dismiss itself or reset a
 * route: `done` asks the product to. Hosted by default, in a sheet that owns
 * padding, surface, focus and dismissal. Attributes land on the panel.
 *
 * React's `children` is never drawn (its own children replace them), so the
 * default slot is declared and not drawn, as React's is.
 */
export const KozmosArrivalPanel = defineComponent({
  name: "KozmosArrivalPanel",
  inheritAttrs: false,
  props: {
    destination: { type: String, required: true },
    destinationImage: { type: String, default: undefined },
    locationText: { type: String, default: undefined },
    title: { type: String, default: "You've arrived" },
    message: { type: String, default: undefined },
    /** Actual elapsed journey time supplied by the product, never a remaining estimate. */
    actualDurationText: { type: String, default: undefined },
    /** Actual travelled distance supplied by the product. Missing values are omitted. */
    actualDistanceText: { type: String, default: undefined },
    durationLabel: { type: String, default: "Journey time" },
    distanceLabel: { type: String, default: "Distance travelled" },
    doneLabel: { type: String, default: "Done" },
    /** The product is finishing navigation; prevents further activation while pending. */
    pending: { type: Boolean, default: false },
    /** Hosted by default: the sheet owns padding, surface, focus and dismissal. */
    presentation: {
      type: String as PropType<"hosted" | "standalone">,
      default: "hosted",
    },
    surface: {
      type: String as PropType<KozmosSurfaceVariant>,
      default: "solid",
    },
  },
  emits: {
    /** React's onDone: a press on Done. */
    done: () => true,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit }) {
    const metric = (label: string, value: string | undefined) =>
      value
        ? h("div", { class: ARRIVAL_METRIC_CLASS }, [
            h("dt", { class: ARRIVAL_METRIC_LABEL_CLASS }, label),
            h("dd", { class: ARRIVAL_VALUE_CLASS }, value),
          ])
        : null;
    return () => {
      const { class: className, ...rest } = attrs;
      const { destinationImage, locationText, pending } = props;
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "div",
          {
            ...rest,
            "data-presentation": props.presentation,
            class: cn(
              arrivalPanelClass(props.presentation, props.surface),
              normalizeClass(className),
            ),
          },
          [
            h("h2", { class: ARRIVAL_TITLE_CLASS }, props.title),
            h("div", { class: ARRIVAL_PLACE_CLASS }, [
              destinationImage
                ? h(KozmosDestinationImage, {
                    key: destinationImage,
                    src: destinationImage,
                  })
                : null,
              h("div", { class: ARRIVAL_PLACE_WORDS_CLASS }, [
                h("p", { class: ARRIVAL_VALUE_CLASS }, props.destination),
                locationText
                  ? h("p", { class: ARRIVAL_LOCATION_CLASS }, locationText)
                  : null,
              ]),
            ]),
            props.message
              ? h("p", { class: ARRIVAL_MESSAGE_CLASS }, props.message)
              : null,
            props.actualDurationText || props.actualDistanceText
              ? h("dl", { class: ARRIVAL_METRICS_CLASS }, [
                  metric(props.durationLabel, props.actualDurationText),
                  metric(props.distanceLabel, props.actualDistanceText),
                ])
              : null,
            h(
              KozmosButton,
              {
                type: "button",
                class: ARRIVAL_DONE_CLASS,
                onClick: () => emit("done"),
                disabled: pending,
                "aria-busy": pending || undefined,
              },
              () => props.doneLabel,
            ),
          ],
        ),
      ]);
    };
  },
});
