import SwiftUI
import XCTest
@testable import Kozmos

/// A row's words are centred on whatever stands taller beside them, and the
/// mark at its start is on the title's line. The words sat at the top of the
/// row: a one-line setting's name was 13 above the centre of its switch.
final class KozmosListItemCentringTests: XCTestCase {
    private static let red = Color(.sRGB, red: 1, green: 0, blue: 0, opacity: 1)
    private static let blue = Color(.sRGB, red: 0, green: 0, blue: 1, opacity: 1)

    private struct Drawn {
        let words: CGRect, control: CGRect, mark: CGRect?, height: CGFloat
    }

    /// The row on white, its words in capitals so that they are centred on
    /// their line, its control a red block and its mark a blue one.
    @MainActor private func draw(_ row: some View) throws -> Drawn {
        let pixels = try DrawnPixels.draw(row.padding(10).frame(width: 340).background(Color.white).environment(\.colorScheme, .light), scale: 3)
        let words = try XCTUnwrap(pixels.boundingBox { r, g, b, a in a > 200 && r < 110 && g < 110 && b < 130 }, "no words")
        let control = try XCTUnwrap(pixels.boundingBox { r, g, b, _ in r > 240 && g < 20 && b < 20 }, "no control")
        return Drawn(words: words, control: control, mark: pixels.boundingBox { r, g, b, _ in b > 240 && r < 20 && g < 20 },
                     height: pixels.size.height - 20)
    }

    private var control: some View { Self.red.frame(width: 44, height: 44) }

    @MainActor func testOneLineIsCentredOnATallerControl() throws {
        let drawn = try draw(KozmosListItem("HHH").trailing { control })
        XCTAssertEqual(drawn.words.midY, drawn.control.midY, accuracy: 1)
        XCTAssertEqual(drawn.height, 44, accuracy: 0.5, "the row is as tall as its control")
    }

    #if os(iOS)
    /// A setting is the same row. It is drawn in a window: its control takes
    /// VoiceOver's focus, and an ImageRenderer draws a view that does blank,
    /// on iOS and on macOS 26.
    @MainActor func testASettingsNameIsCentredOnItsControl() async throws {
        let size = CGSize(width: 340, height: 64), all = CGRect(origin: .zero, size: size)
        let pixels = try await RenderedPixels.render(
            KozmosSettingsRow("HHH") { control }.padding(10).frame(width: 340).background(Color.white)
                .environment(\.colorScheme, .light), size: size)
        let words = try XCTUnwrap(pixels.boundingBox(in: all) { r, g, b in r < 110 && g < 110 && b < 130 }, "no words")
        let drawn = try XCTUnwrap(pixels.boundingBox(in: all) { r, g, b in r > 240 && g < 20 && b < 20 }, "no control")
        XCTAssertEqual(words.midY, drawn.midY, accuracy: 1)
        XCTAssertEqual(drawn.height, 44, accuracy: 0.5)
    }
    #endif

    /// A mark taller than the words, a persona's, centres them too.
    @MainActor func testOneLineIsCentredOnATallerMark() throws {
        let drawn = try draw(KozmosListItem("HHH").leading { Self.blue.frame(width: 40, height: 40) }.trailing { control })
        XCTAssertEqual(drawn.words.midY, try XCTUnwrap(drawn.mark).midY, accuracy: 1)
        XCTAssertEqual(drawn.words.midY, drawn.control.midY, accuracy: 1)
    }

    /// Words taller than both keep the mark on their first line, and the
    /// control on the row's middle.
    @MainActor func testTheMarkStaysOnTheTitlesLine() throws {
        let row = KozmosListItem("HHH", description: "Notices for this venue, its lifts and its closed doors, in the visitor's own language, morning and evening")
            .leading { Self.blue.frame(width: 16, height: 16) }
            .trailing { control }
        let drawn = try draw(row), mark = try XCTUnwrap(drawn.mark)
        XCTAssertEqual(mark.midY, 10 + 10, accuracy: 1, "on the title's 20 line")
        XCTAssertEqual(drawn.words.minY, 10 + 5, accuracy: 2, "the words start at the row's top")
        XCTAssertEqual(drawn.control.midY, 10 + drawn.height / 2, accuracy: 1, "the control is on the row's middle")
        XCTAssertGreaterThan(drawn.height, 44)
    }

    /// What stands beside the title makes its line taller, and the mark stayed
    /// on a line of 20: 2 off beside a tag, 12 off beside a help button.
    @MainActor func testTheMarkIsLevelWithATitleBesideATagOrAButton() throws {
        let mark = Self.blue.frame(width: 16, height: 16)
        for (name, addon, line) in [
            ("a tag", AnyView(KozmosTag("New")), CGFloat(24)),
            ("a help button", AnyView(KozmosIconButton(iconName: "help-circle") {}), CGFloat(44)),
        ] {
            for description in [nil, "Notices for this venue, its lifts and its closed doors, in the visitor's own language, morning and evening"] {
                let what = name + (description == nil ? "" : ", over a description")
                let row = KozmosListItem("HHH", description: description).leading { mark }.titleAddon { addon }
                let pixels = try DrawnPixels.draw(row.padding(10).frame(width: 340).background(Color.white)
                    .environment(\.colorScheme, .light), scale: 3)
                // The title alone: after the mark, before what is beside it.
                let words = try XCTUnwrap(pixels.boundingBox(in: CGRect(x: 30, y: 10, width: 46, height: line)) { r, g, b, a in
                    a > 200 && r < 110 && g < 110 && b < 130 }, what)
                let drawn = try XCTUnwrap(pixels.boundingBox { r, g, b, _ in b > 240 && r < 20 && g < 20 }, what)
                XCTAssertEqual(drawn.midY, words.midY, accuracy: 1, "the mark beside \(what)")
                XCTAssertEqual(drawn.midY, 10 + line / 2, accuracy: 1, "on the line beside \(what)")
            }
        }
    }

    /// The first line of a title that wraps, not the middle of what it and its
    /// tag take.
    @MainActor func testTheMarkIsOnTheFirstLineOfAWrappedTitleBesideATag() throws {
        let row = KozmosListItem("Notices for this venue, its lifts and its closed doors")
            .leading { Self.blue.frame(width: 16, height: 16) }.titleAddon { KozmosTag("New") }
        let pixels = try DrawnPixels.draw(row.padding(10).frame(width: 260).background(Color.white)
            .environment(\.colorScheme, .light), scale: 3)
        let mark = try XCTUnwrap(pixels.boundingBox { r, g, b, _ in b > 240 && r < 20 && g < 20 })
        XCTAssertGreaterThan(pixels.size.height, 20 + 39, "the title does not wrap")
        XCTAssertEqual(mark.midY, 10 + 10, accuracy: 1)
    }

    /// The status row a phone draws most: a 20 mark and one line, no control.
    @MainActor func testAOneLineStatusRowIsLevel() throws {
        let pixels = try DrawnPixels.draw(
            KozmosListItem("HHH").leading { Self.blue.frame(width: 20, height: 20) }.padding(10).frame(width: 340)
                .background(Color.white).environment(\.colorScheme, .light), scale: 3)
        let words = try XCTUnwrap(pixels.boundingBox { r, g, b, a in a > 200 && r < 110 && g < 110 && b < 130 })
        let mark = try XCTUnwrap(pixels.boundingBox { r, g, b, _ in b > 240 && r < 20 && g < 20 })
        XCTAssertEqual(words.midY, mark.midY, accuracy: 1)
    }

    /// A disabled setting's name is the muted grey, as the web's is.
    @MainActor func testADisabledSettingsNameIsMuted() throws {
        for scheme in [ColorScheme.light, .dark] {
            let muted = try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground400, in: scheme)
            let ink = try DrawnPixels.resolved(KozmosInk.default, in: scheme)
            for disabled in [false, true] {
                let pixels = try DrawnPixels.draw(
                    KozmosSettingsRow("HHHH", disabled: disabled) { Color.clear.frame(width: 44, height: 44) }
                        .frame(width: 340).background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme), scale: 3)
                XCTAssertEqual(pixels.boundingBox(where: DrawnPixels.matches(muted)) != nil, disabled, "\(scheme), disabled \(disabled): muted")
                XCTAssertEqual(pixels.boundingBox(where: DrawnPixels.matches(ink)) != nil, !disabled, "\(scheme), disabled \(disabled): the default ink")
            }
        }
    }
}
