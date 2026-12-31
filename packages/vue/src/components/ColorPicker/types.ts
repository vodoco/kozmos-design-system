/**
 * ColorPicker's public prop types, written out so the package's declarations
 * name nothing outside it.
 */

/** How the panel's value row writes the colour: one hex field, or three numbers. */
export type KozmosColorPickerFormat = "hex" | "rgb" | "hsl";

/**
 * The picker's own words, in the app's language: English where one is left
 * out. The two sliders' names are drawn; the others are read out.
 */
export interface KozmosColorPickerLabels {
  /** The field's swatch, which opens the browser's own picker. */
  swatch: (label?: string) => string;
  /** The field's button while the panel is closed, and while it is open. */
  show: string;
  hide: string;
  /** The square. */
  area: string;
  /** The sliders. */
  hue: string;
  opacity: string;
  /** The list of formats, and each format's boxes. */
  format: string;
  hexValue: string;
  redValue: string;
  greenValue: string;
  blueValue: string;
  hueValue: string;
  saturationValue: string;
  lightnessValue: string;
  opacityValue: string;
  /** The palette's list, the presets' group and each preset. */
  palette: string;
  presets: (label?: string) => string;
  preset: (color: string) => string;
}
