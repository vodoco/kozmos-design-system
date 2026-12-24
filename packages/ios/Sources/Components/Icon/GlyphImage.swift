import SwiftUI
#if canImport(UIKit)
import UIKit
#else
import AppKit
#endif

/// A glyph drawn into a bitmap, for the places that take an `Image` and draw
/// nothing else: a row of a system menu (UIMenu, NSMenu), where a shape is
/// dropped, and a part's public `icon: Image`. Drawn as `KozmosIcon` draws it,
/// an outline stroked 2 on its 24 grid, and a template, so it takes the colour
/// of the words beside it.
enum KozmosGlyphImage {
    static func cgImage(_ glyph: KozmosPointrGlyph, side: CGFloat, scale: CGFloat, mirrored: Bool = false) -> CGImage? {
        let pixels = max(1, Int((side * scale).rounded(.up)))
        guard let context = CGContext(
            data: nil, width: pixels, height: pixels, bitsPerComponent: 8, bytesPerRow: 0,
            space: CGColorSpaceCreateDeviceRGB(),
            bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
        ) else { return nil }
        // Core Graphics counts up from the bottom; the glyph counts down.
        context.translateBy(x: 0, y: CGFloat(pixels))
        context.scaleBy(x: scale, y: -scale)
        if mirrored {
            context.translateBy(x: side, y: 0)
            context.scaleBy(x: -1, y: 1)
        }
        let path = glyph.path(in: CGRect(x: 0, y: 0, width: side, height: side))
        context.addPath((glyph.isFilled ? path : path.strokedPath(KozmosPointrGlyph.style(size: side))).cgPath)
        context.setFillColor(CGColor(red: 0, green: 0, blue: 0, alpha: 1))
        context.fillPath()
        return context.makeImage()
    }

    /// No image: it draws nothing.
    static var none: Image {
        #if canImport(UIKit)
        return Image(uiImage: UIImage())
        #else
        return Image(nsImage: NSImage())
        #endif
    }

    /// The bitmap as an image, or nil where there is no memory for one: a row
    /// with no mark, never another mark in its place.
    static func image(_ glyph: KozmosPointrGlyph, side: CGFloat, scale: CGFloat, mirrored: Bool = false) -> Image? {
        let scale = max(scale, 1)
        guard let drawn = cgImage(glyph, side: side, scale: scale, mirrored: mirrored) else { return nil }
        #if canImport(UIKit)
        return Image(uiImage: UIImage(cgImage: drawn, scale: scale, orientation: .up)
            .withRenderingMode(.alwaysTemplate))
        #else
        return Image(decorative: drawn, scale: scale).renderingMode(.template)
        #endif
    }
}
