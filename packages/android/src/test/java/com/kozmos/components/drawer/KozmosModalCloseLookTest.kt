package com.kozmos.components.drawer

import android.view.View
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.dialog.KozmosDialogContent
import com.kozmos.components.dialog.KozmosDialogPanel
import com.kozmos.components.drawn
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosColors
import com.kozmos.tokens.KozmosColorsDark
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Decisions 251 and 253 (GAP-372) on Compose, as drawn: Drawer's and Dialog's
 * close draws Figma's close, Pointr's `x-close`, as `@kozmos-ds/icons`
 * exports it and React and Vue draw it: the 16 icon, its cross 6 to 18 on the
 * 24 grid, stroked 2 × 16 / 24 with round caps, so 8 + 1⅓, about 9.3 across,
 * centred in the close's target, in Foreground/400. It was Material's
 * `Icons.Default.Close` at its own 24, 14 across, and then Pointr's `x`, 7 to
 * 17, 8 across, until decision 253.
 *
 * Read at twice the density, in light and dark: the glyph is what differs
 * from the surface inside the close's target, counting a pixel at a quarter
 * of the glyph's ink or more.
 */
class KozmosModalCloseLookTest {
    private val frames = KeptFrames()

    /** x-close's 16 icon across and tall: 12 of the grid's 24, and a stroke. */
    private val across = 12f * 16f / 24f + 2f * 16f / 24f

    @get:Rule
    val paparazzi = pixelsPaparazzi(frames)

    private fun mode(dark: Boolean) = if (dark) "dark" else "light"
    private fun surface(dark: Boolean) =
        (if (dark) KozmosColorsDark.semanticsSurface0 else KozmosColors.semanticsSurface0).toArgb()
    private fun muted(dark: Boolean) =
        (if (dark) KozmosColorsDark.primitivesColorsForeground400 else KozmosColors.primitivesColorsForeground400).toArgb()

    private fun distance(a: Int, b: Int) =
        listOf(16, 8, 0).maxOf { kotlin.math.abs((a shr it and 0xFF) - (b shr it and 0xFF)) }

    private fun SemanticsNode.flatten(): List<SemanticsNode> = listOf(this) + children.flatMap { it.flatten() }

    /** The part drawn, and its close's target in the frame's pixels, and a dp in them. */
    private fun draw(dark: Boolean, closeName: String, part: @Composable () -> Unit): Triple<DrawnPixels, Rect, Float> {
        var canvas = IntSize(1, 1)
        var density = 1f
        var target = Rect.Zero
        var view: View? = null
        val drawn = paparazzi.drawn(frames) {
            val base = LocalDensity.current
            CompositionLocalProvider(
                LocalKozmosUseDarkTokens provides dark,
                LocalDensity provides Density(base.density * 2f, base.fontScale)
            ) {
                density = LocalDensity.current.density
                view = LocalView.current
                KozmosMaterialTheme {
                    Box(Modifier.size(420.dp, 480.dp).background(Color(0xFFFF00FF)).onGloballyPositioned { canvas = it.size }) {
                        part()
                    }
                    Box(Modifier.size(1.dp).onGloballyPositioned {
                        val owner = (view as ViewRootForTest).semanticsOwner
                        owner.unmergedRootSemanticsNode.flatten()
                            // The glyph, named; not the fixed drawer's scrim, a button named as it is.
                            .firstOrNull { node ->
                                node.config.getOrNull(SemanticsProperties.ContentDescription)?.contains(closeName) == true &&
                                    node.config.getOrNull(SemanticsProperties.Role) != Role.Button
                            }
                            // Its target: the smallest button round it.
                            ?.let { icon ->
                                target = owner.unmergedRootSemanticsNode.flatten()
                                    .filter {
                                        it.config.getOrNull(SemanticsProperties.Role) == Role.Button &&
                                            it.boundsInRoot.contains(icon.boundsInRoot.center)
                                    }
                                    .minByOrNull { it.boundsInRoot.width }?.boundsInRoot ?: Rect.Zero
                            }
                    })
                }
            }
        }
        val scale = drawn.width.toFloat() / canvas.width
        return Triple(drawn, Rect(target.left * scale, target.top * scale, target.right * scale, target.bottom * scale), density * scale)
    }

    private fun checkXCloseAtSixteen(part: String, closeName: String, wrong: MutableList<String>, draw: @Composable () -> Unit) {
        for (dark in listOf(false, true)) {
            val (drawn, target, dp) = draw(dark, closeName, draw)
            if (target == Rect.Zero) {
                wrong += "$part ${mode(dark)}: no close named $closeName"
                continue
            }
            val ink = distance(muted(dark), surface(dark))
            var minX = Int.MAX_VALUE; var maxX = Int.MIN_VALUE; var minY = Int.MAX_VALUE; var maxY = Int.MIN_VALUE
            var darkest = surface(dark)
            // The middle 28: the target's own corners reach past the curve of
            // the panel's, whose corner it stands in.
            val drawnAs = target.deflate(10 * dp)
            for (y in drawnAs.top.toInt() until drawnAs.bottom.toInt()) for (x in drawnAs.left.toInt() until drawnAs.right.toInt()) {
                val read = drawn.argb(x, y)
                if (distance(read, surface(dark)) * 4 >= ink) {
                    minX = minOf(minX, x); maxX = maxOf(maxX, x); minY = minOf(minY, y); maxY = maxOf(maxY, y)
                }
                if (distance(read, surface(dark)) > distance(darkest, surface(dark))) darkest = read
            }
            if (minX > maxX) {
                wrong += "$part ${mode(dark)}: nothing drawn in the close's target"
                continue
            }
            val wide = (maxX + 1 - minX) / dp
            val tall = (maxY + 1 - minY) / dp
            val centreX = (minX + maxX + 1) / 2f
            val centreY = (minY + maxY + 1) / 2f
            println("Decision 253 Android: $part ${mode(dark)} cross ${wide}dp by ${tall}dp, target ${target.width / dp}dp")
            if (kotlin.math.abs(wide - across) > 0.6f || kotlin.math.abs(tall - across) > 0.6f) {
                wrong += "$part ${mode(dark)}: the cross is ${wide}dp by ${tall}dp, not x-close's 16 icon's ${across}"
            }
            if (kotlin.math.abs(centreX - target.center.x) > 1.5f * dp || kotlin.math.abs(centreY - target.center.y) > 1.5f * dp) {
                wrong += "$part ${mode(dark)}: the cross is not centred in its target"
            }
            if (!DrawnPixels.matches(darkest, muted(dark), 8)) {
                wrong += "$part ${mode(dark)}: the cross is ${DrawnPixels.hex(darkest)}, not Foreground/400 ${DrawnPixels.hex(muted(dark))}"
            }
        }
    }

    @Test
    fun drawersAndDialogsCloseIsXCloseAtSixteen() {
        val wrong = mutableListOf<String>()
        checkXCloseAtSixteen("fixed drawer", "Close drawer", wrong) {
            Box(Modifier.fillMaxSize()) {
                KozmosFixedDrawerLayer(KozmosDrawerSide.Right, true, "Filters", "Close drawer", {}) { Text("Levels") }
            }
        }
        checkXCloseAtSixteen("inline drawer", "Close drawer", wrong) {
            KozmosDrawer(open = true, onDismissRequest = {}, placement = KozmosDrawerPlacement.Inline, label = "Filters",
                drawerContent = { Text("Levels") }) {}
        }
        checkXCloseAtSixteen("inline drawer's header", "Close drawer", wrong) {
            KozmosDrawer(open = true, onDismissRequest = {}, title = "Filters", placement = KozmosDrawerPlacement.Inline) {}
        }
        checkXCloseAtSixteen("dialog", "Close dialog", wrong) {
            KozmosDialogPanel(onDismissRequest = {}, content = KozmosDialogContent(title = "Route"))
        }
        assertTrue(wrong.joinToString("\n"), wrong.isEmpty())
    }
}
