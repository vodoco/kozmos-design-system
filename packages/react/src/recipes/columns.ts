/**
 * A list in columns (`kozmos-columns`, owned-kiosk.css): as many side by side
 * as the product asks for while there is room for them, and fewer where the
 * list is narrow or its text large. `SearchMatchList`, `POIResultList` and
 * `BrowseCategoriesPanel` draw with it. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
export const COLUMNS_CLASS = "kozmos-columns";
/** A list's class, and its style when it has one: no key, no attribute. */
export interface ColumnsLook {
  class: string;
  style?: ReturnType<typeof columnsStyle>;
}
/** How many are asked for, for the stylesheet. */
export const columnsStyle = (columns: number) => ({
  "--kz-columns": String(columns),
});
