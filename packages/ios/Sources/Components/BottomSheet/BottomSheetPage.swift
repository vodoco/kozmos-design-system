#if os(iOS)
import SwiftUI
import UIKit

/// The screen a bottom sheet stands on, and how tall each of its heights is
/// there. All of a sheet is counted, down to the screen's edge.
struct KozmosBottomSheetRoom: Equatable {
    /// The screen, or the app's window.
    var height: CGFloat
    /// What the status bar and the home indicator keep.
    var top: CGFloat = 0
    var bottom: CGFloat = 0
    /// From the screen's foot to the keyboard's top, or the home indicator's
    /// while there is none.
    var covered: CGFloat = 0

    /// What is left of the page over the tallest sheet, as the web's 1rem.
    static var over: CGFloat { KozmosDimensions.primitivesLayoutSpacing200 }

    /// The tallest a sheet stands, to where it would end with no keyboard. It
    /// stands on the keyboard as tall as it was, as far as there is room.
    var most: CGFloat { max(0, height - top - Self.over - max(0, covered - bottom)) }

    /// `contents` is the room what it holds needs, over the home indicator;
    /// nil until that is measured.
    func height(of detent: KozmosBottomSheetDetent, contents: CGFloat?) -> CGFloat {
        let wanted: CGFloat
        switch detent {
        case .medium: wanted = height / 2
        case .large: wanted = most
        case .fraction(let share): wanted = height * share
        case .height(let points): wanted = points + bottom
        case .content: wanted = contents.map { $0 + bottom } ?? height / 2
        }
        return min(max(wanted, bottom), most)
    }

    /// The room a sheet this tall gives what it holds.
    func contents(of sheet: CGFloat) -> CGFloat { max(0, sheet - bottom) }
}

/// Where a finger has a sheet: as tall as `height`, and `drop` lower than it
/// stands. It follows the finger between its heights, and past them only a
/// little: up, into the room over it; down, where it may not be closed.
struct KozmosBottomSheetPull: Equatable {
    var height: CGFloat
    /// Over the tallest it may be.
    var stretch: CGFloat = 0
    var drop: CGFloat = 0

    /// `pull` is how far the finger has gone, down being positive.
    init(from rest: CGFloat, pull: CGFloat, smallest: CGFloat, largest: CGFloat, mayClose: Bool) {
        let free = rest - pull
        height = min(max(free, smallest), largest)
        if free > largest {
            stretch = Self.resisted(free - largest, within: KozmosBottomSheetRoom.over)
        } else if free < smallest {
            drop = mayClose ? smallest - free : Self.resisted(smallest - free, within: KozmosDimensions.primitivesLayoutSpacing600)
        }
    }

    /// Slower the further it goes, and never as far as `most`.
    static func resisted(_ distance: CGFloat, within most: CGFloat) -> CGFloat {
        most * (1 - 1 / (distance * 0.55 / most + 1))
    }
}

/// Gives the sheet its height, its contents at its top. One that stands as
/// tall as what it holds is measured in the same pass, so it is never drawn at
/// another height first; `tell` hears that measure, for a drag to start from.
private struct KozmosBottomSheetHeight: Layout {
    var height: CGFloat
    /// What it holds as last told. The sheet is as tall as what it holds now,
    /// and as much over or under it as `height` is from this.
    let told: CGFloat?
    let fits: Bool
    let most: CGFloat
    let tell: ((CGFloat) -> Void)?

    var animatableData: CGFloat {
        get { height }
        set { height = newValue }
    }

    private func own(_ width: CGFloat?, _ subviews: Subviews) -> CGFloat {
        min(subviews.first?.sizeThatFits(ProposedViewSize(width: width, height: most)).height ?? 0, most)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        CGSize(width: proposal.width ?? 0, height: max(0, fits ? own(proposal.width, subviews) + height - (told ?? height) : height))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var height = bounds.height
        if let tell {
            let own = own(bounds.width, subviews)
            if fits { height = max(height, own) }
            if abs(own - (told ?? -1)) > 0.25 { DispatchQueue.main.async { tell(own) } }
        }
        subviews.first?.place(at: bounds.origin, proposal: ProposedViewSize(width: bounds.width, height: height))
    }
}

/// A bottom sheet and the scrim it darkens the app with, on a screen of their
/// own (decision 335): from edge to edge, square at the foot, its surface under
/// the home indicator and what it holds over it. The system's own sheet floats
/// 8 from the edges on iOS 26.
struct KozmosBottomSheetPage<Content: View>: View {
    @Binding var isPresented: Bool
    let options: KozmosBottomSheetOptions
    /// It has left the screen.
    let gone: () -> Void
    let content: Content

    /// Nil until it is moved: the smallest there is.
    @State private var detent: KozmosBottomSheetDetent?
    @State private var pull: CGFloat?
    /// Whether it follows that pull down past its smallest: asked as the pull
    /// begins.
    @State private var follows = true
    /// 0 below the screen, 1 at rest.
    @State private var arrival: CGFloat = 0
    @State private var contents: CGFloat?
    /// The phone's own safe areas, without the keyboard.
    @State private var phone: EdgeInsets?
    @State private var touches = KozmosPanelInnerScrolls()
    @State private var cover = KozmosBottomSheetCover()
    @KozmosReduceMotion private var reduceMotion
    @Environment(\.layoutDirection) private var layoutDirection
    @Environment(\.kozmosAnalytics) private var trackEvent

    var body: some View {
        GeometryReader { space in
            let insets = space.safeAreaInsets
            page(insets, KozmosBottomSheetRoom(
                height: space.size.height + insets.top + insets.bottom,
                top: (phone ?? insets).top, bottom: (phone ?? insets).bottom, covered: insets.bottom))
        }
        .background {
            GeometryReader { Color.clear.preference(key: KozmosContainerSafeAreaKey.self, value: $0.safeAreaInsets) }
                .ignoresSafeArea(.keyboard)
        }
        .onPreferenceChange(KozmosContainerSafeAreaKey.self) { phone = $0 }
        .background(KozmosBottomSheetCoverView(cover: cover).accessibilityHidden(true))
        .task(id: isPresented) {
            if isPresented { await arrive() } else { await leave() }
        }
    }

    private func page(_ insets: EdgeInsets, _ room: KozmosBottomSheetRoom) -> some View {
        let stops = KozmosSheetStops(options.detents) { room.height(of: $0, contents: contents) }
        let now = detent ?? stops.detents.first ?? .medium
        let rest = room.height(of: now, contents: contents)
        let drawn = KozmosBottomSheetPull(from: rest, pull: pull ?? 0, smallest: stops.smallest ?? rest, largest: stops.largest ?? rest,
                                          mayClose: follows)
        // Below the screen, its shadow too.
        let away = room.contents(of: drawn.height) + room.covered + KozmosDimensions.primitivesLayoutSpacing400
        return ZStack(alignment: .bottom) {
            KozmosColors.semanticsOverlayScrim
                .ignoresSafeArea()
                .opacity(arrival)
                .onTapGesture { dismiss() }
                .accessibilityHidden(true)
            sheet(insets, room, stops, now, drawn)
                .offset(y: reduceMotion ? drawn.drop : drawn.drop + (away - drawn.drop) * (1 - arrival))
                .opacity(reduceMotion ? arrival : 1)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottom)
        .allowsHitTesting(isPresented)
    }

    private func sheet(_ insets: EdgeInsets, _ room: KozmosBottomSheetRoom, _ stops: KozmosSheetStops<KozmosBottomSheetDetent>,
                       _ now: KozmosBottomSheetDetent, _ drawn: KozmosBottomSheetPull) -> some View {
        // From the contents' room to the screen's edges.
        let edges = EdgeInsets(top: 0, leading: -insets.leading, bottom: -insets.bottom, trailing: -insets.trailing)
        let outline = KozmosDrawerShape(side: .bottom, layoutDirection: layoutDirection, radius: KozmosCorner.card)
        return KozmosBottomSheetHeight(
            height: room.contents(of: drawn.height) + drawn.stretch, told: contents, fits: now == .content,
            most: room.contents(of: room.most), tell: options.detents.contains(.content) ? { contents = $0 } : nil
        ) {
            KozmosSheetBody(header: options.header, close: close) { content }
                .frame(maxWidth: .infinity, alignment: .topLeading)
                // Inside its line, as the web's border puts it.
                .padding(.top, KozmosCorner.edge)
        }
        .mask { outline.padding(edges) }
        .background {
            outline
                .fill(KozmosColors.primitivesColorsBackground0)
                .overlay(alignment: .top) {
                    // Along its top and round its corners: its other edges are
                    // the screen's.
                    outline.strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: KozmosCorner.edge)
                        .mask(alignment: .top) { Rectangle().frame(height: KozmosCorner.card) }
                }
                .kozmosElevation(KozmosShadows.semanticsElevationOverlay)
                .padding(edges)
        }
        .background { catcher(room, stops, now).padding(edges).padding(.top, -KozmosPanelCorner.over) }
        .overlay(alignment: .top) {
            if options.showsGrip(of: stops.detents.count) { grip(room, stops, now) }
        }
        .accessibilityElement(children: .contain)
        .accessibilityAddTraits(.isModal)
        .accessibilityAction(.escape) { dismiss() }
        .modifier(KozmosBottomSheetEscape(dismiss: dismiss))
    }

    // MARK: Its grip

    /// 48 by 5 and 8 under the sheet's line, as the web's and Android's. It
    /// takes a press on 44 by 48, from 24 over the sheet, as the map's does.
    private func grip(_ room: KozmosBottomSheetRoom, _ stops: KozmosSheetStops<KozmosBottomSheetDetent>, _ now: KozmosBottomSheetDetent) -> some View {
        let height = room.height(of: now, contents: contents)
        return Capsule()
            .fill(KozmosColors.primitivesColorsForeground400.opacity(0.4))
            .frame(width: KozmosBottomSheetGrip.size.width, height: KozmosBottomSheetGrip.size.height)
            .padding(.top, KozmosCorner.edge + KozmosCorner.gap)
            .frame(width: KozmosBottomSheetGrip.size.width, height: KozmosBottomSheetGrip.reach, alignment: .top)
            .padding(.top, KozmosPanelCorner.over)
            .contentShape(Rectangle())
            .onTapGesture { move(to: stops.cycled(from: now, height: height)) }
            .padding(.top, -KozmosPanelCorner.over)
            .accessibilityElement()
            .accessibilityLabel(Text(verbatim: options.handleLabel))
            .accessibilityValue(Text(verbatim: options.detentLabel?(now) ?? now.spoken))
            .accessibilityHint(Text(verbatim: options.handleHint))
            .accessibilityAdjustableAction { direction in
                move(to: stops.stepped(from: now, height: height, by: direction == .increment ? 1 : -1))
            }
            // With one height there is nothing it does.
            .accessibilityHidden(stops.detents.count < 2)
    }

    private func move(to next: KozmosBottomSheetDetent) {
        withAnimation(reduceMotion ? nil : KozmosMotion.standard) { detent = next }
    }

    // MARK: Its drag

    /// The map's panel's own: the whole sheet drags, by the same rule of what
    /// is its and what is a scroll's (`KozmosPanelDragKind`).
    private func catcher(_ room: KozmosBottomSheetRoom, _ stops: KozmosSheetStops<KozmosBottomSheetDetent>, _ now: KozmosBottomSheetDetent) -> some View {
        let rest = room.height(of: now, contents: contents)
        return GeometryReader { box in
            KozmosSheetPanCatcher(
                inner: touches, isAlone: true,
                shouldBegin: { start, translation in
                    // From the sheet's top; the 24 over it are the grip's.
                    let y = start.y - KozmosPanelCorner.over
                    let onGrip = options.showsGrip(of: stops.detents.count) && y < KozmosBottomSheetGrip.reach
                        && abs(start.x - box.size.width / 2) <= KozmosBottomSheetGrip.size.width / 2
                    guard y >= 0 || onGrip else { return false }
                    let under = touches.under(start)
                    guard onGrip || !under.dragsItself else { return false }
                    // At the tallest a drag up is a scroll's, where one is.
                    let scrolls = under.scrolled != nil && rest >= (stops.largest ?? rest) - 0.5
                    return KozmosPanelDragKind.decide(startsInHandle: onGrip, translation: translation,
                                                      atLargestDetent: scrolls, scrollOffset: under.scrolled ?? 0) != .content
                },
                changed: {
                    if pull == nil { follows = mayClose }
                    pull = $0
                },
                ended: { translation, velocity in
                    let landing = KozmosSheetStops<KozmosBottomSheetDetent>.landing(from: rest, translation: translation, velocity: velocity)
                    if mayClose, landing < (stops.smallest ?? 0) / 2 {
                        close()
                        // An app that keeps it has it back.
                        DispatchQueue.main.async { if isPresented { settle(at: now) } }
                    } else {
                        settle(at: stops.nearest(to: landing) ?? now)
                    }
                })
        }
    }

    private func settle(at next: KozmosBottomSheetDetent) {
        withAnimation(reduceMotion ? nil : KozmosMotion.standard) {
            pull = nil
            detent = next
        }
    }

    // MARK: Coming and going

    /// Whether a drag, a tap outside or an escape closes it: not where the app
    /// refuses them, nor what it holds, with `interactiveDismissDisabled`.
    /// Asked for at a touch, never while the page is drawn (`isHeld`).
    private var mayClose: Bool { options.dismissible && !cover.isHeld }

    /// The visitor closes it: the tracker hears `drawer_closed`, as from the
    /// web's sheet, which is a Drawer, then the app is asked. What the app
    /// closes, or what it holds with `dismiss`, does not come here.
    private func close() {
        guard isPresented else { return }
        trackEvent(KozmosAnalyticsEvent(eventName: "drawer_closed", component: "Drawer"))
        isPresented = false
    }

    /// What is asked for from outside it: whether it closed.
    @discardableResult private func dismiss() -> Bool {
        guard mayClose else { return false }
        close()
        return true
    }

    private func arrive() async {
        pull = nil
        withAnimation(KozmosPartMotion.bottomSheet(opening: true, reduceMotion: reduceMotion)) { arrival = 1 }
        // Into the sheet once it is there: on its way it is off the screen,
        // where there is nothing for VoiceOver to land on.
        try? await Task.sleep(nanoseconds: UInt64(KozmosPartMotion.bottomSheetArrives * 1_000_000_000))
        if !Task.isCancelled { KozmosVoiceOver.go(nil) }
    }

    private func leave() async {
        withAnimation(KozmosPartMotion.bottomSheet(opening: false, reduceMotion: reduceMotion)) { arrival = 0 }
        try? await Task.sleep(nanoseconds: UInt64(KozmosPartMotion.bottomSheetLeaves * 1_000_000_000))
        if !Task.isCancelled { gone() }
    }
}

enum KozmosBottomSheetGrip {
    static let size = CGSize(width: 48, height: 5)
    /// How far down the sheet it takes a press: with the 24 over it, 44.
    static let reach: CGFloat = 20
}

/// A hardware keyboard's Escape closes the sheet, once nothing in it has taken
/// the key: a search clears its words first.
private struct KozmosBottomSheetEscape: ViewModifier {
    let dismiss: () -> Bool

    func body(content: Content) -> some View {
        content.background {
            Button("") { _ = dismiss() }
                .kozmosBorderlessButtonStyle()
                .keyboardShortcut(.cancelAction)
                .opacity(0)
                .accessibilityHidden(true)
        }
    }
}

// MARK: - The screen it stands on

/// Stands a bottom sheet over the whole app, its bars too, from wherever in the
/// tree it is asked for: in a cover of the system's with a clear back, which
/// comes and goes at once while the sheet and its scrim move in it. So what the
/// sheet holds has the app's environment, `dismiss` closes it, and it can
/// present another.
struct KozmosBottomSheetPresenter<SheetContent: View>: ViewModifier {
    @Binding var isPresented: Bool
    let options: KozmosBottomSheetOptions
    let sheetContent: SheetContent
    /// The cover is there until the sheet has left.
    @State private var isUp = false
    @State private var opener = KozmosBottomSheetOpener()
    @Environment(\.layoutDirection) private var layoutDirection

    func body(content host: Content) -> some View {
        host
            .fullScreenCover(isPresented: Binding(get: { isUp }, set: { if !$0 { isPresented = false } }),
                             onDismiss: { opener.goBack() }) {
                KozmosBottomSheetPage(isPresented: $isPresented, options: options, gone: { cover(false) }, content: sheetContent)
                    .modifier(KozmosClearCover())
                    // A presentation reads the way the phone does, and not the
                    // way an app has set itself: a drawer follows the app.
                    .environment(\.layoutDirection, layoutDirection)
            }
            .onAppear { if isPresented { cover(true) } }
            .onChange(of: isPresented) { if $0 { cover(true) } }
    }

    private func cover(_ up: Bool) {
        guard up != isUp else { return }
        if up { opener.remember() }
        var atOnce = Transaction()
        atOnce.disablesAnimations = true
        withTransaction(atOnce) { isUp = up }
    }
}

/// What VoiceOver was on when the sheet opened, for it to go back to.
@MainActor
final class KozmosBottomSheetOpener {
    private weak var element: NSObject?

    func remember() { element = KozmosVoiceOver.focused() as? NSObject }

    func goBack() {
        if let element { KozmosVoiceOver.go(element) }
        element = nil
    }
}

private struct KozmosClearCover: ViewModifier {
    func body(content: Content) -> some View {
        if #available(iOS 16.4, *) {
            content.presentationBackground(.clear)
        } else {
            // KozmosBottomSheetCoverView clears it.
            content
        }
    }
}

/// The view controller the sheet's page is in.
@MainActor
final class KozmosBottomSheetCover {
    fileprivate(set) weak var controller: UIViewController?

    /// What the sheet holds refuses to be closed: SwiftUI tells the controller
    /// of an `interactiveDismissDisabled` in it. Never read it in a view's
    /// body: SwiftUI works the answer out from the view it is drawing, and what
    /// had changed is then drawn only with the change after it.
    var isHeld: Bool { controller?.isModalInPresentation ?? false }
}

private struct KozmosBottomSheetCoverView: UIViewRepresentable {
    let cover: KozmosBottomSheetCover

    func makeUIView(context: Context) -> Finder { Finder(cover) }
    func updateUIView(_ view: Finder, context: Context) {}

    final class Finder: UIView {
        private let cover: KozmosBottomSheetCover

        init(_ cover: KozmosBottomSheetCover) {
            self.cover = cover
            super.init(frame: .zero)
            isUserInteractionEnabled = false
        }

        required init?(coder: NSCoder) { nil }

        override func didMoveToWindow() {
            super.didMoveToWindow()
            guard let window else { return }
            var responder: UIResponder? = self
            while let here = responder, !(here is UIViewController) { responder = here.next }
            var controller = responder as? UIViewController
            while let parent = controller?.parent { controller = parent }
            cover.controller = controller
            controller?.view.backgroundColor = .clear
            // An app that takes the sheet's own view away takes it at once: it
            // fades, where it would slide with its scrim.
            controller?.modalTransitionStyle = .crossDissolve
            // The app behind it is not VoiceOver's until it has gone.
            var top: UIView = self
            while let above = top.superview, above !== window { top = above }
            top.accessibilityViewIsModal = true
        }
    }
}
#endif
