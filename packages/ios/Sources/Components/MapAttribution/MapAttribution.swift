import SwiftUI

public enum KozmosMapAttributionAppearance: String, CaseIterable {
    case map, surface
}

/// Ordered host-supplied presentation data; no provider detection or wording policy.
public struct KozmosMapAttributionCredit: Identifiable, Equatable, Sendable {
    public let id: String
    public let label: String
    public let href: String?

    public init(id: String, label: String, href: String? = nil) {
        self.id = id
        self.label = label
        self.href = href
    }

    var destination: URL? { KozmosSafeLink.destination(href) }
}

/// Hiding the brand never hides the credits. Host owns approved replacement brand content,
/// provider copy, destinations, deduplication and overlay placement. Omitted brand uses the
/// bundled Pointr artwork.
///
/// On a phone an attribution that draws its brand is the Pointr logo alone (decision 246): the
/// credits under it are an option the product turns on with `showCredits`. A product whose map
/// data's licence asks for a visible credit (OpenStreetMap's, for one) turns them on. With
/// `showCredits` unset (nil) they show with no brand drawn, and anywhere but a phone; `false`
/// turns them off everywhere. A phone is `KozmosAdaptiveMapShell`'s bottom-sheet layout in a
/// shell, and a compact horizontal size class outside one.
public struct KozmosMapAttribution: View {
    let credits: [KozmosMapAttributionCredit]
    let brand: AnyView?
    let showBrand: Bool
    let showCredits: Bool?
    let label: String
    let appearance: KozmosMapAttributionAppearance
    @Environment(\.displayScale) private var displayScale
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    /// In a map shell with no room for the whole attribution, it gives way.
    /// Beside a side panel, and with no brand drawn, the brand goes first and
    /// the credits keep their full height, never clipped (decision 58). On a
    /// phone the logo never gives way to the credits (decision 246): with the
    /// brand shown the whole attribution gives way, as a logo alone always has.
    @Environment(\.kozmosMapAttributionCompact) private var compact
    /// The shell's layout: its bottom sheet (a phone's), beside a side panel,
    /// or nil outside a shell.
    @Environment(\.kozmosMapShellBottomSheet) private var shellBottomSheet
    @Environment(\.horizontalSizeClass) private var horizontalSizeClass
    @State private var creditViewportWidth: CGFloat = 0
    @State private var creditRowHeight: CGFloat = 18

    public init(
        credits: [KozmosMapAttributionCredit],
        brand: AnyView? = nil,
        showBrand: Bool = true,
        showCredits: Bool? = nil,
        label: String = "Map attribution",
        appearance: KozmosMapAttributionAppearance = .map
    ) {
        self.credits = credits
        self.brand = brand
        self.showBrand = showBrand
        self.showCredits = showCredits
        self.label = label
        self.appearance = appearance
    }

    /// Whether this is a phone (decision 246): the shell's bottom-sheet
    /// layout in a shell, as React's reads its shell's presentation; outside
    /// one, where there is no layout to read, a compact horizontal size class.
    private var onAPhone: Bool {
        if let shellBottomSheet { return shellBottomSheet }
        #if os(iOS)
        return horizontalSizeClass == .compact
        #else
        return false
        #endif
    }

    /// Whether the credits are drawn (decision 246), React's
    /// `mapAttributionShowsCredits`: unset, they show unless a brand is drawn
    /// on a phone, where the attribution is the Pointr logo alone.
    static func showsCredits(_ showCredits: Bool?, brand: Bool, phone: Bool) -> Bool {
        showCredits ?? (!brand || !phone)
    }

    /// What is drawn: the brand, the credit line, both or neither. With no
    /// room (`compact`) the attribution gives way: the brand alone beside a
    /// side panel or with no brand drawn (decision 58), and on a phone the
    /// whole of it while its brand shows (decision 246).
    static func drawn(
        showBrand: Bool, showCredits: Bool?, hasCredits: Bool, compact: Bool, phone: Bool
    ) -> (brand: Bool, credits: Bool) {
        let credits = hasCredits && showsCredits(showCredits, brand: showBrand, phone: phone)
        // The box that gives way whole: a brand with no credits, or on a
        // phone the brand with the credits under it.
        let whole = !credits || showBrand && phone
        if compact && whole { return (false, false) }
        return (showBrand && !compact, credits)
    }

    public var body: some View {
        let drawn = Self.drawn(
            showBrand: showBrand, showCredits: showCredits, hasCredits: !credits.isEmpty,
            compact: compact, phone: onAPhone
        )
        let shownCredits = drawn.credits ? credits : []
        if drawn.brand || drawn.credits {
            VStack(spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                if drawn.brand {
                    if let brand { brand } else {
                        Image("PointrLogo", bundle: .module)
                            .resizable()
                            .scaledToFit()
                            .frame(maxWidth: 98, maxHeight: 34)
                            .accessibilityLabel(Text(verbatim: "Pointr"))
                    }
                }
                if !shownCredits.isEmpty {
                  // On the map the line is as wide as its credits, so a press
                  // or a drag beside them is the map's; on a surface it fills
                  // the box and centres them. Either way it scrolls when they
                  // are wider than the room there is.
                  KozmosHuggedWidthLayout(hugs: appearance == .map) {
                    ScrollView(.horizontal, showsIndicators: appearance == .surface) {
                      HStack(spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                        ForEach(shownCredits) { credit in
                            Group {
                                if let url = credit.destination {
                                    Link(destination: url) {
                                        creditText(credit.label, linked: true)
                                    }
                                    .accessibilityLabel(Text(verbatim: credit.label))
                                    .accessibilityAddTraits(.isLink)
                                    .accessibilityRemoveTraits(.isButton)
                                } else {
                                    creditText(credit.label, linked: false)
                                }
                            }
                            .lineLimit(1)
                            .multilineTextAlignment(.center)
                            .fixedSize(horizontal: true, vertical: true)
                        }
                      }
                      .padding(.horizontal, 2)
                      .padding(.top, 2)
                      .padding(.bottom, appearance == .surface ? 2 : 0)
                      .accessibilityElement(children: .contain)
                      .frame(minWidth: appearance == .surface ? creditViewportWidth : nil)
                      .background(GeometryReader { proxy in
                          Color.clear.preference(key: AttributionRowHeight.self, value: proxy.size.height)
                      })
                    }
                    .frame(height: creditRowHeight)
                    .onPreferenceChange(AttributionRowHeight.self) {
                        creditRowHeight = AttributionRowHeight.stabilized(
                            current: creditRowHeight, measured: $0, scale: displayScale
                        )
                    }
                    .background(GeometryReader { proxy in
                        Color.clear.onAppear { creditViewportWidth = proxy.size.width }
                            .onChange(of: proxy.size.width) { creditViewportWidth = $0 }
                    })
                  }
                  // The box keeps the room it had: its rounded corners would
                  // otherwise cut the first and the last credit's halo.
                  .frame(maxWidth: .infinity)
                }
            }
            .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing100)
            .padding(.top, KozmosDimensions.primitivesLayoutSpacing100)
            .padding(.bottom, appearance == .surface ? KozmosDimensions.primitivesLayoutSpacing100 : 0)
            .background(appearance == .surface ? KozmosColors.primitivesColorsBackground0 : Color.clear)
            .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
            .accessibilityElement(children: .contain)
            .accessibilityLabel(Text(verbatim: label))
        }
    }

    /// The halo is painted, not extra Text views: SwiftUI's scroll accessibility
    /// bridge can expose background Text copies even when their group is hidden.
    private func creditText(_ label: String, linked: Bool) -> some View {
        // Medium where it is a link, as every link is. Set here, so the halo
        // is drawn from the same letters.
        let font = KozmosTextStep.credit.font(weight: linked ? .medium : .regular, at: dynamicTypeSize)
        let text = Text(verbatim: label).font(font).underline(linked)
        let width = KozmosDimensions.semanticsMapAttributionHaloWidth
        return text
            .foregroundColor(appearance == .map ? KozmosColors.semanticsMapAttributionText : KozmosColors.primitivesColorsForeground300)
            .background {
                if appearance == .map {
                    Canvas { context, size in
                        let glyphs = context.resolve(text
                            .foregroundColor(KozmosColors.semanticsMapAttributionHalo))
                        for index in 0..<8 {
                            context.draw(glyphs, at: CGPoint(
                                x: size.width / 2 + CGFloat([-1, 0, 1, -1, 1, -1, 0, 1][index]) * width,
                                y: size.height / 2 + CGFloat([-1, -1, -1, 0, 0, 1, 1, 1][index]) * width
                            ))
                        }
                    }
                    .accessibilityHidden(true)
                    .allowsHitTesting(false)
                }
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: label))
    }
}

/// Proposes its one child no more than the width it wants, and takes the
/// child's size: a `ScrollView` otherwise fills whatever it is offered. With
/// `hugs` false the child is proposed what this is.
private struct KozmosHuggedWidthLayout: Layout {
    let hugs: Bool

    private func proposal(_ proposal: ProposedViewSize, _ child: LayoutSubview) -> ProposedViewSize {
        guard hugs else { return proposal }
        let wanted = child.sizeThatFits(.unspecified).width
        return ProposedViewSize(width: min(wanted, proposal.width ?? wanted), height: proposal.height)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        subviews.first.map { $0.sizeThatFits(self.proposal(proposal, $0)) } ?? .zero
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        subviews.first.map { $0.place(at: bounds.origin, anchor: .topLeading, proposal: self.proposal(proposal, $0)) }
    }
}

struct AttributionRowHeight: PreferenceKey {
    static var defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) {
        value = max(value, nextValue())
    }
    /// Centered fractional-point layouts can alternate by one physical pixel.
    /// Keep the larger viewport in that case; accept real intrinsic-size changes.
    static func stabilized(current: CGFloat, measured: CGFloat, scale: CGFloat) -> CGFloat {
        guard measured > 0 else { return current }
        let scale = max(scale, 1)
        let oldPixels = Int((current * scale).rounded())
        let newPixels = Int((measured * scale).rounded(.up))
        return newPixels > oldPixels || oldPixels - newPixels > 1
            ? CGFloat(newPixels) / scale : current
    }
}
