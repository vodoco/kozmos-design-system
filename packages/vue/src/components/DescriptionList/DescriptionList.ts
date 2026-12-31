import {
  defineComponent,
  h,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  useId,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  cn,
  DESCRIPTION_LIST_ACTION_CLASS,
  DESCRIPTION_LIST_CLASS,
  DESCRIPTION_LIST_CONTENT_CLASS,
  DESCRIPTION_LIST_ITEM_CLASS,
  DESCRIPTION_LIST_LABEL_CLASS,
  DESCRIPTION_LIST_LONG_CLASS,
  DESCRIPTION_LIST_MORE_CLASS,
  DESCRIPTION_LIST_VALUE_CLASS,
  watchDescriptionListWords,
} from "#kozmos-recipes";
import { KozmosButton } from "../Button/Button";
import { drawn } from "../drawn";
import type { KozmosDescriptionListLayout } from "./types";

/**
 * Vue's counterpart of React's DescriptionList: a set of values each under
 * its label, with no field chrome (GAP-221, decision 199), a record's
 * read-only view. A `<dl>`, each `KozmosDescriptionListItem` a `<dt>` and
 * its `<dd>`, so a screen reader hears each label with its value, drawn
 * from the same recipe (`DESCRIPTION_LIST_CLASS`). `layout` is `"stack"`
 * (the default), one under another, or `"row"`, side by side, wrapping.
 */
export const KozmosDescriptionList = defineComponent({
  name: "KozmosDescriptionList",
  inheritAttrs: false,
  props: {
    layout: {
      type: String as PropType<KozmosDescriptionListLayout>,
      default: "stack",
    },
  },
  /** The items, as React's `children`. */
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        "dl",
        {
          "data-layout": props.layout,
          class: cn(DESCRIPTION_LIST_CLASS, normalizeClass(className)),
          ...rest,
        },
        slots.default?.(),
      );
    };
  },
});

/** A value held to its first lines, and the link that shows the rest. */
const DescriptionListWords = defineComponent({
  name: "KozmosDescriptionListWords",
  props: {
    maxLines: { type: Number, required: true },
    readMoreLabel: { type: String, required: true },
    readLessLabel: { type: String, required: true },
  },
  slots: Object as SlotsType<{ default?: () => unknown }>,
  setup(props, { slots }) {
    const id = useId();
    const words = ref<HTMLElement>();
    const expanded = ref(false);
    // Held until it is read, so a long value never shows whole first.
    const runsPast = ref<boolean>();
    let watched: ReturnType<typeof watchDescriptionListWords> | undefined;
    onMounted(() => {
      watched = watchDescriptionListWords(words.value!, (past) => {
        runsPast.value = past;
      });
    });
    onUpdated(() => watched?.measure());
    onBeforeUnmount(() => watched?.stop());
    return () =>
      h("span", { class: DESCRIPTION_LIST_LONG_CLASS }, [
        h(
          "span",
          {
            ref: words,
            id,
            class: DESCRIPTION_LIST_CONTENT_CLASS,
            "data-clamped":
              !expanded.value && runsPast.value !== false ? "" : undefined,
            style: { "--kz-lines": props.maxLines },
          },
          slots.default?.() as VNode[],
        ),
        runsPast.value
          ? h(
              KozmosButton,
              {
                variant: "link",
                class: DESCRIPTION_LIST_MORE_CLASS,
                "aria-controls": id,
                "aria-expanded": expanded.value,
                onClick: () => {
                  expanded.value = !expanded.value;
                },
                type: "button",
              },
              () =>
                expanded.value ? props.readLessLabel : props.readMoreLabel,
            )
          : null,
      ]);
  },
});

/**
 * Vue's counterpart of React's DescriptionListItem: one label and its value,
 * the label 12/16 in the muted foreground over the value 14/20, with no
 * border, fill or field around them. `#label` is the `<dt>`. The value is
 * `#value`, or the default slot where `#value` is not given (tags, words);
 * `:value="true"` and `:value="false"` are a yes and a no, written as
 * `yes-label` and `no-label`, as React's boolean `value` is. `#action` is a
 * part after the value, on its line (a Copy IconButton), read after it.
 * `max-lines` holds a long value to its first lines, with a link under it
 * that shows the rest (GAP-331).
 */
export const KozmosDescriptionListItem = defineComponent({
  name: "KozmosDescriptionListItem",
  inheritAttrs: false,
  props: {
    /**
     * React's `value` when it is a boolean, a yes or a no: a slot carries
     * nodes, not a boolean. Words and parts are the `#value` slot.
     */
    value: { type: Boolean, default: undefined },
    yesLabel: { type: String, default: "Yes" },
    noLabel: { type: String, default: "No" },
    /** The most lines the value shows at first; unset, it shows whole. */
    maxLines: { type: Number, default: undefined },
    readMoreLabel: { type: String, default: "Read more" },
    readLessLabel: { type: String, default: "Read less" },
  },
  slots: Object as SlotsType<{
    /** The label, over the value: its `<dt>`. */
    label: () => VNode[];
    /** The value: words, tags or any other part. */
    value?: () => VNode[];
    /** The value too, where `#value` is not given. */
    default?: () => VNode[];
    /** A part after the value, on its line, part of the `<dd>`. */
    action?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      const action = drawn(slots.action?.());
      const shown = () =>
        props.value === true
          ? props.yesLabel
          : props.value === false
            ? props.noLabel
            : slots.value
              ? slots.value()
              : slots.default?.();
      return h(
        "div",
        {
          class: cn(DESCRIPTION_LIST_ITEM_CLASS, normalizeClass(className)),
          ...rest,
        },
        [
          h("dt", { class: DESCRIPTION_LIST_LABEL_CLASS }, slots.label?.()),
          h("dd", { class: DESCRIPTION_LIST_VALUE_CLASS }, [
            props.maxLines
              ? h(
                  DescriptionListWords,
                  {
                    maxLines: props.maxLines,
                    readMoreLabel: props.readMoreLabel,
                    readLessLabel: props.readLessLabel,
                  },
                  shown,
                )
              : h("span", { class: DESCRIPTION_LIST_CONTENT_CLASS }, shown()),
            action
              ? h("span", { class: DESCRIPTION_LIST_ACTION_CLASS }, action)
              : null,
          ]),
        ],
      );
    };
  },
});
