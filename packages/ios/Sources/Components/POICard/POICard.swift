import SwiftUI

public struct KozmosPOICard<ImageContent: View, DescriptionContent: View, ActionsContent: View>: View {
    @Environment(\.kozmosAnalytics) var trackEvent
    let title: String
    let category: String?
    let imageContent: ImageContent?
    let descriptionContent: DescriptionContent?
    let actionsContent: ActionsContent?
    let onClose: (() -> Void)?
    let closeLabel: String?
    
    /// `closeLabel` is what VoiceOver calls the close button drawn when
    /// `onClose` is set; a product that translates passes its own. Left out,
    /// the button keeps its symbol's own name, which the system says in the
    /// reader's language: "Close" in English, "Schließen" in German. A fixed
    /// English default would have lost that. Before `onClose`, as
    /// `KozmosTag`'s `removeLabel` is before `onRemove`, so a trailing
    /// closure binds as it did.
    public init(
        title: String,
        category: String? = nil,
        @ViewBuilder imageContent: () -> ImageContent? = { AnyView?(nil) },
        @ViewBuilder descriptionContent: () -> DescriptionContent? = { AnyView?(nil) },
        @ViewBuilder actionsContent: () -> ActionsContent? = { AnyView?(nil) },
        closeLabel: String? = nil,
        onClose: (() -> Void)? = nil
    ) {
        self.title = title
        self.category = category
        self.imageContent = imageContent()
        self.descriptionContent = descriptionContent()
        self.actionsContent = actionsContent()
        self.onClose = onClose
        self.closeLabel = closeLabel
    }
    
    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing0) {
            if let imageContent = imageContent {
                imageContent
                    .frame(height: 140)
                    .clipped()
                    // Inside the card's line.
                    .padding([.horizontal, .top], 1)
            }
            
            VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                HStack(alignment: .top) {
                    VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing25) {
                        Text(title)
                            .kozmosFont(.title, weight: .bold)
                        
                        if let category = category {
                            Text(category)
                                .kozmosFont(.small)
                                .foregroundColor(KozmosColors.primitivesColorsForeground400)
                        }
                    }
                    
                    Spacer()
                    
                    if let onClose = onClose {
                        // The web's card has no close: this draws as the web's
                        // card closes do, WayfindingCard's, Pointr's x-close at
                        // 16 in the ghost icon button, where a grey filled
                        // disc was (decision 253).
                        KozmosIconButton(closeMarkSize: 16, action: onClose)
                            .modifier(KozmosPOICardCloseName(label: closeLabel, action: onClose))
                    }
                }
                
                if let descriptionContent = descriptionContent {
                    descriptionContent
                        .kozmosFont(.relaxed)
                        .foregroundColor(KozmosColors.primitivesColorsForeground400)
                }
                
                if let actionsContent = actionsContent {
                    actionsContent
                        // Black in the subtle edge, but for a blue main one
                        // (decision 303).
                        .environment(\.kozmosPlaceButtons, true)
                        .padding(.top, KozmosDimensions.primitivesLayoutSpacing100)
                }
            }
            // 16 inside its line, and 16 under a picture.
            .padding([.horizontal, .bottom], KozmosCorner.padding)
            .padding(.top, imageContent == nil ? KozmosCorner.padding : KozmosCorner.inset)
        }
        // As wide as its room, as the web's: it was 300 whatever it was given.
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(KozmosColors.primitivesColorsBackground0)
        .clipShape(shape)
        // The edge is all that shows of the card on a dark page.
        .overlay(shape.strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1))
        .kozmosElevation(KozmosShadows.semanticsElevationRaised)
    }

    private var shape: RoundedRectangle {
        RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer, style: .continuous)
    }
}

/// The close button's name: the product's words when it passes them, and
/// otherwise the name the system gives its own cross, in the reader's
/// language (GAP-182). That cross is spoken, never drawn: the close draws
/// Pointr's x-close (decision 253).
private struct KozmosPOICardCloseName: ViewModifier {
    let label: String?
    let action: () -> Void

    func body(content: Content) -> some View {
        if let label {
            content.accessibilityLabel(Text(verbatim: label))
        } else {
            content.accessibilityRepresentation { Button(action: action) { Image(systemName: "xmark.circle.fill") } }
        }
    }
}
