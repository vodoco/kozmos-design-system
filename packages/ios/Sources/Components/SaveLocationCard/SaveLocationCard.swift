import SwiftUI

public struct KozmosSaveLocationCard: View {
    @Environment(\.kozmosAnalytics) private var trackEvent
    @KozmosGenericClick private var tellClick

    private let title: String
    private let description: String
    private let isSaved: Bool
    private let surface: KozmosSurfaceStyle
    private let saveLabel: String
    private let removeLabel: String
    private let routeLabel: String
    private let editNoteLabel: String
    private let onSaveToggle: (() -> Void)?
    private let onRouteToLocation: (() -> Void)?
    private let onEditNote: (() -> Void)?

    /// `surface` is what the card is made of, as React's `surface` prop: `.solid`
    /// (the default) or `.glass`, for a card over the map. Until 2026-09-22
    /// SwiftUI drew it solid only.
    ///
    /// `saveLabel`, `removeLabel`, `routeLabel` and `editNoteLabel` are the
    /// buttons' words, the last for VoiceOver alone, as React's props of the
    /// same names. English until a product that translates passes its own.
    public init(
        title: String = "Mark My Car",
        description: String = "Remember where you parked",
        isSaved: Bool = false,
        surface: KozmosSurfaceStyle = .solid,
        saveLabel: String = "Save Location",
        removeLabel: String = "Remove Location",
        routeLabel: String = "Guide Me",
        editNoteLabel: String = "Edit location note",
        onSaveToggle: (() -> Void)? = nil,
        onRouteToLocation: (() -> Void)? = nil,
        onEditNote: (() -> Void)? = nil
    ) {
        self.title = title
        self.description = description
        self.isSaved = isSaved
        self.surface = surface
        self.saveLabel = saveLabel
        self.removeLabel = removeLabel
        self.routeLabel = routeLabel
        self.editNoteLabel = editNoteLabel
        self.onSaveToggle = onSaveToggle
        self.onRouteToLocation = onRouteToLocation
        self.onEditNote = onEditNote
    }

    public var body: some View {
        // The actions are 24 under the header, as the web's.
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing300) {
            HStack(alignment: .top, spacing: KozmosDimensions.primitivesLayoutSpacing200) {
                KozmosPartMark(part: "Car01", size: 24)
                    .frame(width: 48, height: 48)
                    .foregroundColor(isSaved ? KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle : KozmosInk.default)
                    .background(isSaved ? KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle : KozmosColors.primitivesColorsBackground0)
                    .clipShape(Circle())
                    // The subtle border round it, saved or not, as React's ring (decision 295).
                    .overlay(Circle().strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1).padding(-1))

                VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing25) {
                    Text(title)
                        .kozmosFont(.body, weight: .semibold)
                        .foregroundColor(KozmosInk.default)
                        // The title is at the same height, saved or not.
                        .kozmosCornerTitle(.body)

                    // Muted, and on glass the foreground colour (decision
                    // 48): the card's surface says which.
                    Text(description)
                        .kozmosFont(.small)
                        .kozmosMutedText()
                }
                .frame(maxWidth: .infinity, alignment: .leading)

                if isSaved, let onEditNote {
                    // A target at least 44pt square, all of it hittable, as React's icon
                    // Button (44px: the card keeps touch density, decision 89) and Compose's
                    // IconButton (48dp) are. A plain button's frame adds nothing without a
                    // content shape: VoiceOver outlined only the 13.7pt glyph, and a finger
                    // hit only the glyph and SwiftUI's touch tolerance around it. The frame
                    // grows with the glyph at the largest text sizes.
                    Button {
                        tellClick("ghost")
                        onEditNote()
                    } label: {
                        KozmosPartMark(part: "Edit03", size: 16, growsWith: .body)
                            .kozmosInk(KozmosColors.primitivesColorsForeground400)
                            .frame(minWidth: 44, minHeight: 44)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: Rectangle()))
                    .accessibilityLabel(Text(verbatim: editNoteLabel))
                    .kozmosCornerButton(beside: .body)
                    // 12 before it, as every card's words keep.
                    .padding(.leading, KozmosCorner.spacing - KozmosDimensions.primitivesLayoutSpacing200)
                }
            }

            KozmosSharedRowLayout(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                // Saved, it is one of a place's other buttons (decision 303).
                KozmosButton(isSaved ? removeLabel : saveLabel, variant: isSaved ? .outline : .default,
                             emotion: isSaved ? .neutral : .themed, fillsWidth: true) {
                    trackEvent(KozmosAnalyticsEvent(eventName: "save_toggled", component: "SaveLocationCard", properties: ["isSaved": String(!isSaved)]))
                    onSaveToggle?()
                }
                .leadingMark("marker-pin-01", size: 16)
                .kozmosWithoutGenericClick()
                .environment(\.kozmosPlaceButtons, true)

                if isSaved, let onRouteToLocation {
                    KozmosButton(routeLabel, emotion: .success, fillsWidth: true) {
                        trackEvent(KozmosAnalyticsEvent(eventName: "route_requested", component: "SaveLocationCard"))
                        onRouteToLocation()
                    }
                    .leadingMark("navigation-pointer-01", size: 16)
                    .kozmosWithoutGenericClick()
                }
            }
        }
        .padding(KozmosCorner.padding)
        .clipShape(RoundedRectangle(cornerRadius: KozmosCorner.card, style: .continuous))
        // The solid surface React's card sits on by default: the background
        // with the subtle border. It was the background at 90 % under a
        // near-black hairline at 8 % until 2026-09-22.
        .kozmosSurface(RoundedRectangle(cornerRadius: KozmosCorner.card, style: .continuous), style: surface)
        .kozmosElevation(KozmosShadows.semanticsElevationOverlay)
    }
}

/// Each view as wide as it needs to be on one line, sharing what is left of
/// the row equally; where they do not fit they stack, each the full width.
private struct KozmosSharedRowLayout: Layout {
    let spacing: CGFloat

    /// The widths side by side, or nil where they do not fit.
    private func widths(_ room: CGFloat?, _ subviews: Subviews) -> [CGFloat]? {
        let own = subviews.map { $0.sizeThatFits(.unspecified).width }
        guard let room, !own.isEmpty else { return own }
        let left = room - own.reduce(0, +) - spacing * CGFloat(own.count - 1)
        return left < 0 ? nil : own.map { $0 + left / CGFloat(own.count) }
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let gaps = spacing * CGFloat(max(subviews.count - 1, 0))
        if let widths = widths(proposal.width, subviews) {
            let heights = zip(subviews, widths).map { $0.sizeThatFits(.init(width: $1, height: nil)).height }
            return CGSize(width: widths.reduce(gaps, +), height: heights.max() ?? 0)
        }
        let heights = subviews.map { $0.sizeThatFits(.init(width: proposal.width, height: nil)).height }
        return CGSize(width: proposal.width ?? 0, height: heights.reduce(gaps, +))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var at = bounds.origin
        let beside = widths(bounds.width, subviews)
        for (index, view) in subviews.enumerated() {
            if let beside {
                view.place(at: CGPoint(x: at.x, y: bounds.midY), anchor: .leading, proposal: .init(width: beside[index], height: nil))
                at.x += beside[index] + spacing
            } else {
                view.place(at: at, proposal: .init(width: bounds.width, height: nil))
                at.y += view.sizeThatFits(.init(width: bounds.width, height: nil)).height + spacing
            }
        }
    }
}
