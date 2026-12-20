import {
  defineComponent,
  getCurrentInstance,
  h,
  inject,
  normalizeClass,
  ref,
  ssrContextKey,
  useId,
  watch,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { ChevronDown, ChevronUp } from "@kozmos-ds/icons/vue";
import {
  cn,
  COLOR_PICKER_AREA_CLASS,
  COLOR_PICKER_AREA_THUMB_CLASS,
  COLOR_PICKER_CLASS,
  COLOR_PICKER_CONTROL_CLASS,
  COLOR_PICKER_DEFAULT_PRESETS,
  COLOR_PICKER_HEX_PATTERN,
  COLOR_PICKER_HUE_BACKGROUND,
  COLOR_PICKER_INPUT_CLASS,
  COLOR_PICKER_INPUT_ROOM_CLASS,
  COLOR_PICKER_PALETTE_CLASS,
  COLOR_PICKER_PANEL_CLASS,
  COLOR_PICKER_PRESET_COLUMNS,
  COLOR_PICKER_PRESETS_CLASS,
  COLOR_PICKER_RANGE_CLASS,
  COLOR_PICKER_RANGE_LABEL_CLASS,
  COLOR_PICKER_ROW_CLASS,
  COLOR_PICKER_SWATCH_CLASS,
  COLOR_PICKER_SWATCH_LABEL_CLASS,
  COLOR_PICKER_TARGET_CLASS,
  COLOR_PICKER_TOGGLE_CLASS,
  COLOR_PICKER_TOGGLE_ICON_CLASS,
  COLOR_PICKER_VALUE_CLASS,
  COLOR_PICKER_VALUES_CLASS,
  COLOR_PICKER_WORDS,
  colorPickerAreaBackground,
  colorPickerAreaKey,
  colorPickerAreaPoint,
  colorPickerClamp as clamp,
  colorPickerDescribedBy,
  colorPickerFieldText,
  colorPickerHeldHue,
  colorPickerHueColor,
  colorPickerOpacityBackground,
  colorPickerPresetClass,
  colorPickerValueColumns,
  hexToRgb,
  hslToRgb,
  inputVariants,
  isHexColor,
  mergeAriaIds,
  normalizeHexColor,
  rgbToHex,
  rgbToHsl,
  type ColorPickerDraft,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { KozmosFieldWrapper } from "../FieldWrapper/FieldWrapper";
import {
  attributeFlag,
  listeners,
  readOnlyOf,
  without,
} from "../FieldWrapper/fieldModel";
import type { KozmosInputStatus } from "../Input/types";
import type { KozmosColorPickerFormat } from "./types";

type Hsl = { h: number; s: number; l: number };
type Rgb = { r: number; g: number; b: number };

/**
 * A panel control in its label, which draws a text or number field's touch
 * target and a <select>'s 36 box (GAP-523).
 */
const inTarget = (control: VNode) =>
  h("label", { class: COLOR_PICKER_TARGET_CLASS }, [control]);

/**
 * A native select drawn as React's controlled one: its option `selected`
 * in the server render, as React writes it, and the select's value set on
 * the element after each draw, so a choice the state refuses goes back.
 */
const selectValue = (value: string) => {
  const hold = ({ el }: VNode) => {
    if (el && (el as HTMLSelectElement).value !== value)
      (el as HTMLSelectElement).value = value;
  };
  return { onVnodeMounted: hold, onVnodeUpdated: hold };
};
/** An option, `selected` in the server render only, as React writes it. */
const optionOf =
  (serverRender: boolean) => (value: string, text: string, chosen: string) =>
    h(
      "option",
      serverRender && value === chosen ? { value, selected: true } : { value },
      text,
    );

const valueOf = (event: Event) =>
  (event.currentTarget as HTMLInputElement | HTMLSelectElement).value;

/**
 * Vue's counterpart of React's ColorPicker: a hex field inside a
 * KozmosFieldWrapper, with a native colour swatch at its start and, with
 * `show-picker-panel`, a toggle at its end that opens the panel under it:
 * a saturation and lightness area (pointer and arrow keys, Shift for ten),
 * hue and opacity sliders, the value row in the chosen format (one hex
 * field, or RGB or HSL numbers, and the opacity), the palette and the
 * presets. Drawn element for element as React's, from the same recipe
 * (recipes/color-picker.ts).
 *
 * Its models are React's controlled pairs: `v-model` the colour (React's
 * `value` with `onValueChange`), always `#RRGGBB`; `v-model:alpha`,
 * `v-model:format` and `v-model:open`, with `default-value`,
 * `default-alpha`, `default-format` and `default-open` for an uncontrolled
 * one. A colour chosen anywhere emits `update:modelValue` and reports
 * `color_changed`; typing in the field emits `change` with the input event,
 * as React's `onChange`, and the colour only once the text is a whole hex
 * colour. Every other attribute and listener reaches the field, as React's
 * `...props`; `wrapper-class-name` reaches the field around it.
 */
export const KozmosColorPicker = defineComponent({
  name: "KozmosColorPicker",
  inheritAttrs: false,
  props: {
    /** The opacity, 0 to 100: `v-model:alpha`. */
    alpha: { type: Number, default: undefined },
    defaultAlpha: { type: Number, default: 100 },
    defaultFormat: {
      type: String as PropType<KozmosColorPickerFormat>,
      default: "hsl",
    },
    defaultOpen: { type: Boolean, default: false },
    defaultValue: { type: String, default: "#135BEC" },
    // String first, as Vue reads a `[String, Boolean]` prop: "" is an
    // error with no words, as React's `error=""` is.
    error: {
      type: [String, Boolean] as PropType<boolean | string>,
      default: undefined,
    },
    /** The value row's format: `v-model:format`. */
    format: {
      type: String as PropType<KozmosColorPickerFormat>,
      default: undefined,
    },
    helperText: { type: String, default: undefined },
    label: { type: String, default: undefined },
    /** Whether the panel is open: `v-model:open`. */
    open: { type: Boolean, default: undefined },
    paletteLabel: { type: String, default: "Kozmos Design System 2.0" },
    presets: {
      type: Array as PropType<string[]>,
      default: () => COLOR_PICKER_DEFAULT_PRESETS,
    },
    showPickerPanel: { type: Boolean, default: true },
    showPresets: { type: Boolean, default: true },
    status: {
      type: String as PropType<KozmosInputStatus>,
      default: "default",
    },
    /** The colour, `v-model`: React's `value`. */
    modelValue: { type: String, default: undefined },
    wrapperClassName: { type: String, default: undefined },
  },
  emits: {
    /** React's onAlphaChange: the opacity chosen, 0 to 100. */
    "update:alpha": (_alpha: number) => true,
    /** React's onFormatChange: the format chosen. */
    "update:format": (_format: KozmosColorPickerFormat) => true,
    /** React's onOpenChange: the panel opened or closed. */
    "update:open": (_open: boolean) => true,
    /** React's onValueChange: the colour, as `#RRGGBB`. */
    "update:modelValue": (_value: string) => true,
    /** React's onChange: the field's input event, on every keystroke. */
    change: (_event: Event) => true,
  },
  slots: Object as SlotsType<{
    /** Supporting guidance under the label, as React's `description`. */
    description?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const { trackEvent } = useKozmosAnalytics();
    const instance = getCurrentInstance();
    const defaultInputId = useId();
    const descriptionId = useId();
    const errorId = useId();
    const helperId = useId();
    const panelId = useId();
    const option = optionOf(inject(ssrContextKey, null) !== null);
    const internalValue = ref(normalizeHexColor(props.defaultValue));
    const internalAlpha = ref(clamp(props.defaultAlpha, 0, 100));
    const internalOpen = ref(props.defaultOpen);
    const internalFormat = ref<KozmosColorPickerFormat>(props.defaultFormat);

    // What a controlled field has had typed into it, kept while it is no
    // colour yet (GAP-318): the field shows it, the colour stays the owner's.
    const draft = ref<ColorPickerDraft | null>(null);

    const isControlled = () => props.modelValue !== undefined;
    const textValue = () =>
      isControlled() ? props.modelValue || "" : internalValue.value;
    const fieldText = () =>
      isControlled()
        ? colorPickerFieldText(textValue(), draft.value)
        : internalValue.value;
    // A draft the field no longer shows is dropped, as React's: the owner has
    // refused it or moved past it, and its colour coming back draws the colour.
    watch([draft, fieldText], () => {
      if (draft.value && fieldText() !== draft.value.text) draft.value = null;
    });
    const currentValue = () => normalizeHexColor(textValue());
    // The hue last chosen, which a grey's hex cannot keep (GAP-319).
    const chosenHue = ref<number | null>(null);
    const currentHsl = (): Hsl =>
      colorPickerHeldHue(rgbToHsl(hexToRgb(currentValue())), chosenHue.value);

    /**
     * Each control is drawn from the state, as React's controlled ones: a
     * change the state does not take (a colour its owner refuses, a number
     * past its range) is taken back once it has answered, as React's
     * controlled input takes it back.
     */
    const redraw = () => instance?.proxy?.$forceUpdate();

    const commitValue = (nextValue: string) => {
      const normalized = normalizeHexColor(nextValue, currentValue());
      if (!isControlled()) internalValue.value = normalized;
      draft.value = null;
      trackEvent("ColorPicker", "color_changed", { value: normalized });
      emit("update:modelValue", normalized);
    };
    /** Typed text: kept as typed, controlled too (GAP-318), said once it is a colour. */
    const typed = (nextValue: string) => {
      if (isControlled()) draft.value = { text: nextValue, over: textValue() };
      else internalValue.value = nextValue;
    };
    const sayTyped = (nextValue: string) => {
      if (isHexColor(nextValue)) {
        const normalized = normalizeHexColor(nextValue);
        trackEvent("ColorPicker", "color_changed", { value: normalized });
        emit("update:modelValue", normalized);
      }
    };
    const setOpen = (nextOpen: boolean) => {
      if (props.open === undefined) internalOpen.value = nextOpen;
      emit("update:open", nextOpen);
    };
    const setAlpha = (nextAlpha: number) => {
      const safeAlpha = clamp(Math.round(nextAlpha), 0, 100);
      if (props.alpha === undefined) internalAlpha.value = safeAlpha;
      emit("update:alpha", safeAlpha);
    };
    const setFormat = (nextFormat: KozmosColorPickerFormat) => {
      if (props.format === undefined) internalFormat.value = nextFormat;
      emit("update:format", nextFormat);
    };
    const commitHsl = (nextHsl: Hsl) => {
      chosenHue.value = nextHsl.h;
      commitValue(rgbToHex(hslToRgb(nextHsl)));
    };
    const commitRgb = (nextRgb: Rgb) =>
      commitValue(
        rgbToHex({
          r: clamp(nextRgb.r, 0, 255),
          g: clamp(nextRgb.g, 0, 255),
          b: clamp(nextRgb.b, 0, 255),
        }),
      );
    const updateFromColorArea = (event: PointerEvent) => {
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      commitHsl({
        h: currentHsl().h,
        ...colorPickerAreaPoint(rect, event.clientX, event.clientY),
      });
    };
    /** A handler that redraws its control from the state after it. */
    const held =
      <E extends Event>(handler: (event: E) => void) =>
      (event: E) => {
        handler(event);
        redraw();
      };
    /**
     * A field's change, as React's onChange hears an `<input>`: on `input`
     * or `change`, once for each new value (React's value tracker), the
     * value it was drawn with being `drawn`.
     */
    const changes = (drawn: unknown, handler: (event: Event) => void) => {
      const heard = held((event: Event) => {
        if (valueOf(event) !== String(drawn)) handler(event);
      });
      return { onInput: heard, onChange: heard };
    };

    const numberField = (
      label: string,
      max: number,
      value: number,
      disabled: boolean,
      onChange: (value: number) => void,
    ) =>
      inTarget(
        h("input", {
          type: "number",
          "aria-label": label,
          class: COLOR_PICKER_CONTROL_CLASS,
          min: 0,
          max,
          value,
          disabled,
          ...changes(value, (event) => onChange(Number(valueOf(event)))),
        }),
      );

    return () => {
      const {
        class: className,
        id,
        disabled: disabledAttr,
        required: requiredAttr,
        "aria-describedby": ariaDescribedBy,
        "aria-invalid": ariaInvalid,
        onInput,
        ...rest
      } = without(attrs, "readOnly", "read-only", "readonly");
      const disabled = attributeFlag(disabledAttr);
      const readOnly = readOnlyOf(attrs);
      const required = attributeFlag(requiredAttr);
      const inputId = (id as string | undefined) || defaultInputId;
      const hasError = !!props.error;
      const resolvedStatus: KozmosInputStatus = hasError
        ? "error"
        : props.status;
      const isInvalid = resolvedStatus === "error";
      const value = currentValue();
      const text = fieldText();
      const alpha = clamp(props.alpha ?? internalAlpha.value, 0, 100);
      const format = props.format ?? internalFormat.value;
      const isOpen = Boolean(props.open ?? internalOpen.value);
      const rgb = hexToRgb(value);
      const hsl = currentHsl();
      const hueColor = colorPickerHueColor(hsl);
      const describedBy = colorPickerDescribedBy({
        hasDescription: !!slots.description,
        descriptionId,
        error: props.error,
        errorId,
        helperId,
        helperText: props.helperText,
      });
      const presetValues = props.presets.map((preset) =>
        normalizeHexColor(preset),
      );
      const pickerDisabled = disabled || readOnly;

      const row = h("div", { class: COLOR_PICKER_ROW_CLASS }, [
        h("label", { class: COLOR_PICKER_SWATCH_LABEL_CLASS }, [
          h("input", {
            type: "color",
            "aria-label": COLOR_PICKER_WORDS.swatch(props.label),
            class: COLOR_PICKER_SWATCH_CLASS,
            value,
            disabled: pickerDisabled,
            ...changes(value, (event) => commitValue(valueOf(event))),
          }),
        ]),
        h("input", {
          id: inputId,
          type: "text",
          inputmode: "text",
          autocapitalize: "characters",
          spellcheck: false,
          value: text,
          "aria-describedby": mergeAriaIds(
            ariaDescribedBy as string | undefined,
            describedBy,
          ),
          "aria-invalid": isInvalid ? "true" : (ariaInvalid as string),
          class: cn(
            inputVariants({ status: resolvedStatus }),
            COLOR_PICKER_INPUT_CLASS,
            COLOR_PICKER_INPUT_ROOM_CLASS,
            normalizeClass(className),
          ),
          disabled,
          readonly: readOnly,
          required,
          pattern: COLOR_PICKER_HEX_PATTERN,
          ...rest,
          ...((field) => ({
            onInput: listeners(field.onInput, onInput),
            onChange: field.onChange,
          }))(
            changes(text, (event) => {
              const nextValue = valueOf(event);
              typed(nextValue);
              emit("change", event);
              sayTyped(nextValue);
            }),
          ),
        }),
        props.showPickerPanel
          ? h(
              "button",
              {
                type: "button",
                "aria-label": COLOR_PICKER_WORDS.toggle(isOpen),
                "aria-controls": panelId,
                "aria-expanded": isOpen ? "true" : "false",
                class: COLOR_PICKER_TOGGLE_CLASS,
                disabled,
                onClick: () => setOpen(!isOpen),
              },
              [
                h(isOpen ? ChevronUp : ChevronDown, {
                  "aria-hidden": "true",
                  class: COLOR_PICKER_TOGGLE_ICON_CLASS,
                }),
              ],
            )
          : null,
      ]);

      const values =
        format === "hex"
          ? [
              inTarget(
                h("input", {
                  type: "text",
                  "aria-label": "Hex value",
                  inputmode: "text",
                  autocapitalize: "characters",
                  spellcheck: false,
                  value: text,
                  disabled,
                  readonly: readOnly,
                  class: cn(
                    COLOR_PICKER_CONTROL_CLASS,
                    COLOR_PICKER_VALUE_CLASS,
                  ),
                  pattern: COLOR_PICKER_HEX_PATTERN,
                  ...changes(text, (event) => {
                    const nextValue = valueOf(event);
                    typed(nextValue);
                    sayTyped(nextValue);
                  }),
                }),
              ),
            ]
          : format === "rgb"
            ? [
                numberField("Red value", 255, rgb.r, pickerDisabled, (r) =>
                  commitRgb({ ...rgb, r }),
                ),
                numberField("Green value", 255, rgb.g, pickerDisabled, (g) =>
                  commitRgb({ ...rgb, g }),
                ),
                numberField("Blue value", 255, rgb.b, pickerDisabled, (b) =>
                  commitRgb({ ...rgb, b }),
                ),
              ]
            : [
                numberField("Hue value", 360, hsl.h, pickerDisabled, (h) =>
                  commitHsl({ ...hsl, h }),
                ),
                numberField(
                  "Saturation value",
                  100,
                  hsl.s,
                  pickerDisabled,
                  (s) => commitHsl({ ...hsl, s }),
                ),
                numberField(
                  "Lightness value",
                  100,
                  hsl.l,
                  pickerDisabled,
                  (l) => commitHsl({ ...hsl, l }),
                ),
              ];

      const panel =
        props.showPickerPanel && isOpen
          ? h("div", { id: panelId, class: COLOR_PICKER_PANEL_CLASS }, [
              h(
                "button",
                {
                  type: "button",
                  "aria-label": COLOR_PICKER_WORDS.area,
                  class: COLOR_PICKER_AREA_CLASS,
                  disabled: pickerDisabled,
                  style: { background: colorPickerAreaBackground(hueColor) },
                  onPointerdown: (event: PointerEvent) => {
                    updateFromColorArea(event);
                    (event.currentTarget as HTMLElement).setPointerCapture(
                      event.pointerId,
                    );
                  },
                  onPointermove: (event: PointerEvent) => {
                    if (event.buttons === 1) updateFromColorArea(event);
                  },
                  onKeydown: (event: KeyboardEvent) => {
                    const next = colorPickerAreaKey(
                      event.key,
                      event.shiftKey,
                      hsl,
                    );
                    if (next) {
                      event.preventDefault();
                      commitHsl(next);
                    }
                  },
                },
                [
                  h("span", {
                    "aria-hidden": "true",
                    class: COLOR_PICKER_AREA_THUMB_CLASS,
                    style: {
                      left: `${hsl.s}%`,
                      top: `${100 - hsl.l}%`,
                      transform: "translate(-50%, -50%)",
                    },
                  }),
                ],
              ),
              h("label", { class: COLOR_PICKER_RANGE_LABEL_CLASS }, [
                h("span", null, "Hue"),
                h("input", {
                  type: "range",
                  min: 0,
                  max: 360,
                  value: hsl.h,
                  disabled: pickerDisabled,
                  "aria-label": "Hue",
                  class: COLOR_PICKER_RANGE_CLASS,
                  style: {
                    accentColor: value,
                    backgroundImage: COLOR_PICKER_HUE_BACKGROUND,
                  },
                  ...changes(hsl.h, (event) =>
                    commitHsl({ ...hsl, h: Number(valueOf(event)) }),
                  ),
                }),
              ]),
              h("label", { class: COLOR_PICKER_RANGE_LABEL_CLASS }, [
                h("span", null, "Opacity"),
                h("input", {
                  type: "range",
                  min: 0,
                  max: 100,
                  value: alpha,
                  disabled: pickerDisabled,
                  "aria-label": "Opacity",
                  class: COLOR_PICKER_RANGE_CLASS,
                  style: {
                    accentColor: value,
                    backgroundImage: colorPickerOpacityBackground(value),
                  },
                  ...changes(alpha, (event) =>
                    setAlpha(Number(valueOf(event))),
                  ),
                }),
              ]),
              h(
                "div",
                {
                  class: COLOR_PICKER_VALUES_CLASS,
                  style: {
                    gridTemplateColumns: colorPickerValueColumns(format),
                  },
                },
                [
                  inTarget(
                    h(
                      "select",
                      {
                        "aria-label": "Color format",
                        class: COLOR_PICKER_CONTROL_CLASS,
                        ...selectValue(format),
                        disabled: pickerDisabled,
                        onChange: held((event: Event) =>
                          setFormat(valueOf(event) as KozmosColorPickerFormat),
                        ),
                      },
                      [
                        option("hex", "HEX", format),
                        option("rgb", "RGB", format),
                        option("hsl", "HSL", format),
                      ],
                    ),
                  ),
                  ...values,
                  numberField(
                    "Opacity value",
                    100,
                    alpha,
                    pickerDisabled,
                    setAlpha,
                  ),
                ],
              ),
              inTarget(
                h(
                  "select",
                  {
                    "aria-label": "Color palette",
                    class: cn(
                      COLOR_PICKER_CONTROL_CLASS,
                      COLOR_PICKER_PALETTE_CLASS,
                    ),
                    ...selectValue(props.paletteLabel),
                    disabled: pickerDisabled,
                    onChange: held(() => undefined),
                  },
                  [
                    option(
                      props.paletteLabel,
                      props.paletteLabel,
                      props.paletteLabel,
                    ),
                  ],
                ),
              ),
              props.showPresets && presetValues.length > 0
                ? h(
                    "div",
                    {
                      class: COLOR_PICKER_PRESETS_CLASS,
                      role: "group",
                      "aria-label": COLOR_PICKER_WORDS.presets(props.label),
                      style: {
                        gridTemplateColumns: COLOR_PICKER_PRESET_COLUMNS,
                      },
                    },
                    presetValues.map((preset) =>
                      h("button", {
                        key: preset,
                        type: "button",
                        "aria-label": COLOR_PICKER_WORDS.preset(preset),
                        "aria-pressed": preset === value ? "true" : "false",
                        class: colorPickerPresetClass(preset === value),
                        style: { backgroundColor: preset },
                        disabled: pickerDisabled,
                        onClick: () => commitValue(preset),
                      }),
                    ),
                  )
                : null,
            ])
          : null;

      return h(
        KozmosFieldWrapper,
        {
          class: props.wrapperClassName,
          descriptionId,
          error: props.error,
          errorId,
          helperId,
          helperText: props.helperText,
          inputId,
          label: props.label,
          required,
          status: resolvedStatus,
        },
        {
          ...(slots.description
            ? { description: () => slots.description?.() }
            : {}),
          default: () => h("div", { class: COLOR_PICKER_CLASS }, [row, panel]),
        },
      );
    };
  },
});
