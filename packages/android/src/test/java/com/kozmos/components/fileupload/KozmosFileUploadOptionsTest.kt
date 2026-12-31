package com.kozmos.components.fileupload

import android.content.Context
import android.content.ContextWrapper
import android.content.Intent
import android.net.Uri
import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import androidx.core.app.ActivityOptionsCompat
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.heardNodes
import com.kozmos.components.heardOn
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.readSemantics
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-425 and GAP-400: the files an app holds, the types, the names and the words React's FileUpload has and Compose's did not. */
class KozmosFileUploadOptionsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** The system's picker, answering each launch at once with [picks], and keeping what it was asked. */
    private class Picker(private vararg val picks: Uri) : ActivityResultRegistryOwner {
        val asked = mutableListOf<Any?>()
        override val activityResultRegistry = object : ActivityResultRegistry() {
            override fun <I, O> onLaunch(requestCode: Int, contract: ActivityResultContract<I, O>, input: I, options: ActivityOptionsCompat?) {
                asked += input
                if (contract is ActivityResultContracts.GetMultipleContents) dispatchResult(requestCode, picks.toList())
                else dispatchResult(requestCode, picks.first())
            }
        }
    }

    private fun file(name: String) = Uri.parse("file:///storage/emulated/0/Documents/$name")

    /** A file with its name and size: its provider is asked nothing, so no answer comes after its test. */
    private fun known(name: String) = KozmosFileUploadFile(file(name), name, 1024)

    @Composable private fun Part(picker: ActivityResultRegistryOwner = Picker(), content: @Composable () -> Unit) =
        CompositionLocalProvider(LocalActivityResultRegistryOwner provides picker) { KozmosMaterialTheme(content = content) }

    private fun drawn(dark: Boolean = false, content: @Composable () -> Unit): PartDrawing =
        paparazzi.drawPart(frames, dark, zoom = 1f) { CompositionLocalProvider(LocalActivityResultRegistryOwner provides Picker()) { content() } }

    private fun PartDrawing.words(text: String) = boxOf(tree.unmerged.first { it.texts == listOf(text) })
    private fun LiveSemantics.names() = read().unmerged.flatMap { it.texts }.filter { it.endsWith(".pdf") }
    private fun LiveSemantics.remove(name: String) = read().merged.single { it.description == "Remove file: $name" }.click!!()

    /** GAP-400: React's Change says which file it changes, once, and the preview how large it is. */
    @Test fun anImagesChangeIsNamedForItsFile() {
        val heard = paparazzi.heardNodes({ Part { KozmosFileUpload(preview = KozmosFileUploadPreview.Image, defaultFiles = listOf(known("Logo.png"))) {} } })
        val buttons = heard.filter { it.clicks }.map { heard.heardOn(it) }
        assertEquals("$heard", listOf(listOf("Change: Logo.png"), listOf("Remove file: Logo.png")), buttons)
        val theirs = paparazzi.heardNodes({ Part { KozmosFileUpload(preview = KozmosFileUploadPreview.Image, changeLabel = "Ändern", defaultFiles = listOf(known("Logo.png"))) {} } })
        assertEquals(listOf("Ändern: Logo.png"), theirs.heardOn(theirs.first { it.clicks }))
    }

    @Test fun anImagesSizeIsUnderItsName() {
        for (dark in listOf(false, true)) {
            var words = 0
            var muted = 0
            val part = drawn(dark) {
                words = KozmosThemeTokens.primitivesColorsForeground0.toArgb()
                muted = KozmosThemeTokens.primitivesColorsForeground400.toArgb()
                KozmosFileUpload(preview = KozmosFileUploadPreview.Image, previewAlt = "Our logo", defaultFiles = listOf(known("Logo.png"))) {}
            }
            val name = part.words("Logo.png")
            val size = part.words("1.0 KB")
            assertEquals("dark $dark: right under the name", name.bottom, size.top, 0.5f)
            assertEquals("dark $dark: from where it starts", name.left, size.left, 0.5f)
            assertEquals("dark $dark: the two in the picture's middle", part.boxOf(part.tree.unmerged.single { it.description == "Our logo" }).center.y, (name.top + size.bottom) / 2, 0.5f)
            fun style(text: String) = checkNotNull(part.tree.unmerged.first { it.texts == listOf(text) }.textLayout).layoutInput.style
            style("Logo.png").let { assertEquals("dark $dark", listOf<Any?>(14.sp, 20.sp, FontWeight.Medium, words), listOf(it.fontSize, it.lineHeight, it.fontWeight, it.color.toArgb())) }
            style("1.0 KB").let { assertEquals("dark $dark", listOf<Any?>(12.sp, 16.sp, muted), listOf(it.fontSize, it.lineHeight, it.color.toArgb())) }
        }
        // A provider that gives no size leaves the name alone.
        val unknown = drawn { KozmosFileUpload(preview = KozmosFileUploadPreview.Image, defaultFiles = listOf(KozmosFileUploadFile(file("Logo.png"), "Logo.png", null))) {} }
        assertEquals(listOf("Logo.png", "Change"), unknown.tree.unmerged.flatMap { it.texts })
    }

    @Test fun aDescriptionIsBetweenTheLabelAndThePart() {
        for (variant in KozmosFileUploadVariant.values()) {
            val part = drawn { KozmosFileUpload(label = "Plans", description = "One for each floor.", variant = variant, browseLabel = "Add", status = KozmosInputStatus.Error) {} }
            assertEquals("$variant: 6 under the label", 26f, part.words("One for each floor.").top, 0.5f)
            val trigger = part.boxOf(part.tree.merged.single { it.description == "Add: Plans" })
            assertEquals("$variant: 6 over the part as drawn", 52f, trigger.top, 0.5f)
        }
    }

    @Test fun theDropAreasSecondLineIsTheAppsWordsElseTheLimit() {
        fun said(content: @Composable () -> Unit) = drawn(content = content).tree.unmerged.flatMap { it.texts }
        assertEquals("a limit is not said unless asked, as it was", listOf("Tap to upload file"), said { KozmosFileUpload(maxSize = 2_097_152) {} })
        assertEquals(listOf("Tap to upload file", "Max 2.0 MB"), said { KozmosFileUpload(maxSize = 2_097_152, maxSizeLabel = ::kozmosFileUploadMaxSize) {} })
        assertEquals("no limit, no line", listOf("Tap to upload file"), said { KozmosFileUpload(maxSizeLabel = ::kozmosFileUploadMaxSize) {} })
        assertEquals("the app's words win", listOf("Tap to upload file", "PDF"), said { KozmosFileUpload(maxSize = 2_097_152, maxSizeLabel = ::kozmosFileUploadMaxSize, emptyDescription = "PDF") {} })
        assertEquals("the button has no room for one", listOf("Choose file"), said { KozmosFileUpload(variant = KozmosFileUploadVariant.Button, emptyDescription = "PDF") {} })
    }

    /** GAP-579: the line is drawn in the button, whose name hides it, so the button says it after its name. */
    @Test fun theDropAreaSaysItsSecondLine() {
        fun state(content: @Composable () -> Unit) = drawn(content = content).tree.merged.single { it.description?.startsWith("Add") == true }.stateDescription
        assertEquals("Max 2.0 MB", state { KozmosFileUpload(label = "Plans", browseLabel = "Add", maxSize = 2_097_152, maxSizeLabel = ::kozmosFileUploadMaxSize) {} })
        assertEquals("PDF", state { KozmosFileUpload(browseLabel = "Add", emptyDescription = "PDF", errorMessage = "Add a plan.", error = true) {} })
        assertEquals("nothing drawn, nothing said", null, state { KozmosFileUpload(browseLabel = "Add") {} })
        assertEquals("the button draws no line", null, state { KozmosFileUpload(browseLabel = "Add", variant = KozmosFileUploadVariant.Button, emptyDescription = "PDF") {} })
    }

    /** React's hint class: 4 under the words, 12 on a 20 line, muted; the disabled grey, disabled. */
    @Test fun theSecondLineIsDrawnAsReacts() {
        for (dark in listOf(false, true)) for (enabled in listOf(true, false)) {
            var ink = Color.Unspecified
            val part = drawn(dark) {
                ink = if (enabled) KozmosThemeTokens.primitivesColorsForeground400 else KozmosDisabled.Ink
                KozmosFileUpload(emptyDescription = "PDF or PNG", enabled = enabled) {}
            }
            val (words, line) = part.words("Tap to upload file") to part.words("PDF or PNG")
            assertEquals(4f, line.top - words.bottom, 0.5f)
            assertEquals(20f, line.height, 0.5f)
            assertEquals("in the middle", words.center.x, line.center.x, 1f)
            assertTrue("dark $dark, enabled $enabled", part.count(ink.toArgb(), line, tolerance = 3) > 10)
        }
    }

    @Test fun theFilesItStartsWithAreShownAsTheAppKnowsThem() {
        paparazzi.live(content = {
            Part { KozmosFileUpload(multiple = true, defaultFiles = listOf(KozmosFileUploadFile(file("1742"), "Ground.pdf", 2048), KozmosFileUploadFile(file("First.pdf")))) {} }
        }) {
            // Real time too: the second file's provider is asked on another thread.
            repeat(10) { Thread.sleep(10); frames(1) }
            assertEquals("a name and a size the app knows; else the address's own", listOf("Tap to upload file", "Ground.pdf", "2.0 KB", "First.pdf"), read().unmerged.flatMap { it.texts })
        }
        val told = mutableListOf<List<Uri>>()
        paparazzi.live(content = {
            Part { KozmosFileUpload(multiple = true, defaultFiles = listOf(known("a.pdf"), known("b.pdf")), onFilesChange = { told += it }) {} }
        }) {
            remove("a.pdf")
            frames(3)
            assertEquals("then they are the visitor's", listOf("b.pdf"), names())
            assertEquals(listOf(listOf(file("b.pdf"))), told)
        }
    }

    /** What the app holds is shown, and nothing else: a pick and a removal are told, as React's `value`. */
    @Test fun theAppsFilesAreShownAndChangesAreItsToMake() {
        var files by mutableStateOf(listOf(known("old.pdf")))
        val told = mutableListOf<List<Uri>>()
        paparazzi.live(content = { Part(Picker(file("new.pdf"))) { KozmosFileUpload(value = files, defaultFiles = listOf(known("not.pdf")), onFilesChange = { told += it }) {} } }) {
            assertEquals("not the ones to start with", listOf("old.pdf"), names())
            read().merged.single { it.description == "Tap to upload file" }.click!!()
            frames(3)
            assertEquals(listOf(listOf(file("new.pdf"))), told)
            assertEquals("until the app takes it", listOf("old.pdf"), names())
            files = told.last().map { known(checkNotNull(it.lastPathSegment)) }
            frames(3)
            assertEquals(listOf("new.pdf"), names())
            remove("new.pdf")
            frames(3)
            assertEquals(emptyList<Uri>(), told.last())
            assertEquals(listOf("new.pdf"), names())
            files = emptyList()
            frames(3)
            assertEquals("none held is none shown", emptyList<String>(), names())
        }
    }

    @Test fun thePickerOffersTheTypesNamed() {
        lateinit var context: Context
        paparazzi.readSemantics { context = LocalContext.current }
        fun asked(preview: KozmosFileUploadPreview, accept: List<String>?): Any? {
            val picker = Picker(file("a.pdf"))
            paparazzi.live(content = { Part(picker) { KozmosFileUpload(preview = preview, accept = accept) {} } }) {
                read().merged.single { it.description == "Tap to upload file" }.click!!()
                frames(2)
            }
            return picker.asked.single()
        }
        val (files, image) = KozmosFileUploadPreview.None to KozmosFileUploadPreview.Image
        assertEquals("as it was", listOf<Any?>("*/*", "image/*"), listOf(asked(files, null), asked(image, null)))
        assertEquals(listOf<Any?>("application/pdf", "image/png"), listOf(asked(files, listOf("application/pdf")), asked(image, listOf("image/png"))))
        assertEquals("several go beside it", "*/*", asked(files, listOf("application/pdf", "image/png")))
        fun types(types: List<String>) = listOf(PickOne(types), PickSeveral(types)).map {
            it.createIntent(context, "*/*").getStringArrayExtra(Intent.EXTRA_MIME_TYPES)
        }
        types(listOf("application/pdf", "image/png")).forEach { assertArrayEquals(arrayOf("application/pdf", "image/png"), it) }
        types(emptyList()).forEach { assertNull("nothing beside it, as it was", it) }
    }

    @Test fun theListTakesAName() {
        fun named(label: String?) = paparazzi.readSemantics {
            Part { KozmosFileUpload(defaultFiles = listOf(known("a.pdf")), listLabel = label) {} }
        }.unmerged.filter { it.description == "Selected files" }
        assertEquals(1, named("Selected files").size)
        assertEquals("no name of Kozmos's own, as it was", 0, named(null).size)
    }
}
