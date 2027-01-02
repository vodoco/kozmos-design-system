import SwiftUI

#if canImport(UIKit)
import UIKit

/// The sheet's drag, as UIKit sees it: a pan recogniser on the hosting view
/// that watches every touch over the sheet, begins only for a drag the rule
/// gives the sheet, and — because it begins — cancels the touches the
/// content under the finger had received, so a tile the drag started on
/// does not open when the finger lifts. A drag the rule leaves to the
/// content never begins, and the content's own scroll or tap runs
/// untouched. SwiftUI's own gestures cannot fail on a rule or cancel a
/// button's touch; this can.
struct KozmosSheetPanCatcher: UIViewRepresentable {
    /// What scrolls inside the sheet's own scroll view: it asks by a point in
    /// this view's space, the sheet's.
    let inner: KozmosPanelInnerScrolls
    /// What of the map over the middle of the sheet's top edge is the sheet's
    /// too: the rest of its grip's 44 (GAP-543). None where it has no grip.
    var reach = CGSize.zero
    /// Whether a drag is the sheet's or the content's and never both. The
    /// bottom sheet's is: it holds what an app puts in it, whose scroll views
    /// it cannot ask to stop while it moves, so each waits for the sheet to
    /// leave it the drag, and whatever has the finger already keeps it. The
    /// map shell's panel stops its own scroll view, and runs beside the rest.
    var isAlone = false
    /// Whether the sheet takes the drag: the start point in the sheet's
    /// space and how far the finger has gone.
    let shouldBegin: (CGPoint, CGSize) -> Bool
    let changed: (CGFloat) -> Void
    /// The final translation and the speed it is let go at, points per second:
    /// none where the finger had stopped.
    let ended: (CGFloat, CGFloat) -> Void

    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> CatcherView {
        let view = CatcherView()
        view.isUserInteractionEnabled = false
        view.backgroundColor = .clear
        view.coordinator = context.coordinator
        inner.sheet = view
        return view
    }

    func updateUIView(_ view: CatcherView, context: Context) {
        context.coordinator.isAlone = isAlone
        context.coordinator.reach = reach
        context.coordinator.shouldBegin = shouldBegin
        context.coordinator.changed = changed
        context.coordinator.ended = ended
        view.installIfNeeded()
    }

    static func dismantleUIView(_ view: CatcherView, coordinator: Coordinator) {
        coordinator.uninstall()
    }

    final class Coordinator: NSObject, UIGestureRecognizerDelegate {
        var isAlone = false
        var reach = CGSize.zero
        var shouldBegin: (CGPoint, CGSize) -> Bool = { _, _ in false }
        var changed: (CGFloat) -> Void = { _ in }
        var ended: (CGFloat, CGFloat) -> Void = { _, _ in }
        weak var catcher: CatcherView?
        weak var host: UIView?
        var pan: KozmosFingerPan?
        private var start: CGPoint?

        func uninstall() {
            if let pan, let host { host.removeGestureRecognizer(pan) }
            pan = nil
            host = nil
        }

        @objc func handle(_ pan: KozmosFingerPan) {
            guard let catcher else { return }
            let translation = pan.translation(in: catcher)
            switch pan.state {
            case .changed:
                changed(translation.y)
            case .ended:
                ended(translation.y, pan.speedLetGo(in: catcher).y)
            case .cancelled, .failed:
                ended(translation.y, 0)
            default:
                break
            }
        }

        // Where the finger comes down. By the time the drag is known for one it
        // is elsewhere: a fling, or a phone that was busy, has it over the
        // sheet's top, and the drag was taken for one that began on the map.
        func gestureRecognizer(_ recognizer: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
            if recognizer.numberOfTouches == 0 { start = touch.location(in: host) }
            return true
        }

        func gestureRecognizerShouldBegin(_ recognizer: UIGestureRecognizer) -> Bool {
            guard let pan = recognizer as? KozmosFingerPan, let catcher, let host else { return false }
            let inSheet = catcher.convert(start ?? pan.location(in: host), from: host)
            let over = CGRect(x: catcher.bounds.midX - reach.width / 2, y: -reach.height, width: reach.width, height: reach.height)
            guard catcher.bounds.contains(inSheet) || over.contains(inSheet) else { return false }
            return shouldBegin(inSheet, pan.gone(in: catcher))
        }

        // The content's scroll view and SwiftUI's own recognisers keep running
        // beside this one; the sheet disables the scroll it owns while it moves.
        func gestureRecognizer(
            _ gestureRecognizer: UIGestureRecognizer,
            shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer
        ) -> Bool { !isAlone }

        // It says at once whose the drag is, so a scroll view that waits for
        // it starts where it would have.
        func gestureRecognizer(
            _ gestureRecognizer: UIGestureRecognizer,
            shouldBeRequiredToFailBy other: UIGestureRecognizer
        ) -> Bool { isAlone && (other.view as? UIScrollView)?.panGestureRecognizer === other }
    }

    final class CatcherView: UIView {
        weak var coordinator: Coordinator?

        override func didMoveToWindow() {
            super.didMoveToWindow()
            installIfNeeded()
        }

        /// The recogniser lives on the hosting view — the one UIKit view that
        /// receives the touches SwiftUI's buttons and scroll views are drawn
        /// in — and this view, sized to the sheet, is only where it measures.
        func installIfNeeded() {
            guard let coordinator, coordinator.pan == nil, window != nil else { return }
            var candidate: UIView? = superview
            var host: UIView?
            while let view = candidate {
                if String(describing: type(of: view)).contains("HostingView") { host = view; break }
                candidate = view.superview
            }
            guard let host else { return }
            let pan = KozmosFingerPan(target: coordinator, action: #selector(Coordinator.handle(_:)))
            pan.delegate = coordinator
            pan.maximumNumberOfTouches = 1
            pan.cancelsTouchesInView = true
            host.addGestureRecognizer(pan)
            coordinator.pan = pan
            coordinator.host = host
            coordinator.catcher = self
        }
    }
}
#endif
