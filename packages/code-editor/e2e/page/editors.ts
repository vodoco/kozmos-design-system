import { longText, TIGHT, wideText, WRONG, ZONE } from "../../fixtures/samples";

export interface Shown {
  id: string;
  /** Props both frameworks give the editor by the same name. */
  props: {
    label: string;
    defaultValue?: string;
    description?: string;
    error?: string;
    status?: string;
    readOnly?: boolean;
    disabled?: boolean;
    required?: boolean;
    hideLabel?: boolean;
    rows?: number;
    maxRows?: number;
    name?: string;
    maxLength?: number;
  };
}

const TEXTS: Record<string, () => string> = {
  long: () => longText(5000),
  wide: () => wideText(800),
  /** One line, which Format makes 10,503 of. */
  tight: () => `[${'{"a":[1,2,3]},'.repeat(1500)}0]`,
};

/** `text` is one of the names above, or the text itself. */
export const editors = (text: string | null): Shown[] => [
  {
    id: "plain",
    props: {
      label: "Zone rules",
      description: "What the zone shows, as JSON.",
      defaultValue: text === null ? ZONE : (TEXTS[text]?.() ?? text),
      status: "Saved",
      name: "rules",
    },
  },
  { id: "wrong", props: { label: "With an error", defaultValue: WRONG } },
  {
    id: "told",
    props: {
      label: "The app's error",
      defaultValue: WRONG,
      error: "The server turned this down.",
    },
  },
  {
    id: "read",
    props: {
      label: "Read only",
      readOnly: true,
      maxRows: 6,
      defaultValue: longText(60),
    },
  },
  {
    id: "disabled",
    props: { label: "Disabled", disabled: true, defaultValue: ZONE },
  },
  { id: "tight", props: { label: "Tight", defaultValue: TIGHT } },
  {
    id: "limit",
    // What an app may still pass where nothing checks its types.
    props: {
      label: "With a limit",
      defaultValue: TIGHT,
      maxLength: TIGHT.length,
    },
  },
  {
    id: "empty",
    props: { label: "Empty", hideLabel: true, required: true, rows: 2 },
  },
];
