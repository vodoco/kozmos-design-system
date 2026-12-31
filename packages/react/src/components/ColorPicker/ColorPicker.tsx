import React from "react";
import { ChevronDown, ChevronUp } from "@kozmos-ds/icons";
import { cn, mergeAriaIds } from "../../utils";
import { useKozmosAnalytics } from "../../utils/analytics";
import { FieldWrapper } from "../FieldWrapper";
import { inputVariants, type InputStatus } from "../Input/inputVariants";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../Select";
import { Slider } from "../Slider";
import {
  COLOR_PICKER_AREA_CLASS,
  COLOR_PICKER_AREA_THUMB_CLASS,
  COLOR_PICKER_CLASS,
  COLOR_PICKER_CONTROL_CLASS,
  COLOR_PICKER_DEFAULT_PRESETS,
  COLOR_PICKER_HEX_PATTERN,
  COLOR_PICKER_FORMAT_CLASS,
  COLOR_PICKER_HEX_TARGET_CLASS,
  COLOR_PICKER_HUE_PAINT,
  COLOR_PICKER_INPUT_CLASS,
  COLOR_PICKER_INPUT_ROOM_CLASS,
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
  COLOR_PICKER_WORDS,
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
  isHexColor,
  normalizeHexColor,
  rgbToHex,
  type ColorPickerDraft,
  type ColorPickerHsl,
} from "../../recipes/color-picker";

const DEFAULT_PRESETS = COLOR_PICKER_DEFAULT_PRESETS;

/** A value's box in the label that holds its touch target (GAP-523). */
const held = (box: React.ReactNode, className?: string) => (
  <label className={cn(COLOR_PICKER_TARGET_CLASS, className)}>{box}</label>
);

export type ColorPickerFormat = "hex" | "rgb" | "hsl";

export interface ColorPickerProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "defaultValue" | "onChange" | "type" | "value"
> {
  /** The opacity, 0 to 100. */
  alpha?: number;
  /** The opacity to start from, 0 to 100, where the picker keeps its own. */
  defaultAlpha?: number;
  defaultFormat?: ColorPickerFormat;
  defaultOpen?: boolean;
  defaultValue?: string;
  description?: React.ReactNode;
  error?: boolean | string;
  format?: ColorPickerFormat;
  helperText?: string;
  label?: string;
  onAlphaChange?: (alpha: number) => void;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  onFormatChange?: (format: ColorPickerFormat) => void;
  onOpenChange?: (open: boolean) => void;
  onValueChange?: (value: string) => void;
  open?: boolean;
  paletteLabel?: string;
  presets?: string[];
  showPickerPanel?: boolean;
  showPresets?: boolean;
  status?: InputStatus;
  value?: string;
  wrapperClassName?: string;
}

export const ColorPicker = React.forwardRef<HTMLInputElement, ColorPickerProps>(
  (
    {
      alpha,
      className,
      defaultAlpha = 100,
      defaultFormat = "hsl",
      defaultOpen = false,
      defaultValue = "#135BEC",
      description,
      disabled,
      error,
      format,
      helperText,
      id,
      label,
      onAlphaChange,
      onChange,
      onFormatChange,
      onOpenChange,
      onValueChange,
      open,
      paletteLabel = "Kozmos Design System 2.0",
      presets = DEFAULT_PRESETS,
      readOnly,
      required,
      showPickerPanel = true,
      showPresets = true,
      status = "default",
      value,
      wrapperClassName,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();
    const defaultInputId = React.useId();
    const descriptionId = React.useId();
    const errorId = React.useId();
    const helperId = React.useId();
    const panelId = React.useId();
    const inputId = id || defaultInputId;
    const hasError = !!error;
    const resolvedStatus: InputStatus = hasError ? "error" : status;
    const isInvalid = resolvedStatus === "error";
    const isControlled = value !== undefined;
    const isAlphaControlled = alpha !== undefined;
    const isOpenControlled = open !== undefined;
    const isFormatControlled = format !== undefined;
    const [internalValue, setInternalValue] = React.useState(
      normalizeHexColor(defaultValue),
    );
    const [internalAlpha, setInternalAlpha] = React.useState(
      clamp(defaultAlpha, 0, 100),
    );
    const [internalOpen, setInternalOpen] = React.useState(defaultOpen);
    const [internalFormat, setInternalFormat] =
      React.useState<ColorPickerFormat>(defaultFormat);
    // What a controlled field has had typed into it, kept while it is no
    // colour yet (GAP-318): the field shows it, the colour stays the owner's.
    const [draft, setDraft] = React.useState<ColorPickerDraft | null>(null);
    const textValue = isControlled ? value || "" : internalValue;
    const fieldText = isControlled
      ? colorPickerFieldText(textValue, draft)
      : internalValue;
    // A draft the field no longer shows is dropped: the owner has refused it
    // or moved past it, and its colour coming back draws the colour.
    React.useEffect(() => {
      if (draft && fieldText !== draft.text) setDraft(null);
    }, [draft, fieldText]);
    const currentValue = normalizeHexColor(textValue);
    const currentAlpha = clamp(alpha ?? internalAlpha, 0, 100);
    const currentFormat = format ?? internalFormat;
    const isOpen = Boolean(open ?? internalOpen);
    const currentRgb = hexToRgb(currentValue);
    // The HSL last chosen, which its hex cannot always keep (GAP-319, 604).
    const [chosenHsl, setChosenHsl] = React.useState<ColorPickerHsl | null>(
      null,
    );
    // The hue last shown, which a grey after it keeps. Half a hex, on its way
    // to one in the field, is no colour to take it from.
    const [shownHue, setShownHue] = React.useState<number | null>(null);
    const currentHsl = colorPickerHeldHsl(currentValue, chosenHsl, shownHue);
    if (
      currentHsl.h !== shownHue &&
      (isControlled || isHexColor(internalValue))
    )
      setShownHue(currentHsl.h);
    const hueColor = colorPickerHueColor(currentHsl);
    const compactControlClassName = COLOR_PICKER_CONTROL_CLASS;
    const describedBy = colorPickerDescribedBy({
      hasDescription: !!description,
      descriptionId,
      error,
      errorId,
      helperId,
      helperText,
    });
    const presetValues = presets.map((preset) => normalizeHexColor(preset));
    const pickerDisabled = disabled || readOnly;

    const commitValue = (nextValue: string) => {
      const normalized = normalizeHexColor(nextValue, currentValue);
      if (!isControlled) {
        setInternalValue(normalized);
      }
      setDraft(null);
      trackEvent("ColorPicker", "color_changed", { value: normalized });
      onValueChange?.(normalized);
    };

    /** Typed text: kept as typed, controlled too (GAP-318). */
    const keepTyped = (nextValue: string) => {
      if (isControlled) setDraft({ text: nextValue, over: textValue });
      else setInternalValue(nextValue);
    };
    /** Typed text is said once it is a whole colour. */
    const sayTyped = (nextValue: string) => {
      if (!isHexColor(nextValue)) return;
      const normalized = normalizeHexColor(nextValue);
      trackEvent("ColorPicker", "color_changed", { value: normalized });
      onValueChange?.(normalized);
    };

    const setOpen = (nextOpen: boolean) => {
      if (!isOpenControlled) {
        setInternalOpen(nextOpen);
      }
      onOpenChange?.(nextOpen);
    };

    const setAlpha = (nextAlpha: number) => {
      const safeAlpha = clamp(Math.round(nextAlpha), 0, 100);
      if (!isAlphaControlled) {
        setInternalAlpha(safeAlpha);
      }
      onAlphaChange?.(safeAlpha);
    };

    const setFormat = (nextFormat: ColorPickerFormat) => {
      if (!isFormatControlled) {
        setInternalFormat(nextFormat);
      }
      onFormatChange?.(nextFormat);
    };

    const commitHsl = (nextHsl: ColorPickerHsl) => {
      const bound = colorPickerBoundHsl(nextHsl);
      setChosenHsl(bound);
      commitValue(rgbToHex(hslToRgb(bound)));
    };

    const commitRgb = (nextRgb: { r: number; g: number; b: number }) => {
      commitValue(
        rgbToHex({
          r: clamp(nextRgb.r, 0, 255),
          g: clamp(nextRgb.g, 0, 255),
          b: clamp(nextRgb.b, 0, 255),
        }),
      );
    };

    const updateFromColorArea = (
      event: React.PointerEvent<HTMLButtonElement>,
    ) => {
      const rect = event.currentTarget.getBoundingClientRect();
      commitHsl({
        h: currentHsl.h,
        ...colorPickerAreaPoint(rect, event.clientX, event.clientY),
      });
    };

    return (
      <FieldWrapper
        className={wrapperClassName}
        description={description}
        descriptionId={descriptionId}
        error={error}
        errorId={errorId}
        helperId={helperId}
        helperText={helperText}
        inputId={inputId}
        label={label}
        required={required}
        status={resolvedStatus}
      >
        <div className={COLOR_PICKER_CLASS}>
          <div className={COLOR_PICKER_ROW_CLASS}>
            <label className={COLOR_PICKER_SWATCH_LABEL_CLASS}>
              <input
                type="color"
                aria-label={COLOR_PICKER_WORDS.swatch(label)}
                className={COLOR_PICKER_SWATCH_CLASS}
                value={currentValue}
                disabled={pickerDisabled}
                onChange={(event) => commitValue(event.currentTarget.value)}
              />
            </label>
            <input
              ref={ref}
              id={inputId}
              type="text"
              inputMode="text"
              autoCapitalize="characters"
              spellCheck={false}
              value={fieldText}
              aria-describedby={mergeAriaIds(ariaDescribedBy, describedBy)}
              aria-invalid={isInvalid || ariaInvalid}
              className={cn(
                inputVariants({ status: resolvedStatus }),
                COLOR_PICKER_INPUT_CLASS,
                COLOR_PICKER_INPUT_ROOM_CLASS,
                className,
              )}
              disabled={disabled}
              readOnly={readOnly}
              required={required}
              pattern={COLOR_PICKER_HEX_PATTERN}
              onChange={(event) => {
                const nextValue = event.currentTarget.value;
                keepTyped(nextValue);
                onChange?.(event);
                sayTyped(nextValue);
              }}
              {...props}
            />
            {showPickerPanel && (
              <button
                type="button"
                aria-label={COLOR_PICKER_WORDS.toggle(isOpen)}
                aria-controls={panelId}
                aria-expanded={isOpen}
                className={COLOR_PICKER_TOGGLE_CLASS}
                disabled={disabled}
                onClick={() => setOpen(!isOpen)}
              >
                {isOpen ? (
                  <ChevronUp
                    aria-hidden="true"
                    className={COLOR_PICKER_TOGGLE_ICON_CLASS}
                  />
                ) : (
                  <ChevronDown
                    aria-hidden="true"
                    className={COLOR_PICKER_TOGGLE_ICON_CLASS}
                  />
                )}
              </button>
            )}
          </div>

          {showPickerPanel && isOpen && (
            <div id={panelId} className={COLOR_PICKER_PANEL_CLASS}>
              <button
                type="button"
                aria-label={COLOR_PICKER_WORDS.area}
                className={COLOR_PICKER_AREA_CLASS}
                disabled={pickerDisabled}
                style={{
                  background: colorPickerAreaBackground(hueColor),
                }}
                onPointerDown={(event) => {
                  updateFromColorArea(event);
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  if (event.buttons === 1) updateFromColorArea(event);
                }}
                onKeyDown={(event) => {
                  const next = colorPickerAreaKey(
                    event.key,
                    event.shiftKey,
                    currentHsl,
                  );
                  if (next) {
                    event.preventDefault();
                    commitHsl(next);
                  }
                }}
              >
                <span
                  aria-hidden="true"
                  className={COLOR_PICKER_AREA_THUMB_CLASS}
                  style={{
                    left: `${currentHsl.s}%`,
                    top: `${100 - currentHsl.l}%`,
                    transform: "translate(-50%, -50%)",
                  }}
                />
              </button>

              <Slider
                label="Hue"
                min={0}
                max={360}
                value={[currentHsl.h]}
                disabled={pickerDisabled}
                className={COLOR_PICKER_SLIDER_CLASS}
                style={COLOR_PICKER_HUE_PAINT as React.CSSProperties}
                onValueChange={([hue]) =>
                  commitHsl({ ...currentHsl, h: hue ?? currentHsl.h })
                }
              />

              <Slider
                label="Opacity"
                min={0}
                max={100}
                value={[currentAlpha]}
                disabled={pickerDisabled}
                className={COLOR_PICKER_SLIDER_CLASS}
                style={
                  colorPickerOpacityPaint(currentValue) as React.CSSProperties
                }
                onValueChange={([opacity]) => setAlpha(opacity ?? currentAlpha)}
              />

              <div className={COLOR_PICKER_VALUES_CLASS}>
                <Select
                  value={currentFormat}
                  disabled={pickerDisabled}
                  onValueChange={(next) => setFormat(next as ColorPickerFormat)}
                >
                  <SelectTrigger
                    aria-label="Color format"
                    className={colorPickerSelectClass({
                      format: true,
                      readOnly,
                    })}
                    wrapperClassName={COLOR_PICKER_FORMAT_CLASS}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hex">HEX</SelectItem>
                    <SelectItem value="rgb">RGB</SelectItem>
                    <SelectItem value="hsl">HSL</SelectItem>
                  </SelectContent>
                </Select>

                {currentFormat === "hex" ? (
                  held(
                    <input
                      type="text"
                      aria-label="Hex value"
                      inputMode="text"
                      autoCapitalize="characters"
                      spellCheck={false}
                      value={fieldText}
                      disabled={disabled}
                      readOnly={readOnly}
                      className={cn(
                        compactControlClassName,
                        COLOR_PICKER_VALUE_CLASS,
                      )}
                      pattern={COLOR_PICKER_HEX_PATTERN}
                      onChange={(event) => {
                        const nextValue = event.currentTarget.value;
                        keepTyped(nextValue);
                        sayTyped(nextValue);
                      }}
                    />,
                    COLOR_PICKER_HEX_TARGET_CLASS,
                  )
                ) : currentFormat === "rgb" ? (
                  <>
                    {held(
                      <input
                        type="number"
                        aria-label="Red value"
                        className={compactControlClassName}
                        min={0}
                        max={255}
                        value={currentRgb.r}
                        disabled={pickerDisabled}
                        onChange={(event) =>
                          commitRgb({
                            ...currentRgb,
                            r: Number(event.currentTarget.value),
                          })
                        }
                      />,
                    )}
                    {held(
                      <input
                        type="number"
                        aria-label="Green value"
                        className={compactControlClassName}
                        min={0}
                        max={255}
                        value={currentRgb.g}
                        disabled={pickerDisabled}
                        onChange={(event) =>
                          commitRgb({
                            ...currentRgb,
                            g: Number(event.currentTarget.value),
                          })
                        }
                      />,
                    )}
                    {held(
                      <input
                        type="number"
                        aria-label="Blue value"
                        className={compactControlClassName}
                        min={0}
                        max={255}
                        value={currentRgb.b}
                        disabled={pickerDisabled}
                        onChange={(event) =>
                          commitRgb({
                            ...currentRgb,
                            b: Number(event.currentTarget.value),
                          })
                        }
                      />,
                    )}
                  </>
                ) : (
                  <>
                    {held(
                      <input
                        type="number"
                        aria-label="Hue value"
                        className={compactControlClassName}
                        min={0}
                        max={360}
                        value={currentHsl.h}
                        disabled={pickerDisabled}
                        onChange={(event) =>
                          commitHsl({
                            ...currentHsl,
                            h: Number(event.currentTarget.value),
                          })
                        }
                      />,
                    )}
                    {held(
                      <input
                        type="number"
                        aria-label="Saturation value"
                        className={compactControlClassName}
                        min={0}
                        max={100}
                        value={currentHsl.s}
                        disabled={pickerDisabled}
                        onChange={(event) =>
                          commitHsl({
                            ...currentHsl,
                            s: Number(event.currentTarget.value),
                          })
                        }
                      />,
                    )}
                    {held(
                      <input
                        type="number"
                        aria-label="Lightness value"
                        className={compactControlClassName}
                        min={0}
                        max={100}
                        value={currentHsl.l}
                        disabled={pickerDisabled}
                        onChange={(event) =>
                          commitHsl({
                            ...currentHsl,
                            l: Number(event.currentTarget.value),
                          })
                        }
                      />,
                    )}
                  </>
                )}
                {held(
                  <input
                    type="number"
                    aria-label="Opacity value"
                    className={compactControlClassName}
                    min={0}
                    max={100}
                    value={currentAlpha}
                    disabled={pickerDisabled}
                    onChange={(event) =>
                      setAlpha(Number(event.currentTarget.value))
                    }
                  />,
                )}
              </div>

              <Select value={paletteLabel} disabled={pickerDisabled}>
                <SelectTrigger
                  aria-label="Color palette"
                  className={colorPickerSelectClass({ readOnly })}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={paletteLabel}>{paletteLabel}</SelectItem>
                </SelectContent>
              </Select>

              {showPresets && presetValues.length > 0 && (
                <div
                  className={COLOR_PICKER_PRESETS_CLASS}
                  role="group"
                  aria-label={COLOR_PICKER_WORDS.presets(label)}
                  style={{ gridTemplateColumns: COLOR_PICKER_PRESET_COLUMNS }}
                >
                  {presetValues.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      aria-label={COLOR_PICKER_WORDS.preset(preset)}
                      aria-pressed={preset === currentValue}
                      className={colorPickerPresetClass(
                        preset === currentValue,
                      )}
                      style={{ backgroundColor: preset }}
                      disabled={pickerDisabled}
                      onClick={() => commitValue(preset)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </FieldWrapper>
    );
  },
);

ColorPicker.displayName = "ColorPicker";
