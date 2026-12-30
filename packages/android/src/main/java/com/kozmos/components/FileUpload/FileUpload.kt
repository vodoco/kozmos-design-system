package com.kozmos.components.fileupload

import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions

import android.content.ContentResolver
import android.net.Uri
import android.provider.OpenableColumns
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalMinimumInteractiveComponentEnforcement
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.kozmos.components.fieldwrapper.KozmosFieldFrame
import com.kozmos.components.fieldwrapper.kozmosFieldLook
import com.kozmos.components.fieldwrapper.kozmosFieldModifier
import com.kozmos.components.fieldwrapper.kozmosFieldState
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.input.fieldEdge
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonSize
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.tokens.KozmosThemeTokens
import java.util.concurrent.atomic.AtomicInteger
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.iconbutton.KozmosIconButton
import androidx.compose.ui.tooling.preview.Preview
import com.kozmos.components.themeprovider.KozmosMaterialTheme

/** What FileUpload shows of the file it holds, as React's `preview` prop. */
enum class KozmosFileUploadPreview {
    /** The file's name, with a remove button. */
    None,

    /**
     * One image, shown once chosen as an avatar-sized thumbnail beside its
     * name, with Change and Remove (GAP-270). The picker offers images only.
     */
    Image
}

/**
 * What the visitor picks with, as React's FileUpload `variant` (GAP-274).
 */
enum class KozmosFileUploadVariant {
    /** The drop area, the default. */
    Dropzone,

    /**
     * A Button-sized trigger: the outline KozmosButton with the upload icon
     * and the browse label ("Choose file" unless the product passes its own,
     * such as "Add logo"), for a field with no room for a drop area. It opens
     * the same picker, offering what the drop area offers, and shows what was
     * chosen, or the image preview, as the drop area does.
     */
    Button
}

/** What the picker is asked for: images only with the image preview, as React's `accept`. */
internal fun fileUploadPickerInput(preview: KozmosFileUploadPreview): String =
    if (preview == KozmosFileUploadPreview.Image) "image/*" else "*/*"

/** React's refusal of a pick past `maxFiles`: "Select up to 3 files." (GAP-280). */
fun kozmosFileUploadTooManyFiles(maxFiles: Int): String =
    "Select up to $maxFiles ${if (maxFiles == 1) "file" else "files"}."

/** React's refusal of a file over `maxSize`: "plan.pdf exceeds 2.0 MB." (GAP-280). */
fun kozmosFileUploadTooLarge(fileName: String, maxSize: String): String = "$fileName exceeds $maxSize."

/** A size as React's FileUpload writes it: "0 B", "512 B", "2.0 KB", "10 MB". */
internal fun fileUploadFormatBytes(bytes: Long): String {
    if (bytes <= 0) return "0 B"
    val units = listOf("B", "KB", "MB", "GB")
    val exponent = minOf(
        kotlin.math.floor(kotlin.math.ln(bytes.toDouble()) / kotlin.math.ln(1024.0)).toInt(),
        units.size - 1
    )
    val value = bytes / Math.pow(1024.0, exponent.toDouble())
    val digits = if (value >= 10 || exponent == 0) 0 else 1
    return String.format(java.util.Locale.ROOT, "%.${digits}f", value) + " " + units[exponent]
}

/**
 * How many files a pick may hold: one for an image preview, [maxFiles], or
 * with neither, any number with [multiple] and one without, as React's.
 */
internal fun fileUploadMaxFiles(preview: KozmosFileUploadPreview, maxFiles: Int?, multiple: Boolean?): Int =
    if (preview == KozmosFileUploadPreview.Image) 1 else maxFiles ?: if (multiple == true) Int.MAX_VALUE else 1

/** Whether the picker takes several files: [multiple] when given, else when the count allows. */
internal fun fileUploadPicksSeveral(preview: KozmosFileUploadPreview, maxFiles: Int?, multiple: Boolean?): Boolean =
    preview != KozmosFileUploadPreview.Image && (multiple ?: (fileUploadMaxFiles(preview, maxFiles, multiple) > 1))

/** A picked file as the refusal reads it: its name and its size in bytes, either unknown. */
internal data class FileUploadPicked(val name: String, val size: Long?)

/**
 * A file held: its URI, the name shown for it, and its size in bytes, null
 * until the provider gives it, or where it gives none.
 */
internal data class KozmosFileUploadHeldFile(val uri: Uri, val name: String, val size: Long? = null)

/**
 * The files a FileUpload starts holding, for the tests and the snapshots: a
 * picked file comes only from the system's picker. React's `defaultFiles`
 * reaches the natives with the prop-parity batch; this is no API.
 */
internal val LocalKozmosFileUploadHeldAtStart = staticCompositionLocalOf<List<KozmosFileUploadHeldFile>> { emptyList() }

/**
 * Why a pick is turned away, or null: past the count first, then the first
 * file over [maxSize], as React checks them. A size that cannot be read
 * refuses nothing.
 */
internal fun fileUploadRefusal(
    picked: List<FileUploadPicked>,
    maxFiles: Int,
    maxSize: Long?,
    tooManyFilesLabel: (Int) -> String,
    tooLargeLabel: (String, String) -> String
): String? {
    if (picked.size > maxFiles) return tooManyFilesLabel(maxFiles)
    if (maxSize != null) {
        picked.firstOrNull { (it.size ?: 0L) > maxSize }?.let {
            return tooLargeLabel(it.name, fileUploadFormatBytes(maxSize))
        }
    }
    return null
}

/**
 * The part's status (GAP-376): error while a pick is refused, or with the
 * [error] flag or [errorMessage] words, as React's; else [status].
 */
internal fun fileUploadStatus(
    refusal: String?,
    error: Boolean,
    errorMessage: String?,
    status: KozmosInputStatus
): KozmosInputStatus =
    if (!refusal.isNullOrBlank() || error || !errorMessage.isNullOrBlank()) KozmosInputStatus.Error else status

/**
 * What is said under the part: a refused pick first, as React's internal
 * error wins over its `error`, then the product's [errorMessage], then its
 * [helperText]. Null when none says anything.
 */
internal fun fileUploadMessage(refusal: String?, errorMessage: String?, helperText: String?): String? =
    listOf(refusal, errorMessage, helperText).firstOrNull { !it.isNullOrBlank() }

/**
 * A remove button's spoken name, as React's `${removeLabel}: ${file.name}`:
 * the word alone for a file the provider gave no name and no segment.
 */
internal fun fileUploadRemoveName(removeLabel: String, fileName: String): String =
    if (fileName.isBlank()) removeLabel else "$removeLabel: $fileName"

/** The drop area's and the button's spoken name, as React's `aria-label`. */
internal fun fileUploadTriggerName(words: String, label: String?): String =
    if (label.isNullOrBlank()) words else "$words: $label"

/** The words that open the picker: the product's own, or each form's own default. */
internal fun fileUploadBrowseLabel(browseLabel: String?, variant: KozmosFileUploadVariant): String =
    browseLabel ?: if (variant == KozmosFileUploadVariant.Button) "Choose file" else "Tap to upload file"

/**
 * A file picker: a drop area, or the outline Button with
 * [KozmosFileUploadVariant.Button], and the files held.
 *
 * [label] is drawn over the part and [helperText] under it, as React's are.
 * [status] edges the drop area, the button and the image preview in the
 * status's colour, danger/600, alert/800 or success/800, as React's recipe
 * does, and draws the label and the message in the status's text role
 * (GAP-376, decision 255). [error], a flag, or an [errorMessage] that says
 * something put it in error, as React's `error` does, and the words take the
 * helper text's place; a refused pick (GAP-280) is said there first, in
 * error. TalkBack is given the drop area and the button each as one button,
 * as React's: named the browse words and the label, "Tap to upload file:
 * Signed plan", as React's `aria-label`, or with no label the browse words,
 * with its click and, in error, its error. In an image preview the error is
 * said on Change.
 *
 * The drop area or the button stays once files are held, edged in the
 * status and saying its error, with the files listed 12 under it, 8 apart,
 * each a row with its icon, its name, its size once the provider gives it,
 * and its remove button, as React's list is; only an image preview takes the
 * drop area's place, as React's does, with Change in it.
 *
 * The caller's [modifier] sizes the outermost layout, as Input's does: the
 * column of the label, the drop area or the button, the files held and the
 * message. The drop area or the button is laid out in the column's
 * constraints less the lines', so with no label, no message and no file
 * held the modifier sizes it: the drop area fills the width and is at
 * least 144 tall, as React's `min-h-36`, taller when its words wrap, and the
 * button is as wide as its words unless the modifier gives it a width. Its semantics, a name or a test tag, are the
 * drop area's or the button's, the node TalkBack focuses, or the image
 * preview's row once it shows an image, as they always were; a caller's
 * name is said in place of the browse words and the label.
 */
@Composable
fun KozmosFileUpload(
    modifier: Modifier = Modifier,
    /**
     * The words that open the picker, as React's `browseLabel`: "Tap to
     * upload file" on the drop area, "Choose file" on
     * [KozmosFileUploadVariant.Button]; a product passes its own, such as
     * "Add logo", or its translation.
     */
    browseLabel: String? = null,
    /**
     * The remove buttons' word, said with the file's name, "Remove file:
     * plan.pdf", as React's `${removeLabel}: ${file.name}`: "Remove file" by
     * default, as React's; a product that translates passes its own
     * ("Entfernen: plan.pdf").
     */
    removeLabel: String = "Remove file",
    /** [KozmosFileUploadPreview.Image] shows the chosen image; see there. */
    preview: KozmosFileUploadPreview = KozmosFileUploadPreview.None,
    /**
     * The Change button's words in an image preview, "Change" by default; it
     * opens the picker again.
     */
    changeLabel: String = "Change",
    /** The thumbnail's content description; the file's name by default. */
    previewAlt: String? = null,
    /**
     * Told the file the visitor removed, as React's `onFilesChange` is told
     * the files left. The new parameters come before [onFileSelected], so a
     * trailing lambda is still [onFileSelected].
     */
    onFileRemoved: ((Uri) -> Unit)? = null,
    /**
     * [KozmosFileUploadVariant.Button] is the button form (GAP-274); the drop
     * area is the default. Before [onFileSelected], so a trailing lambda is
     * still [onFileSelected].
     */
    variant: KozmosFileUploadVariant = KozmosFileUploadVariant.Dropzone,
    /**
     * The largest file, in bytes, as React's `maxSize` (GAP-280): a larger
     * one is turned away with [tooLargeLabel], the files held staying.
     */
    maxSize: Long? = null,
    /**
     * How many files one pick may hold, as React's `maxFiles`: more are
     * turned away with [tooManyFilesLabel]. One by default, any number with
     * [multiple].
     */
    maxFiles: Int? = null,
    /**
     * Whether the picker takes several files, as React's `multiple`; unset,
     * it does when [maxFiles] is over 1. Each file held is listed with its
     * own remove button.
     */
    multiple: Boolean? = null,
    /** The refusal of a pick past [maxFiles], given the count; React's English by default. */
    tooManyFilesLabel: (Int) -> String = ::kozmosFileUploadTooManyFiles,
    /**
     * The refusal of a file over [maxSize], given its name and the limit as
     * written ("2.0 MB"); React's English by default.
     */
    tooLargeLabel: (String, String) -> String = ::kozmosFileUploadTooLarge,
    /** Drawn over the part, as React's `label`. */
    label: String? = null,
    /** Said under the part in its status, as React's `helperText`. */
    helperText: String? = null,
    /** The part's status, as React's `status` (GAP-376). */
    status: KozmosInputStatus = KozmosInputStatus.Default,
    /** In error with no words, as React's `error` flag. */
    error: Boolean = false,
    /** Why the part is in error, as React's `error` words. */
    errorMessage: String? = null,
    /** Told the files held after each pick or removal, as React's `onFilesChange`. */
    onFilesChange: ((List<Uri>) -> Unit)? = null,
    /**
     * Not enabled, as React's `disabled` (GAP-425): grey (decision 301), no
     * file is picked, changed or removed, and TalkBack says it is disabled.
     * Before [onFileSelected], as the ones above.
     */
    enabled: Boolean = true,
    onFileSelected: (Uri) -> Unit
) {
    val words = fileUploadBrowseLabel(browseLabel, variant)
    // The files held, each with the name and the size shown for it.
    val heldAtStart = LocalKozmosFileUploadHeldAtStart.current
    var held by remember { mutableStateOf(heldAtStart) }
    // Why the last pick was turned away, said under the part as React's
    // field error is (GAP-280).
    var refusal by remember { mutableStateOf<String?>(null) }
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    // Which pick, or removal, is the latest: a name that arrives for an
    // earlier one is dropped.
    val latest = remember { AtomicInteger() }
    val countLimit = fileUploadMaxFiles(preview, maxFiles, multiple)

    // [read]: each file's name and size, where the provider has been asked
    // for them already, to check a limit: it is not asked again.
    val hold: (List<Uri>, List<Pair<String?, Long?>>?) -> Unit = hold@{ uris, read ->
        // The file's own name, as React shows a File's name. The URI's last
        // segment shows until it arrives, and stays where the provider
        // gives none: for a document provider's URI it is the document's
        // ID, not its name. It was all this showed until 2026-10-20. With
        // neither, nothing, as React shows a nameless File: the fixed
        // English "Selected File" it fell back to is gone.
        val pick = latest.incrementAndGet()
        refusal = null
        held = uris.mapIndexed { index, uri ->
            val (name, size) = read?.getOrNull(index) ?: (null to null)
            KozmosFileUploadHeldFile(uri, name ?: uri.lastPathSegment.orEmpty(), size)
        }
        onFilesChange?.invoke(uris)
        onFileSelected(uris.first())
        if (read != null) return@hold
        val resolver = context.contentResolver
        // Asked off the main thread: a provider may answer over the network.
        // The size, as React's row says a File's, comes with the name.
        uris.forEach { uri ->
            scope.launch {
                val (name, size) = withContext(Dispatchers.IO) { metadataOf(resolver, uri) }
                if ((name != null || size != null) && latest.get() == pick) {
                    held = held.map { if (it.uri == uri) it.copy(name = name ?: it.name, size = size) else it }
                }
            }
        }
    }

    val receive: (List<Uri>) -> Unit = receive@{ uris ->
        // A picker still open when the field was disabled brings nothing.
        if (uris.isEmpty() || !enabled) return@receive
        if (uris.size > countLimit) {
            refusal = tooManyFilesLabel(countLimit)
            return@receive
        }
        if (maxSize == null) {
            hold(uris, null)
            return@receive
        }
        // The sizes, and the names a refusal says, from the provider, off
        // the main thread, before a file over the size is held.
        val resolver = context.contentResolver
        val pick = latest.incrementAndGet()
        scope.launch {
            val read = withContext(Dispatchers.IO) { uris.map { uri -> metadataOf(resolver, uri) } }
            if (latest.get() != pick) return@launch
            val picked = uris.zip(read) { uri, (name, size) -> FileUploadPicked(name ?: uri.lastPathSegment.orEmpty(), size) }
            val reason = fileUploadRefusal(picked, countLimit, maxSize, tooManyFilesLabel, tooLargeLabel)
            // Held with what was read: the provider is asked once a file.
            if (reason != null) refusal = reason else hold(uris, read)
        }
    }

    val launcher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.GetContent()
    ) { uri: Uri? -> uri?.let { receive(listOf(it)) } }
    val severalLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.GetMultipleContents()
    ) { uris: List<Uri> -> receive(uris) }
    val picksSeveral = fileUploadPicksSeveral(preview, maxFiles, multiple)

    // Neither runs disabled: Compose 1.6 leaves the click in a disabled
    // node's semantics.
    val removeFile: (Uri) -> Unit = removeFile@{ removed ->
        if (!enabled) return@removeFile
        latest.incrementAndGet()
        held = held.filterNot { it.uri == removed }
        refusal = null
        onFilesChange?.invoke(held.map { it.uri })
        onFileRemoved?.invoke(removed)
    }
    val pickerInput = fileUploadPickerInput(preview)
    val openPicker: () -> Unit = openPicker@{
        if (!enabled) return@openPicker
        if (picksSeveral) severalLauncher.launch(pickerInput) else launcher.launch(pickerInput)
    }

    val resolvedStatus = fileUploadStatus(refusal, error, errorMessage, status)
    val message = fileUploadMessage(refusal, errorMessage, helperText)
    val listed = preview != KozmosFileUploadPreview.Image && held.isNotEmpty()
    // The label, the files held and the message are spaced from the button
    // as drawn, as React's: its touch target reaches past its edge.
    val showsButton = variant == KozmosFileUploadVariant.Button && !(preview == KozmosFileUploadPreview.Image && held.isNotEmpty())
    val partInset = if (showsButton) fileUploadButtonTouchSlack() else 0.dp
    // The label over the part, the files held and the message under it, a
    // refused pick said there, in error (GAP-280). The frame is the caller's
    // modifier's, and the same layout as files come and go, so the drop area
    // or the button keeps its focus after a pick.
    val parts = modifier.kozmosFieldModifier()
    KozmosFieldFrame(
        label = label,
        message = message,
        status = resolvedStatus,
        modifier = parts.frame,
        partInset = partInset,
        below = if (listed) {
            {
                // Each file held, with its own remove button (GAP-280), as
                // React's list: 12 under the part as drawn, the frame's 6 and
                // the rest, and 8 apart (`FILE_UPLOAD_LIST_CLASS`).
                Column(
                    modifier = Modifier.padding(top = KozmosDimensions.primitivesLayoutSpacing150 - KozmosDimensions.primitivesLayoutSpacing75),
                    verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
                ) {
                    held.forEach { file ->
                        FileUploadRow(Modifier, file, removeLabel, enabled) { removeFile(file.uri) }
                    }
                }
            }
        } else {
            null
        }
    ) {
        FileUploadBody(
            held = held,
            preview = preview,
            variant = variant,
            words = words,
            label = label,
            status = resolvedStatus,
            errorWords = message.takeIf { resolvedStatus == KozmosInputStatus.Error },
            removeLabel = removeLabel,
            changeLabel = changeLabel,
            previewAlt = previewAlt,
            openPicker = openPicker,
            removeFile = removeFile,
            callerSemantics = parts.semantics,
            enabled = enabled
        )
    }
}

/**
 * How far the Button's touch target, Material's 48dp, reaches past its 44dp
 * edge above and below; none where a product turns the target off.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
@ReadOnlyComposable
private fun fileUploadButtonTouchSlack(): Dp =
    if (LocalMinimumInteractiveComponentEnforcement.current) (48.dp - 44.dp) / 2 else 0.dp

/** The image preview, once it holds an image; else the drop area or the button. */
@Composable
private fun FileUploadBody(
    held: List<KozmosFileUploadHeldFile>,
    preview: KozmosFileUploadPreview,
    variant: KozmosFileUploadVariant,
    words: String,
    label: String?,
    status: KozmosInputStatus,
    errorWords: String?,
    removeLabel: String,
    changeLabel: String,
    previewAlt: String?,
    openPicker: () -> Unit,
    removeFile: (Uri) -> Unit,
    callerSemantics: Modifier,
    enabled: Boolean
) {
    val first = held.firstOrNull()
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    val statusEdge = status.fieldEdge
    val inError = status == KozmosInputStatus.Error
    // In error, said on Change (GAP-236, GAP-376).
    val said = Modifier.semantics {
        kozmosFieldState(readOnly = false, readOnlyLabel = "", inError = inError, errorMessage = errorWords)
    }
    // The drop area and the button are each one node to TalkBack, as React's
    // <button>: named the browse words and the label, as its `aria-label`,
    // or the browse words alone, a button, its click, and in error its error
    // (GAP-236, GAP-376). What is drawn in it is not said again. Not a
    // description over the drawn words: Compose 1.6 leaves a merging node's
    // description and role out of its own info once it has children and
    // gives each to TalkBack as a node of its own.
    // A caller's name or test tag is the trigger's, outermost, as it was.
    val trigger = callerSemantics.clearAndSetSemantics {
        contentDescription = fileUploadTriggerName(words, label)
        role = Role.Button
        if (enabled) onClick { openPicker(); true } else disabled()
        kozmosFieldState(readOnly = false, readOnlyLabel = "", inError = inError, errorMessage = errorWords)
    }
    if (preview == KozmosFileUploadPreview.Image && first != null) {
        val shown = first.uri
        val fileName = first.name
        val remove = { removeFile(shown) }
        Row(
            modifier = callerSemantics
                .fillMaxWidth()
                .padding(KozmosDimensions.primitivesLayoutSpacing100)
                // In a status, edged in the status's colour, as React's
                // preview row.
                .border(1.dp, statusEdge ?: KozmosThemeTokens.primitivesColorsBackground300, shape)
                .padding(KozmosDimensions.primitivesLayoutSpacing150),
            verticalAlignment = Alignment.CenterVertically
        ) {
            // Avatar-sized and round, as KozmosAvatar: the muted fill shows
            // until the image has drawn over it.
            Box(
                modifier = Modifier
                    .size(KozmosDimensions.primitivesLayoutSizing500)
                    .clip(CircleShape)
                    .background(KozmosThemeTokens.primitivesColorsBackground300)
            ) {
                AsyncImage(
                    model = shown,
                    contentDescription = previewAlt ?: fileName,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.matchParentSize()
                )
            }
            Spacer(modifier = Modifier.width(KozmosDimensions.primitivesLayoutSpacing150))
            Text(
                text = fileName,
                modifier = Modifier.weight(1f),
                style = MaterialTheme.typography.bodyMedium,
                color = KozmosInk.Default,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            Spacer(modifier = Modifier.width(KozmosDimensions.primitivesLayoutSpacing100))
            KozmosButton(
                onClick = openPicker,
                modifier = said,
                variant = KozmosButtonVariant.Outline,
                size = KozmosButtonSize.Sm,
                enabled = enabled
            ) {
                Text(changeLabel)
            }
            // Pointr's x-close at 16 in the ghost icon button, as the web's
            // remove (decision 253).
            KozmosIconButton(KozmosPointrIcons.XClose, onClick = remove, enabled = enabled, contentDescription = fileUploadRemoveName(removeLabel, fileName))
        }
    } else if (variant == KozmosFileUploadVariant.Button) {
        // In place of the drop area: the outline Button, opening the same
        // picker for the same files (GAP-274). In a status its own outline
        // is the status's colour, as React's `border-destructive` swaps it:
        // one edge, the 44dp button's, never a second round its 48dp target.
        KozmosButton(
            onClick = openPicker,
            modifier = trigger,
            variant = KozmosButtonVariant.Outline,
            enabled = enabled,
            outlineEdge = statusEdge
        ) {
            // Pointr's upload-01 at 16, as React's `Upload01`
            // (`FILE_UPLOAD_BUTTON_ICON_CLASS`).
            Icon(
                KozmosPointrIcons.Upload01,
                contentDescription = null,
                modifier = Modifier.size(KozmosDimensions.primitivesLayoutSizing200)
            )
            // The Button's own row spaces the icon 8 from the words.
            Text(words)
        }
    } else {
        // React's drop area (`fileUploadDropzoneClass`): at least 144 tall
        // (`min-h-36`), rounded the container radius (`rounded-container`),
        // filled background/0 (`bg-background`), and padded 16 across and
        // 24 down (`px-4 py-6`) inside its 1 wide edge, as React's
        // border-box sizing places its words.
        val area = RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer)
        // A field's colours, as every other field's: grey when disabled, with
        // the edge it had.
        val look = kozmosFieldLook(enabled = enabled, status = status)
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 144.dp)
                .clip(area)
                .background(look.fill)
                // Dashed, as React's `border border-dashed border-input`: 1
                // wide, in dashes of 5 with gaps of 5, as SwiftUI's. In a
                // status, the status's colour (GAP-376).
                .dashedEdge(look.edge, KozmosDimensions.semanticsRadiusContainer)
                .clickable(enabled = enabled, onClick = openPicker)
                .then(trigger)
                .padding(
                    horizontal = KozmosDimensions.primitivesLayoutSpacing200 + 1.dp,
                    vertical = KozmosDimensions.primitivesLayoutSpacing300 + 1.dp
                ),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            // Pointr's upload-01 at 28, as React's `Upload01`
            // (`FILE_UPLOAD_DROPZONE_ICON_CLASS`, h-7 w-7), muted, and 12
            // above the words (`mb-3`).
            Icon(
                KozmosPointrIcons.Upload01,
                contentDescription = null,
                modifier = Modifier.size(28.dp),
                tint = look.mark
            )
            Spacer(modifier = Modifier.height(KozmosDimensions.primitivesLayoutSpacing150))
            // The browse action, as React's `FILE_UPLOAD_DROPZONE_BROWSE_CLASS`
            // in its `text-sm` words: 14 on a 20 line, semibold, foreground/0.
            Text(
                text = words,
                style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                color = look.words,
                textAlign = TextAlign.Center
            )
        }
    }
}

/**
 * The drop area's edge: a rounded rectangle [radius] round, stroked 1 wide
 * inside the box, as a CSS border is, in dashes of 5 with gaps of 5.
 */
private fun Modifier.dashedEdge(color: Color, radius: Dp): Modifier = drawBehind {
    val width = 1.dp.toPx()
    val dash = 5.dp.toPx()
    drawRoundRect(
        color = color,
        topLeft = Offset(width / 2, width / 2),
        size = Size(size.width - width, size.height - width),
        cornerRadius = CornerRadius(radius.toPx() - width / 2),
        style = Stroke(width = width, pathEffect = PathEffect.dashPathEffect(floatArrayOf(dash, dash)))
    )
}

/**
 * One file held, as React's row (`FILE_UPLOAD_ITEM_CLASS`): at least 44
 * tall, edged 1 in the container border on the card, at the container
 * radius, 12 in from its sides and 8 from its top and bottom inside the
 * edge, its children 12 apart: the 20 icon, the name over its size, and the
 * remove button.
 */
@Composable
private fun FileUploadRow(modifier: Modifier, file: KozmosFileUploadHeldFile, removeLabel: String, enabled: Boolean, remove: () -> Unit) {
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer)
    Row(
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = 44.dp)
            .background(KozmosThemeTokens.primitivesColorsBackground0, shape)
            .border(1.dp, KozmosThemeTokens.semanticsBorderSubtle, shape)
            // Inside the edge, as CSS pads inside its border.
            .padding(1.dp)
            .padding(horizontal = KozmosDimensions.primitivesLayoutSpacing150, vertical = KozmosDimensions.primitivesLayoutSpacing100),
        horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing150),
        verticalAlignment = Alignment.CenterVertically
    ) {
        // Pointr's file-01, as React's row draws `File01`; an icon on a
        // surface: theme/600 (decision 59), 20 as React's.
        Icon(
            KozmosPointrIcons.File01,
            contentDescription = null,
            tint = KozmosThemeTokens.primitivesColorsTheme600,
            modifier = Modifier.size(20.dp)
        )
        // The name on one line, cut short at its end as React's `truncate`,
        // and its size under it, muted, as React's
        // (`FILE_UPLOAD_FILE_NAME_CLASS`, `FILE_UPLOAD_FILE_SIZE_CLASS`).
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = file.name,
                style = MaterialTheme.typography.bodyMedium,
                fontWeight = FontWeight.Medium,
                color = KozmosInk.Default,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            if (file.size != null) {
                Text(
                    text = fileUploadFormatBytes(file.size),
                    style = MaterialTheme.typography.bodySmall,
                    color = KozmosThemeTokens.primitivesColorsForeground400
                )
            }
        }
        // Pointr's x-close at 16 in the ghost icon button, as the web's
        // remove (decision 253).
        KozmosIconButton(KozmosPointrIcons.XClose, onClick = remove, enabled = enabled, contentDescription = fileUploadRemoveName(removeLabel, file.name))
    }
}

/**
 * The name and the size, in bytes, the provider that holds a picked file
 * gives it (`OpenableColumns.DISPLAY_NAME` and `SIZE`), each null where it
 * gives none, for any URI not a content URI, and for a provider that fails.
 */
private fun metadataOf(resolver: ContentResolver, uri: Uri): Pair<String?, Long?> {
    if (uri.scheme != ContentResolver.SCHEME_CONTENT) return null to null
    return runCatching {
        resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null)?.use { cursor ->
            if (!cursor.moveToFirst()) return@use null to null
            val nameColumn = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
            val sizeColumn = cursor.getColumnIndex(OpenableColumns.SIZE)
            val name = if (nameColumn >= 0) cursor.getString(nameColumn)?.takeIf { it.isNotBlank() } else null
            val size = if (sizeColumn >= 0 && !cursor.isNull(sizeColumn)) cursor.getLong(sizeColumn) else null
            name to size
        }
    }.getOrNull() ?: (null to null)
}

@Preview(name = "Each status", widthDp = 360, heightDp = 900)
@Composable
private fun KozmosFileUploadStatusPreview() = KozmosMaterialTheme {
    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(20.dp)) {
        for (status in KozmosInputStatus.entries) {
            KozmosFileUpload(label = "Client logo", helperText = "PNG or SVG, up to 2 MB.", status = status) {}
        }
    }
}
