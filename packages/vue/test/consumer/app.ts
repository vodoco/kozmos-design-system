/**
 * A consumer of `@kozmos-ds/vue`, compiled by consumer-types.spec.ts against
 * the built declarations, through package.json's `exports`, with
 * skipLibCheck off: as an app that checks its libraries' types does.
 */
import { defineComponent, h, type Component } from "vue";
import type * as React from "react";
import { FlipBackward, Transform } from "@kozmos-ds/icons/vue";
import { Button } from "@kozmos-ds/react";
import * as Kozmos from "@kozmos-ds/vue";
import * as Dashboard from "@kozmos-ds/vue/dashboard";
import * as Bridge from "@kozmos-ds/vue/react-bridge";
import {
  createVueWrapper,
  type ModelBinding,
  type ModelBindings,
  type WrapperOptions,
} from "@kozmos-ds/vue/react-bridge";

/** The names of a module's components: its `Kozmos…` exports. */
type Parts<M> = keyof M & `Kozmos${string}`;
/** The names of those that are not a component Vue takes. */
type NotComponents<M> = {
  [K in Parts<M>]: M[K] extends Component ? never : K;
}[Parts<M>];

export const everyPartIsAComponent: [
  NotComponents<typeof Kozmos>,
  NotComponents<typeof Dashboard>,
  NotComponents<typeof Bridge>,
] extends [never, never, never]
  ? true
  : false = true;

/** The Dashboard modules' values, as an app holds them. */
const rating: Dashboard.KozmosRatingEditorValue = {
  rating: 4.3,
  max: 5,
  count: 120,
};
const rows: Dashboard.KozmosKeyValueRow[] = [
  { id: "a", name: "vendor", type: "text", value: "Acme" },
];
const week: Dashboard.KozmosOpeningHours = {
  ...Dashboard.DEFAULT_OPENING_HOURS,
  sunday: { alwaysOpen: true },
};
const tools: Dashboard.KozmosMapEditToolbarItem[] = [
  {
    type: "tool",
    id: "adjust",
    label: "Adjust",
    icon: Transform,
    disabled: true,
    disabledReason: "Draw a shape first",
  },
  { type: "divider" },
  { type: "action", id: "undo", label: "Undo", icon: FlipBackward },
];
const properties: Dashboard.KozmosPropertyPickerProperty[] = [
  { id: "phone", name: "Phone Number", type: "Text", suggested: true },
];
const images: Dashboard.KozmosImageFieldImage[] = [
  { id: "a", src: "https://cdn.example/a.jpg", alt: "Main entrance" },
];
declare const save: (value: unknown) => void;

export const App = defineComponent({
  components: {
    KozmosAnchoredPopover: Kozmos.KozmosAnchoredPopover,
    KozmosButton: Kozmos.KozmosButton,
  },
  setup: () => () => [
    h(Kozmos.KozmosThemeProvider, null, () => h(Kozmos.KozmosButton)),
    h(Kozmos.KozmosAnchoredPopover),
    h(Kozmos.KozmosTourStep, null, { title: () => "Open a site" }),
    h(Dashboard.KozmosBrandLoader, { label: "Loading Pointr Cloud" }),
    h(
      Dashboard.KozmosPropertyField,
      { name: "Rating", onRemove: () => {} },
      {
        info: () => "What visitors gave it.",
        default: () =>
          h(Dashboard.KozmosRatingEditor, {
            modelValue: rating,
            messages: { max: "At least 1." },
            "onUpdate:modelValue": (next) =>
              save(Dashboard.validateRating(next)),
          }),
      },
    ),
    h(Dashboard.KozmosKeyValueList, {
      modelValue: rows,
      onResetMixed: { a: () => {} },
    }),
    h(Dashboard.KozmosOpeningHoursEditor, {
      modelValue: week,
      mixedDays: [Dashboard.WEEKDAYS[6]],
      "onUpdate:modelValue": (next, day) => save(next[day]),
    }),
    h(Dashboard.KozmosMapEditToolbar, {
      label: "Geometry tools",
      items: tools,
      modelValue: null,
      "onUpdate:modelValue": (tool) => save(tool?.length),
      onAction: (id) => save(id.length),
    }),
    h(Dashboard.KozmosPropertyPicker, {
      properties,
      open: false,
      onSelect: (property) => save(property.type),
      onCustomField: () => save(null),
      "onUpdate:open": (open) => save(!open),
    }),
    h(Dashboard.KozmosImageField, {
      label: "Images",
      modelValue: images,
      labels: { remove: (position) => `Remove ${position}` },
      "onUpdate:modelValue": (next) => save(next.map((image) => image.file)),
    }),
    h(KozmosField, { modelValue: "Gate 4" }),
  ],
});

/** A React part of the consumer's own, as its types describe it. */
interface FieldProps {
  value?: string;
  onValueChange?: (value: string) => void;
}
declare const Field: (props: FieldProps) => null;

const model: ModelBinding<FieldProps> = {
  prop: "value",
  callback: "onValueChange",
  empty: "",
};
const options: WrapperOptions = { notTaken: ["onClick"] };

export const KozmosField = createVueWrapper(
  Field,
  { modelValue: model },
  options,
);
export const loose: ModelBindings = {
  modelValue: { prop: "value", callback: "onChange", empty: "" },
};

// A part's boolean props, named for a part of the consumer's own: only its
// own, each of its kind. `flags` are typed `boolean`; `unions` are boolean
// in a union with literals only; `texts` boolean in a union with free text;
// a slot (any ReactNode) is none of them, and an index signature names no
// prop.
interface PickerProps {
  disabled?: boolean;
  multiple?: true;
  error?: boolean | string;
  fill?: boolean | "auto";
  label?: string;
  icon?: React.ReactNode;
  onPick?: (value: string) => void;
}
declare const Picker: (props: PickerProps) => null;

export const KozmosPicker = createVueWrapper(
  Picker,
  {},
  {
    booleans: {
      flags: ["disabled", "multiple"],
      unions: ["fill"],
      texts: ["error"],
    },
  },
);
export const refused = [
  // @ts-expect-error -- error is boolean | string: a text, not a flag
  createVueWrapper(Picker, {}, { booleans: { flags: ["error"] } }),
  // @ts-expect-error -- error takes free text: a text, not a literal union
  createVueWrapper(Picker, {}, { booleans: { unions: ["error"] } }),
  // @ts-expect-error -- fill's other member is a literal: a union, not a text
  createVueWrapper(Picker, {}, { booleans: { texts: ["fill"] } }),
  // @ts-expect-error -- disabled is a flag, not a union
  createVueWrapper(Picker, {}, { booleans: { unions: ["disabled"] } }),
  // @ts-expect-error -- label is a string
  createVueWrapper(Picker, {}, { booleans: { flags: ["label"] } }),
  // @ts-expect-error -- icon takes any ReactNode: a slot
  createVueWrapper(Picker, {}, { booleans: { texts: ["icon"] } }),
  // @ts-expect-error -- Picker has no prop of that name
  createVueWrapper(Picker, {}, { booleans: { flags: ["hidden"] } }),
];

interface LooseProps {
  [name: string]: unknown;
  loading?: boolean;
}
declare const Loose: (props: LooseProps) => null;
export const KozmosLoose = createVueWrapper(
  Loose,
  {},
  { booleans: { flags: ["loading"] } },
);
export const leaked = [
  // @ts-expect-error -- a string index signature names no prop
  createVueWrapper(Loose, {}, { booleans: { flags: ["anything"] } }),
];

// A forwardRef part of Kozmos's own, wrapped again by a consumer: its
// HTML attributes' booleans are its own too.
export const KozmosMyButton = createVueWrapper(
  Button,
  {},
  {
    booleans: {
      flags: ["disabled", "isLoading", "hidden"],
      unions: ["aria-pressed"],
    },
  },
);
export const notButtons = [
  // @ts-expect-error -- variant is a string
  createVueWrapper(Button, {}, { booleans: { flags: ["variant"] } }),
];
