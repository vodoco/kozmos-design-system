import {
  defineComponent,
  h,
  normalizeClass,
  useId,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  Accessibility,
  Clock,
  Sliders01 as SlidersHorizontal,
} from "@kozmos-ds/icons/vue";
import type { RouteOptionPresentation } from "@kozmos-ds/product-contracts";
import {
  cn,
  ROUTE_OPTION_DISTANCE_CLASS,
  ROUTE_OPTION_DURATION_CLASS,
  ROUTE_OPTION_FIGURES_CLASS,
  ROUTE_OPTION_GLYPH_CLASS,
  ROUTE_OPTION_HEAD_CLASS,
  ROUTE_OPTION_ICON_CLASS,
  ROUTE_OPTION_LABEL_CLASS,
  ROUTE_OPTION_WARNING_CLASS,
  routeOptionCardClass,
} from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { attributeFlag } from "../FieldWrapper/fieldModel";

/** The glyph of a route's preference, unless the `icon` slot draws one. */
const PREFERENCE_ICONS = {
  quickest: Clock,
  "step-free": Accessibility,
  custom: SlidersHorizontal,
};

/**
 * Not in the SDK yet, so use it only when it is asked for by name.
 *
 * Vue's counterpart of React's RouteOptionCard: one way to go, its label
 * over its time and distance, as a button drawn from the same recipe
 * (`recipes/route-option-card.ts`) under a touch KozmosDensityScope (decision
 * 89). Its glyph is its preference's, never announced, unless the `icon` slot
 * draws another; its warning describes the button, after an app's own
 * `aria-describedby`.
 *
 * The product holds the choice: `option.selected` is the button's
 * `aria-pressed`, and a press emits `select` with the option's id. An option
 * that is not `available`, or the `disabled` attribute, takes no press.
 * Attributes land on the button, and an app's own `click` listener is called
 * after `select`. It reports no event of its own, as React's.
 *
 * React's `children` is never drawn, so the default slot is declared and
 * not drawn, as React's is.
 */
export const KozmosRouteOptionCard = defineComponent({
  name: "KozmosRouteOptionCard",
  inheritAttrs: false,
  props: {
    option: {
      type: Object as PropType<RouteOptionPresentation>,
      required: true,
    },
  },
  emits: {
    /** React's onSelect: the option's id. */
    select: (_routeId: string) => true,
  },
  slots: Object as SlotsType<{
    /** Drawn in place of the preference's glyph. */
    icon?: () => VNode[];
    /** React's `children`, which its card never draws. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const instanceId = useId();
    return () => {
      const {
        class: className,
        type = "button",
        disabled,
        "aria-describedby": describedBy,
        onClick,
        ...rest
      } = attrs;
      const { option } = props;
      const warningId = option.warning ? `${instanceId}-warning` : undefined;
      const select = () => emit("select", option.id);
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "button",
          {
            "aria-describedby":
              [describedBy, warningId].filter(Boolean).join(" ") || undefined,
            "aria-pressed": option.selected,
            class: cn(
              routeOptionCardClass(option.selected),
              normalizeClass(className),
            ),
            "data-route-id": option.id,
            disabled: !option.available || attributeFlag(disabled),
            type,
            ...rest,
            onClick: onClick ? [select, onClick] : select,
          },
          [
            h("span", { class: ROUTE_OPTION_HEAD_CLASS }, [
              h(
                "span",
                { "aria-hidden": "true", class: ROUTE_OPTION_ICON_CLASS },
                slots.icon
                  ? slots.icon()
                  : [
                      h(PREFERENCE_ICONS[option.preference], {
                        class: ROUTE_OPTION_GLYPH_CLASS,
                      }),
                    ],
              ),
              h("span", { class: ROUTE_OPTION_LABEL_CLASS }, option.label),
            ]),
            h("span", { class: ROUTE_OPTION_FIGURES_CLASS }, [
              h(
                "span",
                { class: ROUTE_OPTION_DURATION_CLASS },
                option.durationLabel,
              ),
              h(
                "span",
                { class: ROUTE_OPTION_DISTANCE_CLASS },
                option.distanceLabel,
              ),
            ]),
            option.warning
              ? h(
                  "span",
                  { class: ROUTE_OPTION_WARNING_CLASS, id: warningId },
                  option.warning,
                )
              : null,
          ],
        ),
      ]);
    };
  },
});
