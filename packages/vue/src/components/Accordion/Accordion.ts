import {
  computed,
  defineComponent,
  h,
  inject,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  shallowRef,
  useId,
  watch,
  type InjectionKey,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { Presence, Primitive, useDirection } from "reka-ui";
import { ChevronDown } from "@kozmos-ds/icons/vue";
import {
  ACCORDION_BOXED_CLASS,
  ACCORDION_DEFAULT_HEADING_LEVEL,
  ACCORDION_ITEM_CLASS,
  ACCORDION_LABEL_CLASS,
  ACCORDION_TEXT_CLASS,
  accordionBodyClass,
  accordionChevronClass,
  accordionContentClass,
  accordionHeaderClass,
  accordionSpinner,
  accordionTriggerClass,
  cn,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { spinnerArc } from "../Spinner/SpinnerArc";
import { useControllable } from "../shared/controllable";
import { callAll } from "../shared/listeners";
import type {
  KozmosAccordionHeadingLevel,
  KozmosAccordionVariant,
} from "./types";

/**
 * Kozmos's Accordion for Vue, drawn as Radix's Accordion (1.2) draws it, not
 * on Reka UI's AccordionRoot, which differs from it where an app and React's
 * stylesheet can see (accordion.parity.spec.ts, "Reka's Accordion"): Reka
 * names the content's sizes `--reka-accordion-content-height` and `-width`
 * where React's keyframes read `--radix-accordion-content-height`, writes
 * `0px` before it has measured where Radix writes nothing, leaves an open
 * content's `data-state` off until its first frame, draws no
 * `data-orientation` on the root, marks its triggers
 * `data-reka-collection-item` where Radix's are `data-radix-collection-item`,
 * names no content in a trigger's `aria-controls` in a server render, and
 * marks every disabled trigger `aria-disabled` where Radix marks only an
 * open one that cannot close. Only the presence of a closing content, kept
 * drawn while its exit animation runs, is Reka's own (`Presence`), which is
 * Radix's.
 */

const ACCORDION_KEYS = [
  "Home",
  "End",
  "ArrowDown",
  "ArrowUp",
  "ArrowLeft",
  "ArrowRight",
];
const ITEM = "data-radix-collection-item";

type Orientation = "horizontal" | "vertical";
type Direction = "ltr" | "rtl";

interface AccordionContext {
  boxed: () => boolean;
  headingLevel: () => KozmosAccordionHeadingLevel | undefined;
  orientation: () => Orientation;
  disabled: () => boolean;
  collapsible: () => boolean;
  isOpen: (value: string) => boolean;
  onItemOpen: (value: string) => void;
  onItemClose: (value: string) => void;
  triggers: Set<HTMLElement>;
}
interface ItemContext {
  open: () => boolean;
  disabled: () => boolean;
  triggerId: string;
  contentId: string;
  toggle: () => void;
}
const ROOT: InjectionKey<AccordionContext> = Symbol("KozmosAccordion");
const ITEM_KEY: InjectionKey<ItemContext> = Symbol("KozmosAccordionItem");

const state = (open: boolean) => (open ? "open" : "closed");

/** A class, or no class attribute at all when there is none, as React draws it. */
const classOf = (className: string) => (className ? { class: className } : {});

/** An app's listener, then the part's own unless the app prevented it. */
const composed =
  <E extends Event>(theirs: unknown, ours: (event: E) => void) =>
  (event: E) => {
    callAll(theirs, event);
    if (!event.defaultPrevented) ours(event);
  };

const rootOf = (name: string) => {
  const context = inject(ROOT, null);
  if (!context)
    throw new Error(`\`${name}\` must be used within \`Accordion\``);
  return context;
};
const itemOf = (name: string) => {
  const context = inject(ITEM_KEY, null);
  if (!context)
    throw new Error(`\`${name}\` must be used within \`AccordionItem\``);
  return context;
};

/**
 * Vue's counterpart of React's Accordion: sections that open and close,
 * each a KozmosAccordionItem with its trigger and content. `type` is
 * `single` (one open at a time, closed again only when `collapsible`) or
 * `multiple`. `v-model` is React's `value` and `onValueChange`: the open
 * item's value, or the open items' values, `null` for a product holding
 * none open; without it the accordion holds its own, from `default-value`.
 * Each change is reported as `accordion_toggled`, with the value, before
 * `update:modelValue` is emitted, as React's is.
 *
 * `variant="boxed"` (decision 149) draws each header as a box of its own;
 * `heading-level` sets every trigger's heading, 2 to 6, an h3 by default
 * (GAP-248). The arrows move focus between the triggers along its
 * `orientation` (vertical by default; right to left reversed), Home and End
 * to the first and the last, skipping disabled ones, as Radix's do.
 */
export const KozmosAccordion = defineComponent({
  name: "KozmosAccordion",
  inheritAttrs: false,
  props: {
    variant: {
      type: String as PropType<KozmosAccordionVariant>,
      default: undefined,
    },
    headingLevel: {
      type: Number as PropType<KozmosAccordionHeadingLevel>,
      default: undefined,
    },
    type: {
      type: String as PropType<"single" | "multiple">,
      required: true,
    },
    /**
     * The open item's value (`single`) or the open items' values
     * (`multiple`), for a product that holds them; `null` is none open, and
     * `undefined` leaves them to the accordion.
     */
    modelValue: {
      type: [String, Array] as PropType<string | string[] | null>,
      default: undefined,
    },
    defaultValue: {
      type: [String, Array] as PropType<string | string[]>,
      default: undefined,
    },
    collapsible: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    orientation: {
      type: String as PropType<Orientation>,
      default: "vertical",
    },
    dir: { type: String as PropType<Direction>, default: undefined },
    asChild: { type: Boolean, default: undefined },
  },
  emits: {
    /** React's onValueChange: the open item's value, or the open items'. */
    "update:modelValue": (_value: string | string[]) => true,
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const { trackEvent } = useKozmosAnalytics();
    const direction = useDirection(computed(() => props.dir));
    const multiple = () => props.type === "multiple";
    const empty = () => (multiple() ? [] : "");
    const value = useControllable<string | string[]>(
      () => (props.modelValue === null ? empty() : props.modelValue),
      props.defaultValue ?? empty(),
      (next) => {
        trackEvent("Accordion", "accordion_toggled", { value: next });
        emit("update:modelValue", next);
      },
    );
    const open = computed<string[]>(() => {
      const now = value.value.value;
      if (Array.isArray(now)) return now;
      return now ? [now] : [];
    });
    const element = shallowRef<HTMLElement | null>(null);
    const triggers = new Set<HTMLElement>();

    provide(ROOT, {
      boxed: () => props.variant === "boxed",
      headingLevel: () => props.headingLevel,
      orientation: () => props.orientation,
      disabled: () => props.disabled,
      // A single accordion closes its item only when it is collapsible.
      collapsible: () => multiple() || props.collapsible,
      isOpen: (item) => open.value.includes(item),
      onItemOpen: (item) =>
        value.set(multiple() ? [...open.value, item] : item),
      onItemClose: (item) => {
        if (multiple()) value.set(open.value.filter((each) => each !== item));
        else if (props.collapsible) value.set("");
      },
      triggers,
    });

    // Radix's AccordionImpl: the arrows along the orientation, Home and
    // End, over the triggers that are not disabled, in the page's order,
    // looping at either end.
    const onKeydown = (event: KeyboardEvent) => {
      if (!ACCORDION_KEYS.includes(event.key)) return;
      const target = event.target;
      const all = element.value
        ? [...element.value.querySelectorAll<HTMLElement>(`[${ITEM}]`)].filter(
            (node) => triggers.has(node),
          )
        : [];
      const usable = all.filter(
        (node) => !(node as HTMLButtonElement).disabled,
      );
      const index = usable.findIndex((node) => node === target);
      const count = usable.length;
      if (index === -1) return;
      event.preventDefault();
      let next = index;
      const ltr = direction.value === "ltr";
      const moveNext = () => {
        next = index + 1;
        if (next > count - 1) next = 0;
      };
      const movePrev = () => {
        next = index - 1;
        if (next < 0) next = count - 1;
      };
      const horizontal = props.orientation === "horizontal";
      const vertical = props.orientation === "vertical";
      switch (event.key) {
        case "Home":
          next = 0;
          break;
        case "End":
          next = count - 1;
          break;
        case "ArrowRight":
          if (horizontal) (ltr ? moveNext : movePrev)();
          break;
        case "ArrowDown":
          if (vertical) moveNext();
          break;
        case "ArrowLeft":
          if (horizontal) (ltr ? movePrev : moveNext)();
          break;
        case "ArrowUp":
          if (vertical) movePrev();
          break;
      }
      usable[next % count]?.focus();
    };

    return () => {
      const { class: className, onKeydown: theirs, ...rest } = attrs;
      const appClass = normalizeClass(className);
      const boxed = props.variant === "boxed";
      return h(
        Primitive,
        {
          as: "div",
          asChild: props.asChild,
          ...rest,
          // No class at all in the default form when the app gives none,
          // as React's draws it.
          ...classOf(boxed ? cn(ACCORDION_BOXED_CLASS, appClass) : appClass),
          "data-orientation": props.orientation,
          ref: (node: unknown) => {
            element.value =
              (node as { $el?: HTMLElement } | null)?.$el ??
              (node as HTMLElement | null);
          },
          // A disabled accordion moves no focus; the app's listener still
          // hears the key.
          onKeydown: props.disabled
            ? theirs
            : composed<KeyboardEvent>(theirs, onKeydown),
        },
        { default: () => slots.default?.() },
      );
    };
  },
});

/**
 * One section of a KozmosAccordion, named by its `value`: a `<div>`
 * holding its trigger and its content, open while the accordion's value
 * holds it. `disabled` (or a disabled accordion) takes it out of reach.
 */
export const KozmosAccordionItem = defineComponent({
  name: "KozmosAccordionItem",
  inheritAttrs: false,
  props: {
    asChild: { type: Boolean, default: undefined },
    disabled: { type: Boolean, default: false },
    value: { type: String, required: true },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const root = rootOf("AccordionItem");
    const open = () => root.isOpen(props.value);
    const disabled = () => root.disabled() || props.disabled;
    provide(ITEM_KEY, {
      open,
      disabled,
      triggerId: useId(),
      contentId: useId(),
      toggle: () => {
        if (open()) root.onItemClose(props.value);
        else root.onItemOpen(props.value);
      },
    });
    return () => {
      const { class: className, ...rest } = attrs;
      const appClass = normalizeClass(className);
      return h(
        Primitive,
        {
          as: "div",
          asChild: props.asChild,
          "data-state": state(open()),
          "data-disabled": disabled() ? "" : undefined,
          "data-orientation": root.orientation(),
          ...rest,
          ...classOf(
            root.boxed() ? appClass : cn(ACCORDION_ITEM_CLASS, appClass),
          ),
        },
        { default: () => slots.default?.() },
      );
    };
  },
});

/**
 * The section's trigger, in its heading (an h3, or the accordion's or its
 * own `heading-level`): a `<button>` that opens and closes the section.
 * In the boxed form, `#icon` is the mark at its start and `#label` the
 * small line over the title ("Step 1/5"), read before it. `loading` draws a
 * spinner where the chevron is, and marks the trigger busy and disabled
 * while it is set, in either form.
 */
export const KozmosAccordionTrigger = defineComponent({
  name: "KozmosAccordionTrigger",
  inheritAttrs: false,
  props: {
    loading: { type: Boolean, default: undefined },
    headingLevel: {
      type: Number as PropType<KozmosAccordionHeadingLevel>,
      default: undefined,
    },
    asChild: { type: Boolean, default: undefined },
  },
  slots: Object as SlotsType<{
    icon?: () => VNode[];
    label?: () => VNode[];
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const root = rootOf("AccordionTrigger");
    const item = itemOf("AccordionTrigger");
    const element = shallowRef<HTMLElement | null>(null);
    onMounted(() => {
      if (element.value) root.triggers.add(element.value);
    });
    onBeforeUnmount(() => {
      if (element.value) root.triggers.delete(element.value);
    });
    return () => {
      const { class: className, onClick, ...rest } = attrs;
      const boxed = root.boxed();
      const level =
        props.headingLevel ??
        root.headingLevel() ??
        ACCORDION_DEFAULT_HEADING_LEVEL;
      const open = item.open();
      const disabled = item.disabled();
      const spinner = accordionSpinner(boxed);
      const label = slots.label?.();
      const trigger = h(
        Primitive,
        {
          as: "button",
          asChild: props.asChild,
          [ITEM]: "",
          type: "button",
          // Radix names the content only while it is open (Collapsible 1.1.12).
          "aria-controls": open ? item.contentId : undefined,
          "aria-expanded": String(open),
          "data-state": state(open),
          "data-disabled": disabled ? "" : undefined,
          disabled,
          "aria-disabled": (open && !root.collapsible()) || undefined,
          "data-orientation": root.orientation(),
          id: item.triggerId,
          class: cn(accordionTriggerClass(boxed), normalizeClass(className)),
          ...rest,
          // Radix reads this same attribute to skip a trigger by keyboard.
          // After the app's, or its `disabled="false"` would make a loading
          // section pressable; only while loading, or it would clear the
          // item's own.
          ...(props.loading ? { disabled: true, "aria-busy": "true" } : {}),
          ref: (node: unknown) => {
            element.value =
              (node as { $el?: HTMLElement } | null)?.$el ??
              (node as HTMLElement | null);
          },
          onClick: composed<MouseEvent>(onClick, () => item.toggle()),
        },
        {
          default: () => [
            ...(boxed
              ? [
                  ...(slots.icon?.() ?? []),
                  h("span", { class: ACCORDION_TEXT_CLASS }, [
                    label
                      ? h("span", { class: ACCORDION_LABEL_CLASS }, label)
                      : null,
                    // Keeps the two lines apart in the trigger's name:
                    // WebKit runs one block into the next without it.
                    " ",
                    ...(slots.default?.() ?? []),
                  ]),
                ]
              : (slots.default?.() ?? [])),
            props.loading
              ? spinnerArc({ className: spinner.className, size: spinner.size })
              : h(ChevronDown, { class: accordionChevronClass(boxed) }),
          ],
        },
      );
      return h(
        `h${level}`,
        {
          class: accordionHeaderClass(boxed),
          "data-orientation": root.orientation(),
          "data-state": state(open),
          "data-disabled": disabled ? "" : undefined,
        },
        [trigger],
      );
    };
  },
});

/**
 * The section's content: a `region` named by its trigger, drawn hidden
 * while the section is closed, and kept while its closing animation runs
 * (Reka's `Presence`, Radix's). It measures itself whenever it opens or
 * closes, as Radix's Collapsible does, with its animation held off for that
 * read and, on the first drawing of an open section, kept off, and sets
 * `--radix-accordion-content-height` and `-width` for React's keyframes.
 * The app's class goes on the box inside it, as React's does; `force-mount`
 * keeps what it holds drawn while closed.
 */
export const KozmosAccordionContent = defineComponent({
  name: "KozmosAccordionContent",
  inheritAttrs: false,
  props: {
    asChild: { type: Boolean, default: undefined },
    /** Keeps what it holds drawn while closed, for an exit the app animates itself. */
    forceMount: {
      type: Boolean as unknown as PropType<true>,
      default: undefined,
    },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const root = rootOf("AccordionContent");
    const item = itemOf("AccordionContent");
    const presence = ref<{ present: boolean } | null>(null);
    const element = shallowRef<HTMLElement | null>(null);
    const present = () => !!props.forceMount || item.open();
    // What Presence says, as of the last measure: Radix's isPresent.
    const isPresent = ref(present());
    const height = ref(0);
    const width = ref(0);
    const isOpen = () => item.open() || isPresent.value;
    let mountAnimationPrevented = isOpen();
    let original:
      | { transitionDuration: string; animationName: string }
      | undefined;
    let frame = 0;
    const measure = (presentNow: boolean) => {
      const node = element.value;
      if (!node) return;
      original ||= {
        transitionDuration: node.style.transitionDuration,
        animationName: node.style.animationName,
      };
      // Its full size, with no animation or transition under way.
      node.style.transitionDuration = "0s";
      node.style.animationName = "none";
      const rect = node.getBoundingClientRect();
      height.value = rect.height;
      width.value = rect.width;
      // Any opening after the first drawing animates as it was set to.
      if (!mountAnimationPrevented) {
        node.style.transitionDuration = original.transitionDuration;
        node.style.animationName = original.animationName;
      }
      isPresent.value = presentNow;
    };
    const presentNow = () => presence.value?.present ?? present();
    // Radix's layout effect, as it is drawn and whenever it opens, closes
    // or its presence ends, then the frame after which it may animate.
    onMounted(() => {
      measure(presentNow());
      frame = requestAnimationFrame(() => (mountAnimationPrevented = false));
    });
    onBeforeUnmount(() => cancelAnimationFrame(frame));
    watch([item.open, presentNow], ([, now]) => measure(now), {
      flush: "post",
    });
    return () => {
      const { class: className, style, ...rest } = attrs;
      const boxed = root.boxed();
      const open = isOpen();
      const box = h(
        Primitive,
        {
          as: "div",
          asChild: props.asChild,
          "data-state": state(item.open()),
          "data-disabled": item.disabled() ? "" : undefined,
          id: item.contentId,
          hidden: !open,
          role: "region",
          "aria-labelledby": item.triggerId,
          "data-orientation": root.orientation(),
          class: accordionContentClass(boxed),
          ...rest,
          ref: (node: unknown) => {
            element.value =
              (node as { $el?: HTMLElement } | null)?.$el ??
              (node as HTMLElement | null);
          },
          style: [
            {
              "--radix-collapsible-content-height": height.value
                ? `${height.value}px`
                : undefined,
              "--radix-collapsible-content-width": width.value
                ? `${width.value}px`
                : undefined,
              "--radix-accordion-content-height":
                "var(--radix-collapsible-content-height)",
              "--radix-accordion-content-width":
                "var(--radix-collapsible-content-width)",
            },
            style,
          ],
        },
        {
          default: () =>
            open
              ? [
                  h(
                    "div",
                    {
                      class: cn(
                        accordionBodyClass(boxed),
                        normalizeClass(className),
                      ),
                    },
                    slots.default?.(),
                  ),
                ]
              : [],
        },
      );
      return h(
        Presence,
        { ref: presence, present: present(), forceMount: true },
        { default: () => [box] },
      );
    };
  },
});
