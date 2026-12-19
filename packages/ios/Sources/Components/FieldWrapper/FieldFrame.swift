import SwiftUI

/// A part's own label over it and its message under it, drawn as
/// `KozmosInput` draws its own (GAP-375, GAP-376, GAP-377, decision 255): the
/// label subheadline semibold in foreground 100, the message subheadline in
/// foreground 400, each the status's text role in a status and foreground
/// 500 disabled, six above and below the part. Textarea, Slider, Search
/// and FileUpload draw theirs with it; SegmentedControl draws its own
/// stack in the same colours, its label and message round a mixed line or
/// a reset.
///
/// It is always the same stack, whether it draws a label and a message or
/// neither, so a field that goes into error while it is being typed in
/// keeps its focus: with nothing round it, a stack of the part alone, laid
/// out as the part is.
struct KozmosFieldFrame<Content: View>: View {
    let label: String?
    let message: String?
    let status: KozmosInputStatus
    let disabled: Bool
    let content: Content

    init(
        label: String?,
        message: String?,
        status: KozmosInputStatus,
        disabled: Bool = false,
        @ViewBuilder content: () -> Content
    ) {
        self.label = label
        self.message = message
        self.status = status
        self.disabled = disabled
        self.content = content()
    }

    /// The label drawn: none when it says nothing.
    var shownLabel: String? { label.flatMap { $0.isEmpty ? nil : $0 } }

    /// The message drawn: none when it says nothing.
    var shownMessage: String? { message.flatMap { $0.isEmpty ? nil : $0 } }

    var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            if let shownLabel {
                Text(shownLabel)
                    .font(.subheadline.weight(.semibold))
                    .foregroundColor(Self.labelColor(status: status, disabled: disabled))
            }
            content
            if let shownMessage {
                Text(shownMessage)
                    .font(KozmosTypography.subheadline)
                    .foregroundColor(Self.messageColor(status: status, disabled: disabled))
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
    }

    /// The label's colour: the status's text role, as every field's label in
    /// a status is (decision 255); foreground 100 at rest, 500 disabled.
    static func labelColor(status: KozmosInputStatus, disabled: Bool) -> Color {
        if disabled { return KozmosColors.primitivesColorsForeground500 }
        return status.fieldWords ?? KozmosColors.primitivesColorsForeground100
    }

    /// The message's colour: the status's text role; foreground 400 at rest,
    /// 500 disabled.
    static func messageColor(status: KozmosInputStatus, disabled: Bool) -> Color {
        if disabled { return KozmosColors.primitivesColorsForeground500 }
        return status.fieldWords ?? KozmosColors.primitivesColorsForeground400
    }
}

/// A field named by its label, as React's `<label htmlFor>` names it, when
/// the label says something (GAP-375): VoiceOver says the label, not the
/// placeholder, and a text area, which had no name at all, has one. With no
/// label the field is named as it was.
struct KozmosFieldName: ViewModifier {
    let label: String?

    func body(content: Content) -> some View {
        if let label, !label.isEmpty {
            content.accessibilityLabel(Text(label))
        } else {
            content
        }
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
