package com.kozmos.components.looks

import android.view.View
import android.view.ViewGroup
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.node.RootForTest
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.ReadNode
import com.kozmos.components.ReadSemantics
import com.kozmos.components.LiveSemantics
import com.kozmos.components.live
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens

/**
 * Draws [content], which opens a window of its own over the page, and reads
 * both where they stand on the screen: the real menu and the real sheet, which
 * one frame alone is over before. The page is the screen less 16 all round. The
 * reader's font size is the device's: a window takes its own from its context.
 */
internal fun Paparazzi.drawOverlay(
    frames: KeptFrames,
    dark: Boolean = false,
    rtl: Boolean = false,
    roles: Map<String, Int>,
    /** What opens it, where it is not open from the start. */
    open: LiveSemantics.() -> Unit = {},
    content: @Composable () -> Unit
): ListDrawing {
    var tree: ReadSemantics? = null
    var density = 1f
    var page = 0
    var screen = 1
    live(durationMillis = 2500, content = {
        density = LocalDensity.current.density
        CompositionLocalProvider(
            LocalKozmosUseDarkTokens provides dark,
            LocalKozmosAnimatorScale provides 0f,
            LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr
        ) {
            KozmosMaterialTheme {
                page = KozmosThemeTokens.primitivesColorsBackground0.toArgb()
                Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0).padding(PartDrawing.Margin.dp)) {
                    Box(Modifier.fillMaxSize().testTag(Whole)) { content() }
                }
            }
        }
    }) {
        frames(4)
        open()
        frames(40)
        screen = view.rootView.width
        val read = compositionsIn(view.rootView).map { window ->
            val at = IntArray(2).also(window::getLocationInWindow).let { Offset(it[0].toFloat(), it[1].toFloat()) }
            fun placed(node: ReadNode) = node.copy(frame = node.frame.translate(at), bounds = node.bounds.translate(at))
            readSemanticsOf(window).let { ReadSemantics(it.merged.map(::placed), it.unmerged.map(::placed)) }
        }
        tree = ReadSemantics(read.flatMap { it.merged }, read.flatMap { it.unmerged })
    }
    val pixels = DrawnPixels(checkNotNull(frames.last) { "nothing was drawn" })
    val drawing = PartDrawing(pixels, checkNotNull(tree), pixels.width.toFloat() / screen * density, density, page)
    return ListDrawing(drawing, "rest", rtl) { roles.getValue(it) }
}

/** The page's composition and that of every window open over it. */
internal fun compositionsIn(root: View): List<View> = buildList {
    fun walk(view: View) {
        if (view is RootForTest) add(view)
        if (view is ViewGroup) for (i in 0 until view.childCount) walk(view.getChildAt(i))
    }
    walk(root)
}

/** [this] box's edges from the start of the room, whichever way it is read. */
internal fun ListDrawing.along(box: Rect): Pair<Float, Float> =
    if (rtl) start(box.right) to start(box.left) else start(box.left) to start(box.right)
