import SwiftUI

/// A place's quick card: a picture, its name and what it is, badges, a
/// description and actions.
///
/// With `onClick` the card is pressed to choose its place (GAP-440): anywhere
/// from the picture to the description, to the card's edges, and not on the
/// close or the actions' row, which keep their own. VoiceOver stops once for
/// it, named `selectionLabel`, or by the words in it when you give none, then
/// on the close, then on each action.
public struct KozmosPOICard<ImageContent: View, DescriptionContent: View, ActionsContent: View>: View {
    @Environment(\.kozmosAnalytics) var trackEvent
    @KozmosReduceMotion private var reduceMotion
    /// A pointer is over the press: the picture grows, as the web's does.
    @State private var isHovered = false
    let title: String
    let category: String?
    let imageContent: ImageContent?
    let descriptionContent: DescriptionContent?
    let actionsContent: ActionsContent?
    let onClose: (() -> Void)?
    let closeLabel: String?
    let onClick: (() -> Void)?
    let selectionLabel: String?
    let badgesContent: AnyView?

    /// `badgesContent` stands under the names, 8 apart, each on its row's
    /// middle line, on as many rows as it takes: a `KozmosTag`, a
    /// `KozmosBadge`.
    ///
    /// `closeLabel` is what VoiceOver calls the close button drawn when
    /// `onClose` is set; a product that translates passes its own. Left out,
    /// the button keeps its symbol's own name, which the system says in the
    /// reader's language: "Close" in English, "Schließen" in German. A fixed
    /// English default would have lost that. Before `onClose`, as
    /// `KozmosTag`'s `removeLabel` is before `onRemove`, so a trailing
    /// closure binds as it did.
    /// `onClick` is before the builders for the same reason.
    public init<BadgesContent: View>(
        title: String,
        category: String? = nil,
        onClick: (() -> Void)? = nil,
        selectionLabel: String? = nil,
        @ViewBuilder imageContent: () -> ImageContent? = { AnyView?(nil) },
        @ViewBuilder badgesContent: () -> BadgesContent? = { AnyView?(nil) },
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
        self.onClick = onClick
        self.selectionLabel = selectionLabel
        self.badgesContent = badgesContent().map { badges in
            AnyView(FlowLayout(spacing: KozmosDimensions.primitivesLayoutSpacing100, alignment: .center) { badges })
        }
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing0) {
            if let onClick {
                Button {
                    var properties: [String: Any] = ["title": title]
                    if let category { properties["subtitle"] = category }
                    trackEvent(KozmosAnalyticsEvent(eventName: "poi_selected", component: "POICard", properties: properties))
                    onClick()
                } label: {
                    VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing0) {
                        picture
                        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing150) { identity }
                            .padding(.horizontal, KozmosCorner.padding)
                            .padding(.top, underPicture)
                            // What follows it stands 12 under it, and the
                            // press runs down to there.
                            .padding(.bottom, actionsContent == nil ? KozmosCorner.padding : KozmosDimensions.primitivesLayoutSpacing150)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .contentShape(Rectangle())
                }
                .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: Rectangle()))
                .modifier(KozmosPOICardPressName(label: selectionLabel))
                .onHover { isHovered = $0 }
                .accessibilitySortPriority(1)
                // The close stands over the press, where its own room is: in
                // the press it would be a part of it to VoiceOver, which comes
                // to it next.
                .overlayPreferenceValue(KozmosPOICardClosePlace.self) { place in
                    if let place, onClose != nil {
                        GeometryReader { card in
                            close
                                .padding(.trailing, KozmosCorner.padding)
                                .padding(.top, card[place].minY)
                                .frame(maxWidth: .infinity, alignment: .trailing)
                        }
                    }
                }
                .accessibilityElement(children: .contain)
                actions
                    .padding([.horizontal, .bottom], KozmosCorner.padding)
            } else {
                picture

                VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                    identity
                    actions
                }
                // 16 inside its line, and 16 under a picture.
                .padding([.horizontal, .bottom], KozmosCorner.padding)
                .padding(.top, underPicture)
            }
        }
        // As wide as its room, as the web's: it was 300 whatever it was given.
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(KozmosColors.primitivesColorsBackground0)
        .clipShape(shape)
        // The edge is all that shows of the card on a dark page.
        .overlay(shape.strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1))
        .kozmosElevation(KozmosShadows.semanticsElevationRaised)
    }

    private var underPicture: CGFloat { imageContent == nil ? KozmosCorner.padding : KozmosCorner.inset }

    @ViewBuilder private var picture: some View {
        if let imageContent = imageContent {
            imageContent
                .frame(height: 140)
                .scaleEffect(isHovered && !reduceMotion ? 1.05 : 1)
                .animation(KozmosPartMotion.picture(reduceMotion: reduceMotion), value: isHovered)
                .clipped()
                // Inside the card's line.
                .padding([.horizontal, .top], 1)
        }
    }

    /// The names, the badges and the description, with the close in its place
    /// at the end of the names' row, or its room where the press is.
    @ViewBuilder private var identity: some View {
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

            if onClose != nil {
                if onClick == nil {
                    close
                } else {
                    close.hidden().anchorPreference(key: KozmosPOICardClosePlace.self, value: .bounds) { $0 }
                }
            }
        }

        if let badgesContent {
            // Words of its own only: a line's height is not a row of tags'.
            badgesContent.kozmosFont(.small, lineBox: false)
        }

        if let descriptionContent = descriptionContent {
            descriptionContent
                .kozmosFont(.relaxed)
                .foregroundColor(KozmosColors.primitivesColorsForeground400)
        }
    }

    @ViewBuilder private var actions: some View {
        if let actionsContent = actionsContent {
            actionsContent
                // Black in the subtle edge, but for a blue main one
                // (decision 303).
                .environment(\.kozmosPlaceButtons, true)
        }
    }

    @ViewBuilder private var close: some View {
        if let onClose = onClose {
            // The web's card has no close: this draws as the web's
            // card closes do, WayfindingCard's, Pointr's x-close at
            // 16 in the ghost icon button, where a grey filled
            // disc was (decision 253).
            KozmosIconButton(closeMarkSize: 16, action: onClose)
                .modifier(KozmosPOICardCloseName(label: closeLabel, action: onClose))
        }
    }

    private var shape: RoundedRectangle {
        RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer, style: .continuous)
    }
}

/// Where the close stands in a card that is pressed.
private struct KozmosPOICardClosePlace: PreferenceKey {
    static var defaultValue: Anchor<CGRect>? { nil }
    static func reduce(value: inout Anchor<CGRect>?, nextValue: () -> Anchor<CGRect>?) { value = value ?? nextValue() }
}

/// The press's name: the product's, or the words in it.
private struct KozmosPOICardPressName: ViewModifier {
    let label: String?

    func body(content: Content) -> some View {
        if let label { content.accessibilityLabel(Text(verbatim: label)) } else { content }
    }
}

/// The close button's name: the product's words when it passes them, and
/// otherwise the name the system gives its own cross, in the reader's
/// language (GAP-182). That cross is spoken, never drawn: the close draws
/// Pointr's x-close (decision 253).
private struct KozmosPOICardCloseName: ViewModifier {
    let label: String?
    let action: () -> Void
    @KozmosGenericClick private var tellClick

    func body(content: Content) -> some View {
        if let label {
            content.accessibilityLabel(Text(verbatim: label))
        } else {
            content.accessibilityRepresentation {
                Button {
                    // VoiceOver presses this one, in place of the icon button.
                    tellClick("ghost")
                    action()
                } label: { Image(systemName: "xmark.circle.fill") }
            }
        }
    }
}
