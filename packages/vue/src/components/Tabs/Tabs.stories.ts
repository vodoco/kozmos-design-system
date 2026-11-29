import type { Meta, StoryObj } from "@storybook/vue3";
import { defineComponent, h, type Component, type PropType } from "vue";
import {
  Building01,
  Cube01,
  LayersThree01,
  MarkerPin01,
  Package,
} from "@kozmos-ds/icons/vue";
import {
  KozmosButton,
  KozmosCard,
  KozmosCardContent,
  KozmosCardDescription,
  KozmosCardFooter,
  KozmosCardHeader,
  KozmosCardTitle,
  KozmosInput,
  KozmosLabel,
  KozmosTabs,
  KozmosTabsContent,
  KozmosTabsList,
  KozmosTabsTrigger,
} from "../../index";

/**
 * Vue's Tabs: the stories React's has, with their names, each drawn as
 * React's story draws it, from Kozmos parts only, inside the
 * KozmosThemeProvider the Storybook's decorator gives every story.
 * test/parity/tabs.parity.spec.ts draws each in both.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/Core/Layout/Tabs",
  component: KozmosTabs,
};

export default meta;
type Story = StoryObj<Args>;

const field = (id: string, label: string, input: Record<string, unknown>) =>
  h("div", { class: "space-y-1" }, [
    h(KozmosLabel, { for: id }, () => label),
    h(KozmosInput, { id, ...input }),
  ]);

const panel = (
  value: string,
  title: string,
  description: string,
  fields: ReturnType<typeof field>[],
  save: string,
) =>
  h(KozmosTabsContent, { value }, () =>
    h(KozmosCard, null, () => [
      h(KozmosCardHeader, null, () => [
        h(KozmosCardTitle, null, () => title),
        h(KozmosCardDescription, null, () => description),
      ]),
      h(KozmosCardContent, { class: "space-y-2" }, () => fields),
      h(KozmosCardFooter, null, () => h(KozmosButton, null, () => save)),
    ]),
  );

export const Default: Story = {
  render: () => ({
    setup: () => () =>
      h(KozmosTabs, { defaultValue: "account", class: "w-mobile" }, () => [
        h(KozmosTabsList, { class: "grid w-full grid-cols-2" }, () => [
          h(KozmosTabsTrigger, { value: "account" }, () => "Account"),
          h(KozmosTabsTrigger, { value: "password" }, () => "Password"),
        ]),
        panel(
          "account",
          "Account",
          "Make changes to your account here. Click save when you're done.",
          [
            field("name", "Name", { defaultValue: "Pedro Duarte" }),
            field("username", "Username", { defaultValue: "@peduarte" }),
          ],
          "Save changes",
        ),
        panel(
          "password",
          "Password",
          "Change your password here. After saving, you'll be logged out.",
          [
            field("current", "Current password", { type: "password" }),
            field("new", "New password", { type: "password" }),
          ],
          "Save password",
        ),
      ]),
  }),
};

// GAP-152: the type picker's family tabs, each an icon over its words. The
// active tab stays the raised segment (decision 65); the track grows to hold
// the stack.
const typeFamilies: { value: string; label: string; Icon: Component }[] = [
  { value: "everything", label: "Everything", Icon: LayersThree01 },
  { value: "poi", label: "POI", Icon: MarkerPin01 },
  { value: "interior", label: "Interior asset", Icon: Package },
  { value: "structural", label: "Structural", Icon: Building01 },
  { value: "virtual", label: "Virtual", Icon: Cube01 },
];

// Each tab controls a panel, so every aria-controls names an element. Five
// stacked tabs are wider than a phone: the list scrolls sideways inside its
// own track rather than widen the page (GAP-254, decision 182).
const TypeFamilyTabs = defineComponent({
  name: "TypeFamilyTabs",
  props: {
    dir: { type: String as PropType<"ltr" | "rtl">, default: undefined },
    defaultValue: { type: String, default: "poi" },
  },
  setup: (props) => () =>
    h("div", { dir: props.dir }, [
      h(
        KozmosTabs,
        { defaultValue: props.defaultValue, dir: props.dir },
        () => [
          h(KozmosTabsList, { "aria-label": "Type family" }, () =>
            typeFamilies.map(({ value, label, Icon }) =>
              h(
                KozmosTabsTrigger,
                { key: value, value },
                { icon: () => h(Icon), default: () => label },
              ),
            ),
          ),
          ...typeFamilies.map(({ value, label }) =>
            h(KozmosTabsContent, { key: value, value }, () => [
              "Types in ",
              label,
            ]),
          ),
        ],
      ),
    ]),
});

export const IconOverLabel: Story = {
  name: "Icon over label",
  render: () => ({ setup: () => () => h(TypeFamilyTabs) }),
};

export const IconOverLabelRightToLeft: Story = {
  name: "Icon over label, right to left",
  render: () => ({ setup: () => () => h(TypeFamilyTabs, { dir: "rtl" }) }),
};

// GAP-254, decision 182: the five families in a 320 column. The track keeps
// the column's width and scrolls, with no scroll bar; Structural, chosen, is
// in view without scrolling; right to left it starts at the right.
export const ManyTabsNarrow: Story = {
  name: "Many tabs, narrow",
  render: () => ({
    setup: () => () =>
      h("div", { class: "w-80" }, [
        h(TypeFamilyTabs, { defaultValue: "structural" }),
      ]),
  }),
};

export const ManyTabsNarrowRightToLeft: Story = {
  name: "Many tabs, narrow, right to left",
  render: () => ({
    setup: () => () =>
      h("div", { class: "w-80" }, [
        h(TypeFamilyTabs, { dir: "rtl", defaultValue: "structural" }),
      ]),
  }),
};
