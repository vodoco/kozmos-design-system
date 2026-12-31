import SwiftUI

extension View {
    /// Given to a typed field's box: while it is typed in, all of the box is
    /// brought over the keyboard, and over an app's bar on it, in what it
    /// scrolls in (GAP-624).
    ///
    /// SwiftUI brings the words' line there alone, and leaves the box's foot
    /// under the keyboard. In a sheet it leaves the line too, as low as the
    /// home indicator is tall, under a bar (iOS 26.5).
    func kozmosOverKeyboard() -> some View {
        modifier(KozmosTypedOverKeyboard())
    }

    /// The same for a field that keeps its focus itself.
    @ViewBuilder func kozmosOverKeyboard(_ isTyping: Bool) -> some View {
        #if os(iOS)
        background { if isTyping { KozmosOverKeyboard() } }
        #else
        self
        #endif
    }
}

private struct KozmosTypedOverKeyboard: ViewModifier {
    @FocusState private var isTyping: Bool

    func body(content: Content) -> some View {
        #if os(iOS)
        content.focused($isTyping).kozmosOverKeyboard(isTyping)
        #else
        content
        #endif
    }
}

#if os(iOS)
/// Behind a box only while it is typed in: a picture has no UIKit view.
struct KozmosOverKeyboard: UIViewRepresentable {
    func makeUIView(context: Context) -> Box { Box() }
    func updateUIView(_ box: Box, context: Context) {}

    static let gap: CGFloat = 8

    /// How far what a box scrolls in is to go on for it to end `gap` over the
    /// keyboard: never back, no further than its content's end over it, and
    /// not so far that a tall box's top goes out at `top`.
    static func distance(box: ClosedRange<CGFloat>, keyboard: CGFloat, view: ClosedRange<CGFloat>, top: CGFloat, offset: CGFloat, content: CGFloat) -> CGFloat {
        let foot = min(keyboard, view.upperBound)
        let most = content - (foot - view.lowerBound) - offset
        return max(0, min(box.upperBound + gap - foot, most, box.lowerBound - top))
    }

    /// Whether it scrolls up and down: pages that go sideways do not.
    static func scrolls(_ content: CGSize, in view: CGSize) -> Bool {
        content.height > view.height || content.width <= view.width
    }

    final class Box: UIView {
        override init(frame: CGRect) {
            super.init(frame: frame)
            isUserInteractionEnabled = false
            // SwiftUI's own move begins just after this one, for a field that
            // is still under the keyboard: the reader sees one move.
            NotificationCenter.default.addObserver(self, selector: #selector(clear), name: UIResponder.keyboardDidShowNotification, object: nil)
        }

        @available(*, unavailable) required init?(coder: NSCoder) { nil }

        @objc private func clear(_ note: Notification) {
            guard let end = note.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect, let window,
                  let scroll = sequence(first: self as UIView, next: \.superview).lazy.compactMap({ $0 as? UIScrollView })
                      .first(where: { $0.isScrollEnabled && KozmosOverKeyboard.scrolls($0.contentSize, in: $0.bounds.size) })
            else { return }
            let keyboard = window.convert(end, from: window.screen.coordinateSpace)
            // An iPad's floating keyboard covers what the reader puts it over.
            guard keyboard.height > 0, keyboard.maxY >= window.bounds.maxY - 1 else { return }
            let box = convert(bounds, to: window), view = scroll.convert(scroll.bounds, to: window)
            let distance = KozmosOverKeyboard.distance(
                box: box.minY...box.maxY, keyboard: keyboard.minY, view: view.minY...view.maxY,
                top: view.minY + scroll.adjustedContentInset.top, offset: scroll.contentOffset.y, content: scroll.contentSize.height
            )
            guard distance > 0 else { return }
            let place = CGPoint(x: scroll.contentOffset.x, y: scroll.contentOffset.y + distance)
            scroll.setContentOffset(place, animated: !UIAccessibility.isReduceMotionEnabled)
        }
    }
}
#endif
