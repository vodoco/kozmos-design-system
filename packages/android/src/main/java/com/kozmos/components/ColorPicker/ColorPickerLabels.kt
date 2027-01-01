package com.kozmos.components.colorpicker

import androidx.compose.runtime.Immutable

/**
 * [KozmosColorPicker]'s own words, in the product's language: those it draws
 * over its sliders, and those TalkBack alone is told.
 *
 * [area] is the panel's square and [areaValue] what it says of a saturation
 * and a lightness, each a whole percentage; [lighter], [darker],
 * [moreSaturated] and [lessSaturated] are its actions, which move the colour
 * ten at a time. An adjust, which goes one way, moves the saturation.
 *
 * [field] is what the field is called where the picker has no label. [show]
 * and [hide] are its button's, closed and open. [hue] and [opacity] are the
 * sliders', [format] and [palette] the two lists', and those that end in
 * `Value` the boxes'. [preset] is a preset's, given its colour, "#135BEC".
 */
@Immutable
data class KozmosColorPickerLabels(
    val area: String = "Choose saturation and lightness",
    val areaValue: (saturation: Int, lightness: Int) -> String = ::kozmosColorPickerAreaValue,
    val lighter: String = "Lighter",
    val darker: String = "Darker",
    val moreSaturated: String = "More saturated",
    val lessSaturated: String = "Less saturated",
    val field: String = "Color",
    val show: String = "Show color picker",
    val hide: String = "Hide color picker",
    val hue: String = "Hue",
    val opacity: String = "Opacity",
    val format: String = "Color format",
    val palette: String = "Color palette",
    val hexValue: String = "Hex value",
    val redValue: String = "Red value",
    val greenValue: String = "Green value",
    val blueValue: String = "Blue value",
    val hueValue: String = "Hue value",
    val saturationValue: String = "Saturation value",
    val lightnessValue: String = "Lightness value",
    val opacityValue: String = "Opacity value",
    val preset: (color: String) -> String = ::kozmosColorPickerPreset
)

private fun kozmosColorPickerAreaValue(saturation: Int, lightness: Int): String =
    "$saturation percent saturation, $lightness percent lightness"

private fun kozmosColorPickerPreset(color: String): String = "Use $color"
