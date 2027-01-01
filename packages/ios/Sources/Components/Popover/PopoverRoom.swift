import SwiftUI

extension KozmosPopoverSide {
    var opposite: KozmosPopoverSide {
        switch self {
        case .top: return .bottom
        case .bottom: return .top
        case .left: return .right
        case .right: return .left
        }
    }

    /// The room on this side of `anchor`, from it to the edge of `safe`.
    func room(beside anchor: CGRect, in safe: CGRect) -> CGFloat {
        switch self {
        case .top: return anchor.minY - safe.minY
        case .bottom: return safe.maxY - anchor.maxY
        case .left: return anchor.minX - safe.minX
        case .right: return safe.maxX - anchor.maxX
        }
    }

    /// The side a popover with `content` in it opens on: this one while it has
    /// room there, or as much as on the other; else the opposite, as React's
    /// flips (Radix's `avoidCollisions`, GAP-385). `edge` is what the arrow and
    /// the margin at the screen's edge take beside the content.
    func opening(_ content: CGSize, beside anchor: CGRect, in safe: CGRect, edge: CGFloat = 13 + 10) -> KozmosPopoverSide {
        let needed = (self == .top || self == .bottom ? content.height : content.width) + edge
        let here = room(beside: anchor, in: safe), there = opposite.room(beside: anchor, in: safe)
        return needed > here && there > here ? opposite : self
    }
}

#if os(iOS)
/// Where a popover's anchor is, and the side it opened on, kept while it is
/// open: a popover does not change sides under its reader.
@MainActor final class KozmosPopoverPlace {
    var anchor: CGRect?
    private var opened: KozmosPopoverSide?

    /// The side `content` opens on, from UIKit's own measure of it in the
    /// window the anchor is in. The side asked, with no window or anchor to
    /// measure by.
    func side(_ asked: KozmosPopoverSide, isPresented: Bool, content: () -> some View) -> KozmosPopoverSide {
        guard isPresented else {
            opened = nil
            return asked
        }
        if let opened { return opened }
        guard let anchor, let window = Self.window() else { return asked }
        let safe = window.bounds.inset(by: window.safeAreaInsets)
        let side = asked.opening(Self.size(of: content(), within: max(0, safe.width - 20)), beside: anchor, in: safe)
        opened = side
        return side
    }

    /// `content` as wide as it likes, `widest` at the most, and as tall as it
    /// is there.
    static func size(of content: some View, within widest: CGFloat) -> CGSize {
        let host = UIHostingController(rootView: content)
        let ideal = host.view.intrinsicContentSize.width
        let width = ideal > 0 ? min(ideal, widest) : widest
        return CGSize(width: width, height: host.sizeThatFits(in: CGSize(width: width, height: UIView.layoutFittingExpandedSize.height)).height)
    }

    /// The window of the scene in front, the one a popover is opened in.
    private static func window() -> UIWindow? {
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        guard let scene = scenes.first(where: { $0.activationState == .foregroundActive }) ?? scenes.first else { return nil }
        return scene.windows.first(where: \.isKeyWindow) ?? scene.windows.first
    }
}
#endif
