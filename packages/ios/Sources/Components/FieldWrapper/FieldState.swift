import Accessibility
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
    /// read only. Empty, no hint. An error's words are not in it: a reader
    /// who has turned "Speak Hints" off would never hear them, so they are
    /// `kozmosFieldError`'s (GAP-394). A part that has not moved there yet
    /// passes them, and they come last.
    static func hint(
        readOnly: Bool = false,
        readOnlyLabel: String = "",
        inError: Bool = false,
        errorMessage: String? = nil,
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

    /// The words a part in error says on itself: its message, nil out of
    /// error or where it says nothing.
    static func errorWords(inError: Bool, message: String?) -> String? {
        inError ? message.flatMap { $0.isEmpty ? nil : $0 } : nil
    }

    /// What names an error's words to VoiceOver, before them. Looked up in
    /// the app's Localizable strings, as a control's "Description" is.
    static let errorKey = "Error"

    /// Whether a part is in error, as React's `error` is, a flag or words
    /// (GAP-375, GAP-376, GAP-377): the flag, or a message that says
    /// something. Input and the fields with helper text keep the flag alone.
    static func inError(_ error: Bool, message: String?) -> Bool {
        error || !(message ?? "").isEmpty
    }
}

extension View {
    /// A field's error, said on the field itself right after its name and
    /// value, as React's `aria-describedby` puts it there (GAP-394): "Email,
    /// text field, Error, Enter an address." It is the element's custom
    /// content at high importance, which VoiceOver says whatever the reader's
    /// "Speak Hints" setting, as it does a control's description; it was the
    /// field's hint, said last, after a pause, and never with hints off.
    /// UIKit has no invalid state, so the words are the error. No words, no
    /// content, and the field is the same view either way: one being typed in
    /// keeps its keyboard as it goes into error.
    func kozmosFieldError(_ words: String?) -> some View {
        accessibilityCustomContent(
            AccessibilityCustomContentKey(Text(LocalizedStringKey(KozmosFieldState.errorKey)), id: "kozmos.field.error"),
            words.map { Text(verbatim: $0) },
            importance: .high
        )
    }
}

#if canImport(UIKit)
/// A UIKit field that says its error as `kozmosFieldError` has a SwiftUI one
/// say it (GAP-394).
class KozmosErrorTextField: UITextField, AXCustomContentProvider {
    /// The error's words; nil, it says nothing.
    var errorWords: String?

    var accessibilityCustomContent: [AXCustomContent]! {
        get {
            guard let errorWords else { return [] }
            let content = AXCustomContent(label: NSLocalizedString(KozmosFieldState.errorKey, comment: ""), value: errorWords)
            content.importance = .high
            return [content]
        }
        set {}
    }
}
#endif

extension Text {
    /// An empty field's hint, its placeholder: foreground 400, as every
    /// field's is on the web, and `disabled`, the disabled grey, as the
    /// field's disabled words. Given to a text field as its `prompt`: a title alone is
    /// drawn in the system's own grey, 1.7:1 on white (GAP-549). VoiceOver is
    /// given the same words from either.
    static func kozmosHint(_ words: String, disabled: Bool = false) -> Text {
        Text(verbatim: words)
            .foregroundColor(KozmosFieldLook.muted(disabled: disabled))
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
    /// The field's error, said on it (GAP-394).
    var error: String? = nil
    /// False with no label of its own: a wrapper's hidden one comes before
    /// `accessibilityName` (GAP-493).
    var labelled: Bool = true
    var secure: Bool = false
    /// One line, a field's; nil, every line it has, Textarea's (GAP-461).
    var lineLimit: Int? = 1

    @Environment(\.kozmosHiddenFieldLabel) private var hiddenLabel

    /// What is drawn: the value, its dots when secure, or the placeholder.
    var shown: String {
        if text.isEmpty { return placeholder }
        return secure ? String(repeating: "\u{2022}", count: text.count) : text
    }

    /// A secret's dots are the system field's own, which are no letter of its
    /// font: twice a bullet's size, on another line and further apart, and the
    /// system's to change. The field only draws: it is disabled, holds as many
    /// bullets and never the secret, and is no element of its own. A Mac's
    /// disabled field is dimmed, so there they are the font's bullets.
    @ViewBuilder private var dots: some View {
        #if os(iOS)
        SecureField("", text: .constant(shown)).disabled(true).kozmosWordsAtStart()
        #else
        Text(verbatim: shown)
        #endif
    }

    /// What VoiceOver says as the value: the text, never a secret.
    var spokenValue: String { secure ? "" : text }

    var body: some View {
        Group {
            if secure && !text.isEmpty {
                dots
            } else if text.isEmpty {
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
        .accessibilityLabel(Text(verbatim: labelled ? accessibilityName : hiddenLabel ?? accessibilityName))
        .preference(key: KozmosHiddenLabelTaken.self, value: !labelled)
        .accessibilityValue(Text(verbatim: spokenValue))
        .accessibilityHint(Text(verbatim: hint))
        .kozmosFieldError(error)
    }
}

/// A label a control draws itself, with FieldWrapper's required mark after
/// its words when required (decision 265, GAP-469): React's
/// `data-slot="required-mark"`, a `*` in the danger text role, 2 after the
/// words, in the label's own type. The mark is hidden from VoiceOver, as
/// React's is `aria-hidden`: the control says "Required" itself. Words that
/// break over lines keep it after the last of them, as the web's do, never at
/// the first line's end. Not required, it is the label's words alone, as each
/// control drew them.
struct KozmosFieldLabel: View {
    let text: String
    let required: Bool
    let color: Color
    var weight: Font.Weight = .semibold

    /// The words and the mark, 2 apart, on one baseline: FieldWrapper's.
    static let markSpacing: CGFloat = 2

    var body: some View {
        if required {
            if text.contains(where: \.isNewline) {
                brokenWords
            } else {
                ViewThatFits(in: .horizontal) {
                    HStack(alignment: .firstTextBaseline, spacing: Self.markSpacing) {
                        words
                        Self.mark(weight: weight)
                    }
                    brokenWords
                }
            }
        } else {
            words
        }
    }

    /// Seen, not heard: the control says "Required" itself (GAP-469).
    static func mark(weight: Font.Weight = .semibold) -> some View {
        Text(verbatim: "*")
            .kozmosFont(.small, weight: weight)
            .foregroundColor(KozmosColors.semanticsEmotionDangerText)
            .accessibilityHidden(true)
    }

    /// The words and the mark as one text, so the mark ends the last line. The
    /// narrow no-break space between them, 1.7 wide and 0.3 more, is the 2
    /// between them on one line, and keeps them together.
    private var brokenWords: some View {
        (Text(text).foregroundColor(color)
            + Text(verbatim: "\u{202F}").kerning(0.3)
            + Text(verbatim: "*").foregroundColor(KozmosColors.semanticsEmotionDangerText))
            .kozmosFont(.small, weight: weight)
            .fixedSize(horizontal: false, vertical: true)
            .accessibilityLabel(Text(text))
    }

    private var words: some View {
        Text(text).kozmosFont(.small, weight: weight).foregroundColor(color)
    }
}
