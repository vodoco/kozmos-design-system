import {
  defineComponent,
  h,
  normalizeClass,
  type SlotsType,
  type VNode,
} from "vue";
import {
  MarkerPin01 as MapPin,
  SwitchVertical01 as ArrowDownUp,
  XClose,
} from "@kozmos-ds/icons/vue";
import {
  cn,
  WAYFINDING_CARD_BODY_CLASS,
  WAYFINDING_CARD_CLASS,
  WAYFINDING_CARD_CLOSE_BOX_CLASS,
  WAYFINDING_CARD_CLOSE_CLASS,
  WAYFINDING_CARD_CLOSE_EMOTION,
  WAYFINDING_CARD_CLOSE_ICON_SIZE,
  WAYFINDING_CARD_CLOSE_VARIANT,
  WAYFINDING_ROW_CLASS,
  WAYFINDING_ROW_FIELD_CLASS,
  WAYFINDING_ROW_FIELDS_CLASS,
  WAYFINDING_ROW_INPUT_CLASS,
  WAYFINDING_ROW_LINE_CLASS,
  WAYFINDING_ROW_MARKS_CLASS,
  WAYFINDING_ROW_PIN_CLASS,
  WAYFINDING_ROW_START_CLASS,
  WAYFINDING_ROW_SWAP_CLASS,
  WAYFINDING_ROW_SWAP_ICON_CLASS,
  wayfindingCardContentClass,
  wayfindingCardHeaderClass,
  wayfindingCardTitleClass,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { KozmosButton } from "../Button/Button";
import {
  KozmosCard,
  KozmosCardContent,
  KozmosCardHeader,
  KozmosCardTitle,
} from "../Card/Card";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { useListens, useWritten, without } from "../FieldWrapper/fieldModel";
import { KozmosIconButton } from "../IconButton/IconButton";
import { KozmosInput } from "../Input/Input";
import { KozmosWithoutGenericClick } from "../shared/layers";

/**
 * Vue's counterpart of React's WayfindingCard: a KozmosCard for a journey's
 * points, its title over whatever is in the slot (KozmosWayfindingInputRow),
 * drawn from the same recipe (`recipes/wayfinding-card.ts`) under a touch
 * KozmosDensityScope (decision 89). While something listens for `close`, the
 * header draws a close button named `close-label`; its press is reported as
 * `wayfinding_card_closed`, then emits `close`. Attributes land on the card.
 */
export const KozmosWayfindingCard = defineComponent({
  name: "KozmosWayfindingCard",
  inheritAttrs: false,
  props: {
    title: { type: String, default: "Navigation" },
    /** The close button's accessible name. */
    closeLabel: { type: String, default: "Close navigation" },
  },
  emits: {
    /** React's onClose: listened for, the card draws its close button. */
    close: () => true,
  },
  slots: Object as SlotsType<{
    /** The journey's points, as React's `children`. */
    default: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const { trackEvent } = useKozmosAnalytics();
    const listensForClose = useListens("onClose");
    const close = () => {
      trackEvent("WayfindingCard", "wayfinding_card_closed");
      emit("close");
    };
    return () => {
      const { class: className, ...rest } = attrs;
      const closes = listensForClose();
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          KozmosCard,
          {
            padding: "compact",
            class: cn(WAYFINDING_CARD_CLASS, normalizeClass(className)),
            ...rest,
          },
          () => [
            h(
              KozmosCardHeader,
              { class: wayfindingCardHeaderClass(closes) },
              () => [
                h(
                  KozmosCardTitle,
                  { class: wayfindingCardTitleClass(closes) },
                  () => props.title,
                ),
                closes
                  ? h("div", { class: WAYFINDING_CARD_CLOSE_BOX_CLASS }, [
                      h(KozmosWithoutGenericClick, null, () => [
                        h(
                          KozmosIconButton,
                          {
                            variant: WAYFINDING_CARD_CLOSE_VARIANT,
                            emotion: WAYFINDING_CARD_CLOSE_EMOTION,
                            onClick: close,
                            type: "button",
                            "aria-label": props.closeLabel,
                            class: WAYFINDING_CARD_CLOSE_CLASS,
                          },
                          () => [
                            h(XClose, {
                              "aria-hidden": "true",
                              size: WAYFINDING_CARD_CLOSE_ICON_SIZE,
                            }),
                          ],
                        ),
                      ]),
                    ])
                  : null,
              ],
            ),
            h(
              KozmosCardContent,
              { class: wayfindingCardContentClass(closes) },
              () => [
                h(
                  "div",
                  { class: WAYFINDING_CARD_BODY_CLASS },
                  slots.default?.(),
                ),
              ],
            ),
          ],
        ),
      ]);
    };
  },
});

/** What Vue names a model's modifiers, as each spelling of it compiles. */
const modifierNames = (model: string, kebab: string) => [
  `${model}Modifiers`,
  `${kebab}Modifiers`,
];

/**
 * Vue's counterpart of React's WayfindingInputRow: where a journey starts and
 * ends, as two KozmosInputs with their marks beside them and the button that
 * swaps them, drawn from the same recipe (`recipes/wayfinding-card.ts`) under
 * a touch KozmosDensityScope (decision 89).
 *
 * `v-model:origin-value` and `v-model:destination-value` are React's
 * `originValue` with `onOriginChange` and `destinationValue` with
 * `onDestinationChange`; `origin-change` and `destination-change` say the
 * same words under React's names. A model bound to nothing yet is an empty
 * field, and an unbound one keeps what is typed. The swap is reported as
 * `wayfinding_route_swapped`, then emits `swap`: the product swaps the two.
 */
export const KozmosWayfindingInputRow = defineComponent({
  name: "KozmosWayfindingInputRow",
  inheritAttrs: false,
  props: {
    originValue: { type: String, default: undefined },
    destinationValue: { type: String, default: undefined },
    originPlaceholder: { type: String, default: "Choose starting point..." },
    destinationPlaceholder: { type: String, default: "Choose destination..." },
    /** The fields' accessible names. */
    originLabel: { type: String, default: "Origin" },
    destinationLabel: { type: String, default: "Destination" },
    /** The swap button's accessible name. */
    swapLabel: { type: String, default: "Swap origin and destination" },
  },
  emits: {
    "update:originValue": (_value: string) => true,
    "update:destinationValue": (_value: string) => true,
    /** React's onOriginChange: the text typed. */
    originChange: (_value: string) => true,
    /** React's onDestinationChange: the text typed. */
    destinationChange: (_value: string) => true,
    /** React's onSwap: the swap button was pressed. */
    swap: () => true,
  },
  slots: Object as SlotsType<{
    /** React's `children`, which its row never draws. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit }) {
    const { trackEvent } = useKozmosAnalytics();
    const originBound = useWritten("originValue", "origin-value");
    const destinationBound = useWritten(
      "destinationValue",
      "destination-value",
    );
    const originModifiers = modifierNames("originValue", "origin-value");
    const destinationModifiers = modifierNames(
      "destinationValue",
      "destination-value",
    );
    /** A field: its model's own only while the parent wrote it. */
    const field = (
      value: string | undefined,
      bound: boolean,
      modifiers: string[],
      label: string,
      placeholder: string,
      onText: (value: string) => void,
    ) =>
      h("label", { class: WAYFINDING_ROW_FIELD_CLASS }, [
        h(KozmosInput, {
          "aria-label": label,
          ...(bound ? { modelValue: value } : {}),
          modelModifiers: attrs[modifiers[0]] ?? attrs[modifiers[1]],
          "onUpdate:modelValue": onText,
          placeholder,
          class: WAYFINDING_ROW_INPUT_CLASS,
        }),
      ]);
    return () => {
      const { class: className, ...rest } = without(
        attrs,
        ...originModifiers,
        ...destinationModifiers,
      );
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "div",
          {
            class: cn(WAYFINDING_ROW_CLASS, normalizeClass(className)),
            ...rest,
          },
          [
            h("div", { class: WAYFINDING_ROW_MARKS_CLASS }, [
              h("div", { class: WAYFINDING_ROW_START_CLASS }),
              h("div", { class: WAYFINDING_ROW_LINE_CLASS }),
              h(MapPin, { class: WAYFINDING_ROW_PIN_CLASS }),
            ]),
            h("div", { class: WAYFINDING_ROW_FIELDS_CLASS }, [
              field(
                props.originValue,
                originBound(),
                originModifiers,
                props.originLabel,
                props.originPlaceholder,
                (value) => {
                  emit("update:originValue", value);
                  emit("originChange", value);
                },
              ),
              field(
                props.destinationValue,
                destinationBound(),
                destinationModifiers,
                props.destinationLabel,
                props.destinationPlaceholder,
                (value) => {
                  emit("update:destinationValue", value);
                  emit("destinationChange", value);
                },
              ),
              h(KozmosWithoutGenericClick, null, () => [
                h(
                  KozmosButton,
                  {
                    "aria-label": props.swapLabel,
                    size: "icon",
                    variant: "ghost",
                    class: WAYFINDING_ROW_SWAP_CLASS,
                    onClick: () => {
                      trackEvent(
                        "WayfindingInputRow",
                        "wayfinding_route_swapped",
                      );
                      emit("swap");
                    },
                    type: "button",
                  },
                  () => [
                    h(ArrowDownUp, { class: WAYFINDING_ROW_SWAP_ICON_CLASS }),
                  ],
                ),
              ]),
            ]),
          ],
        ),
      ]);
    };
  },
});
