import ImageIO
import SwiftUI
import UniformTypeIdentifiers

/// What FileUpload shows of the file it holds, as React's `preview` prop.
public enum KozmosFileUploadPreview: Equatable {
    /// The file's name, with a remove button.
    case none
    /// One image, shown once chosen as an avatar-sized thumbnail beside its
    /// name, with Change and Remove (GAP-270).
    case image
}

/// What the visitor picks with, as React's `variant` prop (GAP-274).
public enum KozmosFileUploadVariant: Equatable, Sendable, CaseIterable {
    /// The dashed drop area, as it always was.
    case dropzone
    /// A Button-sized trigger: the outline KozmosButton with the upload icon
    /// and the browse label, for a field with no room for a drop area, such
    /// as a client's logo beside its name.
    case button
}

/// A file an app gives FileUpload to hold, as React's `File` in `value` and
/// `defaultFiles` (GAP-425): one uploaded before, say, whose name and size the
/// app knows and its `url` does not tell. Without a `name`, the URL's last
/// part is shown; without a `size`, in bytes, a file's own, and none where it
/// cannot be read.
public struct KozmosFileUploadFile: Hashable, Sendable {
    public var url: URL
    public var name: String?
    public var size: Int64?

    public init(url: URL, name: String? = nil, size: Int64? = nil) {
        self.url = url
        self.name = name
        self.size = size
    }
}

/// The files held are the visitor's picks, from `defaultFiles` on, or, with
/// `value`, the app's, as React's two are (GAP-425).
public struct KozmosFileUpload: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.kozmosAnalytics) private var trackEvent
    @State private var isImporting = false
    @State private var picked: [KozmosFileUploadFile]
    /// Each held file's size in bytes, read as it is picked, or once it is
    /// shown where the app gives none; none where it cannot be read.
    @State private var sizes: [URL: Int64] = [:]
    /// Why the last pick was turned away, as React's field error says it.
    @State private var refusal: String?
    @State private var image: CGImage?
    /// The files held: the app's, else the visitor's.
    private var held: [KozmosFileUploadFile] { value ?? picked }
    /// The first file held, the one an image preview shows.
    private var file: KozmosFileUploadFile? { held.first }
    let allowedContentTypes: [UTType]
    let browseLabel: String
    let removeLabel: String
    let variant: KozmosFileUploadVariant
    let preview: KozmosFileUploadPreview
    let changeLabel: String
    let previewAlt: String?
    var onFileSelected: ((URL) -> Void)?
    var onFileRemoved: ((URL) -> Void)?
    /// How many files one pick may hold, as React's `maxFiles`.
    let maxFiles: Int?
    /// The largest file, in bytes, as React's `maxSize`.
    let maxSize: Int64?
    /// Whether the importer takes several files, as React's `multiple`.
    let multiple: Bool?
    let tooManyFilesLabel: (Int) -> String
    let tooLargeLabel: (String, String) -> String
    var onFilesChange: (([URL]) -> Void)?
    /// Drawn over the part, as React's `label`.
    let label: String?
    /// Said under the part in its status, as React's `helperText`.
    let helperText: String?
    /// The part's status, as React's `status` (GAP-376).
    let status: KozmosInputStatus
    /// In error with no words, as React's `error` flag.
    let error: Bool
    /// Why the part is in error, as React's `error` words.
    let errorMessage: String?
    /// Words between the label and the part (GAP-425): grey whatever the
    /// part's status, and read by VoiceOver before it.
    let description: String?
    let emptyDescription: String?
    let maxSizeLabel: ((String) -> String)?
    /// The files held, by the app.
    let value: [KozmosFileUploadFile]?
    let listLabel: String?

    /// `onFileRemoved` is told the file the visitor removed, as React's
    /// `onFilesChange` is told the files left. `browseLabel` is the drop
    /// area's words, "Tap to upload file" by default, as React's
    /// `browseLabel`, and `removeLabel` the remove buttons' word, said with
    /// the file's name, "Remove file: plan.pdf", as React's
    /// `${removeLabel}: ${file.name}`: "Remove file" by default, as React's;
    /// a product that translates passes its own ("Entfernen: plan.pdf").
    ///
    /// The labels are last so that a lone trailing closure is still
    /// `onFileSelected` in every language mode: with the two callbacks last,
    /// Swift 5's backward matching gave it to `onFileRemoved`.
    ///
    /// `preview: .image` holds one image: the importer offers images unless
    /// `allowedContentTypes` names others, and the chosen one shows as an
    /// avatar-sized thumbnail, its accessibility label `previewAlt` (the
    /// file's name unless you pass one), with a `changeLabel` button,
    /// "Change" by default, that opens the importer again, and the remove
    /// button.
    ///
    /// `maxSize`, in bytes, and `maxFiles` limit a pick as React's do
    /// (GAP-280): a file over the size, or a pick past the count, is turned
    /// away, the files held stay, and the refusal is said under the part, in
    /// `tooLargeLabel` (given the file's name and the limit as written, "2.0
    /// MB") or `tooManyFilesLabel` (given the count), React's English by
    /// default. `multiple` lets the importer take several files; unset, it
    /// does when `maxFiles` is over 1. Each file chosen is listed with its
    /// size and its own remove button, as React's row is; `onFilesChange` is
    /// told the files held after each pick or removal, and `onFileSelected`
    /// the first file of a pick, as React's `onFileSelect`. An image preview
    /// holds one image.
    ///
    /// `emptyDescription` is a second line in the drop area, under its words,
    /// "PDF, up to 10 MB", as React's; with none, `maxSizeLabel` writes
    /// `maxSize` there, given it as written: `defaultMaxSizeLabel` is React's
    /// words, "Max 2.0 MB". Neither is given by default, and there is no line.
    /// It is drawn and not said, and the button draws none, as React's.
    ///
    /// `value` is the files held, by the app: what the visitor picks or
    /// removes is told to `onFilesChange`, and shown once the app passes it
    /// back. With none, the part holds them itself, `defaultFiles` to start
    /// with. `listLabel` names their list to VoiceOver, "Selected files", as
    /// React's.
    ///
    /// `label` is drawn over the part and `helperText` under it, as React's
    /// are. `status` (`default`, `error`, `warning`, `success`) edges the
    /// drop area, the button and the image preview in the status's colour,
    /// danger 600, alert 800 or success 800, as React's recipe does, and
    /// draws the label and the message in the status's text role (GAP-376,
    /// decision 255). `error`, a flag, or an `errorMessage` that says
    /// something put it in error, as React's `error` does, and the words
    /// take the helper text's place; a refused pick (GAP-280) is said there
    /// first, in error. VoiceOver hears the message on the drop area, the
    /// button or Change: an error's words after its name, helper text as its
    /// hint (GAP-394).
    ///
    /// Disabled (`.disabled`), it keeps its status, as React's does: the label
    /// and the message as enabled, the drop area filled background 100 and
    /// drawn at four fifths, its edge the status's, as React's
    /// `bg-muted opacity-80`; the button is the disabled outline Button, whose
    /// own edge wins over the status's, as React's does.
    public init(
        allowedContentTypes: [UTType] = [.content],
        onFileSelected: ((URL) -> Void)? = nil,
        onFileRemoved: ((URL) -> Void)? = nil,
        browseLabel: String? = nil,
        removeLabel: String = "Remove file",
        preview: KozmosFileUploadPreview = .none,
        changeLabel: String = "Change",
        previewAlt: String? = nil,
        variant: KozmosFileUploadVariant = .dropzone,
        tooManyFilesLabel: @escaping (Int) -> String = KozmosFileUpload.defaultTooManyFilesLabel,
        tooLargeLabel: @escaping (String, String) -> String = KozmosFileUpload.defaultTooLargeLabel,
        onFilesChange: (([URL]) -> Void)? = nil,
        maxSizeLabel: ((String) -> String)? = nil,
        // Not closures, and last: a lone trailing closure is still
        // `onFileSelected` in Swift 5's backward matching.
        maxSize: Int64? = nil,
        maxFiles: Int? = nil,
        multiple: Bool? = nil,
        label: String? = nil,
        helperText: String? = nil,
        status: KozmosInputStatus = .default,
        error: Bool = false,
        errorMessage: String? = nil,
        description: String? = nil,
        emptyDescription: String? = nil,
        value: [KozmosFileUploadFile]? = nil,
        defaultFiles: [KozmosFileUploadFile] = [],
        listLabel: String? = nil
    ) {
        self.description = description
        self.emptyDescription = emptyDescription
        self.maxSizeLabel = maxSizeLabel
        self.value = value
        self._picked = State(initialValue: defaultFiles)
        self.listLabel = listLabel
        self.label = label
        self.helperText = helperText
        self.status = status
        self.error = error
        self.errorMessage = errorMessage
        self.allowedContentTypes = allowedContentTypes
        self.maxSize = maxSize
        self.maxFiles = maxFiles
        self.multiple = multiple
        self.tooManyFilesLabel = tooManyFilesLabel
        self.tooLargeLabel = tooLargeLabel
        self.onFilesChange = onFilesChange
        self.variant = variant
        self.browseLabel = browseLabel ?? Self.defaultBrowseLabel(for: variant)
        self.removeLabel = removeLabel
        self.preview = preview
        self.changeLabel = changeLabel
        self.previewAlt = previewAlt
        self.onFileSelected = onFileSelected
        self.onFileRemoved = onFileRemoved
    }

    /// The words that open the importer when the product passes none: the
    /// drop area's "Tap to upload file", and a button's "Choose file", as
    /// React's.
    static func defaultBrowseLabel(for variant: KozmosFileUploadVariant) -> String {
        variant == .button ? "Choose file" : "Tap to upload file"
    }

    /// React's refusal of a pick past `maxFiles`: "Select up to 3 files."
    public static func defaultTooManyFilesLabel(_ maxFiles: Int) -> String {
        "Select up to \(maxFiles) \(maxFiles == 1 ? "file" : "files")."
    }

    /// React's refusal of a file over `maxSize`: "plan.pdf exceeds 2.0 MB."
    public static func defaultTooLargeLabel(_ fileName: String, _ maxSize: String) -> String {
        "\(fileName) exceeds \(maxSize)."
    }

    /// React's words for the drop area's limit, to pass as `maxSizeLabel`:
    /// "Max 2.0 MB".
    public static func defaultMaxSizeLabel(_ maxSize: String) -> String {
        "Max \(maxSize)"
    }

    /// The drop area's second line, as React's `fileUploadHint`: the app's
    /// words, else the limit in `maxSizeLabel`'s.
    var dropzoneHint: String? {
        if let emptyDescription, !emptyDescription.isEmpty { return emptyDescription }
        guard let maxSize, maxSize > 0, let words = maxSizeLabel?(Self.formatBytes(maxSize)), !words.isEmpty else { return nil }
        return words
    }

    /// A part already holding `file`, for the tests: a picked file comes only
    /// from the system's importer.
    init(
        holding file: URL,
        onFileRemoved: ((URL) -> Void)? = nil,
        removeLabel: String = "Remove file",
        preview: KozmosFileUploadPreview = .none,
        changeLabel: String = "Change",
        previewAlt: String? = nil,
        variant: KozmosFileUploadVariant = .dropzone
    ) {
        self.init(holding: [file], onFileRemoved: onFileRemoved, removeLabel: removeLabel, preview: preview,
                  changeLabel: changeLabel, previewAlt: previewAlt, variant: variant)
    }

    /// A part already holding `files`, and saying `refusal`, for the tests:
    /// their `sizes`, or with none given, the sizes read from the files.
    init(
        holding files: [URL],
        sizes: [URL: Int64]? = nil,
        refusal: String? = nil,
        onFileRemoved: ((URL) -> Void)? = nil,
        removeLabel: String = "Remove file",
        preview: KozmosFileUploadPreview = .none,
        changeLabel: String = "Change",
        previewAlt: String? = nil,
        variant: KozmosFileUploadVariant = .dropzone,
        onFilesChange: (([URL]) -> Void)? = nil,
        label: String? = nil,
        helperText: String? = nil,
        status: KozmosInputStatus = .default,
        error: Bool = false,
        errorMessage: String? = nil
    ) {
        self.init(
            onFileRemoved: onFileRemoved,
            removeLabel: removeLabel,
            preview: preview,
            changeLabel: changeLabel,
            previewAlt: previewAlt,
            variant: variant,
            onFilesChange: onFilesChange,
            label: label,
            helperText: helperText,
            status: status,
            error: error,
            errorMessage: errorMessage
        )
        self._picked = State(initialValue: files.map { KozmosFileUploadFile(url: $0) })
        self._sizes = State(initialValue: sizes ?? Self.sizes(of: files))
        self._refusal = State(initialValue: refusal)
    }

    /// How many files a pick may hold: one for an image preview, `maxFiles`,
    /// or with neither, any number with `multiple` and one without, as
    /// React's.
    var resolvedMaxFiles: Int {
        if preview == .image { return 1 }
        return maxFiles ?? (multiple == true ? .max : 1)
    }

    /// Whether the importer takes several files: `multiple` when given,
    /// otherwise when the count allows more than one; never for an image.
    var allowsMultipleSelection: Bool {
        preview != .image && (multiple ?? (resolvedMaxFiles > 1))
    }

    /// Why `picked` is turned away, or nil: past the count first, then the
    /// first file over `maxSize`, as React checks them. `sizeOf` reads a
    /// file's size in bytes, nil where it cannot be read (not refused).
    func refusal(for picked: [URL], sizeOf: (URL) -> Int64?) -> String? {
        if picked.count > resolvedMaxFiles { return tooManyFilesLabel(resolvedMaxFiles) }
        if let maxSize, let oversized = picked.first(where: { (sizeOf($0) ?? 0) > maxSize }) {
            return tooLargeLabel(oversized.lastPathComponent, Self.formatBytes(maxSize))
        }
        return nil
    }

    /// A size as React's FileUpload writes it: "0 B", "512 B", "2.0 KB",
    /// "10 MB", one decimal under 10 of a unit past bytes.
    /// Pointr's `file-01`, as `@kozmos-ds/icons` exports it, `File01`.
    static let fileGlyph: KozmosPointrGlyph = {
        guard let glyph = KozmosPointrGlyph.part("File01") else {
            preconditionFailure("File01 is generated into PointrIcons.generated.swift")
        }
        return glyph
    }()

    /// Pointr's `upload-01`, as `@kozmos-ds/icons` exports it, `Upload01`:
    /// the drop area's mark at 28 and the button's at 16, as React's
    /// `FILE_UPLOAD_DROPZONE_ICON_CLASS` and `FILE_UPLOAD_BUTTON_ICON_CLASS`.
    static let uploadGlyph: KozmosPointrGlyph = {
        guard let glyph = KozmosPointrGlyph.named("upload-01") else {
            preconditionFailure("upload-01 is generated into PointrIcons.generated.swift")
        }
        return glyph
    }()

    /// The spoken name of a file's Remove or Change, as React's
    /// `${removeLabel}: ${file.name}`: the word alone for a file with no name.
    static func removeName(_ removeLabel: String, of file: URL) -> String {
        removeName(removeLabel, named: file.lastPathComponent)
    }

    static func removeName(_ removeLabel: String, named name: String) -> String {
        name.isEmpty || name == "/" ? removeLabel : "\(removeLabel): \(name)"
    }

    static func formatBytes(_ bytes: Int64) -> String {
        if bytes <= 0 { return "0 B" }
        let units = ["B", "KB", "MB", "GB"]
        let exponent = min(Int(floor(log(Double(bytes)) / log(1024))), units.count - 1)
        let value = Double(bytes) / pow(1024, Double(exponent))
        let digits = value >= 10 || exponent == 0 ? 0 : 1
        return String(format: "%.\(digits)f", value) + " " + units[exponent]
    }

    /// A picked file's size, read inside its security scope, as the importer
    /// hands it out.
    nonisolated static func fileSize(of url: URL) -> Int64? {
        let scoped = url.startAccessingSecurityScopedResource()
        defer { if scoped { url.stopAccessingSecurityScopedResource() } }
        return (try? url.resourceValues(forKeys: [.fileSizeKey]).fileSize).flatMap { $0 }.map(Int64.init)
    }

    /// The sizes of `files` that can be read, each read once.
    nonisolated static func sizes(of files: [URL]) -> [URL: Int64] {
        Dictionary(files.compactMap { url in fileSize(of: url).map { (url, $0) } }, uniquingKeysWith: { first, _ in first })
    }

    /// A pick: refused, keeping the files held, or held in their place, by
    /// the part where the app holds none of its own.
    func receive(_ files: [URL]) {
        guard !files.isEmpty else { return }
        let read = Self.sizes(of: files)
        if let reason = refusal(for: files, sizeOf: { read[$0] }) {
            refusal = reason
            return
        }
        refusal = nil
        if value == nil {
            picked = files.map { KozmosFileUploadFile(url: $0) }
            sizes = read
        } else {
            sizes.merge(read) { _, new in new }
        }
        onFilesChange?(files)
        onFileSelected?(files[0])
        // React's `names` stay with the app: a file's name is its owner's.
        trackEvent(KozmosAnalyticsEvent(eventName: "files_selected", component: "FileUpload", properties: ["count": files.count]))
    }

    private func remove(_ removed: URL) {
        let left = held.filter { $0.url != removed }
        if value == nil {
            picked = left
            sizes[removed] = nil
        }
        refusal = nil
        onFilesChange?(left.map(\.url))
        onFileRemoved?(removed)
        trackEvent(KozmosAnalyticsEvent(eventName: "file_removed", component: "FileUpload"))
    }

    /// The name shown for a file, the app's or its own.
    private func name(of file: KozmosFileUploadFile) -> String { file.name ?? file.url.lastPathComponent }

    /// The files whose size nobody has said yet, to read.
    private var unread: [URL] {
        held.filter { $0.size == nil && $0.url.isFileURL && sizes[$0.url] == nil }.map(\.url)
    }

    /// The words that put the part in error: a refused pick first, then the
    /// product's `errorMessage`, as React's internal error wins over its
    /// `error`. Nil when neither says anything.
    var errorWords: String? {
        if let refusal, !refusal.isEmpty { return refusal }
        if let errorMessage, !errorMessage.isEmpty { return errorMessage }
        return nil
    }

    /// The part's status: error while a pick is refused, or with the flag or
    /// words, as React's; else the product's `status` (GAP-376).
    var resolvedStatus: KozmosInputStatus {
        error || errorWords != nil ? .error : status
    }

    /// What is said under the part: the error's words, else the helper text.
    var message: String? {
        errorWords ?? helperText.flatMap { $0.isEmpty ? nil : $0 }
    }

    /// The drop area's, the button's and the image preview's edge in a
    /// status: danger 600, alert 800 or success 800, as React's
    /// `border-destructive`, `border-warning` and `border-success`. Nil by
    /// default, when each keeps its own.
    var statusEdge: Color? { resolvedStatus.fieldEdge }

    /// The drop area's dashed edge: the status's, else the input border, as
    /// React's `border-input`.
    var dropzoneEdge: Color {
        statusEdge ?? KozmosColors.semanticsBorderInput
    }

    /// The drop area's and the button's spoken name: the browse words, then
    /// the part's label, as React's `aria-label`.
    var triggerName: String {
        guard let label, !label.isEmpty else { return browseLabel }
        return "\(browseLabel): \(label)"
    }

    /// The hint of the drop area, the button or Change: the helper text, as
    /// React's `aria-describedby`, where no error's words take its place.
    /// Those are `errorWords`, said on the part itself (GAP-394).
    var triggerHint: String { errorWords == nil ? message ?? "" : "" }

    /// The drop area's: its second line, drawn in the button and hidden by
    /// its name, then the helper text, as React describes it in the order
    /// the lines are drawn (GAP-579).
    var dropzoneTriggerHint: String {
        KozmosFieldState.hint(leading: [dropzoneHint ?? "", triggerHint])
    }

    /// The types the importer offers: images for an image preview whose
    /// caller named none, as React's `accept` falls back to `image/*`.
    var importedTypes: [UTType] {
        preview == .image && allowedContentTypes == [.content] ? [.image] : allowedContentTypes
    }

    /// The image at `url`, read inside its security scope, as the importer
    /// hands out; nil for a file that is not one.
    static func loadImage(at url: URL) -> CGImage? {
        let scoped = url.startAccessingSecurityScopedResource()
        defer { if scoped { url.stopAccessingSecurityScopedResource() } }
        guard let source = CGImageSourceCreateWithURL(url as CFURL, nil) else { return nil }
        return CGImageSourceCreateImageAtIndex(source, 0, nil)
    }
    
    public var body: some View {
        KozmosFieldFrame(label: label, description: description, message: message, status: resolvedStatus) {
            part
        }
        .task(id: preview == .image ? file?.url : nil) {
            guard preview == .image, let file = file?.url else {
                image = nil
                return
            }
            image = Self.loadImage(at: file)
        }
        // The size of a file the app gives without one, off the main thread:
        // a file may be on a server, or in the cloud.
        .task(id: unread) {
            let files = unread
            guard !files.isEmpty else { return }
            let read = await Task.detached { Self.sizes(of: files) }.value
            guard !Task.isCancelled else { return }
            sizes.merge(read) { held, _ in held }
        }
        .fileImporter(
            isPresented: $isImporting,
            allowedContentTypes: importedTypes,
            allowsMultipleSelection: allowsMultipleSelection
        ) { result in
            do {
                receive(try result.get())
            } catch {
                print("Error selecting file: \(error.localizedDescription)")
            }
        }
    }

    /// The image preview, once it holds an image; else the drop area or the
    /// button, with the files held under it.
    ///
    /// The drop area or the button stays once files are held, edged in the
    /// status and carrying its words to VoiceOver, with the files listed 12
    /// under it and 8 apart, as React's are (GAP-376,
    /// `FILE_UPLOAD_LIST_CLASS`): an error said after a pick has a control
    /// to be said on. Only an image preview takes its place.
    private var part: some View {
        VStack(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            if let file, preview == .image {
                imagePreview(of: file)
            } else {
                trigger
            }
            if preview != .image, !held.isEmpty {
                VStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                    ForEach(held, id: \.url) { file in
                        row(of: file)
                    }
                }
                .kozmosNamedRegion(listLabel)
            }
            // A refused pick is said under the part, in error, as React's
            // field error is; the files held stay (GAP-280). The frame says
            // it, with the product's words and helper text.
        }
    }

    /// One file held, as React's row (`FILE_UPLOAD_ITEM_CLASS`): at least 44
    /// tall, edged 1 in the container border on the card, at the container
    /// radius, 12 in from its sides and 8 from its top and bottom inside the
    /// edge, its children 12 apart: the 20 icon, the name over its size, and
    /// the remove button.
    private func row(of file: KozmosFileUploadFile) -> some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            // Pointr's file-01, as React's row draws `File01`, where SF
            // Symbols' doc.fill was: theme 600 (decision 59), 20 as React's.
            // Decoration, as React's file icon: the name beside it
            // says what it is. VoiceOver read it as "Document".
            Self.fileGlyph
                .stroke(style: KozmosPointrGlyph.style(size: 20))
                .frame(width: 20, height: 20)
                .foregroundColor(KozmosColors.primitivesColorsTheme600)
                .accessibilityHidden(true)
            // The name on one line, cut short at its end as React's
            // `truncate`, and its size under it, muted, as React's
            // (`FILE_UPLOAD_FILE_NAME_CLASS`, `FILE_UPLOAD_FILE_SIZE_CLASS`).
            VStack(alignment: .leading, spacing: 0) {
                Text(verbatim: name(of: file))
                    .kozmosFont(.small, weight: .medium)
                    .foregroundColor(KozmosInk.default)
                    .lineLimit(1)
                    .truncationMode(.tail)
                size(of: file)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            // Pointr's x-close at 16 in the ghost icon button, as
            // the web's remove, where a grey filled disc was
            // (decision 253).
            KozmosIconButton(closeMarkSize: 16, action: { remove(file.url) })
                .kozmosWithoutGenericClick()
                // The symbol's own name, "Close", was all VoiceOver had.
                .accessibilityLabel(Text(verbatim: Self.removeName(removeLabel, named: name(of: file))))
        }
        // Inside the edge, as CSS pads inside its border.
        .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150 + 1)
        .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing100 + 1)
        .modifier(KozmosFileRowSurface())
    }

    /// A file's size under its name, 12 and muted; none until it is known.
    @ViewBuilder private func size(of file: KozmosFileUploadFile) -> some View {
        if let size = file.size ?? sizes[file.url] {
            Text(Self.formatBytes(size))
                .kozmosFont(.caption)
                .foregroundColor(KozmosColors.primitivesColorsForeground400)
        }
    }

    /// The drop area, or with `variant` `.button` the button in its place.
    @ViewBuilder private var trigger: some View {
        if variant == .button {
            // In place of the drop area, the outline Button at its default
            // size, the upload icon and the browse label (GAP-274). It
            // opens the same importer, of the same types, and what is
            // chosen shows as the drop area's does.
            HStack {
                KozmosButton(browseLabel, variant: .outline) {
                    isImporting = true
                }
                .leadingMark(Self.uploadGlyph, size: 16)
                .kozmosWithoutGenericClick()
                // In a status, the outline is the status's colour, drawn
                // over the Button's own, as React's `border-destructive`.
                // Disabled, the Button's own disabled edge, as React's
                // disabled outline wins over the status's.
                .overlay(
                    RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                        .strokeBorder(isEnabled ? statusEdge ?? .clear : .clear, lineWidth: 1)
                )
                .accessibilityLabel(Text(verbatim: triggerName))
                .accessibilityHint(Text(verbatim: triggerHint))
                .kozmosFieldError(errorWords)
                Spacer(minLength: 0)
            }
        } else {
            Button(action: { isImporting = true }) {
                // The mark 12 above the words, as React's `mb-3`.
                VStack(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                    // Muted, as React's `text-muted-foreground` mark; it was
                    // the button's default tint.
                    Self.uploadGlyph
                        .stroke(style: KozmosPointrGlyph.style(size: 28))
                        .frame(width: 28, height: 28)
                        .foregroundColor(KozmosFieldLook.muted(disabled: !isEnabled))
                    // The browse action, as React's
                    // `FILE_UPLOAD_DROPZONE_BROWSE_CLASS` in its `text-sm`
                    // words: semibold, foreground 0, at subheadline, as a
                    // field's label draws React's `text-sm font-semibold`.
                    VStack(spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                        Text(browseLabel)
                            .kozmosFont(.small, weight: .semibold)
                            .foregroundColor(KozmosFieldLook.words(disabled: !isEnabled))
                            .multilineTextAlignment(.center)
                        // React's `FILE_UPLOAD_DROPZONE_HINT_CLASS`: 12 on a
                        // 20 line, muted, 4 under.
                        if let dropzoneHint {
                            Text(dropzoneHint)
                                .kozmosFont(.captionOnLabel)
                                .foregroundColor(KozmosFieldLook.muted(disabled: !isEnabled))
                                .multilineTextAlignment(.center)
                        }
                    }
                }
                // React's drop area (`fileUploadDropzoneClass`): padded 16
                // across and 24 down (`px-4 py-6`) inside its 1 wide edge, as
                // React's border-box sizing places its words, and at least
                // 144 tall (`min-h-36`).
                .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200 + 1)
                .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing300 + 1)
                .frame(maxWidth: .infinity, minHeight: 144)
                .background(
                    // Rounded the container radius, as React's
                    // `rounded-container`.
                    RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer)
                        // Background 0, and disabled the disabled fill, as a
                        // field's.
                        .fill(KozmosFieldLook.fill(disabled: !isEnabled))
                        .overlay(
                            // Dashed, as React's `border border-dashed`: 1
                            // wide inside its box, in dashes of 5, as
                            // Compose's. In a status, the status's colour
                            // (GAP-376), disabled or not.
                            RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer)
                                .strokeBorder(dropzoneEdge, style: StrokeStyle(lineWidth: 1, dash: [5]))
                        )
                )
            }
            .kozmosBorderlessButtonStyle(hoverShape: RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer))
            .accessibilityLabel(Text(verbatim: triggerName))
            .accessibilityHint(Text(verbatim: dropzoneTriggerHint))
            .kozmosFieldError(errorWords)
        }
    }

    /// The chosen image, avatar-sized and round as KozmosAvatar, then its
    /// name over its size, Change and the remove button, each of the two
    /// named with the file, as React's (GAP-400), on the file row's surface.
    /// Change is as wide as its word, and the name is cut short for it; at the
    /// accessibility sizes, where that leaves no name, the buttons go under it.
    private func imagePreview(of file: KozmosFileUploadFile) -> some View {
        let spacing = KozmosDimensions.primitivesLayoutSpacing150
        let row = dynamicTypeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: spacing)) : AnyLayout(HStackLayout(spacing: spacing))
        return row {
            HStack(spacing: spacing) { thumbnailAndName(of: file) }
            HStack(spacing: spacing) { changeAndRemove(file) }
        }
        .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150 + 1)
        .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing100 + 1)
        // In a status, edged in the status's colour, as React's preview row.
        .modifier(KozmosFileRowSurface(edge: statusEdge))
    }

    @ViewBuilder private func thumbnailAndName(of file: KozmosFileUploadFile) -> some View {
        ZStack {
            Circle().fill(KozmosColors.primitivesColorsBackground100)
            if let image {
                Image(image, scale: 1, label: Text(verbatim: previewAlt ?? name(of: file)))
                    .resizable()
                    .scaledToFill()
            }
        }
        .frame(width: KozmosDimensions.primitivesLayoutSizing500, height: KozmosDimensions.primitivesLayoutSizing500)
        .clipShape(Circle())
        VStack(alignment: .leading, spacing: 0) {
            Text(verbatim: name(of: file))
                .kozmosFont(.small, weight: .medium)
                .foregroundColor(KozmosInk.default)
                .kozmosLines()
                .truncationMode(.middle)
            size(of: file)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    @ViewBuilder private func changeAndRemove(_ file: KozmosFileUploadFile) -> some View {
        KozmosButton(changeLabel, variant: .outline, size: .sm) { isImporting = true }
            .kozmosWithoutGenericClick()
            .fixedSize()
            .accessibilityLabel(Text(verbatim: Self.removeName(changeLabel, named: name(of: file))))
            .accessibilityHint(Text(verbatim: triggerHint))
            .kozmosFieldError(errorWords)
        // Pointr's x-close at 16 in the ghost icon button, as the web's
        // remove, where a grey filled disc was (decision 253).
        KozmosIconButton(closeMarkSize: 16, action: { remove(file.url) })
            .kozmosWithoutGenericClick()
            .accessibilityLabel(Text(verbatim: Self.removeName(removeLabel, named: name(of: file))))
    }
}

/// What a file's row stands on, in the list and as an image's preview: the
/// web's `bg-card` in its edge, with a container's corners.
private struct KozmosFileRowSurface: ViewModifier {
    var edge: Color?

    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer)
        content
            .frame(minHeight: 44)
            .background(shape.fill(KozmosColors.primitivesColorsBackground0))
            .overlay(shape.strokeBorder(edge ?? KozmosColors.semanticsBorderSubtle, lineWidth: 1))
    }
}

#Preview("Each status") {
    VStack(spacing: 20) {
        ForEach([KozmosInputStatus.default, .warning, .success, .error], id: \.self) { status in
            KozmosFileUpload(label: "Client logo", helperText: "PNG or SVG, up to 2 MB.", status: status)
        }
    }
    .padding()
}
