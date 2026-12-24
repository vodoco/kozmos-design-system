import SwiftUI
import XCTest
@testable import Kozmos

/// A raised surface's shadow, as the web's `box-shadow` casts it: from the
/// surface's own outline, and as soft as the role's token says.
///
/// Until 24 Dec 2026 `kozmosElevation(_:)` was a bare `.shadow` on the whole
/// view, which SwiftUI casts from each thing drawn, so a card's words, fields
/// and buttons smudged the card under them (GAP-544); and its radius was the
/// token's CSS blur, which SwiftUI draws twice as wide.
///
/// Drawn without a window by `DrawnPixels`, so these run in `swift test` too.
final class KozmosElevationTests: XCTestCase {
    /// The roles, and the blur each has in `packages/tokens` (`shadow.sm`,
    /// `md` and `lg`), which `pnpm tokens:elevation:check` holds both to.
    private static let roles: [(name: String, token: KozmosShadowToken, blur: Double, alpha: Double)] = [
        ("raised", KozmosShadows.semanticsElevationRaised, 4, 0.3),
        ("floating", KozmosShadows.semanticsElevationFloating, 8, 0.4),
        ("overlay", KozmosShadows.semanticsElevationOverlay, 16, 0.5),
    ]

    private static let card = CGSize(width: 160, height: 120)
    private static let room: CGFloat = 48

    /// A card with words and a filled block in it, on its own surface.
    private var content: some View {
        VStack(spacing: 24) {
            Text(verbatim: "Gate 12").font(.system(size: 24, weight: .bold)).foregroundColor(KozmosInk.default)
            RoundedRectangle(cornerRadius: 8).fill(KozmosColors.primitivesColorsTheme600).frame(width: 80, height: 24)
        }
        .frame(width: Self.card.width, height: Self.card.height)
        .background(KozmosColors.primitivesColorsBackground100)
    }

    /// What is inside a card casts nothing: under a shadow the card's inside
    /// is drawn as it is with none.
    @MainActor func testWhatIsInsideACardCastsNoShadow() throws {
        let inside = CGRect(x: Self.room, y: Self.room, width: Self.card.width, height: Self.card.height).insetBy(dx: 1, dy: 1)
        for scheme in [ColorScheme.light, .dark] {
            let flat = try DrawnPixels.draw(content.padding(Self.room).environment(\.colorScheme, scheme)).cropped(to: inside)
            for role in Self.roles {
                let raised = try DrawnPixels.draw(content.kozmosElevation(role.token).padding(Self.room)
                    .environment(\.colorScheme, scheme)).cropped(to: inside)
                let difference = try XCTUnwrap(raised.largestDifference(from: flat))
                XCTAssertLessThanOrEqual(difference, 2, "\(role.name), \(scheme): a shadow falls inside the card, \(difference) levels deep")
            }
        }
    }

    /// The shadow's strength going out from the card's side is a Gaussian's
    /// whose deviation is half the token's blur, as CSS defines a blur. Read
    /// in dark, where the shadow is strongest, half way down the side.
    @MainActor func testEachRoleIsAsSoftAsItsToken() throws {
        for role in Self.roles {
            let drawn = try DrawnPixels.draw(content.kozmosElevation(role.token).padding(Self.room)
                .environment(\.colorScheme, .dark))
            for step in [0.5, 1.0, 1.5] {
                let distance = step * role.blur / 2
                let read = Double(drawn.pixel(at: CGPoint(x: Self.room - distance, y: Self.room + Self.card.height / 2)).a) / 255
                // The share of a Gaussian beyond `step` deviations.
                let expected = role.alpha * 0.5 * erfc(step / 2.0.squareRoot())
                XCTAssertEqual(read, expected, accuracy: 0.03 * role.alpha + 0.01,
                               "\(role.name): \(distance) from the card the shadow is \(read), not \(expected)")
            }
        }
    }
}
