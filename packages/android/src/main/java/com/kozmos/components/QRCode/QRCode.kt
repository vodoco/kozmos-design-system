package com.kozmos.components.qrcode

import android.content.pm.ApplicationInfo
import android.util.Log
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.CacheDrawScope
import androidx.compose.ui.draw.DrawResult
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Paint
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.kozmos.tokens.KozmosThemeTokens
import kotlin.math.floor
import kotlin.math.min

/**
 * A text, usually a web address, as a code to scan (GAP-126): black squares on a
 * white tile in every theme, never mirrored, every square the same whole number
 * of the screen's pixels. It is an image, not a control.
 *
 * With no text nothing is drawn. Nor is it for one no code can hold (over 2,331
 * bytes, or 1,273 to 2,953 by [errorCorrection]), which a debug build logs.
 *
 * @param value What the code holds, usually a web address. Keep it short: a
 *   longer one makes more and smaller squares.
 * @param label What the code opens, in your words: "Opens the route on your
 *   phone". TalkBack finds one image with this name.
 * @param size How wide and tall the white tile is.
 * @param errorCorrection How much of the code can be covered or dirty and still
 *   be read. More of it makes more and smaller squares.
 */
@Composable
fun KozmosQRCode(
    value: String,
    label: String,
    modifier: Modifier = Modifier,
    size: Dp = 132.dp,
    errorCorrection: KozmosQRErrorCorrection = KozmosQRErrorCorrection.Medium
) {
    val code = remember(value, errorCorrection) {
        if (value.isEmpty()) null else runCatching { encodeQR(value, errorCorrection) }
    } ?: return
    val squares = code.getOrNull()
    if (squares == null) {
        KozmosLogQRCodeProblem("KozmosQRCode draws nothing. ${code.exceptionOrNull()?.message}")
        return
    }
    val white = KozmosThemeTokens.primitivesColorsWhite
    Spacer(
        modifier
            .size(size)
            .semantics {
                role = Role.Image
                contentDescription = label
            }
            .drawWithCache { qrTile(squares, white) }
    )
}

/**
 * The tile and the squares on it. A square is the most of the screen's pixels
 * that fit with four light squares on every side; what is left over widens the
 * light edge. Where not one pixel fits, the squares are part of one.
 */
private fun CacheDrawScope.qrTile(squares: QRMatrix, white: Color): DrawResult {
    val side = min(size.width, size.height)
    val tile = Offset(floor((size.width - side) / 2), floor((size.height - side) / 2))
    val across = squares.size
    val fits = side / (across + 8)
    val square = if (fits >= 1) floor(fits) else fits
    val edge = (side - across * square) / 2
    val start = if (fits >= 1) floor(edge) else edge
    // One path of whole runs: squares drawn one by one can show the tile between them.
    val ink = Path()
    for (y in 0 until across) {
        var x = 0
        while (x < across) {
            val from = x
            while (x < across && squares.isDark(x, y)) x++
            if (x > from) {
                val at = tile + Offset(start + from * square, start + y * square)
                ink.addRect(Rect(at, Size((x - from) * square, square)))
            }
            x++
        }
    }
    val black = Paint().apply {
        color = Color.Black
        isAntiAlias = false
    }
    // The tile's corner never reaches a square.
    val corner = CornerRadius(min(8.dp.toPx(), edge))
    return onDrawBehind {
        drawRoundRect(white, tile, Size(side, side), corner)
        drawIntoCanvas { it.drawPath(ink, black) }
    }
}

/** Says once what is wrong with a code, in a debug build. */
@Composable
private fun KozmosLogQRCodeProblem(problem: String) {
    val context = LocalContext.current
    LaunchedEffect(problem) {
        val debuggable = (context.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0
        if (debuggable) Log.w("Kozmos", problem)
    }
}
