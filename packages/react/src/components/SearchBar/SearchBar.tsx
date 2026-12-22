import React, { forwardRef } from "react";
import { SearchMd as Search, XClose } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { useKozmosAnalytics } from "../../utils/analytics";
import { IconButton } from "../IconButton";
import { WithoutGenericClick } from "../../utils/generic-click";
import { DensityScope } from "../../theme/DensityScope";
import {
  SEARCH_BAR_CLEAR_CLASS,
  SEARCH_BAR_CLEAR_ICON_CLASS,
  SEARCH_BAR_CLEAR_MARK_CLASS,
  SEARCH_BAR_ICON_CLASS,
  SEARCH_BAR_IN_ROW_CLASS,
  SEARCH_BAR_INPUT_CLASS,
  searchBarClearInert,
  searchBarVariants,
} from "../../recipes/search-bar";
import {
  SEARCH_ROW_CLASS,
  SEARCH_ROW_TRAILING_CLASS,
} from "../../recipes/search-row";

export interface SearchBarProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "value" | "onChange"
> {
  value?: string;
  onChange?: (value: string) => void;
  onClear?: () => void;
  /** The clear button's accessible name. Defaults to "Clear search". */
  clearLabel?: string;
  containerClassName?: string;
  variant?: "floating" | "inline";
  /**
   * What sits at the end of the search row — the assistant's button, in the
   * SDK's sheet.
   *
   * The field is `w-full` and always has been, so a caller composing the pair
   * in a row of their own got the field on one line and the button on the
   * next, unless they happened to know to pass `flex-1` through
   * `containerClassName`. Storybook's example knew; the reference site's did
   * not, and neither will an integrator's. So the row is the component's, not
   * the caller's: with this set the field and what follows it cannot be put on
   * separate lines.
   */
  trailing?: React.ReactNode;
  /** Classes for the row `trailing` creates, not for the field inside it. */
  rowClassName?: string;
}

export const SearchBar = forwardRef<HTMLInputElement, SearchBarProps>(
  (
    {
      className,
      containerClassName,
      rowClassName,
      trailing,
      variant,
      value,
      onChange,
      onClear,
      onKeyDown,
      placeholder = "Search...",
      /**
       * The clear button's accessible name. Story 2 reads this interface in
       * other languages, and a fixed English string is a control a visitor
       * cannot hear in theirs.
       */
      clearLabel = "Clear search",
      type = "search",
      "aria-label": ariaLabel,
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    // One callback for this field and the caller: the input is remounted when
    // `trailing` comes or goes, and a handle made once kept the caller on the
    // detached input.
    const setRef = React.useCallback(
      (node: HTMLInputElement | null) => {
        inputRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    const field = (
      // The SDK's geometry under any density (decision 89), with or without a
      // trailing slot.
      <DensityScope density="touch" asChild>
        <div
          className={cn(
            searchBarVariants({ variant }),
            trailing && SEARCH_BAR_IN_ROW_CLASS,
            containerClassName,
          )}
          role="search"
        >
          <Search aria-hidden="true" className={SEARCH_BAR_ICON_CLASS} />
          <input
            ref={setRef}
            className={cn(SEARCH_BAR_INPUT_CLASS, className)}
            aria-label={ariaLabel ?? placeholder}
            placeholder={placeholder}
            type={type}
            value={value}
            onChange={(e) => onChange?.(e.target.value)}
            onKeyDown={(e) => {
              onKeyDown?.(e);
              if (
                e.key === "Enter" &&
                !e.defaultPrevented &&
                !e.nativeEvent.isComposing
              ) {
                trackEvent("SearchBar", "search_initiated", { query: value });
              }
            }}
            {...props}
          />
          {value && value.length > 0 && (
            <WithoutGenericClick>
              <IconButton
                onClick={() => {
                  // Clearing removes this button. Restore focus before callbacks so
                  // hosts can still intentionally move it elsewhere.
                  inputRef.current?.focus();
                  trackEvent("SearchBar", "search_cleared");
                  onChange?.("");
                  onClear?.();
                }}
                className={SEARCH_BAR_CLEAR_CLASS}
                aria-label={clearLabel}
                disabled={searchBarClearInert(props)}
                type="button"
              >
                {/* A 24 grey circle to see; the 44 button around it to hit.
                    Inert, it is this mark at half (decision 267). */}
                <span
                  aria-hidden="true"
                  className={SEARCH_BAR_CLEAR_MARK_CLASS}
                >
                  <XClose className={SEARCH_BAR_CLEAR_ICON_CLASS} />
                </span>
              </IconButton>
            </WithoutGenericClick>
          )}
        </div>
      </DensityScope>
    );

    if (!trailing) return field;

    return (
      // The SDK's geometry under any density (decision 89): a compact
      // ThemeProvider leaves this part, and what sits in it, touch.
      <DensityScope density="touch" asChild>
        <div className={cn(SEARCH_ROW_CLASS, rowClassName)}>
          {field}
          <div className={SEARCH_ROW_TRAILING_CLASS}>{trailing}</div>
        </div>
      </DensityScope>
    );
  },
);

SearchBar.displayName = "SearchBar";
