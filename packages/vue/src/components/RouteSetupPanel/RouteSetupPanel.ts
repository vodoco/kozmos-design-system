import {
  defineComponent,
  h,
  normalizeClass,
  useId,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { XClose } from "@kozmos-ds/icons/vue";
import {
  cn,
  ROUTE_SETUP_CLOSE_CLASS,
  ROUTE_SETUP_CLOSE_EMOTION,
  ROUTE_SETUP_CLOSE_ICON_SIZE,
  ROUTE_SETUP_CLOSE_VARIANT,
  ROUTE_SETUP_CONTINUE_CLASS,
  ROUTE_SETUP_DESCRIPTION_CLASS,
  ROUTE_SETUP_TITLES_CLASS,
  routeSetupActionsClass,
  routeSetupHeaderClass,
  routeSetupPanelClass,
  routeSetupTitleClass,
} from "#kozmos-recipes";
import { KozmosButton } from "../Button/Button";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { KozmosIconButton } from "../IconButton/IconButton";
import { useListens } from "../FieldWrapper/fieldModel";
import type { KozmosSurfaceVariant } from "../Surface/types";

/**
 * Vue's counterpart of React's RouteSetupPanel: what a route is set up from,
 * the fields in its slot (KozmosRouteLocationField) under a title and over
 * Continue, drawn from the same recipe (`recipes/route-setup-panel.ts`) under
 * a touch KozmosDensityScope (decision 89). It is content for a sheet that is
 * there already; `presentation="standalone"` gives it the sheet's own padding
 * and `surface`.
 *
 * It calculates no route and dismisses nothing: `continue` is emitted only
 * while `ready` and not `pending`, and `close` at any time, a pending request
 * included. It is a region named by its title, unless an `aria-labelledby`
 * or `aria-label` names it. Attributes land on the section.
 */
export const KozmosRouteSetupPanel = defineComponent({
  name: "KozmosRouteSetupPanel",
  inheritAttrs: false,
  props: {
    /** Host has resolved and validated every required route point. Text alone is not readiness. */
    ready: { type: Boolean, required: true, default: undefined },
    pending: { type: Boolean, default: false },
    title: { type: String, default: "Set up a route" },
    description: { type: String, default: undefined },
    continueLabel: { type: String, default: "Continue" },
    /** The close button's accessible name. */
    closeLabel: { type: String, default: "Close route setup" },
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
    /**
     * React's onContinue: Continue was pressed, the route ready. Listened
     * for, the panel has a Continue; a step that ends by itself, such as
     * choosing a stop, has none.
     */
    continue: () => true,
    /**
     * React's onClose: remains available while pending; the host cancels
     * requests and restores focus.
     */
    close: () => true,
  },
  slots: Object as SlotsType<{
    /** The route's fields, as React's `children`. */
    default: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const titleId = useId();
    const listensForContinue = useListens("onContinue");
    return () => {
      const { class: className, ...rest } = attrs;
      const { pending, presentation, ready } = props;
      const standalone = presentation === "standalone";
      const held = routeSetupActionsClass(standalone);
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "section",
          {
            "aria-labelledby": titleId,
            ...rest,
            "data-presentation": presentation,
            class: cn(
              routeSetupPanelClass(standalone, props.surface),
              normalizeClass(className),
            ),
          },
          [
            h("header", { class: routeSetupHeaderClass(standalone) }, [
              h("div", { class: ROUTE_SETUP_TITLES_CLASS }, [
                h(
                  "h2",
                  { id: titleId, class: routeSetupTitleClass(standalone) },
                  props.title,
                ),
                props.description
                  ? h(
                      "p",
                      { class: ROUTE_SETUP_DESCRIPTION_CLASS },
                      props.description,
                    )
                  : null,
              ]),
              h(
                KozmosIconButton,
                {
                  type: "button",
                  class: ROUTE_SETUP_CLOSE_CLASS,
                  variant: ROUTE_SETUP_CLOSE_VARIANT,
                  emotion: ROUTE_SETUP_CLOSE_EMOTION,
                  "aria-label": props.closeLabel,
                  onClick: () => emit("close"),
                },
                () => [
                  h(XClose, {
                    "aria-hidden": "true",
                    size: ROUTE_SETUP_CLOSE_ICON_SIZE,
                  }),
                ],
              ),
            ]),
            slots.default?.(),
            listensForContinue()
              ? h("div", held ? { class: held } : null, [
                  h(
                    KozmosButton,
                    {
                      type: "button",
                      class: ROUTE_SETUP_CONTINUE_CLASS,
                      disabled: !ready || pending,
                      "aria-busy": pending || undefined,
                      onClick: () => {
                        if (props.ready && !props.pending) emit("continue");
                      },
                    },
                    () => props.continueLabel,
                  ),
                ])
              : null,
          ],
        ),
      ]);
    };
  },
});
