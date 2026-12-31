import SwiftUI
#if os(iOS)
import UIKit
import UIKit.UIGestureRecognizerSubclass
#endif

/// The open colour picker's square (GAP-615): the saturation from its left to
/// its right, the lightness from its foot to its top, and the colour's place on
/// it in a ring.
///
/// It lies as the web's does, white at the left and the hue at the right in
/// either reading direction, and so do its keys. A finger that comes down on it
/// has the ring at once and keeps it, off the square too, held to its edges;
/// the page round it does not scroll. A hardware keyboard's arrows move the
/// ring by 1, with Shift by 10 (iOS 17 and macOS 14). To VoiceOver it is one
/// element: its adjust is the saturation, and four actions move either way.
struct KozmosColorSquare: View {
    enum Move: Equatable {
        /// A finger is here. More may come.
        case held(s: Double, l: Double)
        /// The finger is gone.
        case lifted
        /// A key's or VoiceOver's, whole in itself.
        case stepped(s: Double, l: Double)
    }

    let hsl: HSLColor
    /// The hue at its fullest, the square's right edge.
    let hue: Color
    let corner: CGFloat
    let enabled: Bool
    let labels: KozmosColorPickerLabels
    /// Draws the keyboard's ring with no keyboard on it, for a test.
    var ringShown = false
    let moved: (Move) -> Void

    static let height: CGFloat = 144
    private static let handle: CGFloat = 20
    /// How far VoiceOver goes at a time.
    private static let spokenStep: Double = 10

    @FocusState private var focused: Bool

    /// The saturation and the lightness a finger at `point` picks, as React's
    /// `colorPickerAreaPoint`.
    static func place(_ point: CGPoint, in size: CGSize) -> (s: Double, l: Double) {
        func part(_ along: CGFloat, of whole: CGFloat) -> Double {
            whole > 0 ? (Double(along / whole) * 100).clamped(to: 0...100) : 0
        }
        return (part(point.x, of: size.width).rounded(), (100 - part(point.y, of: size.height)).rounded())
    }

    var body: some View {
        GeometryReader { box in
            ZStack(alignment: .topLeading) {
                RoundedRectangle(cornerRadius: corner)
                    .fill(LinearGradient(colors: [.white, hue], startPoint: .leading, endPoint: .trailing))
                    .overlay(
                        LinearGradient(colors: [.clear, .black], startPoint: .top, endPoint: .bottom)
                            .clipShape(RoundedRectangle(cornerRadius: corner))
                    )

                // The web's: a ring of 20, 2 of the page's ground and 1 of the
                // input's line round it, so that one stands clear of a dark
                // colour and the other of a light one, and the colour shows in
                // the middle. It is on the colour's own point inside the
                // square's line; near an edge the square cuts it off.
                Circle()
                    .strokeBorder(KozmosColors.primitivesColorsBackground0, lineWidth: 2)
                    .background(Circle().strokeBorder(KozmosColors.semanticsBorderInput, lineWidth: 1).padding(-1))
                    .frame(width: Self.handle, height: Self.handle)
                    .offset(x: 1 + (box.size.width - 2) * CGFloat(hsl.s / 100) - Self.handle / 2,
                            y: 1 + (box.size.height - 2) * CGFloat(1 - hsl.l / 100) - Self.handle / 2)
            }
        }
        .frame(maxWidth: .infinity, minHeight: Self.height, maxHeight: Self.height)
        .clipShape(RoundedRectangle(cornerRadius: corner))
        .overlay(RoundedRectangle(cornerRadius: corner).strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1))
        .overlay {
            if focused || ringShown { KozmosCalendarFocusRing(radius: corner) }
        }
        .accessibilityHidden(true)
        // What a finger, a keyboard and VoiceOver have: the square, and not the
        // ring, which reaches past its edge.
        .overlay {
            GeometryReader { box in
                Color.clear
                    .contentShape(Rectangle())
                    .kozmosHeldTouch { finger in
                        guard let finger else { return moved(.lifted) }
                        // Disabled under a finger, it stops where it is.
                        guard enabled else { return }
                        let place = Self.place(finger, in: box.size)
                        moved(.held(s: place.s, l: place.l))
                    }
                    .allowsHitTesting(enabled)
            }
            .modifier(KozmosColorSquareKeys(focused: $focused, enabled: enabled, move: step))
            .modifier(spokenElement)
        }
        // Laid out as it lies: right to left, the handle's offset turned round
        // while the gradients did not.
        .environment(\.layoutDirection, .leftToRight)
        .disabled(!enabled)
    }

    private var spokenElement: some ViewModifier {
        KozmosColorSquareElement(
            enabled: enabled, labels: labels, value: spoken(hsl.s, hsl.l),
            // A double tap is a finger here: where the ring is, it moves nothing.
            point: UnitPoint(x: (hsl.s / 100).clamped(to: 0.002...0.998), y: (1 - hsl.l / 100).clamped(to: 0.004...0.996)),
            adjust: { step(s: $0 * Self.spokenStep) }, act: { act(s: $0 * Self.spokenStep, l: $1 * Self.spokenStep) }
        )
    }

    private func spoken(_ s: Double, _ l: Double) -> String { labels.areaValue(Int(s.rounded()), Int(l.rounded())) }

    private func stepped(s: Double, l: Double) -> (s: Double, l: Double) {
        ((hsl.s + s).clamped(to: 0...100), (hsl.l + l).clamped(to: 0...100))
    }

    private func step(s: Double = 0, l: Double = 0) {
        let next = stepped(s: s, l: l)
        guard enabled, next != (hsl.s, hsl.l) else { return }
        moved(.stepped(s: next.s, l: next.l))
    }

    /// One of VoiceOver's named actions. It says where the colour is now, at
    /// an end too: VoiceOver says a value again only after an adjust.
    private func act(s: Double = 0, l: Double = 0) {
        step(s: s, l: l)
        #if os(iOS)
        let next = stepped(s: s, l: l)
        UIAccessibility.post(notification: .announcement, argument: spoken(next.s, next.l))
        #endif
    }
}

private extension Double {
    func clamped(to range: ClosedRange<Double>) -> Double { min(max(self, range.lowerBound), range.upperBound) }
}

/// The square to VoiceOver: one element, whose adjust is the saturation, and
/// whose actions move either way.
private struct KozmosColorSquareElement: ViewModifier {
    let enabled: Bool
    let labels: KozmosColorPickerLabels
    let value: String
    let point: UnitPoint
    let adjust: (Double) -> Void
    let act: (_ s: Double, _ l: Double) -> Void

    func body(content: Content) -> some View {
        content
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: labels.area))
            .accessibilityValue(Text(verbatim: value))
            .accessibilityActivationPoint(point)
            .accessibilityAdjustableAction { direction in
                switch direction {
                case .increment: adjust(1)
                case .decrement: adjust(-1)
                @unknown default: break
                }
            }
            .accessibilityActions {
                if enabled {
                    // The last is offered first.
                    Button(labels.lessSaturated) { act(-1, 0) }
                    Button(labels.moreSaturated) { act(1, 0) }
                    Button(labels.darker) { act(0, -1) }
                    Button(labels.lighter) { act(0, 1) }
                }
            }
    }
}

/// A hardware keyboard's arrows on the square, on iOS 17 and macOS 14, where a
/// view takes key presses: React's `colorPickerAreaKey`.
private struct KozmosColorSquareKeys: ViewModifier {
    let focused: FocusState<Bool>.Binding
    let enabled: Bool
    let move: (_ s: Double, _ l: Double) -> Void

    func body(content: Content) -> some View {
        if #available(iOS 17.0, macOS 14.0, *) {
            content
                .focusable(enabled)
                .focused(focused)
                // The ring is the square's own.
                .focusEffectDisabled()
                .onKeyPress(keys: [.leftArrow, .rightArrow, .upArrow, .downArrow], phases: [.down, .repeat]) { press in
                    let by: Double = press.modifiers.contains(.shift) ? 10 : 1
                    switch press.key {
                    case .rightArrow: move(by, 0)
                    case .leftArrow: move(-by, 0)
                    case .upArrow: move(0, by)
                    case .downArrow: move(0, -by)
                    default: return .ignored
                    }
                    return .handled
                }
        } else {
            content
        }
    }
}

extension View {
    /// Tells where a finger is from the moment it comes down here until it is
    /// gone, when it tells nil. The finger is this view's alone: nothing round
    /// it scrolls, and no sheet goes down.
    ///
    /// SwiftUI's own drag never says that the system took the finger away, so
    /// on an iPhone a recogniser of UIKit's reads it.
    @ViewBuilder
    func kozmosHeldTouch(_ told: @escaping (CGPoint?) -> Void) -> some View {
        #if os(iOS)
        if #available(iOS 18.0, *) {
            gesture(KozmosHeldGesture(told: told))
        } else {
            overlay { KozmosHeldTouchView(told: told).accessibilityHidden(true) }
        }
        #else
        gesture(DragGesture(minimumDistance: 0).onChanged { told($0.location) }.onEnded { _ in told(nil) })
        #endif
    }
}

#if os(iOS)
/// One finger, taken as it comes down.
final class KozmosHeldTouch: UIGestureRecognizer {
    private var finger: UITouch?

    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
        for touch in touches {
            if finger == nil {
                finger = touch
                state = .began
            } else {
                ignore(touch, for: event)
            }
        }
    }

    override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent) {
        if let finger, touches.contains(finger) { state = .changed }
    }

    override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent) {
        if let finger, touches.contains(finger) { state = .ended }
    }

    override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent) {
        if let finger, touches.contains(finger) { state = .cancelled }
    }

    override func reset() {
        super.reset()
        finger = nil
    }

    /// What its state tells, with the finger at `place`.
    @MainActor func tell(_ told: (CGPoint?) -> Void, _ place: CGPoint) {
        switch state {
        case .began, .changed: told(place)
        case .ended, .cancelled: told(nil)
        default: break
        }
    }
}

@available(iOS 18.0, *)
private struct KozmosHeldGesture: UIGestureRecognizerRepresentable {
    let told: (CGPoint?) -> Void

    func makeUIGestureRecognizer(context: Context) -> KozmosHeldTouch { KozmosHeldTouch() }

    func handleUIGestureRecognizerAction(_ touch: KozmosHeldTouch, context: Context) {
        touch.tell(told, context.converter.localLocation)
    }
}

/// Before iOS 18, which has no such gesture: a clear view that holds it.
struct KozmosHeldTouchView: UIViewRepresentable {
    let told: (CGPoint?) -> Void

    func makeUIView(context: Context) -> Pad { Pad() }
    func updateUIView(_ pad: Pad, context: Context) { pad.told = told }

    final class Pad: UIView {
        var told: ((CGPoint?) -> Void)?

        init() {
            super.init(frame: .zero)
            addGestureRecognizer(KozmosHeldTouch(target: self, action: #selector(moved)))
        }

        required init?(coder: NSCoder) { nil }

        @objc private func moved(_ touch: KozmosHeldTouch) {
            if let told { touch.tell(told, touch.location(in: self)) }
        }
    }
}
#endif
