import SwiftUI

/// A part's own label over it and its message under it, drawn as
/// `KozmosInput` draws its own (GAP-375, GAP-376, GAP-377, decision 255): the
/// label 14 semibold in the default ink, foreground/0 (decision
/// 284), the message 14 in
/// foreground 400, each the status's text role in a status, disabled or
/// not, six above and below the part: React's FieldWrapper draws them from
/// the status alone and never reads `disabled`, which greys the field
/// itself (`fieldLabelClass`, `fieldMessageClass`). Textarea, Slider, Search
/// and FileUpload draw theirs with it; SegmentedControl draws its own
/// stack in the same colours, its label and message round a mixed line or
/// a reset.
///
/// It is always the same stack, whether it draws a label and a message or
/// neither, so a field that goes into error while it is being typed in
/// keeps its focus: with nothing round it, a stack of the part alone, laid
/// out as the part is.
///
/// `required` draws FieldWrapper's mark after the label's words (decision
/// 265, GAP-469); the part says "Required" itself.
struct KozmosFieldFrame<Content: View>: View {
    let label: String?
    let description: String?
    let message: String?
    let status: KozmosInputStatus
    let required: Bool
    /// False where the label names the part, and is heard with it: drawn alone.
    let labelSaid: Bool
    let content: Content

    init(
        label: String?,
        description: String? = nil,
        message: String?,
        status: KozmosInputStatus,
        required: Bool = false,
        labelSaid: Bool = true,
        @ViewBuilder content: () -> Content
    ) {
        self.label = label
        self.description = description
        self.message = message
        self.status = status
        self.required = required
        self.labelSaid = labelSaid
        self.content = content()
    }

    /// The label drawn: none when it says nothing.
    var shownLabel: String? { label.flatMap { $0.isEmpty ? nil : $0 } }

    /// The message drawn: none when it says nothing.
    var shownMessage: String? { message.flatMap { $0.isEmpty ? nil : $0 } }

    var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            if let shownLabel {
                let drawn = KozmosFieldLabel(text: shownLabel, required: required, color: Self.labelColor(status: status))
                if labelSaid { drawn } else { drawn.accessibilityHidden(true) }
            }
            KozmosFieldDescription(description)
            content
            if let shownMessage {
                Text(shownMessage)
                    .kozmosFont(.small)
                    .foregroundColor(Self.messageColor(status: status))
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
    }

    /// The label's colour: the status's text role, as every field's label in
    /// a status is (decision 255); the default ink at rest, foreground/0
    /// (decision 284). Disabled or not,
    /// as React's label is.
    static func labelColor(status: KozmosInputStatus) -> Color {
        status.fieldWords ?? KozmosInk.default
    }

    /// The message's colour: the status's text role; foreground 400 at rest.
    /// Disabled or not, as React's message is.
    static func messageColor(status: KozmosInputStatus) -> Color {
        status.fieldWords ?? KozmosColors.primitivesColorsForeground400
    }
}

/// A field's description, between its label and its control, as React's
/// FieldWrapper draws it: the message's 14 on 20 in foreground/400, whatever
/// the field's status. VoiceOver reads it as text, before the control. No
/// words, no view, and a stack leaves no gap for it.
struct KozmosFieldDescription: View {
    let text: String?

    init(_ text: String?) {
        self.text = text
    }

    var body: some View {
        if let text, !text.isEmpty {
            Text(text)
                .kozmosFont(.small)
                .foregroundColor(KozmosColors.primitivesColorsForeground400)
                .frame(maxWidth: .infinity, alignment: .leading)
                .fixedSize(horizontal: false, vertical: true)
        }
    }
}

/// A field named by its label, as React's `<label htmlFor>` names it, when
/// the label says something (GAP-375): VoiceOver says the label, not the
/// placeholder, and a text area, which had no name at all, has one. With no
/// label the field is named as it was: Search by its placeholder, Textarea
/// by nothing.
///
/// One modifier labelled or not: both are an accessibility attachment on
/// the field, the label, or no traits added, which changes nothing, so the
/// field is the same view as a label comes or goes, never a view of each
/// (`testEachPartIsOneViewWhateverItsWords`).
struct KozmosFieldName: ViewModifier {
    let label: String?

    func body(content: Content) -> ModifiedContent<Content, AccessibilityAttachmentModifier> {
        if let label, !label.isEmpty {
            return content.accessibilityLabel(Text(label))
        }
        return content.accessibilityAddTraits([])
    }
}

extension KozmosInputStatus {
    /// A field's words in this status, its label and its message, in the
    /// emotion's text role, as React's `text-destructive-text`,
    /// `text-warning-text` and `text-success-text` are (decision 250). Nil
    /// by default, when the words keep their own colour.
    var fieldWords: Color? {
        switch self {
        case .error: return KozmosColors.semanticsEmotionDangerText
        case .warning: return KozmosColors.semanticsEmotionAlertText
        case .success: return KozmosColors.semanticsEmotionSuccessText
        case .default: return nil
        }
    }

    /// A field's edge in this status, as React's `border-destructive`,
    /// `border-warning` and `border-success` are: danger 600, alert 800 and
    /// success 800. Nil by default, when the part keeps its own edge.
    var fieldEdge: Color? {
        switch self {
        case .error: return KozmosColors.primitivesColorsEmotionalDanger600
        case .warning: return KozmosColors.primitivesColorsEmotionalAlert800
        case .success: return KozmosColors.primitivesColorsEmotionalSuccess800
        case .default: return nil
        }
    }
}
