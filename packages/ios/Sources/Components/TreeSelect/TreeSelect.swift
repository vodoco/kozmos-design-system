import SwiftUI

/// A field that picks one item of a tree (GAP-322), React's `TreeSelect`: a
/// client's type under its sector, a place under its building. It is
/// `KozmosSelect`'s field, showing the names from the top of the tree to the
/// choice, and a `KozmosTree` in the list it opens. For a flat list use
/// `KozmosSelect`, or `KozmosCombobox` to search one; it has no search.
///
/// `value` is the chosen node's `id`, or `""` for none, and one that is not in
/// `nodes` shows the `placeholder`. Give each node an `id` of its own: a node
/// made without one has a new one each time. A path longer than the field is
/// cut at its start, so the choice itself is whole.
///
/// The list opens over the page, at the choice, with the branches over it open
/// and its row in view. Each row keeps a place for the choice's check at its
/// end, after the node's `meta`. A node's own icon is drawn, and the folder
/// and the file a tree draws where it has none are not.
///
/// Every row can be chosen, and a parent opens by its arrow. With
/// `leavesOnly` only a row with nothing under it can be, and a press anywhere
/// on a parent opens or closes it. A node with `isDisabled` is never chosen.
/// The choice it has already closes the list and is no change.
///
/// VoiceOver hears one button named by its label, with the path as its value,
/// "Healthcare, Clinic", and is taken to the choice as the list opens. From
/// iOS 17 a keyboard's Up and Down move through the rows, Right and Left open
/// and close a branch, letters find a row, Return or Space chooses it and
/// Escape closes the list. Moving never chooses.
public struct KozmosTreeSelect: View {
    let nodes: [KozmosTreeNode]
    @Binding var value: String
    let leavesOnly: Bool
    let label: String?
    let placeholder: String
    let description: String?
    let required: Bool
    let requiredLabel: String
    let error: Bool
    let errorMessage: String?
    let readOnly: Bool
    let readOnlyLabel: String
    let stateLabels: KozmosTreeStateLabels
    private let expanded: Binding<Bool>?

    @State private var internalOpen: Bool
    /// The keyboard was on the field as the list opened, and goes back to it.
    @State private var restoresFocus = false
    @FocusState private var isFocused: Bool
    @AccessibilityFocusState private var isSpoken: Bool
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.kozmosHiddenFieldLabel) private var hiddenLabel
    @Environment(\.kozmosAnalytics) private var trackEvent

    /// - Parameters:
    ///   - leavesOnly: Only a row with no rows under it can be chosen.
    ///   - error: In error, with its edge alone; an `errorMessage` that says
    ///     something is an error too, and is said under the field.
    ///   - readOnly: The choice can be read and not changed: the field has a
    ///     read-only field's grey, its words in full ink, and does not open.
    ///   - expanded: Whether the list is open, where the app holds it. Without
    ///     it the field does, from `defaultOpen`.
    ///   - stateLabels: What VoiceOver hears of a branch in the list, English
    ///     by default, as `KozmosTree` takes it.
    public init(
        nodes: [KozmosTreeNode],
        value: Binding<String>,
        leavesOnly: Bool = false,
        label: String? = nil,
        placeholder: String = "Select option",
        description: String? = nil,
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel,
        error: Bool = false,
        errorMessage: String? = nil,
        readOnly: Bool = false,
        readOnlyLabel: String = KozmosFieldState.readOnlyLabel,
        expanded: Binding<Bool>? = nil,
        defaultOpen: Bool = false,
        stateLabels: KozmosTreeStateLabels = KozmosTreeStateLabels()
    ) {
        self.nodes = nodes
        self._value = value
        self.leavesOnly = leavesOnly
        self.label = label
        self.placeholder = placeholder
        self.description = description
        self.required = required
        self.requiredLabel = requiredLabel
        self.error = error
        self.errorMessage = errorMessage
        self.readOnly = readOnly
        self.readOnlyLabel = readOnlyLabel
        self.expanded = expanded
        self._internalOpen = State(initialValue: defaultOpen)
        self.stateLabels = stateLabels
    }

    private var isLocked: Bool { !isEnabled || readOnly }
    private var isOpen: Bool { (expanded?.wrappedValue ?? internalOpen) && !isLocked }

    private func setOpen(_ next: Bool) {
        guard !isLocked, next != isOpen else { return }
        if let expanded { expanded.wrappedValue = next } else { internalOpen = next }
    }

    /// Set to `node`, where it is another, and closed.
    func choose(_ node: KozmosTreeNode) {
        if node.id != value {
            trackEvent(KozmosAnalyticsEvent(eventName: "option_selected", component: "TreeSelect", properties: ["value": node.id]))
            value = node.id
        }
        setOpen(false)
    }

    private var isInError: Bool { KozmosFieldState.inError(error, message: errorMessage) }

    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            if let label, !label.isEmpty {
                // The field carries this name; heard here too, it is said twice.
                KozmosFieldLabel(text: label, required: required, color: isInError ? KozmosColors.semanticsEmotionDangerText : KozmosInk.default)
                    .accessibilityHidden(true)
            }
            KozmosFieldDescription(description)
            field
                .accessibilityHint(Text(verbatim: KozmosFieldState.hint(
                    readOnly: readOnly && isEnabled, readOnlyLabel: readOnlyLabel, required: required, requiredLabel: requiredLabel)))
                .kozmosFieldError(KozmosFieldState.errorWords(inError: isInError, message: errorMessage))
                .kozmosTakesHiddenLabel(unless: label)
                .accessibilityFocused($isSpoken)
                #if canImport(UIKit) && !os(watchOS)
                .modifier(KozmosFieldPopup(isPresented: isOpen, isEntered: true, isModal: true, leastWidth: KozmosTreeSelectList.leastWidth,
                                           onDismiss: { setOpen(false) }) { list })
                #endif
            #if !canImport(UIKit) || os(watchOS)
            if isOpen { list }
            #endif
            if let errorMessage, !errorMessage.isEmpty {
                Text(errorMessage)
                    .kozmosFont(.small)
                    .foregroundColor(KozmosColors.semanticsEmotionDangerText)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        // Closed while it cannot be used, from its first appearance, so it does
        // not open by itself when it can be again, as Combobox. An app's own
        // `expanded` is the app's: hidden meanwhile, never written here.
        .onAppear { if isLocked { internalOpen = false } }
        .onChange(of: isLocked) { if $0 { internalOpen = false } }
        .onChange(of: isOpen) { open in
            if open {
                restoresFocus = isFocused
            } else {
                isSpoken = true
                if restoresFocus { isFocused = true }
            }
        }
    }

    @ViewBuilder private var field: some View {
        let names = KozmosTreePath.nodes(to: value, in: nodes).map(\.value)
        let name = KozmosFieldState.name(label, orHidden: hiddenLabel)
        let said = names.isEmpty ? placeholder : names.joined(separator: ", ")
        let drawn = KozmosSelectField(value: names.isEmpty ? nil : said, placeholder: placeholder, disabled: !isEnabled, error: isInError)
            .inTree(names, name: name, readOnly: readOnly && isEnabled)
        if readOnly && isEnabled {
            drawn
        } else {
            Button { setOpen(!isOpen) } label: { drawn }
                .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)))
                .focused($isFocused)
                .accessibilityLabel(Text(verbatim: name ?? said))
                .accessibilityValue(Text(verbatim: name == nil ? "" : said))
        }
    }

    private var list: some View {
        KozmosTreeSelectList(nodes: nodes, value: value, leavesOnly: leavesOnly,
                             label: KozmosFieldState.name(label, orHidden: hiddenLabel) ?? placeholder, stateLabels: stateLabels,
                             onChoose: choose, onEscape: { setOpen(false) })
    }
}

private extension KozmosSelectField {
    func inTree(_ names: [String], name: String?, readOnly: Bool) -> Self {
        var field = self
        field.inTree = InTree(names: names, name: name, readOnly: readOnly)
        return field
    }
}

/// The names from the top of a tree to a choice, on one line, cut at its start
/// where it is too long. The path runs as the app does, whatever letters its
/// names are in: each name is isolated (U+2068 to U+2069), and a mark of the
/// app's direction starts the line, or names in letters that run the other way
/// would join into one run, with the choice at the end that is cut. All of that
/// is drawn, and VoiceOver hears the names alone.
struct KozmosTreePath: View {
    let names: [String]
    @Environment(\.layoutDirection) private var direction

    var body: some View {
        Text(verbatim: Self.drawn(names, rightToLeft: direction == .rightToLeft)).truncationMode(.head)
    }

    static func drawn(_ names: [String], rightToLeft: Bool) -> String {
        (rightToLeft ? "\u{200F}" : "\u{200E}") + names.map { "\u{2068}\($0)\u{2069}" }.joined(separator: " › ")
    }

    /// From the top of the tree to the node `id`; none where it is not in it. A
    /// section is a heading over its items, and none of their path.
    static func nodes(to id: String, in nodes: [KozmosTreeNode]) -> [KozmosTreeNode] {
        guard !id.isEmpty, let path = KozmosTreeChecks.path(to: id, in: nodes), path.last?.isSection == false else { return [] }
        return path.filter { !$0.isSection }
    }
}

/// The list: a tree in the panel an option's list is in, 12 round its rows, at
/// the choice.
struct KozmosTreeSelectList: View {
    /// A tree needs more room than a short field gives it: the web's 16rem.
    static let leastWidth: CGFloat = 256
    static let mostHeight: CGFloat = 384

    let nodes: [KozmosTreeNode]
    let value: String
    let leavesOnly: Bool
    let label: String
    let stateLabels: KozmosTreeStateLabels
    let onChoose: (KozmosTreeNode) -> Void
    let onEscape: () -> Void
    @State private var open: Set<String>
    @State private var height: CGFloat?

    init(nodes: [KozmosTreeNode], value: String, leavesOnly: Bool, label: String, stateLabels: KozmosTreeStateLabels = KozmosTreeStateLabels(),
         onChoose: @escaping (KozmosTreeNode) -> Void, onEscape: @escaping () -> Void = {}) {
        self.nodes = nodes
        self.value = value
        self.leavesOnly = leavesOnly
        self.label = label
        self.stateLabels = stateLabels
        self.onChoose = onChoose
        self.onEscape = onEscape
        self._open = State(initialValue: Set(KozmosTreePath.nodes(to: value, in: nodes).dropLast().map(\.id)))
    }

    var body: some View {
        KozmosTree(nodes: Self.withOwnIconsOnly(nodes), density: .compact, selection: .constant([value]), label: label,
                   expandedIds: $open, stateLabels: stateLabels)
            .choosing(KozmosTreeChoice(leavesOnly: leavesOnly) { chosen in
                KozmosTreeChecks.path(to: chosen.id, in: nodes)?.last.map(onChoose)
            })
            .kozmosOptionRoom()
            .frame(maxWidth: .infinity, maxHeight: min(height ?? Self.mostHeight, Self.mostHeight), alignment: .topLeading)
            .onPreferenceChange(KozmosTreeContentHeight.self) { height = $0 + 2 * KozmosOptionPanel.inset }
            .modifier(KozmosTreeSelectEscape(action: onEscape))
            .kozmosOptionPanel()
    }

    /// A navigation tree's folder and file say nothing about a choice.
    static func withOwnIconsOnly(_ nodes: [KozmosTreeNode]) -> [KozmosTreeNode] {
        nodes.map { node in
            let children = node.children.map(withOwnIconsOnly), icon = node.icon ?? ""
            if let count = node.countValue {
                return KozmosTreeNode(id: node.id, value: node.value, children: children, meta: node.meta, count: count,
                                      isSection: node.isSection, isDisabled: node.isDisabled, icon: icon)
            }
            return KozmosTreeNode(id: node.id, value: node.value, children: children, meta: node.meta, count: node.count,
                                  isSection: node.isSection, isDisabled: node.isDisabled, icon: icon)
        }
    }
}

private struct KozmosTreeSelectEscape: ViewModifier {
    let action: () -> Void

    func body(content: Content) -> some View {
        if #available(iOS 17.0, macOS 14.0, *) {
            content.focusEffectDisabled().onKeyPress(.escape) {
                action()
                return .handled
            }
        } else {
            content
        }
    }
}
