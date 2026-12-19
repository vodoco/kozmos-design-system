import SwiftUI
import Figma

struct KozmosFileUploadConnect: FigmaConnect {
    let component = KozmosFileUpload.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=444-12724"

    @FigmaString("Label Text")
    var label: String = "Upload"

    @FigmaString("Helper Text")
    var helperText: String = "PNG, JPG or PDF, up to 8 MB."

    @FigmaBoolean("Show Helper Text")
    var showHelperText: Bool = true

    // GAP-376: the part's status, as React's `status`.
    @FigmaEnum(
        "Status",
        mapping: [
            "Default": KozmosInputStatus.`default`,
            "Error": KozmosInputStatus.error,
            "Warning": KozmosInputStatus.warning,
            "Success": KozmosInputStatus.success
        ]
    )
    var status: KozmosInputStatus = .default

    var body: some View {
        KozmosFileUpload(onFileSelected: { _ in }, label: self.label, helperText: self.showHelperText ? self.helperText : nil, status: self.status)
    }
}

// Content=Preview: one image, shown with Change and Remove (GAP-270).
struct KozmosFileUploadPreviewConnect: FigmaConnect {
    let component = KozmosFileUpload.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=444-12724"
    var variant = ["Content": "Preview"]

    @FigmaString("Change Text")
    var changeLabel: String = "Change"

    @FigmaString("Label Text")
    var label: String = "Upload"

    @FigmaString("Helper Text")
    var helperText: String = "PNG, JPG or PDF, up to 8 MB."

    @FigmaBoolean("Show Helper Text")
    var showHelperText: Bool = true

    // GAP-376: the part's status, as React's `status`.
    @FigmaEnum(
        "Status",
        mapping: [
            "Default": KozmosInputStatus.`default`,
            "Error": KozmosInputStatus.error,
            "Warning": KozmosInputStatus.warning,
            "Success": KozmosInputStatus.success
        ]
    )
    var status: KozmosInputStatus = .default

    var body: some View {
        KozmosFileUpload(onFileSelected: { _ in }, preview: .image, changeLabel: self.changeLabel,
                         label: self.label, helperText: self.showHelperText ? self.helperText : nil, status: self.status)
    }
}

// Content=Button: an outline Button-sized trigger in place of the drop area,
// its words Browse Text (GAP-274).
struct KozmosFileUploadButtonConnect: FigmaConnect {
    let component = KozmosFileUpload.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=444-12724"
    var variant = ["Content": "Button"]

    @FigmaString("Browse Text")
    var browseLabel: String = "Choose file"

    @FigmaString("Label Text")
    var label: String = "Upload"

    @FigmaString("Helper Text")
    var helperText: String = "PNG, JPG or PDF, up to 8 MB."

    @FigmaBoolean("Show Helper Text")
    var showHelperText: Bool = true

    // GAP-376: the part's status, as React's `status`.
    @FigmaEnum(
        "Status",
        mapping: [
            "Default": KozmosInputStatus.`default`,
            "Error": KozmosInputStatus.error,
            "Warning": KozmosInputStatus.warning,
            "Success": KozmosInputStatus.success
        ]
    )
    var status: KozmosInputStatus = .default

    var body: some View {
        KozmosFileUpload(onFileSelected: { _ in }, browseLabel: self.browseLabel, variant: .button,
                         label: self.label, helperText: self.showHelperText ? self.helperText : nil, status: self.status)
    }
}
