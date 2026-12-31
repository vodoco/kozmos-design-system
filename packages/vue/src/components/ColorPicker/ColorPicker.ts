import {
  defineComponent,
  getCurrentInstance,
  h,
  normalizeClass,
  ref,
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
  COLOR_PICKER_BOXES,
  COLOR_PICKER_CLASS,
  COLOR_PICKER_CONTROL_CLASS,
  COLOR_PICKER_DEFAULT_PRESETS,
  COLOR_PICKER_HEX_PATTERN,
  COLOR_PICKER_FORMAT_CLASS,
  COLOR_PICKER_HEX_TARGET_CLASS,
  COLOR_PICKER_HUE_PAINT,
  COLOR_PICKER_INPUT_CLASS,
  COLOR_PICKER_INPUT_ROOM_CLASS,
  COLOR_PICKER_LABELS,
  COLOR_PICKER_PANEL_CLASS,
  COLOR_PICKER_PRESET_COLUMNS,
  COLOR_PICKER_PRESETS_CLASS,
  COLOR_PICKER_ROW_CLASS,
  COLOR_PICKER_SLIDER_CLASS,
  COLOR_PICKER_SWATCH_CLASS,
  COLOR_PICKER_SWATCH_LABEL_CLASS,
  COLOR_PICKER_TARGET_CLASS,
  COLOR_PICKER_TOGGLE_CLASS,
  COLOR_PICKER_TOGGLE_ICON_CLASS,
  COLOR_PICKER_VALUE_CLASS,
  COLOR_PICKER_VALUES_CLASS,
  colorPickerAreaBackground,
  colorPickerAreaKey,
  colorPickerAreaPoint,
  colorPickerBoundHsl,
  colorPickerClamp as clamp,
  colorPickerDescribedBy,
  colorPickerFieldText,
  colorPickerHeldHsl,
  colorPickerHueColor,
  colorPickerOpacityPaint,
  colorPickerPresetClass,
  colorPickerSelectClass,
  hexToRgb,
  hslToRgb,
  inputVariants,
  isHexColor,
  mergeAriaIds,
  normalizeHexColor,
  rgbToHex,
  type ColorPickerDraft,
  type ColorPickerHsl,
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
import {
  KozmosSelect,
  KozmosSelectContent,
  KozmosSelectItem,
  KozmosSelectTrigger,
  KozmosSelectValue,
} from "../Select/Select";
import { KozmosSlider } from "../Slider/Slider";
import type { KozmosColorPickerFormat, KozmosColorPickerLabels } from "./types";

type Rgb = { r: number; g: number; b: number };

const FORMATS = [
  ["hex", "HEX"],
  ["rgb", "RGB"],
  ["hsl", "HSL"],
];

/** One of the panel's lists: Kozmos's Select, named, its rows as given. */
const choice = ({
  name,
  value,
  rows,
  disabled,
  onChoose,
  ...trigger
}: {
  name: string;
  value: string;
  rows: string[][];
  disabled: boolean;
  onChoose?: (value: string) => void;
  class: string;
  wrapperClassName?: string;
}) =>
  h(
    KozmosSelect,
    { modelValue: value, disabled, "onUpdate:modelValue": onChoose },
    () => [
      h(KozmosSelectTrigger, { "aria-label": name, ...trigger }, () => [
        h(KozmosSelectValue),
      ]),
      h(KozmosSelectContent, null, () =>
        rows.map(([row, words]) =>
          h(KozmosSelectItem, { key: row, value: row! }, () => words),
        ),
      ),
    ],
  );

const valueOf = (event: Event) =>
  (event.currentTarget as HTMLInputElement).value;

/**
 * A field's change, as React's onChange hears an `<input>`: on `input` or
 * `change`, once for each new value (React's value tracker), the value it was
 * drawn with being `drawn`.
 */
const changes = (drawn: unknown, handler: (event: Event) => void) => {
  const heard = (event: Event) => {
    if (valueOf(event) !== String(drawn)) handler(event);
  };
  return { onInput: heard, onChange: heard };
};

/**
 * One of the panel's values, in the label that holds its touch target
 * (GAP-523): a number up to `max`, or without one a text. What is typed counts
 * with each key and stays as typed until the box is left, which then shows
 * the colour that stands (GAP-622).
 */
const ValueBox = defineComponent({
  name: "KozmosColorPickerValueBox",
  inheritAttrs: false,
  props: {
    max: { type: Number, default: undefined },
    targetClass: { type: String, default: undefined },
    value: { type: [Number, String], required: true },
  },
  emits: { type: (_text: string) => true },
  setup(props, { attrs, emit }) {
    const typed = ref<string | null>(null);
    return () => {
      const shown = typed.value ?? props.value;
      return h(
        "label",
        { class: cn(COLOR_PICKER_TARGET_CLASS, props.targetClass) },
        [
          h("input", {
            ...(props.max === undefined
              ? { type: "text" }
              : { type: "number", min: 0, max: props.max }),
            ...attrs,
            class: cn(COLOR_PICKER_CONTROL_CLASS, normalizeClass(attrs.class)),
            value: shown,
            onBlur: () => (typed.value = null),
            ...changes(shown, (event) => {
              typed.value = valueOf(event);
              emit("type", typed.value);
            }),
          }),
        ],
      );
    };
  },
});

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
    /** The picker's own words, in the app's language: those left out stay English. */
    labels: {
      type: Object as PropType<Partial<KozmosColorPickerLabels>>,
      default: undefined,
    },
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
    const internalValue = ref(normalizeHexColor(props.defaultValue));
    const internalAlpha = ref(clamp(props.defaultAlpha, 0, 100));
    const internalOpen = ref(props.defaultOpen);
    const internalFormat = ref<KozmosColorPickerFormat>(props.defaultFormat);

    // What the field has had typed into it, kept while it is no colour yet
    // (GAP-318): the field shows it, the colour stays what it was.
    const draft = ref<ColorPickerDraft | null>(null);

    const isControlled = () => props.modelValue !== undefined;
    const textValue = () =>
      isControlled() ? props.modelValue || "" : internalValue.value;
    const fieldText = () => colorPickerFieldText(textValue(), draft.value);
    // A draft the field no longer shows is dropped, as React's: the owner has
    // refused it or moved past it, and its colour coming back draws the colour.
    watch([draft, fieldText], () => {
      if (draft.value && fieldText() !== draft.value.text) draft.value = null;
    });
    const currentValue = () => normalizeHexColor(textValue());
    // The HSL last chosen, which its hex cannot always keep (GAP-319, 604).
    const chosenHsl = ref<ColorPickerHsl | null>(null);
    // The hue last shown, which a grey after it keeps: written as it is drawn,
    // so not a state to draw again for.
    let shownHue: number | null = null;
    const currentHsl = () =>
      colorPickerHeldHsl(currentValue(), chosenHsl.value, shownHue);

    /**
     * Each control is drawn from the state, as React's controlled ones: a
     * change the state does not take (a colour its owner refuses, a number
     * past its range) is taken back once it has answered, as React's
     * controlled input takes it back.
     */
    const redraw = () => instance?.proxy?.$forceUpdate();

    // A drag on the square or the hue: the colour it began on, and the one it
    // is on. Analytics hears of it once, as it ends (GAP-625).
    let drag: { from: string; to: string } | null = null;
    const tell = (from: string, to: string) => {
      if (to !== from)
        trackEvent("ColorPicker", "color_changed", { value: to });
    };
    const startDrag = () => {
      drag = { from: currentValue(), to: currentValue() };
    };
    const endDrag = () => {
      const ended = drag;
      drag = null;
      if (ended) tell(ended.from, ended.to);
    };

    /** A colour chosen, or typed whole: kept, and said. */
    const say = (normalized: string) => {
      const from = currentValue();
      if (!isControlled()) internalValue.value = normalized;
      if (drag) drag.to = normalized;
      else tell(from, normalized);
      emit("update:modelValue", normalized);
    };
    const commitValue = (nextValue: string) => {
      draft.value = null;
      say(normalizeHexColor(nextValue, currentValue()));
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
    const commitHsl = (nextHsl: ColorPickerHsl) => {
      const bound = colorPickerBoundHsl(nextHsl);
      chosenHsl.value = bound;
      commitValue(rgbToHex(hslToRgb(bound)));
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
      shownHue = hsl.h;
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
      const words = { ...COLOR_PICKER_LABELS, ...props.labels };

      const row = h("div", { class: COLOR_PICKER_ROW_CLASS }, [
        h("label", { class: COLOR_PICKER_SWATCH_LABEL_CLASS }, [
          h("input", {
            type: "color",
            "aria-label": words.swatch(props.label),
            class: COLOR_PICKER_SWATCH_CLASS,
            value,
            disabled: pickerDisabled,
            ...changes(
              value,
              held((event: Event) => commitValue(valueOf(event))),
            ),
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
            changes(
              text,
              held((event: Event) => {
                const typed = valueOf(event);
                draft.value = { text: typed, over: textValue() };
                emit("change", event);
                if (isHexColor(typed)) say(normalizeHexColor(typed));
              }),
            ),
          ),
        }),
        props.showPickerPanel
          ? h(
              "button",
              {
                type: "button",
                "aria-label": isOpen ? words.hide : words.show,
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

      // The format's numbers, and one of them typed: an empty box says none.
      const channels: Record<string, number> = {
        ...(format === "rgb" ? rgb : hsl),
      };
      const typeChannel = (channel: string, typed: string) => {
        if (typed === "") return;
        const next = { [channel]: Number(typed) };
        if (format === "rgb") commitRgb({ ...rgb, ...next });
        else commitHsl({ ...hsl, ...next });
      };
      const values =
        format === "hex"
          ? [
              h(ValueBox, {
                key: "hexValue",
                "aria-label": words.hexValue,
                inputmode: "text",
                autocapitalize: "characters",
                spellcheck: false,
                value,
                disabled,
                readonly: readOnly,
                class: COLOR_PICKER_VALUE_CLASS,
                targetClass: COLOR_PICKER_HEX_TARGET_CLASS,
                pattern: COLOR_PICKER_HEX_PATTERN,
                onType: (typed) => {
                  if (isHexColor(typed)) commitValue(typed);
                },
              }),
            ]
          : COLOR_PICKER_BOXES[format].map(([word, channel, max]) =>
              h(ValueBox, {
                key: word,
                "aria-label": words[word],
                max,
                value: channels[channel]!,
                disabled: pickerDisabled,
                onType: (typed) => typeChannel(channel, typed),
              }),
            );

      const panel =
        props.showPickerPanel && isOpen
          ? h("div", { id: panelId, class: COLOR_PICKER_PANEL_CLASS }, [
              h(
                "button",
                {
                  type: "button",
                  "aria-label": words.area,
                  class: COLOR_PICKER_AREA_CLASS,
                  disabled: pickerDisabled,
                  style: { background: colorPickerAreaBackground(hueColor) },
                  onLostpointercapture: endDrag,
                  onPointerdown: (event: PointerEvent) => {
                    startDrag();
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
              h(KozmosSlider, {
                label: words.hue,
                min: 0,
                max: 360,
                modelValue: [hsl.h],
                disabled: pickerDisabled,
                class: COLOR_PICKER_SLIDER_CLASS,
                style: COLOR_PICKER_HUE_PAINT,
                onLostpointercapture: endDrag,
                onPointerdown: startDrag,
                "onUpdate:modelValue": ([hue]: number[]) =>
                  commitHsl({ ...hsl, h: hue ?? hsl.h }),
              }),
              h(KozmosSlider, {
                label: words.opacity,
                min: 0,
                max: 100,
                modelValue: [alpha],
                disabled: pickerDisabled,
                class: COLOR_PICKER_SLIDER_CLASS,
                style: colorPickerOpacityPaint(value),
                "onUpdate:modelValue": ([opacity]: number[]) =>
                  setAlpha(opacity ?? alpha),
              }),
              h("div", { class: COLOR_PICKER_VALUES_CLASS }, [
                choice({
                  name: words.format,
                  value: format,
                  rows: FORMATS,
                  disabled: pickerDisabled,
                  class: colorPickerSelectClass({ format: true, readOnly }),
                  wrapperClassName: COLOR_PICKER_FORMAT_CLASS,
                  onChoose: (next) =>
                    setFormat(next as KozmosColorPickerFormat),
                }),
                ...values,
                h(ValueBox, {
                  key: "opacityValue",
                  "aria-label": words.opacityValue,
                  max: 100,
                  value: alpha,
                  disabled: pickerDisabled,
                  onType: (typed) => {
                    if (typed !== "") setAlpha(Number(typed));
                  },
                }),
              ]),
              choice({
                name: words.palette,
                value: props.paletteLabel,
                rows: [[props.paletteLabel, props.paletteLabel]],
                disabled: pickerDisabled,
                class: colorPickerSelectClass({ readOnly }),
              }),
              props.showPresets && presetValues.length > 0
                ? h(
                    "div",
                    {
                      class: COLOR_PICKER_PRESETS_CLASS,
                      role: "group",
                      "aria-label": words.presets(props.label),
                      style: {
                        gridTemplateColumns: COLOR_PICKER_PRESET_COLUMNS,
                      },
                    },
                    presetValues.map((preset) =>
                      h("button", {
                        key: preset,
                        type: "button",
                        "aria-label": words.preset(preset),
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
