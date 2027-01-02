import {
  computed,
  defineComponent,
  h,
  isVNode,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  Text,
  watch,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import type {
  POIResultAction,
  TravelTimeBand,
} from "@kozmos-ds/product-contracts";
import {
  cn,
  isPOIResultListGroup,
  POI_RESULT_LIST_CLASS,
  POI_RESULT_LIST_COUNT_CLASS,
  POI_RESULT_LIST_HEADER_CLASS,
  poiResultListEmptyClasses,
  poiResultListHolds,
  poiResultListItems,
  poiResultListRevealTarget,
  revealPOIResult,
} from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { drawn } from "../drawn";
import { EMPTY_STATE_DENSITY } from "../EmptyState/EmptyState";
import { useListens } from "../FieldWrapper/fieldModel";
import { KozmosPOIResultCard } from "../POIResultCard/POIResultCard";
import type {
  KozmosPOIResultHostActionIcons,
  KozmosPOIResultPresentationStyle,
} from "../POIResultCard/types";
import { KozmosPOIResultGroup } from "../POIResultGroup/POIResultGroup";
import type {
  KozmosPOIResultListEntry,
  KozmosPOIResultListGroup,
  KozmosPOIResultListItem,
} from "./types";

/**
 * The empty slot's own scope: an EmptyState in it is compact, as React's
 * EmptyStateDensity says; an explicit `size` on it still wins. Internal.
 */
const EmptyStateCompact = defineComponent({
  name: "KozmosPOIResultListEmptyState",
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_, { slots }) {
    provide(EMPTY_STATE_DENSITY, "compact");
    return () => slots.default?.();
  },
});

/** A slot that is words alone, as React's `typeof emptyState === "string"`. */
const isText = (nodes: VNode[] | undefined) =>
  nodes?.length === 1 &&
  isVNode(nodes[0]) &&
  nodes[0].type === Text &&
  typeof nodes[0].children === "string";

const isGroup = (
  entry: KozmosPOIResultListEntry,
): entry is KozmosPOIResultListGroup => isPOIResultListGroup(entry);

/**
 * Vue's counterpart of React's POIResultList: the results of a search, drawn
 * as React's draws them from the same recipe (`recipes/poi-result-list.ts`)
 * under a touch KozmosDensityScope (decision 89). A plain entry is a
 * KozmosPOIResultCard; a group, several results that read as one place, a
 * KozmosPOIResultGroup. The count is said politely and unseen; the `header`
 * slot draws above the results, inside the list's own region; with no
 * results the `emptyState` slot draws in a dashed box, padded when it is
 * words alone, and an EmptyState in it is compact (GAP-009).
 *
 * `selectedPoiId` is the list's to decide when given: a grouped result
 * highlights as an ungrouped one does. The selected result is brought into
 * view once, when it is in `items`, by scrolling whatever the list sits in
 * and nothing further out (`scrollSelectedIntoView`, row 70), and again once
 * its action row has opened.
 *
 * Every card's and group's `select`, `open`, `action` and `hostAction` is the
 * list's, passed on only when the list has a listener, as React's passes its
 * callbacks; `groupExpandedChange` is told which group, as React's
 * onGroupExpandedChange, and a group's `expanded` holds it open.
 *
 * React's `children` is never drawn, so the default slot is declared and
 * not drawn, as React's is. Attributes land on the `<section>`.
 */
export const KozmosPOIResultList = defineComponent({
  name: "KozmosPOIResultList",
  inheritAttrs: false,
  props: {
    /** Rows, groups, or both. */
    items: {
      type: Array as PropType<readonly KozmosPOIResultListEntry[]>,
      required: true,
    },
    /** The icons the results' host actions draw, by name: KozmosPOIResultCard's. */
    hostActionIcons: {
      type: Object as PropType<KozmosPOIResultHostActionIcons>,
      default: undefined,
    },
    selectedPoiId: { type: String, default: undefined },
    label: { type: String, default: "Points of interest" },
    resultCountLabel: { type: String, required: true },
    featuredLabel: { type: String, default: undefined },
    /** Localized explicit staff-language disclosure, forwarded to every card and group. */
    languageNotListedLabel: { type: String, default: undefined },
    /** Names each result's action row for assistive technology. */
    actionsLabel: { type: String, default: undefined },
    /** The floor the map shows: a result on it carries a dot before its floor. */
    currentFloorId: { type: String, default: undefined },
    /** A group's two words, in the visitor's language, the same for every group. */
    showMoreLabel: {
      type: Function as PropType<(hidden: number) => string>,
      default: undefined,
    },
    hideLabel: { type: String, default: undefined },
    /** Each result's words for a walk shown as a band: KozmosPOIResultCard's. */
    travelTimeBandLabels: {
      type: Object as PropType<Partial<Record<TravelTimeBand, string>>>,
      default: undefined,
    },
    /** Number every result, grouped or not, with its `result.resultIndex`. */
    numbered: { type: Boolean, default: undefined },
    /**
     * How many results stand side by side, in a list wide enough for them: 2
     * on a wide kiosk's card, say. They read across, then down. A list with
     * less room, or larger text, draws one under another, and a group always
     * takes the whole row.
     */
    columns: { type: Number as PropType<1 | 2>, default: 1 },
    /** Forward the SDK presentation to standalone results and groups. */
    presentationStyle: {
      type: String as PropType<KozmosPOIResultPresentationStyle>,
      default: undefined,
    },
    /** Names this list's results apart from another list's on the same page. */
    idPrefix: { type: String, default: undefined },
    /** Bring the selected result into view when `selectedPoiId` changes (row 70). */
    scrollSelectedIntoView: { type: Boolean, default: true },
  },
  emits: {
    select: (_poiId: string) => true,
    /** A double tap on a result opens its details: KozmosPOIResultCard's `open`. */
    open: (_poiId: string) => true,
    /** An action from the selected result's action row. */
    action: (_action: POIResultAction, _poiId: string) => true,
    /** One of the product's own actions, a result's `hostActions`. */
    hostAction: (_actionId: string, _poiId: string) => true,
    /** Told which group, so one listener can hold several open. */
    groupExpandedChange: (_groupId: string, _expanded: boolean) => true,
  },
  slots: Object as SlotsType<{
    /** What the list says with no results: words, or a KozmosEmptyState. */
    emptyState?: () => VNode[];
    /** Drawn above the results, inside the list's own region. */
    header?: () => VNode[];
    /** React's `children`, which its list never draws. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const section = ref<HTMLElement | null>(null);
    const listensForOpen = useListens("onOpen");
    const listensForAction = useListens("onAction");
    const listensForHostAction = useListens("onHostAction");
    const listensForGroupExpanded = useListens("onGroupExpandedChange");

    // The selection last brought into view: each is brought in once, when
    // it has something to bring in, and until its result is in the list it
    // waits. A list that mounts with a selection brings it in as it appears.
    let revealed: string | undefined;
    // A boolean, so a new array of the same results moves nothing.
    const selectedListed = computed(() =>
      poiResultListHolds(props.items, props.selectedPoiId),
    );
    // What stops listening for the last result's action row to open.
    let stopListening: (() => void) | undefined;
    const reveal = () => {
      stopListening?.();
      stopListening = undefined;
      // Nothing selected, or its result has left the list: a result that
      // comes back is a new card.
      if (!selectedListed.value) {
        revealed = undefined;
        return;
      }
      // Off, a selection made meanwhile waits for it to be turned on.
      if (
        !props.scrollSelectedIntoView ||
        props.selectedPoiId === revealed ||
        !section.value
      )
        return;
      const target = poiResultListRevealTarget(
        section.value,
        props.selectedPoiId,
        props.items,
      );
      if (!target) return;
      revealed = props.selectedPoiId;
      // A selected card opens its action row as it animates: it is brought
      // in again once that ends.
      stopListening = revealPOIResult(target);
    };
    // After the list is drawn, as React's effect runs: on mount, and when
    // the switch, the selection or whether it is listed changes.
    onMounted(reveal);
    watch(
      [
        () => props.scrollSelectedIntoView,
        () => props.selectedPoiId,
        selectedListed,
      ],
      reveal,
      { flush: "post" },
    );
    onBeforeUnmount(() => stopListening?.());

    // Selection is the list's to decide when it was given a selectedPoiId,
    // a member of a group included, or the map and the list disagree.
    const select = (item: KozmosPOIResultListItem) => ({
      ...item.result,
      selected:
        props.selectedPoiId === undefined
          ? item.result.selected
          : props.selectedPoiId === item.poi.id,
    });

    return () => {
      const { class: className, ...rest } = attrs;
      const header = drawn(slots.header?.());
      // A listener the list has, passed on, and none it has not: a key
      // that comes later redraws the card, where one that is undefined and
      // then a function would not (Vue leaves a declared event's listener
      // out of what it compares).
      const listeners = {
        onSelect: (poiId: string) => emit("select", poiId),
        ...(listensForOpen()
          ? { onOpen: (poiId: string) => emit("open", poiId) }
          : {}),
        ...(listensForAction()
          ? {
              onAction: (action: POIResultAction, poiId: string) =>
                emit("action", action, poiId),
            }
          : {}),
        ...(listensForHostAction()
          ? {
              onHostAction: (actionId: string, poiId: string) =>
                emit("hostAction", actionId, poiId),
            }
          : {}),
      };
      const shared = {
        actionsLabel: props.actionsLabel,
        currentFloorId: props.currentFloorId,
        featuredLabel: props.featuredLabel,
        languageNotListedLabel: props.languageNotListedLabel,
        idPrefix: props.idPrefix,
        numbered: props.numbered,
        presentationStyle: props.presentationStyle,
        hostActionIcons: props.hostActionIcons,
        travelTimeBandLabels: props.travelTimeBandLabels,
      };
      let results: VNode;
      if (props.items.length === 0) {
        // Pad words; never pad a component: an EmptyState pads itself.
        const empty = slots.emptyState?.();
        results = h(
          "div",
          { class: cn(poiResultListEmptyClasses(isText(empty))) },
          [h(EmptyStateCompact, null, { default: () => empty })],
        );
      } else {
        results = h(
          "ul",
          poiResultListItems(props.columns),
          props.items.map((entry) => {
            if (isGroup(entry))
              return h("li", { "data-result-group": entry.id, key: entry.id }, [
                h(KozmosPOIResultGroup, {
                  ...shared,
                  ...listeners,
                  collapsedCount: entry.collapsedCount,
                  defaultExpanded: entry.defaultExpanded,
                  expanded: entry.expanded,
                  hideLabel: props.hideLabel,
                  items: entry.items.map((item) => ({
                    poi: item.poi,
                    result: select(item),
                  })),
                  label: entry.label,
                  "onUpdate:expanded": listensForGroupExpanded()
                    ? (open: boolean) =>
                        emit("groupExpandedChange", entry.id, open)
                    : undefined,
                  showMoreLabel: props.showMoreLabel,
                }),
              ]);
            return h("li", { key: entry.poi.id }, [
              h(KozmosPOIResultCard, {
                ...shared,
                ...listeners,
                poi: entry.poi,
                result: select(entry),
              }),
            ]);
          }),
        );
      }
      return h(
        KozmosDensityScope,
        { density: "touch", asChild: true },
        {
          default: () => [
            h(
              "section",
              {
                ref: section,
                "aria-label": props.label,
                class: cn(POI_RESULT_LIST_CLASS, normalizeClass(className)),
                ...rest,
              },
              [
                h(
                  "p",
                  { "aria-live": "polite", class: POI_RESULT_LIST_COUNT_CLASS },
                  props.resultCountLabel,
                ),
                header
                  ? h("div", { class: POI_RESULT_LIST_HEADER_CLASS }, header)
                  : null,
                results,
              ],
            ),
          ],
        },
      );
    };
  },
});
