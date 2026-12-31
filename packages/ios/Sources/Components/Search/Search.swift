import SwiftUI

/// A search field: a magnifying glass, the query, and — `clearable` — a clear
/// button at the trailing end while the field holds text (GAP-161, decision
/// 132), as React's `clearable` Search.
///
/// The clear is named by `clearLabel`, "Clear search" unless the product
/// gives its own words. Pressing it empties the binding, calls `onClear`,
/// sends `search_cleared` (no query: the query is never sent) and puts the
/// focus back in the field. Escape from a hardware keyboard clears the same
/// way while the field holds text (iOS 17 and later); with an empty field it
/// is left to the container. It is hidden while the field is disabled.
///
/// `label` is drawn over the field and names it to VoiceOver, as React's
/// and KozmosInput's are; without one the placeholder names it.
/// `error` puts it in error, as React's `error`, a flag or words (GAP-375):
/// the flag, or an `errorMessage` that says something. In error the field is
/// edged in danger 600, its label and its message, drawn under it, are the
/// danger text role, and the query, the magnifying glass and the clear stay
/// as at rest (decision 255); VoiceOver hears the message on the field, as
/// its hint.
///
/// Disabled (`.disabled`), it keeps its status, as React's does: its label,
/// its message and its edge are as they are enabled. The field itself is
/// background 100 with its query in foreground 400, as React's
/// `disabled:bg-muted disabled:text-muted-foreground`.
///
/// `readOnly` (GAP-448) draws the query read only, not disabled, as Input's
/// is (decision 222): at full strength, selectable, said "Read only", with no
/// clear, as React's. `required` draws FieldWrapper's mark beside the label
/// and is said "Required" (decision 265, GAP-469). `maxLength` takes at most
/// that many characters, as the browser's `maxlength` (GAP-471).
/// `submitLabel` is the keyboard's action key, React's `enterKeyHint`:
/// search, as a search field's is on the web (GAP-473). The keyboard's type,
/// capitals and autofill reach the field from the caller's
/// `.keyboardType`, `.textInputAutocapitalization` and `.textContentType`.
public struct KozmosSearch: View {
    @Binding var text: String
    let placeholder: String
    let label: String?
    let error: Bool
    let errorMessage: String?
    let clearable: Bool
    let clearLabel: String
    let onClear: (() -> Void)?
    let readOnly: Bool
    let readOnlyLabel: String
    let required: Bool
    let requiredLabel: String
    let maxLength: Int?
    let submitLabel: SubmitLabel

    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.kozmosAnalytics) private var trackEvent
    @FocusState private var focused: Bool

    /// The clear's hit target: as tall as the field, 44.
    static var clearHitArea: CGFloat { 44 }

    public init(
        text: Binding<String>,
        placeholder: String = "Search",
        label: String? = nil,
        error: Bool = false,
        errorMessage: String? = nil,
        clearable: Bool = false,
        clearLabel: String = "Clear search",
        onClear: (() -> Void)? = nil,
        readOnly: Bool = false,
        readOnlyLabel: String = KozmosFieldState.readOnlyLabel,
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel,
        maxLength: Int? = nil,
        submitLabel: SubmitLabel = .search
    ) {
        self.readOnly = readOnly
        self.readOnlyLabel = readOnlyLabel
        self.required = required
        self.requiredLabel = requiredLabel
        self.maxLength = maxLength
        self.submitLabel = submitLabel
        self._text = text
        self.placeholder = placeholder
        self.label = label
        self.error = error
        self.errorMessage = errorMessage
        self.clearable = clearable
        self.clearLabel = clearLabel
        self.onClear = onClear
    }

    var showsClear: Bool { clearable && isEnabled && !readOnly && !text.isEmpty }

    /// Read only and enabled: drawn read only, not disabled (decision 222).
    var drawsReadOnly: Bool { readOnly && isEnabled }

    /// In error: the flag, or words (GAP-375).
    var inError: Bool { KozmosFieldState.inError(error, message: errorMessage) }

    /// The field's edge: danger 600 in error, else the input border.
    var edgeColor: Color {
        inError ? KozmosColors.primitivesColorsEmotionalDanger600 : KozmosColors.semanticsBorderInput
    }

    /// The field's hint: "Required", then "Read only".
    var fieldHint: String {
        KozmosFieldState.hint(readOnly: readOnly, readOnlyLabel: readOnlyLabel, required: required, requiredLabel: requiredLabel)
    }

    /// The error's words, said on the field (GAP-394).
    var fieldError: String? { KozmosFieldState.errorWords(inError: inError, message: errorMessage) }

    public var body: some View {
        KozmosFieldFrame(label: label, message: inError ? errorMessage : nil, status: inError ? .error : .default,
                         required: required) {
            field
        }
    }

    private var field: some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            KozmosPartMark("search-md", size: 16, growsWith: .body, upTo: KozmosPartMark.boxLimit)
                .foregroundColor(KozmosFieldLook.muted(disabled: !isEnabled))

            if drawsReadOnly {
                KozmosReadOnlyValue(
                    text: text,
                    placeholder: placeholder,
                    textColor: KozmosInk.default,
                    placeholderColor: KozmosColors.primitivesColorsForeground400,
                    alignment: .leading,
                    accessibilityName: (label ?? "").isEmpty ? placeholder : (label ?? ""),
                    hint: fieldHint,
                    error: fieldError,
                    labelled: !(label ?? "").isEmpty
                )
            } else {
                // At most `maxLength` characters (GAP-471).
                KozmosLimitedText(text: $text, limit: maxLength) { (query: Binding<String>) in
                    TextField("", text: query, prompt: .kozmosHint(placeholder, disabled: !isEnabled))
                        .kozmosWordsAtStart()
                }
                    // Disabled, the query is in the disabled grey.
                    .foregroundColor(isEnabled ? nil : KozmosDisabledLook.ink)
                    .focused($focused)
                    .submitLabel(submitLabel)
                    .modifier(KozmosEscapeClears(enabled: showsClear, clear: clear))
                    .modifier(KozmosFieldName(label: label))
                    // Required and in error, said on the field (GAP-236,
                    // GAP-375, GAP-469).
                    .accessibilityHint(fieldHint)
                    .kozmosFieldError(fieldError)
            }

            if showsClear {
                Button(action: clear) {
                    // Pointr's x-close at 16, as the web's (decision 253).
                    KozmosCloseMark(size: 16)
                        .frame(width: Self.clearHitArea, height: Self.clearHitArea)
                        .contentShape(Rectangle())
                }
                .buttonStyle(KozmosFieldAction.style)
                .foregroundColor(KozmosFieldLook.muted(disabled: !isEnabled))
                .accessibilityLabel(clearLabel)
                // The button is the field's height and sits on its trailing
                // edge: the padding it would have is its own inset.
                .padding(.vertical, -KozmosDimensions.primitivesLayoutSpacing100)
                .padding(.trailing, -KozmosDimensions.primitivesLayoutSpacing150)
            }
        }
        .kozmosFont(.small, lineBox: false)
        // The field is 44 tall, the clear's target, with the clear or
        // without, so it does not grow when the first letter is typed.
        .frame(minHeight: Self.clearHitArea - 2 * KozmosDimensions.primitivesLayoutSpacing100)
        .padding(EdgeInsets(top: KozmosDimensions.primitivesLayoutSpacing100, leading: KozmosDimensions.primitivesLayoutSpacing150, bottom: KozmosDimensions.primitivesLayoutSpacing100, trailing: KozmosDimensions.primitivesLayoutSpacing150))
        // Disabled or read-only, filled (decisions 301 and 310); the edge
        // stays as enabled, the input border or danger 600.
        .background(KozmosFieldLook.fill(disabled: !isEnabled, readOnly: readOnly))
        .cornerRadius(KozmosDimensions.semanticsRadiusControl)
        .overlay(
            RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                .strokeBorder(edgeColor, lineWidth: 1)
        )
        .kozmosOverKeyboard(focused)
    }

    /// Empties the field through its binding, tells the product, and gives
    /// the field the focus back: the button it was on is gone.
    func clear() {
        text = ""
        onClear?()
        trackEvent(KozmosAnalyticsEvent(eventName: "search_cleared", component: "Search"))
        focused = true
    }
}

/// Escape clears the field while `enabled`, and is consumed; otherwise it is
/// left to the container. `onKeyPress` is iOS 17 and macOS 14.
private struct KozmosEscapeClears: ViewModifier {
    let enabled: Bool
    let clear: () -> Void

    func body(content: Content) -> some View {
        if #available(iOS 17.0, macOS 14.0, *) {
            content.onKeyPress(.escape) {
                guard enabled else { return .ignored }
                clear()
                return .handled
            }
        } else {
            content
        }
    }
}

#Preview("In error, with words") {
    VStack(spacing: 24) {
        KozmosSearch(text: .constant("Gate 12"), label: "Destination")
        KozmosSearch(text: .constant("Gate 99"), label: "Destination", errorMessage: "No place matches.")
    }
    .padding()
}
