import {
  computed,
  defineComponent,
  h,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type PropType,
  type SlotsType,
} from "vue";
import type { TravelTimeBand } from "@kozmos-ds/product-contracts";
import { MarkerPin01 } from "@kozmos-ds/icons/vue";
import {
  cn,
  OPTION_CONTENT_CLASS,
  OPTION_DESCRIPTION_CLASS,
  OPTION_TRAILING_CLASS,
  SEARCH_MATCH_CLASS,
  SEARCH_MATCH_ICON_CLASS,
  SEARCH_MATCH_LETTERS_CLASS,
  SEARCH_MATCH_NAME_CLASS,
  SEARCH_MATCHES_LIST_CLASS,
  searchMatchesClass,
  searchMatchesCountLabel,
  searchMatchesNoneLabel,
  searchMatchesStatusClass,
  searchMatchesStyle,
  searchMatchLetters,
  searchMatchWords,
  watchOptionWords,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import type { KozmosPOIResultListItem } from "../POIResultList/types";
import { styleAttribute } from "../style";

/** One match: a button over the whole row. Internal. */
const Match = defineComponent({
  name: "KozmosSearchMatch",
  props: {
    item: {
      type: Object as PropType<KozmosPOIResultListItem>,
      required: true,
    },
    query: { type: String, required: true },
    bands: {
      type: Object as PropType<Partial<Record<TravelTimeBand, string>>>,
      default: undefined,
    },
  },
  emits: { select: (_item: KozmosPOIResultListItem) => true },
  setup(props, { emit }) {
    const name = ref<HTMLElement | null>(null);
    let stop = () => {};
    onMounted(() =>
      watch(
        () => props.item.poi.name,
        () => {
          stop();
          stop = watchOptionWords(name.value!);
        },
        { immediate: true, flush: "post" },
      ),
    );
    onBeforeUnmount(() => stop());
    return () => {
      const { poi, result } = props.item;
      const { open, where, far } = searchMatchWords(poi, result, props.bands);
      return h("li", [
        h(
          "button",
          {
            type: "button",
            class: SEARCH_MATCH_CLASS,
            disabled: !open,
            onClick: open ? () => emit("select", props.item) : undefined,
          },
          [
            h(MarkerPin01, {
              "aria-hidden": "true",
              class: SEARCH_MATCH_ICON_CLASS,
            }),
            h("span", { class: OPTION_CONTENT_CLASS }, [
              // Its language and its direction are its own, as on a result.
              h(
                "span",
                {
                  ref: name,
                  class: SEARCH_MATCH_NAME_CLASS,
                  lang: result.nameLanguage || undefined,
                  dir: "auto",
                },
                searchMatchLetters(poi.name, props.query).map(
                  ({ text, typed }) =>
                    typed
                      ? h("mark", { class: SEARCH_MATCH_LETTERS_CLASS }, text)
                      : text,
                ),
              ),
              " ",
              where
                ? h("span", { class: OPTION_DESCRIPTION_CLASS }, where)
                : null,
            ]),
            " ",
            far ? h("span", { class: OPTION_TRAILING_CLASS }, far) : null,
          ],
        ),
      ]);
    };
  },
});

/**
 * Vue's counterpart of React's SearchMatchList: the few best matches under a
 * search while someone types, drawn from the same recipe
 * (`recipes/search-match-list.ts`) under a touch KozmosDensityScope (decision
 * 89). Each is a button: the name with the typed letters marked, where it is
 * and how far. Pressed, it reports `poi_result_selected` and emits `select`
 * with the place's id.
 *
 * It keeps room for `max` matches however many there are, so what stands
 * under it, a kiosk's KozmosOnScreenKeyboard, stays where it is. Leave
 * `items` out while a search runs; an empty array says nothing matched, in
 * `no-match-label`'s words.
 */
export const KozmosSearchMatchList = defineComponent({
  name: "KozmosSearchMatchList",
  inheritAttrs: false,
  props: {
    /** The places that match so far, best first; left out while a search runs. */
    items: {
      type: Array as PropType<readonly KozmosPOIResultListItem[]>,
      default: undefined,
    },
    /** What is typed so far. Its letters are marked in each name. */
    query: { type: String, required: true },
    /** How many are drawn, and how many the list always keeps room for. */
    max: { type: Number, default: 3 },
    /** How many stand side by side, in a list wide enough for them. */
    columns: { type: Number as PropType<1 | 2 | 3>, default: 1 },
    /** Names the list for assistive technology. */
    label: { type: String, default: "Matches" },
    /** What a screen reader is told of the matches as they change. */
    countLabel: {
      type: Function as PropType<(count: number) => string>,
      default: searchMatchesCountLabel,
    },
    /** What is said when nothing matches, and what to do about it. */
    noMatchLabel: {
      type: Function as PropType<(query: string) => string>,
      default: searchMatchesNoneLabel,
    },
    noMatchHint: { type: String, default: "Try fewer letters." },
    /** The words for a walk shown as a band: KozmosPOIResultCard's. */
    travelTimeBandLabels: {
      type: Object as PropType<Partial<Record<TravelTimeBand, string>>>,
      default: undefined,
    },
  },
  emits: { select: (_poiId: string) => true },
  // It takes no content: React's takes no children. `{}` is how the contract
  // reads "no slots" (read-contract.ts); a record type reads untyped.
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  slots: Object as SlotsType<{}>,
  setup(props, { attrs, emit }) {
    const { trackEvent } = useKozmosAnalytics();
    const drawn = computed(() => props.items?.slice(0, props.max) ?? []);
    const select = ({ poi, result }: KozmosPOIResultListItem) => {
      trackEvent("SearchMatchList", "poi_result_selected", {
        poiId: poi.id,
        resultIndex: result.resultIndex,
        featured: result.featured,
      });
      emit("select", poi.id);
    };
    return () => {
      const { class: className, style, ...rest } = attrs;
      const count = drawn.value.length;
      const typed = props.query.trim();
      const none = !!props.items && !count && !!typed;
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "div",
          {
            class: cn(
              searchMatchesClass(props.columns),
              normalizeClass(className),
            ),
            ...styleAttribute(searchMatchesStyle(props.columns), style),
            "aria-busy": !props.items || undefined,
            ...rest,
          },
          [
            h(
              "ul",
              {
                // Safari tells no list of one with no markers.
                role: count ? "list" : "presentation",
                "aria-label": count ? props.label : undefined,
                class: SEARCH_MATCHES_LIST_CLASS,
              },
              [
                ...drawn.value.map((item) =>
                  h(Match, {
                    key: item.poi.id,
                    item,
                    query: typed,
                    bands: props.travelTimeBandLabels,
                    onSelect: select,
                  }),
                ),
                // The room of the matches there are not.
                ...Array.from({ length: props.max - count }, (_, index) =>
                  h("li", { key: `room-${index}`, "aria-hidden": "true" }),
                ),
              ],
            ),
            h(
              "div",
              { role: "status", class: searchMatchesStatusClass(none) },
              none
                ? [
                    h("strong", props.noMatchLabel(typed)),
                    " ",
                    props.noMatchHint,
                  ]
                : count
                  ? props.countLabel(count)
                  : undefined,
            ),
          ],
        ),
      ]);
    };
  },
});
