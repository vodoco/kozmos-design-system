package com.kozmos.components.fileupload

import android.content.ContentProvider
import android.content.ContentResolver
import android.content.ContentValues
import android.content.Context
import android.content.ContextWrapper
import android.database.Cursor
import android.database.MatrixCursor
import android.net.Uri
import android.provider.OpenableColumns
import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.app.ActivityOptionsCompat
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.android.resources.Density
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.ReadNode
import com.kozmos.components.drawn
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.live
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosColors
import com.kozmos.tokens.KozmosColorsDark
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import kotlin.math.abs

/**
 * React lists the files held 12 under the drop area or the button, 8 apart
 * (`FILE_UPLOAD_LIST_CLASS`), each a row at least 44 tall, edged 1 in the
 * container border on the card, at the container radius, 12 in from its
 * sides and 8 from its top and bottom, its children 12 apart
 * (`FILE_UPLOAD_ITEM_CLASS`): a 20 file icon in the theme colour, the name in
 * body medium at medium weight on one line, its size under it in body small,
 * foreground/400, and the remove button. Compose listed them 14 under the
 * part and 16 apart, each edged in background/300, 12 in on every side, with
 * a 24 icon, and no size.
 *
 * At 1x, on a page short enough that Paparazzi keeps every pixel, so a dp is
 * a pixel; the picks come from a document provider that names and sizes
 * them, as Android's picker hands them out.
 */
class KozmosFileUploadRowsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = Paparazzi(
        deviceConfig = DeviceConfig.PIXEL_5.copy(
            screenWidth = 360,
            screenHeight = 800,
            xdpi = 160,
            ydpi = 160,
            density = Density.MEDIUM
        ),
        snapshotHandler = frames.handler
    )

    private val lageplan = Uri.parse("content://com.example.documents/document/1")
    private val grundriss = Uri.parse("content://com.example.documents/document/2")
    private val documents = mapOf(lageplan to ("Lageplan.pdf" to 2048L), grundriss to ("Grundriss-Ebene-2.pdf" to 1_536_000L))

    /** A document provider that names and sizes [documents], answering the columns asked. */
    private inner class Documents : ContentProvider() {
        override fun onCreate() = true
        override fun query(
            uri: Uri,
            projection: Array<out String>?,
            selection: String?,
            selectionArgs: Array<out String>?,
            sortOrder: String?
        ): Cursor {
            val columns = projection ?: arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE)
            return MatrixCursor(columns).apply {
                documents[uri]?.let { (name, size) ->
                    addRow(columns.map { if (it == OpenableColumns.SIZE) size else name }.toTypedArray())
                }
            }
        }
        override fun getType(uri: Uri): String? = null
        override fun insert(uri: Uri, values: ContentValues?): Uri? = null
        override fun delete(uri: Uri, selection: String?, selectionArgs: Array<out String>?) = 0
        override fun update(uri: Uri, values: ContentValues?, selection: String?, selectionArgs: Array<out String>?) = 0
    }

    /** A resolver that answers from [provider], made as KozmosFileUploadNameTest makes it. */
    private fun resolverAnswering(context: Context, provider: ContentProvider): ContentResolver {
        val contentInterface = Class.forName("android.content.ContentInterface")
        val made = (1..9).asSequence()
            .mapNotNull { runCatching { Class.forName("android.content.ContentResolver\$$it") }.getOrNull() }
            .first { ContentResolver::class.java.isAssignableFrom(it) }
        val constructor = made.getDeclaredConstructor(Context::class.java, contentInterface)
        constructor.isAccessible = true
        return constructor.newInstance(context, provider) as ContentResolver
    }

    /** The system's picker, handing back both documents. */
    private val picker = object : ActivityResultRegistryOwner {
        override val activityResultRegistry = object : ActivityResultRegistry() {
            override fun <I, O> onLaunch(requestCode: Int, contract: ActivityResultContract<I, O>, input: I, options: ActivityOptionsCompat?) {
                dispatchResult(requestCode, if (contract is ActivityResultContracts.GetMultipleContents) listOf(lageplan, grundriss) else lageplan)
            }
        }
    }

    /** What the script read, in dp, which at 1x are pixels. */
    private class Read(val trigger: Rect, val message: Rect, val removes: List<Rect>, val names: List<ReadNode>, val sizes: List<ReadNode>)

    private fun Rect.str() = "(${left.toInt()}, ${top.toInt()}, ${right.toInt()}, ${bottom.toInt()})"

    /** Picks both documents into the [variant], in error, and reads what is drawn. */
    private fun held(variant: KozmosFileUploadVariant, dark: Boolean): Pair<Read, DrawnPixels> {
        var read: Read? = null
        paparazzi.live(durationMillis = 4000, content = {
            val base = LocalContext.current
            val resolver = resolverAnswering(base, Documents())
            val context = object : ContextWrapper(base) {
                override fun getContentResolver(): ContentResolver = resolver
            }
            CompositionLocalProvider(
                LocalContext provides context,
                LocalActivityResultRegistryOwner provides picker,
                LocalKozmosUseDarkTokens provides dark
            ) {
                KozmosMaterialTheme {
                    Column(Modifier.fillMaxWidth().background(if (dark) KozmosColorsDark.semanticsSurface0 else KozmosColors.semanticsSurface0).padding(16.dp)) {
                        KozmosFileUpload(
                            browseLabel = "Add plans",
                            variant = variant,
                            multiple = true,
                            label = "Floor plans",
                            errorMessage = "Upload the signed plans."
                        ) {}
                    }
                }
            }
        }) {
            frames(2)
            read().merged.single { it.click != null && "Add plans" in (it.texts + listOfNotNull(it.description)).joinToString() }.click!!.invoke()
            // The names and sizes come from the provider off the main thread.
            repeat(60) {
                if (read().unmerged.any { "1.5 MB" in it.texts }) return@repeat
                Thread.sleep(10)
                frames(1)
            }
            frames(2)
            val nodes = read()
            read = Read(
                trigger = nodes.merged.single { it.click != null && "Add plans" in (it.texts + listOfNotNull(it.description)).joinToString() }.bounds,
                message = nodes.unmerged.single { it.texts == listOf("Upload the signed plans.") }.bounds,
                removes = nodes.merged.filter { it.description?.startsWith("Remove file: ") == true }.map { it.bounds }.sortedBy { it.top },
                names = listOf("Lageplan.pdf", "Grundriss-Ebene-2.pdf").mapNotNull { name -> nodes.unmerged.firstOrNull { it.texts == listOf(name) } },
                sizes = listOf("2.0 KB", "1.5 MB").mapNotNull { size -> nodes.unmerged.firstOrNull { it.texts == listOf(size) } }
            )
        }
        return checkNotNull(read) to DrawnPixels(checkNotNull(frames.last) { "nothing was drawn" })
    }

    /** The pixel rows between [top] and [bottom] that draw anything but the page, as runs: each a row's box. */
    private fun rowsDrawn(pixels: DrawnPixels, page: Int, top: Int, bottom: Int): List<Rect> {
        val runs = mutableListOf<Rect>()
        var start = -1
        var left = Int.MAX_VALUE
        var right = -1
        for (y in top until bottom) {
            val drawn = (0 until pixels.width).filter { !DrawnPixels.matches(pixels.argb(it, y), page, tolerance = 6) }
            if (drawn.isEmpty()) {
                if (start >= 0) runs += Rect(left.toFloat(), start.toFloat(), (right + 1).toFloat(), y.toFloat())
                start = -1; left = Int.MAX_VALUE; right = -1
            } else {
                if (start < 0) start = y
                left = minOf(left, drawn.first()); right = maxOf(right, drawn.last())
            }
        }
        if (start >= 0) runs += Rect(left.toFloat(), start.toFloat(), (right + 1).toFloat(), bottom.toFloat())
        return runs
    }

    /**
     * The drop area and the button are 6 under their label and 6 over their
     * message, as drawn, as React's FieldWrapper spaces them (`gap-1.5`) and
     * SwiftUI's frame does. Compose's button form was 8 from each: the frame
     * spaced the Button's 48dp touch box, which reaches 2 past its 44 edge.
     */
    @Test fun theTriggerIsSixFromItsLabelAndItsMessageAsDrawn() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val tokens = if (dark) "dark" else "light"
            val edge = (if (dark) KozmosColorsDark.primitivesColorsEmotionalDanger600 else KozmosColors.primitivesColorsEmotionalDanger600).toArgb()
            for (variant in KozmosFileUploadVariant.values()) {
                val at = "$variant, $tokens"
                var label: Rect? = null
                var message: Rect? = null
                var trigger: Rect? = null
                paparazzi.live(content = {
                    CompositionLocalProvider(LocalActivityResultRegistryOwner provides picker, LocalKozmosUseDarkTokens provides dark) {
                        KozmosMaterialTheme {
                            Column(Modifier.fillMaxWidth().background(if (dark) KozmosColorsDark.semanticsSurface0 else KozmosColors.semanticsSurface0).padding(16.dp)) {
                                KozmosFileUpload(browseLabel = "Add plans", variant = variant, label = "Floor plans", errorMessage = "Upload the signed plans.") {}
                            }
                        }
                    }
                }) {
                    frames(3)
                    val nodes = read()
                    label = nodes.unmerged.single { it.texts == listOf("Floor plans") }.bounds
                    message = nodes.unmerged.single { it.texts == listOf("Upload the signed plans.") }.bounds
                    trigger = nodes.merged.single { it.click != null }.bounds
                }
                val pixels = DrawnPixels(checkNotNull(frames.last) { "nothing was drawn" })
                val above = checkNotNull(label)
                val below = checkNotNull(message)
                // The edge's straight top and bottom, 16 to 28 in from the
                // side: the drop area's is dashed, 5 on and 5 off, so a row
                // is edged where any of the 12 is.
                val from = checkNotNull(trigger).left.toInt() + 16
                val edged = (above.bottom.toInt() until below.top.toInt()).filter { y ->
                    (from until from + 12).any { x -> DrawnPixels.matches(pixels.argb(x, y), edge, 12) }
                }
                if (edged.isEmpty()) {
                    wrong += "$at: no edge drawn in danger/600 between the label and the message"
                    continue
                }
                val top = edged.first().toFloat()
                val bottom = edged.last() + 1f
                if (abs(top - above.bottom - 6f) > 0.5f) wrong += "$at: the edge is ${top - above.bottom} under the label, React's 6"
                if (abs(below.top - bottom - 6f) > 0.5f) wrong += "$at: the message is ${below.top - bottom} under the edge, React's 6"
            }
        }
        assertEquals("triggers not spaced from their label and message as React's", emptyList<String>(), wrong)
    }

    /**
     * Pointr's file-01, as React's row draws `File01`, at 20 in theme/600:
     * the theme/600 pixels it draws, from its glyph's top left.
     */
    private fun fileGlyph(dark: Boolean, theme: Int): Set<Pair<Int, Int>> {
        val pixels = paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                KozmosMaterialTheme {
                    Box(Modifier.fillMaxSize().background(if (dark) KozmosColorsDark.semanticsSurface0 else KozmosColors.semanticsSurface0)) {
                        Icon(KozmosPointrIcons.File01, contentDescription = null, tint = if (dark) KozmosColorsDark.primitivesColorsTheme600 else KozmosColors.primitivesColorsTheme600,
                            modifier = Modifier.padding(16.dp).size(20.dp))
                    }
                }
            }
        }
        val drawn = (0 until 60).flatMap { x -> (0 until 60).filter { y -> DrawnPixels.matches(pixels.argb(x, y), theme, 12) }.map { y -> x to y } }
        val left = drawn.minOf { it.first }; val top = drawn.minOf { it.second }
        return drawn.map { (x, y) -> (x - left) to (y - top) }.toSet()
    }

    @Test fun theFilesHeldAreReactsRows() {
        val wrong = mutableListOf<String>()
        // Drawn first, before any live run: drawn between them, the
        // snapshots left every later class's settled-semantics read in the
        // same JVM without frames (FloorPopupHostTest, KozmosTreeRowsTest).
        val files = listOf(false, true).associateWith { dark ->
            fileGlyph(dark, (if (dark) KozmosColorsDark.primitivesColorsTheme600 else KozmosColors.primitivesColorsTheme600).toArgb())
        }
        for (dark in listOf(false, true)) {
            val tokens = if (dark) "dark" else "light"
            val page = (if (dark) KozmosColorsDark.semanticsSurface0 else KozmosColors.semanticsSurface0).toArgb()
            val border = (if (dark) KozmosColorsDark.semanticsBorderSubtle else KozmosColors.semanticsBorderSubtle).toArgb()
            val theme = (if (dark) KozmosColorsDark.primitivesColorsTheme600 else KozmosColors.primitivesColorsTheme600).toArgb()
            val words = (if (dark) KozmosColorsDark.primitivesColorsForeground0 else KozmosColors.primitivesColorsForeground0).toArgb()
            val muted = (if (dark) KozmosColorsDark.primitivesColorsForeground400 else KozmosColors.primitivesColorsForeground400).toArgb()
            for (variant in KozmosFileUploadVariant.values()) {
                val at = "$variant, $tokens"
                val (read, pixels) = held(variant, dark)
                fun near(what: String, actual: Float, expected: Float, tolerance: Float = 0.5f) {
                    if (abs(actual - expected) > tolerance) wrong += "$at: $what is $actual, React's $expected"
                }
                val rows = rowsDrawn(pixels, page, read.trigger.bottom.toInt(), read.message.top.toInt())
                if (rows.size != 2) {
                    wrong += "$at: ${rows.size} rows drawn between the part and the message, ${rows.map { it.str() }}"
                    continue
                }
                near("the list's distance under the part", rows[0].top - read.trigger.bottom, 12f)
                near("the second row's distance under the first", rows[1].top - rows[0].bottom, 8f)
                near("the message's distance under the list", read.message.top - rows[1].bottom, 6f)
                rows.forEachIndexed { index, row ->
                    val r = "row ${index + 1}"
                    near("$r's height", row.height, 62f)
                    near("$r's left", row.left, 16f)
                    near("$r's right", row.right, pixels.width - 16f)
                    // The edge: 1 wide, in the container border, top and bottom.
                    val middle = row.center.x.toInt()
                    if (!DrawnPixels.matches(pixels.argb(middle, row.top.toInt()), border, 4)) {
                        wrong += "$at: $r's top edge is ${DrawnPixels.hex(pixels.argb(middle, row.top.toInt()))}, the container border ${DrawnPixels.hex(border)}"
                    }
                    if (!DrawnPixels.matches(pixels.argb(middle, row.top.toInt() + 1), page, 4)) {
                        wrong += "$at: $r's edge is more than 1 wide: ${DrawnPixels.hex(pixels.argb(middle, row.top.toInt() + 1))} under it"
                    }
                    // The container radius, 20: its top edge starts some 16 in
                    // from the side, where a 12 radius starts it some 9 in.
                    val cut = (row.left.toInt() until middle).first { !DrawnPixels.matches(pixels.argb(it, row.top.toInt()), page, 6) } - row.left
                    if (cut < 13f || cut > 18f) wrong += "$at: $r's top edge starts $cut in from its side, a 20 radius's some 16"
                    // The icon: 20, its box 13 in from the edge, in theme/600.
                    val icon = (row.left.toInt() until (row.left + 45).toInt()).flatMap { x ->
                        (row.top.toInt() until row.bottom.toInt()).filter { y -> DrawnPixels.matches(pixels.argb(x, y), theme, 12) }.map { y -> x to y }
                    }
                    if (icon.isEmpty()) {
                        wrong += "$at: $r draws no icon in theme/600"
                    } else {
                        val iconLeft = icon.minOf { it.first }; val iconRight = icon.maxOf { it.first } + 1
                        val iconTop = icon.minOf { it.second }; val iconBottom = icon.maxOf { it.second } + 1
                        near("$r's icon's middle, from its side", (iconLeft + iconRight) / 2f - row.left, 23f, 1f)
                        near("$r's icon's middle, from its top", (iconTop + iconBottom) / 2f - row.top, 31f, 1f)
                        if (iconBottom - iconTop > 20 || iconBottom - iconTop < 14) {
                            wrong += "$at: $r's icon's glyph is ${iconBottom - iconTop} tall, a 20 icon's some 17"
                        }
                        // Pointr's file-01, React's File01: the pixels it
                        // shares with the glyph drawn alone, of all either draws.
                        val shape = icon.map { (x, y) -> (x - iconLeft) to (y - iconTop) }.toSet()
                        val file = files.getValue(dark)
                        val shared = (shape intersect file).size.toFloat() / (shape union file).size
                        if (shared < 0.85f) wrong += "$at: $r's icon is not Pointr's file-01: ${(shared * 100).toInt()}% of their pixels shared"
                    }
                    // The remove button: 44, 13 in from the side and 9 from the top.
                    val remove = read.removes.getOrNull(index)
                    if (remove == null) {
                        wrong += "$at: $r has no remove button"
                    } else {
                        near("$r's remove button's distance from its side", row.right - remove.right, 13f)
                        near("$r's remove button's distance from its top", remove.top - row.top, 9f)
                        near("$r's remove button's width", remove.width, 44f)
                    }
                    // The name, 12 after the icon, and its size under it.
                    val name = read.names.getOrNull(index)
                    if (name == null) {
                        wrong += "$at: $r shows no name"
                    } else {
                        near("$r's name's distance from its side", name.bounds.left - row.left, 45f)
                        near("$r's name's distance from its top", name.bounds.top - row.top, 13f)
                        val style = name.textLayout?.layoutInput?.style
                        if (style?.fontSize != 14.sp || style.lineHeight != 20.sp || style.fontWeight != FontWeight.Medium) {
                            wrong += "$at: $r's name is ${style?.fontSize}/${style?.lineHeight} at ${style?.fontWeight}, React's 14/20 at medium"
                        }
                        if (style?.color?.toArgb() != words) wrong += "$at: $r's name is ${style?.color?.let { DrawnPixels.hex(it.toArgb()) }}, the field's words ${DrawnPixels.hex(words)}"
                        if (name.textLayout?.layoutInput?.maxLines != 1 || name.textLayout?.layoutInput?.overflow != TextOverflow.Ellipsis) {
                            wrong += "$at: $r's name is not cut short on one line, as React's truncate"
                        }
                    }
                    val size = read.sizes.getOrNull(index)
                    if (size == null) {
                        wrong += "$at: $r shows no size, React's ${listOf("2.0 KB", "1.5 MB")[index]}"
                    } else {
                        if (name != null) near("$r's size's distance under its name", size.bounds.top - name.bounds.bottom, 0f)
                        val style = size.textLayout?.layoutInput?.style
                        if (style?.fontSize != 12.sp || style.lineHeight != 16.sp) {
                            wrong += "$at: $r's size is ${style?.fontSize}/${style?.lineHeight}, React's 12/16"
                        }
                        if (style?.color?.toArgb() != muted) wrong += "$at: $r's size is ${style?.color?.let { DrawnPixels.hex(it.toArgb()) }}, foreground/400 ${DrawnPixels.hex(muted)}"
                    }
                }
            }
        }
        assertEquals("files held that are not React's rows", emptyList<String>(), wrong)
    }

    /** The parts of the image preview of the first document, as laid out and as drawn. */
    private class PreviewRead(val name: Rect, val size: Rect, val change: Rect, val remove: Rect)

    private fun previewOf(dark: Boolean, fontScale: Float = 1f): Pair<PreviewRead, DrawnPixels> {
        var read: PreviewRead? = null
        paparazzi.live(durationMillis = 4000, content = {
            val base = LocalContext.current
            val resolver = resolverAnswering(base, Documents())
            val context = object : ContextWrapper(base) {
                override fun getContentResolver(): ContentResolver = resolver
            }
            CompositionLocalProvider(
                LocalContext provides context,
                LocalActivityResultRegistryOwner provides picker,
                LocalKozmosUseDarkTokens provides dark,
                LocalDensity provides androidx.compose.ui.unit.Density(LocalDensity.current.density, fontScale)
            ) {
                KozmosMaterialTheme {
                    Column(Modifier.fillMaxWidth().background(if (dark) KozmosColorsDark.semanticsSurface0 else KozmosColors.semanticsSurface0).padding(16.dp)) {
                        KozmosFileUpload(preview = KozmosFileUploadPreview.Image) {}
                    }
                }
            }
        }) {
            frames(2)
            read().merged.first { it.click != null }.click!!.invoke()
            repeat(60) {
                if (read().unmerged.any { "2.0 KB" in it.texts }) return@repeat
                Thread.sleep(10)
                frames(1)
            }
            frames(2)
            val nodes = read()
            read = PreviewRead(
                name = nodes.unmerged.single { it.texts == listOf("Lageplan.pdf") }.bounds,
                size = nodes.unmerged.single { it.texts == listOf("2.0 KB") }.bounds,
                change = nodes.merged.single { it.click != null && it.texts == listOf("Change") }.bounds,
                remove = nodes.merged.single { it.description == "Remove file: Lageplan.pdf" }.bounds
            )
        }
        return checkNotNull(read) to DrawnPixels(checkNotNull(frames.last) { "nothing was drawn" })
    }

    /**
     * The image preview is a row of the list with the image where the file's
     * mark is, as React's (`fileUploadPreviewClass` is `FILE_UPLOAD_ITEM_CLASS`
     * and a status). Compose's stood 8 in from the part's sides, 72 tall with a
     * control's corners, edged in background/300 with no fill, and its two
     * buttons touched (GAP-631).
     */
    @Test fun theImagePreviewIsARowOfTheList() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val at = if (dark) "dark" else "light"
            val page = (if (dark) KozmosColorsDark.semanticsSurface0 else KozmosColors.semanticsSurface0).toArgb()
            val border = (if (dark) KozmosColorsDark.semanticsBorderSubtle else KozmosColors.semanticsBorderSubtle).toArgb()
            val muted = (if (dark) KozmosColorsDark.primitivesColorsBackground100 else KozmosColors.primitivesColorsBackground100).toArgb()
            val (read, pixels) = previewOf(dark)
            fun near(what: String, actual: Float, expected: Float, tolerance: Float = 0.5f) {
                if (abs(actual - expected) > tolerance) wrong += "$at: $what is $actual, React's $expected"
            }
            val row = rowsDrawn(pixels, page, 0, 300).singleOrNull()
            if (row == null) { wrong += "$at: no one row drawn"; continue }
            near("the height", row.height, 62f)
            near("the left", row.left, 16f)
            near("the right", row.right, pixels.width - 16f)
            val middle = row.center.x.toInt()
            if (!DrawnPixels.matches(pixels.argb(middle, row.top.toInt()), border, 4)) {
                wrong += "$at: the edge is ${DrawnPixels.hex(pixels.argb(middle, row.top.toInt()))}, the container border ${DrawnPixels.hex(border)}"
            }
            val cut = (row.left.toInt() until middle).first { !DrawnPixels.matches(pixels.argb(it, row.top.toInt()), page, 6) } - row.left
            if (cut < 13f || cut > 18f) wrong += "$at: the top edge starts $cut in from the side, a 20 radius's some 16"
            // The image's round place, 40, 13 in from the side.
            val y = row.center.y.toInt()
            val round = (row.left.toInt() + 4 until read.name.left.toInt()).filter { DrawnPixels.matches(pixels.argb(it, y), muted, 4) }
            if (round.isEmpty()) wrong += "$at: the image's place is ${DrawnPixels.hex(pixels.argb(row.left.toInt() + 33, y))}, muted ${DrawnPixels.hex(muted)}"
            else {
                near("the image's left", round.first() - row.left, 13f, 1f)
                near("the image's width", round.size.toFloat(), 40f, 1f)
            }
            near("the name's distance from the side", read.name.left - row.left, 65f)
            near("the size's distance from the side", read.size.left - row.left, 65f)
            near("between the name's room and Change", read.change.left - read.name.right, 12f, if (read.name.right < read.change.left - 12f) 400f else 0.5f)
            near("between Change and Remove", read.remove.left - read.change.right, 12f)
            near("Remove's distance from the side", row.right - read.remove.right, 13f)
            near("Remove's distance from the top", read.remove.top - row.top, 9f)
        }
        assertEquals("the image preview is not React's row", emptyList<String>(), wrong)
    }

    /** At twice the text, on a phone of 360, the buttons go under the name, which is whole, as the iPhone's. */
    @Test fun atALargeTextThePreviewsButtonsAreUnderItsName() {
        val (read, _) = previewOf(dark = false, fontScale = 2f)
        assertTrue("Change at ${read.change.str()} is under the size at ${read.size.str()}", read.change.top >= read.size.bottom)
        assertTrue("Remove at ${read.remove.str()} is beside Change at ${read.change.str()}", abs(read.remove.center.y - read.change.center.y) < 1f)
        assertTrue("the name, ${read.name.width} wide, is whole", read.name.width > 150f)
    }
}
