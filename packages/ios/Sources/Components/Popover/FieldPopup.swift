import SwiftUI
#if canImport(UIKit) && !os(watchOS)
import UIKit
#endif

/// Where the list of a field that is typed in goes over the page (GAP-417),
/// as Compose's `KozmosFieldPopup`: 6 under the field and as wide, over it
/// where there is more room, 8 clear of what can be seen, and no taller than
/// that leaves.
struct KozmosFieldPopupPlace: Equatable {
    static let gap = KozmosDimensions.primitivesLayoutSpacing75
    static let margin = KozmosDimensions.primitivesLayoutSpacing100

    /// The field, in the window.
    var field: CGRect
    /// The window, less its bars and the keyboard.
    var visible: CGRect
    /// The list's least width, where a field may be too short for it, and
    /// whether it then starts at the field's right.
    var leastWidth: CGFloat = 0
    var isRightToLeft = false

    /// The field's, and `leastWidth` where the window has it.
    var width: CGFloat { max(field.width, min(leastWidth, visible.width - 2 * Self.margin)) }

    var under: CGFloat { max(0, visible.maxY - Self.margin - field.maxY - Self.gap) }
    var over: CGFloat { max(0, field.minY - Self.gap - visible.minY - Self.margin) }

    /// The list's place, asked how tall it is in the most it could have.
    func frame(height: (CGFloat) -> CGFloat) -> CGRect {
        let wanted = height(max(under, over))
        let isUnder = wanted <= under || under >= over
        let tall = min(wanted, isUnder ? under : over)
        let least = visible.minX + Self.margin, most = visible.maxX - Self.margin - width
        let start = isRightToLeft ? field.maxX - width : field.minX
        return CGRect(x: least <= most ? min(max(start, least), most) : start,
                      y: isUnder ? field.maxY + Self.gap : field.minY - Self.gap - tall, width: width, height: tall)
    }
}

/// VoiceOver, as the fields' lists speak to it; a test hears it here.
enum KozmosVoiceOver {
    #if canImport(UIKit) && !os(watchOS)
    /// Whether the page is heard and gone through, or stepped through by a switch.
    static var explores: () -> Bool = { UIAccessibility.isVoiceOverRunning || UIAccessibility.isSwitchControlRunning }
    /// Whether it is on, and hears what is said to it.
    static var speaks: () -> Bool = { UIAccessibility.isVoiceOverRunning }
    /// The app's windows on screen, for what VoiceOver is given in them.
    static var windows: () -> [UIWindow] = {
        UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.flatMap(\.windows).filter { !$0.isHidden }
    }
    /// What it is on.
    static var focused: () -> Any? = { UIAccessibility.focusedElement(using: nil) }
    /// Takes it to a part of a screen that has changed; nil, to the first.
    static var go: (_ element: Any?) -> Void = { UIAccessibility.post(notification: .screenChanged, argument: $0) }
    /// Says words, at once or after what is being said.
    static var say: (_ words: String, _ queued: Bool) -> Void = { words, queued in
        UIAccessibility.post(notification: .announcement,
                             argument: NSAttributedString(string: words, attributes: [.accessibilitySpeechQueueAnnouncement: queued]))
    }
    #else
    static var explores: () -> Bool = { false }
    static var speaks: () -> Bool = { false }
    static var say: (_ words: String, _ queued: Bool) -> Void = { _, _ in }
    #endif
}

extension View {
    /// Says `words` to VoiceOver as they come, once and after what is being
    /// said (GAP-224): what a field's list shows where nothing is left in it.
    /// VoiceOver is in the field and never hears what is only drawn. Words that
    /// are there from the start are not said, as in a live region of the web's.
    func kozmosSaysAsItComes(_ words: String?) -> some View {
        onChange(of: words) { words in
            if let words, !words.isEmpty { KozmosVoiceOver.say(words, true) }
        }
    }
}

#if canImport(UIKit) && !os(watchOS)
/// Draws `list` over the page while it is presented, from this view, its
/// field, and leaves the field its focus and its keyboard. A system popover
/// takes both, and a SwiftUI overlay is cut by a scrolling page and drawn
/// under what comes after it: this is a view of the field's own window, above
/// the page or the sheet the field is in.
///
/// A press outside is told to `onDismiss`, and is the page's too; one on the
/// field is the field's alone. VoiceOver's escape gesture is told as well.
struct KozmosFieldPopup<List: View>: ViewModifier {
    let isPresented: Bool
    /// VoiceOver goes to the list, and hears nothing else until it closes.
    let isEntered: Bool
    /// A press outside only closes it, the field's too, as a menu's does.
    var isModal = false
    var leastWidth: CGFloat = 0
    let onDismiss: () -> Void
    @ViewBuilder let list: () -> List

    func body(content: Content) -> some View {
        content.background {
            if isPresented {
                KozmosFieldPopupHost(isEntered: isEntered, isModal: isModal, leastWidth: leastWidth, onDismiss: onDismiss, list: list())
            }
        }
    }
}

private struct KozmosFieldPopupHost<List: View>: View {
    let isEntered: Bool
    let isModal: Bool
    let leastWidth: CGFloat
    let onDismiss: () -> Void
    let list: List
    /// The page's, for a list drawn outside it: its theme, its text size.
    @Environment(\.self) private var environment

    var body: some View {
        // Read, so that a field that moves takes its list with it.
        GeometryReader { proxy in
            KozmosFieldPopupAnchor(field: proxy.frame(in: .global), isEntered: isEntered, isModal: isModal, leastWidth: leastWidth,
                                   isRightToLeft: environment.layoutDirection == .rightToLeft, onDismiss: onDismiss,
                                   list: AnyView(list.environment(\.self, environment)))
        }
    }
}

private struct KozmosFieldPopupAnchor: UIViewRepresentable {
    let field: CGRect
    let isEntered: Bool
    let isModal: Bool
    let leastWidth: CGFloat
    let isRightToLeft: Bool
    let onDismiss: () -> Void
    let list: AnyView

    func makeUIView(context: Context) -> KozmosFieldPopupAnchorView { KozmosFieldPopupAnchorView() }

    func updateUIView(_ view: KozmosFieldPopupAnchorView, context: Context) {
        view.popup.list = list
        view.popup.onDismiss = onDismiss
        view.popup.isEntered = isEntered
        view.popup.isModal = isModal
        view.popup.leastWidth = leastWidth
        view.popup.isRightToLeft = isRightToLeft
        view.popup.setNeedsLayout()
    }

    static func dismantleUIView(_ view: KozmosFieldPopupAnchorView, coordinator: ()) { view.popup.close() }
}

/// The field, as UIKit knows it: where it is, and in which window.
final class KozmosFieldPopupAnchorView: UIView {
    let popup = KozmosFieldPopupView()

    override init(frame: CGRect) {
        super.init(frame: frame)
        isUserInteractionEnabled = false
        popup.anchor = self
    }

    required init?(coder: NSCoder) { nil }

    override func didMoveToWindow() {
        super.didMoveToWindow()
        if window == nil { popup.close() } else { popup.open() }
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        popup.setNeedsLayout()
    }

    /// What the list is put in: the page or the sheet the field is in, all of
    /// it, so that what is presented later is over the list; the window
    /// itself where the page is its own view controller's view, which is
    /// SwiftUI's and takes no views but its own.
    fileprivate var page: UIView? {
        guard let window else { return nil }
        var top: UIView = self
        while let above = top.superview, above !== window { top = above }
        return top.next is UIViewController ? window : top
    }
}

/// The list over the page: as large as the page, and there only where the
/// list is drawn.
final class KozmosFieldPopupView: UIView, UIGestureRecognizerDelegate {
    fileprivate weak var anchor: KozmosFieldPopupAnchorView?
    var list = AnyView(EmptyView())
    var onDismiss: () -> Void = {}
    var isModal = false
    var leastWidth: CGFloat = 0
    var isRightToLeft = false
    var isEntered = false {
        didSet {
            guard isEntered != oldValue else { return }
            accessibilityViewIsModal = isEntered
            if isEntered, superview != nil { enter() }
        }
    }

    private let host = UIHostingController(rootView: KozmosFieldPopupPage(place: nil, list: AnyView(EmptyView())) { _ in })
    private let presses = UITapGestureRecognizer()
    private let keyboard = UIView()
    private var listFrame = CGRect.null

    init() {
        super.init(frame: .zero)
        autoresizingMask = [.flexibleWidth, .flexibleHeight]
        host.view.backgroundColor = .clear
        if #available(iOS 16.4, *) { host.safeAreaRegions = [] }
        addSubview(host.view)
        // Laid out again as the keyboard comes and goes.
        keyboard.isHidden = true
        keyboard.translatesAutoresizingMaskIntoConstraints = false
        addSubview(keyboard)
        NSLayoutConstraint.activate([
            keyboard.topAnchor.constraint(equalTo: topAnchor),
            keyboard.bottomAnchor.constraint(equalTo: keyboardLayoutGuide.topAnchor),
            keyboard.leadingAnchor.constraint(equalTo: leadingAnchor),
            keyboard.widthAnchor.constraint(equalToConstant: 0),
        ])
        presses.delegate = self
        presses.cancelsTouchesInView = false
    }

    required init?(coder: NSCoder) { nil }

    fileprivate func open() {
        guard let page = anchor?.page, superview !== page else { return }
        frame = page.bounds
        page.addSubview(self)
        page.window?.addGestureRecognizer(presses)
        if isEntered { enter() }
    }

    fileprivate func close() {
        presses.view?.removeGestureRecognizer(presses)
        removeFromSuperview()
    }

    private func enter() {
        // Once its rows are there to go to.
        DispatchQueue.main.async { [weak self] in
            guard let self, self.superview != nil else { return }
            UIAccessibility.post(notification: .screenChanged, argument: self.host.view)
        }
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        host.view.frame = bounds
        guard let anchor, anchor.window != nil else { return }
        let visible = CGRect(x: 0, y: safeAreaInsets.top, width: bounds.width, height: max(0, keyboard.frame.maxY - safeAreaInsets.top))
        host.rootView = KozmosFieldPopupPage(place: .init(field: anchor.convert(anchor.bounds, to: self), visible: visible, leastWidth: leastWidth,
                                                          isRightToLeft: isRightToLeft), list: list) { [weak self] in
            self?.listFrame = $0
        }
    }

    override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
        listFrame.contains(point) ? super.hitTest(point, with: event) : isModal ? self : nil
    }

    override func accessibilityPerformEscape() -> Bool {
        onDismiss()
        return true
    }

    /// Told of every press in the window as it lands, and takes none.
    func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
        pressed(at: touch.location(in: self))
        return false
    }

    func pressed(at point: CGPoint) {
        guard let anchor, !listFrame.contains(point), isModal || !anchor.convert(anchor.bounds, to: self).contains(point) else { return }
        onDismiss()
    }
}

private struct KozmosFieldPopupPage: View {
    let place: KozmosFieldPopupPlace?
    let list: AnyView
    let onPlace: (CGRect) -> Void

    var body: some View {
        if let place {
            KozmosFieldPopupLayout(place: place) {
                list.background(GeometryReader { proxy in
                    Color.clear.preference(key: KozmosFieldPopupFrame.self, value: proxy.frame(in: .global))
                })
            }
            .onPreferenceChange(KozmosFieldPopupFrame.self, perform: onPlace)
            // Its places are the window's, from the left; the list keeps the
            // page's direction.
            .environment(\.layoutDirection, .leftToRight)
            .ignoresSafeArea()
        }
    }
}

private struct KozmosFieldPopupFrame: PreferenceKey {
    static var defaultValue = CGRect.null
    static func reduce(value: inout CGRect, nextValue: () -> CGRect) { value = value.union(nextValue()) }
}

private struct KozmosFieldPopupLayout: Layout {
    let place: KozmosFieldPopupPlace

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        proposal.replacingUnspecifiedDimensions()
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for list in subviews {
            let frame = place.frame { list.sizeThatFits(ProposedViewSize(width: place.width, height: $0)).height }
            list.place(at: CGPoint(x: bounds.minX + frame.minX, y: bounds.minY + frame.minY), proposal: ProposedViewSize(frame.size))
        }
    }
}
#endif
