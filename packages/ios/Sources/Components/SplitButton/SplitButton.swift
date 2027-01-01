import SwiftUI

/// An entry in a split button's menu (GAP-168), as React's `menuItems`: an
/// action, with an icon or disabled if need be, or a line between groups.
public enum KozmosSplitButtonMenuItem {
    /// An action. `icon` is drawn before its words, which are its name;
    /// `disabled` greys it, and VoiceOver says it is dimmed.
    case action(String, icon: Image? = nil, disabled: Bool = false, action: () -> Void)
    /// A line between groups of actions.
    case separator
}

public struct KozmosSplitButton: View {
    let label: String
    let mainAction: () -> Void
    let items: [KozmosSplitButtonMenuItem]
    let menuContent: AnyView?
    let menuLabel: String
    let variant: KozmosButtonVariant
    let size: KozmosButtonSize

    /// `menuLabel` is what VoiceOver calls the menu half, which shows only a
    /// chevron: "More options" by default, as React's `menuLabel`; a product
    /// that translates passes its own.
    ///
    /// `variant` and `size` are KozmosButton's (GAP-455), and dress both
    /// halves: the size is the room beside the words, 16, 12 or 32, and every
    /// size is 44 tall. `.icon` is drawn as the default, since the pair has
    /// words. Ghost and link have no fill, so a thin pale edge goes round the
    /// pair (decision 327); glass is for over a map or a picture. `.ai` has one
    /// edge of the assistant's colours round the pair (GAP-532).
    public init(label: String, mainAction: @escaping () -> Void, menuItems: [(String, () -> Void)] = [], menuLabel: String = "More options",
                variant: KozmosButtonVariant = .default, size: KozmosButtonSize = .default) {
        self.label = label
        self.mainAction = mainAction
        self.items = menuItems.map { .action($0.0, action: $0.1) }
        self.menuContent = nil
        self.menuLabel = menuLabel
        self.variant = variant
        self.size = size
    }

    /// A split button whose menu takes full items (GAP-168): actions with
    /// an icon or disabled, and separators.
    public init(label: String, mainAction: @escaping () -> Void, items: [KozmosSplitButtonMenuItem], menuLabel: String = "More options",
                variant: KozmosButtonVariant = .default, size: KozmosButtonSize = .default) {
        self.label = label
        self.mainAction = mainAction
        self.items = items
        self.menuContent = nil
        self.menuLabel = menuLabel
        self.variant = variant
        self.size = size
    }

    /// A split button whose menu also draws custom content after `items`
    /// (GAP-168): what SwiftUI's `Menu` takes, such as `Button`, `Toggle`,
    /// `Picker`, `Section` and `Divider`.
    public init<MenuContent: View>(
        label: String,
        mainAction: @escaping () -> Void,
        items: [KozmosSplitButtonMenuItem] = [],
        menuLabel: String = "More options",
        variant: KozmosButtonVariant = .default,
        size: KozmosButtonSize = .default,
        @ViewBuilder menuContent: () -> MenuContent
    ) {
        self.label = label
        self.mainAction = mainAction
        self.items = items
        self.menuContent = AnyView(menuContent())
        self.menuLabel = menuLabel
        self.variant = variant
        self.size = size
    }

    /// The menu's rows, as the menu half draws them inside SwiftUI's `Menu`.
    var menuRows: KozmosSplitButtonMenuRows {
        KozmosSplitButtonMenuRows(items: items, content: menuContent)
    }
    
    @Environment(\.layoutDirection) private var layoutDirection
    /// False under a `.disabled` set round it: both halves are drawn from
    /// the disabled pair (decision 197), the pair's fill under its
    /// foreground, not at half.
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.kozmosAnalytics) private var trackEvent

    private var look: KozmosButtonLook { KozmosButtonLook(variant: variant) }

    /// A half's fill: its variant's, or the disabled pair's.
    private func fill(isPressed: Bool, isFocused: Bool) -> Color {
        look.background(disabled: !isEnabled, isPressed: isPressed, isFocused: isFocused)
    }

    /// What sits on a half's fill.
    private func ink(isPressed: Bool, isFocused: Bool) -> Color {
        look.foreground(disabled: !isEnabled, isPressed: isPressed, isFocused: isFocused)
    }

    /// The room beside the words, KozmosButton's.
    private var beside: CGFloat {
        switch size {
        case .sm: return KozmosDimensions.primitivesLayoutSpacing150
        case .lg: return KozmosDimensions.primitivesLayoutSpacing400
        case .default, .icon: return KozmosDimensions.primitivesLayoutSpacing200
        }
    }

    /// The action half's shape: rounded at the leading end only, as React's
    /// half is `rounded-e-none`: the right end, right to left.
    private var actionShape: KozmosEndRoundedRectangle {
        KozmosEndRoundedRectangle(radius: KozmosDimensions.semanticsRadiusControl, roundsLeft: layoutDirection == .leftToRight)
    }

    /// The menu half's: rounded at the trailing end only.
    private var menuShape: KozmosEndRoundedRectangle {
        KozmosEndRoundedRectangle(radius: KozmosDimensions.semanticsRadiusControl, roundsLeft: layoutDirection == .rightToLeft)
    }

    /// How much of the words' colour the line between the halves is.
    private static let lineStrength = 0.32

    public var body: some View {
        // The pair has one edge round it, or one glass: a half has none of
        // its own where it meets the other.
        let pair = RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous)
        switch variant {
        case .outline: halves.overlay(pair.strokeBorder(look.edge(disabled: !isEnabled), lineWidth: 1))
        case .glass: halves.kozmosSurface(pair, style: .glass)
        // Neither has a fill, so the line between the halves stood alone. A
        // disabled ghost has the disabled fill, and no edge (decision 327).
        case .ghost, .link:
            let bare = variant == .link || isEnabled
            halves.overlay(pair.strokeBorder(bare ? KozmosColors.semanticsBorderSubtle : .clear, lineWidth: 1))
        case .ai:
            halves.overlay { if isEnabled { KozmosAIEdge(shape: pair) } }
        default: halves
        }
    }

    /// The menu half's arrow, in the words' colour. The assistant's is an
    /// icon, and takes its colours as one.
    @ViewBuilder private var arrow: some View {
        let mark = KozmosPartMark("chevron-down", size: 16, growsWith: .body)
        if look.wearsAIColors(disabled: !isEnabled) {
            mark.modifier(KozmosAIMark(ink: nil))
        } else {
            mark
        }
    }

    private var halves: some View {
        KozmosSplitHalvesLayout {
            // The line between the halves, in the words' colour on the fill:
            // no page shows between them. The halves lie over its ends.
            fill(isPressed: false, isFocused: false)
                .overlay {
                    ink(isPressed: false, isFocused: false).opacity(Self.lineStrength)
                        .frame(width: KozmosSplitHalvesLayout.line)
                }

            Button {
                trackEvent(KozmosAnalyticsEvent(eventName: "split_button_main_clicked", component: "SplitButton"))
                mainAction()
            } label: {
                // Pressed and focused, the button's own tokens. The menu
                // half is a `Menu`, whose press is the system's on iOS and
                // the borderless style's dimming on a Mac: neither draws the
                // pressed token, and keeping the platform's press there is a
                // deliberate platform difference (decision 64; Olcay,
                // 2026-10-08).
                KozmosButtonInteractionReader { isPressed, isFocused in
                    // KozmosButton's words, padding and height.
                    Text(label)
                        .kozmosFont(.small, weight: .medium)
                        .multilineTextAlignment(.center)
                        .fixedSize(horizontal: false, vertical: true)
                        .padding(.horizontal, beside)
                        .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing100)
                        .frame(minHeight: 44)
                        .modifier(KozmosWholeWidth())
                        .background(fill(isPressed: isPressed, isFocused: isFocused))
                        .foregroundColor(ink(isPressed: isPressed, isFocused: isFocused))
                }
            }
            .kozmosFillButtonStyle(look.fillEmotion, hoverShape: actionShape)
            .clipShape(actionShape)

            Menu {
                menuRows
            } label: {
                arrow
                    .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing100)
                    .frame(minWidth: 44, minHeight: 44)
                    .foregroundColor(ink(isPressed: false, isFocused: false))
            }
            // Its own half, as iOS draws it: a Mac drew AppKit's pull-down
            // button inside it, 24 tall with its own chevron.
            .kozmosMenuTriggerStyle(hoverShape: menuShape)
            // The fill is round the menu, not in its label: a `Menu` sizes
            // its label itself, and the half is as tall as the action.
            .frame(maxHeight: .infinity)
            .background(fill(isPressed: false, isFocused: false))
            .clipShape(menuShape)
            .accessibilityLabel(Text(verbatim: menuLabel))
        }
    }
}

/// What it holds, in a whole number of points: words are as wide as they are,
/// and the line after them is on the screen's own pixels.
private struct KozmosWholeWidth: ViewModifier {
    func body(content: Content) -> some View { Rounded { content } }

    private struct Rounded: Layout {
        func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
            guard let size = subviews.first?.sizeThatFits(proposal) else { return .zero }
            return CGSize(width: min(size.width.rounded(.up), max(proposal.width ?? .infinity, size.width)), height: size.height)
        }

        func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
            subviews.first?.place(at: CGPoint(x: bounds.midX, y: bounds.midY), anchor: .center, proposal: ProposedViewSize(bounds.size))
        }
    }
}

/// The two halves side by side with a line 1 wide between them, each as tall
/// as the taller: the words wrap and grow with the text size, and the menu's
/// mark does not grow as much. The line comes first, under the halves, and is
/// placed a point longer at either end than it shows: should they stand in
/// part of a pixel, the fill is there and not the page.
private struct KozmosSplitHalvesLayout: Layout {
    static let line: CGFloat = 1

    private func sizes(_ proposal: ProposedViewSize, _ parts: Subviews) -> (action: CGFloat, menu: CGFloat, height: CGFloat) {
        let menu = parts[2].sizeThatFits(.unspecified)
        let room = proposal.width.map { max(0, $0 - Self.line - menu.width) }
        // The height is passed on: with none, a Mac window made to fit the
        // button asked how tall it is at no width, a letter a line.
        let action = parts[1].sizeThatFits(ProposedViewSize(width: room, height: proposal.height))
        return (action.width, menu.width, max(action.height, menu.height))
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let sizes = sizes(proposal, subviews)
        return CGSize(width: sizes.action + Self.line + sizes.menu, height: sizes.height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let sizes = sizes(ProposedViewSize(width: bounds.width, height: nil), subviews)
        let line = bounds.minX + sizes.action
        for (part, x, width) in [(0, line - 1, Self.line + 2), (1, bounds.minX, sizes.action), (2, line + Self.line, sizes.menu)] {
            subviews[part].place(at: CGPoint(x: x, y: bounds.minY), proposal: ProposedViewSize(width: width, height: sizes.height))
        }
    }
}

/// A split button's menu rows (GAP-168): each action a `Button`, with its
/// icon as a `Label`'s, disabled where it says, each separator a `Divider`,
/// then the custom content. The system draws them inside `Menu`.
struct KozmosSplitButtonMenuRows: View {
    let items: [KozmosSplitButtonMenuItem]
    let content: AnyView?
    @Environment(\.kozmosAnalytics) private var trackEvent

    var body: some View {
        ForEach(items.indices, id: \.self) { index in
            switch items[index] {
            case let .action(words, icon, disabled, action):
                Button {
                    // The menu's item, and then the button's own.
                    trackEvent(KozmosAnalyticsEvent(eventName: "menu_item_selected", component: "Menu"))
                    trackEvent(KozmosAnalyticsEvent(eventName: "split_button_menu_item_clicked", component: "SplitButton", properties: ["label": words]))
                    action()
                } label: {
                    if let icon {
                        Label { Text(words) } icon: { icon.accessibilityHidden(true) }
                    } else {
                        Text(words)
                    }
                }
                .disabled(disabled)
            case .separator:
                // In the border role, as KozmosMenuRows' divider: a system
                // menu draws its own separator, and elsewhere it is ours.
                Divider().overlay(KozmosColors.semanticsBorderSubtle)
            }
        }
        if let content {
            content
        }
    }
}

/// A rectangle rounded at one end, the left or the right as drawn: the split
/// button says which from its layout direction. SwiftUI mirrors a shape right
/// to left only in an app that deploys to iOS 17 or later: in one that deploys
/// to iOS 16, a split button right to left was rounded where its halves meet
/// and square at its ends (`Path(smooth:)`).
struct KozmosEndRoundedRectangle: Shape {
    var radius: CGFloat
    var roundsLeft: Bool

    func path(in rect: CGRect) -> Path {
        let left = roundsLeft ? radius : 0, right = roundsLeft ? 0 : radius
        return Path(smooth: rect, topLeft: left, topRight: right, bottomLeft: left, bottomRight: right)
    }

    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }
}
