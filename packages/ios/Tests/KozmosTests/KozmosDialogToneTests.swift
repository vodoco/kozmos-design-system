import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-531, decisions 323 and 325: a dialog about a status. Its mark, 20,
/// stands before the title in the emotion's text colour; a tint of the
/// emotion's surface colour, 35 % at the dialog's top edge, is gone where the
/// title's area ends, 8 under the title, or 16 where there is no description;
/// VoiceOver hears the status before the title. With no tone nothing changes.
///
/// Drawn without a window by `DrawnPixels`, in a 360 by 400 frame.
final class KozmosDialogToneTests: XCTestCase {
    private typealias Pixel = (r: UInt8, g: UInt8, b: UInt8, a: UInt8)
    private static let window = CGSize(width: 360, height: 400)
    private static let tones: [KozmosDialogTone] = [.warning, .critical, .success, .info]

    private static func surface(_ tone: KozmosDialogTone) -> Color {
        switch tone {
        case .warning: return KozmosColors.semanticsEmotionAlertSurface
        case .critical: return KozmosColors.semanticsEmotionDangerSurface
        case .success: return KozmosColors.semanticsEmotionSuccessSurface
        default: return KozmosColors.semanticsEmotionInformativeSurface
        }
    }

    private static func ink(_ tone: KozmosDialogTone) -> Color {
        switch tone {
        case .warning: return KozmosColors.semanticsEmotionAlertText
        case .critical: return KozmosColors.semanticsEmotionDangerText
        case .success: return KozmosColors.semanticsEmotionSuccessText
        default: return KozmosColors.semanticsEmotionInformativeText
        }
    }

    @MainActor private func draw<V: View>(_ dialog: V, _ scheme: ColorScheme = .light,
                                          _ direction: LayoutDirection = .leftToRight) throws -> DrawnPixels {
        try DrawnPixels.draw(
            dialog.frame(width: Self.window.width, height: Self.window.height)
                .environment(\.colorScheme, scheme)
                .environment(\.layoutDirection, direction),
            scale: 3)
    }

    private func dialog(_ tone: KozmosDialogTone, title: String = "Map?", description: String? = "It goes.",
                        toneLabel: String? = nil) -> KozmosDialog<EmptyView> {
        KozmosDialog(isPresented: .constant(true), title: title, description: description, primaryActionTitle: "Go",
                     onPrimaryAction: {}, tone: tone, toneLabel: toneLabel)
    }

    /// The dialog's outer box: 16 from the window's sides, as tall as it is,
    /// centred. Its surface is read down a line clear of every word.
    @MainActor private func box(_ drawn: DrawnPixels, _ scheme: ColorScheme) throws -> CGRect {
        let edge = try DrawnPixels.resolved(KozmosColors.semanticsBorderSubtle, in: scheme)
        let line = CGRect(x: 200, y: 0, width: 1, height: Self.window.height)
        let found = try XCTUnwrap(drawn.boundingBox(in: line, where: DrawnPixels.matches(edge, tolerance: 2)), "no edge drawn")
        return CGRect(x: 16, y: found.minY, width: Self.window.width - 32, height: found.height)
    }

    private static func mix(_ over: Pixel, _ under: Pixel, _ part: Double) -> [Double] {
        [(over.r, under.r), (over.g, under.g), (over.b, under.b)].map { Double($0) * part + Double($1) * (1 - part) }
    }

    private static func levels(_ p: Pixel) -> [Double] { [Double(p.r), Double(p.g), Double(p.b)] }

    private static func contrast(_ a: [Double], _ b: [Double]) -> Double {
        func luminance(_ p: [Double]) -> Double {
            let c = p.map { v -> Double in
                let s = v / 255
                return s <= 0.04045 ? s / 12.92 : pow((s + 0.055) / 1.055, 2.4)
            }
            return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
        }
        let (x, y) = (luminance(a), luminance(b))
        return (max(x, y) + 0.05) / (min(x, y) + 0.05)
    }

    // MARK: - The tint

    /// At the top edge 35 % of the emotion's surface, half way 17.5 %, and
    /// where the title's area ends the dialog's own surface, light and dark,
    /// from one side of the dialog to the other.
    @MainActor func testTheTintIs35PercentAtTheTopAndGoneWhereTheTitleEnds() throws {
        for scheme in [ColorScheme.light, .dark] {
            let ground = try DrawnPixels.resolved(KozmosColors.semanticsSurface0, in: scheme)
            for tone in Self.tones {
                for (description, area) in [("It goes." as String?, 52.0), (nil, 60.0)] {
                    let drawn = try draw(dialog(tone, description: description), scheme)
                    let box = try box(drawn, scheme), tint = try DrawnPixels.resolved(Self.surface(tone), in: scheme)
                    let name = "\(tone), \(scheme), \(description == nil ? "no description" : "described")"
                    // The title: 28 tall under the edge's 1 and the 16 of padding.
                    // Between the title and the close, clear of both.
                    for (part, strength) in [(0.0, 0.35), (0.5, 0.175), (1.0, 0), (1.15, 0)] {
                        let p = drawn.pixel(at: CGPoint(x: 200, y: box.minY + 1.2 + area * part))
                        for (drawnLevel, wanted) in zip(Self.levels(p), Self.mix(tint, ground, strength)) {
                            XCTAssertEqual(drawnLevel, wanted, accuracy: 3, "\(name): \(part) of the way down is \(p)")
                        }
                    }
                    // The same at both sides, inside the corners.
                    let y = box.minY + 26
                    let sides = [box.minX + 3, box.maxX - 3].map { drawn.pixel(at: CGPoint(x: $0, y: y)) }
                    let middle = drawn.pixel(at: CGPoint(x: 200, y: y))
                    for side in sides {
                        for (a, b) in zip(Self.levels(side), Self.levels(middle)) {
                            XCTAssertEqual(a, b, accuracy: 2, "\(name): the tint does not reach the side")
                        }
                    }
                }
            }
        }
    }

    /// A title of several lines has the tint behind all of them, and none
    /// under the description.
    @MainActor func testATitleOfTwoLinesHasTheTintBehindBoth() throws {
        let long = dialog(.critical, title: "Delete the map of the whole campus and its places?")
        let drawn = try draw(long), ground = try DrawnPixels.resolved(KozmosColors.semanticsSurface0, in: .light)
        let box = try box(drawn, .light)
        let isGround = DrawnPixels.matches(ground, tolerance: 0)
        // Down the padding, clear of every word.
        let tinted = stride(from: box.minY + 26, to: box.maxY - 26, by: 0.5).filter { y in
            let p = drawn.pixel(at: CGPoint(x: box.minX + 8, y: y))
            return !isGround(p.r, p.g, p.b, p.a)
        }
        let end = try XCTUnwrap(tinted.last, "no tint")
        let reach: CGFloat = end - box.minY
        // Two lines or more: under a title of one it is gone by 53.
        XCTAssertGreaterThan(reach, 62, "the tint stops behind the first line")
        // The edge 1, the padding 16, three lines of 24, 4 under them and 8 to the description.
        let titleArea: CGFloat = 101
        XCTAssertLessThan(reach, titleArea, "the tint runs on under the description")
    }

    /// The title, the mark and the close read at 4.5 to 1 or more on the
    /// tint's strongest colour, its first row.
    @MainActor func testTheTitleTheMarkAndTheCloseReadOnTheStrongestTint() throws {
        for scheme in [ColorScheme.light, .dark] {
            let title = try DrawnPixels.resolved(KozmosInk.default, in: scheme)
            let close = try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground400, in: scheme)
            for tone in Self.tones {
                let drawn = try draw(dialog(tone), scheme), box = try box(drawn, scheme)
                let strongest = Self.levels(drawn.pixel(at: CGPoint(x: 200, y: box.minY + 1.2)))
                let mark = try DrawnPixels.resolved(Self.ink(tone), in: scheme)
                for (part, ink) in [("title", title), ("mark", mark), ("close", close)] {
                    let ratio = Self.contrast(Self.levels(ink), strongest)
                    XCTAssertGreaterThanOrEqual(ratio, 4.5, "the \(part) on \(tone), \(scheme)")
                }
                // The close is drawn in that grey, so the ratio is its own.
                let corner = CGRect(x: box.maxX - 52, y: box.minY + 8, width: 44, height: 44)
                XCTAssertNotNil(drawn.boundingBox(in: corner, where: DrawnPixels.matches(close, tolerance: 12)),
                                "the close is not drawn in foreground 400: \(tone), \(scheme)")
            }
        }
    }

    // MARK: - The mark

    /// 20 wide at the contents' edge, level with the title's first line, the
    /// words 8 after it; mirrored right to left, with the close.
    @MainActor func testTheMarkStandsBeforeTheTitleOnItsFirstLine() throws {
        let title = try DrawnPixels.resolved(KozmosInk.default, in: .light)
        for tone in Self.tones {
            let ink = try DrawnPixels.resolved(Self.ink(tone), in: .light)
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let rtl = direction == .rightToLeft, name = "\(tone), \(direction)"
                let drawn = try draw(dialog(tone, title: "HEH HEH HEH HEH HEH HEH HEH HEH HEH"), .light, direction)
                let box = try box(drawn, .light)
                let slot = CGRect(x: rtl ? box.maxX - 17 - 20 : box.minX + 17, y: box.minY + 12, width: 20, height: 38)
                let mark = try XCTUnwrap(drawn.boundingBox(in: slot, where: DrawnPixels.matches(ink, tolerance: 30)), "\(name): no mark")
                XCTAssertGreaterThan(mark.width, 13, "\(name): \(mark)")
                let lines = drawn.bands(where: DrawnPixels.matches(title, tolerance: 30))
                let first = try XCTUnwrap(lines.first, "\(name): no title")
                XCTAssertGreaterThan(lines.count, 1, "\(name): the title did not wrap, so this proves nothing")
                XCTAssertEqual(mark.midY, first.midY, accuracy: 1.5, "\(name): the mark is not level with the first line")
                for line in lines.prefix(2) {
                    let gap = rtl ? slot.minX - line.maxX : line.minX - slot.maxX
                    XCTAssertEqual(gap, 8, accuracy: rtl ? 12 : 2, "\(name): the words are \(gap) from the mark: \(line)")
                }
            }
        }
    }

    /// The description keeps the contents' edge, under the mark, 8 below the
    /// title, where a dialog with no tone has it.
    @MainActor func testTheDescriptionStandsWhereAPlainDialogsDoes() throws {
        let muted = try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground400, in: .light)
        func words(_ tone: KozmosDialogTone) throws -> CGRect {
            let drawn = try draw(dialog(tone)), box = try box(drawn, .light)
            let under = CGRect(x: box.minX, y: box.minY + 53, width: 200, height: 30)
            return try XCTUnwrap(drawn.boundingBox(in: under, where: DrawnPixels.matches(muted, tolerance: 40)), "no description")
        }
        let plain = try words(.default)
        for tone in Self.tones { XCTAssertEqual(try words(tone), plain, "\(tone)") }
    }

    /// The description runs from edge to edge under the title and its close, as
    /// the web's and Android's do; the title alone keeps clear of the close. It
    /// stopped 12 before the close, and broke a line early.
    @MainActor func testTheDescriptionRunsUnderTheClose() throws {
        let muted = DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground400, in: .light), tolerance: 40)
        let ink = DrawnPixels.matches(try DrawnPixels.resolved(KozmosInk.default, in: .light), tolerance: 40)
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            for tone in [KozmosDialogTone.default, .critical] {
                let drawn = try draw(dialog(tone, title: "HEH HEH HEH HEH HEH HEH", description: "i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i i"),
                                     .light, direction)
                let box = try box(drawn, .light), rtl = direction == .rightToLeft, name = "\(tone), \(direction)"
                func toEnd(_ r: CGRect) -> CGFloat { rtl ? r.minX - box.minX : box.maxX - r.maxX }
                let title = try XCTUnwrap(drawn.boundingBox(in: box.insetBy(dx: 4, dy: 4), where: ink), "\(name): no title")
                let under = CGRect(x: box.minX + 4, y: title.maxY + 6, width: box.width - 8, height: 40)
                let words = try XCTUnwrap(drawn.boundingBox(in: under, where: muted), "\(name): no description")
                // Within a word, 4 and its space 4, of the contents' edge.
                XCTAssertEqual(toEnd(words), 17, accuracy: 9, "\(name): the description ends \(toEnd(words)) from the edge")
                XCTAssertGreaterThanOrEqual(toEnd(title), 8 + 44 + 12, "\(name): the title runs under the close")
            }
        }
    }

    /// Under media there is no tint: the mark and the word say it.
    @MainActor func testUnderMediaThereIsNoTint() throws {
        let ground = DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.semanticsSurface0, in: .light), tolerance: 0)
        let ink = DrawnPixels.matches(try DrawnPixels.resolved(Self.ink(.critical), in: .light), tolerance: 30)
        for bleeds in [false, true] {
            let drawn = try draw(dialog(.critical).media(bleeds: bleeds) { Color.blue.frame(height: 60) })
            let box = try box(drawn, .light)
            // Down the end padding from under the media: the surface alone.
            for y in stride(from: box.minY + 80, to: box.maxY - 26, by: 1) {
                let p = drawn.pixel(at: CGPoint(x: box.maxX - 6, y: y))
                XCTAssertTrue(ground(p.r, p.g, p.b, p.a), "a tint at \(y - box.minY), bleeds \(bleeds): \(p)")
            }
            XCTAssertNotNil(drawn.boundingBox(in: CGRect(x: box.minX + 17, y: box.minY + 60, width: 20, height: 70), where: ink),
                            "no mark under media, bleeds \(bleeds)")
        }
    }

    // MARK: - No tone

    /// A dialog given no tone, or the default one, is the plain dialog: its
    /// title at the contents' edge on its own surface.
    @MainActor func testNoToneDrawsThePlainDialog() throws {
        for scheme in [ColorScheme.light, .dark] {
            let old = KozmosDialog(isPresented: .constant(true), title: "Map?", description: "It goes.", primaryActionTitle: "Go",
                                   onPrimaryAction: {}, dismissible: true)
            let drawn = try draw(old, scheme)
            XCTAssertLessThanOrEqual(try XCTUnwrap(try draw(dialog(.default), scheme).largestDifference(from: drawn)), 1, "\(scheme)")
            XCTAssertLessThanOrEqual(try XCTUnwrap(try draw(dialog(.default, toneLabel: "Warning"), scheme).largestDifference(from: drawn)), 1,
                                     "a word with no tone, \(scheme)")
            let box = try box(drawn, scheme), ground = try DrawnPixels.resolved(KozmosColors.semanticsSurface0, in: scheme)
            let p = drawn.pixel(at: CGPoint(x: 200, y: box.minY + 1.2))
            XCTAssertTrue(DrawnPixels.matches(ground, tolerance: 0)(p.r, p.g, p.b, p.a), "\(scheme): \(p)")
            // The words start where the mark would, 17 in, and there is none.
            let title = DrawnPixels.matches(try DrawnPixels.resolved(KozmosInk.default, in: scheme), tolerance: 60)
            let words = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: box.minX + 2, y: box.minY + 16, width: 180, height: 30), where: title))
            XCTAssertEqual(words.minX, box.minX + 17, accuracy: 2.5, "\(scheme): the title moved: \(words)")
        }
    }

    // MARK: - The first button

    /// The first button is red only where the app asks for it, whatever the
    /// tone: a critical dialog's is the brand's until then, as the web's is.
    /// Read inside its end edge, clear of its words.
    @MainActor func testTheFirstButtonIsRedOnlyWhenAsked() throws {
        for scheme in [ColorScheme.light, .dark] {
            let brand = try DrawnPixels.resolved(KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle, in: scheme)
            let danger = try DrawnPixels.resolved(KozmosColors.componentsPrimaryButtonsDangerButtonBackgroundIdle, in: scheme)
            for (tone, variant, fill) in [(KozmosDialogTone.critical, KozmosButtonVariant.default, brand), (.critical, .destructive, danger),
                                          (.default, .default, brand), (.default, .destructive, danger)] {
                let drawn = try draw(KozmosDialog(isPresented: .constant(true), title: "Map?", description: "It goes.", primaryActionTitle: "Go",
                                                  secondaryActionTitle: "Stay", onPrimaryAction: {}, onSecondaryAction: {}, tone: tone,
                                                  primaryActionVariant: variant), scheme)
                let box = try box(drawn, scheme), p = drawn.pixel(at: CGPoint(x: box.maxX - 17 - 8, y: box.maxY - 17 - 22))
                XCTAssertTrue(DrawnPixels.matches(fill, tolerance: 1)(p.r, p.g, p.b, p.a), "\(tone), \(variant), \(scheme): \(p), not \(fill)")
            }
            // The one beside it is the outline button it was, on the dialog.
            XCTAssertLessThanOrEqual(try XCTUnwrap(try draw(dialog(.critical), scheme).largestDifference(
                from: draw(KozmosDialog(isPresented: .constant(true), title: "Map?", description: "It goes.", primaryActionTitle: "Go",
                                        onPrimaryAction: {}, tone: .critical, primaryActionVariant: .default), scheme))), 1, "an old call moved, \(scheme)")
        }
    }

    // MARK: - VoiceOver

    #if os(iOS)
    /// "Warning, Map?": the status in words before the title, the app's own
    /// when it gives one; the mark is no element. With no tone, the title.
    @MainActor func testTheStatusIsHeardBeforeTheTitle() async throws {
        for (tone, label, heard) in [(KozmosDialogTone.warning, nil, "Warning, Map?"), (.critical, nil, "Critical, Map?"),
                                     (.success, nil, "Success, Map?"), (.info, nil, "Information, Map?"),
                                     (.critical, "Kritik", "Kritik, Map?"), (.default, nil, "Map?"),
                                     (.default, "Warning", "Map?")] as [(KozmosDialogTone, String?, String)] {
            try await inspectAccessibility(dialog(tone, toneLabel: label)) { window in
                let labels = self.accessibilityElements(window).compactMap(\.accessibilityLabel)
                XCTAssertEqual(labels.filter { $0.contains("Map?") }, [heard], "\(tone): \(labels)")
                XCTAssertEqual(labels.count, 4, "\(tone): the title, the description, the close and the action alone: \(labels)")
            }
        }
    }
    #endif
}
