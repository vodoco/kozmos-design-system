import SwiftUI

public enum KozmosChipVariant {
    case neutral
    case brand
    case destructive
}

public enum KozmosChipSize {
    case sm
    case `default`
    case lg
}

/// How many of a `KozmosChipGroup`'s chips can be chosen, React's
/// `selectionMode`.
public enum KozmosChipGroupSelectionMode: String, CaseIterable, Sendable {
    /// Each chip is on or off by itself, and says so itself.
    case multiple
    /// One of them, or none yet: the group's `value` is the chosen chip's.
    case single
}

/// The one choice of a single-choice group, for its chips.
struct KozmosChipChoice {
    let value: String?
    let choose: (String) -> Void
}

private struct KozmosChipChoiceKey: EnvironmentKey {
    static let defaultValue: KozmosChipChoice? = nil
}

extension EnvironmentValues {
    /// Set by a single-choice group; none in any other, or outside one.
    var kozmosChipChoice: KozmosChipChoice? {
        get { self[KozmosChipChoiceKey.self] }
        set { self[KozmosChipChoiceKey.self] = newValue }
    }
}

public struct KozmosChip<Icon: View>: View {
    public let text: String
    /// What the chip stands for in a single-choice `KozmosChipGroup`
    /// (GAP-413): there it is one option of several, chosen where this is the
    /// group's `value`, whatever `selected` says, and has no remove. In any
    /// other group, or none, it changes nothing.
    public let value: String?
    public let variant: KozmosChipVariant
    /// What the chip means (GAP-170, decision 200): set, it decides the
    /// colours whatever the variant, as on `KozmosTag`.
    public let emotion: KozmosEmotion?
    public let size: KozmosChipSize
    public let selected: Bool
    public let disabled: Bool
    /// Full accessible label for the remove button; defaults to "Remove <text>".
    public let removeLabel: String
    public let icon: Icon?
    public let onRemove: (() -> Void)?
    public let action: (() -> Void)?
    @Environment(\.layoutDirection) private var layoutDirection
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.kozmosChipChoice) private var choice

    /// Drawn disabled: by its own argument, or from outside it.
    private var drawsDisabled: Bool { disabled || !isEnabled }

    /// One option of a single-choice group: its value, and the group's choice.
    private var option: (value: String, choice: KozmosChipChoice)? {
        guard let value, let choice else { return nil }
        return (value, choice)
    }

    private var isChosen: Bool { option.map { $0.choice.value == $0.value } ?? selected }
    private var remove: (() -> Void)? { option == nil ? onRemove : nil }

    /// What a press of the chip does: an option is chosen, and stays chosen
    /// at a second press, which asks for nothing; its own action runs at each.
    private var ownAction: (() -> Void)? {
        guard let option else { return action }
        return {
            if !isChosen { option.choice.choose(option.value) }
            action?()
        }
    }

    /// In a read-only field: disabled, and its words are there to be read.
    private var isReadOnly = false

    /// A read-only field's chip: the disabled look with the words in full ink
    /// (decision 310).
    func readOnly(_ readOnly: Bool) -> Self {
        var chip = self
        chip.isReadOnly = readOnly
        return chip
    }

    /// A press on the words of a chip that does nothing itself.
    private var fieldPress: (() -> Void)?

    /// A chip in a field that is typed in: a press on its words is the
    /// field's, as a click there is on the web.
    func inField(onPress: @escaping () -> Void) -> Self {
        var chip = self
        chip.fieldPress = onPress
        return chip
    }

    private func press() {
        guard !drawsDisabled else { return }
        (ownAction ?? fieldPress)?()
    }

    public init(
        text: String,
        value: String? = nil,
        variant: KozmosChipVariant = .neutral,
        emotion: KozmosEmotion? = nil,
        size: KozmosChipSize = .default,
        selected: Bool = false,
        active: Bool? = nil,
        disabled: Bool = false,
        removeLabel: String? = nil,
        onRemove: (() -> Void)? = nil,
        @ViewBuilder icon: () -> Icon,
        action: (() -> Void)? = nil
    ) {
        self.text = text
        self.value = value
        self.variant = variant
        self.emotion = emotion
        self.size = size
        self.selected = active ?? selected
        self.disabled = disabled
        self.removeLabel = removeLabel ?? "Remove \(text)"
        // An empty slot is no icon, and leaves no room for one.
        let icon = icon()
        self.icon = icon is EmptyView ? nil : icon
        self.onRemove = onRemove
        self.action = action
    }

    public var body: some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing50) {
            // The chip's own element when remove sits beside it; otherwise
            // the whole chip is (below).
            HStack(spacing: KozmosDimensions.primitivesLayoutSpacing75) {
                if let icon {
                    icon
                        .frame(width: Self.iconSize, height: Self.iconSize)
                }

                Text(text)
                    .kozmosFont(size == .sm ? .caption : .small, weight: .medium, shrinksToFit: true)
                    .lineLimit(1)
            }
            .modifier(ChipSemantics(text: text, selected: isChosen, disabled: drawsDisabled, action: ownAction,
                                    role: remove == nil ? .none : .chip))

            if remove != nil {
                // Where the remove mark is drawn; the button is laid over the
                // chip, below, so its target can reach past the chip.
                Color.clear
                    .frame(width: Self.removeMark, height: Self.removeMark)
                    .accessibilityHidden(true)
            }
        }
        .padding(.leading, leadingPadding)
        .padding(.trailing, trailingPadding)
        .padding(.vertical, verticalPadding)
        .frame(minHeight: minHeight)
        .foregroundColor(foregroundColor)
        // A KozmosIcon in the chip is drawn in the chip's colour, as React's
        // icon is currentColor and Compose's follows LocalContentColor: it
        // kept its own foreground/100, near-black on a selected chip's fill.
        .environment(\.kozmosIconHostInk, foregroundColor)
        .background(backgroundColor)
        .clipShape(Capsule())
        .overlay(
            Capsule().strokeBorder(borderColor, lineWidth: Self.edge)
        )
        .contentShape(Capsule())
        .onTapGesture(perform: press)
        // After the chip's capsule: a content shape bounds every tap inside
        // what it shapes, and the remove's target reaches past the chip.
        .overlay(alignment: .trailing) { removeButton }
        // In front of the remove, so a tap on the words is never a remove.
        .overlay(alignment: .leading) { wordsTarget }
        .modifier(ChipSemantics(text: text, selected: isChosen, disabled: drawsDisabled, action: ownAction,
                                role: remove == nil ? .chip : .container))
        // Heard as dimmed, not only drawn in the disabled greys: the chip and its
        // remove button both, as React's disabled buttons are. Outside the
        // chip's element, or the element is not the one marked.
        .disabled(disabled)
    }

    /// Drawn 20, where the chip leaves room for it, its target 44 square, as
    /// Input's and SearchBar's clears are: it took a tap only on the 20. The
    /// target starts where the words stop, so it takes none of the chip's own
    /// taps, runs through the chip's end padding and past its end, and is
    /// centred on the chip, past its top and bottom. The chip is no larger.
    @ViewBuilder
    private var removeButton: some View {
        if let remove {
            Button {
                guard !drawsDisabled else { return }
                remove()
            } label: {
                // Pointr's x-close at 12, as the web's (decision 253).
                KozmosCloseMark(size: 12)
                    .frame(width: Self.removeMark, height: Self.removeMark)
                    .padding(.leading, Self.removeLeadingReach)
                    .frame(width: Self.removeTarget, height: Self.removeTarget, alignment: .leading)
                    .contentShape(Rectangle())
            }
            // Disabled, it is the disabled grey, whole: SwiftUI's plain style
            // would fade it. The pointer's hover is the drawn 20 circle, not
            // the target.
            .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: ChipRemoveMarkShape(
                leading: Self.removeLeadingReach, diameter: Self.removeMark,
                rightToLeft: layoutDirection == .rightToLeft)))
            .foregroundColor(drawsDisabled ? KozmosDisabledLook.ink : foregroundColor)
            .accessibilityLabel(removeLabel)
            // The mark's end on the chip's end padding.
            .padding(.trailing, trailingPadding - (Self.removeTarget - Self.removeMark - Self.removeLeadingReach))
        }
    }

    /// The chip's own target, over its words, from its leading edge to where
    /// the words stop, when it has a remove, which is laid over the chip and
    /// runs up to the words. In front of the remove, the words keep every tap
    /// on them, whatever room iOS gives a touch round the remove's target;
    /// with no action, a tap on them is the field's the chip is in, or does
    /// nothing. Hidden from VoiceOver,
    /// which reads the chip and its remove as before.
    @ViewBuilder
    private var wordsTarget: some View {
        if remove != nil {
            Color.clear
                .contentShape(Rectangle())
                .onTapGesture(perform: press)
                .padding(.trailing, trailingPadding + Self.removeMark + KozmosDimensions.primitivesLayoutSpacing50)
                .accessibilityHidden(true)
        }
    }

    /// The remove mark's drawn size.
    static var removeMark: CGFloat { 20 }
    /// The remove's target: Apple's 44, the minimum Kozmos's SwiftUI
    /// controls take.
    static var removeTarget: CGFloat { 44 }
    /// How far the target reaches before the mark: the gap after the words.
    static var removeLeadingReach: CGFloat { KozmosDimensions.primitivesLayoutSpacing50 }

    /// The words from the chip's ends, inside its line: 12, 16 and 20, as
    /// Figma's and the web's.
    private var horizontalPadding: CGFloat {
        switch size {
        case .sm:
            return KozmosDimensions.primitivesLayoutSpacing150 + Self.edge
        case .default:
            return KozmosDimensions.primitivesLayoutSpacing200 + Self.edge
        case .lg:
            return KozmosDimensions.primitivesLayoutSpacing200 + KozmosDimensions.primitivesLayoutSpacing50 + Self.edge
        }
    }

    /// The chip's line, drawn inside it.
    private static var edge: CGFloat { 1 }

    /// The chip's ends (decision 238). A leading icon and the remove mark
    /// sit concentric with the capsule's round end: as far from the end as
    /// from the top and bottom, (height − their size) / 2. Words keep the
    /// size's padding.
    private var leadingPadding: CGFloat {
        icon == nil ? horizontalPadding : (minHeight - Self.iconSize) / 2
    }

    private var trailingPadding: CGFloat {
        remove == nil ? horizontalPadding : (minHeight - Self.removeMark) / 2
    }

    /// The leading icon's drawn size.
    static var iconSize: CGFloat { 16 }

    private var verticalPadding: CGFloat {
        return KozmosDimensions.primitivesLayoutSpacing0
    }

    private var minHeight: CGFloat {
        switch size {
        case .sm:
            return 28
        case .default:
            return 32
        case .lg:
            return 36
        }
    }

    // An emotion (GAP-170, decision 200) decides the colours whatever the
    // variant. At rest: its surface, its ink and an edge in its text colour,
    // Tag's quiet pair (4.5:1 in both themes). Selected: filled with its text
    // colour, the words in the page's colour, the same pair as the text on
    // the page, so 4.5:1 too. The variants map to emotions as neutral to
    // neutral, brand to themed and destructive to danger, and keep their own
    // drawing.
    //
    // Destructive is React's recipe (`packages/react/src/recipes/chip.ts`,
    // decision 256), read through to the token. At rest the danger fill,
    // danger 600, at 10 %, edged in it at 30 %, under danger's onSurface
    // (`bg-destructive/10 border-destructive/30`); it was danger 0 edged in
    // danger 200 under the Button's danger words. Selected the danger fill
    // itself, edged in it, under foreground/1000
    // (`bg-destructive text-destructive-foreground`); it was the Button's
    // danger fill, danger 700.
    //
    // Disabled, one look whatever the chip was: the pale edge and the grey
    // words, filled while selected (decision 301).
    private var backgroundColor: Color {
        if drawsDisabled { return isChosen ? KozmosDisabledLook.fill : KozmosColors.primitivesColorsBackground0 }
        if let emotion { return isChosen ? emotion.text : emotion.surface }
        if isChosen {
            switch variant {
            case .destructive:
                return KozmosColors.primitivesColorsEmotionalDanger600
            case .neutral, .brand:
                return KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle
            }
        }

        switch variant {
        case .neutral:
            return KozmosColors.primitivesColorsBackground0
        case .brand:
            return KozmosColors.primitivesColorsTheme0
        case .destructive:
            return KozmosColors.primitivesColorsEmotionalDanger600.opacity(0.1)
        }
    }

    private var foregroundColor: Color {
        if drawsDisabled { return KozmosFieldLook.words(disabled: !isReadOnly) }
        if let emotion { return isChosen ? KozmosColors.primitivesColorsBackground0 : emotion.onSurface }
        if isChosen {
            switch variant {
            case .destructive:
                return KozmosColors.primitivesColorsForeground1000
            case .neutral, .brand:
                return KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle
            }
        }

        switch variant {
        case .neutral:
            return KozmosInk.default
        case .brand:
            return KozmosColors.primitivesColorsTheme700
        case .destructive:
            return KozmosColors.semanticsEmotionDangerOnsurface
        }
    }

    private var borderColor: Color {
        if drawsDisabled { return KozmosDisabledLook.edge }
        if let emotion { return emotion.text }
        if isChosen {
            switch variant {
            case .destructive:
                return KozmosColors.primitivesColorsEmotionalDanger600
            case .neutral, .brand:
                return KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle
            }
        }

        switch variant {
        case .neutral:
            return KozmosColors.semanticsBorderSubtle
        case .brand:
            return KozmosColors.primitivesColorsTheme200
        case .destructive:
            return KozmosColors.primitivesColorsEmotionalDanger600.opacity(0.3)
        }
    }
}

/// The remove mark's circle inside its larger target: `diameter` across,
/// `leading` in from the target's leading edge, centred top to bottom. It is
/// told the direction and is `.fixed`: iOS 17 mirrors a shape right to left
/// by default and iOS 16 does not, so the flag is the one flip on both.
private struct ChipRemoveMarkShape: Shape {
    let leading: CGFloat
    let diameter: CGFloat
    let rightToLeft: Bool

    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }

    func path(in rect: CGRect) -> Path {
        let x = rightToLeft ? rect.maxX - leading - diameter : rect.minX + leading
        return Path(ellipseIn: CGRect(x: x, y: rect.midY - diameter / 2, width: diameter, height: diameter))
    }
}

/// What VoiceOver is given for a chip (review finding N4).
///
/// A chip with an action is a button, and says whether it is selected, as
/// React's `aria-pressed` does: selection used to change only the colours.
/// Its double-tap runs its action. A chip with no action is text — a tag says
/// what a place is, it is not a choice — so it is never a button or a
/// selection, whatever its colours say.
///
/// A removable chip is two controls, as on the web: the chip, and remove, a
/// button of its own named by the chip. They were one element until
/// 2026-09-29, and that element's double-tap was remove's: the only way to
/// choose a removable chip with VoiceOver was to lose it.
private struct ChipSemantics: ViewModifier {
    enum Role {
        /// The chip's element: its name, its traits and its double-tap.
        case chip
        /// Holds the chip's element and its remove button, side by side.
        case container
        /// Part of an element drawn around it.
        case none
    }

    let text: String
    let selected: Bool
    let disabled: Bool
    let action: (() -> Void)?
    let role: Role

    @ViewBuilder
    func body(content: Content) -> some View {
        switch role {
        case .chip:
            if let action {
                content
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel(text)
                    .accessibilityAddTraits(selected ? [.isButton, .isSelected] : .isButton)
                    .accessibilityAction {
                        guard !disabled else { return }
                        action()
                    }
            } else {
                content
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel(text)
                    // Selected is said of one that is only shown, too (GAP-627).
                    .accessibilityAddTraits(selected ? [.isStaticText, .isSelected] : .isStaticText)
            }
        case .container:
            content.accessibilityElement(children: .contain)
        case .none:
            content
        }
    }
}

public extension KozmosChip where Icon == EmptyView {
    init(
        text: String,
        value: String? = nil,
        variant: KozmosChipVariant = .neutral,
        emotion: KozmosEmotion? = nil,
        size: KozmosChipSize = .default,
        selected: Bool = false,
        active: Bool? = nil,
        disabled: Bool = false,
        removeLabel: String? = nil,
        onRemove: (() -> Void)? = nil,
        action: (() -> Void)? = nil
    ) {
        self.text = text
        self.value = value
        self.variant = variant
        self.emotion = emotion
        self.size = size
        self.selected = active ?? selected
        self.disabled = disabled
        self.removeLabel = removeLabel ?? "Remove \(text)"
        self.icon = nil
        self.onRemove = onRemove
        self.action = action
    }
}

/// Chips side by side, `spacing` apart, which go on to a new row where they do
/// not fit. The rows are 16 apart, so each chip keeps its 44 of touch, the
/// smallest too. Inside a horizontal `ScrollView` of the app's own they stay
/// in one row.
///
/// `selectionMode: .single` makes them one choice, as React's does (GAP-413):
/// each chip's own `value` is an option, and `value`, a binding, is the
/// chosen one's, nil for none yet. A press on another chip moves the choice;
/// one on the chosen chip keeps it. Name the group with
/// `.accessibilityLabel(_:)`.
public struct KozmosChipGroup<Content: View>: View {
    let spacing: CGFloat
    let selectionMode: KozmosChipGroupSelectionMode
    let value: Binding<String?>
    let content: Content

    public init(
        spacing: CGFloat = KozmosDimensions.primitivesLayoutSpacing100,
        selectionMode: KozmosChipGroupSelectionMode = .multiple,
        value: Binding<String?> = .constant(nil),
        @ViewBuilder content: () -> Content
    ) {
        self.spacing = spacing
        self.selectionMode = selectionMode
        self.value = value
        self.content = content()
    }

    private var choice: KozmosChipChoice? {
        guard selectionMode == .single else { return nil }
        return KozmosChipChoice(value: value.wrappedValue) { value.wrappedValue = $0 }
    }

    public var body: some View {
        FlowLayout(spacing: spacing, lineSpacing: KozmosDimensions.primitivesLayoutSpacing200) { content }
            .environment(\.kozmosChipChoice, choice)
            // A group, so a name given it is its own and not each chip's.
            .accessibilityElement(children: .contain)
    }
}
