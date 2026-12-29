package com.kozmos.tokens

import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Typography
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.layout
import androidx.compose.ui.text.PlatformTextStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.sp
import kotlin.math.ceil

/**
 * One place that decides what the design system renders text in.
 *
 * Nothing here set a font family before, so every component inherited whatever
 * Material handed it - Roboto on most devices. That was the right answer by
 * accident rather than by decision, and the same decision was being made three
 * times over: web asked for `"Readex Pro", sans-serif` and, because nothing has
 * ever loaded Readex Pro, rendered generic sans-serif; iOS rendered SF Pro;
 * this package rendered Roboto. Three platforms, three fonts, nothing recording
 * the choice.
 *
 * System-first is now deliberate. [family] is the platform's own UI font, so
 * this changes nothing today - which is the point. It gives the decision an
 * address.
 *
 * To render a brand font instead, this is the only file that changes:
 *
 * ```kotlin
 * val family: FontFamily = FontFamily(Font(R.font.readex_pro))
 * ```
 *
 * A brand font also needs its metrics measured against the system font, or the
 * same sp value renders visibly different: run
 * `node scripts/measure-font-metrics.mjs <brand> <fallback>` and apply the scale
 * it reports. Guessing that ratio is how text ends up subtly wrong on every
 * screen at once.
 */
object KozmosTypography {
    /** The platform's own UI font. */
    val family: FontFamily = FontFamily.Default

    /** Code, coordinates, IDs - anything that should align in columns. */
    val mono: FontFamily = FontFamily.Monospace

    /**
     * The one display size (decision 203, GAP-272): 48sp bold on 54sp lines,
     * with no added tracking, from the display type tokens, for a
     * marketing-style headline such as a sign-in hero. In sp, so it grows
     * with the reader's font size. `KozmosText(style = KozmosTextStyle.Display)`
     * and `KozmosHeading(size = KozmosHeadingSize.Display)` draw it.
     */
    val display: TextStyle = TextStyle(
        fontFamily = family,
        fontWeight = FontWeight.Bold,
        fontSize = KozmosDimensions.semanticsTypographyDisplaySize.value.sp,
        lineHeight = KozmosDimensions.semanticsTypographyDisplayLineheight.value.sp
    ).onItsLine().copy(letterSpacing = KozmosDimensions.semanticsTypographyDisplayLetterspacing.value.sp)

    /**
     * Material's roles on Kozmos's steps: the same words are the same size on
     * the web, on iPhone and here (decision 300), with no added tracking, as
     * the web, iOS and Figma set every text. Of the ones the parts draw in,
     * Material's large title is off the scale, 22 where Kozmos's is 20 on 28,
     * and so is its small label's line, 16 where 11 sits on 14. The five
     * roles larger than headlineSmall, which no part draws in, keep
     * Material's sizes. In sp, so every one grows with the reader's font size.
     *
     * Where Kozmos's parts disagree about a role's size, the role keeps its
     * own and the part names the step ([kozmosTextStyle]): the body is 16 on
     * 24, the page's own text on the web, and a field's words are 14.
     */
    private val scale: Typography = Typography().run {
        copy(
            displayLarge = displayLarge.onItsLine(),
            displayMedium = displayMedium.onItsLine(),
            displaySmall = displaySmall.onItsLine(),
            headlineLarge = headlineLarge.onItsLine(),
            headlineMedium = headlineMedium.onItsLine(),
            headlineSmall = headlineSmall.onItsLine(),
            titleLarge = titleLarge.copy(fontSize = 20.sp, lineHeight = 28.sp).onItsLine(),
            titleMedium = titleMedium.onItsLine(),
            titleSmall = titleSmall.onItsLine(),
            bodyLarge = bodyLarge.onItsLine(),
            bodyMedium = bodyMedium.onItsLine(),
            bodySmall = bodySmall.onItsLine(),
            labelLarge = labelLarge.onItsLine(),
            labelMedium = labelMedium.onItsLine(),
            labelSmall = labelSmall.copy(lineHeight = 14.sp).onItsLine()
        )
    }

    /**
     * Kozmos's type scale carrying [family], or [base] carrying it: a scale of
     * the app's own keeps its sizes, its lines and its tracking.
     *
     * Applying it at the theme covers the parts that read
     * `MaterialTheme.typography`. A part that names a size of its own takes
     * [kozmosTextStyle], which brings the size's line with it.
     */
    fun typography(base: Typography = scale): Typography = Typography(
        displayLarge = base.displayLarge.copy(fontFamily = family),
        displayMedium = base.displayMedium.copy(fontFamily = family),
        displaySmall = base.displaySmall.copy(fontFamily = family),
        headlineLarge = base.headlineLarge.copy(fontFamily = family),
        headlineMedium = base.headlineMedium.copy(fontFamily = family),
        headlineSmall = base.headlineSmall.copy(fontFamily = family),
        titleLarge = base.titleLarge.copy(fontFamily = family),
        titleMedium = base.titleMedium.copy(fontFamily = family),
        titleSmall = base.titleSmall.copy(fontFamily = family),
        bodyLarge = base.bodyLarge.copy(fontFamily = family),
        bodyMedium = base.bodyMedium.copy(fontFamily = family),
        bodySmall = base.bodySmall.copy(fontFamily = family),
        labelLarge = base.labelLarge.copy(fontFamily = family),
        labelMedium = base.labelMedium.copy(fontFamily = family),
        labelSmall = base.labelSmall.copy(fontFamily = family),
    )
}

/**
 * This style with no added tracking and a box as tall as its line, the words
 * in the middle of it: a CSS line box, and Figma's. Material's own styles pad
 * the font's box instead and trim the first line and the last, so one line of
 * 14 on 20 stood 19 tall and one of 16 on 24 stood 21.5.
 */
internal fun TextStyle.onItsLine(): TextStyle = copy(
    letterSpacing = 0.sp,
    platformStyle = PlatformTextStyle(includeFontPadding = false),
    lineHeightStyle = LineHeightStyle(LineHeightStyle.Alignment.Center, LineHeightStyle.Trim.None)
)

/**
 * A text of [size] on its own line, for a part that names a step of Kozmos's
 * and no role of the scale, because the role is another size elsewhere. A
 * `Text` given a `fontSize` alone keeps the rest of the style round it, which
 * in Material is a 24 line and 0.5 of tracking whatever the size. The family
 * and what else the host set stay, and so does the weight unless [weight]
 * says one.
 */
@Composable
@ReadOnlyComposable
internal fun kozmosTextStyle(
    size: TextUnit,
    line: TextUnit = kozmosLineHeight(size),
    weight: FontWeight? = null
): TextStyle = LocalTextStyle.current.run {
    copy(fontSize = size, lineHeight = line, fontWeight = weight ?: fontWeight).onItsLine()
}

/**
 * How tall a line of text stands, in pixels, at the reader's font size. It
 * grows with its words' [size], which is what Compose lays out: Android grows
 * a large sp by less than a small one, so [line] on its own would come short.
 */
internal fun Density.kozmosLineToPx(size: TextUnit, line: TextUnit = kozmosLineHeight(size)): Float =
    size.toPx() * line.value / size.value

/**
 * A text's box as tall as its lines, where [line] is shorter than the font:
 * a 24 title on 24, React's `leading-none`. Compose sets such lines that far
 * apart, then adds the font's own room above the first and below the last,
 * and one line of 24 on 24 stood 28.7. The room is only drawn over here, as a
 * CSS line box is; a line as tall as the font or taller has none to take.
 */
internal fun Modifier.kozmosTightLine(size: TextUnit, line: TextUnit = size): Modifier = layout { measurable, constraints ->
    val placeable = measurable.measure(constraints.copy(minHeight = 0))
    val room = placeable.height % ceil(kozmosLineToPx(size, line)).toInt().coerceAtLeast(1)
    layout(placeable.width, constraints.constrainHeight(placeable.height - room)) { placeable.place(0, -room / 2) }
}

/** The line each step sits on, as the web's steps and Figma's styles pair them. */
internal fun kozmosLineHeight(size: TextUnit): TextUnit = when (size.value) {
    10f -> 12.sp
    11f -> 14.sp
    12f, 13f -> 16.sp
    14f -> 20.sp
    16f -> 24.sp
    18f, 20f -> 28.sp
    24f -> 32.sp
    30f -> 36.sp
    36f -> 40.sp
    48f -> 54.sp
    else -> size * 1.5f
}
