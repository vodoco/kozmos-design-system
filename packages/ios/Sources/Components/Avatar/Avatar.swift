import SwiftUI

/// An Avatar's size, as React's `size` (decision 221).
public enum KozmosAvatarSize: Equatable, Sendable, CaseIterable {
    /// 40, the Avatar as it always was.
    case `default`
    /// 24, its initials in the caption type, 12: for a row that keeps its own
    /// height, such as an option's media (decision 215).
    case sm

    /// Its width and height.
    public var dimension: CGFloat {
        self == .sm ? KozmosDimensions.primitivesLayoutSizing300 : KozmosDimensions.primitivesLayoutSizing500
    }
}

public struct KozmosAvatar: View {
    let imageURL: URL?
    let fallbackText: String
    let size: KozmosAvatarSize

    /// `size` is `.default`, 40, or `.sm`, 24 (decision 221).
    public init(imageURL: URL?, fallbackText: String, size: KozmosAvatarSize = .default) {
        self.imageURL = imageURL
        self.fallbackText = fallbackText
        self.size = size
    }

    /// The initials, 14 medium in the page's ink on the pale grey, and 12 in
    /// the small one: larger with the reader's text size as far as the circle,
    /// which does not grow, holds them.
    private var initials: some View {
        Text(fallbackText)
            .kozmosFont(size == .sm ? .caption : .small, weight: size == .sm ? .regular : .medium, lineBox: false, shrinksToFit: true)
            .foregroundColor(KozmosInk.default)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(KozmosColors.primitivesColorsBackground200)
    }
    
    /// The photo fills the circle, cropped where it is not square.
    static func photo(_ image: Image) -> some View {
        image.resizable().scaledToFill()
    }

    public var body: some View {
        Group {
            if let imageURL = imageURL {
                AsyncImage(url: imageURL) { image in
                    Self.photo(image)
                } placeholder: {
                    initials
                }
            } else {
                initials
            }
        }
        .frame(width: size.dimension, height: size.dimension)
        .clipShape(Circle())
    }
}
