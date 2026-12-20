import XCTest
import SwiftUI
@testable import Kozmos

final class BoxTests: XCTestCase {
    func testBoxRender() {
        let view = KozmosBox { Text("Hello") }
        XCTAssertNotNil(view)
    }
}
