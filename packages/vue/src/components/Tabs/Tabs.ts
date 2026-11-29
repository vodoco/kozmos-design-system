import {
  computed,
  defineComponent,
  h,
  inject,
  isVNode,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  provide,
  useId,
  type InjectionKey,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { Presence, Primitive, useDirection } from "reka-ui";
import {
  cn,
  revealFocusedTab,
  TABS_CONTENT_CLASS,
  TABS_LIST_CLASS,
  TABS_TRIGGER_CLASS,
  TABS_TRIGGER_ICON_CLASS,
  TABS_TRIGGER_ICON_SLOT,
  TABS_TRIGGER_WITH_ICON_CLASS,
  watchTabsList,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { useControllable } from "../shared/controllable";
import { callAll } from "../shared/listeners";
import {
  useRovingFocusGroup,
  useRovingFocusItem,
  type RovingDirection,
  type RovingOrientation,
} from "../shared/rovingFocus";
import type { KozmosTabsActivationMode } from "./types";

/**
 * Kozmos's Tabs for Vue, drawn as Radix's Tabs (1.1) draws them, on the
 * roving focus Radix's draw theirs with (`../shared/rovingFocus.ts`), not on
 * Reka UI's TabsRoot, which differs where an app can see
 * (tabs.parity.spec.ts, "Reka's Tabs"): Reka's tabs name no panel in
 * `aria-controls`, carry `data-active` and `data-reka-collection-item` where
 * Radix's carry `data-radix-collection-item`, its list writes a `dir` of its
 * own, and a hidden panel an empty `style`. Only the presence of a panel
 * leaving, kept drawn while its exit animation runs, is Reka's own
 * (`Presence`), which is Radix's.
 */

interface TabsContext {
  baseId: string;
  value: () => string;
  select: (value: string) => void;
  orientation: () => RovingOrientation;
  dir: () => RovingDirection;
  activationMode: () => KozmosTabsActivationMode;
}
const TABS: InjectionKey<TabsContext> = Symbol("KozmosTabs");

const tabsOf = (name: string) => {
  const context = inject(TABS, null);
  if (!context) throw new Error(`\`${name}\` must be used within \`Tabs\``);
  return context;
};
const triggerId = (baseId: string, value: string) =>
  `${baseId}-trigger-${value}`;
const contentId = (baseId: string, value: string) =>
  `${baseId}-content-${value}`;

/**
 * An app's listener, then each of the part's own in turn, each skipped
 * once the default is prevented, as Radix's composed handlers and Slot are.
 */
const chain =
  <E extends Event>(theirs: unknown, ...ours: ((event: E) => void)[]) =>
  (event: E) => {
    callAll(theirs, event);
    for (const own of ours) if (!event.defaultPrevented) own(event);
  };

/**
 * Vue's counterpart of React's Tabs: the root holding which panel shows.
 * `v-model` is React's `value` and `onValueChange`, the chosen tab's
 * value, `null` for none; without it the tabs hold their own, from
 * `default-value`. Each change is reported as `tab_switched`, with the
 * value, before `update:modelValue` is emitted, as React's is. A tab is
 * chosen as focus reaches it (`activation-mode="automatic"`, the default)
 * or only when it is pressed (`manual`). `orientation` and `dir` are the
 * list's arrows' (horizontal, and the page's direction, by default).
 */
export const KozmosTabs = defineComponent({
  name: "KozmosTabs",
  inheritAttrs: false,
  props: {
    defaultValue: { type: String, default: undefined },
    dir: { type: String as PropType<RovingDirection>, default: undefined },
    asChild: { type: Boolean, default: undefined },
    /**
     * The chosen tab, for a product that holds it; `null` is none, and
     * `undefined` leaves it to the tabs.
     */
    modelValue: {
      type: String as PropType<string | null>,
      default: undefined,
    },
    orientation: {
      type: String as PropType<RovingOrientation>,
      default: "horizontal",
    },
    activationMode: {
      type: String as PropType<KozmosTabsActivationMode>,
      default: "automatic",
    },
  },
  emits: {
    /** React's onValueChange: the chosen tab's value. */
    "update:modelValue": (_value: string) => true,
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const { trackEvent } = useKozmosAnalytics();
    const direction = useDirection(computed(() => props.dir));
    const value = useControllable<string>(
      () => (props.modelValue === null ? "" : props.modelValue),
      props.defaultValue ?? "",
      (next) => {
        trackEvent("Tabs", "tab_switched", { value: next });
        emit("update:modelValue", next);
      },
    );
    provide(TABS, {
      baseId: useId(),
      value: () => value.value.value,
      select: (next) => value.set(next),
      orientation: () => props.orientation,
      dir: () => direction.value as RovingDirection,
      activationMode: () => props.activationMode,
    });
    return () =>
      h(
        Primitive,
        {
          as: "div",
          asChild: props.asChild,
          dir: direction.value,
          "data-orientation": props.orientation,
          ...attrs,
        },
        { default: () => slots.default?.() },
      );
  },
});

/**
 * The tabs' list, `role="tablist"`: one Tab stop, the arrows along its
 * orientation (looping unless `:loop="false"`), Home and End, as Radix's
 * roving focus moves them. A list wider than its space scrolls inside its
 * own track, its chosen tab kept in view, and a tab focused out of view is
 * brought in (GAP-254, decision 182; the 12 Nov ruling).
 */
export const KozmosTabsList = defineComponent({
  name: "KozmosTabsList",
  inheritAttrs: false,
  props: {
    asChild: { type: Boolean, default: undefined },
    loop: { type: Boolean, default: undefined },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const tabs = tabsOf("TabsList");
    const roving = useRovingFocusGroup({
      orientation: tabs.orientation,
      dir: tabs.dir,
      loop: () => props.loop ?? true,
    });
    let stop: (() => void) | undefined;
    onMounted(() => {
      if (roving.group.value) stop = watchTabsList(roving.group.value);
    });
    onBeforeUnmount(() => stop?.());
    return () => {
      const {
        class: className,
        style,
        onFocus,
        onBlur,
        onMousedown,
        ...rest
      } = attrs;
      const group = roving.attributes();
      return h(
        Primitive,
        {
          as: "div",
          asChild: props.asChild,
          tabindex: group.tabindex,
          "data-orientation": group["data-orientation"],
          role: "tablist",
          "aria-orientation": tabs.orientation(),
          class: cn(TABS_LIST_CLASS, normalizeClass(className)),
          ...rest,
          style: [group.style, style],
          ref: roving.setGroup,
          onFocus: chain<FocusEvent>(
            onFocus,
            (event) => revealFocusedTab(roving.group.value, event.target),
            roving.listeners.onFocus,
          ),
          onBlur: chain<FocusEvent>(onBlur, roving.listeners.onBlur),
          onMousedown: chain<MouseEvent>(
            onMousedown,
            roving.listeners.onMousedown,
          ),
        },
        { default: () => slots.default?.() },
      );
    };
  },
});

/**
 * One tab, a `<button role="tab">` naming its panel, chosen on a press (as
 * the pointer goes down, as Radix's), Space or Enter, and as focus reaches
 * it unless the tabs' activation is manual. `#icon` draws an icon over its
 * words (GAP-152), hidden from assistive technology: the tab is named by
 * its words. With `as-child`, the element in its slot is the tab, the icon
 * inside it before its words.
 */
export const KozmosTabsTrigger = defineComponent({
  name: "KozmosTabsTrigger",
  inheritAttrs: false,
  props: {
    asChild: { type: Boolean, default: undefined },
    value: { type: String, required: true },
    disabled: { type: Boolean, default: undefined },
  },
  slots: Object as SlotsType<{
    icon?: () => VNode[];
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const tabs = tabsOf("TabsTrigger");
    const selected = () => tabs.value() === props.value;
    const disabled = () => !!props.disabled;
    const roving = useRovingFocusItem({
      focusable: () => !disabled(),
      active: selected,
    });
    return () => {
      const {
        class: className,
        onMousedown,
        onKeydown,
        onFocus,
        ...rest
      } = attrs;
      const isDisabled = disabled();
      const isSelected = selected();
      const icon = slots.icon?.();
      const hasIcon = !!icon;
      const iconBox = hasIcon
        ? h(
            "span",
            {
              "aria-hidden": "true",
              "data-slot": TABS_TRIGGER_ICON_SLOT,
              class: TABS_TRIGGER_ICON_CLASS,
            },
            icon,
          )
        : null;
      const children = slots.default?.() ?? [];
      return h(
        Primitive,
        {
          as: "button",
          asChild: props.asChild,
          ...roving.attributes(),
          type: "button",
          role: "tab",
          "aria-selected": String(isSelected),
          "aria-controls": contentId(tabs.baseId, props.value),
          "data-state": isSelected ? "active" : "inactive",
          "data-disabled": isDisabled ? "" : undefined,
          disabled: isDisabled,
          id: triggerId(tabs.baseId, props.value),
          class: cn(
            TABS_TRIGGER_CLASS,
            hasIcon && TABS_TRIGGER_WITH_ICON_CLASS,
            normalizeClass(className),
          ),
          ...rest,
          ref: roving.setElement,
          onMousedown: chain<MouseEvent>(
            onMousedown,
            (event) => {
              if (!isDisabled && event.button === 0 && event.ctrlKey === false)
                tabs.select(props.value);
              else event.preventDefault();
            },
            roving.listeners.onMousedown,
          ),
          onKeydown: chain<KeyboardEvent>(
            onKeydown,
            (event) => {
              if ([" ", "Enter"].includes(event.key)) tabs.select(props.value);
            },
            roving.listeners.onKeydown,
          ),
          onFocus: chain<FocusEvent>(
            onFocus,
            () => {
              if (
                !selected() &&
                !isDisabled &&
                tabs.activationMode() !== "manual"
              )
                tabs.select(props.value);
            },
            roving.listeners.onFocus,
          ),
        },
        {
          default: () =>
            hasIcon
              ? props.asChild
                ? withIconFirst(children, iconBox!)
                : [iconBox, ...children]
              : children,
        },
      );
    };
  },
});

/**
 * An `as-child` tab's element with the icon inside it, before its words,
 * as React's clones it: the element stays the one child the tab is drawn
 * from. Anything else is left as it is.
 */
function withIconFirst(children: VNode[], icon: VNode) {
  const [child, ...others] = children;
  if (!isVNode(child) || others.length) return children;
  if (typeof child.type === "string") {
    const own = child.children;
    return [
      h(child.type, child.props, [
        icon,
        ...(Array.isArray(own)
          ? (own as VNode[])
          : own == null
            ? []
            : [own as string]),
      ]),
    ];
  }
  const own = (child.children ?? {}) as Record<string, unknown>;
  const inner = own.default as (() => VNode[]) | undefined;
  return [
    h(child.type as never, child.props as never, {
      ...own,
      default: () => [icon, ...(inner?.() ?? [])],
    }),
  ];
}

/**
 * A tab's panel, `role="tabpanel"`, named by its tab: drawn hidden, with
 * nothing of its slot, while another tab is chosen, and kept while its
 * exit animation runs. `force-mount` keeps what it holds drawn. The panel
 * chosen as the tabs are first drawn does not animate in.
 */
export const KozmosTabsContent = defineComponent({
  name: "KozmosTabsContent",
  inheritAttrs: false,
  props: {
    asChild: { type: Boolean, default: undefined },
    forceMount: {
      type: Boolean as unknown as PropType<true>,
      default: undefined,
    },
    value: { type: String, required: true },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const tabs = tabsOf("TabsContent");
    const selected = () => tabs.value() === props.value;
    // Radix's ref: read as it draws, never a reason to draw again.
    let mountAnimationPrevented = selected();
    const styled = mountAnimationPrevented;
    let frame = 0;
    onMounted(() => {
      frame = requestAnimationFrame(() => (mountAnimationPrevented = false));
    });
    onBeforeUnmount(() => cancelAnimationFrame(frame));
    return () => {
      const { class: className, style, ...rest } = attrs;
      const isSelected = selected();
      return h(
        Presence,
        {
          present: !!props.forceMount || isSelected,
          forceMount: true,
        },
        {
          default: ({ present }: { present: boolean }) => [
            h(
              Primitive,
              {
                as: "div",
                asChild: props.asChild,
                "data-state": isSelected ? "active" : "inactive",
                "data-orientation": tabs.orientation(),
                role: "tabpanel",
                "aria-labelledby": triggerId(tabs.baseId, props.value),
                hidden: !present,
                id: contentId(tabs.baseId, props.value),
                tabindex: 0,
                class: cn(TABS_CONTENT_CLASS, normalizeClass(className)),
                ...rest,
                // No style attribute without one, as React draws it; one
                // that held the first drawing's duration stays, empty.
                ...(style || styled
                  ? {
                      style: [
                        style,
                        mountAnimationPrevented
                          ? { animationDuration: "0s" }
                          : undefined,
                      ],
                    }
                  : {}),
              },
              { default: () => (present ? slots.default?.() : []) },
            ),
          ],
        },
      );
    };
  },
});
