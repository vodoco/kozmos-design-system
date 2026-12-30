/** What a row's value is: words, JSON, a number or on and off. */
export type KeyValueType = "text" | "json" | "number" | "boolean";

/**
 * One row: a name, its value's type, and the value, a string for text and
 * JSON, a number (or `null`, empty) for a number, a boolean for a boolean.
 * `id` is the product's, stable while the row lives. `mixed` marks a value
 * that differs across a multi-selection (GAP-153).
 */
export interface KeyValueRow {
  id: string;
  name: string;
  type: KeyValueType;
  value: string | number | boolean | null;
  mixed?: boolean;
}

/** The types a row's value can be, in the order they are offered. */
export const KEY_VALUE_TYPES: KeyValueType[] = [
  "text",
  "json",
  "number",
  "boolean",
];
export const KEY_VALUE_TYPE_LABELS: Record<KeyValueType, string> = {
  text: "Text",
  json: "JSON",
  number: "Number",
  boolean: "Boolean",
};

/** A value carried into another type, as far as it can be. */
export function convertKeyValue(
  value: KeyValueRow["value"],
  type: KeyValueType,
) {
  if (type === "boolean") return value === true;
  if (type === "number") {
    const number = typeof value === "number" ? value : Number(value);
    return value === null || value === "" || !Number.isFinite(number)
      ? null
      : number;
  }
  return value === null ? "" : String(value);
}

const isJson = (text: string) => {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
};

/** Whether a row's JSON does not parse: an empty or a mixed one is not wrong. */
export const hasInvalidJson = (row: KeyValueRow) =>
  row.type === "json" &&
  !row.mixed &&
  typeof row.value === "string" &&
  row.value.trim() !== "" &&
  !isJson(row.value);

let made = 0;
/** A new row's id, unless the product makes its own. */
export const newId = () =>
  `kozmos-key-value-${Date.now().toString(36)}-${made++}`;

/** A new row: no name, and an empty text. */
export const newKeyValueRow = (id: string): KeyValueRow => ({
  id,
  name: "",
  type: "text",
  value: "",
});
