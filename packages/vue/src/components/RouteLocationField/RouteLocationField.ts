import {
  defineComponent,
  h,
  normalizeClass,
  useId,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { MarkerPin01 } from "@kozmos-ds/icons/vue";
import {
  cn,
  ROUTE_LOCATION_CLASS,
  ROUTE_LOCATION_MAP_ICON_CLASS,
  ROUTE_LOCATION_PLACE_DESCRIPTION_CLASS,
  ROUTE_LOCATION_PLACE_LABEL_CLASS,
  ROUTE_LOCATION_PLACE_NAME_CLASS,
  ROUTE_LOCATION_PLACE_WORDS_CLASS,
  ROUTE_LOCATION_SEARCH_ACTION_CLASS,
  ROUTE_LOCATION_SEARCH_ACTIONS_CLASS,
  ROUTE_LOCATION_SEARCH_LABEL_CLASS,
  ROUTE_LOCATION_SEARCH_ROW_CLASS,
  routeLocationIsUsable,
  routeLocationMessage,
  routeLocationPlaceActionClass,
  routeLocationPlaceClass,
  routeLocationPlaceRowClass,
  routeLocationSuggestions,
  routeLocationSuggests,
} from "#kozmos-recipes";
import { KozmosButton } from "../Button/Button";
import { KozmosCombobox } from "../Combobox/Combobox";
import type { KozmosComboboxPopupAction } from "../Combobox/types";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { useListens } from "../FieldWrapper/fieldModel";
import type { KozmosComboboxOption } from "../Listbox/types";
import type { KozmosRouteLocationStatus } from "./types";

/**
 * The map option's glyph: a component, drawn anew each time the options
 * open. One VNode kept across them is drawn once: opened again on a page
 * the server drew, Vue hydrates it where it was and puts it nowhere.
 */
const MapIcon = () => h(MarkerPin01, { class: ROUTE_LOCATION_MAP_ICON_CLASS });

/**
 * Vue's counterpart of React's RouteLocationField: a place found by
 * searching, in a KozmosCombobox whose options open in the flow under it, or
 * the place the product resolved, drawn from the same recipe
 * (`recipes/route-location-field.ts`) under a touch KozmosDensityScope
 * (decision 89). It owns no route and no request.
 *
 * `v-model:query` is React's `query` with `onQueryChange`. `select` is given
 * the place chosen, an option or `current-position`; the product then gives
 * it back as `location`. What something listens for is drawn, as React's
 * draws each for its callback: `edit` turns the place's Clear into Change,
 * `cancel-edit` puts Cancel over an unresolved search, and `choose-map` adds
 * the map to the options. `clear` empties the search or the place. The query
 * never reaches the analytics. Attributes land on the field.
 */
export const KozmosRouteLocationField = defineComponent({
  name: "KozmosRouteLocationField",
  inheritAttrs: false,
  props: {
    label: { type: String, required: true },
    /** A host-resolved place. Its value is a stable entity ID, never the query. */
    location: {
      type: [Object, null] as PropType<KozmosComboboxOption | null>,
      required: true,
    },
    query: { type: String, required: true },
    options: {
      type: Array as PropType<KozmosComboboxOption[]>,
      required: true,
    },
    /** Local substring filtering by default. Host preserves the supplied search results and ranking. */
    filterMode: {
      type: String as PropType<"local" | "host">,
      default: "local",
    },
    changeLabel: { type: String, default: "Change" },
    cancelEditLabel: { type: String, default: "Cancel" },
    clearSearchLabel: { type: String, default: "Clear search" },
    /** A usable blue-dot position resolved by the host, or null when unavailable. No permission/position inference. */
    currentPosition: {
      type: [Object, null] as PropType<KozmosComboboxOption | null>,
      default: undefined,
    },
    currentPositionLabel: { type: String, default: "Current position" },
    status: {
      type: String as PropType<KozmosRouteLocationStatus>,
      default: "idle",
    },
    /** Localized explanation of loading, empty or error state. */
    statusText: { type: String, default: undefined },
    placeholder: { type: String, default: "Search for a place" },
    clearLabel: { type: String, default: "Clear location" },
    openLabel: { type: String, default: "Open options" },
    closeLabel: { type: String, default: "Close options" },
    mapLabel: { type: String, default: "Select from the map" },
    emptyText: { type: String, default: "No locations found" },
    disabled: { type: Boolean, default: false },
  },
  emits: {
    /** React's onQueryChange: the search's new text. */
    "update:query": (_query: string) => true,
    /** React's onSelect: the place chosen. */
    select: (_location: KozmosComboboxOption) => true,
    /** React's onClear: the host clears the resolved identity/query and owns focus restoration. */
    clear: () => true,
    /**
     * React's onEdit: begin replacing a resolved place. The host retains its
     * identity until selection and owns focus.
     */
    edit: () => true,
    /**
     * React's onCancelEdit: while showing an unresolved draft, restore the
     * host's retained place and focus.
     */
    cancelEdit: () => true,
    /** React's onChooseMap: listened for, the options offer the map. */
    chooseMap: () => true,
  },
  slots: Object as SlotsType<{
    /** React's `children`, which its field never draws. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit }) {
    const inputId = useId();
    const listensForEdit = useListens("onEdit");
    const listensForCancel = useListens("onCancelEdit");
    const listensForMap = useListens("onChooseMap");

    const everything = () => true;
    // The search keeps its focus while its own actions are pressed.
    const keepFocus = (event: MouseEvent) => event.preventDefault();
    /** What clears the search or gives it up, over its field. */
    const searchAction = (words: string, onClick: () => void, name?: string) =>
      h(
        KozmosButton,
        {
          type: "button",
          variant: "ghost",
          class: ROUTE_LOCATION_SEARCH_ACTION_CLASS,
          disabled: props.disabled,
          onClick,
          onMousedown: keepFocus,
          "aria-label": name,
        },
        () => words,
      );

    const place = ({ label, description }: KozmosComboboxOption) => {
      const edits = listensForEdit();
      return h("div", { key: "place", class: routeLocationPlaceClass(edits) }, [
        h("div", { class: routeLocationPlaceRowClass(edits) }, [
          h("span", { class: ROUTE_LOCATION_PLACE_LABEL_CLASS }, props.label),
          h(
            KozmosButton,
            {
              type: "button",
              variant: "ghost",
              class: routeLocationPlaceActionClass(edits),
              "aria-label": edits
                ? `${props.changeLabel} ${props.label}`
                : props.clearLabel,
              disabled: props.disabled,
              onClick: () => (edits ? emit("edit") : emit("clear")),
            },
            () => (edits ? props.changeLabel : props.clearLabel),
          ),
        ]),
        h("div", { class: ROUTE_LOCATION_PLACE_WORDS_CLASS }, [
          h("p", { class: ROUTE_LOCATION_PLACE_NAME_CLASS }, label),
          description
            ? h(
                "p",
                { class: ROUTE_LOCATION_PLACE_DESCRIPTION_CLASS },
                description,
              )
            : null,
        ]),
      ]);
    };

    const search = () => {
      const { currentPosition, emptyText, label, query, status } = props;
      const suggests = routeLocationSuggests(status);
      const message = routeLocationMessage(status, props.statusText, emptyText);
      const popupActions: KozmosComboboxPopupAction[] = [];
      if (routeLocationIsUsable(currentPosition))
        popupActions.push({
          id: "current-position",
          label: props.currentPositionLabel,
          onAction: () => emit("select", currentPosition),
        });
      if (listensForMap())
        popupActions.push({
          id: "choose-map",
          label: props.mapLabel,
          icon: MapIcon,
          onAction: () => emit("chooseMap"),
        });
      return [
        h("div", { key: "search", class: ROUTE_LOCATION_SEARCH_ROW_CLASS }, [
          h(
            "label",
            { for: inputId, class: ROUTE_LOCATION_SEARCH_LABEL_CLASS },
            label,
          ),
          h("div", { class: ROUTE_LOCATION_SEARCH_ACTIONS_CLASS }, [
            query
              ? searchAction(props.clearSearchLabel, () => emit("clear"))
              : null,
            listensForCancel()
              ? searchAction(
                  props.cancelEditLabel,
                  () => emit("cancelEdit"),
                  `${props.cancelEditLabel} ${label}`,
                )
              : null,
          ]),
        ]),
        h(KozmosCombobox, {
          popupLayout: "inline",
          id: inputId,
          includeValueInAnalytics: false,
          "aria-label": label,
          modelValue: "",
          inputValue: query,
          "onUpdate:inputValue": (text: string) => emit("update:query", text),
          options: routeLocationSuggestions(props.options, suggests),
          popupActions,
          filterOption: props.filterMode === "host" ? everything : undefined,
          "onUpdate:modelValue": (
            _value: string,
            option?: KozmosComboboxOption,
          ) => {
            if (!props.disabled && suggests && option && !option.disabled)
              emit("select", option);
          },
          clearable: false,
          openLabel: props.openLabel,
          closeLabel: props.closeLabel,
          disabled: props.disabled,
          placeholder: props.placeholder,
          status: status === "error" ? "error" : "default",
          helperText: message,
          emptyText: message ?? emptyText,
        }),
      ];
    };

    return () => {
      const { class: className, ...rest } = attrs;
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "div",
          {
            ...rest,
            class: cn(ROUTE_LOCATION_CLASS, normalizeClass(className)),
          },
          props.location ? [place(props.location)] : search(),
        ),
      ]);
    };
  },
});
