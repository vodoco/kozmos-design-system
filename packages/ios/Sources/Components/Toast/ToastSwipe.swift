import SwiftUI
#if canImport(UIKit)
import UIKit.UIGestureRecognizerSubclass
#endif

/// Where a finger has a toast (decision 343). It follows the finger toward the
/// inline end, right or, right to left, left, and never the other way, as the
/// web's and Compose's do.
struct KozmosToastSwipe: Equatable {
    /// How far it is from its place, toward the end.
    let gone: CGFloat
    /// The toast's own width.
    let width: CGFloat

    /// Compose's: points a second.
    static let fling: CGFloat = 400

    init(_ gone: CGFloat, width: CGFloat) {
        self.gone = max(0, gone)
        self.width = width
    }

    /// Let go past half its width, or flung to the end, it leaves.
    func leaves(at velocity: CGFloat) -> Bool { gone > width / 2 || velocity > Self.fling }

    /// Whether a finger that has gone so far is swiping it: to the end, and
    /// further than up or down. `end` is 1 where that is right, -1 where left.
    static func begins(_ moved: CGSize, end: CGFloat) -> Bool { moved.width * end > abs(moved.height) }
}

/// Moves a toast from its place as one piece. An offset's animation moved its
/// words and its surface each in a time of their own, and the words ran out of
/// it as it sprang back.
struct KozmosToastShift: GeometryEffect {
    /// To the inline end: SwiftUI turns it round with the reading direction.
    var gone: CGFloat

    var animatableData: CGFloat {
        get { gone }
        set { gone = newValue }
    }

    func effectValue(size: CGSize) -> ProjectionTransform {
        ProjectionTransform(CGAffineTransform(translationX: gone, y: 0))
    }
}

/// A toast on its way out: it fades, and one that was swiped goes on further.
struct KozmosToastLeaving: ViewModifier {
    let gone: CGFloat
    let further: CGFloat

    func body(content: Content) -> some View {
        content.modifier(KozmosToastShift(gone: gone * further)).opacity(1 - gone)
    }
}

/// What a finger or a pointer does to a toast.
struct KozmosToastTouch: ViewModifier {
    @Binding var pause: KozmosToastPause
    let swiped: (KozmosToastSwipe) -> Void
    /// Let go, and whether it leaves.
    let letGo: (Bool) -> Void
    @Environment(\.layoutDirection) private var layoutDirection

    /// A finger's way is told from left to right, whichever way the app reads.
    private var end: CGFloat { layoutDirection == .rightToLeft ? -1 : 1 }

    func body(content: Content) -> some View {
        touched(content).onHover { pause.hovered = $0 }
    }

    #if canImport(UIKit)
    private func touched(_ content: Content) -> some View {
        content.background {
            KozmosToastFinger(end: end, held: { pause.held = $0 }, swiped: swiped, letGo: letGo).accessibilityHidden(true)
        }
    }
    #else
    @State private var width: CGFloat = 0

    /// A Mac's pointer is over the toast while it drags it.
    private func touched(_ content: Content) -> some View {
        content
            .background(GeometryReader { box in
                Color.clear.onAppear { width = box.size.width }.onChange(of: box.size.width) { width = $0 }
            })
            .highPriorityGesture(DragGesture(minimumDistance: 10, coordinateSpace: .global).onChanged { drag in
                swiped(swipe(drag))
            }.onEnded { drag in
                let velocity = (drag.predictedEndTranslation.width - drag.translation.width) * 4
                letGo(swipe(drag).leaves(at: velocity * end))
            })
    }

    private func swipe(_ drag: DragGesture.Value) -> KozmosToastSwipe { KozmosToastSwipe(drag.translation.width * end, width: width) }
    #endif
}

#if canImport(UIKit)
/// The finger on a toast, as UIKit sees it: recognisers on the hosting view, as
/// the bottom sheet's is (`KozmosSheetPanCatcher`), and this view, as large as
/// the toast, for where it is. One watches for a finger and takes nothing. The
/// other is the swipe, which begins only toward the end: it takes the touch
/// from the button it came down on, and leaves every other drag to the page.
private struct KozmosToastFinger: UIViewRepresentable {
    let end: CGFloat
    let held: (Bool) -> Void
    let swiped: (KozmosToastSwipe) -> Void
    let letGo: (Bool) -> Void

    func makeCoordinator() -> Coordinator { Coordinator(self) }

    func makeUIView(context: Context) -> FingerView {
        let view = FingerView()
        view.isUserInteractionEnabled = false
        view.coordinator = context.coordinator
        context.coordinator.view = view
        return view
    }

    func updateUIView(_ view: FingerView, context: Context) { context.coordinator.finger = self }

    static func dismantleUIView(_ view: FingerView, coordinator: Coordinator) { coordinator.leave() }

    @MainActor final class Coordinator: NSObject, UIGestureRecognizerDelegate {
        var finger: KozmosToastFinger
        weak var view: UIView?
        private let watch = KozmosToastWatch()
        private let pan = UIPanGestureRecognizer()

        init(_ finger: KozmosToastFinger) {
            self.finger = finger
            super.init()
            watch.told = { [weak self] in self?.finger.held($0) }
            pan.addTarget(self, action: #selector(panned))
            pan.maximumNumberOfTouches = 1
            for recogniser in [watch, pan] { recogniser.delegate = self }
        }

        func join(_ host: UIView) {
            guard pan.view !== host else { return }
            leave()
            for recogniser in [watch, pan] { host.addGestureRecognizer(recogniser) }
        }

        func leave() {
            for recogniser in [watch, pan] { recogniser.view?.removeGestureRecognizer(recogniser) }
        }

        @objc private func panned() {
            let width = view?.bounds.width ?? 0
            let swipe = KozmosToastSwipe(pan.translation(in: pan.view).x * finger.end, width: width)
            switch pan.state {
            case .began:
                // From where it is: the finger went a little way first.
                pan.setTranslation(.zero, in: pan.view)
            case .changed:
                finger.swiped(swipe)
            case .ended:
                finger.letGo(swipe.leaves(at: pan.velocity(in: pan.view).x * finger.end))
            case .cancelled, .failed:
                finger.letGo(false)
            default:
                break
            }
        }

        func gestureRecognizer(_ recogniser: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
            guard let view else { return false }
            return view.bounds.contains(touch.location(in: view))
        }

        func gestureRecognizerShouldBegin(_ recogniser: UIGestureRecognizer) -> Bool {
            guard recogniser === pan else { return true }
            let moved = pan.translation(in: pan.view)
            return KozmosToastSwipe.begins(CGSize(width: moved.x, height: moved.y), end: finger.end)
        }

        func gestureRecognizer(_ recogniser: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool {
            recogniser === watch
        }

        /// A swipe from the screen's edge is the system's before it is the
        /// toast's.
        func gestureRecognizer(_ recogniser: UIGestureRecognizer, shouldRequireFailureOf other: UIGestureRecognizer) -> Bool {
            recogniser === pan && isEdge(other)
        }

        /// Any other drag round the toast waits to hear that it is no swipe of
        /// the toast's: a page's scroll, and iOS 26's way back from anywhere
        /// on a page.
        func gestureRecognizer(_ recogniser: UIGestureRecognizer, shouldBeRequiredToFailBy other: UIGestureRecognizer) -> Bool {
            recogniser === pan && other is UIPanGestureRecognizer && !isEdge(other)
        }

        /// iOS 26's way back is of an edge's class too.
        private func isEdge(_ other: UIGestureRecognizer) -> Bool {
            guard other is UIScreenEdgePanGestureRecognizer else { return false }
            guard let pages = other.view?.next as? UINavigationController else { return true }
            return pages.interactivePopGestureRecognizer === other
        }
    }

    final class FingerView: UIView {
        weak var coordinator: Coordinator?

        override func didMoveToWindow() {
            super.didMoveToWindow()
            guard window != nil else { return }
            var above = superview
            while let view = above, !String(describing: type(of: view)).contains("HostingView") { above = view.superview }
            if let above { coordinator?.join(above) }
        }
    }
}

/// Tells while a finger is down on a toast, whatever else it does, and
/// recognises nothing.
private final class KozmosToastWatch: UIGestureRecognizer {
    var told: ((Bool) -> Void)?
    private var fingers = Set<UITouch>()

    init() {
        super.init(target: nil, action: nil)
        cancelsTouchesInView = false
        delaysTouchesEnded = false
    }

    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
        if fingers.isEmpty { told?(true) }
        fingers.formUnion(touches)
    }

    override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent) { lift(touches) }
    override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent) { lift(touches) }

    private func lift(_ touches: Set<UITouch>) {
        fingers.subtract(touches)
        if fingers.isEmpty { state = .failed }
    }

    override func reset() {
        super.reset()
        fingers = []
        told?(false)
    }

    override func canPrevent(_ other: UIGestureRecognizer) -> Bool { false }
    override func canBePrevented(by other: UIGestureRecognizer) -> Bool { false }
}
#endif
