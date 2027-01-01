import SwiftUI
#if os(iOS)
import UIKit
#endif

/// What a finger on a point's grip does, at its height in the list.
enum KozmosRouteTouch: Equatable {
    case began(CGFloat)
    case moved(CGFloat)
    case lifted
    /// The system took the finger: nothing is moved.
    case taken
}

enum KozmosRouteTouches {
    /// The list's own space: the page may scroll under the finger.
    static let space = "kozmos-route-points"
}

/// A point's six dots: dragged, they move the point; pressed, they ask for
/// Move up and Move down, for a finger that cannot drag; and a hardware
/// keyboard's arrows move it one place (iOS 17 and macOS 14).
///
/// It stays, with nothing drawn and no room, while the steps stand in its
/// place, so the keyboard keeps what it was on.
struct KozmosRouteGrip: View {
    let label: String
    let isHeld: Bool
    let isStepping: Bool
    let steps: [KozmosRouteStep]
    let focus: FocusState<KozmosRoutePointFields.Spot?>.Binding
    let spot: KozmosRoutePointFields.Spot
    let touched: (KozmosRouteTouch) -> Void
    let pressed: () -> Void
    let escaped: () -> Bool

    /// The ring waits for a key, as on any button pressed.
    @State private var byKey = false

    private var shape: RoundedRectangle { KozmosRouteField<EmptyView>.shape }

    var body: some View {
        ZStack {
            if !isStepping {
                KozmosRouteDots()
                    .frame(width: 44, height: 44)
                    .background(shape.fill(isHeld ? KozmosColors.semanticsHoverFill : Color.clear))
                    .overlay { if byKey, focus.wrappedValue == spot { KozmosCalendarFocusRing(radius: KozmosDimensions.semanticsRadiusControl) } }
                    .contentShape(Rectangle())
                    .kozmosRouteTouch { touch in
                        if case .began = touch { byKey = false }
                        touched(touch)
                    }
                    .kozmosPointerHover(shape)
            }
        }
        .frame(width: isStepping ? 0 : 44, height: 44)
        .modifier(KozmosRouteKeys(focus: focus, spot: spot) { key in
            byKey = true
            switch key {
            case .escape: return escaped()
            case .up, .down:
                steps.first { $0.by == (key == .up ? -1 : 1) }?.act()
                return true
            case .return:
                guard !isStepping else { return false }
                pressed()
                return true
            }
        })
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(label)
        .accessibilityAddTraits(.isButton)
        .accessibilityAction { pressed() }
        .accessibilityActions {
            ForEach(steps.reversed()) { step in Button(step.label, action: step.act) }
        }
        .accessibilityHidden(isStepping)
    }
}

/// The grip's dots, the web's: 2.5 across, two and three of them, in a 16
/// square that grows with the words.
private struct KozmosRouteDots: View {
    @ScaledMetric(relativeTo: .body) private var scaled: CGFloat = 16

    var body: some View {
        let side = min(scaled.rounded(), KozmosPartMark.boxLimit)
        Dots().fill(KozmosColors.primitivesColorsForeground400).frame(width: side, height: side)
    }

    struct Dots: Shape {
        func path(in rect: CGRect) -> Path {
            let unit = rect.width / 16
            var path = Path()
            for x in [5.505, 10.505] {
                for y in [3.5, 8, 12.5] {
                    path.addEllipse(in: CGRect(x: rect.minX + (x - 1.25) * unit, y: rect.minY + (y - 1.25) * unit, width: 2.5 * unit, height: 2.5 * unit))
                }
            }
            return path
        }

        @available(iOS 17.0, macOS 14.0, *)
        var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }
    }
}

/// A hardware keyboard on the grip, where a view takes key presses.
private struct KozmosRouteKeys: ViewModifier {
    let focus: FocusState<KozmosRoutePointFields.Spot?>.Binding
    let spot: KozmosRoutePointFields.Spot
    let press: (KozmosComboboxKey) -> Bool

    @ViewBuilder func body(content: Content) -> some View {
        if #available(iOS 17.0, macOS 14.0, *) {
            content
                .focusable()
                .focused(focus, equals: spot)
                // The ring is the grip's own.
                .focusEffectDisabled()
                .onKeyPress(keys: [.upArrow, .downArrow, .escape, .return, .space], phases: [.down, .repeat]) { key in
                    // Command-period is an Escape too.
                    guard key.key == .escape || key.modifiers.isDisjoint(with: [.command, .control, .option]) else { return .ignored }
                    let which: KozmosComboboxKey
                    switch key.key {
                    case .upArrow: which = .up
                    case .downArrow: which = .down
                    case .escape: which = .escape
                    default: which = .return
                    }
                    return press(which) ? .handled : .ignored
                }
        } else {
            content
        }
    }
}

private extension View {
    /// The finger is the grip's alone, from the moment it comes down: nothing
    /// round it scrolls. SwiftUI's own drag never says the system took it.
    @ViewBuilder func kozmosRouteTouch(_ told: @escaping (KozmosRouteTouch) -> Void) -> some View {
        #if os(iOS)
        if #available(iOS 18.0, *) {
            gesture(KozmosRouteGesture(told: told))
        } else {
            overlay { KozmosRoutePad(told: told).accessibilityHidden(true) }
        }
        #else
        modifier(KozmosRouteMouse(told: told))
        #endif
    }
}

#if os(iOS)
extension KozmosHeldTouch {
    /// What its state tells a list, with the finger at `y` of it.
    @MainActor func routeTouch(_ y: CGFloat) -> KozmosRouteTouch? {
        switch state {
        case .began: return .began(y)
        case .changed: return .moved(y)
        case .ended: return .lifted
        case .cancelled: return .taken
        default: return nil
        }
    }
}

@available(iOS 18.0, *)
private struct KozmosRouteGesture: UIGestureRecognizerRepresentable {
    let told: (KozmosRouteTouch) -> Void

    func makeUIGestureRecognizer(context: Context) -> KozmosHeldTouch { KozmosHeldTouch() }

    func handleUIGestureRecognizerAction(_ touch: KozmosHeldTouch, context: Context) {
        if let told = touch.routeTouch(context.converter.location(in: .named(KozmosRouteTouches.space)).y) { self.told(told) }
    }
}

/// Before iOS 18, which has no such gesture: a clear view that holds it. What
/// the list scrolls in stands for the list: both move together.
struct KozmosRoutePad: UIViewRepresentable {
    let told: (KozmosRouteTouch) -> Void

    func makeUIView(context: Context) -> Pad { Pad() }
    func updateUIView(_ pad: Pad, context: Context) { pad.told = told }

    final class Pad: UIView {
        var told: ((KozmosRouteTouch) -> Void)?

        init() {
            super.init(frame: .zero)
            addGestureRecognizer(KozmosHeldTouch(target: self, action: #selector(moved)))
        }

        required init?(coder: NSCoder) { nil }

        @objc private func moved(_ touch: KozmosHeldTouch) {
            if let told, let what = touch.routeTouch(touch.location(in: kozmosScroller ?? window).y) { told(what) }
        }
    }
}

private extension UIView {
    /// What it scrolls up and down in.
    var kozmosScroller: UIScrollView? {
        sequence(first: self, next: \.superview).lazy.compactMap { $0 as? UIScrollView }
            .first { $0.isScrollEnabled && KozmosOverKeyboard.scrolls($0.contentSize, in: $0.bounds.size) }
    }
}

/// Behind a lifted row: what it scrolls in goes on with it, so it is never
/// carried out of sight.
struct KozmosRouteInView: UIViewRepresentable {
    let by: CGFloat

    func makeUIView(context: Context) -> UIView {
        let view = UIView()
        view.isUserInteractionEnabled = false
        return view
    }

    func updateUIView(_ view: UIView, context: Context) {
        // Once the row is where it goes.
        DispatchQueue.main.async {
            guard let scroller = view.kozmosScroller else { return }
            scroller.scrollRectToVisible(view.convert(view.bounds.insetBy(dx: 0, dy: -8), to: scroller), animated: false)
        }
    }
}

/// Behind a point's steps: tells of every press in the window that is not on
/// them, as it lands, and takes none.
struct KozmosRoutePressOutside: UIViewRepresentable {
    let told: () -> Void

    func makeUIView(context: Context) -> Watch { Watch() }
    func updateUIView(_ watch: Watch, context: Context) { watch.told = told }
    static func dismantleUIView(_ watch: Watch, coordinator: ()) { watch.leave() }

    final class Watch: UIView, UIGestureRecognizerDelegate {
        var told: (() -> Void)?
        private let presses = UITapGestureRecognizer()

        init() {
            super.init(frame: .zero)
            isUserInteractionEnabled = false
            presses.delegate = self
            presses.cancelsTouchesInView = false
        }

        required init?(coder: NSCoder) { nil }

        override func didMoveToWindow() {
            super.didMoveToWindow()
            leave()
            window?.addGestureRecognizer(presses)
        }

        func leave() { presses.view?.removeGestureRecognizer(presses) }

        func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
            if !bounds.contains(touch.location(in: self)) { told?() }
            return false
        }
    }
}
#else
private struct KozmosRouteMouse: ViewModifier {
    let told: (KozmosRouteTouch) -> Void
    @State private var isHeld = false

    func body(content: Content) -> some View {
        content.gesture(
            DragGesture(minimumDistance: 0, coordinateSpace: .named(KozmosRouteTouches.space))
                .onChanged {
                    told(isHeld ? .moved($0.location.y) : .began($0.location.y))
                    isHeld = true
                }
                .onEnded { _ in
                    told(.lifted)
                    isHeld = false
                }
        )
    }
}
#endif
