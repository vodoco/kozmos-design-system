package com.kozmos.tokens

import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Typography
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.sp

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
        lineHeight = KozmosDimensions.semanticsTypographyDisplayLineheight.value.sp,
        letterSpacing = KozmosDimensions.semanticsTypographyDisplayLetterspacing.value.sp
    )

    /**
     * Material's sizes and weights on Kozmos's lines, with no added tracking,
     * as the web, iOS and Figma set every text. Material spaces its letters by
     * up to 0.5, and sets 11 on 16 where Kozmos sets it on 14.
     */
    private val scale: Typography = Typography().run {
        copy(
            displayLarge = displayLarge.copy(letterSpacing = 0.sp),
            displayMedium = displayMedium.copy(letterSpacing = 0.sp),
            displaySmall = displaySmall.copy(letterSpacing = 0.sp),
            headlineLarge = headlineLarge.copy(letterSpacing = 0.sp),
            headlineMedium = headlineMedium.copy(letterSpacing = 0.sp),
            headlineSmall = headlineSmall.copy(letterSpacing = 0.sp),
            titleLarge = titleLarge.copy(letterSpacing = 0.sp),
            titleMedium = titleMedium.copy(letterSpacing = 0.sp),
            titleSmall = titleSmall.copy(letterSpacing = 0.sp),
            bodyLarge = bodyLarge.copy(letterSpacing = 0.sp),
            bodyMedium = bodyMedium.copy(letterSpacing = 0.sp),
            bodySmall = bodySmall.copy(letterSpacing = 0.sp),
            labelLarge = labelLarge.copy(letterSpacing = 0.sp),
            labelMedium = labelMedium.copy(letterSpacing = 0.sp),
            labelSmall = labelSmall.copy(lineHeight = 14.sp, letterSpacing = 0.sp)
        )
    }

    /**
     * Kozmos's type scale carrying [family], or [base] carrying it: a scale of
     * the app's own keeps its lines and its tracking.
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
 * A text of [size] on its own line, for a part that names a size and no role
 * of the scale. A `Text` given a `fontSize` alone keeps the rest of the style
 * round it, which in Material is a 24 line and 0.5 of tracking whatever the
 * size. The family and what else the host set stay.
 */
@Composable
@ReadOnlyComposable
internal fun kozmosTextStyle(size: TextUnit, line: TextUnit = kozmosLineHeight(size)): TextStyle =
    LocalTextStyle.current.copy(fontSize = size, lineHeight = line, letterSpacing = 0.sp)

/** The line each size sits on, as the web's steps and Figma's styles pair them. */
internal fun kozmosLineHeight(size: TextUnit): TextUnit = when (size.value) {
    11f -> 14.sp
    12f, 13f -> 16.sp
    14f, 15f -> 20.sp
    16f -> 24.sp
    18f, 20f -> 28.sp
    24f -> 32.sp
    30f -> 36.sp
    36f -> 40.sp
    else -> size * 1.5f
}
