import CoreGraphics
import Foundation
#if canImport(UIKit)
import UIKit.UIGestureRecognizerSubclass
#endif

/// How long a finger has been still, by the touch's own clock, so a busy app
/// that hears of a move late counts from when it was made.
///
/// A `UIPanGestureRecognizer` keeps a finger's speed after the finger has
/// stopped: dragged at 400 points a second and then held for 0.3 s, it still
/// had 355 as it lifted, and the toast it held was thrown away.
struct KozmosFingerRest {
    /// A finger still for so long has stopped, and lets go of what it holds
    /// where it is.
    static let stopped: TimeInterval = 0.1

    private var at: CGPoint?
    private var movedAt: TimeInterval = 0

    /// A touch that is heard of again and has not moved, for its force or its
    /// size, is as still as before.
    mutating func moved(to point: CGPoint, at time: TimeInterval) {
        guard point != at else { return }
        at = point
        movedAt = time
    }

    mutating func reset() { self = KozmosFingerRest() }

    /// The speed it lets go at, of the one it last moved at.
    func speed(_ last: CGPoint, liftedAt time: TimeInterval) -> CGPoint {
        time - movedAt >= Self.stopped ? .zero : last
    }
}

#if canImport(UIKit)
/// A pan that knows when its finger has stopped.
final class KozmosFingerPan: UIPanGestureRecognizer {
    private var rest = KozmosFingerRest()
    private var lifted: TimeInterval = 0

    /// How fast what it drags is let go, points a second: nothing where the
    /// finger had stopped.
    func speedLetGo(in view: UIView?) -> CGPoint { rest.speed(velocity(in: view), liftedAt: lifted) }

    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
        note(touches)
        super.touchesBegan(touches, with: event)
    }

    override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent) {
        note(touches)
        super.touchesMoved(touches, with: event)
    }

    override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent) {
        lifted = touches.map(\.timestamp).max() ?? ProcessInfo.processInfo.systemUptime
        super.touchesEnded(touches, with: event)
    }

    override func reset() {
        super.reset()
        rest.reset()
    }

    private func note(_ touches: Set<UITouch>) {
        guard let touch = touches.first else { return }
        rest.moved(to: touch.location(in: nil), at: touch.timestamp)
    }
}
#endif
