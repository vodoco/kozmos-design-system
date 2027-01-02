import SwiftUI

/// The frame `KozmosScannerViewfinder` and `KozmosCameraViewfinder` share
/// (decision 278), as React's `ViewfinderChrome` draws it: the app's picture
/// edge to edge, dimmed but for a clear square; over it a close button, a title
/// and, at the foot, a card with the hint. Every number is the web recipe's.
///
/// It fills its box and runs under the status bar and the home indicator;
/// what it draws over the picture stands clear of both.
struct KozmosViewfinderChrome<Feed: View, Action: View, Shutter: View>: View {
    /// How wide the clear square is, where there is room.
    let size: CGFloat
    let title: String
    let titleLevel: KozmosHeadingLevel
    let closeLabel: String
    let frameLabel: String?
    let hint: String
    var detected = false
    let onClose: () -> Void
    let feed: Feed
    let action: Action
    let shutter: Shutter

    var body: some View {
        GeometryReader { outer in
            let insets = outer.safeAreaInsets
            GeometryReader { box in
                over(box.size, insets)
                    .backgroundPreferenceValue(KozmosViewfinderSquareKey.self) { square in
                        GeometryReader { whole in dim(round: square.map { whole[$0] }) }
                    }
                    .background { picture }
            }
            .clipped()
            .ignoresSafeArea(.container)
        }
        .onChange(of: hint) { words in
            guard !words.isEmpty else { return }
            KozmosViewfinderVoice.post(KozmosNoticeAnnouncement(message: words, queued: true))
        }
    }

    // MARK: Under it

    /// The app's picture, and until there is one the page's colour under the
    /// scrim, twice: dark in both themes.
    private var picture: some View {
        let scrim = KozmosColors.semanticsOverlayScrim
        return ZStack {
            KozmosColors.primitivesColorsBackground0
            scrim
            scrim
            // In an overlay, so a picture that fills past the box doesn't
            // widen it.
            Color.clear.overlay { feed }
        }
    }

    /// The picture's dimming, 45 % black: the scrim's half, at nine tenths.
    private func dim(round square: CGRect?) -> some View {
        KozmosViewfinderDim(hole: square ?? .null)
            .fill(KozmosColors.semanticsOverlayScrim.opacity(0.9), style: FillStyle(eoFill: true))
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }

    // MARK: Over it

    private func over(_ box: CGSize, _ insets: EdgeInsets) -> some View {
        let padding = KozmosViewfinderPlan.padding(insets)
        return ScrollView(.vertical) {
            column(room: max(0, box.height - padding.top - padding.bottom), beside: KozmosViewfinderPlan.isBeside(in: box)).padding(padding)
        }
        .modifier(KozmosViewfinderScroll())
    }

    /// What scrolls: the header, the square and the foot, in `room` or taller,
    /// one under another or `beside` each other.
    func column(room: CGFloat, beside: Bool = false) -> some View {
        KozmosViewfinderLayout(size: size, room: room, beside: beside) {
            header
            square
            foot
        }
    }

    /// The close keeps its corner, however many lines the title takes.
    private var header: some View {
        HStack(alignment: .top, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            KozmosIconButton(closeMarkSize: 24, variant: .glass, action: onClose)
                .accessibilityLabel(closeLabel)
            KozmosHeading(title, level: .h4, tone: .onEmphasis, rank: titleLevel)
                .fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: .infinity, alignment: .leading)
                .kozmosViewfinderShade()
                .frame(minHeight: 44)
        }
    }

    private var square: some View {
        let edge = KozmosViewfinderPlan.edge, corner = KozmosViewfinderPlan.corner
        let colour = detected ? KozmosColors.primitivesColorsEmotionalSuccess500 : KozmosColors.primitivesColorsWhite
        // The edge is laid over the element, so VoiceOver's box is the square.
        return Color.clear
            .anchorPreference(key: KozmosViewfinderSquareKey.self, value: .bounds) { $0 }
            .accessibilityElement()
            .accessibilityLabel(frameLabel ?? "")
            .accessibilityAddTraits(.isImage)
            .accessibilityHidden(frameLabel == nil)
            .overlay {
                // Outside the square, as a browser's outline.
                RoundedRectangle(cornerRadius: corner + edge / 2, style: .continuous)
                    .stroke(colour, lineWidth: edge)
                    .padding(-edge / 2)
                    .accessibilityHidden(true)
            }
            .overlay { if detected { mark.accessibilityHidden(true) } }
    }

    /// A code is read: a tick on the success surface.
    private var mark: some View {
        KozmosPartMark("check", size: 32)
            .foregroundColor(KozmosEmotion.success.text)
            .frame(width: 56, height: 56)
            .background(Circle().fill(KozmosEmotion.success.surface))
    }

    private var foot: some View {
        VStack(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            KozmosCard(padding: .compact) {
                KozmosCardContent {
                    VStack(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                        KozmosText(hint, style: .subheadline)
                            .fixedSize(horizontal: false, vertical: true)
                            .frame(maxWidth: .infinity, alignment: .leading)
                        action
                    }
                }
            }
            shutter
        }
    }
}

/// Where a new hint is said: VoiceOver, after what it is saying, or a test's
/// record of it.
enum KozmosViewfinderVoice {
    @MainActor static var post: (KozmosNoticeAnnouncement) -> Void = kozmosTourPost
}

extension View {
    /// White words over a picture nobody chose: the scrim's shade behind them,
    /// three times, keeps them readable when it is white too.
    func kozmosViewfinderShade() -> some View {
        let shade = KozmosColors.semanticsOverlayScrim
        return shadow(color: shade, radius: 2).shadow(color: shade, radius: 2).shadow(color: shade, radius: 2)
    }
}

/// It bounces only where there is something to scroll.
private struct KozmosViewfinderScroll: ViewModifier {
    @ViewBuilder func body(content: Content) -> some View {
        if #available(iOS 16.4, macOS 13.3, *) { content.scrollBounceBehavior(.basedOnSize) } else { content }
    }
}

/// The clear square, for the dimming round it.
private struct KozmosViewfinderSquareKey: PreferenceKey {
    static let defaultValue: Anchor<CGRect>? = nil
    static func reduce(value: inout Anchor<CGRect>?, nextValue: () -> Anchor<CGRect>?) { value = value ?? nextValue() }
}

/// Everything but the square, filled even-odd. It ends under the middle of the
/// square's edge, so no seam shows between the two.
struct KozmosViewfinderDim: Shape {
    let hole: CGRect

    func path(in rect: CGRect) -> Path {
        var path = Path(rect)
        if !hole.isNull {
            let under = KozmosViewfinderPlan.edge / 2, corner = KozmosViewfinderPlan.corner + under
            path.addRoundedRect(in: hole.insetBy(dx: -under, dy: -under), cornerSize: CGSize(width: corner, height: corner), style: .continuous)
        }
        return path
    }

    /// The hole is where the square was measured, in either direction.
    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }
}

/// Where the header, the square and the foot stand, in the room between the
/// paddings. Where there is room the square's centre stands a little above the
/// middle, whatever the card says, so a new hint never moves it under a
/// person's aim. Where there is less it moves up to the header, then grows
/// smaller; when even 96 is too much, all three are taller than the room and
/// scroll.
///
/// On a phone on its side they stand beside each other (GAP-655): the square in
/// the middle, as tall as there is room for, the header at its start and the
/// foot at its end, in columns of 180 or more.
struct KozmosViewfinderPlan: Equatable {
    static let gap: CGFloat = 16
    static let edge: CGFloat = 3
    static let corner: CGFloat = 24
    /// The square's room is never less.
    static let leastMiddle: CGFloat = 96
    /// The foot is never wider: 28rem.
    static let widestFoot: CGFloat = 448
    /// The columns beside the square are never narrower.
    static let leastColumn: CGFloat = 180

    /// A phone on its side, by the sizes the map's shell tells one by.
    static func isBeside(in box: CGSize) -> Bool { box.width >= 600 && box.height < 480 }

    /// How wide each column beside the square is, in the room's `width`.
    static func column(_ size: CGFloat, in width: CGFloat) -> CGFloat {
        max(leastColumn, (width - size - edge * 2) / 2 - gap)
    }

    /// The square, from the top of the room.
    let squareTop: CGFloat
    let side: CGFloat
    let footTop: CGFloat
    let height: CGFloat

    init(size: CGFloat, room: CGSize, header: CGFloat, foot: CGFloat) {
        let square = size + Self.edge * 2
        var top = max(room.height * 0.4 - size / 2, header)
        var middle = square
        let over = top + middle + foot + Self.gap * 2 - room.height
        if over > 0 {
            let fromTop = min(over, top - header)
            top -= fromTop
            middle = max(Self.leastMiddle, middle - (over - fromTop))
        }
        height = max(room.height, top + middle + foot + Self.gap * 2)
        side = max(0, min(size, room.width - Self.edge * 2, middle - Self.edge * 2))
        squareTop = top + Self.gap + (middle - side) / 2
        footTop = height - foot
    }

    /// On a phone on its side: the square in the middle of the room, and the
    /// foot beside it in the middle too.
    init(size: CGFloat, beside room: CGSize, header: CGFloat, foot: CGFloat) {
        let row = max(room.height, Self.leastMiddle)
        let middle = room.width - (Self.column(size, in: room.width) + Self.gap) * 2
        side = max(0, min(size, middle - Self.edge * 2, row - Self.edge * 2))
        squareTop = (row - side) / 2
        footTop = max(0, (row - foot) / 2)
        height = max(row, header, foot)
    }

    /// Clear of the status bar and the home indicator, as the web's are of a
    /// phone's `env(safe-area-inset-*)`.
    static func padding(_ insets: EdgeInsets) -> EdgeInsets {
        EdgeInsets(top: max(16, insets.top + 8), leading: insets.leading + 16,
                   bottom: insets.bottom + 16, trailing: insets.trailing + 16)
    }
}

/// Lays out the header, the square and the foot by the plan.
private struct KozmosViewfinderLayout: Layout {
    let size: CGFloat
    /// The height between the paddings.
    let room: CGFloat
    let beside: Bool

    /// How wide the header and the foot are, in all of `width` or beside the square.
    private func widths(_ width: CGFloat) -> (header: CGFloat, foot: CGFloat) {
        let header = beside ? KozmosViewfinderPlan.column(size, in: width) : width
        return (header, min(header, KozmosViewfinderPlan.widestFoot))
    }

    private func plan(_ width: CGFloat, _ subviews: Subviews) -> KozmosViewfinderPlan {
        let widths = widths(width), room = CGSize(width: width, height: room)
        let header = subviews[0].sizeThatFits(ProposedViewSize(width: widths.header, height: nil)).height
        let foot = subviews[2].sizeThatFits(ProposedViewSize(width: widths.foot, height: nil)).height
        return beside ? KozmosViewfinderPlan(size: size, beside: room, header: header, foot: foot)
            : KozmosViewfinderPlan(size: size, room: room, header: header, foot: foot)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = proposal.width ?? KozmosViewfinderPlan.widestFoot
        return CGSize(width: width, height: plan(width, subviews).height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let plan = plan(bounds.width, subviews), widths = widths(bounds.width)
        // At the end beside the square, in the middle of its column.
        let footX = beside ? bounds.maxX - widths.header / 2 : bounds.midX
        subviews[0].place(at: bounds.origin, proposal: ProposedViewSize(width: widths.header, height: nil))
        subviews[1].place(at: CGPoint(x: bounds.midX, y: bounds.minY + plan.squareTop), anchor: .top, proposal: ProposedViewSize(width: plan.side, height: plan.side))
        subviews[2].place(at: CGPoint(x: footX, y: bounds.minY + plan.footTop), anchor: .top, proposal: ProposedViewSize(width: widths.foot, height: nil))
    }
}
