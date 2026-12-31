#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-642: an iPad's pointer over any Kozmos button is answered, in the
/// button's own shape. A button with no fill gave it nothing: SwiftUI's
/// borderless style, which those take on iOS, has no hover of its own.
final class KozmosButtonHoverTests: XCTestCase {
    /// Each view at its own size, its name, and the corner the pointer fills it with.
    @MainActor private static var buttons: [(String, AnyView, CGFloat)] {
        let control = KozmosDimensions.semanticsRadiusControl
        var all: [(String, AnyView, CGFloat)] = []
        for variant in [KozmosButtonVariant.default, .destructive, .outline, .secondary, .ghost, .glass, .ai] {
            all.append(("Button, \(variant)", AnyView(KozmosButton("Go there", variant: variant, action: {})), control))
        }
        for variant in [KozmosIconButtonVariant.default, .destructive, .outline, .secondary, .ghost, .glass, .ai] {
            all.append(("IconButton, \(variant)", AnyView(KozmosIconButton(iconName: "x-close", variant: variant, action: {})), control))
        }
        all.append(("Pagination, Previous", AnyView(KozmosPaginationPrevious(action: {})), control))
        all.append(("Pagination, Next", AnyView(KozmosPaginationNext(action: {})), control))
        all.append(("ToggleButton", AnyView(KozmosToggleButton(isOn: .constant(false), label: "Bold")), control))
        return all
    }

    @MainActor func testAPointerIsAnsweredInTheButtonsShape() async throws {
        try XCTSkipUnless(UIDevice.current.userInterfaceIdiom == .pad, "an iPhone has no pointer")
        for (name, button, corner) in Self.buttons {
            let page = button.fixedSize().padding(20).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            try await inspectAccessibility(page) { window in
                let host = try XCTUnwrap(window.rootViewController?.view)
                guard let fill = PointerFill(under: CGPoint(x: 42, y: 42), in: host) else { XCTFail("\(name): no pointer"); return }
                XCTAssertEqual(fill.box.minX, 20, accuracy: 0.5, "\(name) \(fill.box)")
                XCTAssertEqual(fill.box.minY, 20, accuracy: 0.5, "\(name) \(fill.box)")
                XCTAssertEqual(fill.corner, corner, accuracy: 0.5, "\(name) \(fill.box)")
            }
        }
    }

    /// A disabled button takes no pointer: there is nothing to press.
    @MainActor func testADisabledButtonAnswersNoPointer() async throws {
        try XCTSkipUnless(UIDevice.current.userInterfaceIdiom == .pad, "an iPhone has no pointer")
        for variant in [KozmosButtonVariant.default, .outline, .ghost] {
            let page = KozmosButton("Go there", variant: variant, isDisabled: true, action: {}).padding(20)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            try await inspectAccessibility(page) { window in
                XCTAssertNil(PointerFill(under: CGPoint(x: 42, y: 42), in: try XCTUnwrap(window.rootViewController?.view)), "\(variant)")
            }
        }
    }

    /// NumberInput's steps fill inside the field's edge, as every button in a
    /// field does.
    @MainActor func testANumbersStepsFillInsideTheFieldsEdge() async throws {
        try XCTSkipUnless(UIDevice.current.userInterfaceIdiom == .pad, "an iPhone has no pointer")
        let number = KozmosNumberInput(value: .constant(4)).frame(width: 240).padding(20)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        try await inspectAccessibility(number) { window in
            let host = try XCTUnwrap(window.rootViewController?.view)
            for x in [CGFloat(42), 238] {
                guard let fill = PointerFill(under: CGPoint(x: x, y: 42), in: host) else { XCTFail("step at \(x): no pointer"); continue }
                XCTAssertEqual(fill.box, CGRect(x: x - 18, y: 24, width: 36, height: 36), "step at \(x)")
                XCTAssertEqual(fill.corner, KozmosDimensions.semanticsRadiusControl - 4, accuracy: 0.5)
            }
        }
    }
}
#endif
