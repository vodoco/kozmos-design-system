package com.kozmos.components.alert

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.outlined.Info
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * React's alert colours its icon, title and description by its variant: they
 * inherit the root's `text-destructive-text` and the like. Figma binds all
 * three to the variant's foreground (`alertConfig` in the Core Library's
 * importer), and Compose's own Code Connect passes it to each. Compose's
 * status reached none of them: the icon drew the default's info glyph in
 * foreground/0 unless given the status again, the title foreground/100 and
 * the description foreground/500. Each now takes the alert's status, and a
 * status or colour given to it still wins.
 *
 * Each part is drawn alone in its alert, light, and read where its ink is
 * darkest, clear of the alert's edge: on the plain surface that is the
 * colour the part is drawn in.
 */
class KozmosAlertStatusTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** The darkest opaque colour the [part] draws inside an alert of [status]. */
    private fun ink(status: KozmosAlertStatus, part: @Composable () -> Unit): Int {
        var alert = Rect.Zero
        var rootWidth = 0f
        val drawn = paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides false) {
                KozmosMaterialTheme {
                    Box(Modifier.fillMaxSize().background(Color.White).onGloballyPositioned { rootWidth = it.size.width.toFloat() }) {
                        KozmosAlert(
                            status = status,
                            modifier = Modifier.padding(20.dp).width(320.dp).onGloballyPositioned { alert = it.boundsInRoot() }
                        ) { Box(Modifier.fillMaxWidth()) { part() } }
                    }
                }
            }
        }
        val scale = drawn.width / rootWidth
        // Clear of the edge, which is the status's colour too: past the
        // corners at the sides, 4dp in at the top and bottom.
        val density = alert.width / 320f
        val inside = Rect(alert.left + 14 * density, alert.top + 4 * density, alert.right - 14 * density, alert.bottom - 4 * density)
        var darkest = 0
        var lightest = Int.MAX_VALUE
        for (y in (inside.top * scale).toInt() until (inside.bottom * scale).toInt()) {
            for (x in (inside.left * scale).toInt() until (inside.right * scale).toInt()) {
                val argb = drawn.argb(x, y)
                if (argb ushr 24 > 240 && DrawnPixels.lightness(argb) < lightest) {
                    lightest = DrawnPixels.lightness(argb)
                    darkest = argb
                }
            }
        }
        return darkest
    }

    private val statuses = KozmosAlertStatus.values().toList()

    @Composable
    private fun colourOf(status: KozmosAlertStatus): Color = alertForegroundColor(status)

    @Test fun theIconTitleAndDescriptionTakeTheAlertsStatus() {
        val wrong = mutableListOf<String>()
        for (status in statuses) {
            var expected = 0
            val parts: List<Pair<String, @Composable () -> Unit>> = listOf(
                "icon" to { expected = colourOf(status).toArgb(); KozmosAlertIcon() },
                "title" to { expected = colourOf(status).toArgb(); KozmosAlertTitle(title = "Level 2 is closed") },
                "description" to { expected = colourOf(status).toArgb(); KozmosAlertDescription(description = "Lifts at both ends") }
            )
            for ((name, part) in parts) {
                val drawn = ink(status, part)
                if (!DrawnPixels.matches(drawn, expected, 12)) {
                    wrong += "$status $name: ${DrawnPixels.hex(drawn)}, not ${DrawnPixels.hex(expected)}"
                }
            }
        }
        assertEquals("parts not drawn in their alert's status", emptyList<String>(), wrong)
    }

    /**
     * Decision 250 (the owner's ruling of 13 Dec 2026, GAP-373): a success
     * alert's words, icon and edge are the success text role, and a warning
     * alert's the alert text role, as React's Alert draws them. They were each
     * ramp's 900 in both themes, near-white in dark; in dark they are now
     * success 600 and alert 500, a green and an amber. Light is unchanged: the
     * roles are 900 there. An error alert's are the danger text role, 700,
     * where they were 600.
     */
    @Test fun theStatusAlertsTakeTheTextRoles() {
        for ((status, step) in listOf<Pair<KozmosAlertStatus, @Composable () -> Color>>(
            KozmosAlertStatus.Success to { KozmosThemeTokens.primitivesColorsEmotionalSuccess600 },
            KozmosAlertStatus.Warning to { KozmosThemeTokens.primitivesColorsEmotionalAlert500 },
            // An error alert's are the danger text role, 700, where they were 600.
            KozmosAlertStatus.Error to { KozmosThemeTokens.primitivesColorsEmotionalDanger700 }
        )) {
            var ink = 0
            val drawn = paparazzi.drawn(frames) {
                CompositionLocalProvider(LocalKozmosUseDarkTokens provides true) {
                    KozmosMaterialTheme {
                        ink = step().toArgb()
                        Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)) {
                            KozmosAlert(status = status, modifier = Modifier.padding(20.dp).width(320.dp)) {
                                KozmosAlertTitle(title = "Level 2 is closed")
                            }
                        }
                    }
                }
            }
            var inked = 0
            for (y in 0 until drawn.height) for (x in 0 until drawn.width) if (DrawnPixels.matches(drawn.argb(x, y), ink, 24)) inked++
            assertTrue("a $status alert in dark draws $inked pixels in its Text role ${DrawnPixels.hex(ink)}", inked > 10)
        }
        var light = emptyList<Int>()
        var was = emptyList<Int>()
        paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides false) {
                light = listOf(
                    colourOf(KozmosAlertStatus.Success).toArgb(),
                    colourOf(KozmosAlertStatus.Warning).toArgb(),
                    colourOf(KozmosAlertStatus.Error).toArgb()
                )
                was = listOf(
                    KozmosThemeTokens.primitivesColorsEmotionalSuccess900.toArgb(),
                    KozmosThemeTokens.primitivesColorsEmotionalAlert900.toArgb(),
                    KozmosThemeTokens.primitivesColorsEmotionalDanger700.toArgb()
                )
            }
        }
        assertEquals("success, warning and error in light", was.map { DrawnPixels.hex(it) }, light.map { DrawnPixels.hex(it) })
    }

    /**
     * Decision 256 (the owner's ruling of 13 Dec 2026): a status alert is
     * React's. Its edge is its emotion's fill step at 50 %, as
     * `border-info/50`, `border-success/50`, `border-warning/50` and
     * `border-destructive/50` are: info 700, success 800, alert 800 and
     * danger 600. It has no fill of its own, as React's status variants have
     * none. An info alert's words are the informative text role,
     * `text-info-text`, where they were theme 600. The edge was the words'
     * colour at full strength, on the surface's fill.
     *
     * Each alert is drawn on a page no token is, light and dark: its edge must
     * be its step at half over the page, as Compose composites it, and its
     * inside the page.
     */
    @Test fun aStatusAlertsEdgeIsItsFillStepAtHalfAndItHasNoFill() {
        val page = Color(0xFFFFD966)
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            for ((status, step) in listOf<Pair<KozmosAlertStatus, @Composable () -> Color>>(
                KozmosAlertStatus.Info to { KozmosThemeTokens.primitivesColorsEmotionalInfo700 },
                KozmosAlertStatus.Success to { KozmosThemeTokens.primitivesColorsEmotionalSuccess800 },
                KozmosAlertStatus.Warning to { KozmosThemeTokens.primitivesColorsEmotionalAlert800 },
                KozmosAlertStatus.Error to { KozmosThemeTokens.primitivesColorsEmotionalDanger600 }
            )) {
                var info = 0
                var informative = 0
                val drawn = paparazzi.drawn(frames) {
                    CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                        KozmosMaterialTheme {
                            info = colourOf(KozmosAlertStatus.Info).toArgb()
                            informative = KozmosThemeTokens.semanticsEmotionInformativeText.toArgb()
                            Box(Modifier.fillMaxSize().background(page)) {
                                // The step at half over the page, as Compose composites it, at the top left.
                                Box(Modifier.size(8.dp).background(step().copy(alpha = 0.5f)))
                                KozmosAlert(status = status, modifier = Modifier.padding(top = 20.dp, start = 20.dp).width(320.dp)) {
                                    Box(Modifier.fillMaxWidth().height(40.dp))
                                }
                            }
                        }
                    }
                }
                val half = drawn.argb(2, 2)
                // Below the 8dp swatch, the alert's edge.
                val below = 14 * drawn.width / 360
                var edge = 0
                for (y in below until drawn.height) for (x in 0 until drawn.width) if (DrawnPixels.matches(drawn.argb(x, y), half, 6)) edge++
                if (edge < 300) wrong += "$status, $theme: $edge pixels of its step at half ${DrawnPixels.hex(half)} over the page"
                val inside = drawn.argb((20 + 160) * drawn.width / 360, (20 + 36) * drawn.width / 360)
                if (!DrawnPixels.matches(inside, page.toArgb(), 2)) wrong += "$status, $theme: filled ${DrawnPixels.hex(inside)} inside, not the page"
                if (status == KozmosAlertStatus.Info && info != informative) {
                    wrong += "Info, $theme: its words are ${DrawnPixels.hex(info)}, not the informative text role ${DrawnPixels.hex(informative)}"
                }
            }
        }
        assertEquals("status alerts that are not React's", emptyList<String>(), wrong)
    }

    /**
     * GAP-551: a default and an info alert's mark is Material's outlined info,
     * a ring round an "i", as the web's and SwiftUI's are. It was the filled
     * disc. Each is drawn beside nothing, and must be the outlined glyph pixel
     * for pixel, which the filled one is not.
     */
    @Test fun aDefaultAndAnInfoAlertsMarkIsOutlined() {
        fun mark(status: KozmosAlertStatus, icon: @Composable () -> Unit): List<Int> {
            val drawn = paparazzi.drawn(frames) {
                CompositionLocalProvider(LocalKozmosUseDarkTokens provides false) {
                    KozmosMaterialTheme { Box(Modifier.fillMaxSize().background(Color.White)) { KozmosAlert(status = status) { icon() } } }
                }
            }
            return (0 until drawn.height / 4).flatMap { y -> (0 until drawn.width / 2).map { x -> drawn.argb(x, y) } }
        }
        for (status in listOf(KozmosAlertStatus.Default, KozmosAlertStatus.Info)) {
            val own = mark(status) { KozmosAlertIcon() }
            assertTrue("$status: the two marks draw alike, so this proves nothing",
                mark(status) { KozmosAlertIcon(customIcon = Icons.Outlined.Info) } != mark(status) { KozmosAlertIcon(customIcon = Icons.Default.Info) })
            assertTrue("$status: the mark is not the outlined info", own == mark(status) { KozmosAlertIcon(customIcon = Icons.Outlined.Info) })
        }
    }

    /** A status or a colour given to a part still wins over its alert's. */
    @Test fun aPartsOwnStatusOrColourWins() {
        var theme = 0
        var success = 0
        val title = ink(KozmosAlertStatus.Error) {
            theme = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
            KozmosAlertTitle(title = "Level 2 is closed", color = KozmosThemeTokens.primitivesColorsTheme600)
        }
        val description = ink(KozmosAlertStatus.Error) {
            KozmosAlertDescription(description = "Lifts at both ends", color = KozmosThemeTokens.primitivesColorsTheme600)
        }
        val icon = ink(KozmosAlertStatus.Error) { success = colourOf(KozmosAlertStatus.Success).toArgb(); KozmosAlertIcon(status = KozmosAlertStatus.Success) }
        assertEquals(
            "the title, description and icon given their own",
            listOf(DrawnPixels.hex(theme), DrawnPixels.hex(theme), DrawnPixels.hex(success)),
            listOf(title, description, icon).zip(listOf(theme, theme, success)) { drawn, wanted ->
                if (DrawnPixels.matches(drawn, wanted, 12)) DrawnPixels.hex(wanted) else DrawnPixels.hex(drawn)
            }
        )
    }
}
