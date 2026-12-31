import {
  defineComponent,
  h,
  nextTick,
  onUpdated,
  shallowRef,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { Plus, Trash01 } from "@kozmos-ds/icons/vue";
import {
  convertKeyValue,
  hasInvalidJson,
  KEY_VALUE_TYPE_LABELS,
  KEY_VALUE_TYPES,
  newId,
  newKeyValueRow,
} from "#kozmos-dashboard-recipes";
import { KozmosButton } from "../../components/Button/Button";
import { KozmosIconButton } from "../../components/IconButton/IconButton";
import { KozmosInput } from "../../components/Input/Input";
import { KozmosNumberInput } from "../../components/NumberInput/NumberInput";
import {
  KozmosSelect,
  KozmosSelectContent,
  KozmosSelectItem,
  KozmosSelectTrigger,
  KozmosSelectValue,
} from "../../components/Select/Select";
import { KozmosSwitch } from "../../components/Switch/Switch";
import type { KozmosKeyValueRow, KozmosKeyValueType } from "./types";

type Drawn = { $el?: unknown } | null;
const elementOf = (drawn: Drawn | undefined) =>
  drawn?.$el instanceof HTMLElement ? drawn.$el : undefined;

/**
 * Vue's counterpart of React's KeyValueList, a key–value list (CLOUD-UI-004,
 * decision 178): one list of repeatable rows, each a name, a type (Text,
 * JSON, Number or Boolean), a value drawn for its type (a text field, a
 * number field, a switch) and a delete button, with "Add field" at its end.
 * Every control is named for its row ("Field 2 name"). Adding puts focus in
 * the new row's name; deleting puts it in the next row's name, or on the add
 * button after the last.
 *
 * `v-model` is every row, as React's `value` and `onValueChange`; without
 * one the list holds its own, from `default-value`. A row's `mixed` marks a
 * value that differs across a multi-selection (GAP-153), and
 * `on-reset-mixed`, as React's `onResetMixed`, gives each row that was its
 * way back, by its id: a function per row, not an event.
 *
 * A Dashboard module (decision 183): import it from
 * `@kozmos-ds/vue/dashboard`, with `@kozmos-ds/styles/dashboard.css` after
 * the package's style.css.
 */
export const KozmosKeyValueList = defineComponent({
  name: "KozmosKeyValueList",
  inheritAttrs: false,
  props: {
    /** The rows, `v-model`: React's `value`. */
    modelValue: {
      type: Array as PropType<KozmosKeyValueRow[]>,
      default: undefined,
    },
    /** The rows a list that holds its own starts with. Default none. */
    defaultValue: {
      type: Array as PropType<KozmosKeyValueRow[]>,
      default: () => [],
    },
    /** A new row's id. Default a unique string. */
    createId: { type: Function as PropType<() => string>, default: newId },
    /** The add button's words. */
    addLabel: { type: String, default: "Add field" },
    /** A row's name, each control named after it. Default `Field <n>`. */
    rowLabel: {
      type: Function as PropType<(index: number) => string>,
      default: (index: number) => `Field ${index + 1}`,
    },
    /** A row's delete button's name. Default `Remove <row>`. */
    removeLabel: {
      type: Function as PropType<(row: string) => string>,
      default: (row: string) => `Remove ${row}`,
    },
    /** The types' words. Defaults "Text", "JSON", "Number", "Boolean". */
    typeLabels: {
      type: Object as PropType<Partial<Record<KozmosKeyValueType, string>>>,
      default: undefined,
    },
    /** Said under a JSON value that does not parse. */
    invalidJsonLabel: { type: String, default: "Not valid JSON." },
    mixedLabel: { type: String, default: "Multiple values" },
    /** Per row id, going back to its several values: give it for one that was. */
    onResetMixed: {
      type: Object as PropType<Record<string, () => void>>,
      default: () => ({}),
    },
    disabled: { type: Boolean, default: undefined },
  },
  emits: {
    /** Every row after each add, edit and delete: React's onValueChange. */
    "update:modelValue": (_rows: KozmosKeyValueRow[]) => true,
  },
  slots: Object as SlotsType<{
    /** Taken and not drawn: React's list draws its rows there. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit }) {
    const held = shallowRef(props.defaultValue);
    const rows = () => props.modelValue ?? held.value;
    const names = new Map<string, Drawn>();
    let add: Drawn = null;

    // Where focus goes once the rows have drawn: a row's name, or the add
    // button (null). A product that commits the new row a tick later draws
    // it later: the pending focus waits for the row's name to exist.
    let pending: string | null | undefined;
    const settle = () => {
      if (pending === undefined) return;
      const target =
        pending === null
          ? elementOf(add)
          : // The Input's own element is the field round it.
            elementOf(names.get(pending))?.querySelector("input");
      if (!target) return;
      pending = undefined;
      target.focus();
    };
    onUpdated(settle);

    const change = (next: KozmosKeyValueRow[]) => {
      if (props.modelValue === undefined) held.value = next;
      emit("update:modelValue", next);
    };
    const edit = (id: string, patch: Partial<KozmosKeyValueRow>) =>
      change(rows().map((row) => (row.id === id ? { ...row, ...patch } : row)));
    const changeAndFocus = (
      next: KozmosKeyValueRow[],
      focus: string | null,
    ) => {
      pending = focus;
      change(next);
      void nextTick(settle);
    };

    /** A row's value, drawn for its type. */
    const valueOf = (row: KozmosKeyValueRow, label: string) => {
      const mixed = row.mixed ?? false;
      const shared = {
        "aria-label": `${label} value`,
        disabled: props.disabled,
      };
      if (row.type === "boolean")
        return h(KozmosSwitch, {
          ...shared,
          // A switch has no third state: a mixed one says so, beside the
          // track, as the switch's description.
          description: mixed ? props.mixedLabel : undefined,
          checked: row.value === true,
          "onUpdate:checked": (value: boolean) =>
            edit(row.id, { value, mixed: false }),
        });
      const field = {
        ...shared,
        mixed,
        mixedLabel: props.mixedLabel,
        onResetMixed: props.onResetMixed[row.id],
      };
      if (row.type === "number")
        return h(KozmosNumberInput, {
          ...field,
          // Any decimal is a value: the default step of 1 would make 2.5
          // invalid and block the form's submit. Core's steppers call
          // stepUp(), which a step of "any" refuses, so the field draws
          // none rather than two dead buttons.
          step: "any",
          showSteppers: false,
          modelValue: typeof row.value === "number" ? row.value : "",
          "onUpdate:modelValue": (value: number | null) =>
            edit(row.id, { value, mixed: false }),
        });
      return h(KozmosInput, {
        ...field,
        modelValue: typeof row.value === "string" ? row.value : "",
        error: hasInvalidJson(row) ? props.invalidJsonLabel : undefined,
        "onUpdate:modelValue": (value: string) =>
          edit(row.id, { value, mixed: false }),
      });
    };

    return () => {
      const { class: className, ...rest } = attrs;
      const { disabled } = props;
      return h(
        "div",
        { class: ["kozmos-key-value-list", className], ...rest },
        [
          rows().map((row, index) => {
            const label = props.rowLabel(index);
            return h(
              "div",
              {
                key: row.id,
                role: "group",
                "aria-label": label,
                class: "kozmos-key-value-row",
              },
              [
                h(KozmosInput, {
                  ref: (drawn: unknown) => {
                    if (drawn) names.set(row.id, drawn as Drawn);
                    else names.delete(row.id);
                  },
                  "aria-label": `${label} name`,
                  modelValue: row.name,
                  disabled,
                  "onUpdate:modelValue": (name: string) =>
                    edit(row.id, { name }),
                }),
                h(
                  KozmosSelect,
                  {
                    modelValue: row.type,
                    disabled,
                    "onUpdate:modelValue": (type: string) => {
                      const next = type as KozmosKeyValueType;
                      edit(row.id, {
                        type: next,
                        value: convertKeyValue(row.value, next),
                      });
                    },
                  },
                  () => [
                    h(
                      KozmosSelectTrigger,
                      { "aria-label": `${label} type` },
                      () => h(KozmosSelectValue),
                    ),
                    h(KozmosSelectContent, null, () =>
                      KEY_VALUE_TYPES.map((type) =>
                        h(
                          KozmosSelectItem,
                          { key: type, value: type },
                          () =>
                            props.typeLabels?.[type] ??
                            KEY_VALUE_TYPE_LABELS[type],
                        ),
                      ),
                    ),
                  ],
                ),
                // The value and the delete button are placed by class: a
                // Select inside a <form> adds a hidden native select to the
                // row, so the children's order is not the layout's.
                h(
                  "div",
                  {
                    class: [
                      "kozmos-key-value-value",
                      row.type === "boolean" &&
                        "kozmos-key-value-value-boolean",
                    ],
                  },
                  [valueOf(row, label)],
                ),
                h(
                  KozmosIconButton,
                  {
                    emotion: "danger",
                    class: "kozmos-key-value-remove",
                    "aria-label": props.removeLabel(label),
                    disabled,
                    onClick: () => {
                      const now = rows();
                      const at = now.findIndex((other) => other.id === row.id);
                      changeAndFocus(
                        now.filter((other) => other.id !== row.id),
                        now[at + 1]?.id ?? null,
                      );
                    },
                  },
                  () => h(Trash01, { "aria-hidden": "true" }),
                ),
              ],
            );
          }),
          h(
            KozmosButton,
            {
              ref: (drawn: unknown) => {
                add = drawn as Drawn;
              },
              type: "button",
              variant: "ghost",
              size: "sm",
              class: "kozmos-key-value-add",
              disabled,
              onClick: () => {
                const id = props.createId();
                changeAndFocus([...rows(), newKeyValueRow(id)], id);
              },
            },
            () => [h(Plus, { "aria-hidden": "true" }), props.addLabel],
          ),
        ],
      );
    };
  },
});
