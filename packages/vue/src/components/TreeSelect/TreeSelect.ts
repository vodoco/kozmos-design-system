import {
  computed,
  defineComponent,
  h,
  normalizeClass,
  onBeforeUnmount,
  ref,
  shallowRef,
  useId,
  watch,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { useDirection } from "reka-ui";
import { Check, ChevronDown } from "@kozmos-ds/icons/vue";
import {
  cn,
  findTreeItem,
  mergeAriaIds,
  openTreeSelect,
  opensTreeSelect,
  SELECT_ICON_CLASS,
  SELECT_ITEM_CHECK_SLOT_CLASS,
  SELECT_TRIGGER_CLASS,
  SELECT_TRIGGER_ERROR_CLASS,
  TREE_SELECT_CHECK_CLASS,
  TREE_SELECT_COLLISION_PADDING,
  TREE_SELECT_NATIVE_CLASS,
  TREE_SELECT_PANEL_CLASS,
  TREE_SELECT_PANEL_STYLE,
  TREE_SELECT_PATH_CLASS,
  TREE_SELECT_READ_ONLY_CLASS,
  TREE_SELECT_ROOM_STYLE,
  TREE_SELECT_ROW_END_CLASS,
  TREE_SELECT_SEPARATOR,
  treeAncestorIds,
  treeSelectChooses,
  treeSelectPath,
  treeSelectPathDir,
  treeSelectRows,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { KozmosFieldWrapper } from "../FieldWrapper/FieldWrapper";
import {
  KozmosPopover,
  KozmosPopoverContent,
  KozmosPopoverTrigger,
} from "../Popover/Popover";
import { callAll } from "../shared/listeners";
import { KozmosTree } from "../Tree/Tree";
import type { KozmosTreeItem } from "../Tree/types";

/** A row's end: the item's meta, then the check, or its place. */
const rowEnd =
  (meta: KozmosTreeItem["meta"]): KozmosTreeItem["meta"] =>
  (context) =>
    h("span", { class: TREE_SELECT_ROW_END_CLASS }, [
      typeof meta === "function" ? meta(context) : meta,
      h(
        "span",
        {
          "data-slot": "tree-select-check",
          class: SELECT_ITEM_CHECK_SLOT_CLASS,
        },
        context.selected
          ? [
              h(Check, {
                "aria-hidden": "true",
                class: TREE_SELECT_CHECK_CLASS,
              }),
            ]
          : [],
      ),
    ]);

/**
 * Vue's counterpart of React's TreeSelect (GAP-322), from the same recipe
 * (`recipes/tree-select.ts`): Select's field, showing the path to the choice,
 * and a KozmosTree in the panel it opens. It opens at the choice, with its
 * branch open; the arrows move through the rows, right and left open and
 * close a branch, letters find a row, Enter chooses and Escape closes, with
 * focus back on the field.
 *
 * `v-model` is React's `value` and `onValueChange`, emitted with the id and
 * the item; `v-model:open` whether the list is open. Unbound, each is the
 * field's own, from `default-value` and `default-open`. Every other attribute
 * and listener reaches the field; `wrapper-class-name` reaches what is round
 * it.
 */
export const KozmosTreeSelect = defineComponent({
  name: "KozmosTreeSelect",
  inheritAttrs: false,
  props: {
    /** The tree, as KozmosTree's `data`. A row's icon is drawn when the item has one. */
    data: { type: Array as PropType<KozmosTreeItem[]>, required: true },
    /** The chosen item's `id`, or `""` for none: React's `value`. */
    modelValue: { type: String, default: undefined },
    defaultValue: { type: String, default: "" },
    /**
     * Only a row with no rows under it can be chosen: a press on a parent
     * opens and closes it.
     */
    leavesOnly: { type: Boolean, default: false },
    /** Shown while nothing is chosen. */
    placeholder: { type: String, default: "Select option" },
    label: { type: String, default: undefined },
    // String first: "" is an error with no words, as React's `error=""` is.
    error: {
      type: [String, Boolean] as PropType<boolean | string>,
      default: undefined,
    },
    required: { type: Boolean, default: undefined },
    /** The choice can be read and not changed: the list does not open. */
    readOnly: { type: Boolean, default: false },
    disabled: { type: Boolean, default: undefined },
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: false },
    /** The name the choice is sent under with its form. */
    name: { type: String, default: undefined },
    form: { type: String, default: undefined },
    wrapperClassName: { type: String, default: undefined },
  },
  emits: {
    /** React's onValueChange: the row chosen, its id and the item. */
    "update:modelValue": (_value: string, _item: KozmosTreeItem) => true,
    /** React's onOpenChange: the list asks to open or to close. */
    "update:open": (_open: boolean) => true,
  },
  slots: Object as SlotsType<{
    /** Supporting guidance under the label, as React's `description`. */
    description?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const { trackEvent } = useKozmosAnalytics();
    const ownId = useId();
    const treeId = `${ownId}-tree`;
    const errorId = `${ownId}-error`;
    const descriptionId = `${ownId}-description`;
    const dir = useDirection();
    const field = shallowRef<HTMLButtonElement | null>(null);
    const held = ref(props.defaultValue);
    const chosen = computed(() => props.modelValue ?? held.value);
    const path = computed(() => treeSelectPath(props.data, chosen.value));
    const rows = computed(() => treeSelectRows(props.data, rowEnd));
    const locked = computed(() => Boolean(props.disabled || props.readOnly));
    const opened = ref(props.defaultOpen);
    // Made disabled or read-only, it closes, and stays closed when it is free.
    watch(
      locked,
      (now) => {
        if (now) opened.value = false;
      },
      { flush: "sync", immediate: true },
    );
    const open = computed(() => !locked.value && (props.open ?? opened.value));
    const setOpen = (next: boolean) => {
      if (locked.value) return;
      opened.value = next;
      emit("update:open", next);
    };
    let settle: (() => void) | undefined;
    watch(open, (now) => {
      if (!now) settle?.();
    });
    onBeforeUnmount(() => settle?.());
    const choose = (chosenId: string) => {
      const item = findTreeItem(props.data, chosenId);
      if (!item || !treeSelectChooses(item, props.leavesOnly)) return;
      // The choice it has already is no change, as Select's is none.
      if (item.id !== chosen.value) {
        held.value = item.id;
        trackEvent("TreeSelect", "option_selected", { value: item.id });
        emit("update:modelValue", item.id, item);
      }
      setOpen(false);
    };

    return () => {
      const {
        class: className,
        id,
        "aria-label": ariaLabel,
        "aria-describedby": callerDescribedBy,
        "aria-invalid": callerInvalid,
        onKeydown,
        ...rest
      } = attrs as Record<string, unknown> & {
        id?: string;
        "aria-label"?: string;
        "aria-describedby"?: string;
      };
      const fieldId = id ?? ownId;
      const direction = dir.value;
      const words = path.value;
      const button = () =>
        h(
          "button",
          {
            ref: field,
            id: fieldId,
            ...rest,
            type: "button",
            role: "combobox",
            disabled: props.disabled,
            "aria-label": ariaLabel,
            "aria-required": props.required || undefined,
            "aria-readonly": props.readOnly || undefined,
            "aria-invalid": !!props.error || callerInvalid,
            "aria-describedby": mergeAriaIds(
              callerDescribedBy,
              slots.description ? descriptionId : undefined,
              typeof props.error === "string" && props.error
                ? errorId
                : undefined,
            ),
            "data-placeholder": words.length ? undefined : "",
            class: cn(
              SELECT_TRIGGER_CLASS,
              props.readOnly && !props.disabled && TREE_SELECT_READ_ONLY_CLASS,
              !!props.error && SELECT_TRIGGER_ERROR_CLASS,
              normalizeClass(className),
            ),
            onKeydown: (event: KeyboardEvent) => {
              callAll(onKeydown, event);
              if (event.defaultPrevented || !opensTreeSelect(event.key)) return;
              event.preventDefault();
              setOpen(true);
            },
          },
          [
            words.length
              ? h("bdi", { dir: direction, style: TREE_SELECT_ROOM_STYLE }, [
                  h(
                    "bdi",
                    {
                      dir: treeSelectPathDir(direction),
                      class: TREE_SELECT_PATH_CLASS,
                    },
                    [
                      h(
                        "bdi",
                        { dir: direction },
                        words.flatMap((name, index) => [
                          ...(index > 0
                            ? [
                                " ",
                                h(
                                  "span",
                                  { "aria-hidden": "true" },
                                  TREE_SELECT_SEPARATOR,
                                ),
                                " ",
                              ]
                            : []),
                          h("bdi", name),
                        ]),
                      ),
                    ],
                  ),
                ])
              : h("span", props.placeholder),
            h(ChevronDown, {
              "aria-hidden": "true",
              class: SELECT_ICON_CLASS,
            }),
          ],
        );
      return h(
        KozmosFieldWrapper,
        {
          class: props.wrapperClassName,
          descriptionId,
          error: props.error,
          errorId,
          inputId: fieldId,
          label: props.label,
          required: props.required,
        },
        {
          ...(slots.description ? { description: slots.description } : {}),
          default: () => [
            // Modal, as Select's list is.
            h(
              KozmosPopover,
              { open: open.value, "onUpdate:open": setOpen, modal: true },
              () => [
                h(
                  KozmosPopoverTrigger,
                  {
                    asChild: true,
                    id: fieldId,
                    "aria-haspopup": "tree",
                    "aria-controls": open.value ? treeId : undefined,
                  },
                  () => [button()],
                ),
                h(
                  KozmosPopoverContent,
                  {
                    role: "presentation",
                    class: TREE_SELECT_PANEL_CLASS,
                    align: "start",
                    collisionPadding: TREE_SELECT_COLLISION_PADDING,
                    style: TREE_SELECT_PANEL_STYLE,
                    onOpenAutoFocus: (event: Event) => {
                      event.preventDefault();
                      settle?.();
                      settle = openTreeSelect(
                        event.currentTarget as HTMLElement,
                      );
                    },
                  },
                  () =>
                    h(KozmosTree, {
                      id: treeId,
                      ariaLabel: props.label ?? ariaLabel ?? props.placeholder,
                      data: rows.value,
                      density: "compact",
                      activationMode: props.leavesOnly
                        ? "select-toggle"
                        : "select",
                      // The tab stop it starts with, and the choice it shows.
                      defaultSelectedId: chosen.value || undefined,
                      selectedId: chosen.value,
                      defaultExpandedIds: treeAncestorIds(
                        props.data,
                        chosen.value,
                      ),
                      onSelectionChange: (item: KozmosTreeItem) =>
                        choose(item.id),
                    }),
                ),
              ],
            ),
            props.name
              ? h(
                  "select",
                  {
                    "aria-hidden": "true",
                    tabindex: -1,
                    name: props.name,
                    form: props.form,
                    required: props.required,
                    disabled: props.disabled,
                    class: TREE_SELECT_NATIVE_CLASS,
                    onFocus: () => field.value?.focus(),
                  },
                  [
                    h(
                      "option",
                      { value: words.length ? chosen.value : "" },
                      words.join(" "),
                    ),
                  ],
                )
              : null,
          ],
        },
      );
    };
  },
});
