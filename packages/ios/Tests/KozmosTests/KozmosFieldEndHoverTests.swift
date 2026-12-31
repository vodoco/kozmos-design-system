#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-227: a pointer over a button at a field's end, an iPad's, fills a shape
/// 4 in from the button's edges with corners of the control radius less 4, as
/// the web's does (decision 164), so the field's own edge stays whole. It
/// filled the button, over the field's edge and past its corner.
///
/// Read from what the system is handed for its pointer: a simulator gives a
/// test no pointer, and draws none in a picture.
final class KozmosFieldEndHoverTests: XCTestCase {
    /// A request for the pointer at a place, which UIKit alone can make.
    private final class Request: UIPointerRegionRequest {
        let place: CGPoint
        init(_ place: CGPoint) { self.place = place; super.init() }
        required init?(coder: NSCoder) { nil }
        override var location: CGPoint { place }
    }

    private static let options = [KozmosListboxOption(value: "cafe", label: "Cafe")]

    /// A field, and the names of the views it is made of.
    private struct Field {
        let view: AnyView, parts: String
        @MainActor init<V: View>(_ view: V) { self.view = AnyView(view); parts = String(reflecting: type(of: view.body)) }
    }

    /// Each field, and its buttons from the end, 44 each.
    @MainActor private static var fields: [(String, Field, Int)] {
        let toggle = KozmosInputAction.toggle(label: "Featured", icon: Image(systemName: "star"), isPressed: .constant(false))
        return [
            ("Combobox", Field(KozmosCombobox(value: .constant("cafe"), inputValue: .constant("Cafe"), options: options)), 2),
            ("MultiSelect", Field(KozmosMultiSelect(selectedValues: .constant(["cafe"]), options: options)), 2),
            ("Input, copy", Field(KozmosInput(text: .constant("gate-1"), action: .copy())), 1),
            ("Input, edit", Field(KozmosInput(text: .constant("gate-1"), action: .edit {})), 1),
            ("Input, toggle", Field(KozmosInput(text: .constant("gate-1"), action: toggle)), 1),
            ("PasswordInput", Field(KozmosPasswordInput(text: .constant("secret"))), 1),
            ("PasswordInput, read only", Field(KozmosPasswordInput(text: .constant("secret"), readOnly: true)), 1),
            ("Search", Field(KozmosSearch(text: .constant("gate"), clearable: true)), 1),
        ]
    }

    @MainActor func testAPointersFillIsInsideTheFieldsEdge() async throws {
        try XCTSkipUnless(UIDevice.current.userInterfaceIdiom == .pad, "an iPhone has no pointer")
        for (name, field, buttons) in Self.fields {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let page = field.view.frame(width: 320).padding(20).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                    .environment(\.layoutDirection, direction)
                try await inspectAccessibility(page) { window in
                    // The pointer is the hosting view's: it asks where it is.
                    let host = try XCTUnwrap(window.rootViewController?.view), leading = direction == .leftToRight
                    for button in 0..<buttons {
                        let fromEnd = CGFloat(button) * 44 + 22
                        // The field's start is 20 in, from the left or the right.
                        let middle = CGPoint(x: leading ? 340 - fromEnd : 390 - 340 + fromEnd, y: 42)
                        guard let fill = self.fill(under: middle, in: host) else { XCTFail("\(name), \(direction): no pointer over button \(button) from the end"); continue }
                        XCTAssertEqual(fill.box.width, 36, accuracy: 0.5, "\(name), \(direction), \(button)")
                        XCTAssertEqual(fill.box.height, 36, accuracy: 0.5, "\(name), \(direction), \(button)")
                        XCTAssertEqual(fill.box.midX, middle.x, accuracy: 0.5, "\(name), \(direction), \(button): in the button's middle")
                        XCTAssertEqual(fill.box.midY, middle.y, accuracy: 0.5, "\(name), \(direction), \(button)")
                        XCTAssertEqual(fill.corner, KozmosDimensions.semanticsRadiusControl - 4, accuracy: 0.5, "\(name), \(direction), \(button)")
                    }
                }
            }
        }
    }

    /// The same on an iPhone, which has no pointer to ask: each button is given
    /// that shape, and none the whole button.
    @MainActor func testEachOfTheseButtonsTakesTheShape() {
        for (name, field, buttons) in Self.fields {
            // Input names each kind of its one button.
            XCTAssertGreaterThanOrEqual(field.parts.components(separatedBy: "KozmosFieldEndShape").count - 1, buttons, name)
            XCTAssertFalse(field.parts.contains("ButtonStyle<SwiftUI.Rectangle>"), name)
        }
        let path = KozmosFieldEndShape().path(in: CGRect(x: 0, y: 0, width: 44, height: 44))
        XCTAssertEqual(path.boundingRect, CGRect(x: 4, y: 4, width: 36, height: 36))
        // Its corner's curve: 12 of radius cuts the corner's own point off, 2 in along each side does not.
        XCTAssertFalse(path.contains(CGPoint(x: 6, y: 6)))
        XCTAssertTrue(path.contains(CGPoint(x: 9, y: 9)))
    }

    /// What the system fills under a pointer at `place`, on the window.
    @MainActor private func fill(under place: CGPoint, in host: UIView) -> (box: CGRect, corner: CGFloat)? {
        for case let pointer as UIPointerInteraction in host.interactions {
            guard let region = pointer.delegate?.pointerInteraction?(pointer, regionFor: Request(place), defaultRegion: UIPointerRegion(rect: host.bounds)),
                  let style = pointer.delegate?.pointerInteraction?(pointer, styleFor: region),
                  let shape = style.value(forKey: "pointerShape") as? NSObject, let rect = shape.value(forKey: "rect") as? CGRect,
                  let corner = shape.value(forKey: "cornerRadius") as? CGFloat,
                  let container = (style.value(forKey: "targetedPreview") as? UITargetedPreview)?.target.container else { continue }
            return (container.convert(rect, to: host), corner)
        }
        return nil
    }
}
#endif
