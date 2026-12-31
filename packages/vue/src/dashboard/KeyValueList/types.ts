/** What a row's value is: words, JSON, a number or on and off. */
export type KozmosKeyValueType = "text" | "json" | "number" | "boolean";

/**
 * One row: a name, its value's type, and the value, a string for text and
 * JSON, a number (or `null`, empty) for a number, a boolean for a boolean.
 * `id` is the product's, stable while the row lives. `mixed` marks a value
 * that differs across a multi-selection (GAP-153).
 */
export interface KozmosKeyValueRow {
  id: string;
  name: string;
  type: KozmosKeyValueType;
  value: string | number | boolean | null;
  mixed?: boolean;
}
