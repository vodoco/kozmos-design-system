/**
 * OnScreenKeyboard's recipe (decision 354, GAP-652): a screen with no keyboard
 * of its own, such as a kiosk's. What its keys are, how they type into a
 * field, and how arrows move between them, for every framework that draws
 * one: React's `OnScreenKeyboard` and Vue's `KozmosOnScreenKeyboard`.
 * Framework-free (`recipes.framework-free.test.ts`).
 */

/** One alphabet's keys. */
export interface OnScreenKeyboardLayout {
  /** What `layout` and `onLayoutChange` name it by: "de". */
  id: string;
  /** Its language in its own words, said by the key that goes to it. */
  label: string;
  /** The language of its letters, for a screen reader. Defaults to `id`. */
  lang?: string;
  /** Its letters, a row at a time, a space between two keys. Three rows. */
  rows: readonly string[];
}

export const ON_SCREEN_KEYBOARD_ENGLISH: OnScreenKeyboardLayout = {
  id: "en",
  label: "English",
  rows: ["q w e r t y u i o p", "a s d f g h j k l", "z x c v b n m"],
};
export const ON_SCREEN_KEYBOARD_GERMAN: OnScreenKeyboardLayout = {
  id: "de",
  label: "Deutsch",
  rows: ["q w e r t z u i o p ü", "a s d f g h j k l ö ä", "y x c v b n m ß"],
};
export const ON_SCREEN_KEYBOARD_FRENCH: OnScreenKeyboardLayout = {
  id: "fr",
  label: "Français",
  rows: ["a z e r t y u i o p", "q s d f g h j k l m", "w x c v b n é è à"],
};
export const ON_SCREEN_KEYBOARD_SPANISH: OnScreenKeyboardLayout = {
  id: "es",
  label: "Español",
  rows: ["q w e r t y u i o p", "a s d f g h j k l ñ", "z x c v b n m"],
};
export const ON_SCREEN_KEYBOARD_TURKISH: OnScreenKeyboardLayout = {
  id: "tr",
  label: "Türkçe",
  rows: [
    "q w e r t y u ı o p ğ ü",
    "a s d f g h j k l ş i",
    "z x c v b n m ö ç",
  ],
};
export const ON_SCREEN_KEYBOARD_RUSSIAN: OnScreenKeyboardLayout = {
  id: "ru",
  label: "Русский",
  rows: [
    "й ц у к е н г ш щ з х ъ",
    "ф ы в а п р о л д ж э",
    "я ч с м и т ь б ю",
  ],
};
export const ON_SCREEN_KEYBOARD_ARABIC: OnScreenKeyboardLayout = {
  id: "ar",
  label: "العربية",
  rows: [
    "ض ص ث ق ف غ ع ه خ ح ج د",
    "ش س ي ب ل ا ت ن م ك ط ذ",
    "ئ ء ؤ ر ى ة و ز ظ",
  ],
};

const SYMBOLS = ["1 2 3 4 5 6 7 8 9 0", '- / : ( ) & @ "', ". , ? ! '"];

/** What the keys that are not letters are called, in the page's language. */
export interface OnScreenKeyboardLabels {
  /** The keyboard's own name. */
  keyboard: string;
  delete: string;
  space: string;
  /** The key that turns to numbers and signs, and the one that turns back:
   *  what is drawn on each, and what each is called. */
  numbers: string;
  numbersName: string;
  letters: string;
  lettersName: string;
  /** The key that goes to the next alphabet, given that one's own label. */
  nextLayout: (label: string) => string;
}

export const ON_SCREEN_KEYBOARD_LABELS: OnScreenKeyboardLabels = {
  keyboard: "Keyboard",
  delete: "Delete",
  space: "Space",
  numbers: "123",
  numbersName: "Numbers and signs",
  letters: "ABC",
  lettersName: "Letters",
  nextLayout: (label) => `Keyboard language, next: ${label}`,
};

export type OnScreenKey = {
  kind: "text" | "signs" | "delete" | "layout" | "space" | "enter";
  /** What it types, for `text` and `space`. */
  text?: string;
  /** What is drawn on it, where that is words. */
  face?: string;
  /** What it is called, where that is not its face. */
  name?: string;
};

/**
 * The rows of keys as drawn: the letters or the signs, with the key that
 * turns from one to the other and Delete around the third row, and under them
 * the next alphabet's key, where there is one, the space and Enter.
 */
export function onScreenKeys(
  layout: OnScreenKeyboardLayout,
  next: OnScreenKeyboardLayout | undefined,
  signs: boolean,
  labels: OnScreenKeyboardLabels,
  enter: string,
): OnScreenKey[][] {
  const [first, second, third] = (signs ? SYMBOLS : layout.rows).map((row) =>
    row
      .split(" ")
      .filter(Boolean)
      .map((text): OnScreenKey => ({ kind: "text", text, face: text })),
  );
  return [
    first,
    second,
    [
      {
        kind: "signs",
        face: signs ? labels.letters : labels.numbers,
        name: signs ? labels.lettersName : labels.numbersName,
      },
      ...third,
      { kind: "delete", name: labels.delete },
    ],
    [
      ...(next
        ? [{ kind: "layout", name: labels.nextLayout(next.label) } as const]
        : []),
      { kind: "space", text: " ", name: labels.space },
      { kind: "enter", face: enter },
    ],
  ];
}

/**
 * How many letters wide the keyboard is: its widest row, the third with room
 * for a letter and a half at each end. Every letter is as wide as every other,
 * whatever its row, and the keys at both ends keep their width as the letters
 * turn to signs, so they stay under the finger.
 */
export function onScreenKeyboardWidths({ rows }: OnScreenKeyboardLayout) {
  const letters = rows.map((row) => row.split(" ").filter(Boolean).length);
  const keys = Math.max(10, letters[0], letters[1], letters[2] + 3);
  return { "--kz-keys": keys, "--kz-side": (keys - letters[2]) / 2 };
}

/** A key's place among its row's, which is its own however the alphabet turns:
 *  a key that turns it stays the same button, with the focus it had. */
export const onScreenKeyId = ({ kind }: OnScreenKey, place: number) =>
  kind === "text" ? place : kind;

/* The field */

export type OnScreenKeyboardField = HTMLInputElement | HTMLTextAreaElement;

const writable = (field: OnScreenKeyboardField | null | undefined) =>
  field && !field.disabled && !field.readOnly ? field : undefined;

/** The field's value with what is selected in it replaced, as typing does: at
 *  the caret, no longer than its `maxLength`, and told as an `input` event. */
function replace(
  field: OnScreenKeyboardField,
  start: number,
  end: number,
  text: string,
) {
  const before = field.value;
  const value = before.slice(0, start) + text + before.slice(end);
  if (value === before) return;
  if (
    field.maxLength >= 0 &&
    value.length > field.maxLength &&
    value.length > before.length
  )
    return;
  // The element's own setter: React puts one of its own over `value`, and
  // takes a value set through that for one it already knows.
  Object.getOwnPropertyDescriptor(
    Object.getPrototypeOf(field),
    "value",
  )!.set!.call(field, value);
  // An email or a number field keeps no caret to set.
  if (field.selectionStart !== null)
    field.setSelectionRange(start + text.length, start + text.length);
  field.dispatchEvent(
    new InputEvent("input", {
      bubbles: true,
      inputType: text ? "insertText" : "deleteContentBackward",
      data: text || null,
    }),
  );
}

const caret = (field: OnScreenKeyboardField) => {
  const start = field.selectionStart ?? field.value.length;
  return [start, field.selectionEnd ?? start] as const;
};

export function typeOnScreenKey(
  field: OnScreenKeyboardField | null | undefined,
  key: OnScreenKey,
) {
  const open = writable(field);
  if (!open) return;
  const [start, end] = caret(open);
  if (key.kind === "text" || key.kind === "space")
    replace(open, start, end, key.text!);
  else if (key.kind === "delete") {
    // What is selected, else the character before the caret, whole.
    const last = Array.from(open.value.slice(0, start)).pop() ?? "";
    replace(open, start === end ? start - last.length : start, end, "");
  } else if (key.kind === "enter") {
    // Enter as the field's own: the app's `keydown` hears it, and unless it
    // prevents it a form is sent, or a text area goes to its next line.
    const down = new KeyboardEvent("keydown", {
      key: "Enter",
      code: "Enter",
      bubbles: true,
      cancelable: true,
    });
    if (!open.dispatchEvent(down)) return;
    if (open.tagName === "TEXTAREA") replace(open, start, end, "\n");
    else open.form?.requestSubmit();
  }
}

/* The arrows */

/**
 * The key an arrow, Home or End goes to, from the one that has the focus: the
 * next in its row, or the nearest in the row over or under it. The keyboard is
 * one stop for Tab.
 */
export function nextOnScreenKey(
  from: HTMLElement,
  key: string,
): HTMLElement | undefined {
  const row = from.parentElement!;
  const keys = (of: Element) => Array.from(of.children) as HTMLElement[];
  const all = keys(row);
  const at = all.indexOf(from);
  if (key === "ArrowLeft") return all[at - 1];
  if (key === "ArrowRight") return all[at + 1];
  if (key === "Home") return all[0];
  if (key === "End") return all[all.length - 1];
  const other =
    key === "ArrowUp"
      ? row.previousElementSibling
      : key === "ArrowDown"
        ? row.nextElementSibling
        : null;
  if (!other) return undefined;
  const middle = (of: HTMLElement) => {
    const box = of.getBoundingClientRect();
    return box.left + box.width / 2;
  };
  const here = middle(from);
  return keys(other).reduce((best, one) =>
    Math.abs(middle(one) - here) < Math.abs(middle(best) - here) ? one : best,
  );
}

/** Delete held: the wait before it goes on by itself, then each one's. */
export const ON_SCREEN_KEY_HOLD_MS = 500;
export const ON_SCREEN_KEY_REPEAT_MS = 80;

/* The classes: owned CSS (`owned-kiosk.css`). */

export const ON_SCREEN_KEYBOARD_CLASS = "kozmos-keyboard";
export const ON_SCREEN_KEYBOARD_ROW_CLASS = "kozmos-keyboard-row";
export const onScreenKeyClass = ({ kind }: OnScreenKey) =>
  kind === "enter"
    ? "kozmos-keyboard-key kozmos-keyboard-enter kozmos-button-default"
    : kind === "text"
      ? "kozmos-keyboard-key"
      : kind === "space"
        ? "kozmos-keyboard-key kozmos-keyboard-space"
        : "kozmos-keyboard-key kozmos-keyboard-side";
