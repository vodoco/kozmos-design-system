import { AlertCircle, Check } from "@kozmos-ds/icons/vue";
import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  cn,
  LIST_ITEM_CLASS,
  LIST_ITEM_SELECTED_CLASS,
  LIST_ITEM_SLOTTED_CLASS,
  LIST_ITEM_STATUS_CLASS,
  LIST_ITEM_STATUS_CHECK_CLASS,
  LIST_ITEM_STATUS_DOT_CLASS,
  LIST_ITEM_STATUS_ARC_CLASS,
  LIST_ITEM_STATUS_ALERT_CLASS,
  LIST_ITEM_STATUS_DASH_CLASS,
  LIST_ITEM_STATUS_GLYPH_SIZE,
  LIST_ITEM_STATUS_LABELS,
  listParts,
  LIST_ITEM_BODY_CLASS,
  LIST_ITEM_DESCRIPTION_CLASS,
  LIST_ITEM_HEADING_CLASS,
  LIST_ITEM_LEADING_CLASS,
  LIST_ITEM_META_CLASS,
  LIST_ITEM_TITLE_ADDON_CLASS,
  LIST_ITEM_TITLE_CLASS,
  LIST_ITEM_TRAILING_CLASS,
} from "#kozmos-recipes";
import { drawn } from "../drawn";
import { spinnerArc } from "../Spinner/SpinnerArc";
import type {
  KozmosListDensity,
  KozmosListItemStatusValue,
  KozmosListMarker,
} from "./types";

/**
 * Vue's counterpart of React's List: a `<ul>` of rows with a line between
 * each, drawn from the same recipe (`listParts`). `density` sets every row's
 * height and inset: `default` 48, `compact` 40. Its rows are
 * `KozmosListItem`s in the default slot.
 *
 * `marker` makes it a list of words in place of rows (GAP-502): `number`, an
 * `<ol>` that counts from `start`, or `bullet`. Its numbers and bullets are
 * the list's own, so a screen reader hears a list of so many.
 */
export const KozmosList = defineComponent({
  name: "KozmosList",
  inheritAttrs: false,
  props: {
    density: {
      type: String as PropType<KozmosListDensity>,
      default: "default",
    },
    /** A list of words, numbered or bulleted, in place of a list of rows. */
    marker: {
      type: String as PropType<KozmosListMarker>,
      default: undefined,
    },
    /** The first item's number, with `marker="number"`: 1 unless given. */
    start: { type: Number, default: undefined },
  },
  /** The rows, or the items, as React's `children`. */
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      const { tag, classes, attributes } = listParts(
        props.marker,
        props.density,
        props.start,
      );
      return h(
        tag,
        {
          ...attributes,
          class: cn(classes, normalizeClass(className)),
          ...rest,
        },
        slots.default?.(),
      );
    };
  },
});

/**
 * Vue's counterpart of React's ListItem: one `<li>` row. Given any of its
 * slots (GAP-195, decision 135) — `#leading`, `#title`, `#titleAddon`,
 * `#description`, `#meta`, `#trailing` — the row is drawn as React's is: a
 * mark at the start, read first; a title with something beside it; a
 * description and a meta line under it, then the default slot; and one
 * control at the end. Given none, the row is its default slot, as it always
 * was. A slot that draws nothing (all `v-if`'d away) is no slot, as React's
 * null prop is none. `selected` tints the row (it is drawn only: the row's
 * control says it is checked).
 */
export const KozmosListItem = defineComponent({
  name: "KozmosListItem",
  inheritAttrs: false,
  props: {
    selected: { type: Boolean, default: undefined },
  },
  slots: Object as SlotsType<{
    /** At the start, centred on the title's line: a ListItemStatus, an icon. */
    leading?: () => VNode[];
    /** The row's name, 14 medium in the foreground colour. */
    title?: () => VNode[];
    /** Beside the title, on its line: a role Tag, an info IconButton. */
    titleAddon?: () => VNode[];
    /** Under the title, 14 in the muted colour. */
    description?: () => VNode[];
    /** Under the description, 12 in the muted colour: a duration, a date. */
    meta?: () => VNode[];
    /** At the end, centred on the row: the row's one control. */
    trailing?: () => VNode[];
    /** The row's content, as React's `children`. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      const leading = drawn(slots.leading?.());
      const title = drawn(slots.title?.());
      const titleAddon = drawn(slots.titleAddon?.());
      const description = drawn(slots.description?.());
      const meta = drawn(slots.meta?.());
      const trailing = drawn(slots.trailing?.());
      const children = slots.default?.();
      const slotted = !!(
        leading ||
        title ||
        titleAddon ||
        description ||
        meta ||
        trailing
      );
      return h(
        "li",
        {
          "data-selected": props.selected ? "" : undefined,
          class: cn(
            LIST_ITEM_CLASS,
            slotted && LIST_ITEM_SLOTTED_CLASS,
            props.selected && LIST_ITEM_SELECTED_CLASS,
            normalizeClass(className),
          ),
          ...rest,
        },
        slotted
          ? [
              leading
                ? h(
                    "span",
                    { class: LIST_ITEM_LEADING_CLASS, "data-slot": "leading" },
                    leading,
                  )
                : null,
              h("div", { class: LIST_ITEM_BODY_CLASS }, [
                title || titleAddon
                  ? h("div", { class: LIST_ITEM_HEADING_CLASS }, [
                      title
                        ? h(
                            "span",
                            {
                              class: LIST_ITEM_TITLE_CLASS,
                              "data-slot": "title",
                            },
                            title,
                          )
                        : null,
                      titleAddon
                        ? h(
                            "span",
                            {
                              class: LIST_ITEM_TITLE_ADDON_CLASS,
                              "data-slot": "title-addon",
                            },
                            titleAddon,
                          )
                        : null,
                    ])
                  : null,
                description
                  ? h(
                      "div",
                      {
                        class: LIST_ITEM_DESCRIPTION_CLASS,
                        "data-slot": "description",
                      },
                      description,
                    )
                  : null,
                meta
                  ? h(
                      "div",
                      { class: LIST_ITEM_META_CLASS, "data-slot": "meta" },
                      meta,
                    )
                  : null,
                children,
              ]),
              trailing
                ? h(
                    "div",
                    {
                      class: LIST_ITEM_TRAILING_CLASS,
                      "data-slot": "trailing",
                    },
                    trailing,
                  )
                : null,
            ]
          : children,
      );
    };
  },
});

/** The mark each status draws, hidden from assistive technology. */
function statusGlyph(status: KozmosListItemStatusValue): VNode | null {
  switch (status) {
    case "done":
      return h(Check, {
        "aria-hidden": "true",
        class: LIST_ITEM_STATUS_CHECK_CLASS,
      });
    case "inProgress":
      return h("span", {
        "aria-hidden": "true",
        class: LIST_ITEM_STATUS_DOT_CLASS,
      });
    case "running":
      // Spinner's own arc: it turns, and rests under reduced motion, as
      // every Kozmos spinner does.
      return spinnerArc({
        className: LIST_ITEM_STATUS_ARC_CLASS,
        size: LIST_ITEM_STATUS_GLYPH_SIZE,
      });
    case "failed":
      return h(AlertCircle, {
        "aria-hidden": "true",
        class: LIST_ITEM_STATUS_ALERT_CLASS,
      });
    case "skipped":
      return h("span", {
        "aria-hidden": "true",
        class: LIST_ITEM_STATUS_DASH_CLASS,
      });
    default:
      return null;
  }
}

/**
 * Vue's counterpart of React's ListItemStatus: a step's status mark, for
 * KozmosListItem's `#leading`. Done is the theme fill with a check; in
 * progress a theme ring around a dot; running the theme's turning arc (its
 * row's title semibold); failed the danger alert circle; skipped a ring in
 * the muted line colour with a dash; not started that ring alone
 * (decision 244). The mark is drawn only; its words are read, first in the
 * row, so a screen reader hears the status with the name: English by
 * default ("Not started", "In progress", "Running", "Done", "Failed",
 * "Skipped"), or `label`.
 */
export const KozmosListItemStatus = defineComponent({
  name: "KozmosListItemStatus",
  inheritAttrs: false,
  props: {
    status: {
      type: String as PropType<KozmosListItemStatusValue>,
      required: true,
    },
    label: { type: String, default: undefined },
  },
  slots: Object as SlotsType<Record<never, never>>,
  setup(props, { attrs }) {
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        "span",
        {
          "data-status": props.status,
          class: cn(LIST_ITEM_STATUS_CLASS, normalizeClass(className)),
          ...rest,
        },
        [
          statusGlyph(props.status),
          h(
            "span",
            { class: "sr-only" },
            props.label ?? LIST_ITEM_STATUS_LABELS[props.status],
          ),
        ],
      );
    };
  },
});
