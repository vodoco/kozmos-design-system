/** A host-supported language, React's `LanguageOption`. */
export interface KozmosLanguageOption {
  /** A unique, nonempty canonical BCP 47 tag. */
  id: string;
  /** The language's native name, not a flag or a translated country name. */
  label: string;
  /** The direction of this name only; the host commits the app's. */
  direction?: "ltr" | "rtl";
  disabled?: boolean;
}
