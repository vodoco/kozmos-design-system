import SwiftUI

extension Path {
    /// A rectangle with its corners rounded each by its own radius, smooth, as
    /// `RoundedRectangle` rounds them, and each where it is named on the
    /// screen: left is left in every language.
    ///
    /// `UnevenRoundedRectangle` names its corners leading and trailing, but
    /// draws them left and right unless SwiftUI mirrors it, and SwiftUI mirrors
    /// a shape right to left only in an app that deploys to iOS 17 or later. So
    /// a shape that rounds some of its corners reads the layout direction,
    /// places its corners with this, and is never mirrored (`.fixed`).
    init(smooth rect: CGRect, topLeft: CGFloat = 0, topRight: CGFloat = 0, bottomLeft: CGFloat = 0, bottomRight: CGFloat = 0) {
        self = UnevenRoundedRectangle(topLeadingRadius: topLeft, bottomLeadingRadius: bottomLeft,
                                      bottomTrailingRadius: bottomRight, topTrailingRadius: topRight, style: .continuous).path(in: rect)
    }
}
