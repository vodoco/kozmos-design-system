// FileUpload.mdx's Compose snippet ("Implementation"), word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import android.net.Uri
import androidx.compose.runtime.Composable
import com.kozmos.components.fileupload.KozmosFileUpload

// One file of any type, picked with the system's picker: no drag and drop, no
// second file and no type or size limit. Its label is drawn over it and its
// helper text under it, as React's label and helperText; status, error and
// errorMessage take React's too. Picking a file hands you its Uri and uploads
// nothing; removing it hands you the same Uri. browseLabel and removeLabel
// are its words, "Tap to upload file" and "Remove file", said with the
// file's name, unless you pass your own.
@Composable
fun DocumentUpload(receive: (Uri) -> Unit, drop: (Uri) -> Unit) {
    KozmosFileUpload(
        onFileRemoved = drop,
        label = "Documents",
        helperText = "One PDF or image.",
        onFileSelected = receive
    )
}
