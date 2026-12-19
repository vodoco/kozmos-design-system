// FileUpload.mdx's SwiftUI snippet ("Implementation"), word for word below this comment:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// One file, from the system's importer, of the types allowedContentTypes
// names (any, unless it says otherwise): no drag and drop, no second file and
// no size limit. Its label is drawn over it and its helper text under it, as
// React's label and helperText; status, error and errorMessage take React's
// too. Picking a file hands you its URL and uploads nothing; removing it
// hands you the same URL. browseLabel and removeLabel are its words, "Tap to
// upload file" and "Remove file", said with the file's name, unless you pass
// your own.
struct DocumentUpload: View {
    let receive: (URL) -> Void
    let drop: (URL) -> Void

    var body: some View {
        KozmosFileUpload(
            onFileSelected: receive,
            onFileRemoved: drop,
            label: "Documents",
            helperText: "One PDF or image."
        )
    }
}
