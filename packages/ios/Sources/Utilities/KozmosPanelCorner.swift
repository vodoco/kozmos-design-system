import SwiftUI

/// The top corner of the map shell's panel, a sheet's or a side panel's, for a
/// part that stands at its very top: a place's card, a route's setup, a
/// route's summary (decision 316). The part's button follows that corner as it
/// follows a card's (`KozmosCorner`): 8 from the panel's top and 8 from its
/// side, beside the sheet's grip, and the part's words start 16 down.
///
/// The shell says it, for the content of a panel with no header of its own,
/// and for the header of a sheet that is a column or in the middle.
/// `KozmosCornerRow` reads it.
struct KozmosPanelCorner: Equatable {
    /// Whether the sheet draws its grip, in the middle of its first 16.
    let grip: Bool

    /// The grip's target, 44 across, in the middle of the panel.
    static var target: CGFloat { KozmosCorner.target }
    /// How far it reaches over the sheet's top edge, over the map.
    static var over: CGFloat { KozmosDimensions.primitivesLayoutSpacing300 }
    /// And under the grip's 16-point row: 24, 16 and 4 are 44.
    static var under: CGFloat { KozmosDimensions.primitivesLayoutSpacing50 }
    /// From the panel's middle to the nearest a button beside the grip starts:
    /// half the target, and 2 clear of it.
    static var clear: CGFloat { target / 2 + 2 }
}

private struct KozmosPanelCornerKey: EnvironmentKey {
    static let defaultValue: KozmosPanelCorner? = nil
}

extension EnvironmentValues {
    /// Set by the map shell for its panel's content, and for its panel header
    /// where the sheet is a column or in the middle; nil outside a shell, under
    /// a panel header, and in one anywhere else.
    var kozmosPanelCorner: KozmosPanelCorner? {
        get { self[KozmosPanelCornerKey.self] }
        set { self[KozmosPanelCornerKey.self] = newValue }
    }

    /// Whether what reads it is at the panel's top: not under a row of the
    /// product's own, which says so with a `kozmosPanelInsetTop` of 0.
    var kozmosIsAtPanelTop: Bool { kozmosPanelCorner != nil && kozmosPanelInsetTop > 0 }

    /// What a `KozmosCornerRow` puts over its title: see `kozmosCornerRowTitle()`.
    fileprivate var kozmosCornerLead: CGFloat {
        get { self[KozmosCornerLeadKey.self] }
        set { self[KozmosCornerLeadKey.self] = newValue }
    }
}

private struct KozmosCornerLeadKey: EnvironmentKey {
    static let defaultValue: CGFloat = 0
}

extension View {
    /// The title among a `KozmosCornerRow`'s words: its first line is level
    /// with the buttons. A logo beside it starts where the contents do.
    func kozmosCornerRowTitle() -> some View { modifier(KozmosCornerRowTitle()) }
}

private struct KozmosCornerRowTitle: ViewModifier {
    @Environment(\.kozmosCornerLead) private var lead
    func body(content: Content) -> some View { content.padding(.top, lead) }
}

/// Whether a part with a button in the panel's corner is at the panel's top.
/// The grip then takes a press only on its own 44, and the panel's scroll view
/// reaches up to the panel's top, over which it would cut the button.
struct KozmosPanelCornerPartKey: PreferenceKey {
    static var defaultValue = false
    static func reduce(value: inout Bool, nextValue: () -> Bool) { value = value || nextValue() }
}

/// A part's first row: its words, and at its end a button, or a row of them,
/// in the corner the part has. The corner is the part's own card's, or the
/// panel's the part is at the top of (decisions 313 and 316): the buttons
/// reach 8 out of the contents' 16, up and to the side, and the words' first
/// line is level with them. Anywhere else both start where the contents do.
///
/// Beside a sheet's grip the buttons have to leave its 44 free. A row too
/// narrow for that, a phone of 320 with three buttons, has them under the
/// grip, 4 clear of its row, in the contents' 16, and the words level with
/// them. It is the buttons that are measured, never counted: they grow with
/// the text size.
///
/// The contents stand 16 inside the card or the panel, a product's own padding
/// round a hosted part included.
struct KozmosCornerRow<Words: View, Buttons: View>: View {
    /// Whose corner the buttons are in.
    enum Corner { case card, panel, none }

    private let corner: Corner
    /// A button with words of its own: it wraps before the grip rather than
    /// standing under it, and with no corner shares the words' middle.
    private let wraps: Bool
    private let hasButtons: Bool
    private let words: Words
    private let buttons: Buttons
    /// The words' first line at the reader's text size.
    @ScaledMetric private var line: CGFloat
    @Environment(\.kozmosPanelCorner) private var panel
    @Environment(\.kozmosIsAtPanelTop) private var isAtPanelTop

    /// `isCard` where the part draws a card of its own, `step` the words' first
    /// line, and `hasButtons` false where `buttons` draws none this time: the
    /// words then start where the contents do.
    init(isCard: Bool, beside step: KozmosTextStep, wraps: Bool = false, hasButtons: Bool = true,
         @ViewBuilder words: () -> Words, @ViewBuilder buttons: () -> Buttons) {
        self.corner = isCard ? .card : .panel
        self.wraps = wraps
        self.hasButtons = hasButtons
        self.words = words()
        self.buttons = buttons()
        _line = ScaledMetric(wrappedValue: step.line, relativeTo: step.curve)
    }

    private var atPanelTop: Bool { corner == .panel && isAtPanelTop }

    var body: some View {
        let corner = !hasButtons || corner == .panel && !atPanelTop ? .none : corner
        KozmosCornerRowLayout(corner: corner, grip: atPanelTop && panel?.grip == true, wraps: wraps, line: line) {
            words.environment(\.kozmosCornerLead, corner == .none ? 0 : KozmosCorner.lead(over: line))
            buttons
        }
        .preference(key: KozmosPanelCornerPartKey.self, value: atPanelTop && hasButtons)
    }

    private struct KozmosCornerRowLayout: Layout {
        let corner: Corner
        let grip: Bool
        let wraps: Bool
        let line: CGFloat

        private struct Row {
            var size = CGSize.zero
            var words = CGRect.zero
            var buttons = CGRect.zero
        }

        private func arrange(_ proposed: CGFloat?, _ subviews: Subviews) -> Row {
            guard let words = subviews.first else { return Row() }
            guard subviews.count > 1 else {
                let size = words.sizeThatFits(ProposedViewSize(width: proposed, height: nil))
                return Row(size: size, words: CGRect(origin: .zero, size: size))
            }
            var button = subviews[1].sizeThatFits(.unspecified)
            // A button's one line, which grows with the text size: 44 at rest.
            let tall = max(KozmosCorner.target, button.height)
            let width = proposed.flatMap { $0.isFinite ? $0 : nil }
                ?? words.sizeThatFits(.unspecified).width + KozmosCorner.spacing + button.width
            // The contents are 16 inside the panel, so a button that ends 8
            // from its side and starts `clear` of its middle is this wide.
            let beside = width / 2 + KozmosCorner.inset - KozmosCorner.gap - KozmosPanelCorner.clear
            if wraps, corner == .panel, button.width > beside {
                button = subviews[1].sizeThatFits(ProposedViewSize(width: max(KozmosCorner.target, beside), height: nil))
            } else if wraps, button.width > width / 2 {
                // A label longer than half its row gives way to the words.
                button = subviews[1].sizeThatFits(ProposedViewSize(width: width / 2, height: nil))
            }
            let under = grip && !wraps && button.width > beside
            let reach = corner == .none || under ? 0 : KozmosCorner.inset - KozmosCorner.gap
            let room = max(0, width + reach - button.width - KozmosCorner.spacing)
            let text = words.sizeThatFits(ProposedViewSize(width: room, height: nil))
            let wordsTop: CGFloat, buttonTop: CGFloat
            if corner == .none {
                wordsTop = wraps ? max(0, (button.height - text.height) / 2) : 0
                buttonTop = wraps ? max(0, (text.height - button.height) / 2) : 0
            } else {
                // Under the grip the two start as far under where a corner's
                // do as the buttons are lower.
                let lower = under ? KozmosPanelCorner.under + KozmosCorner.inset - KozmosCorner.gap : 0
                // The title's own lead is for a button of 44.
                wordsTop = lower + max(0, (tall - line) / 2) - max(0, (KozmosCorner.target - line) / 2)
                buttonTop = KozmosCorner.gap - KozmosCorner.inset + max(0, (line - tall) / 2) + lower
            }
            return Row(size: CGSize(width: width, height: max(wordsTop + text.height, buttonTop + button.height)),
                       words: CGRect(x: 0, y: wordsTop, width: room, height: text.height),
                       buttons: CGRect(x: width + reach - button.width, y: buttonTop, width: button.width, height: button.height))
        }

        func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
            arrange(proposal.width, subviews).size
        }

        func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
            let row = arrange(bounds.width, subviews)
            for (view, frame) in zip(subviews, [row.words, row.buttons]) {
                view.place(at: CGPoint(x: bounds.minX + frame.minX, y: bounds.minY + frame.minY), anchor: .topLeading,
                           proposal: ProposedViewSize(width: frame.width, height: frame.height))
            }
        }
    }
}
