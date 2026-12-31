import SwiftUI
#if os(iOS)
import UIKit
import UIKit.UIGestureRecognizerSubclass
#endif

/// Where a slider takes a finger: 44 tall whatever stands round it, `over` of
/// it above the thumb's top. It takes no room in the layout.
struct KozmosSliderReach: Equatable {
    static let height: CGFloat = 44
    var over: CGFloat = (height - KozmosSliderLane.thumb) / 2
}

extension View {
    /// Gives what a finger does here to `hand`.
    ///
    /// On an iPhone a drag is a slider's only once it goes sideways: one that
    /// goes up or down is the page's scroll, and moves nothing here. SwiftUI's
    /// own drag gesture takes both or, given a distance to wait for, stops the
    /// page's scroll as it begins, so a recogniser of UIKit's reads it.
    @ViewBuilder
    func kozmosSliderTouch(_ hand: KozmosSliderHand, grip: KozmosSliderGrip) -> some View {
        #if os(iOS)
        if #available(iOS 18.0, *) {
            gesture(KozmosSliderGesture(hand: hand, grip: grip))
        } else {
            overlay { KozmosSliderTouchView(hand: hand, grip: grip).accessibilityHidden(true) }
        }
        #else
        gesture(DragGesture(minimumDistance: 0).onChanged { finger in
            if finger.translation == .zero, !hand.isDragging { return hand.touch(at: finger.location.x, grip) }
            hand.drag(to: finger.location.x, grip)
        }.onEnded { finger in
            hand.isDragging ? hand.lift(grip) : hand.press(at: finger.location.x, grip)
        })
        #endif
    }
}

#if os(iOS)
/// One finger on a slider. Until it has gone 4 it is no one's; then a finger
/// that has gone sideways is the slider's, which stops the scroll round it,
/// and any other gives up. One that lifts where it came down is a press.
final class KozmosSliderTouch: UIGestureRecognizer {
    /// How far a finger goes before it is a drag. Less than the 10 a scroll
    /// waits for, so a sideways drag is taken first.
    static let slack: CGFloat = 4

    /// Told as the finger comes down, before anyone has it.
    var onDown: (() -> Void)?
    /// Told once it is over, however it ended.
    var onOver: (() -> Void)?
    /// Told as it goes to the page's scroll, or is taken away.
    var onGivenUp: (() -> Void)?
    /// Whether a finger that goes sideways is its own. One that takes no drags
    /// reads presses.
    var takesDrags = true

    private var finger: UITouch?
    private var start: CGPoint = .zero

    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
        for touch in touches {
            if finger == nil {
                finger = touch
                start = touch.location(in: nil)
                onDown?()
            } else {
                ignore(touch, for: event)
            }
        }
    }

    override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent) {
        guard let finger, touches.contains(finger) else { return }
        guard state == .possible else { state = .changed; return }
        let now = finger.location(in: nil)
        let sideways = abs(now.x - start.x), along = abs(now.y - start.y)
        guard max(sideways, along) >= Self.slack else { return }
        state = takesDrags && sideways > along ? .began : .failed
        if state == .failed { onGivenUp?() }
    }

    override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent) {
        if let finger, touches.contains(finger) { state = .ended }
    }

    override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent) {
        guard let finger, touches.contains(finger) else { return }
        if state == .possible { onGivenUp?() }
        state = state == .possible ? .failed : .cancelled
    }

    override func reset() {
        super.reset()
        finger = nil
        onOver?()
    }

    /// What its state asks of the hand, with the finger at `x`.
    @MainActor func tell(_ hand: KozmosSliderHand, at x: CGFloat, _ grip: KozmosSliderGrip) {
        switch state {
        case .began, .changed: hand.drag(to: x, grip)
        case .ended: hand.isDragging ? hand.lift(grip) : hand.press(at: x, grip)
        case .cancelled: hand.lift(grip)
        default: break
        }
    }
}

/// The recogniser as a gesture of SwiftUI's own, which leaves no view of
/// UIKit's in the slider: an `ImageRenderer` draws one as a placeholder.
@available(iOS 18.0, *)
private struct KozmosSliderGesture: UIGestureRecognizerRepresentable {
    let hand: KozmosSliderHand
    let grip: KozmosSliderGrip

    func makeUIGestureRecognizer(context: Context) -> KozmosSliderTouch { KozmosSliderTouch() }

    func updateUIGestureRecognizer(_ touch: KozmosSliderTouch, context: Context) {
        let converter = context.converter
        touch.onDown = { hand.touch(at: converter.localLocation.x, grip) }
        touch.onOver = { hand.release() }
    }

    func handleUIGestureRecognizerAction(_ touch: KozmosSliderTouch, context: Context) {
        touch.tell(hand, at: context.converter.localLocation.x, grip)
    }
}

/// Before iOS 18, which has no such gesture: a clear view that holds it.
struct KozmosSliderTouchView: UIViewRepresentable {
    let hand: KozmosSliderHand
    let grip: KozmosSliderGrip

    func makeUIView(context: Context) -> Pad { Pad() }

    func updateUIView(_ pad: Pad, context: Context) {
        pad.hand = hand
        pad.grip = grip
    }

    final class Pad: UIView {
        var hand: KozmosSliderHand?
        var grip: KozmosSliderGrip?
        private let touch = KozmosSliderTouch()

        init() {
            super.init(frame: .zero)
            touch.addTarget(self, action: #selector(moved))
            touch.onDown = { [weak self] in
                guard let self, let grip else { return }
                hand?.touch(at: touch.location(in: self).x, grip)
            }
            touch.onOver = { [weak self] in self?.hand?.release() }
            addGestureRecognizer(touch)
        }

        required init?(coder: NSCoder) { nil }

        @objc private func moved() {
            guard let hand, let grip else { return }
            touch.tell(hand, at: touch.location(in: self).x, grip)
        }
    }
}
#endif
