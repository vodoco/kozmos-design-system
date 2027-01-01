import SwiftUI

/// The SDK's search row: a magnifier, the query, and a clear once there is
/// one.
///
/// Disabled (`.disabled`), the query takes no typing and is drawn in the
/// disabled grey, and its clear is drawn at half and takes no tap, as
/// React's disabled clear. `readOnly` (GAP-449) draws the query read only, as
/// Input's (decision 222): at full strength, selectable, said "Read only",
/// with its clear drawn at half and inert, as React's. `clearLabel` names the
/// clear in the product's language. `required` is said "Required"
/// (decision 265, GAP-469): the row has no label to mark. `maxLength` takes
/// at most that many characters, as the browser's `maxlength` (GAP-471).
/// `submitLabel` is the keyboard's action key, React's `enterKeyHint`:
/// search, as a `type="search"` field's (GAP-473), and a press of it sends
/// `search_initiated` with the visitor's words as `query`. The keyboard's type,
/// capitals and autofill reach the field from the caller's
/// `.keyboardType`, `.textInputAutocapitalization` and `.textContentType`.
public struct KozmosSearchBar<Trailing: View>: View {
    @Environment(\.kozmosAnalytics) var trackEvent
    @Environment(\.isEnabled) private var isEnabled
    @Binding var text: String
    let placeholder: String
    let onClear: (() -> Void)?
    let clearLabel: String
    let readOnly: Bool
    let readOnlyLabel: String
    let required: Bool
    let requiredLabel: String
    let maxLength: Int?
    let submitLabel: SubmitLabel
    /// The host's focus for the field, so a sheet can open when the field is
    /// tapped and the host can end the search from a Cancel of its own.
    let focused: FocusState<Bool>.Binding?
    /// What sits at the end of the search row — the assistant's button, in the
    /// SDK's sheet. The row is the component's, not the caller's: composed by
    /// hand the pair ends up on two lines the moment the row is narrow, and on
    /// the web it did exactly that. Nothing here can put them apart.
    let trailing: Trailing

    public init(
        text: Binding<String>,
        placeholder: String = "Search...",
        focused: FocusState<Bool>.Binding? = nil,
        onClear: (() -> Void)? = nil,
        clearLabel: String = "Clear search",
        readOnly: Bool = false,
        readOnlyLabel: String = KozmosFieldState.readOnlyLabel,
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel,
        maxLength: Int? = nil,
        submitLabel: SubmitLabel = .search,
        @ViewBuilder trailing: () -> Trailing
    ) {
        self._text = text
        self.placeholder = placeholder
        self.focused = focused
        self.onClear = onClear
        self.clearLabel = clearLabel
        self.readOnly = readOnly
        self.readOnlyLabel = readOnlyLabel
        self.required = required
        self.requiredLabel = requiredLabel
        self.maxLength = maxLength
        self.submitLabel = submitLabel
        self.trailing = trailing()
    }

    /// Read only and enabled: drawn read only, not disabled (decision 222).
    var drawsReadOnly: Bool { readOnly && isEnabled }

    /// The clear takes a tap: not while disabled or read only, as React's
    /// `disabled={disabled || readOnly}`.
    var clearTakesTap: Bool { isEnabled && !readOnly }

    /// What VoiceOver hears after the field: "Required", then "Read only".
    var fieldHint: String {
        KozmosFieldState.hint(readOnly: readOnly, readOnlyLabel: readOnlyLabel, required: required, requiredLabel: requiredLabel)
    }

    public var body: some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            field_row
            trailing
        }
    }

    private var field_row: some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            // Decoration: the field says what it is.
            KozmosPartMark("search-md", size: 18)
                .foregroundColor(KozmosColors.primitivesColorsForeground400)
            
            field
                .onSubmit {
                    trackEvent(KozmosAnalyticsEvent(eventName: "search_initiated", component: "SearchBar", properties: ["query": text]))
                }
                
            if !text.isEmpty {
                Button(action: {
                    trackEvent(KozmosAnalyticsEvent(eventName: "search_cleared", component: "SearchBar"))
                    text = ""
                    onClear?()
                }) {
                    // A 24 grey circle to see; the 44 button around it to hit.
                    // Pointr's x-close at 14, as the web's (decision 253), in
                    // React's muted pair: the muted fill, background/100, and
                    // the muted foreground, foreground/400 (GAP-521).
                    KozmosCloseMark(size: 14)
                        .foregroundColor(KozmosColors.primitivesColorsForeground400)
                        .frame(width: KozmosDimensions.primitivesLayoutSizing300, height: KozmosDimensions.primitivesLayoutSizing300)
                        .background(Circle().fill(KozmosColors.primitivesColorsBackground100))
                        .frame(width: 44, height: 44)
                        .contentShape(Rectangle())
                }
                // Inert, drawn at half (decision 267): its circle is the
                // disabled fill already. SwiftUI's plain style halved it again.
                .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: Circle()))
                .disabled(!clearTakesTap)
                .opacity(clearTakesTap ? 1 : 0.5)
                .accessibilityLabel(clearLabel)
                .transition(KozmosTransitions.reveal)
            }
        }
        // The clear circle comes and goes on the quick motion, not at once.
        .animation(KozmosMotion.quick, value: text.isEmpty)
        .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150)
        .kozmosFont(.small, lineBox: false)
        // 44 tall: a control's height, the prototype's field. Taller where
        // the reader's text is.
        .frame(minHeight: 44)
        .background(KozmosColors.primitivesColorsBackground0)
        .cornerRadius(KozmosDimensions.semanticsRadiusControl)
        // React's `border-input`, inside the 44 as its border-box is: on a dark
        // sheet the shadow does not show, so this is the field's edge (GAP-556).
        .overlay(
            RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                .strokeBorder(KozmosColors.semanticsBorderInput, lineWidth: 1)
                .allowsHitTesting(false)
        )
        .kozmosElevation(KozmosShadows.semanticsElevationFloating)
        .kozmosOverKeyboard()
        // No outer margins. A component that pads itself decides its caller's
        // layout for them, and here it meant the field could never sit the same
        // distance from the top of a sheet as it did from the sides.
    }

    @ViewBuilder private var field: some View {
        if drawsReadOnly {
            KozmosReadOnlyValue(
                text: text,
                placeholder: placeholder,
                textColor: KozmosInk.default,
                placeholderColor: KozmosColors.primitivesColorsForeground400,
                alignment: .leading,
                accessibilityName: placeholder,
                hint: fieldHint,
                labelled: false
            )
        } else {
            // At most `maxLength` characters (GAP-471).
            KozmosLimitedText(text: $text, limit: maxLength) { (query: Binding<String>) in
                if let focused {
                    TextField("", text: query, prompt: .kozmosHint(placeholder)).focused(focused)
                } else {
                    TextField("", text: query, prompt: .kozmosHint(placeholder))
                }
            }
            .kozmosWordsAtStart()
            .submitLabel(submitLabel)
            // Disabled, the query is in the disabled grey, as Search's.
            .foregroundColor(isEnabled ? nil : KozmosDisabledLook.ink)
            // Required, said on the field (GAP-469).
            .modifier(KozmosFieldName(label: nil))
            .accessibilityHint(fieldHint)
        }
    }
}

extension KozmosSearchBar where Trailing == EmptyView {
    /// A field with nothing after it. `EmptyView` here is the whole content of
    /// the trailing slot, not a child of a layout that would mis-measure it.
    public init(
        text: Binding<String>,
        placeholder: String = "Search...",
        focused: FocusState<Bool>.Binding? = nil,
        onClear: (() -> Void)? = nil,
        clearLabel: String = "Clear search",
        readOnly: Bool = false,
        readOnlyLabel: String = KozmosFieldState.readOnlyLabel,
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel,
        maxLength: Int? = nil,
        submitLabel: SubmitLabel = .search
    ) {
        self.init(
            text: text,
            placeholder: placeholder,
            focused: focused,
            onClear: onClear,
            clearLabel: clearLabel,
            readOnly: readOnly,
            readOnlyLabel: readOnlyLabel,
            required: required,
            requiredLabel: requiredLabel,
            maxLength: maxLength,
            submitLabel: submitLabel,
            trailing: { EmptyView() }
        )
    }

}
