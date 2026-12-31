package com.kozmos.components.dialog

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.KozmosEmotion
import com.kozmos.components.PartDrawing
import com.kozmos.components.dialogWindows
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import kotlin.math.abs
import kotlin.math.roundToInt
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A dialog about a status (GAP-531, decisions 323 and 325), as React's
 * `DialogHeader tone`: its mark before the title, a tint of its colour from
 * the dialog's top edge that is gone where the title's area ends, and its word
 * before the title for TalkBack. Read off the drawn panel, 296 wide, in dp
 * from its corner: its contents are 17 in, its title's row is 28, and x 200 is
 * past the words and short of the close.
 */
class KozmosDialogToneTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val emotions = mapOf(
        KozmosDialogTone.Warning to KozmosEmotion.Alert,
        KozmosDialogTone.Critical to KozmosEmotion.Danger,
        KozmosDialogTone.Success to KozmosEmotion.Success,
        KozmosDialogTone.Info to KozmosEmotion.Informative
    )

    /** A panel as drawn, with the colours it is read against. */
    private class Drawn(val at: PartDrawing, val surface: Int, val tint: Int, val mark: Int, val ink: Int, val muted: Int) {
        /** How much of the tint's colour is over the surface [under] the panel's top, in the middle of the pixel read, on the channel that tells most. */
        fun share(under: Float, x: Float = Clear): Float {
            val got = at.at(x, under)
            val by = listOf(16, 8, 0).maxBy { abs((tint shr it and 0xFF) - (surface shr it and 0xFF)) }
            fun of(colour: Int) = (colour shr by and 0xFF).toFloat()
            return (of(got) - of(surface)) / (of(tint) - of(surface))
        }

        /** The colour the tint has where it is strongest. */
        val strongest: Int get() = listOf(16, 8, 0).fold(0xFF) { all, by ->
            val (from, to) = (surface shr by and 0xFF) to (tint shr by and 0xFF)
            all shl 8 or (from + (to - from) * KozmosDialogTintStrength).roundToInt()
        }

        val title: Rect get() = at.boxOf(at.tree.unmerged.first { it.texts.isNotEmpty() })
    }

    private fun draw(content: KozmosDialogContent, dark: Boolean = false, rtl: Boolean = false, text: Float = 1f, media: Boolean = false): Drawn {
        var colours = IntArray(5)
        val drawing = paparazzi.drawPart(frames, dark, zoom = 1f) {
            val emotion = emotions[content.tone] ?: KozmosEmotion.Alert
            colours = intArrayOf(
                KozmosThemeTokens.semanticsSurface0.toArgb(), emotion.surface.toArgb(), emotion.text.toArgb(),
                KozmosInk.Default.toArgb(), KozmosThemeTokens.primitivesColorsForeground400.toArgb()
            )
            CompositionLocalProvider(
                LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
                LocalDensity provides Density(LocalDensity.current.density, text)
            ) {
                KozmosDialogPanel(
                    onDismissRequest = {},
                    content = content,
                    media = if (media) KozmosDialogMedia(bleed = true) { Box(Modifier.fillMaxWidth().height(80.dp).background(Color.Black)) } else null
                )
            }
        }
        return Drawn(drawing, colours[0], colours[1], colours[2], colours[3], colours[4])
    }

    /** Holds the tint of [drawn] to its strength from the panel's line, 1 down, to nothing [end] down. */
    private fun fades(which: String, drawn: Drawn, end: Float) {
        for (under in listOf(1.5f, 1 + (end - 1) / 4, 1 + (end - 1) / 2, 1 + (end - 1) * 3 / 4, end - 1f)) {
            val want = KozmosDialogTintStrength * (1 - (drawn.at.middle(under) - 1) / (end - 1))
            assertEquals("$which: the tint's share $under down", want, drawn.share(under), 0.05f)
        }
        for (under in listOf(end + 1f, end + 6f)) {
            assertEquals("$which: $under down there is none left", DrawnPixels.hex(drawn.surface), DrawnPixels.hex(drawn.at.at(Clear, under)))
        }
    }

    @Test fun theTintIsStrongestAtTheTopAndGoneAtTheDescription() {
        for (tone in emotions.keys) for (dark in listOf(false, true)) {
            fades("$tone, dark $dark", draw(KozmosDialogContent("Delete?", "Words.", tone = tone), dark), end = 17f + 28 + 8)
        }
    }

    @Test fun withNoDescriptionItIsGone16UnderTheTitle() {
        for (dark in listOf(false, true)) {
            fades("dark $dark", draw(KozmosDialogContent("Delete?", bodyText = "Words.", tone = KozmosDialogTone.Critical), dark), end = 17f + 28 + 16)
        }
    }

    /** Every tint reaches both sides and holds no line: from one row of pixels to the next it changes a step at most. */
    @Test fun theTintReachesTheSidesAndHasNoLine() {
        for (dark in listOf(false, true)) {
            val drawn = draw(KozmosDialogContent("Delete?", "Words.", tone = KozmosDialogTone.Warning), dark)
            assertTrue("dark $dark: there is a tint", drawn.share(26f) > 0.15f)
            for (x in listOf(2f, 294f)) assertEquals("dark $dark: at $x", drawn.share(26f), drawn.share(26f, x), 0.03f)
            val rows = generateSequence(2f) { it + 0.6f }.takeWhile { it < 60f }.map { drawn.share(it) }.toList()
            rows.zipWithNext().forEachIndexed { at, (over, under) ->
                assertTrue("dark $dark: a step of ${over - under} at row $at", over - under in -0.025f..0.04f)
            }
        }
    }

    @Test fun overAPictureThereIsNoTintAndTheMarkSaysIt() {
        for (dark in listOf(false, true)) {
            val drawn = draw(KozmosDialogContent("Delete?", "Words.", tone = KozmosDialogTone.Warning), dark, media = true)
            for (by in listOf(-10f, 0f, 14f, 30f)) {
                assertEquals("dark $dark: $by from the title's top", DrawnPixels.hex(drawn.surface), DrawnPixels.hex(drawn.at.at(Clear, drawn.title.top + by)))
            }
            assertTrue("dark $dark: its mark", drawn.at.count(drawn.mark, Rect(17f, drawn.title.top, 37f, drawn.title.bottom)) > 20)
            assertEquals("Warning, Delete?", drawn.at.tree.merged.first { it.texts == listOf("Delete?") }.description)
        }
    }

    /** 20, 8 before the words, and level with their first line, the words' own place 17 in. */
    @Test fun theMarkIsBeforeTheTitleOnItsFirstLine() {
        for (tone in emotions.keys) for (rtl in listOf(false, true)) for (title in listOf("Delete?", "Delete this map and every place on it for good?")) {
            val drawn = draw(KozmosDialogContent(title, tone = tone), rtl = rtl)
            val which = "$tone, right to left $rtl, \"$title\""
            val room = if (rtl) Rect(296f - 38, 18f, 296f - 16, 50f) else Rect(16f, 18f, 38f, 50f)
            val mark = checkNotNull(drawn.at.extent(room) { DrawnPixels.matches(it, drawn.mark, 90) }) { "$which: no mark" }
            assertEquals("$which: the mark's middle across", if (rtl) 296f - 27 else 27f, mark.center.x, 1f)
            assertEquals("$which: the mark's middle down, the first line's", 31f, mark.center.y, 1f)
            assertTrue("$which: the mark is ${mark.width} wide", mark.width in 12f..20f)
            assertEquals("$which: the words start", if (rtl) 296f - 45 else 45f, if (rtl) drawn.title.right else drawn.title.left, 0.75f)
        }
    }

    /** Close stays in its corner beside a status, right to left too. */
    @Test fun theCloseKeepsItsCorner() {
        for (rtl in listOf(false, true)) {
            val (plain, toned) = listOf(KozmosDialogTone.Default, KozmosDialogTone.Critical).map { tone ->
                draw(KozmosDialogContent("Delete?", "Words.", tone = tone), rtl = rtl).let { it.at.boxOf(it.at.tree.named("Close dialog")) }
            }
            assertEquals("right to left $rtl", plain, toned)
            assertEquals("right to left $rtl: its middle", if (rtl) 31f else 296f - 31, toned.center.x, 0.75f)
        }
    }

    @Test fun atTheLargestTextTheMarkIsStillOnTheFirstLineAndTheTintEndsAtTheWords() {
        val drawn = draw(KozmosDialogContent("Delete this map?", "Words.", tone = KozmosDialogTone.Warning), text = 2f)
        val line = drawn.at.tree.unmerged.first { it.texts.isNotEmpty() }.textLayout!!.let { it.getLineBottom(0) / it.layoutInput.density.density }
        val mark = checkNotNull(drawn.at.extent(Rect(16f, 18f, 38f, 90f)) { DrawnPixels.matches(it, drawn.mark, 90) }) { "no mark" }
        assertEquals("the mark's middle", drawn.title.bottom - drawn.at.tree.unmerged.first { it.texts.isNotEmpty() }.textLayout!!.let { it.size.height / it.layoutInput.density.density } + line / 2, mark.center.y, 1.2f)
        fades("the largest text", drawn, end = drawn.title.bottom + 8)
    }

    /** The title, the mark and the close, each on the strongest of the tint, as drawn and as reckoned: 4.5 to 1. */
    @Test fun everythingOnTheTintReads() {
        for (tone in emotions.keys) for (dark in listOf(false, true)) {
            val drawn = draw(KozmosDialogContent("Delete?", "Words.", tone = tone), dark)
            assertTrue("$tone, dark $dark: its top is tinted", drawn.share(1.5f) > KozmosDialogTintStrength - 0.05f)
            for (on in listOf(drawn.strongest, drawn.at.at(Clear, 1.5f))) {
                for ((what, colour) in listOf("title" to drawn.ink, "mark" to drawn.mark, "close" to drawn.muted)) {
                    val reads = contrast(colour, on)
                    assertTrue("$tone, dark $dark: the $what reads at $reads on ${DrawnPixels.hex(on)}", reads >= 4.5)
                }
            }
        }
    }

    @Test fun talkBackHearsTheStatusBeforeTheTitle() {
        val words = mapOf(
            KozmosDialogTone.Warning to "Warning", KozmosDialogTone.Critical to "Critical",
            KozmosDialogTone.Success to "Success", KozmosDialogTone.Info to "Information"
        )
        fun said(tone: KozmosDialogTone, label: String? = null) =
            draw(KozmosDialogContent("Delete?", tone = tone, toneLabel = label)).at.tree.merged.filter { it.texts.isNotEmpty() || it.description != null }.map { it.words }
        for ((tone, word) in words) assertEquals(listOf("$word, Delete?", "Close dialog"), said(tone))
        assertEquals(listOf("Uyarı, Delete?", "Close dialog"), said(KozmosDialogTone.Warning, "Uyarı"))
        assertEquals("no word given is no word said", listOf("Delete?", "Close dialog"), said(KozmosDialogTone.Warning, ""))
        assertEquals("nothing to say of no status", listOf("Delete?", "Close dialog"), said(KozmosDialogTone.Default, "Warning"))
    }

    /** The form with a title hands its status on. */
    @Test fun theFormWithATitleTakesAStatus() = paparazzi.live(content = {
        KozmosMaterialTheme { KozmosDialog({}, "Delete?", tone = KozmosDialogTone.Critical, toneLabel = "Kritik") }
    }) {
        frames(4)
        val said = dialogWindows(view.rootView).flatMap { readSemanticsOf(it).merged }.mapNotNull { it.words }
        assertTrue("$said", "Kritik, Delete?" in said)
    }

    /** What an old call draws: no tint, no mark, the title 17 in. */
    @Test fun aDialogWithNoStatusIsThePlainOne() {
        for (dark in listOf(false, true)) {
            val drawn = draw(KozmosDialogContent("Delete?", "Words."), dark)
            assertEquals("dark $dark: the title starts", 17f, drawn.title.left, 0.75f)
            for (under in listOf(2f, 10f, 30f, 50f)) {
                assertEquals("dark $dark: $under down", DrawnPixels.hex(drawn.surface), DrawnPixels.hex(drawn.at.at(Clear, under)))
            }
            assertEquals(null, drawn.at.tree.merged.first { it.texts == listOf("Delete?") }.description)
        }
    }

    private fun luminance(argb: Int): Double {
        fun channel(c: Int): Double = (c / 255.0).let { if (it <= 0.03928) it / 12.92 else Math.pow((it + 0.055) / 1.055, 2.4) }
        return 0.2126 * channel(argb shr 16 and 0xff) + 0.7152 * channel(argb shr 8 and 0xff) + 0.0722 * channel(argb and 0xff)
    }

    private fun contrast(a: Int, b: Int): Double {
        val (hi, lo) = listOf(luminance(a), luminance(b)).sortedDescending()
        return (hi + 0.05) / (lo + 0.05)
    }

    private companion object {
        const val Clear = 200f
    }
}
