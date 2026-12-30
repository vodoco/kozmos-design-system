/**
 * Where AIInputBar hands its text field, for a product that focuses it: a
 * function called with it (and null as it goes), a Vue ref, or React's
 * `{ current }` object.
 */
export type KozmosAIInputBarInputRef =
  | ((input: HTMLInputElement | null) => void)
  | { value: HTMLInputElement | null }
  | { current: HTMLInputElement | null };
