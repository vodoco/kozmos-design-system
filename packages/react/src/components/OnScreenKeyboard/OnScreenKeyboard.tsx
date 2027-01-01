import React from "react";
import { Delete, Globe01 } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import {
  nextOnScreenKey,
  ON_SCREEN_KEY_HOLD_MS,
  ON_SCREEN_KEY_REPEAT_MS,
  ON_SCREEN_KEYBOARD_ARABIC,
  ON_SCREEN_KEYBOARD_CLASS,
  ON_SCREEN_KEYBOARD_ENGLISH,
  ON_SCREEN_KEYBOARD_FRENCH,
  ON_SCREEN_KEYBOARD_GERMAN,
  ON_SCREEN_KEYBOARD_LABELS,
  ON_SCREEN_KEYBOARD_ROW_CLASS,
  ON_SCREEN_KEYBOARD_RUSSIAN,
  ON_SCREEN_KEYBOARD_SPANISH,
  ON_SCREEN_KEYBOARD_TURKISH,
  onScreenKeyboardWidths,
  onScreenKeyClass,
  onScreenKeyId,
  onScreenKeys,
  typeOnScreenKey,
  type OnScreenKey,
  type OnScreenKeyboardField,
  type OnScreenKeyboardLabels,
  type OnScreenKeyboardLayout,
} from "../../recipes/on-screen-keyboard";

export {
  ON_SCREEN_KEYBOARD_ARABIC,
  ON_SCREEN_KEYBOARD_ENGLISH,
  ON_SCREEN_KEYBOARD_FRENCH,
  ON_SCREEN_KEYBOARD_GERMAN,
  ON_SCREEN_KEYBOARD_RUSSIAN,
  ON_SCREEN_KEYBOARD_SPANISH,
  ON_SCREEN_KEYBOARD_TURKISH,
};
export type { OnScreenKeyboardLabels, OnScreenKeyboardLayout };

const ENGLISH = [ON_SCREEN_KEYBOARD_ENGLISH];

export interface OnScreenKeyboardProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "children"
> {
  /** The field it types in, such as SearchBar's `ref`. Give that field
   *  `inputMode="none"`, so the device's own keyboard stays away. */
  target: React.RefObject<OnScreenKeyboardField | null>;
  /** The alphabets, in the order its language key goes through them. With
   *  one, the key is not drawn. English when you give none. */
  layouts?: readonly OnScreenKeyboardLayout[];
  /** The alphabet shown, by its `id`, when you keep it yourself. */
  layout?: string;
  /** The alphabet it starts with, else the first. */
  defaultLayout?: string;
  onLayoutChange?: (id: string) => void;
  /** What Enter says: what it does in this field. */
  enterLabel?: string;
  /** What its other keys are called, in the page's language. */
  labels?: Partial<OnScreenKeyboardLabels>;
}

/**
 * A keyboard on the screen, for a screen that has none of its own, such as a
 * kiosk's. It types into your field as a real one does: at the caret, over
 * what is selected, as `input` events, and Enter is the field's own Enter. The
 * field keeps the focus. A phone or a tablet brings its own keyboard: leave it
 * to them.
 */
const OnScreenKeyboard = React.forwardRef<
  HTMLDivElement,
  OnScreenKeyboardProps
>(
  (
    {
      className,
      defaultLayout,
      enterLabel = "Search",
      labels,
      layout,
      layouts = ENGLISH,
      onKeyDown,
      onLayoutChange,
      style,
      target,
      ...props
    },
    ref,
  ) => {
    const [own, setOwn] = React.useState(defaultLayout);
    const [signs, setSigns] = React.useState(false);
    /** The key Tab comes to: where the focus last was. */
    const [stop, setStop] = React.useState("0.0");
    /** The key a pointer went down on: its click has typed already. */
    const pressed = React.useRef<HTMLElement | null>(null);
    const held = React.useRef<ReturnType<typeof setTimeout>>(undefined);
    const letGo = () => clearTimeout(held.current);
    React.useEffect(() => letGo, []);

    const words = { ...ON_SCREEN_KEYBOARD_LABELS, ...labels };
    const at = Math.max(
      0,
      layouts.findIndex(({ id }) => id === (layout ?? own)),
    );
    const shown = layouts[at] ?? ON_SCREEN_KEYBOARD_ENGLISH;
    const next =
      layouts.length > 1 ? layouts[(at + 1) % layouts.length] : undefined;
    const rows = onScreenKeys(shown, next, signs, words, enterLabel);
    const reached = rows.some((row, r) =>
      row.some((_, c) => stop === `${r}.${c}`),
    )
      ? stop
      : "0.0";

    const press = (key: OnScreenKey) => {
      if (key.kind === "signs") setSigns(!signs);
      else if (key.kind === "layout" && next) {
        setSigns(false);
        setOwn(next.id);
        onLayoutChange?.(next.id);
      } else typeOnScreenKey(target.current, key);
    };
    const hold = (key: OnScreenKey, wait: number) => {
      held.current = setTimeout(() => {
        press(key);
        hold(key, ON_SCREEN_KEY_REPEAT_MS);
      }, wait);
    };

    return (
      <div
        ref={ref}
        role="group"
        aria-label={words.keyboard}
        // Its keys stand where a real keyboard has them, in every language.
        dir="ltr"
        className={cn(ON_SCREEN_KEYBOARD_CLASS, className)}
        style={
          {
            ...onScreenKeyboardWidths(shown),
            ...style,
          } as React.CSSProperties
        }
        onKeyDown={(event) => {
          onKeyDown?.(event);
          pressed.current = null;
          if (event.defaultPrevented || !(event.target instanceof HTMLElement))
            return;
          const key = nextOnScreenKey(event.target, event.key);
          if (!key) return;
          event.preventDefault();
          key.focus();
        }}
        {...props}
      >
        {rows.map((row, r) => (
          <div key={r} className={ON_SCREEN_KEYBOARD_ROW_CLASS}>
            {row.map((key, c) => (
              <button
                key={onScreenKeyId(key, c)}
                type="button"
                className={onScreenKeyClass(key)}
                aria-label={key.name}
                lang={
                  key.kind === "text" && !signs
                    ? (shown.lang ?? shown.id)
                    : undefined
                }
                tabIndex={reached === `${r}.${c}` ? 0 : -1}
                onFocus={() => setStop(`${r}.${c}`)}
                // The field keeps the focus and its caret.
                onMouseDown={(event) => event.preventDefault()}
                onContextMenu={(event) => event.preventDefault()}
                // A key types as it goes down, as a real one does, so a
                // second finger that lands before the first lifts is not lost.
                onPointerDown={(event) => {
                  if (event.button !== 0) return;
                  pressed.current = event.currentTarget;
                  press(key);
                  letGo();
                  if (key.kind === "delete") hold(key, ON_SCREEN_KEY_HOLD_MS);
                }}
                onPointerUp={letGo}
                onPointerCancel={letGo}
                onPointerLeave={letGo}
                // From a keyboard, or a screen reader, there is only a click.
                onClick={(event) => {
                  const typed = pressed.current === event.currentTarget;
                  pressed.current = null;
                  if (!typed) press(key);
                }}
              >
                {key.kind === "delete" ? (
                  <Delete aria-hidden="true" />
                ) : key.kind === "layout" ? (
                  <Globe01 aria-hidden="true" />
                ) : (
                  key.face
                )}
              </button>
            ))}
          </div>
        ))}
      </div>
    );
  },
);
OnScreenKeyboard.displayName = "OnScreenKeyboard";

export { OnScreenKeyboard };
