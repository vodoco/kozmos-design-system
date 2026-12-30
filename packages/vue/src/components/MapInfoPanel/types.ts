/**
 * MapInfoPanel's and MapInfo's public prop types, written out so the
 * package's declarations name nothing outside it. They are React's
 * `MapInfoContent` and what it holds.
 */

/** A credit or a link: its words, and where they lead when it is safe. */
export interface KozmosMapInfoEntry {
  id: string;
  label: string;
  href?: string;
}

/** A question about the map, and its answer. */
export interface KozmosMapInfoFAQ {
  id: string;
  question: string;
  answer: string;
}

/** A version the product names: "App version: 4.2". */
export interface KozmosMapInfoVersion {
  id: string;
  label: string;
  value: string;
}

/** Localized, host-owned content. No HTML, provider inference, legal copy or version defaults. */
export interface KozmosMapInfoContent {
  title: string;
  introduction?: string;
  faqs?: readonly KozmosMapInfoFAQ[];
  credits?: readonly KozmosMapInfoEntry[];
  links?: readonly KozmosMapInfoEntry[];
  versions?: readonly KozmosMapInfoVersion[];
}

/**
 * Where the panel hands its close button: a function called with it (and
 * null as it goes), a Vue ref, or React's `{ current }` object, as
 * KozmosFileUpload's `inputRef` takes its input.
 */
export type KozmosMapInfoCloseButtonRef =
  | ((button: HTMLButtonElement | null) => void)
  | { value: HTMLButtonElement | null }
  | { current: HTMLButtonElement | null };
