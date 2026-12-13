import SwiftUI
import XCTest
@testable import Kozmos

/// FeedbackCard's thanks mark, as React's (the status colour audit of 13 Dec
/// 2026, item 9): a check in the success text role on a 48 disc of success
/// 800 at 10 %, React's `bg-success/10 text-success-text`. SwiftUI drew the
/// check alone, with no disc.
final class KozmosFeedbackMarkTests: XCTestCase {
    @MainActor func testTheMarkIsACheckInTheSuccessRoleOnASuccessDiscAtATenth() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let page = KozmosColors.primitivesColorsBackground0
            let tenth = try DrawnPixels.draw(
                Rectangle().fill(KozmosColors.primitivesColorsEmotionalSuccess800.opacity(0.1)).frame(width: 8, height: 8)
                    .background(page).environment(\.colorScheme, scheme)
            ).pixel(at: CGPoint(x: 4, y: 4))
            let drawn = try DrawnPixels.draw(KozmosFeedbackMark().background(page).environment(\.colorScheme, scheme))
            let all = CGRect(origin: .zero, size: drawn.size)
            let disc = drawn.count(in: all, where: DrawnPixels.matches(tenth, tolerance: 3))
            if disc < 1000 { wrong.append("\(scheme): \(disc) pixels of success 800 at a tenth, its disc") }
            let role = try DrawnPixels.resolved(KozmosColors.semanticsEmotionSuccessText, in: scheme)
            let check = drawn.count(in: all, where: DrawnPixels.matches(role, tolerance: 12))
            if check < 30 { wrong.append("\(scheme): \(check) pixels of the success text role, its check") }
            if abs(drawn.size.width - 48) > 0.5 || abs(drawn.size.height - 48) > 0.5 {
                wrong.append("\(scheme): \(drawn.size.width) × \(drawn.size.height), not 48 × 48")
            }
        }
        XCTAssertEqual(wrong, [], "a thanks mark that is not React's")
    }
}
