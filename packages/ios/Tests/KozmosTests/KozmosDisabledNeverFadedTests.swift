import Foundation
import XCTest

/// What is disabled is drawn in the disabled greys and never faded (decision
/// 301). `KozmosControlsTableTests` reads each part of the shared table from a
/// drawing; this reads the sources, so a part the table does not have yet
/// cannot fade itself unseen.
final class KozmosDisabledNeverFadedTests: XCTestCase {
    /// The one place that says how a disabled part looks.
    private static let rule = "Utilities/KozmosDisabledLook.swift"

    /// What stays faded, and why: once each.
    private static let fadeKept = [
        "Components/SearchBar/SearchBar.swift: .opacity(clearTakesTap ? 1 : 0.5)": "the clear's own ruling, decision 267",
        "Components/ImageCropper/ImageCropper.swift: .opacity(isEnabled ? 1 : 0.5)": "the photo being cropped: a picture has no grey of ours"
    ]

    func testNoPartFadesItselfWhenDisabled() throws {
        var fading: [String] = []
        let files = try Self.sources()
        XCTAssertGreaterThan(files.count, 200, "the package's sources")
        for (file, text) in files where file != Self.rule {
            for argument in Self.arguments(of: ".opacity(", in: text) where Self.readsDisabled(argument) {
                fading.append("\(file): .opacity(\(argument))")
            }
        }
        XCTAssertEqual(fading.sorted(), Self.fadeKept.keys.sorted(), "a disabled part takes its colours from KozmosDisabledLook, and a picture in one its dimming")
    }

    /// SwiftUI's plain style draws a disabled button's label at half by
    /// itself, over whatever greys the part has picked (F2).
    func testNoPartIsDrawnInThePlainStyle() throws {
        var plain: [String] = []
        for (file, text) in try Self.sources() {
            for style in ["buttonStyle(.plain)", "PlainButtonStyle()"] where text.contains(style) { plain.append("\(file): \(style)") }
        }
        XCTAssertEqual(plain.sorted(), [], "KozmosPlainPressButtonStyle has the same press and fades nothing")
    }

    /// Every part reads the rule, so it is changed in one place.
    func testOnlyTheRuleNamesTheDisabledColours() throws {
        let named = try Self.sources().filter { file, text in
            file != Self.rule && (text.contains("semanticsDisabledFill") || text.contains("semanticsDisabledForeground"))
        }
        XCTAssertEqual(named.map(\.file).sorted(), [])
        let rule = try XCTUnwrap(try Self.sources().first { $0.file == Self.rule }, "\(Self.rule) is not there").text
        for role in ["semanticsDisabledFill", "semanticsDisabledForeground", "semanticsBorderSubtle"] {
            XCTAssertTrue(rule.contains("KozmosColors.\(role)"), "the rule names \(role), so it follows the role")
        }
    }

    // MARK: - Reading the sources

    /// Every Swift file of the package but the generated colours, its comments
    /// taken out.
    private static func sources() throws -> [(file: String, text: String)] {
        let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
            .appendingPathComponent("Sources").standardizedFileURL
        guard let found = FileManager.default.enumerator(at: root, includingPropertiesForKeys: nil) else {
            throw XCTSkip("the sources are in a checkout of the repository only")
        }
        let files = found.compactMap { $0 as? URL }.filter { $0.pathExtension == "swift" && $0.lastPathComponent != "KozmosColors.swift" }
        if files.isEmpty { throw XCTSkip("the sources are in a checkout of the repository only") }
        return try files.map { url in
            let path = url.standardizedFileURL.path
            let text = try String(contentsOf: url, encoding: .utf8).split(separator: "\n", omittingEmptySubsequences: false)
                .map { line in line.range(of: "//").map { String(line[..<$0.lowerBound]) } ?? String(line) }
                .joined(separator: "\n")
            return (String(path.dropFirst(root.path.count + 1)), text)
        }
    }

    /// What is between the brackets of each `call` in `text`.
    private static func arguments(of call: String, in text: String) -> [String] {
        text.components(separatedBy: call).dropFirst().map { rest in
            var depth = 1
            var argument = ""
            for character in rest {
                if character == "(" { depth += 1 } else if character == ")" { depth -= 1 }
                if depth == 0 { break }
                argument.append(character)
            }
            return argument
        }
    }

    private static func readsDisabled(_ argument: String) -> Bool {
        ["nabled", "isabled", "dimmed", "available", "clearTakesTap"].contains { argument.contains($0) }
    }
}
