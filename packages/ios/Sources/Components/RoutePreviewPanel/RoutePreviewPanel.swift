import SwiftUI

/// Not in the SDK yet, so use it only when it is asked for by name.
///
/// A route preview with selectable options and a continue action.
///
/// Mirrors the React `RoutePreviewPanel`. The panel never changes its own
/// selected route, and continuation is disabled while the route status is
/// `calculating`, `noRoute`, `error`, or `idle`.
///
/// Standing alone it fills with the background colour, and it draws no
/// border of its own. As the content of the map shell's panel it is that
/// panel's top: its destination row tops its padding up to what the panel
/// already leaves above it (`kozmosPanelInsetTop`, `kozmosPanelClearanceTop`)
/// rather than adding to it, so the destination sits as far from the panel's
/// top as from its side and keeps the grabber's target clear (decision 14).
/// And it paints no fill there (`kozmosPanelSurface`): the panel's surface,
/// solid or glass, is the one surface (decision 43). On glass its muted
/// text, "To" and the count of options, takes the foreground colour, so it
/// reads at 4.5:1 over any map (decision 48): it reads the surface under it,
/// `kozmosSurfaceStyle`, which the panel's surface says.
public struct KozmosRoutePreviewPanel<StatusContent: View, AlertContent: View>: View {
    @Environment(\.kozmosPanelInsetTop) private var panelInsetTop
    @Environment(\.kozmosPanelClearanceTop) private var panelClearanceTop
    @Environment(\.kozmosPanelInsetBottom) private var panelInsetBottom
    @Environment(\.kozmosPanelSurface) private var panelSurface
    @Environment(\.kozmosPanelFitsContent) private var panelFitsContent
    /// The room the options have, once drawn.
    @State private var room: CGFloat?
    /// 16 as the reader's text size has it.
    @ScaledMetric(relativeTo: .body) private var textScale: CGFloat = 16

    private let destinationName: String
    private let destinationLabel: String
    private let options: [KozmosRouteOptionPresentation]
    private let status: KozmosRouteReadiness
    private let backLabel: String
    private let continueLabel: String
    private let optionsLabel: String
    private let optionsCountLabel: String?
    private let selectedRouteAnnouncement: String?
    private let onOptionSelect: (String) -> Void
    private let onBack: () -> Void
    private let onContinue: (String) -> Void
    private let statusContent: StatusContent
    private let alert: AlertContent
    private let hasStatusContent: Bool
    private let hasAlert: Bool

    public init(
        destinationName: String,
        options: [KozmosRouteOptionPresentation],
        status: KozmosRouteReadiness,
        backLabel: String,
        continueLabel: String,
        destinationLabel: String = "To",
        optionsLabel: String = "Route options",
        optionsCountLabel: String? = nil,
        selectedRouteAnnouncement: String? = nil,
        onOptionSelect: @escaping (String) -> Void,
        onBack: @escaping () -> Void,
        onContinue: @escaping (String) -> Void,
        @ViewBuilder statusContent: () -> StatusContent,
        @ViewBuilder alert: () -> AlertContent
    ) {
        self.destinationName = destinationName
        self.options = options
        self.status = status
        self.backLabel = backLabel
        self.continueLabel = continueLabel
        self.destinationLabel = destinationLabel
        self.optionsLabel = optionsLabel
        self.optionsCountLabel = optionsCountLabel
        self.selectedRouteAnnouncement = selectedRouteAnnouncement
        self.onOptionSelect = onOptionSelect
        self.onBack = onBack
        self.onContinue = onContinue
        self.statusContent = statusContent()
        self.alert = alert()
        self.hasStatusContent = StatusContent.self != EmptyView.self
        self.hasAlert = AlertContent.self != EmptyView.self
    }

    private var selectedOption: KozmosRouteOptionPresentation? {
        let selected = options.filter(\.selected)
        return selected.count == 1 && selected[0].available ? selected[0] : nil
    }

    private var validIds: Bool {
        options.allSatisfy { !$0.id.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty } && Set(options.map(\.id)).count == options.count
    }
    private var ready: Bool { status == .ready && validIds }
    private var identifiedOptions: [(key: String, option: KozmosRouteOptionPresentation)] {
        options.enumerated().map { (key: validIds ? $0.element.id : String($0.offset), option: $0.element) }
    }

    /// The destination row's top padding. Hosted in the shell's panel, the
    /// space the panel leaves above it — a grabber's row — is the preview's
    /// own top: the row tops its 16 up to it rather than adding 16 to it, and
    /// keeps the clearance the panel asks for under a grabber. It padded 16
    /// under the grabber's 16-point row: the destination sat 32 from the
    /// sheet's top and 16 from its side. Outside a shell both are zero, and
    /// it keeps its 16. The options under the row keep theirs.
    private var firstRowTopPadding: CGFloat {
        let padding = KozmosDimensions.primitivesLayoutSpacing200
        return max(panelClearanceTop, padding - panelInsetTop)
    }

    /// The action row's bottom padding: hosted in the shell's panel, the
    /// space the panel leaves below its content (`kozmosPanelInsetBottom`,
    /// GAP-085) is the preview's own bottom, and the row tops its 16 up to it
    /// rather than adding 16 to it. Outside a shell it is zero, and the row
    /// keeps its 16.
    private var lastRowBottomPadding: CGFloat {
        let padding = KozmosDimensions.primitivesLayoutSpacing200
        return max(0, padding - panelInsetBottom)
    }

    /// An option is 224 wide, or 78 % of the room where that is less, so the
    /// next one shows beside it.
    private var optionWidth: CGFloat {
        guard let room, room > 0 else { return 224 }
        return Self.optionWidth(options.count, in: max(0, room - 2 * KozmosDimensions.primitivesLayoutSpacing200), textScale: textScale / 16)
    }

    /// Two ways share the row in a panel under 381 wide, narrower than a phone
    /// 402 wide is, each 136 or more: the second was cut, with nothing after it
    /// to go on to (GAP-653). Larger text needs more than half the row, and
    /// keeps an option's own width.
    static func optionWidth(_ count: Int, in row: CGFloat, textScale: CGFloat = 1) -> CGFloat {
        let own = min(224, row * 0.78)
        guard count == 2, row <= 348.8 else { return own }
        return min(own, max(136 * textScale, (row - KozmosDimensions.primitivesLayoutSpacing150) / 2))
    }

    public var body: some View {
        VStack(spacing: 0) {
            VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                Text(destinationLabel.uppercased())
                    .kozmosFont(.caption, weight: .semibold)
                    .kozmosMutedText()

                Text(destinationName)
                    .kozmosFont(.title, weight: .semibold)
                    .foregroundColor(KozmosInk.default)
                    .kozmosLines()
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding([.horizontal, .bottom], KozmosDimensions.primitivesLayoutSpacing200)
            .padding(.top, firstRowTopPadding)

            KozmosSeparator()

            // In a taller panel the buttons stay under the content, as the
            // web's do, and in a shorter one the content scrolls.
            KozmosRoutePreviewBody { ScrollView {
                VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                    if let selectedRouteAnnouncement {
                        Color.clear
                            .frame(width: 0, height: 0)
                            .accessibilityElement()
                            .accessibilityLabel(selectedRouteAnnouncement)
                            .accessibilityAddTraits(.updatesFrequently)
                    }

                    if status != .ready, hasStatusContent {
                        statusContent
                            .kozmosFont(.small)
                            .kozmosMutedText()
                            .frame(maxWidth: .infinity)
                            // 24 inside its line, which is drawn inside its frame.
                            .padding(KozmosDimensions.primitivesLayoutSpacing300 + 1)
                            .background(KozmosColors.primitivesColorsBackground100.opacity(0.4))
                            .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer, style: .continuous))
                            .overlay(
                                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer, style: .continuous)
                                    .strokeBorder(
                                        KozmosColors.semanticsBorderSubtle,
                                        style: StrokeStyle(lineWidth: 1, dash: [4, 4])
                                    )
                            )
                    } else {
                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(alignment: .top, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                                ForEach(identifiedOptions, id: \.key) { entry in
                                    KozmosRouteOptionCard(option: entry.option, isDisabled: !ready, onSelect: onOptionSelect)
                                        .asTallAsItsRow()
                                        .frame(width: optionWidth)
                                }
                            }
                            .fixedSize(horizontal: false, vertical: true)
                        }
                        .accessibilityElement(children: .contain)
                        .accessibilityLabel(optionsLabel)

                        if options.count > 1, let optionsCountLabel {
                            Text(optionsCountLabel)
                                .kozmosFont(.caption)
                                .kozmosMutedText()
                        }
                    }

                    if hasAlert {
                        KozmosRoutePreviewAlertSlot(content: alert)
                    }
                }
                .padding(KozmosDimensions.primitivesLayoutSpacing200)
                .background(GeometryReader { proxy in
                    Color.clear.preference(key: KozmosRoutePreviewRoomKey.self, value: proxy.size.width)
                })
            } }
            .onPreferenceChange(KozmosRoutePreviewRoomKey.self) { room = $0 }

            KozmosSeparator()

            HStack(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                // Back points to the start edge: turned round right to left.
                // It is black in the pale edge, so Start is the one coloured
                // button (decision 319).
                KozmosIconButton(mark: KozmosPartMark("arrow-left", size: 20, mirrored: true), variant: .outline, action: onBack)
                    .forPlace()
                    .accessibilityLabel(backLabel)

                KozmosButton(
                    continueLabel,
                    isDisabled: !ready || selectedOption == nil,
                    isLoading: status == .calculating,
                    fillsWidth: true
                ) {
                    if let selectedOption { onContinue(selectedOption.id) }
                }
            }
            .padding([.horizontal, .top], KozmosDimensions.primitivesLayoutSpacing200)
            .padding(.bottom, lastRowBottomPadding)
        }
        // It fills the room it is given and starts at its top, but for a
        // panel that is itself fitted to what it holds.
        .frame(maxWidth: .infinity, maxHeight: panelFitsContent ? nil : .infinity, alignment: .top)
        // The background colour standing alone, and no fill on the shell's
        // panel, whose surface is the one surface (decision 43). On a glass
        // sheet it was an opaque block, and a square one: it covered the
        // panel's rounded top corners.
        .background(panelSurface == nil ? KozmosColors.primitivesColorsBackground0 : Color.clear)
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Route preview")
    }
}

public extension KozmosRoutePreviewPanel where AlertContent == EmptyView {
    init(
        destinationName: String,
        options: [KozmosRouteOptionPresentation],
        status: KozmosRouteReadiness,
        backLabel: String,
        continueLabel: String,
        destinationLabel: String = "To",
        optionsLabel: String = "Route options",
        optionsCountLabel: String? = nil,
        selectedRouteAnnouncement: String? = nil,
        onOptionSelect: @escaping (String) -> Void,
        onBack: @escaping () -> Void,
        onContinue: @escaping (String) -> Void,
        @ViewBuilder statusContent: () -> StatusContent
    ) {
        self.init(
            destinationName: destinationName,
            options: options,
            status: status,
            backLabel: backLabel,
            continueLabel: continueLabel,
            destinationLabel: destinationLabel,
            optionsLabel: optionsLabel,
            optionsCountLabel: optionsCountLabel,
            selectedRouteAnnouncement: selectedRouteAnnouncement,
            onOptionSelect: onOptionSelect,
            onBack: onBack,
            onContinue: onContinue,
            statusContent: statusContent,
            alert: { EmptyView() }
        )
    }
}

public extension KozmosRoutePreviewPanel where StatusContent == EmptyView, AlertContent == EmptyView {
    init(
        destinationName: String,
        options: [KozmosRouteOptionPresentation],
        status: KozmosRouteReadiness,
        backLabel: String,
        continueLabel: String,
        destinationLabel: String = "To",
        optionsLabel: String = "Route options",
        optionsCountLabel: String? = nil,
        selectedRouteAnnouncement: String? = nil,
        onOptionSelect: @escaping (String) -> Void,
        onBack: @escaping () -> Void,
        onContinue: @escaping (String) -> Void
    ) {
        self.init(
            destinationName: destinationName,
            options: options,
            status: status,
            backLabel: backLabel,
            continueLabel: continueLabel,
            destinationLabel: destinationLabel,
            optionsLabel: optionsLabel,
            optionsCountLabel: optionsCountLabel,
            selectedRouteAnnouncement: selectedRouteAnnouncement,
            onOptionSelect: onOptionSelect,
            onBack: onBack,
            onContinue: onContinue,
            statusContent: { EmptyView() },
            alert: { EmptyView() }
        )
    }
}

private struct KozmosRoutePreviewRoomKey: PreferenceKey {
    static var defaultValue: CGFloat?
    static func reduce(value: inout CGFloat?, nextValue: () -> CGFloat?) { value = nextValue() ?? value }
}

/// Its one scroll view, as tall as what it holds and no taller than the room.
/// Asked in the same layout pass: a sheet fitted to the preview would open
/// over the whole map first, were it measured and told afterwards.
private struct KozmosRoutePreviewBody: Layout {
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard let scroller = subviews.first else { return .zero }
        let own = scroller.sizeThatFits(ProposedViewSize(width: proposal.width, height: nil))
        return CGSize(width: proposal.width ?? own.width, height: min(own.height, proposal.height ?? .infinity))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        subviews.first?.place(at: bounds.origin, proposal: ProposedViewSize(bounds.size))
    }
}

/// The route preview's alert slot: the alert emotion's surface under its
/// onSurface words, as React's slot draws it (`EMOTION_FILLED_CLASSES` with
/// the alert emotion's properties, the status-colour audit of 13 Dec, item
/// 6). It was alert 500 at 15 % under the page's words. A view of its own, so
/// a test draws it as it is drawn here: the panel holds it in a scroll view,
/// which a drawing without a window leaves empty.
struct KozmosRoutePreviewAlertSlot<Content: View>: View {
    let content: Content

    var body: some View {
        content
            .kozmosFont(.small)
            .foregroundColor(KozmosColors.semanticsEmotionAlertOnsurface)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150)
            .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing100)
            .background(KozmosColors.semanticsEmotionAlertSurface)
            .clipShape(
                RoundedRectangle(
                    cornerRadius: KozmosDimensions.semanticsRadiusControl,
                    style: .continuous
                )
            )
    }
}
