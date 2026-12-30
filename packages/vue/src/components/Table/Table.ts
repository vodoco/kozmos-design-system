import {
  computed,
  defineComponent,
  h,
  inject,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  watch,
  type ComputedRef,
  type InjectionKey,
  type PropType,
  type Ref,
  type SlotsType,
  type VNode,
} from "vue";
import { ArrowDown, ArrowUp, SwitchVertical01 } from "@kozmos-ds/icons/vue";
import {
  cn,
  defaultTableSelectionAnnouncement,
  scrollHorizontalWithKeyboard,
  TABLE_BODY_CLASS,
  TABLE_CAPTION_CLASS,
  TABLE_CELL_CLASS,
  TABLE_CHECKBOX_WRAPPER_CLASS,
  TABLE_CLASS,
  TABLE_FOOTER_CLASS,
  TABLE_FRAMED_CLASS,
  TABLE_HEAD_CLASS,
  TABLE_HEADER_CLASS,
  TABLE_NUMERIC_CLASS,
  TABLE_ROW_CLASS,
  TABLE_ROW_HIGHLIGHT_CLASS,
  TABLE_SCROLLER_CLASS,
  TABLE_SCROLLER_FRAMED_CLASS,
  TABLE_SORT_BUTTON_CLASS,
  TABLE_SORT_BUTTON_NUMERIC_CLASS,
  TABLE_SORT_BUTTON_SORTED_CLASS,
  TABLE_SORT_ICON_CLASS,
  TABLE_SORT_ICON_UNSORTED_CLASS,
  tableAllSelection,
  tableRowSelection,
  tableSelectAllChecked,
} from "#kozmos-recipes";
import { KozmosCheckbox } from "../Checkbox/Checkbox";
import { useListens } from "../FieldWrapper/fieldModel";
import type {
  KozmosTableDensity,
  KozmosTableRowHighlight,
  KozmosTableSelectionAnnouncement,
  KozmosTableSortDirection,
} from "./types";

/** A selectable Table's selection, for its rows and checkboxes. */
interface TableSelection {
  /** The selected ids, the table's rows' and any it no longer draws. */
  selected: ComputedRef<readonly string[]>;
  /** The ids of the rows the table draws, in the order they mounted. */
  rowIds: Ref<string[]>;
  register: (id: string) => () => void;
  setRowSelected: (id: string, selected: boolean) => void;
  setAllSelected: (selected: boolean) => void;
}
/** Null when the table is not selectable. */
const TABLE_SELECTION: InjectionKey<ComputedRef<TableSelection | null>> =
  Symbol("KozmosTableSelection");
/** The `rowId` of the row a TableRowSelect is drawn in. */
const TABLE_ROW_ID: InjectionKey<() => string | undefined> =
  Symbol("KozmosTableRowId");

/** A part that draws one element, from its recipe and an app's class. */
const section = (name: string, tag: string, recipe: string) =>
  defineComponent({
    name,
    inheritAttrs: false,
    slots: Object as SlotsType<{
      default?: () => VNode[];
    }>,
    setup(_props, { attrs, slots }) {
      return () => {
        const { class: className, ...rest } = attrs;
        return h(
          tag,
          { class: cn(recipe, normalizeClass(className)), ...rest },
          slots.default?.(),
        );
      };
    },
  });

/**
 * Vue's counterpart of React's Table: a `<table>` in a box that scrolls it
 * sideways, a tab stop of its own whose arrows, Home and End scroll it
 * (`scrollHorizontalWithKeyboard`), drawn from the same recipe
 * (`recipes/table.ts`). `framed` draws a 1px border and the control radius
 * round it (decision 159), with the caption inside the frame.
 *
 * `selectable` makes its rows a selection (GAP-171): each KozmosTableRow
 * with a `row-id` is a row of it, a KozmosTableRowSelect in it selects it,
 * and a KozmosTableSelectAll in the header selects them all, mixed while
 * some are. `v-model:selected-ids` is React's `selectedIds` and
 * `onSelectedIdsChange`, the selected ids in the order selected, ids of rows
 * the table no longer draws kept; unbound, the table holds its own from
 * `default-selected-ids`. A polite status says how many are selected, in
 * `selection-announcement`'s words.
 */
export const KozmosTable = defineComponent({
  name: "KozmosTable",
  inheritAttrs: false,
  props: {
    /**
     * How roomy the rows are (GAP-503): `default` pads a cell by 16 above
     * and below its words, `compact` by 8. Left out, the table follows the
     * density it is in, compact in a compact KozmosThemeProvider or
     * KozmosDensityScope, as a button does. On touch a control in it keeps
     * its 44.
     */
    density: {
      type: String as PropType<KozmosTableDensity>,
      default: undefined,
    },
    framed: { type: Boolean, default: false },
    selectable: { type: Boolean, default: false },
    /** The selected rows' `row-id`s, controlled. */
    selectedIds: {
      type: Array as PropType<string[]>,
      default: undefined,
    },
    /** The rows selected at first, uncontrolled. */
    defaultSelectedIds: {
      type: Array as PropType<string[]>,
      default: undefined,
    },
    /** What the status says, given the count selected and the rows drawn. */
    selectionAnnouncement: {
      type: Function as PropType<KozmosTableSelectionAnnouncement>,
      default: defaultTableSelectionAnnouncement,
    },
  },
  emits: {
    /** React's onSelectedIdsChange: every change, as the selected ids. */
    "update:selectedIds": (_ids: string[]) => true,
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const own = ref<string[]>(props.defaultSelectedIds ?? []);
    const selected = computed<readonly string[]>(
      () => props.selectedIds ?? own.value,
    );
    const rowIds = ref<string[]>([]);
    const commit = (next: string[]) => {
      if (props.selectedIds === undefined) own.value = next;
      emit("update:selectedIds", next);
    };
    const selection: TableSelection = {
      selected,
      rowIds,
      register: (id) => {
        if (!rowIds.value.includes(id)) rowIds.value = [...rowIds.value, id];
        return () => {
          rowIds.value = rowIds.value.filter((other) => other !== id);
        };
      },
      setRowSelected: (id, on) => {
        const next = tableRowSelection(selected.value, id, on);
        if (next) commit(next);
      },
      setAllSelected: (on) =>
        commit(tableAllSelection(selected.value, rowIds.value, on)),
    };
    provide(
      TABLE_SELECTION,
      computed(() => (props.selectable ? selection : null)),
    );
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        "div",
        {
          tabindex: 0,
          "data-density": props.density,
          onKeydown: scrollHorizontalWithKeyboard,
          class: cn(
            TABLE_SCROLLER_CLASS,
            props.framed && TABLE_SCROLLER_FRAMED_CLASS,
          ),
        },
        [
          h(
            "table",
            {
              class: cn(
                TABLE_CLASS,
                props.framed && TABLE_FRAMED_CLASS,
                normalizeClass(className),
              ),
              ...rest,
            },
            slots.default?.(),
          ),
          props.selectable
            ? h(
                "span",
                { role: "status", "aria-live": "polite", class: "sr-only" },
                props.selectionAnnouncement(
                  selected.value.length,
                  rowIds.value.length,
                ),
              )
            : null,
        ],
      );
    };
  },
});

/** The header, a `<thead>`: a stroke under its rows. */
export const KozmosTableHeader = section(
  "KozmosTableHeader",
  "thead",
  TABLE_HEADER_CLASS,
);
/** The body, a `<tbody>`: no stroke under its last row. */
export const KozmosTableBody = section(
  "KozmosTableBody",
  "tbody",
  TABLE_BODY_CLASS,
);
/** The footer, a `<tfoot>`, on a muted surface. */
export const KozmosTableFooter = section(
  "KozmosTableFooter",
  "tfoot",
  TABLE_FOOTER_CLASS,
);
/** The caption, under the table, in muted words. */
export const KozmosTableCaption = section(
  "KozmosTableCaption",
  "caption",
  TABLE_CAPTION_CLASS,
);

/**
 * A row, a `<tr>`. `highlight="new"` tints a row just added and fades it
 * (GAP-276), drawn by the stylesheet. In a `selectable` Table, `row-id` makes
 * it a row of the selection (GAP-171): counted by KozmosTableSelectAll,
 * selected by the KozmosTableRowSelect in it, and `data-state="selected"`
 * while it is selected, over an app's own `data-state`, as React's.
 */
export const KozmosTableRow = defineComponent({
  name: "KozmosTableRow",
  inheritAttrs: false,
  props: {
    highlight: {
      type: String as PropType<KozmosTableRowHighlight>,
      default: undefined,
    },
    rowId: { type: String, default: undefined },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const selection = inject(TABLE_SELECTION, null);
    provide(TABLE_ROW_ID, () => props.rowId);
    // Registered once mounted, as React's layout effect registers it: a
    // server render counts no rows.
    let unregister: (() => void) | undefined;
    const sync = () => {
      unregister?.();
      unregister = undefined;
      const held = selection?.value;
      if (held && props.rowId !== undefined)
        unregister = held.register(props.rowId);
    };
    onMounted(() => {
      sync();
      watch([() => props.rowId, () => selection?.value], sync);
    });
    onBeforeUnmount(() => unregister?.());
    return () => {
      const { class: className, ...rest } = attrs;
      const held = selection?.value;
      const state =
        held && props.rowId !== undefined
          ? {
              "data-state": held.selected.value.includes(props.rowId)
                ? "selected"
                : undefined,
            }
          : {};
      return h(
        "tr",
        {
          "data-highlight": props.highlight,
          class: cn(
            TABLE_ROW_CLASS,
            props.highlight && TABLE_ROW_HIGHLIGHT_CLASS,
            normalizeClass(className),
          ),
          ...rest,
          ...state,
        },
        slots.default?.(),
      );
    };
  },
});

const sortIcons = {
  ascending: ArrowUp,
  descending: ArrowDown,
  none: SwitchVertical01,
} as const;

/**
 * A header cell, a `<th>`. `numeric` aligns it to the end in tabular
 * figures (GAP-037); give the column's cells `numeric` too. Listened to with
 * `@sort`, it sorts its column: its words become a button that emits
 * `sort`, with an arrow for `sort-direction` and `aria-sort` on the cell,
 * as React's with `onSort`. Sorting the rows is the app's.
 */
export const KozmosTableHead = defineComponent({
  name: "KozmosTableHead",
  inheritAttrs: false,
  props: {
    numeric: { type: Boolean, default: false },
    /** How the column is sorted: `"none"` while sortable and not sorted. */
    sortDirection: {
      type: String as PropType<KozmosTableSortDirection>,
      default: undefined,
    },
  },
  emits: {
    /** React's onSort: the header's button was pressed. */
    sort: () => true,
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const listens = useListens("onSort");
    return () => {
      const { class: className, ...rest } = attrs;
      const sortable = listens();
      const direction = props.sortDirection ?? "none";
      return h(
        "th",
        {
          "aria-sort": sortable ? direction : undefined,
          class: cn(
            TABLE_HEAD_CLASS,
            props.numeric && TABLE_NUMERIC_CLASS,
            normalizeClass(className),
          ),
          ...rest,
        },
        sortable
          ? [
              h(
                "button",
                {
                  type: "button",
                  onClick: () => emit("sort"),
                  class: cn(
                    TABLE_SORT_BUTTON_CLASS,
                    props.numeric && TABLE_SORT_BUTTON_NUMERIC_CLASS,
                    direction !== "none" && TABLE_SORT_BUTTON_SORTED_CLASS,
                  ),
                },
                [
                  slots.default?.(),
                  h(sortIcons[direction], {
                    "aria-hidden": "true",
                    "data-sort-icon": direction,
                    class: cn(
                      TABLE_SORT_ICON_CLASS,
                      direction === "none" && TABLE_SORT_ICON_UNSORTED_CLASS,
                    ),
                  }),
                ],
              ),
            ]
          : slots.default?.(),
      );
    };
  },
});

/** A cell, a `<td>`. `numeric` aligns it to the end in tabular figures. */
export const KozmosTableCell = defineComponent({
  name: "KozmosTableCell",
  inheritAttrs: false,
  props: {
    numeric: { type: Boolean, default: false },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        "td",
        {
          class: cn(
            TABLE_CELL_CLASS,
            props.numeric && TABLE_NUMERIC_CLASS,
            normalizeClass(className),
          ),
          ...rest,
        },
        slots.default?.(),
      );
    };
  },
});

/**
 * The checkbox a selection part draws: a KozmosCheckbox in the cell's
 * wrapper, named by `label`. As React's, the part takes only `label`,
 * `className` and `disabled`, and Vue's own spelling of a class, `class`,
 * which joins `class-name` on the box: an app's other attributes and
 * listeners reach nothing, as React's types take none and its part passes
 * none on.
 */
const selectionBox = (
  label: string,
  className: string | undefined,
  disabled: boolean | undefined,
  checked: boolean | "indeterminate",
  change: (next: boolean) => void,
) =>
  h(KozmosCheckbox, {
    "aria-label": label,
    checked,
    disabled,
    // A mixed box a click checks: Reka, as Radix, reports true (decision 188).
    "onUpdate:checked": (next: boolean | "indeterminate") =>
      change(next === true),
    class: className,
    wrapperClassName: TABLE_CHECKBOX_WRAPPER_CLASS,
  });

/**
 * The header's checkbox in a `selectable` Table (GAP-171): checked when
 * every row drawn is selected, mixed when some are, disabled with no rows;
 * a press selects them all, or, checked, clears them. Put it in a
 * KozmosTableHead. It draws nothing outside a selectable Table.
 */
export const KozmosTableSelectAll = defineComponent({
  name: "KozmosTableSelectAll",
  inheritAttrs: false,
  props: {
    /** Its name: "Select all rows" by default. */
    label: { type: String, default: "Select all rows" },
    className: { type: String, default: undefined },
    disabled: { type: Boolean, default: undefined },
  },
  // React's part takes no node.
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  slots: Object as SlotsType<{}>,
  setup(props, { attrs }) {
    const selection = inject(TABLE_SELECTION, null);
    return () => {
      const held = selection?.value;
      if (!held) return null;
      return selectionBox(
        props.label,
        cn(props.className, normalizeClass(attrs.class)) || undefined,
        props.disabled || held.rowIds.value.length === 0,
        tableSelectAllChecked(held.selected.value, held.rowIds.value),
        held.setAllSelected,
      );
    };
  },
});

/**
 * A row's checkbox in a `selectable` Table (GAP-171), in a KozmosTableCell
 * of a KozmosTableRow with a `row-id`: it selects the row, by pointer and by
 * Space. `label` says which row ("Select Ada Lovelace"); "Select row" by
 * default. It draws nothing outside a selectable Table's row with an id.
 */
export const KozmosTableRowSelect = defineComponent({
  name: "KozmosTableRowSelect",
  inheritAttrs: false,
  props: {
    label: { type: String, default: "Select row" },
    className: { type: String, default: undefined },
    disabled: { type: Boolean, default: undefined },
  },
  // React's part takes no node.
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  slots: Object as SlotsType<{}>,
  setup(props, { attrs }) {
    const selection = inject(TABLE_SELECTION, null);
    const rowId = inject(TABLE_ROW_ID, () => undefined);
    return () => {
      const held = selection?.value;
      const id = rowId();
      if (!held || id === undefined) return null;
      return selectionBox(
        props.label,
        cn(props.className, normalizeClass(attrs.class)) || undefined,
        props.disabled,
        held.selected.value.includes(id),
        (next) => held.setRowSelected(id, next),
      );
    };
  },
});
