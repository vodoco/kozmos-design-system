#if os(iOS)
import UIKit

/// What the system fills under a pointer, an iPad's, read from what it is
/// handed: a simulator gives a test no pointer, and draws none in a picture.
@MainActor struct PointerFill {
    let box: CGRect
    let corner: CGFloat

    /// A request for the pointer at a place, which UIKit alone can make.
    private final class Request: UIPointerRegionRequest {
        let place: CGPoint
        init(_ place: CGPoint) { self.place = place; super.init() }
        required init?(coder: NSCoder) { nil }
        override var location: CGPoint { place }
    }

    /// Under a pointer at `place` on `host`, or none where nothing answers it.
    init?(under place: CGPoint, in host: UIView) {
        for case let pointer as UIPointerInteraction in host.interactions {
            guard let region = pointer.delegate?.pointerInteraction?(pointer, regionFor: Request(place), defaultRegion: UIPointerRegion(rect: host.bounds)),
                  let style = pointer.delegate?.pointerInteraction?(pointer, styleFor: region),
                  let shape = style.value(forKey: "pointerShape") as? NSObject, let rect = shape.value(forKey: "rect") as? CGRect,
                  let corner = shape.value(forKey: "cornerRadius") as? CGFloat,
                  let container = (style.value(forKey: "targetedPreview") as? UITargetedPreview)?.target.container else { continue }
            box = container.convert(rect, to: host)
            self.corner = corner
            return
        }
        return nil
    }
}
#endif
