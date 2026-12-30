import {
  defineComponent,
  h,
  shallowRef,
  useId,
  type PropType,
  type SlotsType,
} from "vue";
import { Plus } from "@kozmos-ds/icons/vue";
import {
  propertyPickerToSearch,
  readPropertyPicker,
  type PropertyPickerTab,
} from "#kozmos-dashboard-recipes";
import { KozmosButton } from "../../components/Button/Button";
import { KozmosEmptyState } from "../../components/EmptyState/EmptyState";
import { useListens } from "../../components/FieldWrapper/fieldModel";
import { KozmosListbox } from "../../components/Listbox/Listbox";
import {
  KozmosPopover,
  KozmosPopoverContent,
  KozmosPopoverTrigger,
} from "../../components/Popover/Popover";
import { KozmosSearch } from "../../components/Search/Search";
import {
  KozmosTabs,
  KozmosTabsContent,
  KozmosTabsList,
  KozmosTabsTrigger,
} from "../../components/Tabs/Tabs";
import type { KozmosPropertyPickerProperty } from "./types";

type Drawn = { $el?: unknown } | null;
const elementOf = (drawn: Drawn) =>
  (drawn?.$el as HTMLElement | undefined) ?? null;

/**
 * Vue's counterpart of React's PropertyPicker, Pointr Cloud's "+ Add
 * additional field" (CLOUD-UI-003): a subtle button the width of its form
 * that opens a search over the properties a product can add, under Suggested
 * and Others tabs while anything is suggested. A property chosen is emitted
 * as `select`; the picker closes, and focus goes back to its button. A
 * "Custom field" action is drawn after the list, always, while something
 * listens for `@custom-field`, as React's is while it is given
 * `onCustomField`.
 *
 * `v-model:open` is React's `open` and `onOpenChange`; without it the picker
 * holds its own, from `default-open`.
 *
 * A Dashboard module (decision 183): import it from
 * `@kozmos-ds/vue/dashboard`, with `@kozmos-ds/styles/dashboard.css` after
 * the package's style.css.
 */
export const KozmosPropertyPicker = defineComponent({
  name: "KozmosPropertyPicker",
  inheritAttrs: false,
  props: {
    /** The properties that can still be added: leave out those already on the form. */
    properties: {
      type: Array as PropType<KozmosPropertyPickerProperty[]>,
      required: true,
    },
    /** Open or closed, `v-model:open`. */
    open: { type: Boolean, default: undefined },
    /** Open as it first draws, for a picker that holds its own. */
    defaultOpen: { type: Boolean, default: false },
    disabled: { type: Boolean, default: undefined },
    /** The button's words, and the popup's name. */
    label: { type: String, default: "Add additional field" },
    /** The search field's label. */
    searchLabel: { type: String, default: "Search properties" },
    searchPlaceholder: { type: String, default: "Search" },
    /** The search's clear button's name. */
    clearSearchLabel: { type: String, default: "Clear search" },
    /** The suggested properties' tab and group. */
    suggestedLabel: { type: String, default: "Suggested" },
    /** Every other property's tab and group. */
    othersLabel: { type: String, default: "Others" },
    /** The list's name while it is not a tab's. */
    listLabel: { type: String, default: "Properties" },
    /** Said and shown when the search finds nothing. */
    emptyTitle: { type: String, default: "No properties match" },
    /** Under the empty title. Default none. */
    emptyDescription: { type: String, default: undefined },
    /** The custom field action's words. */
    customFieldLabel: { type: String, default: "Custom field" },
  },
  emits: {
    /** The picker asks to open or to close: React's onOpenChange. */
    "update:open": (_open: boolean) => true,
    /** The property chosen: React's onSelect. */
    select: (_property: KozmosPropertyPickerProperty) => true,
    /** The custom field action was pressed: React's onCustomField. */
    customField: () => true,
  },
  slots: Object as SlotsType<Record<never, never>>,
  setup(props, { attrs, emit }) {
    const held = shallowRef(props.defaultOpen);
    const isOpen = () => props.open ?? held.value;
    const query = shallowRef("");
    const tab = shallowRef<PropertyPickerTab>("suggested");
    const listensForCustomField = useListens("onCustomField");
    const listId = useId();
    let search: Drawn = null;
    let list: Drawn = null;
    // The Search's own element is the field round its input.
    const focusSearch = () =>
      elementOf(search)?.querySelector("input")?.focus();

    const setOpen = (next: boolean) => {
      // Each opening starts afresh: no query, the Suggested tab.
      if (next && !isOpen()) {
        query.value = "";
        tab.value = "suggested";
      }
      if (props.open === undefined) held.value = next;
      emit("update:open", next);
    };
    const choose = (id: string) => {
      const property = props.properties.find((each) => each.id === id);
      if (!property) return;
      emit("select", property);
      setOpen(false);
    };
    const onListKeydown = (event: KeyboardEvent) => {
      const back = propertyPickerToSearch(
        event,
        event.currentTarget as Element,
      );
      if (!back) return;
      if (back.taken) event.preventDefault();
      focusSearch();
    };

    return () => {
      const { class: className, ...rest } = attrs;
      const { label, suggestedLabel, othersLabel } = props;
      const { searching, withTabs, options, name } = readPropertyPicker(
        props.properties,
        query.value,
        tab.value,
        {
          suggested: suggestedLabel,
          others: othersLabel,
          list: props.listLabel,
        },
      );
      const drawList = () =>
        options.length > 0
          ? h(KozmosListbox, {
              ref: (drawn: unknown) => {
                list = drawn as Drawn;
              },
              id: listId,
              class: "kozmos-property-picker-list",
              "aria-label": name,
              options,
              modelValue: "",
              "onUpdate:modelValue": (_value, option) => choose(option.value),
              onKeydown: onListKeydown,
            })
          : null;
      // The list in it takes the focus, so the panel takes none.
      const panel = (value: PropertyPickerTab) =>
        h(
          KozmosTabsContent,
          { value, tabindex: -1, class: "kozmos-property-picker-panel" },
          () => (tab.value === value ? drawList() : null),
        );

      return h(
        "div",
        { class: ["kozmos-property-picker", className], ...rest },
        [
          h(KozmosPopover, { open: isOpen(), "onUpdate:open": setOpen }, () => [
            h(KozmosPopoverTrigger, { asChild: true }, () =>
              h(
                KozmosButton,
                {
                  type: "button",
                  variant: "subtle",
                  disabled: props.disabled,
                  class: "kozmos-property-picker-trigger",
                },
                () => [h(Plus, { "aria-hidden": "true" }), label],
              ),
            ),
            h(
              KozmosPopoverContent,
              {
                align: "start",
                "aria-label": label,
                class: "kozmos-property-picker-popup",
                onOpenAutoFocus: (event: Event) => {
                  event.preventDefault();
                  focusSearch();
                },
              },
              () => [
                h(KozmosSearch, {
                  ref: (drawn: unknown) => {
                    search = drawn as Drawn;
                  },
                  label: props.searchLabel,
                  placeholder: props.searchPlaceholder,
                  clearable: true,
                  clearLabel: props.clearSearchLabel,
                  autocomplete: "off",
                  "aria-controls": options.length > 0 ? listId : undefined,
                  modelValue: query.value,
                  "onUpdate:modelValue": (typed: string) => {
                    query.value = typed;
                  },
                  onKeydown: (event: KeyboardEvent) => {
                    const into = elementOf(list);
                    if (event.key !== "ArrowDown" || !into) return;
                    // Down from the search goes into the list, at its first
                    // option.
                    event.preventDefault();
                    into.focus();
                  },
                }),
                withTabs
                  ? h(
                      KozmosTabs,
                      {
                        modelValue: tab.value,
                        "onUpdate:modelValue": (value: string) => {
                          tab.value = value as PropertyPickerTab;
                        },
                        class: "kozmos-property-picker-tabs",
                      },
                      () => [
                        h(
                          KozmosTabsList,
                          { class: "kozmos-property-picker-tab-list" },
                          () => [
                            h(
                              KozmosTabsTrigger,
                              { value: "suggested" },
                              () => suggestedLabel,
                            ),
                            h(
                              KozmosTabsTrigger,
                              { value: "others" },
                              () => othersLabel,
                            ),
                          ],
                        ),
                        panel("suggested"),
                        panel("others"),
                      ],
                    )
                  : drawList(),
                // A status region, there before its words, so the empty
                // result is heard.
                h(
                  "div",
                  { role: "status", class: "kozmos-property-picker-status" },
                  [
                    searching && options.length === 0
                      ? h(KozmosEmptyState, {
                          size: "compact",
                          title: props.emptyTitle,
                          description: props.emptyDescription,
                        })
                      : null,
                  ],
                ),
                listensForCustomField()
                  ? h(
                      KozmosButton,
                      {
                        type: "button",
                        variant: "ghost",
                        class: "kozmos-property-picker-custom",
                        onClick: () => {
                          emit("customField");
                          setOpen(false);
                        },
                      },
                      () => [
                        h(Plus, { "aria-hidden": "true" }),
                        props.customFieldLabel,
                      ],
                    )
                  : null,
              ],
            ),
          ]),
        ],
      );
    };
  },
});
