import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  shallowRef,
  type SlotsType,
  type VNode,
  watch,
} from "vue";
import { ArrowLeft } from "@kozmos-ds/icons/vue";
import type {
  RouteOptionPresentation,
  RouteReadiness,
} from "@kozmos-ds/product-contracts";
import {
  cn,
  emotionSurfaceVariables,
  impliedLive,
  keepRouteOptionsInSight,
  PANEL_STATUS_BOX_CLASS,
  ROUTE_PREVIEW_ALERT_CLASS,
  ROUTE_PREVIEW_BACK_EMOTION,
  ROUTE_PREVIEW_BACK_ICON_CLASS,
  ROUTE_PREVIEW_BACK_VARIANT,
  ROUTE_PREVIEW_BODY_CLASS,
  ROUTE_PREVIEW_CAPTION_CLASS,
  ROUTE_PREVIEW_CLASS,
  ROUTE_PREVIEW_CONTINUE_CLASS,
  ROUTE_PREVIEW_COUNT_CLASS,
  ROUTE_PREVIEW_DESTINATION_CLASS,
  ROUTE_PREVIEW_FOOTER_CLASS,
  ROUTE_PREVIEW_HEADER_CLASS,
  ROUTE_PREVIEW_OPTION_CLASS,
  ROUTE_PREVIEW_OPTIONS_CLASS,
  routePreviewChoice,
  routePreviewIsAlert,
  routePreviewOptionCardClass,
  routePreviewOptionsColumns,
} from "#kozmos-recipes";
import { KozmosButton } from "../Button/Button";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { drawsSomething } from "../drawn";
import { KozmosIconButton } from "../IconButton/IconButton";
import { KozmosRouteOptionCard } from "../RouteOptionCard/RouteOptionCard";
import { styleAttribute } from "../style";

/**
 * Not in the SDK yet, so use it only when it is asked for by name.
 *
 * Vue's counterpart of React's RoutePreviewPanel: where to, the ways there as
 * KozmosRouteOptionCards side by side, and what goes on, drawn from the same
 * recipe (`recipes/route-preview-panel.ts`) under a touch KozmosDensityScope
 * (decision 89). The options scroll sideways, each snapping to the start.
 *
 * The product holds the choice: an option's press emits `option-select` with
 * its id, `continue` is emitted with the one option chosen and available,
 * and `back` at any time. Options whose ids are blank or shared can be
 * neither chosen nor continued with. While `status` is not `ready`, the
 * `status-content` slot takes the options' place, said at once for `error`
 * and `no-route` and in its turn otherwise; the `alert` slot is a notice
 * under them. In a map shell's panel it paints no fill of its own and its
 * first row takes the room the panel leaves above it, both owned CSS.
 * Attributes land on the section.
 */
export const KozmosRoutePreviewPanel = defineComponent({
  name: "KozmosRoutePreviewPanel",
  inheritAttrs: false,
  props: {
    destinationName: { type: String, required: true },
    destinationLabel: { type: String, default: "To" },
    options: {
      type: Array as PropType<readonly RouteOptionPresentation[]>,
      required: true,
    },
    status: { type: String as PropType<RouteReadiness>, required: true },
    /** Back's accessible name. */
    backLabel: { type: String, required: true },
    continueLabel: { type: String, required: true },
    /** The options' accessible name. */
    optionsLabel: { type: String, default: "Route options" },
    /** Said and drawn under two options or more: "2 route options". */
    optionsCountLabel: { type: String, default: undefined },
    /** Said politely as it changes, never drawn. */
    selectedRouteAnnouncement: { type: String, default: undefined },
  },
  emits: {
    /** React's onOptionSelect: the pressed option's id. */
    optionSelect: (_routeId: string) => true,
    /** React's onBack: Back was pressed. */
    back: () => true,
    /** React's onContinue: the chosen option's id. */
    continue: (_routeId: string) => true,
  },
  slots: Object as SlotsType<{
    /** What is said in the options' place while the route is not ready. */
    statusContent?: () => VNode[];
    /** A notice under the options. */
    alert?: () => VNode[];
    /** React's `children`, which its panel never draws. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    // The options come and go with the status that takes their place.
    const list = shallowRef<HTMLElement | null>(null);
    watch(
      list,
      (drawn, _was, onCleanup) => {
        if (drawn) onCleanup(keepRouteOptionsInSight(drawn));
      },
      { flush: "post" },
    );
    return () => {
      const { class: className, ...rest } = attrs;
      const { options, status } = props;
      const { validIds, ready, selectedOption } = routePreviewChoice(
        options,
        status,
      );
      const statusContent =
        status === "ready" ? undefined : slots.statusContent?.();
      const showsStatus = drawsSomething(statusContent);
      const statusIsAlert = routePreviewIsAlert(status);
      const alert = slots.alert?.();
      const statusBox = () =>
        h("div", { class: PANEL_STATUS_BOX_CLASS }, statusContent);
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "section",
          {
            "aria-label": "Route preview",
            class: cn(ROUTE_PREVIEW_CLASS, normalizeClass(className)),
            "data-route-status": status,
            ...rest,
          },
          [
            h("header", { class: ROUTE_PREVIEW_HEADER_CLASS }, [
              h(
                "p",
                { class: ROUTE_PREVIEW_CAPTION_CLASS },
                props.destinationLabel,
              ),
              h(
                "h2",
                { class: ROUTE_PREVIEW_DESTINATION_CLASS },
                props.destinationName,
              ),
            ]),
            h("div", { class: ROUTE_PREVIEW_BODY_CLASS }, [
              h(
                "p",
                { "aria-live": "polite", class: "sr-only" },
                props.selectedRouteAnnouncement,
              ),
              // The status box goes into a live region that is mounted, empty,
              // before it (GAP-226): one inserted with its words may not be
              // said. A status and an error each have their own, so an error
              // after a status is inserted into the alert region. Said as
              // well as implied: an open popup hides every box not marked
              // aria-live (GAP-193).
              h(
                "div",
                {
                  key: "status",
                  role: "status",
                  "aria-live": impliedLive("status"),
                },
                [showsStatus && !statusIsAlert ? statusBox() : null],
              ),
              h(
                "div",
                {
                  key: "alert",
                  role: "alert",
                  "aria-live": impliedLive("alert"),
                },
                [showsStatus && statusIsAlert ? statusBox() : null],
              ),
              showsStatus
                ? null
                : h(
                    "div",
                    {
                      key: "options",
                      "aria-label": props.optionsLabel,
                      role: "group",
                    },
                    [
                      h(
                        "ul",
                        {
                          class: ROUTE_PREVIEW_OPTIONS_CLASS,
                          ...routePreviewOptionsColumns(options.length),
                          ref: list,
                        },
                        options.map((option, index) =>
                          h(
                            "li",
                            {
                              class: ROUTE_PREVIEW_OPTION_CLASS,
                              key: validIds ? option.id : index,
                            },
                            [
                              h(KozmosRouteOptionCard, {
                                class: routePreviewOptionCardClass(
                                  options.length,
                                ),
                                disabled: !ready,
                                onSelect: (routeId: string) =>
                                  emit("optionSelect", routeId),
                                option,
                              }),
                            ],
                          ),
                        ),
                      ),
                      options.length > 1 && props.optionsCountLabel
                        ? h(
                            "p",
                            { class: ROUTE_PREVIEW_COUNT_CLASS },
                            props.optionsCountLabel,
                          )
                        : null,
                    ],
                  ),
              // Its own region, mounted before the notice (GAP-226).
              h(
                "div",
                { key: "notice", role: "status", "aria-live": "polite" },
                [
                  drawsSomething(alert)
                    ? h(
                        "div",
                        {
                          class: ROUTE_PREVIEW_ALERT_CLASS,
                          ...styleAttribute(emotionSurfaceVariables("alert")),
                        },
                        alert,
                      )
                    : null,
                ],
              ),
            ]),
            h("footer", { class: ROUTE_PREVIEW_FOOTER_CLASS }, [
              h(
                KozmosIconButton,
                {
                  "aria-label": props.backLabel,
                  onClick: () => emit("back"),
                  type: "button",
                  variant: ROUTE_PREVIEW_BACK_VARIANT,
                  emotion: ROUTE_PREVIEW_BACK_EMOTION,
                },
                () => [
                  h(ArrowLeft, {
                    "aria-hidden": "true",
                    class: ROUTE_PREVIEW_BACK_ICON_CLASS,
                  }),
                ],
              ),
              h(
                KozmosButton,
                {
                  class: ROUTE_PREVIEW_CONTINUE_CLASS,
                  disabled: !ready || !selectedOption,
                  isLoading: status === "calculating",
                  onClick: () => {
                    if (ready && selectedOption)
                      emit("continue", selectedOption.id);
                  },
                  type: "button",
                },
                () => props.continueLabel,
              ),
            ]),
          ],
        ),
      ]);
    };
  },
});
