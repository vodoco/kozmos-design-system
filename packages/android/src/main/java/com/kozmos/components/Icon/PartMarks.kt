package com.kozmos.components.icon

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.VectorPath
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.unit.dp

/**
 * Kozmos's marks drawn another way than [KozmosPointrIcons] draws them by
 * name: turned round right to left, where the web turns them and nowhere else,
 * or filled as well as stroked, as the web's `fill-current` draws them.
 */
internal object KozmosPartMarks {
    /** Back through pages, pictures or months: it points the way they run. */
    val ChevronBack: ImageVector by lazy { KozmosPointrIcons.ChevronLeft.redrawn(autoMirror = true) }

    /** On through pages, pictures or months, into a branch or a submenu. */
    val ChevronForward: ImageVector by lazy { KozmosPointrIcons.ChevronRight.redrawn(autoMirror = true) }

    /** Back to the screen before. */
    val ArrowBack: ImageVector by lazy { KozmosPointrIcons.ArrowLeft.redrawn(autoMirror = true) }

    /** To another app or tab, at a row's end. */
    val LinkExternal: ImageVector by lazy { KozmosPointrIcons.LinkExternal01.redrawn(autoMirror = true) }

    /** A star given. */
    val StarFilled: ImageVector by lazy { KozmosPointrIcons.Star01.redrawn(filled = true) }

    /** The one chosen of several, in a menu. */
    val CircleFilled: ImageVector by lazy { KozmosPointrIcons.Circle.redrawn(filled = true) }

    /** What a row is dragged by: six dots, lines of no length drawn by their round ends. */
    val Grip: ImageVector by lazy {
        ImageVector.Builder("Grip", 16.dp, 16.dp, 16f, 16f).addPath(
            pathData = addPathNodes("M5.5 3.5h.01M10.5 3.5h.01M5.5 8h.01M10.5 8h.01M5.5 12.5h.01M10.5 12.5h.01"),
            stroke = SolidColor(Color.Black),
            strokeLineWidth = 2.5f,
            strokeLineCap = StrokeCap.Round
        ).build()
    }

    private fun ImageVector.redrawn(autoMirror: Boolean = false, filled: Boolean = false): ImageVector {
        val redrawn = ImageVector.Builder(name, defaultWidth, defaultHeight, viewportWidth, viewportHeight, autoMirror = autoMirror)
        root.filterIsInstance<VectorPath>().forEach { path ->
            redrawn.addPath(
                pathData = path.pathData,
                fill = if (filled) path.stroke else path.fill,
                stroke = path.stroke,
                strokeLineWidth = path.strokeLineWidth,
                strokeLineCap = path.strokeLineCap,
                strokeLineJoin = path.strokeLineJoin
            )
        }
        return redrawn.build()
    }
}
