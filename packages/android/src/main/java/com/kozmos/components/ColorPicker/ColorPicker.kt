package com.kozmos.components.colorpicker

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.layout.layoutId
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsPropertyReceiver
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.OffsetMapping
import androidx.compose.ui.text.input.TransformedText
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import com.kozmos.components.fieldwrapper.KozmosFieldDescription
import com.kozmos.components.fieldwrapper.KozmosFieldLabel
import com.kozmos.components.fieldwrapper.KozmosFieldLook
import com.kozmos.components.fieldwrapper.KozmosFieldState
import com.kozmos.components.fieldwrapper.kozmosFieldLook
import com.kozmos.components.fieldwrapper.kozmosFieldState
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.input.fieldWords
import com.kozmos.components.listbox.KozmosOptionRow
import com.kozmos.components.listbox.KozmosOptionWords
import com.kozmos.components.select.KozmosSelect
import com.kozmos.components.select.SelectTriggerField
import com.kozmos.components.slider.KozmosSlider
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.kozmosShadow
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import java.util.Locale
import kotlin.math.roundToInt
import kotlin.reflect.KProperty1

enum class KozmosColorPickerFormat {
    Hex,
    Rgb,
    Hsl
}

/**
 * A colour, "#135BEC", in a field that opens a panel of ways to choose one.
 *
 * [format] is what the panel's values are first written in, and the visitor
 * switches it; [onFormatChange] hears that. With it, a [format] the app
 * changes is followed too, so an app can hold it. [onOpenChange] hears the
 * panel asked open or shut, which an app that holds [expanded] acts on.
 *
 * [showPickerPanel] false leaves the swatch and the hex alone, and the hex is
 * typed in the field, as React's always is: [onValueChange] hears a whole
 * colour, "#FFF" as "#FFFFFF", and half of one stays in the field.
 * [readOnlyLabel] is then what a read-only field says of itself.
 *
 * On a grey or a black, which has no hue, the panel keeps the one there was,
 * and a new colour from the app brings its own.
 *
 * The panel's square takes a press, a drag, the arrows and TalkBack's moves,
 * and each value's box is typed in, so a colour can be chosen from any of
 * them. [labels] are the picker's own words, drawn and said.
 *
 * [placeholder] is what the field shows while [value] is empty; without it an
 * empty value is drawn as #135BEC.
 */
@Composable
fun KozmosColorPicker(
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    alpha: Float = 100f,
    onAlphaChange: (Float) -> Unit = {},
    label: String? = null,
    helperText: String? = null,
    paletteLabel: String = "Kozmos Design System 2.0",
    presets: List<String> = kozmosColorPickerDefaultPresets,
    format: KozmosColorPickerFormat = KozmosColorPickerFormat.Hsl,
    expanded: Boolean? = null,
    defaultExpanded: Boolean = false,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    status: KozmosInputStatus = KozmosInputStatus.Default,
    /** Said "Required" on the field, the mark after the label (decision 265, GAP-469). */
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL,
    /** Words between the label and the field, what to know before a colour is chosen. */
    description: String? = null,
    onFormatChange: ((KozmosColorPickerFormat) -> Unit)? = null,
    onOpenChange: ((Boolean) -> Unit)? = null,
    placeholder: String? = null,
    showPickerPanel: Boolean = true,
    readOnlyLabel: String = KozmosFieldState.READ_ONLY_LABEL,
    /** The picker's own words, in the product's language; one left out stays English. */
    labels: KozmosColorPickerLabels = KozmosColorPickerLabels()
) {
    var internalExpanded by rememberSaveable { mutableStateOf(defaultExpanded) }
    // Followed only where the app hears of the visitor's: else where it starts.
    var currentFormat by rememberSaveable(if (onFormatChange != null) format else null) { mutableStateOf(format) }
    val isExpanded = expanded ?: internalExpanded
    val setExpanded: (Boolean) -> Unit = { next ->
        if (expanded == null) internalExpanded = next
        onOpenChange?.invoke(next)
    }
    val normalizedValue = normalizeHexColor(value)
    val color = colorFromHex(normalizedValue)
    // What the panel's sliders chose, which the hex cannot always keep (GAP-604).
    var chosenHsl by rememberSaveable(stateSaver = HslColorSaver) { mutableStateOf<HslColor?>(null) }
    // The hue last shown, which a grey after it keeps: written as it is drawn, so not a state to draw again for.
    val lastHue = rememberSaveable { intArrayOf(-1) }
    val hsl = heldHsl(normalizedValue, chosenHsl, lastHue[0].takeIf { it >= 0 })
    SideEffect { lastHue[0] = hsl.h }
    val fieldShape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    val look = kozmosFieldLook(enabled, readOnly, status)
    val usable = enabled && !readOnly

    val trackEvent = LocalKozmosAnalytics.current
    /** Tells analytics of a colour once it is chosen: a drag's as it ends. */
    fun tell(before: String, after: String) {
        if (after != before) trackEvent(KozmosAnalyticsEvent(component = "ColorPicker", eventName = "color_changed", properties = mapOf("value" to after)))
    }
    fun choose(hex: String) {
        onValueChange(hex)
        tell(if (isHexColor(value)) normalizedValue else "", hex)
    }
    // What a move began on and has come to, until it ends.
    val moving = remember { arrayOfNulls<String>(2) }
    fun move(next: HslColor) {
        if (moving[0] == null) moving[0] = normalizedValue
        moving[1] = next.hex
        chosenHsl = next
        onValueChange(next.hex)
    }
    fun moved() {
        moving[0]?.let { from -> tell(from, moving[1] ?: from) }
        moving[0] = null
    }
    // Whether a value's box is being typed in: a press on the square or a
    // slider leaves it as it lifts, as on the web, where that takes the focus.
    // As it lifts, for the keyboard that goes may move what is under the finger.
    val typing = remember { booleanArrayOf(false) }
    val focus = LocalFocusManager.current
    val leaveTheBox = { if (typing[0]) focus.clearFocus() }

    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing75)
    ) {
        if (label != null) {
            KozmosFieldLabel(
                text = label,
                required = required,
                // In a status, its text role, as every field's label is
                // (decision 255), disabled or not, as React's; the default ink
                // at rest (decision 284).
                color = status.fieldWords ?: KozmosInk.Default
            )
        }

        KozmosFieldDescription(description)

        if (!showPickerPanel) {
            HexField(
                value = value,
                onValueChange = ::choose,
                placeholder = placeholder,
                enabled = enabled,
                readOnly = readOnly,
                look = look,
                says = { shown ->
                    if (label == null) contentDescription = labels.field
                    kozmosFieldState(
                        readOnly = readOnly,
                        readOnlyLabel = readOnlyLabel,
                        inError = status == KozmosInputStatus.Error,
                        errorMessage = helperText,
                        // TalkBack may read a field's name in place of its text.
                        stateParts = if (label == null) listOf(shown) else emptyList(),
                        required = required,
                        requiredLabel = requiredLabel
                    )
                }
            )
        } else Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(44.dp)
                .background(look.fill, fieldShape)
                .border(1.dp, look.edge, fieldShape)
                .clickable(enabled = enabled && !readOnly) { setExpanded(!isExpanded) }
                // Required, said on the field (GAP-469).
                .semantics {
                    // A label is read over the field; without one it has a name of its own.
                    if (label == null) contentDescription = labels.field
                    kozmosFieldState(
                        readOnly = false,
                        readOnlyLabel = "",
                        inError = false,
                        errorMessage = null,
                        required = required,
                        requiredLabel = requiredLabel
                    )
                }
                .padding(start = fieldSwatchInset, end = KozmosDimensions.primitivesLayoutSpacing150),
            verticalAlignment = Alignment.CenterVertically
        ) {
            // The colour is the value: it stays itself where the field is grey.
            FieldSwatch(color)
            Spacer(modifier = Modifier.width(fieldValueInset - fieldSwatchInset - KozmosDimensions.primitivesLayoutSizing300))
            val hint = placeholder.takeIf { value.isBlank() }
            if (hint == null) Text(text = normalizedValue, style = MaterialTheme.typography.bodyMedium, color = look.words) else HexHint(hint, look.hint)
            Spacer(modifier = Modifier.weight(1f))
            androidx.compose.material3.Icon(
                imageVector = KozmosPointrIcons.ChevronDown,
                contentDescription = if (isExpanded) labels.hide else labels.show,
                tint = look.hint,
                modifier = Modifier
                    .padding(start = KozmosDimensions.primitivesLayoutSpacing200)
                    .size(16.dp)
                    .rotate(if (isExpanded) 180f else 0f)
            )
        }

        if (isExpanded && showPickerPanel) {
            Column(
                modifier = Modifier
                    // 8 under the field, where the label is 6 over it.
                    .padding(top = 2.dp)
                    .fillMaxWidth()
                    // A panel, not a field: every picker's subtle edge and shadow.
                    .kozmosShadow(KozmosShadowRole.Overlay, fieldShape)
                    .background(KozmosThemeTokens.primitivesColorsBackground0, fieldShape)
                    .border(1.dp, KozmosThemeTokens.semanticsBorderSubtle, fieldShape)
                    // From inside its line.
                    .padding(1.dp + KozmosDimensions.primitivesLayoutSpacing150),
                verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing150)
            ) {
                ColorArea(
                    hsl = hsl,
                    enabled = usable,
                    labels = labels,
                    onMove = ::move,
                    onMoved = {
                        moved()
                        leaveTheBox()
                    }
                )

                KozmosSlider(
                    label = labels.hue,
                    value = hsl.h.toFloat(),
                    valueRange = 0f..360f,
                    enabled = usable,
                    paint = HuePaint,
                    spoken = { "${it.roundToInt()}" },
                    onValueChange = { nextHue -> move(hsl.copy(h = nextHue.roundToInt())) },
                    onValueCommit = { moved() },
                    onRelease = {
                        moved()
                        leaveTheBox()
                    }
                )

                KozmosSlider(
                    label = labels.opacity,
                    value = alpha.coerceIn(0f, 100f),
                    valueRange = 0f..100f,
                    enabled = usable,
                    paint = listOf(color.copy(alpha = 0f), color),
                    onValueChange = onAlphaChange,
                    onRelease = leaveTheBox
                )

                FormatControls(
                    labels = labels,
                    format = currentFormat,
                    onFormatChange = {
                        currentFormat = it
                        onFormatChange?.invoke(it)
                    },
                    value = normalizedValue,
                    alpha = alpha,
                    hsl = hsl,
                    onHex = ::choose,
                    onHsl = { next ->
                        move(next)
                        moved()
                    },
                    onAlphaChange = onAlphaChange,
                    enabled = enabled,
                    readOnly = readOnly,
                    readOnlyLabel = readOnlyLabel,
                    look = look,
                    modifier = Modifier.onFocusChanged { typing[0] = it.hasFocus }
                )

                PanelSelect(
                    name = labels.palette,
                    value = paletteLabel,
                    options = listOf(paletteLabel),
                    onValueChange = {},
                    enabled = enabled,
                    readOnly = readOnly,
                    side = 1.dp + KozmosDimensions.primitivesLayoutSpacing150
                )
                PresetGrid(
                    presets = presets,
                    said = labels.preset,
                    selectedValue = normalizedValue,
                    enabled = usable,
                    onValueChange = ::choose
                )
            }
        }

        if (!helperText.isNullOrBlank()) {
            Text(
                text = helperText,
                style = MaterialTheme.typography.bodyMedium,
                color = status.fieldWords ?: KozmosThemeTokens.primitivesColorsForeground400
            )
        }
    }
}

/**
 * The field without a panel, its hex typed: React's text field. What is typed
 * is kept as it is typed while it is no colour yet, and dropped once the
 * app's [value] is another colour than the one it was typed over (GAP-318).
 */
@Composable
private fun HexField(
    value: String,
    onValueChange: (String) -> Unit,
    placeholder: String?,
    enabled: Boolean,
    readOnly: Boolean,
    look: KozmosFieldLook,
    says: SemanticsPropertyReceiver.(shown: String) -> Unit
) {
    var draft by remember { mutableStateOf<HexDraft?>(null) }
    val shown = hexFieldText(value, draft)
    LaunchedEffect(draft, shown) { if (draft?.text != shown) draft = null }
    BasicTextField(
        value = shown,
        onValueChange = { typed ->
            draft = HexDraft(typed, over = value)
            if (isHexColor(typed)) onValueChange(normalizeHexColor(typed))
        },
        enabled = enabled,
        readOnly = readOnly,
        singleLine = true,
        keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Characters, autoCorrect = false),
        textStyle = MaterialTheme.typography.bodyMedium.copy(color = look.words),
        cursorBrush = SolidColor(KozmosThemeTokens.primitivesColorsTheme600),
        visualTransformation = HexCapitals,
        modifier = Modifier.semantics { says(shown) }.fillMaxWidth(),
        decorationBox = { innerTextField ->
            val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(44.dp)
                    .background(look.fill, shape)
                    .border(1.dp, look.edge, shape)
                    .padding(start = fieldSwatchInset, end = KozmosDimensions.primitivesLayoutSpacing150),
                verticalAlignment = Alignment.CenterVertically
            ) {
                FieldSwatch(colorFromHex(normalizeHexColor(value)))
                Spacer(modifier = Modifier.width(fieldValueInset - fieldSwatchInset - KozmosDimensions.primitivesLayoutSizing300))
                Box(modifier = Modifier.weight(1f), contentAlignment = Alignment.CenterStart) {
                    if (shown.isEmpty() && !placeholder.isNullOrBlank()) {
                        HexHint(placeholder, look.hint)
                    }
                    innerTextField()
                }
            }
        }
    )
}

/** What has been typed into the field, and the app's colour it was typed over. */
internal data class HexDraft(val text: String, val over: String)

/** What the field shows, as React's `colorPickerFieldText`: a whole colour while it is the app's, half of one until the app's changes. */
internal fun hexFieldText(value: String, draft: HexDraft?): String = when {
    draft == null -> value
    isHexColor(draft.text) ->
        if (isHexColor(value) && normalizeHexColor(draft.text) == normalizeHexColor(value)) draft.text else value
    draft.over == value -> draft.text
    else -> value
}

/** The hint in capitals, as the hex it stands for and as the web draws it, and said as it was given. */
@Composable
private fun HexHint(text: String, color: Color) {
    Text(
        text = text.uppercase(LocalConfiguration.current.locales[0]),
        modifier = Modifier.semantics { this.text = AnnotatedString(text) },
        style = MaterialTheme.typography.bodyMedium,
        color = color
    )
}

/** A hex is read in capitals however it is typed, as the web's `uppercase`: one letter for one, so the caret stays where it is. */
internal val HexCapitals = VisualTransformation { typed ->
    TransformedText(AnnotatedString(typed.text.map { it.uppercaseChar() }.joinToString("")), OffsetMapping.Identity)
}

/** How far the field's swatch and its value stand in from the field's start edge, as React's do. */
private val fieldSwatchInset = 10.dp
private val fieldValueInset = 48.dp

/**
 * The field's swatch, Figma's (decision 294): a 24 square whose corners are
 * the field's less the 10 it stands in from the edge, so the two curves share
 * a centre, filled with the colour to its one ring.
 */
@Composable
private fun FieldSwatch(color: Color) {
    val corner = KozmosDimensions.semanticsRadiusControl - fieldSwatchInset
    Box(
        modifier = Modifier
            .size(KozmosDimensions.primitivesLayoutSizing300)
            .background(KozmosThemeTokens.semanticsBorderInput, RoundedCornerShape(corner))
            .padding(1.dp)
            .background(color, RoundedCornerShape(corner - 1.dp))
    )
}

/** The hue slider's paint: every hue, from red round to red. */
private val HuePaint = listOf(Color.Red, Color.Yellow, Color.Green, Color.Cyan, Color.Blue, Color.Magenta, Color.Red)

/** The format's Select, and the colour in its numbers, or its hex, and the opacity, each typed in its box. */
@Composable
private fun FormatControls(
    labels: KozmosColorPickerLabels,
    format: KozmosColorPickerFormat,
    onFormatChange: (KozmosColorPickerFormat) -> Unit,
    value: String,
    alpha: Float,
    hsl: HslColor,
    onHex: (String) -> Unit,
    onHsl: (HslColor) -> Unit,
    onAlphaChange: (Float) -> Unit,
    enabled: Boolean,
    readOnly: Boolean,
    readOnlyLabel: String,
    look: KozmosFieldLook,
    modifier: Modifier
) {
    @Composable
    fun box(word: KProperty1<KozmosColorPickerLabels, String>, shown: String, kind: ColorValueKind, onChange: (String) -> Unit) = key(word) {
        ColorValueBox(
            word.get(labels), shown, kind, onChange, enabled, readOnly, readOnlyLabel, look,
            Modifier.layoutId(ValueRowPart(if (kind == ColorValueKind.Hex) 96.dp else 44.dp, grows = true))
        )
    }

    @Composable
    fun number(word: KProperty1<KozmosColorPickerLabels, String>, shown: Int, end: Int, onChange: (Int) -> Unit) =
        box(word, "$shown", ColorValueKind.number(end)) { onChange(it.toInt()) }

    ValueRow(
        // 4 more than the panel's 12 under the opacity's slider, as the web's
        // on touch: the format's 44 and the slider's meet there.
        modifier.fillMaxWidth().padding(top = KozmosDimensions.primitivesLayoutSpacing50)
    ) {
        PanelSelect(
            name = labels.format,
            value = format.name.uppercase(Locale.ROOT),
            options = KozmosColorPickerFormat.values().map { it.name.uppercase(Locale.ROOT) },
            onValueChange = { chosen -> onFormatChange(KozmosColorPickerFormat.values().first { it.name.equals(chosen, ignoreCase = true) }) },
            enabled = enabled,
            readOnly = readOnly,
            side = 1.dp + KozmosDimensions.primitivesLayoutSpacing100,
            modifier = Modifier.layoutId(ValueRowPart(72.dp, grows = false))
        )
        when (format) {
            KozmosColorPickerFormat.Hex -> box(KozmosColorPickerLabels::hexValue, value, ColorValueKind.Hex, onHex)
            KozmosColorPickerFormat.Rgb -> {
                val rgb = hexToRgb(value)
                number(KozmosColorPickerLabels::redValue, rgb.r, 255) { onHex(rgbToHex(rgb.copy(r = it))) }
                number(KozmosColorPickerLabels::greenValue, rgb.g, 255) { onHex(rgbToHex(rgb.copy(g = it))) }
                number(KozmosColorPickerLabels::blueValue, rgb.b, 255) { onHex(rgbToHex(rgb.copy(b = it))) }
            }
            KozmosColorPickerFormat.Hsl -> {
                number(KozmosColorPickerLabels::hueValue, hsl.h, 360) { onHsl(hsl.copy(h = it)) }
                number(KozmosColorPickerLabels::saturationValue, hsl.s, 100) { onHsl(hsl.copy(s = it)) }
                number(KozmosColorPickerLabels::lightnessValue, hsl.l, 100) { onHsl(hsl.copy(l = it)) }
            }
        }
        number(KozmosColorPickerLabels::opacityValue, alpha.coerceIn(0f, 100f).roundToInt(), 100) { onAlphaChange(it.toFloat()) }
    }
}

/** A part of [ValueRow]: how wide it is at the least, and whether it takes a share of what its line has left. */
private data class ValueRowPart(val least: Dp, val grows: Boolean)

/**
 * The panel's one row of values, as React's wraps: each part as wide as its
 * least, or its words where they need more, 8 apart, and the boxes share what
 * their line has left evenly, so the row fills the panel. A part that finds no
 * room in the line fills the next.
 */
@Composable
private fun ValueRow(modifier: Modifier, content: @Composable () -> Unit) {
    Layout(content = content, modifier = modifier) { measurables, constraints ->
        val gap = KozmosDimensions.primitivesLayoutSpacing100.roundToPx()
        val parts = measurables.map { it.layoutId as ValueRowPart }
        val wanted = measurables.mapIndexed { index, part ->
            maxOf(parts[index].least.roundToPx(), part.maxIntrinsicWidth(Constraints.Infinity)).coerceAtMost(constraints.maxWidth)
        }
        val lines = mutableListOf<MutableList<Int>>()
        var taken = 0
        wanted.forEachIndexed { index, width ->
            if (lines.isEmpty() || taken + gap + width > constraints.maxWidth) {
                lines += mutableListOf(index)
                taken = width
            } else {
                lines.last() += index
                taken += gap + width
            }
        }
        val width = if (constraints.hasBoundedWidth) constraints.maxWidth else taken
        val placed = lines.map { line ->
            val left = width - line.sumOf { wanted[it] } - gap * (line.size - 1)
            val growing = line.filter { parts[it].grows }
            line.map { index ->
                // In whole pixels, the odd ones to the first.
                val share = growing.indexOf(index).let { if (it < 0) 0 else left / growing.size + if (it < left % growing.size) 1 else 0 }
                measurables[index].measure(Constraints(minWidth = wanted[index] + share, maxWidth = wanted[index] + share))
            }
        }
        val heights = placed.map { line -> line.maxOf { it.height } }
        layout(width, heights.sum() + gap * (heights.size - 1).coerceAtLeast(0)) {
            var y = 0
            placed.forEachIndexed { at, line ->
                var x = 0
                line.forEach { part ->
                    part.placeRelative(x, y + (heights[at] - part.height) / 2)
                    x += part.width + gap
                }
                y += heights[at] + gap
            }
        }
    }
}

/** From a panel's list's 36 to its 44. */
private val PanelSelectReach = 4.dp

/** Takes no room for what it has [over] and under what is drawn, for a press: a sibling's reach that ends there leaves it its own. */
internal fun Modifier.reaching(over: Dp): Modifier = layout { measurable, constraints ->
    val reach = over.roundToPx()
    val all = measurable.measure(constraints.offset(vertical = 2 * reach))
    layout(all.width, all.height - 2 * reach) { all.place(0, -reach) }
}

/**
 * One of the panel's two lists, the format's and the palette's: Kozmos's
 * Select, 36 tall as the value boxes are and taller with its text, 44 to
 * touch, [side] in at each end. TalkBack hears its [name], then the choice.
 * The row that is chosen, chosen again, closes the list and tells nothing.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun PanelSelect(
    name: String,
    value: String,
    options: List<String>,
    onValueChange: (String) -> Unit,
    enabled: Boolean,
    readOnly: Boolean,
    side: Dp,
    modifier: Modifier = Modifier
) {
    var open by remember { mutableStateOf(false) }
    val trackEvent = LocalKozmosAnalytics.current
    KozmosSelect(
        expanded = open && enabled && !readOnly,
        onExpandedChange = { open = it },
        modifier = modifier,
        trigger = {
            SelectTriggerField(
                value = value,
                placeholder = "",
                modifier = Modifier.reaching(PanelSelectReach).semantics { contentDescription = name },
                enabled = enabled,
                readOnly = readOnly,
                height = Modifier.padding(vertical = PanelSelectReach).heightIn(min = 36.dp),
                padding = PaddingValues(horizontal = side, vertical = KozmosDimensions.primitivesLayoutSpacing75)
            )
        }
    ) {
        options.forEach { option ->
            KozmosOptionRow(
                onClick = {
                    open = false
                    if (option != value) {
                        trackEvent(KozmosAnalyticsEvent(component = "Select", eventName = "select_value_changed", properties = mapOf("value" to option)))
                        onValueChange(option)
                    }
                },
                selected = option == value,
                keepsCheck = true
            ) { KozmosOptionWords(AnnotatedString(option), Modifier.weight(1f)) }
        }
    }
}

/**
 * The presets: rounded squares of 32 (decision 318), the field's swatch at its
 * own proportion, a corner of 8 to its 6 of 24. As many to a row as stand 12
 * apart or more, the first on the panel's start edge and the last on its end,
 * with even room between, and rows 12 apart; a last row that is not full
 * keeps the columns. The chosen one has a ring of 2 in the theme, 2 off the
 * colour. Each is a target of 44, which reaches 6 past it on every side.
 */
@Composable
private fun PresetGrid(
    presets: List<String>,
    said: (String) -> String,
    selectedValue: String,
    enabled: Boolean,
    onValueChange: (String) -> Unit
) {
    Layout(
        content = {
            presets.map(::normalizeHexColor).forEach { preset ->
                Box(
                    modifier = Modifier
                        .size(PresetTarget)
                        .semantics {
                            contentDescription = said(preset)
                            selected = preset == selectedValue
                        }
                        .clickable(enabled = enabled, role = Role.Button) { onValueChange(preset) },
                    contentAlignment = Alignment.Center
                ) {
                    if (preset == selectedValue) {
                        Box(
                            Modifier
                                .size(PresetRing)
                                .border(2.dp, KozmosThemeTokens.primitivesColorsTheme600, RoundedCornerShape(PresetCorner + (PresetRing - PresetSize) / 2))
                        )
                    }
                    Box(
                        Modifier
                            .size(PresetSize)
                            .background(colorFromHex(preset), RoundedCornerShape(PresetCorner))
                            .border(1.dp, KozmosThemeTokens.semanticsBorderInput, RoundedCornerShape(PresetCorner))
                    )
                }
            }
        },
        modifier = Modifier.fillMaxWidth()
    ) { measurables, constraints ->
        val swatch = PresetSize.roundToPx()
        val target = PresetTarget.roundToPx()
        val reach = (target - swatch) / 2
        val placed = measurables.map { it.measure(Constraints.fixed(target, target)) }
        val width = constraints.maxWidth
        val columns = ((width + target - swatch) / target).coerceAtLeast(1)
        val rows = (placed.size + columns - 1) / columns
        layout(width, (rows * target - (target - swatch)).coerceAtLeast(0)) {
            placed.forEachIndexed { index, preset ->
                val column = index % columns
                val x = if (columns == 1) 0 else (width - swatch) * column / (columns - 1)
                preset.placeRelative(x - reach, index / columns * target - reach)
            }
        }
    }
}

private val PresetSize = 32.dp
private val PresetCorner = 8.dp
private val PresetRing = 40.dp
private val PresetTarget = 44.dp

val kozmosColorPickerDefaultPresets = listOf(
    "#135BEC", "#8FB4FF", "#7C3AED", "#0F766E",
    "#1492A6", "#2E97CC", "#0EA5E9", "#38BDF8",
    "#C2410C", "#B91C1C", "#A16207", "#CA8A04",
    "#15803D", "#22C55E", "#BE185D", "#EC4899",
    "#4F46E5", "#6366F1", "#7E22CE", "#A855F7",
    "#111827", "#374151", "#747B8B", "#C7CAD1"
)
