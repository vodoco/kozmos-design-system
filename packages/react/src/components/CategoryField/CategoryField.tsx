import type { CategoryTint } from "../CategoryTile/CategoryTint";
import {
  CATEGORY_FIELD_DEFAULT_TINT,
  categoryFieldCounterStyle,
  categoryFieldTintStyle,
} from "../../recipes/category-tint";
import {
  CATEGORY_FIELD_CLASS,
  CATEGORY_FIELD_CLEAR_CLASS,
  CATEGORY_FIELD_CLEAR_ICON_CLASS,
  CATEGORY_FIELD_CLEAR_MARK_CLASS,
  CATEGORY_FIELD_COUNTER_CLASS,
  CATEGORY_FIELD_COUNTER_TONE,
  CATEGORY_FIELD_ICON_CLASS,
  CATEGORY_FIELD_ICON_STYLE,
  CATEGORY_FIELD_IN_ROW_CLASS,
  CATEGORY_FIELD_LABEL_CLASS,
  CATEGORY_FIELD_SPACER_CLASS,
  categoryFieldName,
  defaultCategoryFieldCountLabel,
} from "../../recipes/category-field";
import {
  SEARCH_ROW_CLASS,
  SEARCH_ROW_TRAILING_CLASS,
} from "../../recipes/search-row";
import React from "react";
import { XClose } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { IconButton } from "../IconButton/IconButton";
import { Counter } from "../Counter/Counter";
import { DensityScope } from "../../theme/DensityScope";

export interface CategoryFieldProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "children"
> {
  /** The category's name. */
  label: string;
  /** How many places it holds; omitted, no pill. */
  count?: number;
  /**
   * The category's colour as a CSS colour, normally a token variable such
   * as `var(--semantics-data-yellow)`; the theme's colour by default.
   */
  tint?: CategoryTint;
  /** The category's icon, drawn at 28 in the colour; decorative, since the label names it. */
  icon?: React.ReactNode;
  clearLabel?: string;
  onClear?: () => void;
  countLabel?: (count: number) => string;
  /**
   * What sits at the end of the search row — the assistant's button, in the
   * SDK's sheet. The same slot `SearchBar` has, because the field takes the
   * search bar's place when a category is chosen and the row around it does
   * not change.
   *
   * The field is a block-level flex box, so on its own it fills its parent;
   * dropped into a row of the caller's it shrinks to its content and will not
   * grow. Storybook's example knew to pass `flex-1` through `className`; an
   * integrator will not. With this set the row is the component's.
   */
  trailing?: React.ReactNode;
  /** Classes for the row `trailing` creates, not for the field inside it. */
  rowClassName?: string;
}

/**
 * The search field's form once a quick-access category is chosen — the
 * prototype's, measured: 48 tall, the control radius, the category's colour
 * at 12 % with a 1-pixel border of it, the icon at 28 in the colour, the name
 * at 15 semibold in the foreground, a 22-tall count pill filled with the
 * colour, a 32 clear at the trailing edge with its cross in the foreground, in
 * a 44 hit area as the search bar's clear is.
 * It takes the field's place in the search row. The name and the cross are
 * in the foreground because the category colour on its own wash fails 4.5:1
 * for seven of the eight tints (Olcay, 2026-09-21).
 *
 * Mirrors `KozmosCategoryField` on iOS and Compose.
 */
const CategoryField = React.forwardRef<HTMLDivElement, CategoryFieldProps>(
  (
    {
      className,
      label,
      count,
      tint: tintProp,
      icon,
      clearLabel = "Clear category",
      onClear,
      countLabel = defaultCategoryFieldCountLabel,
      style,
      trailing,
      rowClassName,
      ...props
    },
    ref,
  ) => {
    // Without a tint, the theme's (recipes/category-tint.ts, decision 59):
    // the accent is the icon and the edge on the surface, theme 600; the
    // count pill is the theme fill with the theme foreground on it. Defaulted
    // here, not in the parameter list, as the constant is no export.
    const tint =
      tintProp === undefined ? CATEGORY_FIELD_DEFAULT_TINT : tintProp;
    const field = (
      // The SDK's geometry under any density (decision 89), with or without a
      // trailing slot.
      <DensityScope density="touch" asChild>
        <div
          ref={ref}
          role="group"
          aria-label={categoryFieldName(label, count, countLabel)}
          className={cn(
            CATEGORY_FIELD_CLASS,
            trailing && CATEGORY_FIELD_IN_ROW_CLASS,
            className,
          )}
          style={
            {
              ...categoryFieldTintStyle(tint),
              ...style,
            } as React.CSSProperties
          }
          {...props}
        >
          {icon && (
            <span
              aria-hidden="true"
              className={CATEGORY_FIELD_ICON_CLASS}
              style={CATEGORY_FIELD_ICON_STYLE}
            >
              {icon}
            </span>
          )}
          <span className={CATEGORY_FIELD_LABEL_CLASS}>{label}</span>
          {count !== undefined && (
            <Counter
              tone={CATEGORY_FIELD_COUNTER_TONE}
              className={CATEGORY_FIELD_COUNTER_CLASS}
              style={categoryFieldCounterStyle(tint)}
              aria-hidden="true"
            >
              {count}
            </Counter>
          )}
          <span className={CATEGORY_FIELD_SPACER_CLASS} />
          <IconButton
            type="button"
            aria-label={clearLabel}
            onClick={onClear}
            emotion="neutral"
            className={CATEGORY_FIELD_CLEAR_CLASS}
          >
            <span
              aria-hidden="true"
              className={CATEGORY_FIELD_CLEAR_MARK_CLASS}
            >
              <XClose
                aria-hidden="true"
                className={CATEGORY_FIELD_CLEAR_ICON_CLASS}
              />
            </span>
          </IconButton>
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
CategoryField.displayName = "CategoryField";
export { CategoryField };
