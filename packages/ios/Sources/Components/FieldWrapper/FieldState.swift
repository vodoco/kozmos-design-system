import SwiftUI

/// What a native field says of its state on the field itself (GAP-235,
/// GAP-236), for VoiceOver.
public enum KozmosFieldState {
    /// Said on a read-only field: UIKit has no read-only trait. A product
    /// that translates passes its own through each field's `readOnlyLabel`.
    public static let readOnlyLabel = "Read only"

    /// Said on a required control (decision 265, GAP-469), as a browser says
    /// React's `required` (`aria-required`): UIKit has no required trait. A
    /// product that translates passes its own through each control's
    /// `requiredLabel`.
    public static let requiredLabel = "Required"

    /// The field's hint: "Required" when required, then what it already says
    /// (OTPInput's digit count, a character count), then "Read only" when
    /// read only, then its error message while in error, as React's
    /// `aria-describedby` puts the message on the field. UIKit has no
    /// invalid state, so the message is the error. Empty, no hint.
    static func hint(
        readOnly: Bool,
        readOnlyLabel: String,
        inError: Bool,
        errorMessage: String?,
        leading: [String] = [],
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel
    ) -> String {
        ([required ? requiredLabel : nil].compactMap { $0 }
            + leading
            + [readOnly ? readOnlyLabel : nil, inError ? errorMessage : nil].compactMap { $0 })
            .filter { !$0.isEmpty }
            .joined(separator: ". ")
    }

    /// Whether a part is in error, as React's `error` is, a flag or words
    /// (GAP-375, GAP-376, GAP-377): the flag, or a message that says
    /// something. Input and the fields with helper text keep the flag alone.
    static func inError(_ error: Bool, message: String?) -> Bool {
        error || !(message ?? "").isEmpty
    }
}

/// A read-only field's value (decision 222, GAP-235), drawn in place of the
/// field's text field: at full strength, never dimmed, selectable and
/// copyable, and one VoiceOver element that says the field's name, its
/// value and "Read only", never "dimmed". SwiftUI's text field has no
/// read-only mode, and `.disabled` dims it and keeps its value from being
/// selected. A secure value is drawn as dots and cannot be copied.
struct KozmosReadOnlyValue: View {
    let text: String
    let placeholder: String
    let textColor: Color
    let placeholderColor: Color
    let alignment: Alignment
    let accessibilityName: String
    let hint: String
    var secure: Bool = false
    /// One line, a field's; nil, every line it has, Textarea's (GAP-461).
    var lineLimit: Int? = 1

    /// What is drawn: the value, its dots when secure, or the placeholder.
    var shown: String {
        if text.isEmpty { return placeholder }
        return secure ? String(repeating: "\u{2022}", count: text.count) : text
    }

    /// What VoiceOver says as the value: the text, never a secret.
    var spokenValue: String { secure ? "" : text }

    var body: some View {
        Group {
            if secure || text.isEmpty {
                Text(verbatim: shown)
            } else {
                Text(verbatim: shown).textSelection(.enabled)
            }
        }
        .foregroundColor(text.isEmpty ? placeholderColor : textColor)
        .lineLimit(lineLimit)
        .truncationMode(.tail)
        .frame(maxWidth: .infinity, alignment: alignment)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: accessibilityName))
        .accessibilityValue(Text(verbatim: spokenValue))
        .accessibilityHint(Text(verbatim: hint))
    }
}

/// A label a control draws itself, with FieldWrapper's required mark after
/// its words when required (decision 265, GAP-469): React's
/// `data-slot="required-mark"`, a `*` in the danger text role, 2 after the
/// words, in the label's own type. The mark is hidden from VoiceOver, as
/// React's is `aria-hidden`: the control says "Required" itself. Not
/// required, it is the label's words alone, as each control drew them.
struct KozmosFieldLabel: View {
    let text: String
    let required: Bool
    let color: Color
    var font: Font = .subheadline.weight(.semibold)

    /// The words and the mark, 2 apart, on one baseline: FieldWrapper's.
    static let markSpacing: CGFloat = 2

    var body: some View {
        if required {
            HStack(alignment: .firstTextBaseline, spacing: Self.markSpacing) {
                words
                Text(verbatim: "*")
                    .font(font)
                    .foregroundColor(KozmosColors.semanticsEmotionDangerText)
                    .accessibilityHidden(true)
            }
        } else {
            words
        }
    }

    private var words: some View {
        Text(text).font(font).foregroundColor(color)
    }
}

extension View {
    /// A hint only where it says something. An empty `.accessibilityHint`
    /// is still a hint, and replaces one set on the same element (20 Dec
    /// 2026). From iOS 18 `isEnabled: false` keeps the view's identity; before
    /// it the modifier is left out, so the view is drawn anew when its hint
    /// first says something.
    @ViewBuilder func kozmosHint(_ hint: String) -> some View {
        if #available(iOS 18.0, macOS 15.0, macCatalyst 18.0, *) {
            accessibilityHint(Text(verbatim: hint), isEnabled: !hint.isEmpty)
        } else if hint.isEmpty {
            self
        } else {
            accessibilityHint(Text(verbatim: hint))
        }
    }
}
