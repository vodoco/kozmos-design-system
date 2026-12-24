import SwiftUI

public struct KozmosSaveLocationCard: View {
    @Environment(\.kozmosAnalytics) private var trackEvent

    private let title: String
    private let description: String
    private let isSaved: Bool
    private let surface: KozmosSurfaceStyle
    private let onSaveToggle: (() -> Void)?
    private let onRouteToLocation: (() -> Void)?
    private let onEditNote: (() -> Void)?

    /// `surface` is what the card is made of, as React's `surface` prop: `.solid`
    /// (the default) or `.glass`, for a card over the map. Until 2026-09-22
    /// SwiftUI drew it solid only.
    public init(
        title: String = "Mark My Car",
        description: String = "Remember where you parked",
        isSaved: Bool = false,
        surface: KozmosSurfaceStyle = .solid,
        onSaveToggle: (() -> Void)? = nil,
        onRouteToLocation: (() -> Void)? = nil,
        onEditNote: (() -> Void)? = nil
    ) {
        self.title = title
        self.description = description
        self.isSaved = isSaved
        self.surface = surface
        self.onSaveToggle = onSaveToggle
        self.onRouteToLocation = onRouteToLocation
        self.onEditNote = onEditNote
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing200) {
            HStack(spacing: KozmosDimensions.primitivesLayoutSpacing200) {
                KozmosPartMark(part: "Car01", size: 24)
                    .frame(width: 48, height: 48)
                    .foregroundColor(isSaved ? KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle : KozmosInk.default)
                    .background(isSaved ? KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle : KozmosColors.primitivesColorsBackground0)
                    .clipShape(Circle())
                    // The subtle border, saved or not, as React's ring (decision 295).
                    .overlay(Circle().strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1))

                VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing25) {
                    Text(title)
                        .font(.headline.weight(.semibold))
                        .foregroundColor(KozmosInk.default)

                    // Muted, and on glass the foreground colour (decision
                    // 48): the card's surface says which.
                    Text(description)
                        .font(KozmosTypography.subheadline)
                        .kozmosMutedText()
                }

                Spacer()

                if isSaved, let onEditNote {
                    // A target at least 44pt square, all of it hittable, as React's icon
                    // Button (44px: the card keeps touch density, decision 89) and Compose's
                    // IconButton (48dp) are. A plain button's frame adds nothing without a
                    // content shape: VoiceOver outlined only the 13.7pt glyph, and a finger
                    // hit only the glyph and SwiftUI's touch tolerance around it. The frame
                    // grows with the glyph at the largest text sizes.
                    Button(action: onEditNote) {
                        KozmosPartMark(part: "Edit03", size: 16, growsWith: .body)
                            .foregroundColor(KozmosColors.primitivesColorsForeground400)
                            .frame(minWidth: 44, minHeight: 44)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel("Edit location note")
                }
            }

            HStack(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                KozmosButton(isSaved ? "Remove Location" : "Save Location", variant: isSaved ? .outline : .default,
                             fillsWidth: true) {
                    trackEvent(KozmosAnalyticsEvent(eventName: "save_toggled", component: "SaveLocationCard", properties: ["isSaved": String(!isSaved)]))
                    onSaveToggle?()
                }
                .leadingMark("marker-pin-01", size: 16)

                if isSaved, let onRouteToLocation {
                    KozmosButton("Guide Me", emotion: .success, fillsWidth: true) {
                        trackEvent(KozmosAnalyticsEvent(eventName: "route_requested", component: "SaveLocationCard"))
                        onRouteToLocation()
                    }
                    .leadingMark("navigation-pointer-01", size: 16)
                }
            }
        }
        .padding(KozmosDimensions.primitivesLayoutSpacing300)
        .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusPanel, style: .continuous))
        // The solid surface React's card sits on by default: the background
        // with the subtle border. It was the background at 90 % under a
        // near-black hairline at 8 % until 2026-09-22.
        .kozmosSurface(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusPanel, style: .continuous), style: surface)
        .kozmosElevation(KozmosShadows.semanticsElevationOverlay)
    }
}
