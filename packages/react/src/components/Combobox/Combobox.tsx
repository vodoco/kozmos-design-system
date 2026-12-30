import React from "react";
import { DismissableLayer } from "@radix-ui/react-dismissable-layer";
import {
  FIELD_POPUP_MAX_HEIGHT,
  FieldPopupAnchor,
  FieldPopupContent,
  FieldPopupDrawn,
  FieldPopupRoot,
  FieldPopupStatus,
  keepFieldFocus,
} from "./field-popup";
import {
  FIELD_ACTION,
  FIELD_ACTIONS_ROW,
  fieldActionsRoom,
} from "./field-actions";
import {
  MapShellPresentationContext,
  scrollbarFor,
} from "../AdaptiveMapShell/map-shell-presentation";
import { ChevronDown, XClose } from "@kozmos-ds/icons";
import { cn, mergeAriaIds } from "../../utils";
import { OptionRow } from "../Listbox/OptionRow";
import {
  groupOf,
  orderByGroup,
  renderOptionGroups,
  scrollOptionIntoView,
} from "../Listbox/option-groups";
import { useKozmosAnalytics } from "../../utils/analytics";
import {
  COMBOBOX_ACTION_ICON_CLASS,
  COMBOBOX_ACTION_LABEL_CLASS,
  COMBOBOX_ACTIONS_START_CLASS,
  COMBOBOX_EMPTY_CLASS,
  COMBOBOX_INPUT_CLASS,
  COMBOBOX_LIST_CLASS,
  COMBOBOX_POPUP_CLASS,
  COMBOBOX_POPUP_INLINE_CLASS,
  comboboxQuery,
  defaultFilterOption,
  COMBOBOX_ACTION_GLYPH_CLASS,
  FIELD_CHEVRON_CLASS,
  FIELD_CHEVRON_OPEN_CLASS,
  firstAutomaticKey,
  popupEntryKey as entryKey,
  selectName,
  validPopupActions,
  type PopupEntryOf,
} from "../../recipes/combobox";
import { OPTION_CLASS, nextEnabledIndex } from "../../recipes/option";
import { firstEnabledIndex } from "../../recipes/listbox";
import { useInputModality } from "../../utils/input-modality";
import { FieldWrapper, type MixedValueProps } from "../FieldWrapper";
import { inputVariants, type InputStatus } from "../Input/inputVariants";

export interface ComboboxOption {
  description?: string;
  disabled?: boolean;
  /**
   * The group the option is listed under (GAP-192). Options with no group
   * come first, unlabelled; then the groups, in the order they first appear,
   * each under its group's label, a `role="group"` named by it. The arrow
   * keys move through the options as they are drawn and never stop on a
   * label. While the list is filtered, a group's label stays as long as any
   * of its options matches. The name is trimmed, and a blank one is no group.
   * Combobox, Listbox and MultiSelect all take it.
   */
  group?: string;
  label: string;
  /**
   * A leading Avatar, drawn before the label (decision 215, GAP-282): a
   * logo or a photo by its `src`, or its `initials` when it has none or it
   * does not load (by default the label's first letters). It is decoration:
   * the label stays the option's accessible name. Combobox, Listbox and
   * MultiSelect all take it.
   */
  media?: ComboboxOptionMedia;
  /**
   * What the option shows at its end, before the check (GAP-260): a
   * property's type, a count. Muted, and read after the label and the
   * description. Combobox, Listbox and MultiSelect all take it.
   */
  trailing?: React.ReactNode;
  value: string;
}

/** An option's leading Avatar (decision 215): its image, or its initials. */
export interface ComboboxOptionMedia {
  /** The image: a client's logo, a person's photo. */
  src?: string;
  /** Drawn when there is no image, or until it loads; the label's first letters by default. */
  initials?: string;
}

export interface ComboboxPopupAction {
  /** Stable nonblank identity. All commands sharing a duplicate ID are omitted. */
  id: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  onAction: () => void;
}
const NO_ACTIONS: ComboboxPopupAction[] = [];
type PopupEntry = PopupEntryOf<ComboboxOption, ComboboxPopupAction>;

export interface ComboboxProps
  extends
    Omit<
      React.InputHTMLAttributes<HTMLInputElement>,
      "children" | "defaultValue" | "onChange" | "value"
    >,
    MixedValueProps {
  clearable?: boolean;
  clearLabel?: string;
  openLabel?: string;
  closeLabel?: string;
  /** Keep legacy generic analytics by default; sensitive place pickers must omit values. */
  includeValueInAnalytics?: boolean;
  defaultInputValue?: string;
  defaultValue?: string;
  emptyText?: string;
  error?: boolean | string;
  filterOption?: (option: ComboboxOption, inputValue: string) => boolean;
  helperText?: string;
  inputValue?: string;
  label?: string;
  onInputValueChange?: (value: string) => void;
  onValueChange?: (value: string, option?: ComboboxOption) => void;
  options: ComboboxOption[];
  /** Unfiltered action choices after suggestions. Share arrow/Enter navigation, but never become a value/query. */
  popupActions?: ComboboxPopupAction[];
  /** Inline participates in a sheet's scroll/layout instead of overlaying later fields. */
  popupLayout?: "overlay" | "inline";
  status?: InputStatus;
  value?: string;
  wrapperClassName?: string;
}

/** The overlay popup goes to the theme's portal; the inline one stays put. */
function PopupFrame({
  overlay,
  onPlaced,
  children,
}: {
  overlay: boolean;
  onPlaced: () => void;
  children: React.ReactNode;
}) {
  return overlay ? (
    <FieldPopupContent onPlaced={onPlaced}>{children}</FieldPopupContent>
  ) : (
    <>{children}</>
  );
}

export const Combobox = React.forwardRef<HTMLInputElement, ComboboxProps>(
  (
    {
      className,
      clearable = true,
      clearLabel = "Clear selection",
      openLabel = "Open options",
      closeLabel = "Close options",
      includeValueInAnalytics = true,
      defaultInputValue,
      defaultValue,
      disabled,
      emptyText = "No results found",
      error,
      filterOption = defaultFilterOption,
      helperText,
      id,
      inputValue,
      label,
      onBlur,
      onClick,
      onFocus,
      onInputValueChange,
      onKeyDown,
      onMouseDown,
      onValueChange,
      options,
      popupActions = NO_ACTIONS,
      popupLayout = "overlay",
      placeholder = "Select option",
      readOnly,
      required,
      status = "default",
      value,
      wrapperClassName,
      mixed = false,
      mixedLabel = "Multiple values",
      onResetMixed,
      resetMixedLabel,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      "aria-describedby": callerDescribedBy,
      "aria-invalid": callerInvalid,
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();
    // The active row's keyboard ring (owned-selection.css): its rows never
    // take focus (aria-activedescendant), so the list reads which hand moved.
    const modality = useInputModality();
    const rootRef = React.useRef<HTMLDivElement>(null);
    // The overlay popup is in a portal, outside the root: a press or focus
    // inside it is still inside the field.
    const popupRef = React.useRef<HTMLDivElement>(null);
    // The popup's list is drawn a commit after the popup opens (its portal
    // mounts then): the field names an active option only once the list is
    // in the page, so no commit names an option still to be drawn (GAP-231).
    const [listboxDrawn, setListboxDrawn] = React.useState(false);
    const presentation = React.useContext(MapShellPresentationContext);
    const defaultInputId = React.useId();
    const errorId = React.useId();
    const helperId = React.useId();
    const listboxId = React.useId();
    const inputId = id || defaultInputId;
    const [open, setOpen] = React.useState(false);
    // Made disabled or read-only, the field closes its popup in the render
    // that says so, not a commit later, and it stays closed when it is free
    // again. State set while rendering: React renders again before it commits.
    const [lockedFor, setLockedFor] = React.useState({ disabled, readOnly });
    if (lockedFor.disabled !== disabled || lockedFor.readOnly !== readOnly) {
      setLockedFor({ disabled, readOnly });
      if (disabled || readOnly) setOpen(false);
    }
    const [uncontrolledValue, setUncontrolledValue] = React.useState(
      defaultValue || "",
    );
    // Mixed (GAP-153), no option is the choice: none is checked and the
    // field's own text is empty, though the visitor may type a query.
    const selectedValue = mixed ? "" : (value ?? uncontrolledValue);
    const selectedOption = options.find(
      (option) => option.value === selectedValue,
    );
    const [previousSelection, setPreviousSelection] = React.useState({
      value: selectedValue,
      label: selectedOption?.label,
      // The choice's label, kept when its option leaves `options`.
      name: selectedOption?.label,
    });
    const [uncontrolledInputValue, setUncontrolledInputValue] = React.useState(
      defaultInputValue ?? selectedOption?.label ?? "",
    );
    // Who last wrote the field's own text: the field, with the chosen
    // option's label (or the empty text of no choice), or the visitor, by
    // typing into the field's own text (not text the product holds). A
    // nonblank draft from defaultInputValue counts as the visitor's.
    const [textByVisitor, setTextByVisitor] = React.useState(
      defaultInputValue !== undefined && defaultInputValue !== "",
    );
    // A new choice puts its label in the field's own text in the same render,
    // so no commit shows the old one. Anything else leaves text the visitor
    // has typed as it is (GAP-232): while the field's text is its own, a new
    // label for the same choice (a rename, or options that arrive after the
    // value) replaces it, and a choice cleared to no option empties it; a
    // choice whose option has left `options` (an async search) keeps it.
    // Text the product holds (inputValue) is the product's to change.
    if (
      previousSelection.value !== selectedValue ||
      previousSelection.label !== selectedOption?.label
    ) {
      const choiceChanged = previousSelection.value !== selectedValue;
      const nextLabel = selectedOption?.label;
      setPreviousSelection({
        value: selectedValue,
        label: nextLabel,
        name: nextLabel ?? (choiceChanged ? undefined : previousSelection.name),
      });
      if (
        inputValue === undefined &&
        (nextLabel === undefined
          ? choiceChanged && !textByVisitor
          : choiceChanged || !textByVisitor)
      ) {
        setUncontrolledInputValue(nextLabel ?? "");
        setTextByVisitor(false);
      }
    }
    const visibleInputValue = inputValue ?? uncontrolledInputValue;
    // The visitor has typed since the list opened: false again as it closes.
    const [typed, setTyped] = React.useState(false);
    const { query, startsAt } = comboboxQuery({
      text: visibleInputValue,
      value: selectedValue,
      name: previousSelection.name,
      textByVisitor,
      typed,
    });
    // The field took the focus since a button last went down on it, and what
    // the visitor typed last, in text the product holds too: a name is
    // selected for them, never their own words (GAP-593).
    const focusedSincePress = React.useRef(false);
    const typedText = React.useRef<string | null>(null);
    const holdsName = startsAt !== undefined && !textByVisitor && !readOnly;
    // In the order they are drawn: under their groups (GAP-192).
    const filteredOptions = React.useMemo(
      () =>
        orderByGroup(
          options.filter((option) => filterOption(option, query)),
          options,
        ),
      [filterOption, options, query],
    );
    const validActions = React.useMemo(
      () => validPopupActions(popupActions),
      [popupActions],
    );
    const entries = React.useMemo<PopupEntry[]>(
      () => [
        ...filteredOptions.map((option) => ({
          kind: "value" as const,
          option,
          disabled: option.disabled,
        })),
        ...validActions.map((action) => ({
          kind: "action" as const,
          action,
          disabled: action.disabled,
        })),
      ],
      [filteredOptions, validActions],
    );
    const [activeKey, setActiveKey] = React.useState<string | null>(() =>
      firstAutomaticKey(entries, startsAt),
    );
    // New typed text makes the first option active, and new entries keep the
    // active one only while it is still drawn and enabled: worked out in the
    // render that brings them, so no commit names a stale option (GAP-231).
    // Opened on the chosen option's name, the list starts on that option,
    // whichever key opened it (GAP-588).
    const [activeFor, setActiveFor] = React.useState({ entries, query, open });
    if (
      activeFor.entries !== entries ||
      activeFor.query !== query ||
      activeFor.open !== open
    ) {
      setActiveFor({ entries, query, open });
      if (!open) setTyped(false);
      if (
        activeFor.query !== query ||
        (open && !activeFor.open && startsAt !== undefined) ||
        !entries.some(
          (entry) => !entry.disabled && entryKey(entry) === activeKey,
        )
      )
        setActiveKey(firstAutomaticKey(entries, startsAt));
    }
    const activeIndex = entries.findIndex(
      (entry) => !entry.disabled && entryKey(entry) === activeKey,
    );
    const setActiveIndex = (next: number | ((current: number) => number)) => {
      setActiveKey((previous) => {
        const current = entries.findIndex(
          (entry) => !entry.disabled && entryKey(entry) === previous,
        );
        const index = typeof next === "function" ? next(current) : next;
        return entries[index] ? entryKey(entries[index]) : null;
      });
    };
    const resolvedStatus: InputStatus = error ? "error" : status;
    const supportingText =
      typeof error === "string" && error ? error : helperText;
    const showEmptyText = emptyText !== supportingText;
    const hasPopupContent = entries.length > 0 || showEmptyText;
    // Open with nothing to show is not shown: no layer to swallow a parent's
    // Escape, and no Escape of its own to claim.
    const popupVisible = open && hasPopupContent;
    const describedBy =
      error && typeof error === "string"
        ? errorId
        : helperText
          ? helperId
          : undefined;
    const activeOption = activeIndex >= 0 ? entries[activeIndex] : null;
    const activeOptionId =
      open && listboxDrawn && activeOption
        ? `${inputId}-option-${activeIndex}`
        : undefined;
    const listboxOpen = open && entries.length > 0;
    // The popup shows its empty text: no option matches (commands may stay).
    const showsEmptyText =
      popupVisible && filteredOptions.length === 0 && showEmptyText;

    const showActiveOption = React.useCallback(() => {
      const field = rootRef.current?.querySelector("input");
      const id = field?.getAttribute("aria-activedescendant");
      if (id) scrollOptionIntoView(field?.ownerDocument.getElementById(id));
    }, []);
    React.useEffect(() => {
      if (activeOptionId) showActiveOption();
    }, [activeOptionId, showActiveOption]);
    const canClear =
      clearable && !disabled && !readOnly && Boolean(visibleInputValue);

    React.useEffect(() => {
      if (!open) return undefined;

      const handlePointerDown = (event: MouseEvent) => {
        // A host toolbar may preserve input focus for its own clear/cancel action.
        if (event.defaultPrevented) return;
        const target = event.target as Node;
        if (
          !rootRef.current?.contains(target) &&
          !popupRef.current?.contains(target)
        ) {
          setOpen(false);
        }
      };

      document.addEventListener("mousedown", handlePointerDown);
      return () => document.removeEventListener("mousedown", handlePointerDown);
    }, [open]);

    const setInputValue = (nextValue: string) => {
      if (inputValue === undefined) {
        setUncontrolledInputValue(nextValue);
      }
      onInputValueChange?.(nextValue);
    };

    const selectOption = (option: ComboboxOption | null) => {
      if (!option || option.disabled || disabled || readOnly) return;
      if (value === undefined) {
        setUncontrolledValue(option.value);
      }
      typedText.current = null;
      setInputValue(option.label);
      setTextByVisitor(false);
      setOpen(false);
      trackEvent(
        "Combobox",
        "option_selected",
        includeValueInAnalytics ? { value: option.value } : undefined,
      );
      onValueChange?.(option.value, option);
    };
    const selectEntry = (entry: PopupEntry | null) => {
      if (!entry || entry.disabled || disabled || readOnly) return;
      if (entry.kind === "value") return selectOption(entry.option);
      rootRef.current?.querySelector("input")?.focus();
      setOpen(false);
      entry.action.onAction();
    };

    const clearSelection = () => {
      // Mixed, there is no choice to clear, only the visitor's query: an
      // empty choice reported here would read as an edit that empties the
      // property across the whole selection (GAP-153).
      if (mixed) {
        setInputValue("");
        setTextByVisitor(false);
        setOpen(false);
        return;
      }
      if (value === undefined) {
        setUncontrolledValue("");
      }
      setInputValue("");
      setTextByVisitor(false);
      setOpen(false);
      trackEvent("Combobox", "selection_cleared", {});
      onValueChange?.("", undefined);
    };

    const renderEntry = (entry: PopupEntry, index: number) => {
      if (entry.kind === "action")
        return (
          <div
            key={`action:${entry.action.id}`}
            role="option"
            id={`${inputId}-option-${index}`}
            aria-selected={false}
            aria-disabled={entry.disabled || undefined}
            data-active={
              index === activeIndex && !entry.disabled ? "true" : undefined
            }
            className={cn(
              OPTION_CLASS,
              index === filteredOptions.length && COMBOBOX_ACTIONS_START_CLASS,
            )}
            onMouseEnter={() => {
              if (!entry.disabled) setActiveIndex(index);
            }}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => selectEntry(entry)}
          >
            {entry.action.icon && (
              <span aria-hidden="true" className={COMBOBOX_ACTION_ICON_CLASS}>
                {entry.action.icon}
              </span>
            )}
            <span className={COMBOBOX_ACTION_LABEL_CLASS}>
              {entry.action.label}
            </span>
          </div>
        );
      const option = entry.option;
      const selected = option.value === selectedValue;
      const active = index === activeIndex;

      return (
        <OptionRow
          key={`value:${option.value}`}
          id={`${inputId}-option-${index}`}
          option={option}
          selected={selected}
          active={active}
          disabled={option.disabled}
          onMouseEnter={() => {
            if (!option.disabled) setActiveIndex(index);
          }}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => selectEntry(entry)}
        />
      );
    };

    return (
      <FieldWrapper
        className={wrapperClassName}
        error={error}
        errorId={errorId}
        helperId={helperId}
        helperText={helperText}
        inputId={inputId}
        label={label}
        required={required}
        status={resolvedStatus}
        mixed={mixed}
        onResetMixed={
          onResetMixed && !disabled && !readOnly
            ? () => {
                // The text goes with the choice, typed or not.
                setInputValue("");
                setTextByVisitor(false);
                setOpen(false);
                onResetMixed();
              }
            : undefined
        }
        resetMixedLabel={resetMixedLabel}
      >
        <FieldPopupRoot>
          <div
            ref={rootRef}
            className="relative"
            onKeyDown={(event) => {
              if (event.key !== "Escape" || !popupVisible) return;
              // This field owns the open popup's Escape, including a host veto or
              // IME cancellation. Don't let a bubble-based parent dismiss too.
              event.stopPropagation();
              if (event.defaultPrevented || event.nativeEvent.isComposing)
                return;
              event.preventDefault();
              rootRef.current?.querySelector("input")?.focus();
              setOpen(false);
            }}
            onBlur={(event) => {
              const next = event.relatedTarget as Node | null;
              if (
                !event.currentTarget.contains(next) &&
                !popupRef.current?.contains(next)
              )
                setOpen(false);
            }}
          >
            <FieldPopupAnchor asChild>
              <div className="relative">
                <input
                  ref={ref}
                  id={inputId}
                  role="combobox"
                  aria-autocomplete="list"
                  aria-controls={listboxOpen ? listboxId : undefined}
                  aria-expanded={listboxOpen}
                  aria-haspopup="listbox"
                  aria-activedescendant={open ? activeOptionId : undefined}
                  aria-label={ariaLabel}
                  aria-labelledby={ariaLabelledBy}
                  aria-describedby={mergeAriaIds(
                    callerDescribedBy,
                    describedBy,
                  )}
                  aria-invalid={
                    resolvedStatus === "error" ? true : callerInvalid
                  }
                  autoComplete="off"
                  className={cn(
                    inputVariants({ status: resolvedStatus }),
                    // Room for the buttons, each as tall as the field
                    // (decision 82). The utility beats a caller's px-* and
                    // gives way to a caller's pe-*; the owned rule holds it
                    // where no @scope rule reaches an <input> (WebKit).
                    COMBOBOX_INPUT_CLASS,
                    fieldActionsRoom(canClear),
                    className,
                  )}
                  data-clearable={canClear ? "" : undefined}
                  data-mixed={mixed ? "" : undefined}
                  disabled={disabled}
                  readOnly={readOnly}
                  placeholder={mixed ? mixedLabel : placeholder}
                  required={required}
                  value={visibleInputValue}
                  onBlur={onBlur}
                  onMouseDown={(event) => {
                    focusedSincePress.current = false;
                    onMouseDown?.(event);
                  }}
                  onFocus={(event) => {
                    focusedSincePress.current = true;
                    if (!readOnly && !disabled) setOpen(true);
                    onFocus?.(event);
                  }}
                  onClick={(event) => {
                    onClick?.(event);
                    if (
                      holdsName &&
                      typedText.current !== visibleInputValue &&
                      !event.defaultPrevented
                    )
                      selectName(
                        event.currentTarget,
                        focusedSincePress.current,
                      );
                    focusedSincePress.current = false;
                  }}
                  onChange={(event) => {
                    typedText.current = event.target.value;
                    setInputValue(event.target.value);
                    if (inputValue === undefined) setTextByVisitor(true);
                    setTyped(true);
                    if (!open) setOpen(true);
                  }}
                  onKeyDown={(event) => {
                    onKeyDown?.(event);
                    if (
                      event.defaultPrevented ||
                      disabled ||
                      readOnly ||
                      event.nativeEvent.isComposing ||
                      // Safari's Enter that commits a composition: isComposing
                      // is already false, keyCode is still 229.
                      event.nativeEvent.keyCode === 229
                    )
                      return;
                    if (event.key === "ArrowDown") {
                      event.preventDefault();
                      setOpen(true);
                      setActiveIndex((current) =>
                        nextEnabledIndex(entries, current, 1),
                      );
                    } else if (event.key === "ArrowUp") {
                      event.preventDefault();
                      setOpen(true);
                      setActiveIndex((current) =>
                        nextEnabledIndex(entries, current, -1),
                      );
                    } else if (event.key === "Home") {
                      setActiveIndex(firstEnabledIndex(entries));
                    } else if (event.key === "End") {
                      setActiveIndex(nextEnabledIndex(entries, 0, -1));
                    } else if (event.key === "Enter" && open) {
                      event.preventDefault();
                      selectEntry(activeOption);
                    }
                  }}
                  {...props}
                />
                <div className={FIELD_ACTIONS_ROW}>
                  {canClear && (
                    <button
                      type="button"
                      className={FIELD_ACTION}
                      aria-label={clearLabel}
                      onClick={clearSelection}
                    >
                      <XClose
                        className={COMBOBOX_ACTION_GLYPH_CLASS}
                        aria-hidden="true"
                      />
                    </button>
                  )}
                  <button
                    type="button"
                    className={FIELD_ACTION}
                    aria-label={open ? closeLabel : openLabel}
                    disabled={disabled || readOnly}
                    onClick={() => setOpen((current) => !current)}
                  >
                    <ChevronDown
                      className={cn(
                        FIELD_CHEVRON_CLASS,
                        open && FIELD_CHEVRON_OPEN_CLASS,
                      )}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>
            </FieldPopupAnchor>
            {popupVisible && (
              // Join Core overlays' layer ordering without moving focus out of
              // the combobox input. No onDismiss: keyboard dismissal belongs to
              // the field's bubble handler (after host/IME handling), not Radix's
              // document capture handler. Existing blur/outside handling remains.
              <PopupFrame
                overlay={popupLayout === "overlay"}
                // Placed, the list is fitted to the room the window leaves,
                // which can cut off the option it was scrolled to (GAP-588).
                onPlaced={showActiveOption}
              >
                <DismissableLayer asChild>
                  <div
                    ref={popupRef}
                    data-combobox-popup=""
                    onMouseDown={keepFieldFocus}
                    className={cn(
                      // The frame does not scroll: the listbox in it does (GAP-137),
                      // so the scroll region is the widget the input controls.
                      COMBOBOX_POPUP_CLASS,
                      // Inline, it takes its place in the flow under the field;
                      // as an overlay the portal places it (FieldPopupContent).
                      popupLayout === "inline" && COMBOBOX_POPUP_INLINE_CLASS,
                    )}
                    style={{ maxHeight: FIELD_POPUP_MAX_HEIGHT }}
                  >
                    {/* Plain text: FieldPopupStatus says it aloud. */}
                    {filteredOptions.length === 0 &&
                      validActions.length > 0 &&
                      showEmptyText && (
                        <div className={COMBOBOX_EMPTY_CLASS}>{emptyText}</div>
                      )}
                    <div
                      id={listboxOpen ? listboxId : undefined}
                      className={COMBOBOX_LIST_CLASS}
                      data-modality={modality}
                      data-kozmos-scrollbar={scrollbarFor(presentation)}
                      role={listboxOpen ? "listbox" : undefined}
                      aria-label={
                        listboxOpen ? (ariaLabel ?? label) : undefined
                      }
                      aria-labelledby={listboxOpen ? ariaLabelledBy : undefined}
                    >
                      <FieldPopupDrawn onDrawn={setListboxDrawn} />
                      {entries.length === 0
                        ? showEmptyText && (
                            <div className={COMBOBOX_EMPTY_CLASS}>
                              {emptyText}
                            </div>
                          )
                        : [
                            ...renderOptionGroups(
                              entries.slice(0, filteredOptions.length),
                              (entry) =>
                                entry.kind === "value"
                                  ? groupOf(entry.option)
                                  : undefined,
                              inputId,
                              renderEntry,
                            ),
                            ...entries
                              .slice(filteredOptions.length)
                              .map((entry, offset) =>
                                renderEntry(
                                  entry,
                                  filteredOptions.length + offset,
                                ),
                              ),
                          ]}
                    </div>
                  </div>
                </DismissableLayer>
              </PopupFrame>
            )}
          </div>
          <FieldPopupStatus message={showsEmptyText ? emptyText : undefined} />
        </FieldPopupRoot>
      </FieldWrapper>
    );
  },
);

Combobox.displayName = "Combobox";
