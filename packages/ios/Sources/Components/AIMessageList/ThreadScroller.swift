import SwiftUI

/// The scroll view the thread is drawn in, moved at once.
///
/// `ScrollViewReader` makes a scroll on a layout after the one it is asked
/// for in, and a scroll the reader made in one step between the two, as
/// VoiceOver's three-finger scroll is, was undone by it (GAP-522). It also
/// goes to a view, never by a distance, which keeping a reader's place over
/// older turns is (GAP-393). So the thread moves the platform's own scroll
/// view, in the update that lays its turns out, before they are drawn. It
/// moves from where the scroll view is, by the distance the thread's report
/// asks for, so an inset or a keyboard's room is not counted twice, and a
/// reader's finger or fling goes on from there.
@MainActor final class KozmosThreadScroller {
    #if canImport(UIKit) && !os(watchOS)
    weak var view: UIScrollView?
    #elseif canImport(AppKit)
    weak var view: NSScrollView?
    #endif

    /// Where the scroll view was at the last report that had the reader where
    /// it has them, and the turns' top in that report.
    private var agreed: (offset: CGFloat, top: CGFloat)?

    /// `report` with the reader where the scroll view has them. SwiftUI lays a
    /// change out before it has heard of a scroll made in the same turn of the
    /// run loop, so a report of a thread that grew says the reader is still at
    /// the end they have just left. Only a move up is read from the scroll
    /// view, and only while the reports have the turns where they were: as
    /// SwiftUI scrolls by itself, it is the scroll view that comes after.
    func caughtUp(_ report: KozmosThreadReport) -> KozmosThreadReport {
        guard let top = report.top, let offset else { return report }
        guard let agreed, abs(top - agreed.top) <= 0.5, offset < agreed.offset - 0.5 else {
            agreed = (offset, top)
            return report
        }
        return report.scrolled(by: offset - agreed.offset)
    }

    private var offset: CGFloat? {
        #if canImport(UIKit) && !os(watchOS)
        return view?.contentOffset.y
        #elseif canImport(AppKit)
        return view?.contentView.bounds.minY
        #else
        return nil
        #endif
    }

    /// Moves the scroll by `distance`, down where it is more than none.
    /// False where there is no scroll view to move.
    func move(by distance: CGFloat) -> Bool {
        #if canImport(UIKit) && !os(watchOS)
        guard let view else { return false }
        if abs(distance) > 0.01 {
            let to = view.contentOffset.y + distance
            view.contentOffset.y = to
            // The report comes before the turns are where it says: laid out
            // with the scroll, no frame shows one without the other. After
            // it, as a thread that shrank would clamp the reader first.
            view.window?.layoutIfNeeded()
            // Shortly after a scroll SwiftUI animated, its layout puts the
            // scroll view back where it last heard of it, and the turn that
            // came as the jump landed stayed out of view (GAP-677). Laid out,
            // it takes the place it is given.
            if abs(view.contentOffset.y - to) > 0.5 { view.contentOffset.y = to }
        }
        return true
        #elseif canImport(AppKit)
        guard let view else { return false }
        if abs(distance) > 0.01 {
            view.contentView.scroll(to: NSPoint(x: view.contentView.bounds.minX, y: view.contentView.bounds.minY + distance))
            view.reflectScrolledClipView(view.contentView)
        }
        return true
        #else
        return false
        #endif
    }
}

#if canImport(UIKit) && !os(watchOS)
/// Finds the scroll view it is drawn in, for `scroller`. Draws nothing.
struct KozmosThreadScrollerFinder: UIViewRepresentable {
    let scroller: KozmosThreadScroller

    final class Finder: UIView {
        var found: (UIScrollView) -> Void = { _ in }

        override func didMoveToWindow() {
            super.didMoveToWindow()
            var above = superview
            while let view = above {
                if let scroll = view as? UIScrollView { return found(scroll) }
                above = view.superview
            }
        }
    }

    func makeUIView(context: Context) -> Finder {
        let view = Finder()
        view.isUserInteractionEnabled = false
        view.isAccessibilityElement = false
        view.found = { [scroller] in scroller.view = $0 }
        return view
    }

    func updateUIView(_ view: Finder, context: Context) {}
}
#elseif canImport(AppKit)
/// Finds the scroll view it is drawn in, for `scroller`. Draws nothing.
struct KozmosThreadScrollerFinder: NSViewRepresentable {
    let scroller: KozmosThreadScroller

    final class Finder: NSView {
        var found: (NSScrollView) -> Void = { _ in }

        override func hitTest(_ point: NSPoint) -> NSView? { nil }
        override func viewDidMoveToWindow() {
            super.viewDidMoveToWindow()
            if let scroll = enclosingScrollView { found(scroll) }
        }
    }

    func makeNSView(context: Context) -> Finder {
        let view = Finder()
        view.setAccessibilityElement(false)
        view.found = { [scroller] in scroller.view = $0 }
        return view
    }

    func updateNSView(_ view: Finder, context: Context) {}
}
#else
struct KozmosThreadScrollerFinder: View {
    let scroller: KozmosThreadScroller
    var body: some View { Color.clear }
}
#endif
