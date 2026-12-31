/**
 * A property a product can add to a form: data, already in the page's
 * language. `type` is what the property holds, as the product names it
 * ("Text", "Boolean", "Hyperlink"), and is drawn beside its name.
 */
export interface KozmosPropertyPickerProperty {
  /** Stable and unique among the properties. */
  id: string;
  /** What the search finds it by, and what the row says. */
  name: string;
  /** What it holds, in the page's language ("Text", "Enum", "Image"). */
  type: string;
  /** What it means, in a sentence: drawn after its type, and read with it. */
  description?: string;
  /**
   * Suggested for what is being edited (a Booth's five). Suggested
   * properties are listed first, under the Suggested tab, and never again
   * under Others.
   */
  suggested?: boolean;
}
