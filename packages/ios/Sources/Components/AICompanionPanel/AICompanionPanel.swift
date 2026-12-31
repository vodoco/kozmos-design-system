import SwiftUI
#if canImport(UIKit)
import UIKit
#endif

/// How the assistant's panel is headed, as React's `headerVariant` (GAP-506).
public enum KozmosAICompanionPanelHeaderVariant: Sendable, Hashable, CaseIterable {
    /// The assistant's mark before the title, and a line under the two.
    case `default`
    /// As a product's own side panel: no mark and no line, the title in a
    /// level 5 heading's type, 16 from the panel's top and side, so it and the
    /// close stand where they stand in a panel composed from a
    /// `KozmosContainer(inset: .panel, block: .init(start: .sm))`.
    case panel

    /// The title's type.
    var titleStep: KozmosTextStep { self == .panel ? KozmosHeadingLevel.h5.step : .body }
    var titleWeight: Font.Weight { self == .panel ? .bold : .semibold }
    /// Over the header, outside a map shell.
    var top: CGFloat {
        self == .panel ? KozmosDimensions.primitivesLayoutSpacing200 : KozmosDimensions.primitivesLayoutSpacing150
    }
    /// Whether it says it is the assistant: the mark, and the line.
    var isTheAssistants: Bool { self == .default }
}

/// The assistant's panel, as React's AICompanionPanel (decision 70,
/// GAP-141): a header with the assistant's mark, its `title`, the product's
/// `actions` and, given `onClose`, the details card's close (decision 73); a `banner` under it if
/// there is one; then the content, a `KozmosAIMessageList` and a
/// `KozmosAIInputBar`, in that order. It fills the box it is given, in the
/// page's background colour, as React's does even on a glass shell panel.
///
/// `open`, bound or left out: left out, the panel is open, and its appearing
/// is its opening, as React's mount is. Closed, it draws nothing. Focus moves
/// into it, to its title, only when the visitor opens it: when `open` turns
/// true, or as it appears with `open` left out, never for a panel shown open
/// from the start (decision 16). When it closes with VoiceOver's focus in
/// it, focus goes back to whatever had it as it opened, or to what took its
/// place on screen; that VoiceOver lands there is unmeasured on a device.
/// `onOpenAutoFocus` and
/// `onCloseAutoFocus` are called first and return true when the product has
/// put focus somewhere of its own, as React's `preventDefault()`: the panel
/// then leaves it there.
///
/// It is a container VoiceOver names by its title, the title a heading at
/// `titleLevel`. The close, VoiceOver's escape gesture and, on iOS 17 and
/// later, a hardware keyboard's Escape close it when there is an `onClose`:
/// a bound `open` is set false, then `onClose` is called, the SwiftUI way,
/// where React's only calls `onClose`.
///
/// In `KozmosAdaptiveMapShell`'s panel it fills the panel, as React's does
/// (GAP-124): beside the map the panel takes its whole height, and the shell
/// keeps no 16 below it, so the input ends the panel. To lay it over a view
/// and put that view out of reach while it is open, as React's covers its
/// frame (GAP-093), use `.kozmosAICompanionPanel(open:...)` on the view.
public struct KozmosAICompanionPanel<Banner: View, Content: View>: View {
    let open: Binding<Bool>?
    let title: String
    let titleLevel: AccessibilityHeadingLevel
    let onClose: (() -> Void)?
    let closeLabel: String
    let onOpenAutoFocus: (() -> Bool)?
    let onCloseAutoFocus: (() -> Bool)?
    let headerVariant: KozmosAICompanionPanelHeaderVariant
    /// The product's buttons in the header, or nil where it gave none.
    let actions: AnyView?
    let banner: Banner
    let content: Content

    @Environment(\.kozmosPanelInsetTop) private var panelInsetTop
    @Environment(\.kozmosPanelClearanceTop) private var panelClearanceTop
    @Environment(\.kozmosAICompanionFocusEvent) private var focusEvent
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @AccessibilityFocusState private var titleFocused: Bool
    @State private var wasOpen: Bool?
    @State private var memory = KozmosAICompanionFocusMemory()

    /// - Parameters:
    ///   - open: Whether the panel is open. Left out, it is, and appearing
    ///     is opening it.
    ///   - title: The header's words and the panel's name.
    ///   - titleLevel: The title's heading level.
    ///   - onClose: Called when the visitor closes the panel; nil draws no
    ///     close.
    ///   - closeLabel: The close's name.
    ///   - onOpenAutoFocus: Called as the visitor opens the panel, before
    ///     focus moves into it. Return true when the product has moved focus
    ///     itself.
    ///   - onCloseAutoFocus: Called as the panel closes with focus in it,
    ///     before focus goes back. Return true when the product has moved
    ///     focus itself.
    ///   - headerVariant: `.panel` heads it as a product's own side panel, for
    ///     an assistant that takes its turn with others beside a map or a
    ///     page. Keep the default over a map, and wherever nothing else says
    ///     this is the assistant: its mark does.
    ///   - banner: Above the thread: a `KozmosNotice` that answers can be
    ///     wrong, an offline empty state.
    ///   - content: The thread and its input, in that order.
    public init(
        open: Binding<Bool>? = nil,
        title: String = "Assistant",
        titleLevel: AccessibilityHeadingLevel = .h2,
        onClose: (() -> Void)? = nil,
        closeLabel: String = "Close assistant",
        onOpenAutoFocus: (() -> Bool)? = nil,
        onCloseAutoFocus: (() -> Bool)? = nil,
        headerVariant: KozmosAICompanionPanelHeaderVariant = .default,
        @ViewBuilder banner: () -> Banner,
        @ViewBuilder content: () -> Content
    ) {
        self.init(open: open, title: title, titleLevel: titleLevel, onClose: onClose, closeLabel: closeLabel,
                  onOpenAutoFocus: onOpenAutoFocus, onCloseAutoFocus: onCloseAutoFocus, headerVariant: headerVariant,
                  headerActions: nil, banner: banner(), content: content())
    }

    /// A panel with buttons of the product's own in its header (GAP-501).
    ///
    /// - Parameter actions: At the header's end, before the close and reached
    ///   before it: one or two ghost `KozmosIconButton`s, New conversation
    ///   say, or one small ghost `KozmosButton` with words. The title gives
    ///   way to them, cut short; in a panel too narrow for them all they wrap
    ///   at the header's end. At the accessibility text sizes the title takes
    ///   every line it needs, so they have a line of their own under it.
    public init<Actions: View>(
        open: Binding<Bool>? = nil,
        title: String = "Assistant",
        titleLevel: AccessibilityHeadingLevel = .h2,
        onClose: (() -> Void)? = nil,
        closeLabel: String = "Close assistant",
        onOpenAutoFocus: (() -> Bool)? = nil,
        onCloseAutoFocus: (() -> Bool)? = nil,
        headerVariant: KozmosAICompanionPanelHeaderVariant = .default,
        @ViewBuilder banner: () -> Banner,
        @ViewBuilder content: () -> Content,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(open: open, title: title, titleLevel: titleLevel, onClose: onClose, closeLabel: closeLabel,
                  onOpenAutoFocus: onOpenAutoFocus, onCloseAutoFocus: onCloseAutoFocus, headerVariant: headerVariant,
                  headerActions: AnyView(actions()), banner: banner(), content: content())
    }

    private init(
        open: Binding<Bool>?,
        title: String,
        titleLevel: AccessibilityHeadingLevel,
        onClose: (() -> Void)?,
        closeLabel: String,
        onOpenAutoFocus: (() -> Bool)?,
        onCloseAutoFocus: (() -> Bool)?,
        headerVariant: KozmosAICompanionPanelHeaderVariant,
        headerActions: AnyView?,
        banner: Banner,
        content: Content
    ) {
        self.open = open
        self.title = title
        self.titleLevel = titleLevel
        self.onClose = onClose
        self.closeLabel = closeLabel
        self.onOpenAutoFocus = onOpenAutoFocus
        self.onCloseAutoFocus = onCloseAutoFocus
        self.headerVariant = headerVariant
        self.actions = headerActions
        self.banner = banner
        self.content = content
    }

    private var isOpen: Bool { open?.wrappedValue ?? true }

    /// The header's top: what the shell's panel leaves above it topped up to
    /// 12, or to a side panel's 16, and never less than the grabber's
    /// clearance, as React's owned CSS `max(clearance, 12 - inset)`. The whole
    /// of it outside a shell.
    static func headerTop(
        insetTop: CGFloat, clearanceTop: CGFloat, variant: KozmosAICompanionPanelHeaderVariant = .default
    ) -> CGFloat {
        max(clearanceTop, variant.top - insetTop)
    }

    public var body: some View {
        ZStack {
            if isOpen {
                panel
            }
        }
        .onAppear {
            let opens = KozmosAICompanionPanelFocus.opens(openGiven: open != nil, wasOpen: nil, isOpen: isOpen)
            wasOpen = isOpen
            if opens { opening() }
        }
        .onChange(of: isOpen) { next in
            let opens = KozmosAICompanionPanelFocus.opens(openGiven: open != nil, wasOpen: wasOpen, isOpen: next)
            let closes = wasOpen == true && !next
            wasOpen = next
            if opens { opening() } else if closes { closing() }
        }
        .onDisappear {
            // Taken away open is closed, as React's unmount.
            if wasOpen == true { closing() }
            wasOpen = nil
        }
    }

    private var panel: some View {
        VStack(spacing: 0) {
            header
            if Banner.self != EmptyView.self {
                banner
                    .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200)
                    .padding(.top, KozmosDimensions.primitivesLayoutSpacing200)
                    // Its line is under the 12, not in it, and the header's.
                    .padding(.bottom, KozmosDimensions.primitivesLayoutSpacing150 + 1)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .overlay(alignment: .bottom) { KozmosHairline() }
            }
            content
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .foregroundColor(KozmosInk.default)
        .background(KozmosColors.primitivesColorsBackground0)
        // Its own solid background: muted words inside are muted, not the
        // glass panel's foreground (decision 48).
        .environment(\.kozmosSurfaceStyle, .solid)
        .background(GeometryReader { proxy in
            Color.clear
                .onAppear { memory.frame = proxy.frame(in: .global) }
                .onChange(of: proxy.frame(in: .global)) { memory.frame = $0 }
        })
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(title))
        .modifier(KozmosAICompanionEscape(close: onClose == nil ? nil : close))
        // Fills the shell's panel while it is open (GAP-124).
        .preference(key: KozmosPanelFillsKey.self, value: true)
    }

    private var header: some View {
        headerRow
            .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200)
            .padding(.top, Self.headerTop(insetTop: panelInsetTop, clearanceTop: panelClearanceTop, variant: headerVariant))
            // The line is under the 12, not in it.
            .padding(.bottom, KozmosDimensions.primitivesLayoutSpacing150 + (headerVariant.isTheAssistants ? 1 : 0))
            .frame(maxWidth: .infinity)
            .overlay(alignment: .bottom) {
                if headerVariant.isTheAssistants { KozmosHairline() }
            }
    }

    @ViewBuilder private var headerRow: some View {
        if let actions {
            KozmosAICompanionHeaderLayout(actionsUnder: dynamicTypeSize.isAccessibilitySize) {
                mark.layoutValue(key: KozmosAICompanionHeaderPart.self, value: .fixed)
                titleWords.clipped().layoutValue(key: KozmosAICompanionHeaderPart.self, value: .title)
                    .accessibilitySortPriority(3)
                FlowLayout(spacing: KozmosDimensions.primitivesLayoutSpacing100, alignment: .center, atEnd: true) { actions }
                    .accessibilityElement(children: .contain)
                    .layoutValue(key: KozmosAICompanionHeaderPart.self, value: .actions)
                    .accessibilitySortPriority(2)
                closeButton.layoutValue(key: KozmosAICompanionHeaderPart.self, value: .fixed)
                    .accessibilitySortPriority(1)
            }
        } else {
            HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                mark
                titleWords
                closeButton
            }
        }
    }

    @ViewBuilder private var mark: some View {
        if headerVariant.isTheAssistants {
            KozmosIcon("stars-01", size: .sm, color: .primary)
                .frame(width: 32, height: 32)
                .overlay(Circle().strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1))
                .accessibilityHidden(true)
        }
    }

    private var titleWords: some View {
        Text(title)
            .kozmosFont(headerVariant.titleStep, weight: headerVariant.titleWeight)
            .kozmosLines()
            .truncationMode(.tail)
            .frame(maxWidth: .infinity, alignment: .leading)
            .accessibilityAddTraits(.isHeader)
            .accessibilityHeading(titleLevel)
            .accessibilityFocused($titleFocused)
    }

    @ViewBuilder private var closeButton: some View {
        if onClose != nil {
            // Black in the pale edge, as a place's close (decision 319).
            KozmosIconButton(closeMarkSize: 20, variant: .outline, action: close)
                .forPlace()
                .accessibilityLabel(closeLabel)
                .accessibilityIdentifier("ai-companion-close")
        }
    }

    private func close() {
        open?.wrappedValue = false
        onClose?()
    }

    private func opening() {
        memory.captureOpener()
        if onOpenAutoFocus?() == true {
            focusEvent?(.productMovedIn)
            return
        }
        // After the panel is in the tree, or VoiceOver has nothing to move to.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) { titleFocused = true }
        focusEvent?(.movedIn)
    }

    private func closing() {
        // Held until the panel closes, and no longer.
        defer { memory.forgetOpener() }
        guard KozmosAICompanionPanelFocus.focusLost(memory.focusedFrame(), panel: memory.frame) else { return }
        if onCloseAutoFocus?() == true {
            focusEvent?(.productHandedBack)
            return
        }
        memory.handBack()
        focusEvent?(.handedBack)
    }
}

/// What a view in the header is to its layout: of its own width, the title,
/// which gives way, or the product's actions.
private struct KozmosAICompanionHeaderPart: LayoutValueKey {
    enum Part { case fixed, title, actions }
    static let defaultValue = Part.fixed
}

/// The assistant's header with the product's actions in it (GAP-501), as the
/// web's: 8 between two parts, each centred on the row, the actions as wide as
/// they are and the title in what is left; where even that is not enough the
/// actions wrap in the room beside the mark and the close. `actionsUnder` puts
/// them on a line of their own, at its end. Actions that draw nothing (an `if`
/// that leaves its button out) take no room and no gap. They are read before
/// the close either way, by their sort priorities: VoiceOver would read a line
/// under it after it.
private struct KozmosAICompanionHeaderLayout: Layout {
    let actionsUnder: Bool
    private static let gap = KozmosDimensions.primitivesLayoutSpacing100

    private struct Arrangement {
        /// Each part's size, and none for one that is not in the row.
        var sizes: [CGSize]
        var row: CGFloat = 0
        var under: CGSize = .zero
    }

    private func part(_ subview: LayoutSubview) -> KozmosAICompanionHeaderPart.Part { subview[KozmosAICompanionHeaderPart.self] }

    private func arrange(width: CGFloat?, _ subviews: Subviews) -> Arrangement {
        var sizes = subviews.map { part($0) == .title ? CGSize.zero : $0.sizeThatFits(.unspecified) }
        var arrangement = Arrangement(sizes: sizes)
        let title = subviews.firstIndex { part($0) == .title }
        let actions = subviews.firstIndex { part($0) == .actions && $0.sizeThatFits(.unspecified).width > 0 }
        let inRow = subviews.indices.filter { $0 == title || (sizes[$0].width > 0 && !(actionsUnder && $0 == actions)) }
        let taken = inRow.filter { $0 != title && $0 != actions }.reduce(CGFloat(0)) { $0 + sizes[$1].width }
        let room = width.map { max(0, $0 - taken - Self.gap * CGFloat(max(0, inRow.count - 1))) }
        if let actions {
            let offer = actionsUnder ? width : room
            sizes[actions] = subviews[actions].sizeThatFits(ProposedViewSize(width: offer, height: nil))
            if actionsUnder { arrangement.under = sizes[actions] }
        }
        if let title {
            let beside = actionsUnder ? 0 : actions.map { sizes[$0].width } ?? 0
            let left = room.map { max(0, $0 - beside) }
            let words = subviews[title].sizeThatFits(ProposedViewSize(width: left, height: nil))
            sizes[title] = CGSize(width: left ?? words.width, height: words.height)
        }
        arrangement.sizes = sizes
        arrangement.row = inRow.map { sizes[$0].height }.max() ?? 0
        return arrangement
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let arrangement = arrange(width: proposal.width, subviews)
        let widths = arrangement.sizes.map(\.width).filter { $0 > 0 }
        let own = widths.reduce(0, +) + Self.gap * CGFloat(max(0, widths.count - 1))
        let under = arrangement.under.height > 0 ? Self.gap + arrangement.under.height : 0
        return CGSize(width: proposal.width ?? own, height: arrangement.row + under)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let arrangement = arrange(width: bounds.width, subviews)
        var x = bounds.minX
        for (index, subview) in subviews.enumerated() {
            let size = arrangement.sizes[index]
            if part(subview) == .actions, arrangement.under.height > 0 {
                subview.place(at: CGPoint(x: bounds.maxX, y: bounds.minY + arrangement.row + Self.gap), anchor: .topTrailing,
                              proposal: ProposedViewSize(size))
                continue
            }
            subview.place(at: CGPoint(x: x, y: bounds.minY + arrangement.row / 2), anchor: .leading, proposal: ProposedViewSize(size))
            if size.width > 0 || part(subview) == .title { x += size.width + Self.gap }
        }
    }
}

public extension KozmosAICompanionPanel where Banner == EmptyView {
    /// A panel with no banner.
    init(
        open: Binding<Bool>? = nil,
        title: String = "Assistant",
        titleLevel: AccessibilityHeadingLevel = .h2,
        onClose: (() -> Void)? = nil,
        closeLabel: String = "Close assistant",
        onOpenAutoFocus: (() -> Bool)? = nil,
        onCloseAutoFocus: (() -> Bool)? = nil,
        headerVariant: KozmosAICompanionPanelHeaderVariant = .default,
        @ViewBuilder content: () -> Content
    ) {
        self.init(open: open, title: title, titleLevel: titleLevel, onClose: onClose, closeLabel: closeLabel,
                  onOpenAutoFocus: onOpenAutoFocus, onCloseAutoFocus: onCloseAutoFocus, headerVariant: headerVariant,
                  banner: { EmptyView() }, content: content)
    }

    /// A panel with buttons of the product's own in its header, and no banner.
    init<Actions: View>(
        open: Binding<Bool>? = nil,
        title: String = "Assistant",
        titleLevel: AccessibilityHeadingLevel = .h2,
        onClose: (() -> Void)? = nil,
        closeLabel: String = "Close assistant",
        onOpenAutoFocus: (() -> Bool)? = nil,
        onCloseAutoFocus: (() -> Bool)? = nil,
        headerVariant: KozmosAICompanionPanelHeaderVariant = .default,
        @ViewBuilder content: () -> Content,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(open: open, title: title, titleLevel: titleLevel, onClose: onClose, closeLabel: closeLabel,
                  onOpenAutoFocus: onOpenAutoFocus, onCloseAutoFocus: onCloseAutoFocus, headerVariant: headerVariant,
                  banner: { EmptyView() }, content: content, actions: actions)
    }
}

public extension View {
    /// Lays `KozmosAICompanionPanel` over this view, filling it, and while
    /// the panel is open puts this view out of reach, as React's panel makes
    /// the frame it covers inert (GAP-093): hidden from VoiceOver, taking no
    /// touch, and disabled, so a hardware keyboard cannot reach it either. It
    /// is back as the panel closes, and focus goes back to what had it.
    func kozmosAICompanionPanel<Banner: View, Content: View>(
        open: Binding<Bool>,
        title: String = "Assistant",
        titleLevel: AccessibilityHeadingLevel = .h2,
        onClose: (() -> Void)? = nil,
        closeLabel: String = "Close assistant",
        onOpenAutoFocus: (() -> Bool)? = nil,
        onCloseAutoFocus: (() -> Bool)? = nil,
        headerVariant: KozmosAICompanionPanelHeaderVariant = .default,
        @ViewBuilder banner: () -> Banner,
        @ViewBuilder content: () -> Content
    ) -> some View {
        let panel = KozmosAICompanionPanel(
            open: open, title: title, titleLevel: titleLevel, onClose: onClose, closeLabel: closeLabel,
            onOpenAutoFocus: onOpenAutoFocus, onCloseAutoFocus: onCloseAutoFocus, headerVariant: headerVariant, banner: banner, content: content)
        return modifier(KozmosAICompanionCovering(open: open.wrappedValue, panel: panel))
    }

    /// Lays `KozmosAICompanionPanel`, with no banner, over this view: see
    /// the overload with one.
    func kozmosAICompanionPanel<Content: View>(
        open: Binding<Bool>,
        title: String = "Assistant",
        titleLevel: AccessibilityHeadingLevel = .h2,
        onClose: (() -> Void)? = nil,
        closeLabel: String = "Close assistant",
        onOpenAutoFocus: (() -> Bool)? = nil,
        onCloseAutoFocus: (() -> Bool)? = nil,
        headerVariant: KozmosAICompanionPanelHeaderVariant = .default,
        @ViewBuilder content: () -> Content
    ) -> some View {
        kozmosAICompanionPanel(
            open: open, title: title, titleLevel: titleLevel, onClose: onClose, closeLabel: closeLabel,
            onOpenAutoFocus: onOpenAutoFocus, onCloseAutoFocus: onCloseAutoFocus, headerVariant: headerVariant,
            banner: { EmptyView() }, content: content)
    }

    /// Lays `KozmosAICompanionPanel` over this view with buttons of the
    /// product's own in its header (GAP-501): see the overload without them.
    func kozmosAICompanionPanel<Actions: View, Banner: View, Content: View>(
        open: Binding<Bool>,
        title: String = "Assistant",
        titleLevel: AccessibilityHeadingLevel = .h2,
        onClose: (() -> Void)? = nil,
        closeLabel: String = "Close assistant",
        onOpenAutoFocus: (() -> Bool)? = nil,
        onCloseAutoFocus: (() -> Bool)? = nil,
        headerVariant: KozmosAICompanionPanelHeaderVariant = .default,
        @ViewBuilder banner: () -> Banner,
        @ViewBuilder content: () -> Content,
        @ViewBuilder actions: () -> Actions
    ) -> some View {
        let panel = KozmosAICompanionPanel(
            open: open, title: title, titleLevel: titleLevel, onClose: onClose, closeLabel: closeLabel,
            onOpenAutoFocus: onOpenAutoFocus, onCloseAutoFocus: onCloseAutoFocus, headerVariant: headerVariant,
            banner: banner, content: content, actions: actions)
        return modifier(KozmosAICompanionCovering(open: open.wrappedValue, panel: panel))
    }

    /// Lays `KozmosAICompanionPanel`, with buttons in its header and no
    /// banner, over this view.
    func kozmosAICompanionPanel<Actions: View, Content: View>(
        open: Binding<Bool>,
        title: String = "Assistant",
        titleLevel: AccessibilityHeadingLevel = .h2,
        onClose: (() -> Void)? = nil,
        closeLabel: String = "Close assistant",
        onOpenAutoFocus: (() -> Bool)? = nil,
        onCloseAutoFocus: (() -> Bool)? = nil,
        headerVariant: KozmosAICompanionPanelHeaderVariant = .default,
        @ViewBuilder content: () -> Content,
        @ViewBuilder actions: () -> Actions
    ) -> some View {
        kozmosAICompanionPanel(
            open: open, title: title, titleLevel: titleLevel, onClose: onClose, closeLabel: closeLabel,
            onOpenAutoFocus: onOpenAutoFocus, onCloseAutoFocus: onCloseAutoFocus, headerVariant: headerVariant,
            banner: { EmptyView() }, content: content, actions: actions)
    }
}

/// The view a panel covers, out of reach while the panel is open.
struct KozmosAICompanionCovering<Panel: View>: ViewModifier {
    let open: Bool
    let panel: Panel

    func body(content: Content) -> some View {
        content
            .disabled(open)
            .allowsHitTesting(!open)
            .accessibilityHidden(open)
            .overlay { panel }
    }
}

/// Escape closes the panel when it can be closed: VoiceOver's escape gesture
/// on every version, a hardware keyboard's key from iOS 17 and macOS 14.
private struct KozmosAICompanionEscape: ViewModifier {
    let close: (() -> Void)?

    func body(content: Content) -> some View {
        if let close {
            if #available(iOS 17.0, macOS 14.0, *) {
                content
                    .accessibilityAction(.escape, close)
                    .onKeyPress(.escape) {
                        close()
                        return .handled
                    }
            } else {
                content.accessibilityAction(.escape, close)
            }
        } else {
            content
        }
    }
}

/// What the panel did with focus, for a test to hear: moved it in, or left
/// it to the product, as it opened; handed it back, or left it to the
/// product, as it closed. What the panel decided and asked VoiceOver for,
/// not where VoiceOver's focus landed, which a test with VoiceOver off
/// cannot see: on a Mac nothing has VoiceOver's focus, so a close always
/// hands back.
enum KozmosAICompanionFocusEventKind: Equatable {
    case movedIn, productMovedIn, handedBack, productHandedBack
}

private struct KozmosAICompanionFocusEventKey: EnvironmentKey {
    static let defaultValue: ((KozmosAICompanionFocusEventKind) -> Void)? = nil
}

extension EnvironmentValues {
    /// A test's ear on the panel's focus.
    var kozmosAICompanionFocusEvent: ((KozmosAICompanionFocusEventKind) -> Void)? {
        get { self[KozmosAICompanionFocusEventKey.self] }
        set { self[KozmosAICompanionFocusEventKey.self] = newValue }
    }
}

/// The panel's focus rules, React's, kept apart from the drawing so they are
/// tested without a screen; Compose's `KozmosAICompanionPanelFocus` says the
/// same.
enum KozmosAICompanionPanelFocus {
    /// Whether this is the visitor opening the panel, which takes focus in:
    /// `open` turning true; or, with `open` left out, the panel appearing.
    /// A panel that appears with `open` given true was opened by nobody
    /// (decision 16). `wasOpen` is nil as the panel first appears.
    static func opens(openGiven: Bool, wasOpen: Bool?, isOpen: Bool) -> Bool {
        guard isOpen else { return false }
        guard let wasOpen else { return !openGiven }
        return !wasOpen
    }

    /// Whether focus went down with the panel, and so is handed back: when
    /// VoiceOver was on nothing, or on something inside the panel. Focus the
    /// product has put elsewhere stays there.
    static func focusLost(_ focused: CGRect?, panel: CGRect) -> Bool {
        guard let focused, !focused.isNull, !focused.isEmpty else { return true }
        return panel.contains(CGPoint(x: focused.midX, y: focused.midY))
    }
}

/// What the panel remembers between its opening and its closing: what had
/// VoiceOver's focus as it opened, and where the panel is.
///
/// The opener is held, not weakly referenced: SwiftUI may make an element
/// again while the panel is open, and a weak reference to the old one would
/// be gone by the close. As it closes, the panel hands back to the opener if
/// it is still on screen, else to the element that took its place: the one
/// with its identifier, else the one with its name nearest where it was.
/// Unmeasured with VoiceOver on a device: a test runs with VoiceOver off,
/// when nothing has its focus and there is nothing to hand back.
final class KozmosAICompanionFocusMemory {
    #if canImport(UIKit) && !os(watchOS)
    private var opener: NSObject?
    private var openerSeen: KozmosAICompanionOpener?
    #endif
    var frame: CGRect = .zero

    func captureOpener() {
        #if canImport(UIKit) && !os(watchOS)
        opener = UIAccessibility.focusedElement(using: .notificationVoiceOver) as? NSObject
        openerSeen = opener.map(KozmosAICompanionOpener.init)
        #endif
    }

    /// VoiceOver's focused element's frame on screen, or nil when it is on
    /// nothing.
    func focusedFrame() -> CGRect? {
        #if canImport(UIKit) && !os(watchOS)
        return (UIAccessibility.focusedElement(using: .notificationVoiceOver) as? NSObject)?.accessibilityFrame
        #else
        return nil
        #endif
    }

    /// Puts VoiceOver's focus back on what had it as the panel opened, or
    /// on what took its place.
    func handBack() {
        #if canImport(UIKit) && !os(watchOS)
        guard let opener else { return }
        let target = openerSeen?.find(opener, among: KozmosAICompanionOpener.elementsOnScreen()) ?? opener
        UIAccessibility.post(notification: .layoutChanged, argument: target)
        #endif
    }

    func forgetOpener() {
        #if canImport(UIKit) && !os(watchOS)
        opener = nil
        openerSeen = nil
        #endif
    }
}

#if canImport(UIKit) && !os(watchOS)
/// The element that had VoiceOver's focus as the panel opened, as it was
/// then: what finds it again as the panel closes.
struct KozmosAICompanionOpener {
    let identifier: String?
    let label: String?
    let frame: CGRect

    init(_ element: NSObject) {
        identifier = (element as? UIAccessibilityIdentification)?.accessibilityIdentifier
        label = element.accessibilityLabel
        frame = element.accessibilityFrame
    }

    /// What to hand VoiceOver's focus back to among `elements`: `opener`
    /// while it is still among them; else the element with its identifier;
    /// else, with none, the element with its name nearest where it was. Nil
    /// when none is.
    func find(_ opener: NSObject, among elements: [NSObject]) -> NSObject? {
        if elements.contains(where: { $0 === opener }) { return opener }
        if let identifier, !identifier.isEmpty,
           let same = elements.first(where: { ($0 as? UIAccessibilityIdentification)?.accessibilityIdentifier == identifier }) {
            return same
        }
        guard let label, !label.isEmpty else { return nil }
        func away(_ element: NSObject) -> CGFloat {
            hypot(element.accessibilityFrame.midX - frame.midX, element.accessibilityFrame.midY - frame.midY)
        }
        return elements.filter { $0.accessibilityLabel == label }.min { away($0) < away($1) }
    }

    /// Every element VoiceOver can reach in the app's windows on screen.
    static func elementsOnScreen() -> [NSObject] {
        UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .flatMap(\.windows)
            .filter { !$0.isHidden }
            .flatMap { elements(under: $0) }
    }

    private static func elements(under node: NSObject) -> [NSObject] {
        if node.accessibilityElementsHidden { return [] }
        if let view = node as? UIView, view.isHidden || view.alpha == 0 { return [] }
        if node.isAccessibilityElement { return [node] }
        let children: [NSObject]
        if let values = node.accessibilityElements as? [NSObject], !values.isEmpty {
            children = values
        } else if case let count = node.accessibilityElementCount(), count != NSNotFound, count > 0 {
            children = (0..<count).compactMap { node.accessibilityElement(at: $0) as? NSObject }
        } else {
            children = (node as? UIView)?.subviews ?? []
        }
        return children.flatMap { elements(under: $0) }
    }
}
#endif

#if DEBUG
private struct KozmosAICompanionPanelPreview: View {
    @State var text = ""
    var banner = false

    var body: some View {
        if banner {
            KozmosAICompanionPanel(onClose: {}) {
                KozmosNotice("Answers can be wrong. Check opening times with the store.", tone: .info)
            } content: {
                thread
            }
        } else {
            KozmosAICompanionPanel(onClose: {}) {
                thread
            }
        }
    }

    @ViewBuilder private var thread: some View {
        KozmosAIMessageList {
            KozmosUserMessage("Where is the nearest pharmacy?")
            KozmosAIMessage("Boots is on Level 1, about 2 minutes' walk.")
        }
        KozmosAIInputBar(text: $text, onSubmit: { _ in text = "" }, onVoiceStart: {}, onVoiceEnd: {})
    }
}

#Preview("Open") {
    KozmosAICompanionPanelPreview()
        .frame(height: 560)
}

#Preview("With a banner") {
    KozmosAICompanionPanelPreview(banner: true)
        .frame(height: 560)
}

#Preview("No close") {
    KozmosAICompanionPanel {
        KozmosAIMessageList {
            KozmosAIMessage("Hello. What are you looking for?")
        }
        KozmosAIInputBar(text: .constant(""), onSubmit: { _ in })
    }
    .frame(height: 480)
}

#Preview("Right to left") {
    KozmosAICompanionPanel(title: "المساعد", onClose: {}, closeLabel: "إغلاق المساعد") {
        KozmosAIMessageList(label: "محادثة المساعد") {
            KozmosUserMessage("أين أقرب صيدلية؟", speakerLabel: "قلت")
            KozmosAIMessage("صيدلية بوتس في الطابق الأول.", speakerLabel: "قال المساعد")
        }
        KozmosAIInputBar(text: .constant(""), onSubmit: { _ in }, placeholder: "اسأل أي شيء")
    }
    .frame(height: 560)
    .environment(\.layoutDirection, .rightToLeft)
}

#Preview("Dark, largest text") {
    KozmosAICompanionPanelPreview()
        .frame(height: 720)
        // The subtree's scheme, not the window's (tokens:theme).
        .environment(\.colorScheme, .dark)
        .dynamicTypeSize(.accessibility3)
}
#endif
