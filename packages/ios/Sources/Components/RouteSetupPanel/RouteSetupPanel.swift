import SwiftUI

/// Hosted route setup. The host owns point validation, requests, cancellation, focus and dismissal.
///
/// `hosted` at the top of `KozmosAdaptiveMapShell`'s panel, with the host's 16
/// at either side, its close stands in the panel's corner, beside a sheet's
/// grip: 8 from the top and the side (decision 316). In a scroll view there,
/// use `KozmosPanelScrollView`. Under a row of the host's own, set
/// `kozmosPanelInsetTop` to 0 for it, and the close keeps to the contents' 16.
public struct KozmosRouteSetupPanel<Content: View>: View {
    private let ready: Bool
    private let pending: Bool
    private let title: String
    private let description: String?
    private let continueLabel: String
    private let closeLabel: String
    private let presentation: KozmosRoutePresentation
    private let surface: KozmosSurfaceStyle
    private let onContinue: (() -> Void)?
    private let onClose: () -> Void
    private let content: Content

    /// - Parameter onContinue: Nil draws no Continue: while one of the route's
    ///   points is looked for, the places stand where it did.
    public init(ready: Bool, pending: Bool = false, title: String = "Set up a route", description: String? = nil,
                continueLabel: String = "Continue", closeLabel: String = "Close route setup",
                presentation: KozmosRoutePresentation = .hosted, surface: KozmosSurfaceStyle = .solid,
                onContinue: (() -> Void)? = nil, onClose: @escaping () -> Void, @ViewBuilder content: () -> Content) {
        self.ready = ready; self.pending = pending; self.title = title; self.description = description
        self.continueLabel = continueLabel; self.closeLabel = closeLabel
        self.presentation = presentation; self.surface = surface; self.onContinue = onContinue; self.onClose = onClose
        self.content = content()
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing200) {
            // On its own the panel is the card, and its close is in the corner,
            // level with the title (decision 313). At the top of the map
            // shell's panel it is in that one's, beside the grip (decision 316).
            KozmosCornerRow(isCard: presentation == .standalone, beside: .title) {
                // What it says stands under its title, one block beside the close.
                VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                    Text(title).kozmosFont(.title, weight: .semibold).accessibilityAddTraits(.isHeader)
                        .fixedSize(horizontal: false, vertical: true)
                        .kozmosCornerRowTitle()
                    if let description, !description.isEmpty {
                        Text(description).kozmosFont(.small).kozmosMutedText()
                            .fixedSize(horizontal: false, vertical: true)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            } buttons: {
                // Pointr's x-close at 20, as the web's (decision 253).
                KozmosIconButton(closeMarkSize: 20, variant: .outline, action: onClose)
                    .forPlace()
                    .accessibilityLabel(closeLabel)
            }
            content
            if let onContinue {
                KozmosButton(continueLabel, isDisabled: !ready || pending, fillsWidth: true) {
                    if ready && !pending { onContinue() }
                }
            }
        }
        .foregroundColor(KozmosInk.default)
        .frame(maxWidth: .infinity, alignment: .leading)
        .modifier(KozmosRoutePanelSurface(presentation: presentation, surface: surface))
    }
}
