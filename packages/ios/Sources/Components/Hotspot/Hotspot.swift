import SwiftUI
#if canImport(UIKit)
import UIKit
#endif

/// What a hotspot looks like and how it moves, the web's (owned-hotspot.css):
/// all of it is here.
enum KozmosHotspotLook {
    static let dot: CGFloat = 8
    /// The circle that stays round it.
    static let still: CGFloat = 24
    static let stillOpacity: CGFloat = 0.25
    /// A ripple grows from the dot's size to this.
    static let ripple: CGFloat = 32
    static let rippleOpacity: CGFloat = 0.35
    /// A ripple grows through all of a cycle, and has faded by `faded`.
    static let cycle: TimeInterval = 1.6
    static let faded: TimeInterval = 1.2
    /// How many it draws as it arrives.
    static let arrival = 3
    static let easing = KozmosMotion.semanticsMotionEasingInOut
    /// It leaves in this, on CSS's `ease`, as the web's animation runs.
    static let leaves = KozmosMotion.semanticsMotionDurationQuick
    static let leaving = KozmosCubicBezierToken(x1: 0.25, y1: 0.1, x2: 0.25, y2: 1)

    static var color: Color { KozmosColors.primitivesColorsTheme500 }

    /// How wide a ripple is, so many seconds into them.
    static func across(_ seconds: TimeInterval) -> CGFloat {
        dot + (ripple - dot) * easing.value(at: seconds.truncatingRemainder(dividingBy: cycle) / cycle)
    }

    /// And how much of its colour it has.
    static func opacity(_ seconds: TimeInterval) -> CGFloat {
        rippleOpacity * (1 - easing.value(at: seconds.truncatingRemainder(dividingBy: cycle) / faded))
    }

    /// How much is left of it, so many seconds after it was told to go.
    static func left(_ seconds: TimeInterval) -> CGFloat { 1 - leaving.value(at: seconds / leaves) }
}

public extension View {
    /// A dot on the corner of the control to press (GAP-324), React's
    /// `Hotspot`: a tour's step that waits for a press, or a hint on a screen
    /// that has no tour. Put it on the control: the dot goes where the control
    /// goes and leaves when it does.
    ///
    /// It is 8 across, in theme 500, on the control's top corner at the end of
    /// the line: the right, or the left in a right-to-left app. As it arrives
    /// it ripples three times, then a circle 24 across stays round it; a
    /// pointer over the control, or a keyboard's focus on it, ripples it once
    /// more. Under Reduce Motion, the phone's or a theme provider's, it is the
    /// dot and its circle from the start. `visible: false` fades it out.
    ///
    /// It takes no touch, and VoiceOver hears nothing of it: say what to press
    /// in the step's instruction, or in words beside the control. Use one at a
    /// time.
    ///
    /// It is drawn over all of its screen: a card or a bar that cuts what is
    /// in it does not cut the dot, a tour step's dim does not dim it, and the
    /// step's card is over it. A sheet, a menu, a `KozmosDialog` and a
    /// `KozmosDrawer` cover it. Scrolled out of its list it is not drawn. Give
    /// `visible: false` while something of your own is over the control.
    func kozmosHotspot(visible: Bool = true) -> some View {
        modifier(KozmosHotspotModifier(visible: visible))
    }
}

private struct KozmosHotspotModifier: ViewModifier {
    let visible: Bool
    /// How often the control has been hovered or focused.
    @State private var calls = 0
    @FocusState private var isFocused: Bool
    @Environment(\.layoutDirection) private var direction
    @Environment(\.colorScheme) private var scheme
    @Environment(\.kozmosHotspotLevel) private var level
    @KozmosReduceMotion private var reduceMotion

    func body(content: Content) -> some View {
        #if canImport(UIKit)
        content
            .focused($isFocused)
            .onHover { if $0 { calls += 1 } }
            .onChange(of: isFocused) { if $0 { calls += 1 } }
            .modifier(KozmosOnceShown(view: KozmosHotspotAnchor(
                visible: visible, atLeft: direction == .rightToLeft, scheme: scheme, moves: !reduceMotion, level: level, calls: calls)))
        #else
        // Where there is no UIKit to draw over the window it is still, and in
        // the control's own place.
        content.overlay(alignment: .topTrailing) {
            if visible {
                ZStack {
                    Circle().fill(KozmosHotspotLook.color.opacity(KozmosHotspotLook.stillOpacity)).frame(width: KozmosHotspotLook.still, height: KozmosHotspotLook.still)
                    Circle().fill(KozmosHotspotLook.color).frame(width: KozmosHotspotLook.dot, height: KozmosHotspotLook.dot)
                }
                .frame(width: 0, height: 0)
                .allowsHitTesting(false)
                .accessibilityHidden(true)
            }
        }
        #endif
    }
}

// MARK: - What covers it

private struct KozmosHotspotLevelKey: EnvironmentKey {
    static let defaultValue = 0
}

extension EnvironmentValues {
    /// How many parts that cover a screen's hotspots a view is inside: one in
    /// a dialog is not covered by it.
    var kozmosHotspotLevel: Int {
        get { self[KozmosHotspotLevelKey.self] }
        set { self[KozmosHotspotLevelKey.self] = newValue }
    }
}

extension View {
    /// Over any hotspot of the screen it is drawn on, though that is drawn
    /// over the screen: a tour step's card, a dialog's scrim. `corner` is its
    /// own.
    func kozmosCoversHotspots(corner: CGFloat = 0) -> some View { modifier(KozmosCoversHotspots(corner: corner)) }

    /// What stands on such a part, and keeps a hotspot of its own.
    func kozmosOverHotspotCover() -> some View { modifier(KozmosOverHotspotCover()) }
}

private struct KozmosCoversHotspots: ViewModifier {
    let corner: CGFloat
    @Environment(\.kozmosHotspotLevel) private var level

    func body(content: Content) -> some View {
        #if canImport(UIKit)
        content.modifier(KozmosOnceShown(view: KozmosHotspotCover(corner: corner, level: level)))
        #else
        content
        #endif
    }
}

private struct KozmosOverHotspotCover: ViewModifier {
    @Environment(\.kozmosHotspotLevel) private var level
    func body(content: Content) -> some View { content.environment(\.kozmosHotspotLevel, level + 1) }
}

#if canImport(UIKit)
/// A view of UIKit's behind a part, which marks where the part is. It is put
/// there once the part has been shown: `ImageRenderer` draws a mark of its own
/// in the place of any it finds, and shows none of this.
private struct KozmosOnceShown<Marker: View>: ViewModifier {
    let view: Marker
    @State private var isShown = false

    func body(content: Content) -> some View {
        content
            .background { if isShown { view.accessibilityHidden(true) } }
            .onAppear { DispatchQueue.main.async { isShown = true } }
    }
}

private struct KozmosHotspotCover: UIViewRepresentable {
    let corner: CGFloat
    let level: Int

    func makeUIView(context: Context) -> KozmosHotspotCoverView { KozmosHotspotCoverView() }
    func updateUIView(_ view: KozmosHotspotCoverView, context: Context) {
        view.corner = corner
        view.level = level
    }
}

final class KozmosHotspotCoverView: UIView {
    fileprivate static let all = NSHashTable<KozmosHotspotCoverView>.weakObjects()
    var corner: CGFloat = 0
    var level = 0

    init() {
        super.init(frame: .zero)
        isUserInteractionEnabled = false
        Self.all.add(self)
    }

    required init?(coder: NSCoder) { nil }
}

// MARK: - Drawing it

private struct KozmosHotspotAnchor: UIViewRepresentable {
    let visible: Bool
    let atLeft: Bool
    let scheme: ColorScheme
    let moves: Bool
    let level: Int
    let calls: Int

    func makeUIView(context: Context) -> KozmosHotspotAnchorView { KozmosHotspotAnchorView() }

    func updateUIView(_ view: KozmosHotspotAnchorView, context: Context) {
        view.atLeft = atLeft
        view.moves = moves
        view.level = level
        view.color = UIColor(KozmosHotspotLook.color)
            .resolvedColor(with: UITraitCollection(userInterfaceStyle: scheme == .dark ? .dark : .light))
        view.visible = visible
        view.show()
        if view.calls != calls {
            view.calls = calls
            view.dot?.again()
        }
    }

    static func dismantleUIView(_ view: KozmosHotspotAnchorView, coordinator: ()) { view.dot?.removeFromSuperview() }
}

/// Where the control is: behind it, and as large.
final class KozmosHotspotAnchorView: UIView {
    var atLeft = false
    var moves = true
    var level = 0
    var calls = 0
    var color = UIColor.clear
    var visible = false
    private(set) weak var dot: KozmosHotspotDotView?

    init() {
        super.init(frame: .zero)
        isUserInteractionEnabled = false
    }

    required init?(coder: NSCoder) { nil }

    override func didMoveToWindow() {
        super.didMoveToWindow()
        if window == nil { dot?.removeFromSuperview() } else { show() }
    }

    /// The dot, there while it is to be seen; told to go, it fades by itself.
    func show() {
        if let dot, dot.superview != nil { return dot.setNeedsLayout() }
        guard visible, let window else { return }
        // Over the root of what is presented: the screen's, or a sheet's own.
        // Another sheet, a menu or an alert is presented over that.
        var root: UIView?, presented = window.rootViewController
        while let here = presented {
            if let view = here.viewIfLoaded, isDescendant(of: view) { root = view }
            presented = here.presentedViewController
        }
        guard let root, let screen = root.superview else { return }
        let dot = KozmosHotspotDotView(control: self)
        self.dot = dot
        screen.insertSubview(dot, aboveSubview: root)
    }

    /// Whether anything it is in is being moved by Core Animation, whose place
    /// on the screen is not its own yet.
    fileprivate func isCarried(within screen: UIView) -> Bool {
        var view: UIView? = self
        while let here = view, here !== screen {
            if here.layer.animationKeys()?.isEmpty == false { return true }
            view = here.superview
        }
        return false
    }

    /// The control's top corner at the line's end, on `screen`; nil where it
    /// has no size, or has scrolled out of what clips it.
    fileprivate func corner(on screen: UIView) -> CGPoint? {
        guard window != nil, bounds.width > 0, bounds.height > 0 else { return nil }
        let corner = CGPoint(x: atLeft ? bounds.minX : bounds.maxX, y: bounds.minY)
        var view: UIView? = superview
        while let here = view, here !== screen {
            if here.isHidden || here.alpha < 0.01 { return nil }
            var clip: CGRect?
            if let list = here as? UIScrollView, list.clipsToBounds {
                // What a bar or the keyboard has of a list is not the list's.
                clip = list.bounds.inset(by: list.adjustedContentInset)
            } else if let mask = here.layer.mask {
                // SwiftUI's own is a path, on a layer of no size.
                let box = (mask as? CAShapeLayer)?.path?.boundingBoxOfPath ?? mask.bounds
                clip = box.offsetBy(dx: mask.frame.minX - mask.bounds.minX, dy: mask.frame.minY - mask.bounds.minY)
            } else if here.clipsToBounds {
                clip = here.bounds
            }
            let edge = KozmosHotspotLook.dot / 2
            if let clip, !clip.insetBy(dx: -edge, dy: -edge).contains(convert(corner, to: here)) { return nil }
            view = here.superview
        }
        return Self.place(of: corner, in: self, on: screen, carried: isCarried(within: screen))
    }

    fileprivate static func place(of point: CGPoint, in view: UIView, on screen: UIView, carried: Bool) -> CGPoint {
        guard carried, let from = view.layer.presentation(), let to = screen.layer.presentation() else { return view.convert(point, to: screen) }
        return from.convert(point, to: to)
    }
}

/// One hotspot, over its screen: no part of the screen's layout, its touches or
/// what VoiceOver walks. It reads where its control is as each frame is laid
/// out, after the screen has been.
final class KozmosHotspotDotView: UIView {
    /// Ripples being drawn: how many, and since when.
    struct Ripples: Equatable {
        let count: Int
        let start: CFTimeInterval
    }

    private(set) var ripples: Ripples?
    /// The time; a test's own.
    var clock: () -> CFTimeInterval = CACurrentMediaTime
    let still = CALayer(), ripple = CALayer(), dot = CALayer()
    private weak var control: KozmosHotspotAnchorView?
    private var link: CADisplayLink?
    private var hasArrived = false
    private var leftAt: CFTimeInterval?

    init(control: KozmosHotspotAnchorView) {
        self.control = control
        super.init(frame: CGRect(x: 0, y: 0, width: KozmosHotspotLook.ripple, height: KozmosHotspotLook.ripple))
        isUserInteractionEnabled = false
        accessibilityElementsHidden = true
        for (mark, across) in [(still, KozmosHotspotLook.still), (ripple, KozmosHotspotLook.ripple), (dot, KozmosHotspotLook.dot)] {
            mark.bounds = CGRect(x: 0, y: 0, width: across, height: across)
            mark.position = CGPoint(x: bounds.midX, y: bounds.midY)
            mark.cornerRadius = across / 2
            layer.addSublayer(mark)
        }
    }

    required init?(coder: NSCoder) { nil }

    override func didMoveToWindow() {
        super.didMoveToWindow()
        link?.invalidate()
        link = nil
        guard window != nil else { return }
        let next = CADisplayLink(target: Frame(self), selector: #selector(Frame.next))
        next.add(to: .main, forMode: .common)
        link = next
        setNeedsLayout()
    }

    /// The link holds what it calls: not the dot.
    private final class Frame: NSObject {
        weak var dot: KozmosHotspotDotView?
        init(_ dot: KozmosHotspotDotView) { self.dot = dot }
        @objc func next() { dot?.setNeedsLayout() }
    }

    /// The control is hovered or focused: one more, once those it draws are done.
    func again() {
        guard let control, control.moves, control.visible, hasArrived, ripples == nil else { return }
        ripples = Ripples(count: 1, start: clock())
        setNeedsLayout()
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        guard let control, let screen = superview, control.window === window else { return removeFromSuperview() }
        let now = clock()
        if control.visible {
            // Asked back while it was going, it arrives again.
            if leftAt != nil { hasArrived = false }
            leftAt = nil
        } else if leftAt == nil {
            leftAt = now
        }
        if let leftAt, !control.moves || now - leftAt >= KozmosHotspotLook.leaves { return removeFromSuperview() }

        CATransaction.begin()
        CATransaction.setDisableActions(true)
        defer { CATransaction.commit() }
        let place = control.corner(on: screen)
        for mark in [still, ripple, dot] { mark.isHidden = place == nil }
        if control.bounds.isEmpty { hasArrived = false }
        guard let place else { return }
        if !hasArrived {
            hasArrived = true
            ripples = control.moves ? Ripples(count: KozmosHotspotLook.arrival, start: now) : nil
        }
        if let drawn = ripples, !control.moves || now - drawn.start >= Double(drawn.count) * KozmosHotspotLook.cycle { ripples = nil }

        UIView.performWithoutAnimation {
            center = place
            alpha = leftAt.map { KozmosHotspotLook.left(now - $0) } ?? 1
        }
        for mark in [still, ripple, dot] { mark.backgroundColor = control.color.cgColor }
        // Held back while it arrives.
        still.opacity = ripples?.count == KozmosHotspotLook.arrival ? 0 : Float(KozmosHotspotLook.stillOpacity)
        let into = ripples.map { now - $0.start }
        ripple.opacity = Float(into.map(KozmosHotspotLook.opacity) ?? 0)
        let scale = (into.map(KozmosHotspotLook.across) ?? KozmosHotspotLook.dot) / KozmosHotspotLook.ripple
        ripple.setAffineTransform(CGAffineTransform(scaleX: scale, y: scale))
        cut(on: screen, for: control)
    }

    /// Takes from it what the parts over it cover.
    private func cut(on screen: UIView, for control: KozmosHotspotAnchorView) {
        var left: CGPath?
        for cover in KozmosHotspotCoverView.all.allObjects where cover.level >= control.level && cover.isDescendant(of: screen) {
            var view: UIView? = cover, carried = false
            while let here = view, here !== screen {
                if here.layer.animationKeys()?.isEmpty == false { carried = true }
                view = here.superview
            }
            let start = KozmosHotspotAnchorView.place(of: .zero, in: cover, on: screen, carried: carried)
            let end = KozmosHotspotAnchorView.place(of: CGPoint(x: cover.bounds.maxX, y: cover.bounds.maxY), in: cover, on: screen, carried: carried)
            let box = CGRect(x: start.x - frame.minX, y: start.y - frame.minY, width: end.x - start.x, height: end.y - start.y)
            guard box.intersects(bounds) else { continue }
            // The card's own corner, smooth as it is drawn.
            left = (left ?? CGPath(rect: bounds, transform: nil))
                .subtracting(RoundedRectangle(cornerRadius: cover.corner, style: .continuous).path(in: box).cgPath)
        }
        guard let left else { return layer.mask = nil }
        let mask = layer.mask as? CAShapeLayer ?? CAShapeLayer()
        mask.path = left
        layer.mask = mask
    }
}
#endif
