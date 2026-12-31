import figma from "@figma/code-connect";
import { NavigationItem } from "./NavigationItem";

const navigationItemUrl =
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=861-7297";

figma.connect(NavigationItem, navigationItemUrl, {
  props: {
    // GAP-504: on a rail the badge is a count or a dot at the icon's end. A
    // dot draws no words: the count in it is what a screen reader hears.
    badge: figma.boolean("Rail Count", {
      true: figma.string("Rail Count Text"),
      false: figma.boolean("Rail Dot", {
        true: "3",
        false: figma.slot("Badge Slot"),
      }),
    }),
    badgeVariant: figma.boolean("Rail Count", {
      true: "count",
      false: figma.boolean<"dot", undefined>("Rail Dot", {
        true: "dot",
        false: undefined,
      }),
    }),
    content: figma.enum("Content", {
      Label: "label",
      "Icon Label": "icon-label",
      "Icon Only": "icon-only",
      Badge: "badge",
      Trailing: "trailing",
    }),
    density: figma.enum("Density", {
      Default: "default",
      Compact: "compact",
    }),
    disabled: figma.enum("State", {
      Default: undefined,
      Hover: undefined,
      Selected: undefined,
      Focus: undefined,
      Disabled: true,
    }),
    focusVisible: figma.boolean("Focus Visible", {
      true: true,
      false: undefined,
    }),
    label: figma.string("Label Text"),
    // An instance-swap rather than a slot: Figma will not let a component's own
    // property drive a node inside that component's slot, and Sidebar's rows
    // set their icons through this property. Badge and Trailing are real slots.
    leadingIcon: figma.instance("Leading Icon"),
    placement: figma.enum("Placement", {
      Top: "top",
      Side: "side",
      Rail: "rail",
    }),
    state: figma.enum("State", {
      Default: "default",
      Hover: "hover",
      Selected: "selected",
      Focus: "focus",
      Disabled: "disabled",
    }),
    selected: figma.enum("State", {
      Default: undefined,
      Hover: undefined,
      Selected: true,
      Focus: undefined,
      Disabled: undefined,
    }),
    trailingSlot: figma.slot("Trailing Slot"),
  },
  example: ({
    badge,
    badgeVariant,
    content,
    density,
    disabled,
    focusVisible,
    label,
    leadingIcon,
    placement,
    selected,
    state,
    trailingSlot,
  }) => (
    <NavigationItem
      badge={badge}
      badgeVariant={badgeVariant}
      content={content}
      density={density}
      disabled={disabled}
      focusVisible={focusVisible}
      icon={leadingIcon}
      placement={placement}
      selected={selected}
      state={state}
      trailing={trailingSlot}
    >
      {label}
    </NavigationItem>
  ),
});
