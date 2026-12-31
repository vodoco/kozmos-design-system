/**
 * A context menu's header (GAP-499): the picker of what the menu acts on, a
 * Combobox or a Select, above the rows and outside their `role="menu"`,
 * where a field may stand. Its classes, and what focus, a press and a key do
 * between the two, for every framework that draws one: React's
 * `ContextMenuContent` and Vue's `KozmosContextMenuContent`. The panel holds
 * the header, then the rows, in that order. Framework-free
 * (`recipes.framework-free.test.ts`).
 */

/**
 * The panel with a header: wide enough for a field, and the panel role's
 * corner, 24, with the field's 16 the difference of 8 in from it (decision
 * 313).
 */
export const menuHeadedContentClass = "min-w-64 rounded-panel p-2";
/** While its list is open the rows take no pointer (owned-overlays.css). */
export const MENU_HEADER_CLASS = "kozmos-menu-header";
/** The rows, 12 in from the panel's edge, as in a menu with no header. */
export const menuHeadedRowsClass = "p-1 pt-2";
/** A Combobox's list, which stays in reach over a modal menu. */
export const MENU_HEADER_POPUP = "[data-combobox-popup]";

const OPEN_LIST = '[aria-expanded="true"]';
const CONTROLS =
  "a[href], button, input:not([type=hidden]), select, textarea, [tabindex]";
const controlsOf = (header: Element) =>
  [...header.querySelectorAll<HTMLElement>(CONTROLS)].filter(
    (control) => control.tabIndex >= 0 && !control.matches(":disabled"),
  );
/** The rows' own that can be chosen, none of a submenu's. */
const rowsOf = (rows: Element) =>
  [
    ...rows.querySelectorAll<HTMLElement>(
      '[role^="menuitem"]:not([data-disabled])',
    ),
  ].filter((row) => row.closest('[role="menu"]') === rows);

interface HeaderKey {
  altKey: boolean;
  ctrlKey: boolean;
  key: string;
  metaKey: boolean;
  nativeEvent?: { isComposing?: boolean };
  isComposing?: boolean;
  preventDefault: () => void;
  shiftKey: boolean;
  stopPropagation: () => void;
  target: EventTarget | null;
}

/** One panel's header, from its opening to its closing. */
export const createMenuHeader = () => {
  // The menu, not a hand, is giving the header focus.
  let hushed = false;
  const focus = (header: Element) => {
    const first = controlsOf(header)[0];
    if (!first) return false;
    hushed = true;
    first.focus({ preventScroll: true });
    hushed = false;
    // What is typed takes the name's place.
    (first as Partial<HTMLInputElement>).select?.();
    return true;
  };

  return {
    /**
     * Whatever gives the panel focus gives it to the header: the menu as it
     * opens, and a row the pointer leaves. A header with focus keeps it. And
     * a press that shuts the header's list ends with it: a menu chooses the
     * row a pointer is let go on, wherever it went down. Returns its undoing.
     */
    head(panel: HTMLElement) {
      const doc = panel.ownerDocument;
      const headerOf = () => panel.querySelector(`.${MENU_HEADER_CLASS}`);
      const own = panel.focus;
      Object.defineProperty(panel, "focus", {
        configurable: true,
        value: (options?: FocusOptions) => {
          const header = headerOf();
          if (header?.contains(doc.activeElement)) return;
          if (!header || !focus(header)) own.call(panel, options);
        },
      });
      let shuts = false;
      const down = () => {
        shuts = !!headerOf()?.querySelector(OPEN_LIST);
      };
      const up = (event: Event) => {
        if (shuts) event.stopPropagation();
      };
      doc.addEventListener("pointerdown", down, true);
      panel.addEventListener("pointerup", up, true);
      return () => {
        delete (panel as Partial<HTMLElement>).focus;
        doc.removeEventListener("pointerdown", down, true);
        panel.removeEventListener("pointerup", up, true);
      };
    },
    /**
     * The header's, before its field hears it: a Combobox opens its list on
     * focus, which would cover the rows as the menu opens.
     */
    focusCapture(event: { stopPropagation: () => void }) {
      if (hushed) event.stopPropagation();
    },
    /** A press on a Combobox that has focus and is shut opens it. */
    click(event: { target: EventTarget | null }) {
      const field = event.target as Element;
      if (!field.matches('input[role="combobox"][aria-expanded="false"]'))
        return;
      // It is told of the focus it did not hear: React hears `focusin`.
      field.dispatchEvent(new FocusEvent("focus"));
      field.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    },
    /**
     * A key in the panel, before anything in it hears it: true when it was
     * the header's. Down goes from the header to the first row, unless its
     * list is open, and Up from the first row back. Tab goes through the
     * header's controls and on to the first row, Shift+Tab back.
     */
    keyDownCapture(event: HeaderKey, panel: Element) {
      const { key, shiftKey } = event;
      if (event.altKey || event.ctrlKey || event.metaKey) return false;
      if ((event.nativeEvent ?? event).isComposing) return false;
      const [header, rows] = panel.children;
      const target = event.target as Element;
      const choices = rowsOf(rows);
      if (header.contains(target)) {
        if (key === "Tab") {
          const controls = controlsOf(header);
          if (target !== controls[shiftKey ? 0 : controls.length - 1])
            return false;
        } else if (
          key !== "ArrowDown" ||
          shiftKey ||
          header.querySelector(OPEN_LIST)
        )
          return false;
        if (!shiftKey) choices[0]?.focus();
      } else {
        if (target.closest('[role="menu"]') !== rows) return false;
        if (key === "Tab" ? !shiftKey : key !== "ArrowUp" || shiftKey)
          return false;
        if (key === "ArrowUp" && target !== choices[0]) return false;
        if (!focus(header)) return false;
      }
      event.preventDefault();
      event.stopPropagation();
      return true;
    },
    /**
     * Every other key pressed in the header is its field's: the menu finds
     * no row by a letter, and leaves Tab alone. Escape is the layers'.
     */
    keyDown(event: { key: string; stopPropagation: () => void }) {
      if (event.key !== "Escape") event.stopPropagation();
    },
    /**
     * What to say when the menu's name changes, its target chosen: the name,
     * once, while focus is in a text field, which a screen reader does not
     * read again. A Select's button takes focus back and is read with its
     * new value, so nothing more is said.
     */
    says(name: string | undefined, doc: Document) {
      return doc.activeElement?.matches("input, textarea") ? name : undefined;
    },
  };
};
