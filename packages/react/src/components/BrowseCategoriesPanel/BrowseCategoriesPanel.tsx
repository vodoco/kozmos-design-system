import React from "react";
import type { CategoryPresentation } from "@kozmos-ds/product-contracts";
import { cn } from "../../utils";
import { CategoryTile } from "../CategoryTile";
import type { CategoryTint } from "../CategoryTile/CategoryTint";
import { DensityScope } from "../../theme/DensityScope";
import {
  BROWSE_CATEGORIES_ACTIONS_CLASS,
  BROWSE_CATEGORIES_CLASS,
  BROWSE_CATEGORIES_GRID_CLASS,
  BROWSE_CATEGORIES_HEADER_CLASS,
  BROWSE_CATEGORIES_ITEM_CLASS,
  BROWSE_CATEGORIES_SEARCH_CLASS,
  browseCategoriesContentClass,
} from "../../recipes/browse-categories-panel";
import { PANEL_STATUS_BOX_CLASS } from "../../recipes/panel-status-box";

export interface BrowseCategoriesPanelProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  "onSelect"
> {
  categories: readonly CategoryPresentation[];
  onSelect: (categoryId: string) => void;
  renderIcon: (category: CategoryPresentation) => React.ReactNode;
  /** A category's colours for its tile, or undefined for the theme's. */
  tint?: (category: CategoryPresentation) => CategoryTint | undefined;
  label?: string;
  search?: React.ReactNode;
  actions?: React.ReactNode;
  emptyState?: React.ReactNode;
}

const BrowseCategoriesPanel = React.forwardRef<
  HTMLElement,
  BrowseCategoriesPanelProps
>(
  (
    {
      className,
      categories,
      onSelect,
      renderIcon,
      tint,
      label = "Browse categories",
      search,
      actions,
      emptyState,
      ...props
    },
    ref,
  ) => {
    const hasHeader = Boolean(search || actions);
    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <section
          ref={ref}
          aria-label={label}
          className={cn(BROWSE_CATEGORIES_CLASS, className)}
          {...props}
        >
          {hasHeader && (
            <header className={BROWSE_CATEGORIES_HEADER_CLASS}>
              {search && (
                <div className={BROWSE_CATEGORIES_SEARCH_CLASS}>{search}</div>
              )}
              {actions && (
                <div className={BROWSE_CATEGORIES_ACTIONS_CLASS}>{actions}</div>
              )}
            </header>
          )}
          <div className={browseCategoriesContentClass(hasHeader)}>
            {categories.length === 0 ? (
              <div className={PANEL_STATUS_BOX_CLASS}>{emptyState}</div>
            ) : (
              <ul className={BROWSE_CATEGORIES_GRID_CLASS}>
                {categories.map((category) => (
                  <li
                    className={BROWSE_CATEGORIES_ITEM_CLASS}
                    key={category.id}
                  >
                    <CategoryTile
                      category={category}
                      icon={renderIcon(category)}
                      onSelect={onSelect}
                      tint={tint?.(category)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </DensityScope>
    );
  },
);

BrowseCategoriesPanel.displayName = "BrowseCategoriesPanel";

export { BrowseCategoriesPanel };
