import SwiftUI

/// Hosted route setup. The host owns point validation, requests, cancellation, focus and dismissal.
public struct KozmosRouteSetupPanel<Content: View>: View {
    private let ready: Bool
    private let pending: Bool
    private let title: String
    private let description: String?
    private let continueLabel: String
    private let closeLabel: String
    private let presentation: KozmosRoutePresentation
    private let surface: KozmosSurfaceStyle
    private let onContinue: () -> Void
    private let onClose: () -> Void
    private let content: Content

    public init(ready: Bool, pending: Bool = false, title: String = "Set up a route", description: String? = nil,
                continueLabel: String = "Continue", closeLabel: String = "Close route setup",
                presentation: KozmosRoutePresentation = .hosted, surface: KozmosSurfaceStyle = .solid,
                onContinue: @escaping () -> Void, onClose: @escaping () -> Void, @ViewBuilder content: () -> Content) {
        self.ready = ready; self.pending = pending; self.title = title; self.description = description
        self.continueLabel = continueLabel; self.closeLabel = closeLabel
        self.presentation = presentation; self.surface = surface; self.onContinue = onContinue; self.onClose = onClose
        self.content = content()
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing200) {
            HStack(alignment: .top, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                Text(title).kozmosFont(.title, weight: .semibold).accessibilityAddTraits(.isHeader)
                    .fixedSize(horizontal: false, vertical: true)
                    .kozmosCornerTitle(.title, level: presentation == .standalone)
                    .frame(maxWidth: .infinity, alignment: .leading)
                close
            }
            if let description, !description.isEmpty { Text(description).kozmosFont(.small).kozmosMutedText() }
            content
            KozmosButton(continueLabel, isDisabled: !ready || pending, fillsWidth: true) {
                if ready && !pending { onContinue() }
            }
        }
        .foregroundColor(KozmosInk.default)
        .frame(maxWidth: .infinity, alignment: .leading)
        .modifier(KozmosRoutePanelSurface(presentation: presentation, surface: surface, cornerButton: true))
    }

    /// Pointr's x-close at 24, as the web's (decision 253). On its own the
    /// panel is the card, and its close is in the corner, level with the title
    /// (decision 313); hosted, the corner is the host's.
    @ViewBuilder private var close: some View {
        let button = KozmosIconButton(closeMarkSize: 24, variant: .outline, action: onClose)
        if presentation == .standalone {
            button.followingCardCorner().accessibilityLabel(closeLabel).kozmosCornerButton(beside: .title)
        } else {
            button.accessibilityLabel(closeLabel)
        }
    }
}
