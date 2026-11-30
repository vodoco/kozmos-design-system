import {
  cloneVNode,
  Comment,
  defineComponent,
  Fragment,
  h,
  isVNode,
  normalizeClass,
  onMounted,
  onUpdated,
  ref,
  Text,
  useId,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  cn,
  mergeAriaIds,
  SETTINGS_ROW_CLASS,
  SETTINGS_ROW_CONTROL_CLASS,
  SETTINGS_ROW_FOCUSABLE,
  SETTINGS_ROW_REASON_CLASS,
  SETTINGS_ROW_RESET_CLASS,
  SETTINGS_ROW_STATE_CLASS,
  settingsRowIds,
  settingsRowMarkField,
  settingsRowTagVariant,
} from "#kozmos-recipes";
import { drawn } from "../drawn";
import { useListens } from "../FieldWrapper/fieldModel";
import { KozmosListItem } from "../List/List";
import { KozmosTag } from "../Tag/Tag";
import type { KozmosSettingsRowState } from "./types";

/** The slot's one element or part, which the row hands its names to. */
function single(nodes: VNode[] | undefined) {
  const shown = nodes?.filter(
    (node) => !isVNode(node) || node.type !== Comment,
  );
  if (shown?.length !== 1) return undefined;
  const node = shown[0];
  return isVNode(node) && node.type !== Fragment && node.type !== Text
    ? node
    : undefined;
}

/**
 * Vue's counterpart of React's SettingsRow (GAP-040, decision 135): a
 * setting's name and description, its one control at the end, the value's
 * state (inherited from the system, or overridden by the site, with Reset
 * to default) and a reason when it is disabled. A KozmosListItem filled in,
 * from the shared recipe (recipes/settings-row.ts), so it goes in a
 * KozmosList, which draws the divider between rows.
 *
 * The `#control` slot's element is given the row's name
 * (`aria-labelledby`) unless it has an `aria-label` or `aria-labelledby`,
 * and the description, the state and the reason join its
 * `aria-describedby`; while the row is `disabled`, it is given `disabled`
 * too. A control drawn as several nodes is named where it is drawn, its
 * first field or button, as React's names one that takes no props. With
 * `@reset`, an overridden row that is not disabled offers Reset to default:
 * pressed, focus goes to the control first, then `reset` is emitted.
 */
export const KozmosSettingsRow = defineComponent({
  name: "KozmosSettingsRow",
  inheritAttrs: false,
  props: {
    /** Inherited or overridden: a tag beside the name, read with the control. */
    state: {
      type: String as PropType<KozmosSettingsRowState>,
      default: undefined,
    },
    inheritedLabel: {
      type: String,
      default: "Inherited",
    },
    overriddenLabel: {
      type: String,
      default: "Overridden",
    },
    resetLabel: { type: String, default: "Reset to default" },
    /** The setting cannot be changed: its control is disabled. */
    disabled: { type: Boolean, default: undefined },
  },
  emits: {
    /** React's onReset: Reset to default was pressed. */
    reset: () => true,
  },
  slots: Object as SlotsType<{
    /** The setting's name. It names the control. */
    label: () => VNode[];
    /** What the setting does, under the name. It describes the control. */
    description?: () => VNode[];
    /** The setting's one control, at the row's end. */
    control?: () => VNode[];
    /** Why it cannot be changed, while the row is `disabled`. */
    disabledReason?: () => VNode[];
    /** The row's content, as React's `children`, drawn by its ListItem. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const ownId = useId();
    const listensReset = useListens("onReset");
    const trailing = ref<HTMLElement | null>(null);
    // The ids the last render handed out, for the DOM pass after it.
    let marks: { labelId: string; describedBy: string[] } = {
      labelId: "",
      describedBy: [],
    };
    const mark = () =>
      settingsRowMarkField(
        trailing.value,
        marks.labelId,
        marks.describedBy,
        props.disabled,
      );
    onMounted(mark);
    onUpdated(mark);
    return () => {
      const {
        class: className,
        id,
        ...rest
      } = attrs as Record<string, unknown>;
      const baseId = (id as string | undefined) ?? ownId;
      const description = drawn(slots.description?.());
      const reason = props.disabled
        ? drawn(slots.disabledReason?.())
        : undefined;
      const state = props.state;
      const { labelId, descriptionId, stateId, reasonId } = settingsRowIds(
        baseId,
        { description: !!description, state: !!state, reason: !!reason },
      );
      marks = { labelId, describedBy: [descriptionId, stateId, reasonId] };
      const showReset =
        state === "overridden" && listensReset() && !props.disabled;
      const controlNodes = drawn(slots.control?.());
      const one = single(controlNodes);
      let control: VNode[] | undefined = controlNodes;
      if (one) {
        const own = one.props ?? {};
        const named =
          own["aria-label"] != null || own["aria-labelledby"] != null;
        control = [
          cloneVNode(one, {
            "aria-labelledby": named
              ? (own["aria-labelledby"] as string | undefined)
              : labelId,
            "aria-describedby": mergeAriaIds(
              own["aria-describedby"] as string | undefined,
              descriptionId,
              stateId,
              reasonId,
            ),
            ...(props.disabled ? { disabled: true } : {}),
          }),
        ];
      }
      const onResetPress = (event: MouseEvent) => {
        // The reset goes as the row turns inherited: focus goes to the
        // control first, which is then read with its new state.
        const target = trailing.value?.querySelector<HTMLElement>(
          SETTINGS_ROW_FOCUSABLE,
        );
        if (target) target.focus();
        else (event.currentTarget as HTMLElement).blur();
        emit("reset");
      };
      const listItemSlots: Record<string, () => unknown> = {
        title: () => [h("span", { id: labelId }, slots.label?.())],
      };
      if (state)
        listItemSlots.titleAddon = () => [
          h(
            KozmosTag,
            {
              id: stateId,
              variant: settingsRowTagVariant(state),
              class: SETTINGS_ROW_STATE_CLASS,
              "data-state": state,
            },
            {
              default: () =>
                state === "overridden"
                  ? props.overriddenLabel
                  : props.inheritedLabel,
            },
          ),
        ];
      if (description)
        listItemSlots.description = () => [
          h("span", { id: descriptionId }, description),
        ];
      if (reason || showReset)
        listItemSlots.meta = () => [
          reason
            ? h(
                "span",
                { id: reasonId, class: SETTINGS_ROW_REASON_CLASS },
                reason,
              )
            : null,
          showReset
            ? h(
                "button",
                {
                  type: "button",
                  class: SETTINGS_ROW_RESET_CLASS,
                  "data-slot": "reset",
                  onClick: onResetPress,
                },
                props.resetLabel,
              )
            : null,
        ];
      if (control)
        listItemSlots.trailing = () => [
          h(
            "div",
            { ref: trailing, class: SETTINGS_ROW_CONTROL_CLASS },
            control,
          ),
        ];
      if (slots.default) listItemSlots.default = () => slots.default!();
      return h(
        KozmosListItem,
        {
          id,
          "data-state": state,
          "data-disabled": props.disabled ? "" : undefined,
          class: cn(SETTINGS_ROW_CLASS, normalizeClass(className)),
          ...rest,
        },
        listItemSlots,
      );
    };
  },
});
