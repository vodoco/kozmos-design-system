import {
  defineComponent,
  h,
  isRef,
  normalizeClass,
  onBeforeUnmount,
  ref,
  toRaw,
  type PropType,
  type SlotsType,
} from "vue";
import { Delete, Globe01 } from "@kozmos-ds/icons/vue";
import {
  cn,
  nextOnScreenKey,
  ON_SCREEN_KEY_HOLD_MS,
  ON_SCREEN_KEY_REPEAT_MS,
  ON_SCREEN_KEYBOARD_CLASS,
  ON_SCREEN_KEYBOARD_ENGLISH,
  ON_SCREEN_KEYBOARD_LABELS,
  ON_SCREEN_KEYBOARD_ROW_CLASS,
  onScreenKeyboardWidths,
  onScreenKeyClass,
  onScreenKeyId,
  onScreenKeys,
  typeOnScreenKey,
  type OnScreenKey,
  type OnScreenKeyboardField,
} from "#kozmos-recipes";
import { callAll } from "../shared/listeners";
import type {
  KozmosOnScreenKeyboardLabels,
  KozmosOnScreenKeyboardLayout,
  KozmosOnScreenKeyboardTarget,
} from "./types";

const FIELD = "input, textarea";

/** The field a target is, or the one a component draws. */
function fieldOf(target: unknown): OnScreenKeyboardField | null {
  let value = toRaw(target) as unknown;
  if (isRef(value)) value = value.value;
  if (value && typeof value === "object" && !(value instanceof Element))
    value =
      "$el" in value ? value.$el : "current" in value ? value.current : null;
  return value instanceof Element
    ? value.matches(FIELD)
      ? (value as OnScreenKeyboardField)
      : value.querySelector<OnScreenKeyboardField>(FIELD)
    : null;
}

/**
 * Vue's counterpart of React's OnScreenKeyboard, from the same recipe
 * (`recipes/on-screen-keyboard.ts`): a keyboard on the screen, for a screen
 * that has none of its own, such as a kiosk's. It types into `target` as a
 * real one does: at the caret, over what is selected, as `input` events, and
 * Enter is the field's own Enter. The field keeps the focus. Give the field
 * `inputmode="none"`, so the device's own keyboard stays away.
 */
export const KozmosOnScreenKeyboard = defineComponent({
  name: "KozmosOnScreenKeyboard",
  inheritAttrs: false,
  props: {
    /** The field it types in: a template ref on KozmosSearchBar, or an input. */
    target: {
      type: null as unknown as PropType<KozmosOnScreenKeyboardTarget>,
      required: true,
    },
    /** The alphabets, in the order its language key goes through them. With
     *  one, the key is not drawn. English when you give none. */
    layouts: {
      type: Array as PropType<readonly KozmosOnScreenKeyboardLayout[]>,
      default: (): readonly KozmosOnScreenKeyboardLayout[] => [
        ON_SCREEN_KEYBOARD_ENGLISH,
      ],
    },
    /** The alphabet shown, by its `id`, when you keep it yourself:
     *  `v-model:layout`. */
    layout: { type: String, default: undefined },
    /** The alphabet it starts with, else the first. */
    defaultLayout: { type: String, default: undefined },
    /** What Enter says: what it does in this field. */
    enterLabel: { type: String, default: "Search" },
    /** What its other keys are called, in the page's language. */
    labels: {
      type: Object as PropType<Partial<KozmosOnScreenKeyboardLabels>>,
      default: undefined,
    },
  },
  emits: {
    /** React's onLayoutChange: the alphabet its language key went to. */
    "update:layout": (_id: string) => true,
  },
  slots: Object as SlotsType<Record<never, never>>,
  setup(props, { attrs, emit }) {
    const own = ref(props.defaultLayout);
    const signs = ref(false);
    /** The key Tab comes to: where the focus last was. */
    const stop = ref("0.0");
    /** The key a pointer went down on: its click has typed already. */
    let pressed: EventTarget | null = null;
    let held: ReturnType<typeof setTimeout> | undefined;
    const letGo = () => clearTimeout(held);
    onBeforeUnmount(letGo);

    /** The alphabet shown, and the next where there is one. */
    const alphabets = () => {
      const { layouts } = props;
      const at = Math.max(
        0,
        layouts.findIndex(({ id }) => id === (props.layout ?? own.value)),
      );
      return {
        shown: layouts[at] ?? ON_SCREEN_KEYBOARD_ENGLISH,
        next:
          layouts.length > 1 ? layouts[(at + 1) % layouts.length] : undefined,
      };
    };
    const press = (key: OnScreenKey) => {
      const { next } = alphabets();
      if (key.kind === "signs") signs.value = !signs.value;
      else if (key.kind === "layout" && next) {
        signs.value = false;
        own.value = next.id;
        emit("update:layout", next.id);
      } else typeOnScreenKey(fieldOf(props.target), key);
    };
    const hold = (key: OnScreenKey, wait: number) => {
      held = setTimeout(() => {
        press(key);
        hold(key, ON_SCREEN_KEY_REPEAT_MS);
      }, wait);
    };

    return () => {
      const { class: className, style, onKeydown, ...rest } = attrs;
      const words = { ...ON_SCREEN_KEYBOARD_LABELS, ...props.labels };
      const { shown, next } = alphabets();
      const rows = onScreenKeys(
        shown,
        next,
        signs.value,
        words,
        props.enterLabel,
      );
      const reached = rows.some((row, r) =>
        row.some((_, c) => stop.value === `${r}.${c}`),
      )
        ? stop.value
        : "0.0";
      return h(
        "div",
        {
          role: "group",
          "aria-label": words.keyboard,
          // Its keys stand where a real keyboard has them, in every language.
          dir: "ltr",
          class: cn(ON_SCREEN_KEYBOARD_CLASS, normalizeClass(className)),
          style: [onScreenKeyboardWidths(shown), style],
          onKeydown: (event: KeyboardEvent) => {
            callAll(onKeydown, event);
            pressed = null;
            if (
              event.defaultPrevented ||
              !(event.target instanceof HTMLElement)
            )
              return;
            const key = nextOnScreenKey(event.target, event.key);
            if (!key) return;
            event.preventDefault();
            key.focus();
          },
          ...rest,
        },
        rows.map((row, r) =>
          h(
            "div",
            { key: r, class: ON_SCREEN_KEYBOARD_ROW_CLASS },
            row.map((key, c) =>
              h(
                "button",
                {
                  key: onScreenKeyId(key, c),
                  type: "button",
                  class: onScreenKeyClass(key),
                  "aria-label": key.name,
                  lang:
                    key.kind === "text" && !signs.value
                      ? (shown.lang ?? shown.id)
                      : undefined,
                  tabindex: reached === `${r}.${c}` ? 0 : -1,
                  onFocus: () => {
                    stop.value = `${r}.${c}`;
                  },
                  // The field keeps the focus and its caret.
                  onMousedown: (event: Event) => event.preventDefault(),
                  onContextmenu: (event: Event) => event.preventDefault(),
                  // A key types as it goes down, as a real one does, so a
                  // second finger that lands before the first lifts is not
                  // lost.
                  onPointerdown: (event: PointerEvent) => {
                    if (event.button !== 0) return;
                    pressed = event.currentTarget;
                    press(key);
                    letGo();
                    if (key.kind === "delete") hold(key, ON_SCREEN_KEY_HOLD_MS);
                  },
                  onPointerup: letGo,
                  onPointercancel: letGo,
                  onPointerleave: letGo,
                  // From a keyboard, or a screen reader, there is only a
                  // click.
                  onClick: (event: MouseEvent) => {
                    const typed = pressed === event.currentTarget;
                    pressed = null;
                    if (!typed) press(key);
                  },
                },
                [
                  key.kind === "delete"
                    ? h(Delete, { "aria-hidden": "true" })
                    : key.kind === "layout"
                      ? h(Globe01, { "aria-hidden": "true" })
                      : key.face,
                ],
              ),
            ),
          ),
        ),
      );
    };
  },
});
