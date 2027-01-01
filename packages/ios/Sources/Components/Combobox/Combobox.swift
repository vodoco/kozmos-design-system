import SwiftUI

/// Where Combobox's open list goes, as React's `popupLayout` (GAP-417).
public enum KozmosComboboxPopupLayout: String, CaseIterable, Sendable {
    /// Under the field, over the page, as wide as the field; over the field
    /// where there is more room. It opens as the field takes the focus, and
    /// the field keeps the focus and its keyboard. A press outside, Escape
    /// and focus that leaves the field close it.
    /// From iOS 17 the down and up arrows of a keyboard go through its rows,
    /// its commands too, and Return chooses, as on the web: the list is on a
    /// row from the start, which it fills, the choice while the field shows its
    /// name, else the first; closed, one press opens it and goes on from that
    /// row, or is on the choice. VoiceOver goes into
    /// them when the list is opened by the field's button. On a Mac it is as
    /// `inline`.
    case overlay

    /// In the page under the field, which it moves down; the default.
    case inline
}

public struct KozmosCombobox: View {
    @Binding public var value: String
    /// The text the app holds, or none: then the field holds its own, the
    /// choice's label until the visitor types, as React's does (GAP-643).
    private let heldText: Binding<String>?
    @State private var ownText: String
    @State private var typedByVisitor = false
    /// The visitor has typed since the list opened: false again as it closes.
    @State private var typedSinceOpen = false
    /// The choice's label, kept when its option leaves `options`.
    @State private var choiceName: String?
    /// What the field shows.
    public var inputValue: String {
        get { heldText?.wrappedValue ?? ownText }
        nonmutating set {
            if let heldText { heldText.wrappedValue = newValue } else { ownText = newValue }
        }
    }
    public let options: [KozmosListboxOption]
    public let label: String?
    public let placeholder: String
    public let disabled: Bool
    public let readOnly: Bool
    public let status: KozmosInputStatus
    public let error: Bool
    public let helperText: String?
    public let errorMessage: String?
    /// Said on the field while read only (GAP-235).
    let readOnlyLabel: String
    /// Said on the field while required, with the mark beside the label
    /// (decision 265, GAP-469).
    public let required: Bool
    let requiredLabel: String
    /// At most this many characters typed, as the browser's `maxlength`
    /// (GAP-471).
    public let maxLength: Int?
    public let emptyText: String
    public let clearable: Bool
    public let clearLabel: String
    public let openLabel: String
    public let closeLabel: String
    /// Disable only when the host already filtered/ranked the supplied options.
    public let filterLocally: Bool
    public let popupActions: [KozmosPickerAction]
    /// The field stands for several values that differ (GAP-153): no option
    /// is the choice, though the visitor may type a query. `KozmosMixedValue`
    /// has the whole of it.
    public let mixed: Bool
    public let mixedLabel: String
    public let onResetMixed: (() -> Void)?
    public let resetMixedLabel: String
    /// Where the open list goes: `overlay` opens it over what is under the
    /// field; see there.
    public let popupLayout: KozmosComboboxPopupLayout
    private let expanded: Binding<Bool>?
    /// Internal: set by `labelledByPart()`.
    private var drawsLabel = true
    /// Internal: set by `keepingTheChoiceFromAnalytics()`.
    private var tellsValue = true

    @State private var internalOpen: Bool
    @FocusState private var inputFocused: Bool
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.kozmosAnalytics) private var trackEvent

    /// Drawn disabled: by its own argument, or from outside it.
    private var drawsDisabled: Bool { disabled || !isEnabled }

    @AccessibilityFocusState private var inputAccessibilityFocused: Bool
    /// Whether the field had keyboard focus while the popup was open: only
    /// then does a command hand it back.
    @State private var restoresInputFocus = false
    /// The row of an overlaid list the keyboard's arrows went to last, until
    /// something is typed: closed and opened again, they go on from it, as
    /// from the web's active option.
    @State private var movedRow: String?
    /// VoiceOver is in an overlaid list, which the field's button opened.
    @State private var listEntered = false
    private var overlays: Bool {
        #if canImport(UIKit) && !os(watchOS)
        return popupLayout == .overlay
        #else
        return false
        #endif
    }
    private var isOpen: Bool { (expanded?.wrappedValue ?? internalOpen) && !disabled && !readOnly }
    private func setOpen(_ next: Bool) {
        if let expanded { expanded.wrappedValue = next } else { internalOpen = next }
    }

    public init(
        value: Binding<String> = .constant(""),
        inputValue: Binding<String>? = nil,
        options: [KozmosListboxOption],
        label: String? = nil,
        placeholder: String = "Select option",
        disabled: Bool = false,
        readOnly: Bool = false,
        status: KozmosInputStatus = .default,
        error: Bool = false,
        helperText: String? = nil,
        errorMessage: String? = nil,
        emptyText: String = "No results found",
        clearable: Bool = true,
        defaultOpen: Bool = false,
        clearLabel: String = "Clear selection",
        openLabel: String = "Open options",
        closeLabel: String = "Close options",
        filterLocally: Bool = true,
        popupActions: [KozmosPickerAction] = [],
        expanded: Binding<Bool>? = nil,
        mixed: Bool = false,
        mixedLabel: String = KozmosMixedValue.label,
        onResetMixed: (() -> Void)? = nil,
        resetMixedLabel: String = KozmosMixedValue.resetLabel,
        readOnlyLabel: String = KozmosFieldState.readOnlyLabel,
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel,
        maxLength: Int? = nil,
        popupLayout: KozmosComboboxPopupLayout = .inline
    ) {
        self.popupLayout = popupLayout
        self.readOnlyLabel = readOnlyLabel
        self.required = required
        self.requiredLabel = requiredLabel
        self.maxLength = maxLength
        self._value = value
        self.heldText = inputValue
        let name = Self.choice(of: mixed ? "" : value.wrappedValue, in: options).label
        self._ownText = State(initialValue: name ?? "")
        self._choiceName = State(initialValue: name)
        self.options = options
        self.label = label
        self.placeholder = placeholder
        self.disabled = disabled
        self.readOnly = readOnly
        self.status = status
        self.error = error
        self.helperText = helperText
        self.errorMessage = errorMessage
        self.emptyText = emptyText
        self.clearable = clearable
        self.clearLabel = clearLabel; self.openLabel = openLabel; self.closeLabel = closeLabel
        self._internalOpen = State(initialValue: defaultOpen)
        self.filterLocally = filterLocally
        self.popupActions = popupActions; self.expanded = expanded
        self.mixed = mixed; self.mixedLabel = mixedLabel
        self.onResetMixed = onResetMixed; self.resetMixedLabel = resetMixedLabel
    }

    /// The field with no label drawn: a part draws it in a row of its own, as
    /// a route's end does. The field still says it.
    func labelledByPart() -> Self {
        var field = self
        field.drawsLabel = false
        return field
    }

    /// The field whose choice analytics hears of and not which it was, as
    /// React's `includeValueInAnalytics={false}`: a route's end is where
    /// someone is or goes.
    func keepingTheChoiceFromAnalytics() -> Self {
        var field = self
        field.tellsValue = false
        return field
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            if let label, drawsLabel {
                // The field carries this name; heard here too, it is said twice.
                KozmosFieldLabel(text: label, required: required, color: labelColor)
                    .accessibilityHidden(true)
            }

            HStack(spacing: 0) {
                // Read only (decision 222): drawn read only, not disabled:
                // its value at full strength, selectable, said read only.
                if readOnly && !drawsDisabled {
                    KozmosReadOnlyValue(
                        text: inputValue,
                        placeholder: mixed ? mixedLabel : placeholder,
                        textColor: textColor,
                        placeholderColor: KozmosColors.primitivesColorsForeground400,
                        alignment: .leading,
                        accessibilityName: label ?? placeholder,
                        hint: fieldHint,
                        error: fieldError,
                        labelled: !(label ?? "").isEmpty
                    )
                    .accessibilityFocused($inputAccessibilityFocused)
                    .kozmosFont(.small, lineBox: false)
                    .padding(.leading, KozmosDimensions.primitivesLayoutSpacing150)
                    .frame(minHeight: 44)
                } else {
                    // At most `maxLength` characters (GAP-471).
                    KozmosLimitedText(text: editableInput, limit: maxLength) { (typed: Binding<String>) in
                        TextField("", text: typed, prompt: .kozmosHint(mixed ? mixedLabel : placeholder, disabled: drawsDisabled))
                            .kozmosWordsAtStart()
                    }
                        .modifier(KozmosComboboxKeys(isOn: overlays, press: press))
                        .focused($inputFocused)
                        .accessibilityFocused($inputAccessibilityFocused)
                        .modifier(KozmosFieldName(label: label, fallback: placeholder))
                        .disabled(disabled || readOnly)
                        // Required, read only and in error, said on the field
                        // (GAP-235, GAP-236, GAP-469).
                        .accessibilityHint(fieldHint)
                        .kozmosFieldError(fieldError)
                        .kozmosFont(.small, lineBox: false)
                        .foregroundColor(textColor)
                        .padding(.leading, KozmosDimensions.primitivesLayoutSpacing150)
                        .frame(minHeight: 44)
                        .kozmosFieldPress {
                            guard !drawsDisabled, !readOnly else { return }
                            listEntered = false
                            inputFocused = true
                            // Open already, a host's `expanded` hears nothing.
                            if !isOpen { setOpen(true) }
                        }
                }

                if clearable && !inputValue.isEmpty && !disabled && !readOnly {
                    Button(action: clearSelection) {
                        // Pointr's x-close at 16, as the web's (decision 253).
                        KozmosCloseMark(size: 16)
                            .frame(width: 44, height: 44)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(KozmosFieldAction.style)
                    .foregroundColor(KozmosFieldLook.muted(disabled: drawsDisabled))
                    .accessibilityLabel(clearLabel)
                }

                Button(action: toggleOpen) {
                    KozmosPartMark("chevron-down", size: 16, growsWith: .subheadline, upTo: KozmosPartMark.boxLimit)
                        .rotationEffect(.degrees(isOpen ? 180 : 0))
                        .frame(width: 44, height: 44)
                        .contentShape(Rectangle())
                }
                .buttonStyle(KozmosFieldAction.style)
                .disabled(disabled || readOnly)
                .foregroundColor(KozmosFieldLook.muted(disabled: drawsDisabled || readOnly))
                .accessibilityLabel(isOpen ? closeLabel : openLabel)
            }
            // 44 tall, and taller where the reader's text is.
            .frame(maxWidth: .infinity, minHeight: 44)
            .background(fieldBackgroundColor)
            .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
            .overlay(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                    .strokeBorder(fieldBorderColor, lineWidth: 1)
            )
            .kozmosOverKeyboard(inputFocused)
            #if canImport(UIKit) && !os(watchOS)
            // With nothing in it, there is no list, as on the web.
            .modifier(KozmosFieldPopup(isPresented: isOpen && overlays && listSays, isEntered: listEntered,
                                       onDismiss: { setOpen(false) }) {
                ScrollViewReader { rows in
                    openList.onChange(of: activeRow) { value in
                        if let value { rows.scrollTo(value) }
                    }
                    // Opened by an arrow, it has its row already.
                    .task { if let movedRow { rows.scrollTo(movedRow) } }
                }
            })
            #endif

            if isOpen && !overlays {
                openList
            }

            if KozmosMixedValue.showsReset(mixed: mixed, onReset: onResetMixed, disabled: disabled, readOnly: readOnly) {
                KozmosMixedReset(label: resetMixedLabel, action: resetMixed)
            }

            if let supportingText = supportingText, !supportingText.isEmpty {
                Text(supportingText)
                    .kozmosFont(.small)
                    .foregroundColor(supportingTextColor)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        // Closed while it cannot be used, from its first appearance and
        // whenever it stops being usable, so it does not open by itself when
        // it is usable again: React's closes on mount and on change, through
        // an effect. Hidden but left open, a field that started disabled or
        // read-only with `defaultOpen`, or was made so while open, showed its
        // list again by itself. A host's `expanded` is the host's: hidden
        // while the field cannot be used, never written here.
        .onAppear { if disabled || readOnly { internalOpen = false } }
        // Turning mixed (GAP-153), the field's text goes with its choice, as
        // React's does. Only on the turn: appearing again (a rotation, a list
        // scrolled back, a tab returned to) leaves a query typed while mixed.
        .onChange(of: mixed) { nowMixed in
            if nowMixed { inputValue = "" }
        }
        .onChange(of: disabled || readOnly) { locked in
            if locked { internalOpen = false }
        }
        // Another search starts on its own first match.
        .onChange(of: showsName ? "" : inputValue) { _ in movedRow = nil }
        // A new choice puts its label in the field's own text; a new label for
        // the same one does while the visitor has typed nothing of their own.
        .onChange(of: choice) { [choice] next in
            let changed = next.value != choice.value
            choiceName = next.label ?? (changed ? nil : choiceName)
            guard heldText == nil else { return }
            guard next.label == nil ? changed && !typedByVisitor : changed || !typedByVisitor else { return }
            ownText = next.label ?? ""
            typedByVisitor = false
        }
        .kozmosSaysAsItComes(saysEmpty)
        .onChange(of: isOpen) { open in
            if open {
                restoresInputFocus = inputFocused
                // On the choice's name, the list opens on the choice.
                if showsName { movedRow = nil }
                return
            }
            typedSinceOpen = false
            if listEntered { inputAccessibilityFocused = true }
            listEntered = false
        }
        .onChange(of: inputFocused) { focused in
            if focused && isOpen { restoresInputFocus = true }
            // Over the page the list is the field's while it has the focus,
            // as on the web.
            guard overlays, !disabled, !readOnly, focused != isOpen else { return }
            listEntered = false
            setOpen(focused)
        }
    }

    /// Whether an open list has anything in it: not where the words for an
    /// empty one are under the field already.
    private var listSays: Bool { !filteredOptions.isEmpty || !popupActions.isEmpty || emptyText != supportingText }

    /// The words for an empty list, while VoiceOver hears of them from the
    /// field alone: taken to the list, it reads them there.
    private var saysEmpty: String? {
        isOpen && filteredOptions.isEmpty && emptyText != supportingText && !listEntered ? emptyText : nil
    }

    @ViewBuilder private var openList: some View {
        if filteredOptions.isEmpty && popupActions.isEmpty {
            if emptyText != supportingText {
                Text(emptyText)
                    .kozmosFont(.small)
                    .foregroundColor(KozmosColors.primitivesColorsForeground400)
                    // Its words start where an option's would.
                    .padding(KozmosOptionPanel.inset + KozmosDimensions.primitivesLayoutSpacing150)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .kozmosOptionPanel()
            }
        } else {
            KozmosListbox(
                options: filteredOptions,
                selectedValues: listboxSelection,
                multiple: false,
                disabled: disabled || readOnly,
                maxHeight: 256,
                actions: popupActions.map { action in
                    KozmosPickerAction(id: action.id, label: action.label, disabled: action.disabled, iconName: action.iconName) { run(action) }
                },
                emptyText: emptyText == supportingText ? nil : emptyText,
                activeValue: overlays ? activeRow : nil
            ) { _, option in
                guard !disabled, !readOnly, !option.disabled else { return }
                inputValue = option.label
                typedByVisitor = false
                setOpen(false)
            }
            .openedByField()
        }
    }

    /// The option chosen, and its label where it is among the options.
    private struct Choice: Equatable { let value: String, label: String? }
    private var choice: Choice { Self.choice(of: mixed ? "" : value, in: options) }
    private static func choice(of value: String, in options: [KozmosListboxOption]) -> Choice {
        Choice(value: value, label: value.isEmpty ? nil : options.first { $0.value == value }?.label)
    }

    /// Whether the field's text is the chosen option's name, and the visitor
    /// has typed none since the list opened. A name is not a search: the list
    /// filtered by it hid every other choice (GAP-588). A choice that was never
    /// among the options has no name; its text is one unless the visitor wrote it.
    static func isName(_ text: String, of value: String, called name: String?, typedByVisitor: Bool, typedSinceOpen: Bool) -> Bool {
        guard !value.isEmpty, !typedSinceOpen else { return false }
        return name.map { $0 == text } ?? !typedByVisitor
    }

    private var showsName: Bool {
        Self.isName(inputValue, of: choice.value, called: choiceName, typedByVisitor: typedByVisitor, typedSinceOpen: typedSinceOpen)
    }

    /// In the order the list draws them, which the arrows follow.
    var filteredOptions: [KozmosListboxOption] {
        KozmosListboxOption.byGroup(matchingOptions, all: options)
    }

    private var matchingOptions: [KozmosListboxOption] {
        guard filterLocally, !showsName else { return options }
        let query = inputValue.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !query.isEmpty else { return options }
        return options.filter { option in
            option.label.lowercased().contains(query)
                || option.value.lowercased().contains(query)
                || (option.description?.lowercased().contains(query) ?? false)
        }
    }

    /// "Required", then "Read only" (GAP-235, GAP-469).
    var fieldHint: String {
        KozmosFieldState.hint(readOnly: readOnly, readOnlyLabel: readOnlyLabel, required: required, requiredLabel: requiredLabel)
    }

    /// The error's words, said on the field (GAP-394).
    var fieldError: String? { KozmosFieldState.errorWords(inError: effectiveStatus == .error, message: errorMessage) }

    // UIKit may write the unchanged text while focus moves away. Commands must
    // not look like a new host search request merely because they close a picker.
    // Open only for user edits, not host updates after selection or a command.
    private var editableInput: Binding<String> {
        Binding(get: { inputValue }, set: { next in
            guard !disabled, !readOnly, next != inputValue else { return }
            inputValue = next
            typedByVisitor = heldText == nil
            typedSinceOpen = true
            movedRow = nil
            listEntered = false
            setOpen(true)
        })
    }

    /// What the list shows chosen, and takes a choice into: a press of a row
    /// and the keyboard's Return both come here, the choice it has included.
    private var listboxSelection: Binding<[String]> {
        // Mixed, no option is the choice: none is checked.
        Binding(get: { mixed || value.isEmpty ? [] : [value] }, set: {
            guard !disabled, !readOnly, let chosen = $0.first else { return }
            setOpen(false)
            trackEvent(KozmosAnalyticsEvent(eventName: "option_selected", component: "Combobox", properties: tellsValue ? ["value": chosen] : nil))
            value = chosen
        })
    }

    private func run(_ action: KozmosPickerAction) {
        guard !disabled, !readOnly, !action.disabled else { return }
        // Focusing a field that did not have focus raises the keyboard
        // over the map a command may be sending the visitor to.
        if restoresInputFocus { inputFocused = true }
        inputAccessibilityFocused = true
        setOpen(false)
        action.action()
    }

    private func toggleOpen() {
        guard !disabled, !readOnly else { return }
        listEntered = !isOpen && overlays && KozmosVoiceOver.explores()
        setOpen(!isOpen)
    }

    /// A key of a hardware keyboard, in the field of an overlaid list, as on
    /// the web; false leaves it to the field.
    private func press(_ key: KozmosComboboxKey) -> Bool {
        guard !disabled, !readOnly else { return false }
        let options = filteredOptions.filter { !$0.disabled }
        let commands = validPickerActions(popupActions).filter { !$0.disabled }
        let active = activeRow
        switch key {
        case .down, .up:
            // One press opens it and goes on to a row; on the choice's name it
            // opens on the choice, whichever arrow opens it.
            let opensOnChoice = !isOpen && showsName
            let next = opensOnChoice ? Self.firstRow(of: filteredOptions, from: choice.value) : Self.row(after: active, in: reachableRows, back: key == .up)
            if !isOpen { setOpen(true) }
            movedRow = next
            if let name = options.first(where: { $0.value == next }).map(KozmosListbox.accessibilityLabel(for:))
                ?? commands.first(where: { $0.rowKey == next })?.label {
                KozmosVoiceOver.say(name, false)
            }
        case .escape:
            guard isOpen else { return false }
            setOpen(false)
        case .return:
            guard isOpen else { return false }
            if let option = options.first(where: { $0.value == active }) {
                listboxSelection.wrappedValue = [option.value]
                inputValue = option.label
                typedByVisitor = false
            } else if let command = commands.first(where: { $0.rowKey == active }) {
                run(command)
            } else {
                return false
            }
        }
        return true
    }

    /// The rows the arrows go through, in order: what can be chosen, and then
    /// the commands that can be run.
    private var reachableRows: [String] {
        filteredOptions.filter { !$0.disabled }.map(\.value) + validPickerActions(popupActions).filter { !$0.disabled }.map(\.rowKey)
    }

    /// The row an open list is on, which is drawn, Return chooses and an arrow
    /// goes on from: the one the arrows went to, while it can be reached, else
    /// the one it starts on. React's active option.
    private var activeRow: String? {
        if let movedRow, reachableRows.contains(movedRow) { return movedRow }
        return Self.firstRow(of: filteredOptions, from: showsName ? choice.value : nil)
    }

    /// The row a list starts on, React's `firstAutomaticKey`: the choice while
    /// the field shows its name, the next that can be chosen where it cannot,
    /// else the first that can. Never a command, which runs only where the
    /// visitor goes to it.
    static func firstRow(of options: [KozmosListboxOption], from chosen: String?) -> String? {
        let start = options.firstIndex { $0.value == chosen } ?? 0
        return (options[start...].first { !$0.disabled } ?? options.first { !$0.disabled })?.value
    }

    /// The row an arrow goes to: the next, or the one before, round the ends;
    /// from none, the first or the last.
    static func row(after row: String?, in rows: [String], back: Bool) -> String? {
        guard let at = rows.firstIndex(where: { $0 == row }) else { return back ? rows.last : rows.first }
        return rows[(at + (back ? rows.count - 1 : 1)) % rows.count]
    }

    /// Back to the several values: the text goes with the choice, typed or
    /// not, and VoiceOver goes to the field.
    private func resetMixed() {
        inputValue = ""
        setOpen(false)
        inputAccessibilityFocused = true
        onResetMixed?()
    }

    private func clearSelection() {
        guard !disabled, !readOnly else { return }
        // Mixed, there is no choice to clear, only the query: an empty choice
        // would read as an edit that empties the property across the
        // selection (GAP-153).
        if !mixed {
            trackEvent(KozmosAnalyticsEvent(eventName: "selection_cleared", component: "Combobox", properties: [:]))
            value = ""
        }
        inputValue = ""
        typedByVisitor = false
        setOpen(false)
    }

    private var effectiveStatus: KozmosInputStatus {
        error ? .error : status
    }

    private var supportingText: String? {
        errorMessage ?? helperText
    }

    private var fieldBackgroundColor: Color {
        KozmosFieldLook.fill(disabled: drawsDisabled, readOnly: readOnly)
    }

    private var fieldBorderColor: Color {
        switch effectiveStatus {
        case .error:
            return KozmosColors.primitivesColorsEmotionalDanger600
        case .warning:
            return KozmosColors.primitivesColorsEmotionalAlert800
        case .success:
            return KozmosColors.primitivesColorsEmotionalSuccess800
        case .default:
            return KozmosColors.semanticsBorderInput
        }
    }

    private var labelColor: Color {
        // The status's, or at rest the words' or the muted colour,
        // disabled or not, as React's FieldWrapper: only the field goes grey.
        switch effectiveStatus {
        case .error:
            return KozmosColors.semanticsEmotionDangerText
        case .warning:
            return KozmosColors.semanticsEmotionAlertText
        case .success:
            return KozmosColors.semanticsEmotionSuccessText
        case .default:
            return KozmosInk.default
        }
    }

    private var supportingTextColor: Color {
        // The status's, or at rest the words' or the muted colour,
        // disabled or not, as React's FieldWrapper: only the field goes grey.
        switch effectiveStatus {
        case .error:
            return KozmosColors.semanticsEmotionDangerText
        case .warning:
            return KozmosColors.semanticsEmotionAlertText
        case .success:
            return KozmosColors.semanticsEmotionSuccessText
        case .default:
            return KozmosColors.primitivesColorsForeground400
        }
    }

    /// The typed value: plain, as at rest, in every status (decision 255);
    /// the label and the message carry the status.
    var textColor: Color {
        KozmosFieldLook.words(disabled: drawsDisabled)
    }
}

enum KozmosComboboxKey { case down, up, escape, `return` }

/// The keys of a hardware keyboard, heard before the field has them, from iOS
/// 17: an overlaid list's field's, and those of the field a route's point is
/// looked for in.
struct KozmosComboboxKeys: ViewModifier {
    let isOn: Bool
    let press: (KozmosComboboxKey) -> Bool

    @ViewBuilder func body(content: Content) -> some View {
        if #available(iOS 17.0, macOS 14.0, *), isOn {
            content.onKeyPress(keys: [.downArrow, .upArrow, .escape, .return]) { key in
                let which: KozmosComboboxKey
                switch key.key {
                case .downArrow: which = .down
                case .upArrow: which = .up
                case .escape: which = .escape
                default: which = .return
                }
                return press(which) ? .handled : .ignored
            }
        } else {
            content
        }
    }
}
