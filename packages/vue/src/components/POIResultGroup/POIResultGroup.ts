import {
  defineComponent,
  h,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  watch,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import type {
  POIResultAction,
  TravelTimeBand,
} from "@kozmos-ds/product-contracts";
import { ChevronDown } from "@kozmos-ds/icons/vue";
import {
  cn,
  defaultPOIResultGroupShowMoreLabel,
  leavePOIResultGroup,
  POI_RESULT_GROUP_CLASS,
  POI_RESULT_GROUP_LIST_CLASS,
  POI_RESULT_GROUP_TOGGLE_CLASS,
  POI_RESULT_GROUP_TOGGLE_LABEL_CLASS,
  poiResultGroupChevronClasses,
  poiResultGroupRowClasses,
  poiResultGroupScroll,
  poiResultGroupShown,
  scrollbarFor,
} from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { useListens } from "../FieldWrapper/fieldModel";
import { KozmosPOIResultCard } from "../POIResultCard/POIResultCard";
import type {
  KozmosPOIResultHostActionIcons,
  KozmosPOIResultPresentationStyle,
} from "../POIResultCard/types";
import { injectMapShellPresentation } from "../shared/mapShell";
import type { KozmosPOIResultGroupItem } from "./types";

/**
 * Vue's counterpart of React's POIResultGroup: one venue, many branches. It
 * shows the first `collapsedCount` of its members, the product's choice of
 * representative first, and folds the rest behind a control whose count is
 * of what is HIDDEN, drawn as React's draws it from the same recipe
 * (`recipes/poi-result-group.ts`) under a touch KozmosDensityScope (decision
 * 89). The box draws the border and its members, ordinary
 * KozmosPOIResultCards drawn as rows, none: dividers part them.
 *
 * `v-model:expanded` holds it open, as React's `expanded` and
 * `onExpandedChange`: a press on the control always tells `update:expanded`,
 * and the group keeps its own state only while the prop is not given,
 * starting from `defaultExpanded`. Every member's `select`, `open`, `action`
 * and `hostAction` is the group's; a member is given an `open`, `action` or
 * `hostAction` listener only when the group has one, as React's passes its
 * callbacks on, so without one a double tap selects and the actions are
 * drawn disabled.
 *
 * Open, it is at most as tall as what its list scrolls in shows: its members
 * scroll between its top and Hide, which Show turns into (decision 293). It
 * eases open and closed, once the prop has changed when it is held. Escape
 * goes from any member to Hide.
 *
 * React's `children` is never drawn, so the default slot is declared and
 * not drawn, as React's is. Attributes land on the `<section>`.
 */
export const KozmosPOIResultGroup = defineComponent({
  name: "KozmosPOIResultGroup",
  inheritAttrs: false,
  props: {
    /** Every member, representative first. The group does not reorder them. */
    items: {
      type: Array as PropType<readonly KozmosPOIResultGroupItem[]>,
      required: true,
    },
    /** The icons the members' host actions draw, by name: KozmosPOIResultCard's. */
    hostActionIcons: {
      type: Object as PropType<KozmosPOIResultHostActionIcons>,
      default: undefined,
    },
    /** How many members show while collapsed. */
    collapsedCount: { type: Number, default: 1 },
    defaultExpanded: { type: Boolean, default: false },
    /** Whether it is open: `v-model:expanded`. */
    expanded: { type: Boolean, default: undefined },
    /** Given the number still hidden. */
    showMoreLabel: {
      type: Function as PropType<(hidden: number) => string>,
      default: defaultPOIResultGroupShowMoreLabel,
    },
    hideLabel: { type: String, default: "Hide" },
    /** Names the group for assistive technology, e.g. "Starbucks, 9 results". */
    label: { type: String, default: undefined },
    featuredLabel: { type: String, default: undefined },
    /** Localized explicit staff-language disclosure, forwarded to every member. */
    languageNotListedLabel: { type: String, default: undefined },
    actionsLabel: { type: String, default: undefined },
    currentFloorId: { type: String, default: undefined },
    /** Each member's words for a walk shown as a band: KozmosPOIResultCard's. */
    travelTimeBandLabels: {
      type: Object as PropType<Partial<Record<TravelTimeBand, string>>>,
      default: undefined,
    },
    /** Number each member with its `result.resultIndex`: KozmosPOIResultCard's `numbered`. */
    numbered: { type: Boolean, default: undefined },
    /** Forward the SDK presentation to every member. */
    presentationStyle: {
      type: String as PropType<KozmosPOIResultPresentationStyle>,
      default: "sdk",
    },
    /** Names the members' ids apart: KozmosPOIResultCard's, given to every member. */
    idPrefix: { type: String, default: undefined },
  },
  emits: {
    /** React's onExpandedChange: `v-model:expanded`. */
    "update:expanded": (_expanded: boolean) => true,
    select: (_poiId: string) => true,
    /** A double tap on a member opens its details: KozmosPOIResultCard's `open`. */
    open: (_poiId: string) => true,
    action: (_action: POIResultAction, _poiId: string) => true,
    /** One of the product's own actions, a member's `hostActions`. */
    hostAction: (_actionId: string, _poiId: string) => true,
  },
  slots: Object as SlotsType<{
    /** React's `children`, which its group never draws. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit }) {
    const uncontrolled = ref(props.defaultExpanded);
    const listId = useId();
    const listensForOpen = useListens("onOpen");
    const listensForAction = useListens("onAction");
    const listensForHostAction = useListens("onHostAction");

    const isControlled = () => props.expanded !== undefined;
    const open = () => (isControlled() ? !!props.expanded : uncontrolled.value);
    // Its members stay drawn until it has closed.
    const unfolded = ref(open());
    watch(open, (now) => {
      if (now) unfolded.value = true;
    });
    const drawn = () =>
      poiResultGroupShown(
        props.items,
        props.collapsedCount,
        open() || unfolded.value,
      );

    // How it is sized, scrolls and moves is recipes/poi-result-scroll.ts,
    // shared with @kozmos-ds/react's POIResultGroup.
    const list = ref<HTMLElement | null>(null);
    let scroll: ReturnType<typeof poiResultGroupScroll> | undefined;
    const presentation = injectMapShellPresentation();
    const reachable = () =>
      drawn().shown.some(({ result }) => result.available !== false);
    const draw = () =>
      scroll?.draw({
        open: open(),
        foldable: drawn().hidden > 0,
        rows: props.collapsedCount,
        reachable: reachable(),
        scrollbar: scrollbarFor(presentation.value),
        folded: () => (unfolded.value = false),
      });
    onMounted(() => {
      scroll = poiResultGroupScroll(list.value!);
      draw();
    });
    watch(
      [
        open,
        () => drawn().hidden > 0,
        () => props.collapsedCount,
        reachable,
        presentation,
        () => drawn().shown.length,
        unfolded,
      ],
      draw,
      { flush: "post" },
    );
    onBeforeUnmount(() => scroll?.leave());

    // Told whether or not the prop holds it, as React's onExpandedChange.
    const toggle = () => {
      const next = !open();
      if (!isControlled()) uncontrolled.value = next;
      emit("update:expanded", next);
    };

    return () => {
      const { class: className, ...rest } = attrs;
      const expanded = open();
      // A listener the group has, passed on, and none it has not: a key
      // that comes later redraws the member, where one that is undefined
      // and then a function would not (Vue leaves a declared event's
      // listener out of what it compares).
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
      const { hidden, shown } = drawn();
      return h(
        KozmosDensityScope,
        { density: "touch", asChild: true },
        {
          default: () => [
            h(
              "section",
              {
                "aria-label": props.label,
                class: cn(POI_RESULT_GROUP_CLASS, normalizeClass(className)),
                "data-expanded": expanded || undefined,
                "data-presentation-style": props.presentationStyle,
                ...rest,
              },
              [
                h(
                  "ul",
                  {
                    class: POI_RESULT_GROUP_LIST_CLASS,
                    id: listId,
                    onKeydown:
                      expanded && hidden > 0 ? leavePOIResultGroup : undefined,
                    ref: list,
                  },
                  shown.map(({ poi, result }, index) =>
                    h(
                      "li",
                      {
                        class: cn(poiResultGroupRowClasses(index)),
                        key: poi.id,
                      },
                      [
                        h(KozmosPOIResultCard, {
                          actionsLabel: props.actionsLabel,
                          appearance: "row",
                          currentFloorId: props.currentFloorId,
                          featuredLabel: props.featuredLabel,
                          languageNotListedLabel: props.languageNotListedLabel,
                          idPrefix: props.idPrefix,
                          numbered: props.numbered,
                          presentationStyle: props.presentationStyle,
                          ...listeners,
                          hostActionIcons: props.hostActionIcons,
                          poi,
                          result,
                          travelTimeBandLabels: props.travelTimeBandLabels,
                        }),
                      ],
                    ),
                  ),
                ),
                hidden > 0
                  ? h(
                      "button",
                      {
                        "aria-controls": listId,
                        "aria-expanded": expanded,
                        // What takes focus here from any of the members.
                        "aria-keyshortcuts": expanded ? "Escape" : undefined,
                        class: POI_RESULT_GROUP_TOGGLE_CLASS,
                        onClick: toggle,
                        type: "button",
                      },
                      [
                        h(
                          "span",
                          { class: POI_RESULT_GROUP_TOGGLE_LABEL_CLASS },
                          [
                            expanded
                              ? props.hideLabel
                              : props.showMoreLabel(hidden),
                            h(ChevronDown, {
                              "aria-hidden": "true",
                              class: cn(poiResultGroupChevronClasses(expanded)),
                            }),
                          ],
                        ),
                      ],
                    )
                  : null,
              ],
            ),
          ],
        },
      );
    };
  },
});
