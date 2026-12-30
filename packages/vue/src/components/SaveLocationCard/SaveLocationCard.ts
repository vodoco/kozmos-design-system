import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  Car01 as Car,
  Edit03 as Edit,
  MarkerPin01 as MapPin,
  NavigationPointer01 as Navigation,
} from "@kozmos-ds/icons/vue";
import {
  cn,
  SAVE_LOCATION_ACTION_CLASS,
  SAVE_LOCATION_ACTION_ICON_CLASS,
  SAVE_LOCATION_ACTIONS_CLASS,
  SAVE_LOCATION_DESCRIPTION_CLASS,
  SAVE_LOCATION_DISC_ICON_CLASS,
  SAVE_LOCATION_EDIT_CLASS,
  SAVE_LOCATION_HEADER_CLASS,
  SAVE_LOCATION_TITLE_CLASS,
  SAVE_LOCATION_TITLES_CLASS,
  saveLocationCardClass,
  saveLocationDiscClass,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { KozmosButton } from "../Button/Button";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { useListens } from "../FieldWrapper/fieldModel";
import { KozmosWithoutGenericClick } from "../shared/layers";
import type { KozmosSurfaceVariant } from "../Surface/types";

/**
 * Vue's counterpart of React's SaveLocationCard: a place the visitor keeps,
 * their car or a desk, on a card drawn from the same recipe
 * (`recipes/save-location-card.ts`) under a touch KozmosDensityScope
 * (decision 89): `title` and `description` beside a disc, filled with the
 * theme's colour once saved, and the save button under them. `surface` is
 * solid, or glass where the product asks for it.
 *
 * The product holds the state: `is-saved` turns "Save Location" into "Remove
 * Location" (`save-label`, `remove-label`), and a press emits `save-toggle`, after reporting `save_toggled`
 * with the state asked for. Saved, the card draws a route button while
 * something listens for `route-to-location` (reported as `route_requested`
 * first) and a note button while something listens for `edit-note`, as
 * React's draws each for its callback. Attributes land on the card.
 *
 * React's `children` is never drawn, so the default slot is declared and
 * not drawn, as React's is.
 */
export const KozmosSaveLocationCard = defineComponent({
  name: "KozmosSaveLocationCard",
  inheritAttrs: false,
  props: {
    /** What the card sits on: solid by default, glass where the product asks for it. */
    surface: {
      type: String as PropType<KozmosSurfaceVariant>,
      default: "solid",
    },
    title: { type: String, default: "Mark My Car" },
    description: { type: String, default: "Remember where you parked" },
    isSaved: { type: Boolean, default: false },
    /** The save button's words, unless the product passes its own. */
    saveLabel: { type: String, default: "Save Location" },
    /** The same button's once saved. */
    removeLabel: { type: String, default: "Remove Location" },
    /** The route button's words. */
    routeLabel: { type: String, default: "Guide Me" },
    /** The note button's accessible name. */
    editNoteLabel: { type: String, default: "Edit location note" },
  },
  emits: {
    /** React's onSaveToggle: the save button was pressed. */
    saveToggle: () => true,
    /** React's onRouteToLocation: listened for, a saved card draws its button. */
    routeToLocation: () => true,
    /** React's onEditNote: listened for, a saved card draws its button. */
    editNote: () => true,
  },
  slots: Object as SlotsType<{
    /** React's `children`, which its card never draws. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit }) {
    const { trackEvent } = useKozmosAnalytics();
    const listensForRoute = useListens("onRouteToLocation");
    const listensForNote = useListens("onEditNote");
    const actionIcon = (icon: typeof Car) =>
      h(icon, { class: SAVE_LOCATION_ACTION_ICON_CLASS });
    return () => {
      const { class: className, ...rest } = attrs;
      const { isSaved } = props;
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "div",
          {
            class: cn(
              saveLocationCardClass(props.surface),
              normalizeClass(className),
            ),
            ...rest,
          },
          [
            h("div", { class: SAVE_LOCATION_HEADER_CLASS }, [
              h("div", { class: saveLocationDiscClass(isSaved) }, [
                h(Car, { class: SAVE_LOCATION_DISC_ICON_CLASS }),
              ]),
              h("div", { class: SAVE_LOCATION_TITLES_CLASS }, [
                h("span", { class: SAVE_LOCATION_TITLE_CLASS }, props.title),
                h(
                  "span",
                  { class: SAVE_LOCATION_DESCRIPTION_CLASS },
                  props.description,
                ),
              ]),
              isSaved && listensForNote()
                ? h(
                    KozmosButton,
                    {
                      variant: "ghost",
                      size: "icon",
                      type: "button",
                      class: SAVE_LOCATION_EDIT_CLASS,
                      "aria-label": props.editNoteLabel,
                      onClick: () => emit("editNote"),
                    },
                    () => [actionIcon(Edit)],
                  )
                : null,
            ]),
            h("div", { class: SAVE_LOCATION_ACTIONS_CLASS }, [
              h(KozmosWithoutGenericClick, null, () => [
                h(
                  KozmosButton,
                  {
                    type: "button",
                    variant: isSaved ? "outline" : "default",
                    emotion: isSaved ? "neutral" : undefined,
                    class: SAVE_LOCATION_ACTION_CLASS,
                    onClick: () => {
                      trackEvent("SaveLocationCard", "save_toggled", {
                        isSaved: !props.isSaved,
                      });
                      emit("saveToggle");
                    },
                  },
                  () => [
                    actionIcon(MapPin),
                    isSaved ? props.removeLabel : props.saveLabel,
                  ],
                ),
              ]),
              isSaved && listensForRoute()
                ? h(KozmosWithoutGenericClick, null, () => [
                    h(
                      KozmosButton,
                      {
                        type: "button",
                        variant: "default",
                        emotion: "success",
                        class: SAVE_LOCATION_ACTION_CLASS,
                        onClick: () => {
                          trackEvent("SaveLocationCard", "route_requested", {});
                          emit("routeToLocation");
                        },
                      },
                      () => [actionIcon(Navigation), props.routeLabel],
                    ),
                  ])
                : null,
            ]),
          ],
        ),
      ]);
    };
  },
});
