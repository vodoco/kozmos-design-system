import SwiftUI
#if canImport(UIKit) && !os(watchOS)
import UIKit
#endif

/// The edits a ChipInput makes to its entries, apart from any view, so each
/// rule is the same wherever it is typed: Return or a comma adds the text,
/// trimmed, as an entry; text with commas or line breaks in it (a paste)
/// adds each part before the last and keeps the last typed; an entry already
/// in the field is not added again, and its text stays, so nothing typed is
/// lost unseen; Delete in the empty field removes the last entry.
public enum KozmosChipInputEdit {
    public struct Result: Equatable {
        /// Every entry after the edit.
        public let entries: [String]
        /// The text left in the field.
        public let text: String
        /// The entries the edit added, in order.
        public let added: [String]
        /// The entry that was already in the field, if one was typed again.
        public let duplicate: String?
    }

    static let separators = CharacterSet(charactersIn: ",\n\r")

    /// Typed or pasted text: nil while it holds no comma or line break.
    public static func typed(_ text: String, into entries: [String]) -> Result? {
        guard text.rangeOfCharacter(from: separators) != nil else { return nil }
        var parts = text.components(separatedBy: separators)
        let rest = parts.removeLast()
        return adding(parts, to: entries, rest: String(rest.drop { $0.isWhitespace }))
    }

    /// Return pressed: nil when the field holds only spaces, which leaves
    /// Return to the host.
    public static func submitted(_ text: String, into entries: [String]) -> Result? {
        let entry = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !entry.isEmpty else { return nil }
        return adding([entry], to: entries, rest: "")
    }

    /// Delete in the empty field: nil with no entry to remove.
    public static func deletedInEmptyField(_ entries: [String]) -> [String]? {
        entries.isEmpty ? nil : Array(entries.dropLast())
    }

    static func adding(_ candidates: [String], to entries: [String], rest: String) -> Result {
        var next = entries
        var added: [String] = []
        var duplicate: String?
        for candidate in candidates {
            let entry = candidate.trimmingCharacters(in: .whitespacesAndNewlines)
            guard !entry.isEmpty else { continue }
            if next.contains(entry) {
                duplicate = entry
            } else {
                next.append(entry)
                added.append(entry)
            }
        }
        return Result(entries: next, text: duplicate ?? rest, added: added, duplicate: duplicate)
    }
}

/// A field that takes free text and holds each entry as a removable chip
/// inside it (GAP-222, decision 216), as React's `ChipInput`: keywords,
/// aliases, e-mail addresses. `KozmosMultiSelect` picks only from its
/// options; this takes what the visitor types. Return or a comma adds the
/// text, Delete in the empty field removes the last entry (from the
/// on-screen keyboard too), and each chip has its own remove button, named
/// by `removeLabel`. Each addition and removal is announced in the
/// product's words, and sent to `\.kozmosAnalytics` as React's are:
/// `entry_added` for each entry added and `entry_removed` for each entry
/// removed, each with its `value`.
///
/// The field keeps the text being typed itself, from `initialText` on, or,
/// with `inputValue`, the app does, as React's `inputValue` and
/// `onInputValueChange` (GAP-414): to suggest entries for it, say, or to clear
/// it. Each change the visitor makes is written to it, and what an entry
/// added leaves. A text the app sets is typed text: a comma in it adds no
/// entry.
public struct KozmosChipInput: View {
    @Binding public var values: [String]
    public let label: String?
    public let placeholder: String
    public let disabled: Bool
    public let readOnly: Bool
    public let status: KozmosInputStatus
    public let error: Bool
    public let helperText: String?
    public let errorMessage: String?
    public let removeLabel: (String) -> String
    public let addedLabel: (String) -> String
    public let removedLabel: (String) -> String
    public let duplicateLabel: (String) -> String
    /// Said on the field while required, with the mark beside the label
    /// (decision 265, GAP-469).
    public let required: Bool
    let requiredLabel: String
    let inputValue: Binding<String>?

    @State private var ownText: String
    @Environment(\.kozmosAnalytics) private var trackEvent
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.kozmosHiddenFieldLabel) private var hiddenLabel

    /// Drawn disabled: by its own argument, or from outside it.
    private var drawsDisabled: Bool { disabled || !isEnabled }

    public init(
        values: Binding<[String]>,
        label: String? = nil,
        placeholder: String = "",
        disabled: Bool = false,
        readOnly: Bool = false,
        status: KozmosInputStatus = .default,
        error: Bool = false,
        helperText: String? = nil,
        errorMessage: String? = nil,
        initialText: String = "",
        removeLabel: @escaping (String) -> String = { "Remove \($0)" },
        addedLabel: @escaping (String) -> String = { "\($0) added" },
        removedLabel: @escaping (String) -> String = { "\($0) removed" },
        duplicateLabel: @escaping (String) -> String = { "\($0) is already added" },
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel,
        inputValue: Binding<String>? = nil
    ) {
        self.inputValue = inputValue
        self.required = required
        self.requiredLabel = requiredLabel
        self._values = values
        self.label = label
        self.placeholder = placeholder
        self.disabled = disabled
        self.readOnly = readOnly
        self.status = status
        self.error = error
        self.helperText = helperText
        self.errorMessage = errorMessage
        self._ownText = State(initialValue: initialText)
        self.removeLabel = removeLabel
        self.addedLabel = addedLabel
        self.removedLabel = removedLabel
        self.duplicateLabel = duplicateLabel
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            if let label {
                KozmosFieldLabel(text: label, required: required, color: labelColor)
                    .accessibilityHidden(true)
            }

            // MultiSelect's field, with no clear and no chevron: the typing
            // line follows the last chip and wraps with them.
            KozmosChipFieldLayout(typingWraps: !(drawsDisabled || readOnly) || !text.isEmpty) {
                ForEach(values, id: \.self) { entry in
                    KozmosChip(
                        text: entry,
                        size: .sm,
                        selected: true,
                        disabled: drawsDisabled || readOnly,
                        removeLabel: removeLabel(entry),
                        onRemove: { remove(entry) }
                    )
                    .readOnly(readOnly && !drawsDisabled)
                }
                entryField
                    .kozmosTakesHiddenLabel(unless: label)
                    .frame(minHeight: 44)
                    .padding(.leading, KozmosChipFieldLayout.typingInset)
            }
            .padding(KozmosChipFieldLayout.padding)
            // 44 tall with one row of chips or none, and taller by a row.
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            .background(fieldBackgroundColor)
            .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
            .overlay(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                    .strokeBorder(fieldBorderColor, lineWidth: 1)
            )
            .kozmosOverKeyboard()

            if let supportingText, !supportingText.isEmpty {
                Text(supportingText)
                    .kozmosFont(.small)
                    .foregroundColor(supportingTextColor)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    /// What is typed: the app's, or the field's own.
    private var text: String {
        get { inputValue?.wrappedValue ?? ownText }
        nonmutating set {
            if let inputValue { inputValue.wrappedValue = newValue } else { ownText = newValue }
        }
    }

    var locked: Bool { disabled || readOnly }

    /// The field's hint: "Required" (GAP-469), then its helper text, where
    /// no error's words take its place.
    var fieldHint: String {
        KozmosFieldState.hint(leading: [errorMessage == nil ? helperText ?? "" : ""], required: required, requiredLabel: requiredLabel)
    }

    /// The error's words, said on the field (GAP-394).
    var fieldError: String? { KozmosFieldState.errorWords(inError: true, message: errorMessage) }

    /// The text field's VoiceOver name: the label, a wrapper's hidden one
    /// (GAP-493), or the placeholder.
    var fieldName: String { KozmosFieldState.name(label, orHidden: hiddenLabel) ?? label ?? placeholder }

    @ViewBuilder
    private var entryField: some View {
        #if canImport(UIKit) && !os(watchOS)
        KozmosChipInputTextField(
            text: typedText,
            placeholder: values.isEmpty ? placeholder : "",
            enabled: !drawsDisabled,
            readOnly: readOnly,
            label: fieldName,
            hint: fieldHint,
            error: fieldError,
            textColor: UIColor(textColor),
            hintColor: UIColor(hintColor),
            onReturn: submit,
            onDeleteInEmptyField: removeLast
        )
        #else
        TextField("", text: typedText, prompt: .kozmosHint(values.isEmpty ? placeholder : "", disabled: drawsDisabled))
            .textFieldStyle(.plain)
            .kozmosFont(.small, lineBox: false)
            .foregroundColor(textColor)
            .disabled(disabled)
            .onSubmit { _ = submit() }
            .modifier(KozmosChipInputDeleteKey(enabled: !locked, isEmpty: text.isEmpty, removeLast: removeLast))
            .accessibilityLabel(fieldName)
            .accessibilityHint(fieldHint)
            .kozmosFieldError(fieldError)
        #endif
    }

    /// The field's text: a comma or a line break in it adds what comes before.
    private var typedText: Binding<String> {
        Binding(
            get: { text },
            set: { next in
                guard !locked else { return }
                if let result = KozmosChipInputEdit.typed(next, into: values) {
                    apply(result)
                } else {
                    text = next
                }
            }
        )
    }

    /// Return: true when it added the text, false to leave it to the host.
    @discardableResult
    private func submit() -> Bool {
        guard !locked, let result = KozmosChipInputEdit.submitted(text, into: values) else { return false }
        apply(result)
        return true
    }

    private func removeLast() {
        guard !locked, let last = values.last, let next = KozmosChipInputEdit.deletedInEmptyField(values) else { return }
        values = next
        announce(removedLabel(last))
        trackRemoved(last)
    }

    private func remove(_ entry: String) {
        guard !locked else { return }
        values.removeAll { $0 == entry }
        announce(removedLabel(entry))
        trackRemoved(entry)
    }

    private func apply(_ result: KozmosChipInputEdit.Result) {
        if result.entries != values { values = result.entries }
        text = result.text
        if let duplicate = result.duplicate {
            announce(duplicateLabel(duplicate))
        } else if !result.added.isEmpty {
            announce(result.added.map(addedLabel).joined(separator: ", "))
        }
        // React's entry_added: one per entry added, never for one already in the field.
        for entry in result.added {
            trackEvent(KozmosAnalyticsEvent(eventName: "entry_added", component: "ChipInput", properties: ["value": entry]))
        }
    }

    /// React's entry_removed, for an entry removed by Delete or its chip's remove.
    private func trackRemoved(_ entry: String) {
        trackEvent(KozmosAnalyticsEvent(eventName: "entry_removed", component: "ChipInput", properties: ["value": entry]))
    }

    private func announce(_ words: String) {
        #if canImport(UIKit) && !os(watchOS)
        UIAccessibility.post(notification: .announcement, argument: words)
        #endif
    }

    private var effectiveStatus: KozmosInputStatus { error ? .error : status }

    private var supportingText: String? { errorMessage ?? helperText }

    private var fieldBackgroundColor: Color {
        KozmosFieldLook.fill(disabled: drawsDisabled, readOnly: readOnly)
    }

    private var fieldBorderColor: Color {
        switch effectiveStatus {
        case .error: return KozmosColors.primitivesColorsEmotionalDanger600
        case .warning: return KozmosColors.primitivesColorsEmotionalAlert800
        case .success: return KozmosColors.primitivesColorsEmotionalSuccess800
        case .default: return KozmosColors.semanticsBorderInput
        }
    }

    private var labelColor: Color {
        // The status's, or at rest the words' or the muted colour,
        // disabled or not, as React's FieldWrapper: only the field goes grey.
        switch effectiveStatus {
        case .error: return KozmosColors.semanticsEmotionDangerText
        case .warning: return KozmosColors.semanticsEmotionAlertText
        case .success: return KozmosColors.semanticsEmotionSuccessText
        case .default: return KozmosInk.default
        }
    }

    private var supportingTextColor: Color {
        // The status's, or at rest the words' or the muted colour,
        // disabled or not, as React's FieldWrapper: only the field goes grey.
        switch effectiveStatus {
        case .error: return KozmosColors.semanticsEmotionDangerText
        case .warning: return KozmosColors.semanticsEmotionAlertText
        case .success: return KozmosColors.semanticsEmotionSuccessText
        case .default: return KozmosColors.primitivesColorsForeground400
        }
    }

    /// The typed value: plain, as at rest, in every status (decision 255);
    /// the label and the message carry the status.
    var textColor: Color {
        KozmosFieldLook.words(disabled: drawsDisabled)
    }

    /// The empty field's hint, as `Text.kozmosHint` draws the others'.
    private var hintColor: Color {
        KozmosFieldLook.muted(disabled: drawsDisabled)
    }
}

#if canImport(UIKit) && !os(watchOS)
/// The text field. A `UITextField`, because SwiftUI's `TextField` hears no
/// Delete in an empty field from the on-screen keyboard, and the empty
/// field's Delete removes the last entry.
struct KozmosChipInputTextField: UIViewRepresentable {
    @Binding var text: String
    let placeholder: String
    let enabled: Bool
    let readOnly: Bool
    let label: String
    let hint: String
    let error: String?
    let textColor: UIColor
    let hintColor: UIColor
    let onReturn: () -> Bool
    let onDeleteInEmptyField: () -> Void

    func makeCoordinator() -> Coordinator { Coordinator(self) }

    func makeUIView(context: Context) -> KozmosChipInputUITextField {
        let field = KozmosChipInputUITextField()
        field.delegate = context.coordinator
        field.addTarget(context.coordinator, action: #selector(Coordinator.edited(_:)), for: .editingChanged)
        field.borderStyle = .none
        field.backgroundColor = .clear
        field.autocorrectionType = .no
        field.autocapitalizationType = .none
        field.returnKeyType = .done
        field.setContentHuggingPriority(.defaultLow, for: .horizontal)
        field.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
        return field
    }

    func updateUIView(_ field: KozmosChipInputUITextField, context: Context) {
        context.coordinator.parent = self
        if field.markedTextRange == nil, field.text != text { field.text = text }
        // `placeholder` alone is drawn in the system's own grey (GAP-549).
        // The colour is UIKit's dynamic one, so it follows the theme.
        field.attributedPlaceholder = NSAttributedString(string: placeholder, attributes: [.foregroundColor: hintColor])
        field.isEnabled = enabled
        field.textColor = textColor
        // The size of the fields drawn in SwiftUI, at the reader's text size.
        field.font = .systemFont(ofSize: KozmosTextStep.small.size(at: context.environment.dynamicTypeSize))
        // At its start edge whatever language it is in (`kozmosWordsAtStart`).
        field.textAlignment = context.environment.layoutDirection == .rightToLeft ? .right : .left
        field.onDeleteInEmptyField = { [weak field] in
            guard field?.isReadOnly == false else { return }
            onDeleteInEmptyField()
        }
        field.isReadOnly = readOnly
        // Said outright, so VoiceOver is given them however UIKit's own
        // accessibility is loaded, as OTPInput's field is.
        field.isAccessibilityElement = true
        field.accessibilityLabel = label
        field.accessibilityValue = text
        field.accessibilityHint = hint.isEmpty ? nil : hint
        field.errorWords = error
    }

    /// As wide as it is offered, one line tall, 44 at least: a text field
    /// otherwise takes every point of height it is offered.
    func sizeThatFits(_ proposal: ProposedViewSize, uiView: KozmosChipInputUITextField, context: Context) -> CGSize? {
        CGSize(width: proposal.width ?? 0, height: max(44, (uiView.font?.lineHeight ?? 0).rounded(.up)))
    }

    final class Coordinator: NSObject, UITextFieldDelegate {
        var parent: KozmosChipInputTextField

        init(_ parent: KozmosChipInputTextField) { self.parent = parent }

        @objc func edited(_ field: UITextField) {
            // Not while a keyboard composes: its marked text is not typed yet.
            guard field.markedTextRange == nil else { return }
            parent.text = field.text ?? ""
            // A change the app does not take is no change it is drawn for:
            // the field goes back to the app's text here.
            let kept = parent.text
            if field.text != kept { field.text = kept }
        }

        func textField(_ field: UITextField, shouldChangeCharactersIn range: NSRange, replacementString string: String) -> Bool {
            !parent.readOnly
        }

        func textFieldShouldReturn(_ field: UITextField) -> Bool {
            if !parent.onReturn() { field.resignFirstResponder() }
            return false
        }
    }
}

/// Hears Delete in the empty field, which `UITextField` otherwise ignores.
final class KozmosChipInputUITextField: KozmosErrorTextField {
    var onDeleteInEmptyField: (() -> Void)?
    var isReadOnly = false {
        didSet {
            guard isReadOnly != oldValue else { return }
            // Focused and read, with no keyboard, as a read-only field is.
            inputView = isReadOnly ? UIView() : nil
            if isFirstResponder { reloadInputViews() }
        }
    }

    override func deleteBackward() {
        if (text ?? "").isEmpty { onDeleteInEmptyField?() }
        super.deleteBackward()
    }
}
#else
/// Delete in the empty field removes the last entry, from a keyboard.
/// `onKeyPress` is macOS 14.
private struct KozmosChipInputDeleteKey: ViewModifier {
    let enabled: Bool
    let isEmpty: Bool
    let removeLast: () -> Void

    func body(content: Content) -> some View {
        if #available(macOS 14.0, *) {
            content.onKeyPress(.delete) {
                guard enabled, isEmpty else { return .ignored }
                removeLast()
                return .handled
            }
        } else {
            content
        }
    }
}
#endif
