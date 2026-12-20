import React, { forwardRef } from "react";
import { SearchMd as Search, XClose } from "@kozmos-ds/icons";
import { cva } from "class-variance-authority";
import { cn } from "../../utils";
import { useKozmosAnalytics } from "../../utils/analytics";
import { IconButton } from "../IconButton";
import { WithoutGenericClick } from "../../utils/generic-click";
import { DensityScope } from "../../theme/DensityScope";
import {
  SEARCH_BAR_CLEAR_CLASS,
  SEARCH_BAR_CLEAR_MARK_CLASS,
  SEARCH_BAR_INPUT_CLASS,
  searchBarClearInert,
} from "../../recipes/search-bar";

const searchBarVariants = cva(
  "flex items-center w-full rounded-control bg-background shadow-floating px-3 h-11 border border-input transition-all focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background",
  {
    variants: {
      variant: {
        floating: "w-full", // Top-level structural coordinates are explicitly delegated natively to the `MapOverlay` container primitive
        inline: "relative",
      },
    },
    defaultVariants: {
      variant: "inline",
    },
  },
);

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
            // In a row the field takes what is left, and `min-w-0` lets it be
            // narrower than the text inside it — without that a long placeholder
            // pushes the row wider than its container and the wrap comes back by
            // another door.
            trailing && "w-auto min-w-0 flex-1",
            containerClassName,
          )}
          role="search"
        >
          <Search
            aria-hidden="true"
            className="h-[18px] w-[18px] text-muted-foreground me-2 shrink-0"
          />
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
                  <XClose className="h-3.5 w-3.5" />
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
        <div
          className={cn(
            "kozmos-search-row flex w-full min-w-0 items-center gap-2",
            rowClassName,
          )}
        >
          {field}
          {/* A row, not a box: the slot takes more than one control in the
            prototype — the assistant beside Filters — and two inline-flex
            buttons in a plain div touch, with none of the row's gap. */}
          <div className="flex shrink-0 items-center gap-2">{trailing}</div>
        </div>
      </DensityScope>
    );
  },
);

SearchBar.displayName = "SearchBar";
