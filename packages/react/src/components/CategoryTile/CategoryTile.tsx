import React from "react";
import type { CategoryPresentation } from "@kozmos-ds/product-contracts";
import { Counter } from "../Counter";
import type { CategoryTint } from "./CategoryTint";
import {
  categoryTileCounterStyle,
  categoryTileTintStyle,
} from "../../recipes/category-tint";
import {
  CATEGORY_TILE_CLASS,
  CATEGORY_TILE_COUNTER_CLASS,
  CATEGORY_TILE_COUNTER_TONE,
  CATEGORY_TILE_SPOKEN_COUNT_CLASS,
  categoryTileLabelClass,
  categoryTileSquareClass,
} from "../../recipes/category-tile";
import { cn } from "../../utils";
import { useKozmosAnalytics } from "../../utils/analytics";
import { DensityScope } from "../../theme/DensityScope";

export interface CategoryTileProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "onClick" | "onSelect"
> {
  category: CategoryPresentation;
  icon: React.ReactNode;
  onSelect: (categoryId: string) => void;
  /** The category's colours, as the chosen-category field wears them: the
   *  accent takes the icon and the selection's stroke, the inked fill the
   *  counter; the square stays neutral. */
  tint?: CategoryTint;
}

const CategoryTile = React.forwardRef<HTMLButtonElement, CategoryTileProps>(
  (
    {
      className,
      category,
      icon,
      onSelect,
      tint,
      type = "button",
      disabled: disabledProp,
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();
    const disabled = category.disabled || disabledProp;
    const tinted = categoryTileTintStyle(tint, category.selected) as
      | React.CSSProperties
      | undefined;

    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <button
          ref={ref}
          aria-pressed={category.selected}
          className={cn(CATEGORY_TILE_CLASS, className)}
          data-category-id={category.id}
          disabled={disabled}
          onClick={() => {
            trackEvent("CategoryTile", "category_selected", {
              categoryId: category.id,
            });
            onSelect(category.id);
          }}
          type={type}
          {...props}
        >
          <span
            aria-hidden="true"
            className={categoryTileSquareClass(category.selected)}
            style={tinted}
          >
            {icon}
            {category.resultCount !== undefined && (
              <Counter
                className={CATEGORY_TILE_COUNTER_CLASS}
                style={categoryTileCounterStyle(tint)}
                tone={CATEGORY_TILE_COUNTER_TONE}
              >
                {category.resultCount}
              </Counter>
            )}
          </span>
          <span className={categoryTileLabelClass(category.label)}>
            {category.label}
          </span>
          {category.resultCountLabel && (
            <span className={CATEGORY_TILE_SPOKEN_COUNT_CLASS}>
              {category.resultCountLabel}
            </span>
          )}
        </button>
      </DensityScope>
    );
  },
);

CategoryTile.displayName = "CategoryTile";

export { CategoryTile };
