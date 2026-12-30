import SwiftUI
#if canImport(UIKit)
import UIKit
#endif

/// When the tap being handled was made: the time its finger lifted, by the
/// touch's own clock, and not when the app came round to it. An app busy for a
/// second after the first of two quick taps handles the second a second late,
/// and timed then it was a tap of its own.
///
/// SwiftUI hands a button's action no time, so a passive recogniser on the
/// window reads the touches as they pass: it recognises nothing, and neither
/// delays nor cancels a touch. A key or VoiceOver presses with no touch, and
/// is timed as it is handled.
@MainActor
final class KozmosTouchClock {
    #if canImport(UIKit)
    fileprivate weak var watch: KozmosTouchWatch?
    #endif

    /// The time of the press being handled, in seconds since the device
    /// started.
    func time() -> TimeInterval {
        #if canImport(UIKit)
        if let lifted = watch?.take() { return lifted }
        #endif
        return ProcessInfo.processInfo.systemUptime
    }
}

extension View {
    /// Has `clock` read the touches of the window this is drawn in.
    @ViewBuilder func readsTouches(with clock: KozmosTouchClock, when on: Bool = true) -> some View {
        #if canImport(UIKit)
        // No size: it draws nothing, and takes no touch.
        background { if on { KozmosTouchReader(clock: clock).frame(width: 0, height: 0).accessibilityHidden(true) } }
        #else
        self
        #endif
    }
}

#if canImport(UIKit)
private struct KozmosTouchReader: UIViewRepresentable {
    let clock: KozmosTouchClock

    func makeUIView(context: Context) -> ReaderView {
        let view = ReaderView()
        view.isUserInteractionEnabled = false
        view.clock = clock
        return view
    }

    func updateUIView(_ view: ReaderView, context: Context) {
        view.clock = clock
        view.join()
    }

    static func dismantleUIView(_ view: ReaderView, coordinator: ()) { view.leave() }

    final class ReaderView: UIView {
        var clock: KozmosTouchClock?
        private weak var watch: KozmosTouchWatch?

        override func didMoveToWindow() {
            super.didMoveToWindow()
            join()
        }

        /// One recogniser a window, there while a part in it reads it.
        func join() {
            guard watch == nil || watch?.view !== window else { clock?.watch = watch; return }
            leave()
            guard let window else { return }
            let shared = window.gestureRecognizers?.lazy.compactMap { $0 as? KozmosTouchWatch }.first ?? {
                let new = KozmosTouchWatch()
                window.addGestureRecognizer(new)
                return new
            }()
            shared.readers += 1
            watch = shared
            clock?.watch = shared
        }

        func leave() {
            guard let watch else { return }
            self.watch = nil
            watch.readers -= 1
            if watch.readers == 0 { watch.view?.removeGestureRecognizer(watch) }
        }
    }
}

/// Watches a window's touches, and recognises nothing.
final class KozmosTouchWatch: UIGestureRecognizer, UIGestureRecognizerDelegate {
    fileprivate var readers = 0
    /// The touches down, and the ones that lifted as this turn of the run loop
    /// began. UIKit moves a touch to `.ended` before any recogniser hears it,
    /// so the time is there whichever of this one and SwiftUI's is told first.
    private let touches = NSHashTable<UITouch>.weakObjects()

    init() {
        super.init(target: nil, action: nil)
        cancelsTouchesInView = false
        delaysTouchesBegan = false
        delaysTouchesEnded = false
        delegate = self
    }

    /// The time the finger lifted, for the one press it made.
    func take() -> TimeInterval? {
        guard let lifted = touches.allObjects.filter({ $0.phase == .ended }).max(by: { $0.timestamp < $1.timestamp }) else { return nil }
        touches.remove(lifted)
        return lifted.timestamp
    }

    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
        touches.forEach(self.touches.add)
    }

    override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent) { finish(touches, event) }
    override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent) { finish(touches, event) }

    /// A touch that pressed nothing is forgotten once it has been handled, so a
    /// key pressed later is not timed by it.
    private func finish(_ lifted: Set<UITouch>, _ event: UIEvent) {
        DispatchQueue.main.async { [weak self] in lifted.forEach { self?.touches.remove($0) } }
        let down = event.touches(for: self) ?? lifted
        if down.allSatisfy({ $0.phase == .ended || $0.phase == .cancelled }) { state = .failed }
    }

    func gestureRecognizer(_ recogniser: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool { true }
    override func canPrevent(_ other: UIGestureRecognizer) -> Bool { false }
    override func canBePrevented(by other: UIGestureRecognizer) -> Bool { false }
}
#endif
