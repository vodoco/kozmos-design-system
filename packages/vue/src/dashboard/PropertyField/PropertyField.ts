import { defineComponent, h, useId, type SlotsType, type VNode } from "vue";
import { InfoCircle, Trash01 } from "@kozmos-ds/icons/vue";
import {
  aboutPropertyLabel,
  removePropertyLabel,
} from "#kozmos-dashboard-recipes";
import { drawsSomething } from "../../components/drawn";
import { useListens } from "../../components/FieldWrapper/fieldModel";
import { KozmosIconButton } from "../../components/IconButton/IconButton";
import {
  KozmosPopover,
  KozmosPopoverContent,
  KozmosPopoverTrigger,
} from "../../components/Popover/Popover";
import { KozmosText } from "../../components/Text/Text";

/**
 * Vue's counterpart of React's PropertyField, the frame every property added
 * to a Pointr Cloud item sits in (CLOUD-UI-004): a bordered group with the
 * property's `name` as its caption, an info button for what the property is
 * (the `#info` slot, opened by a click, Enter or Space), and a red trash
 * button that removes it, drawn while something listens for `@remove`, as
 * React's is while it is given `onRemove`. The group is named by its
 * caption, and both buttons have a name, `About <name>` and `Remove <name>`.
 * The default slot is the property's editor.
 *
 * A Dashboard module (decision 183): import it from
 * `@kozmos-ds/vue/dashboard`, with `@kozmos-ds/styles/dashboard.css` after
 * the package's style.css.
 */
export const KozmosPropertyField = defineComponent({
  name: "KozmosPropertyField",
  inheritAttrs: false,
  props: {
    /** The property's name: the group's caption, and its accessible name. */
    name: { type: String, required: true },
    /** The info button's name. Default `About <name>`. */
    infoLabel: { type: String, default: undefined },
    /** The remove button's name. Default `Remove <name>`. */
    removeLabel: { type: String, default: undefined },
  },
  emits: {
    /** The remove button was pressed: React's onRemove. */
    remove: () => true,
  },
  slots: Object as SlotsType<{
    /** What the property is, in the info button's popover; unset, no button. */
    info?: () => VNode[];
    /** The property's editor: a field, or one of the Dashboard editors. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const captionId = useId();
    const listensForRemove = useListens("onRemove");
    return () => {
      const { class: className, ...rest } = attrs;
      const { name } = props;
      return h(
        "div",
        { class: ["kozmos-property-field", className], ...rest },
        [
          h(
            "div",
            {
              role: "group",
              "aria-labelledby": captionId,
              class: "kozmos-property-field-box",
            },
            [
              h("div", { class: "kozmos-property-field-header" }, [
                h(
                  KozmosText,
                  { id: captionId, as: "span", size: "xs", color: "muted" },
                  () => name,
                ),
                drawsSomething(slots.info?.())
                  ? h(KozmosPopover, null, () => [
                      h(KozmosPopoverTrigger, { asChild: true }, () =>
                        h(
                          KozmosIconButton,
                          {
                            size: "sm",
                            "aria-label":
                              props.infoLabel ?? aboutPropertyLabel(name),
                          },
                          () => h(InfoCircle, { "aria-hidden": "true" }),
                        ),
                      ),
                      h(KozmosPopoverContent, { align: "end" }, () =>
                        h(KozmosText, { as: "div", size: "sm" }, () =>
                          slots.info?.(),
                        ),
                      ),
                    ])
                  : null,
              ]),
              slots.default?.(),
            ],
          ),
          listensForRemove()
            ? h(
                KozmosIconButton,
                {
                  emotion: "danger",
                  "aria-label": props.removeLabel ?? removePropertyLabel(name),
                  onClick: () => emit("remove"),
                },
                () => h(Trash01, { "aria-hidden": "true" }),
              )
            : null,
        ],
      );
    };
  },
});
