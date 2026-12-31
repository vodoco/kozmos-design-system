#if os(iOS)
import SwiftUI
import XCTest

@testable import Kozmos

/// GAP-425: the files an app gives FileUpload to hold or to start with, and
/// more of its words, a description, a second line in the drop area and its
/// list's name. As Compose's `KozmosFileUploadOptionsTest`.
final class KozmosFileUploadOptionsTests: XCTestCase {
    private final class App: ObservableObject {
        @Published var files: [KozmosFileUploadFile] = []
        var told: [[URL]] = []
    }

    private struct Host<Part: View>: View {
        @ObservedObject var app: App
        @ViewBuilder let part: (App) -> Part
        var body: some View { part(app).frame(maxHeight: .infinity, alignment: .top) }
    }

    private func url(_ name: String) -> URL { URL(string: "https://files.example.com/\(name)")! }
    private func known(_ name: String) -> KozmosFileUploadFile { KozmosFileUploadFile(url: url(name), name: name, size: 1024) }
    private func settle() async throws { try await Task.sleep(nanoseconds: 200_000_000) }

    @MainActor private func names(_ window: UIWindow) -> [String] {
        accessibilityElements(window).compactMap(\.accessibilityLabel)
    }

    @MainActor private func remove(_ name: String, in window: UIWindow) async throws {
        XCTAssertTrue(try accessibilityElement(named: "Remove file: \(name)", in: window).accessibilityActivate())
        try await settle()
    }

    @MainActor func testADescriptionIsBetweenTheLabelAndThePart() async throws {
        for variant in KozmosFileUploadVariant.allCases {
            func top(_ description: String?) async throws -> (names: [String], trigger: CGFloat) {
                var found: (names: [String], trigger: CGFloat) = ([], 0)
                let part = KozmosFileUpload(browseLabel: "Add", variant: variant, label: "Plans", status: .error, description: description)
                try await inspectAccessibility(part.frame(maxHeight: .infinity, alignment: .top)) { window in
                    found = (names(window), try accessibilityElement(named: "Add: Plans", in: window).accessibilityFrame.minY)
                }
                return found
            }
            let without = try await top(nil), with = try await top("One for each floor.")
            XCTAssertEqual(with.names, ["Plans", "One for each floor.", "Add: Plans"])
            XCTAssertEqual(with.trigger - without.trigger, 26, accuracy: 0.7, "\(variant)")
        }
    }

    @MainActor func testTheDropAreasSecondLineIsTheAppsWordsElseTheLimit() async throws {
        let size: Int64 = 2_097_152
        func drawn(_ part: KozmosFileUpload) -> [String] { DrawnTexts.read(part).map(\.words) }
        XCTAssertEqual(drawn(KozmosFileUpload(maxSize: size)), ["Tap to upload file"], "a limit is not written unless asked, as it was")
        XCTAssertEqual(drawn(KozmosFileUpload(maxSizeLabel: KozmosFileUpload.defaultMaxSizeLabel, maxSize: size)), ["Tap to upload file", "Max 2.0 MB"])
        XCTAssertEqual(drawn(KozmosFileUpload(maxSizeLabel: { "Höchstens \($0)" }, maxSize: size)), ["Tap to upload file", "Höchstens 2.0 MB"])
        for none in [nil, 0] as [Int64?] {
            XCTAssertEqual(drawn(KozmosFileUpload(maxSizeLabel: KozmosFileUpload.defaultMaxSizeLabel, maxSize: none)), ["Tap to upload file"], "no limit, no line")
        }
        XCTAssertEqual(drawn(KozmosFileUpload(maxSizeLabel: KozmosFileUpload.defaultMaxSizeLabel, maxSize: size, emptyDescription: "PDF")),
                       ["Tap to upload file", "PDF"], "the app's words win")
        XCTAssertEqual(drawn(KozmosFileUpload(variant: .button, emptyDescription: "PDF")), ["Choose file"], "the button has no room for one")
        try await inspectAccessibility(KozmosFileUpload(emptyDescription: "PDF")) { window in
            XCTAssertEqual(names(window), ["Tap to upload file"], "drawn and not said, as React's")
        }
    }

    /// GAP-579: the line is drawn in the button, whose name hides it, so
    /// VoiceOver hears it after the name; the button variant draws none.
    @MainActor func testTheDropAreaSaysItsSecondLine() async throws {
        func hint(_ part: KozmosFileUpload) async throws -> String? {
            var said: String?
            try await inspectAccessibility(part.frame(maxHeight: .infinity, alignment: .top)) { window in
                said = try accessibilityElement(named: "Add", in: window).accessibilityHint
            }
            return said
        }
        let limit = try await hint(KozmosFileUpload(browseLabel: "Add", maxSizeLabel: KozmosFileUpload.defaultMaxSizeLabel, maxSize: 2_097_152))
        XCTAssertEqual(limit, "Max 2.0 MB")
        let button = try await hint(KozmosFileUpload(browseLabel: "Add", variant: .button, emptyDescription: "PDF"))
        XCTAssertEqual(button ?? "", "", "the button draws no line")
    }

    /// React's hint class: 4 under the words, 12 on a 20 line, muted; the
    /// disabled grey, disabled.
    @MainActor func testTheSecondLineIsDrawnAsReacts() async throws {
        let texts = DrawnTexts.read(KozmosFileUpload(emptyDescription: "PDF or PNG"), width: 328)
        XCTAssertEqual(texts.map(\.words), ["Tap to upload file", "PDF or PNG"])
        XCTAssertEqual(texts[1].baselines[0] - texts[0].baselines[0], 23.4, accuracy: 1, "lines of 20, 4 apart")
        for scheme in [ColorScheme.light, .dark] {
            for disabled in [false, true] {
                let ink = try rgb(disabled ? KozmosDisabledLook.ink : KozmosColors.primitivesColorsForeground400, scheme)
                let drawn = try await RenderedPixels.render(
                    KozmosFileUpload(browseLabel: " ", emptyDescription: "PDF or PNG").disabled(disabled).frame(maxHeight: .infinity, alignment: .top)
                        .background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme),
                    size: CGSize(width: 328, height: 160))
                let found = drawn.count(in: CGRect(x: 100, y: 84, width: 128, height: 40)) { near($0, $1, $2, ink, 6) }
                XCTAssertGreaterThan(found, 20, "\(scheme), disabled \(disabled)")
            }
        }
    }

    /// Named and sized as the app knows them; else by the address, and the file.
    @MainActor func testTheFilesItStartsWithAreShownAsTheAppKnowsThem() async throws {
        let held = FileManager.default.temporaryDirectory.appendingPathComponent("First-\(UUID().uuidString).pdf")
        try Data(count: 3072).write(to: held)
        defer { try? FileManager.default.removeItem(at: held) }
        let part = KozmosFileUpload(multiple: true, defaultFiles: [
            KozmosFileUploadFile(url: url("1742"), name: "Ground.pdf", size: 2048), KozmosFileUploadFile(url: held), KozmosFileUploadFile(url: url("site.pdf")),
        ])
        try await inspectAccessibility(part.frame(maxHeight: .infinity, alignment: .top)) { window in
            @MainActor func said() -> [String] {
                accessibilityElements(window).compactMap(\.accessibilityLabel).filter { !$0.hasPrefix("Remove") }
            }
            // A held file's own size is read off the main thread, and drawn as it comes.
            for _ in 0..<100 where !said().contains("3.0 KB") { try await Task.sleep(nanoseconds: 50_000_000) }
            XCTAssertEqual(said(), ["Tap to upload file", "Ground.pdf", "2.0 KB", held.lastPathComponent, "3.0 KB", "site.pdf"])
            _ = try accessibilityElement(named: "Remove file: Ground.pdf", in: window)
        }
        var told: [[URL]] = []
        try await inspectAccessibility(KozmosFileUpload(onFilesChange: { told.append($0) }, multiple: true, defaultFiles: [known("a.pdf"), known("b.pdf")])) { window in
            try await remove("a.pdf", in: window)
            XCTAssertFalse(names(window).contains("a.pdf"), "then they are the visitor's")
            XCTAssertTrue(names(window).contains("b.pdf"))
            XCTAssertEqual(told, [[url("b.pdf")]])
        }
    }

    /// What the app holds is shown, and nothing else: a pick and a removal
    /// are told, as React's `value`.
    @MainActor func testTheAppsFilesAreShownAndChangesAreItsToMake() async throws {
        let app = App()
        app.files = [known("old.pdf")]
        func part(_ app: App) -> KozmosFileUpload {
            KozmosFileUpload(onFilesChange: { app.told.append($0) }, value: app.files, defaultFiles: [known("not.pdf")])
        }
        try await inspectAccessibility(Host(app: app) { part($0) }) { window in
            @MainActor func held() -> [String] { names(window).filter { $0.hasSuffix(".pdf") && !$0.hasPrefix("Remove") } }
            XCTAssertEqual(held(), ["old.pdf"], "not the ones to start with")
            try await remove("old.pdf", in: window)
            XCTAssertEqual(app.told, [[]])
            XCTAssertEqual(held(), ["old.pdf"], "until the app takes it")
            // The system's picker opens in no test host: its answer is given to the part.
            part(app).receive([url("new.pdf")])
            XCTAssertEqual(app.told.last, [url("new.pdf")])
            app.files = [known("new.pdf")]
            try await settle()
            XCTAssertEqual(held(), ["new.pdf"])
            app.files = []
            try await settle()
            XCTAssertEqual(held(), [], "none held is none shown")
        }
    }

    @MainActor func testTheListTakesAName() async throws {
        func named(_ label: String?) async throws -> [NSObject] {
            var found: [NSObject] = []
            try await inspectAccessibility(KozmosFileUpload(defaultFiles: [known("a.pdf")], listLabel: label)) { window in
                found = accessibilityNodes(window).filter { $0.accessibilityLabel == "Selected files" }
                if let list = found.first {
                    XCTAssertFalse(list.isAccessibilityElement, "its files are still read each")
                    XCTAssertEqual(accessibilityElements(list).compactMap(\.accessibilityLabel), ["a.pdf", "1.0 KB", "Remove file: a.pdf"])
                }
            }
            return found
        }
        let given = try await named("Selected files"), none = try await named(nil)
        XCTAssertEqual(given.count, 1)
        XCTAssertEqual(none.count, 0, "no name of Kozmos's own, as it was")
    }

    /// A lone trailing closure is still the file picked, and two are the calls they were.
    func testACallThatWasIsTheCallItWas() {
        let picked = KozmosFileUpload { _ in }
        XCTAssertNotNil(picked.onFileSelected)
        XCTAssertNil(picked.onFileRemoved)
        XCTAssertNil(picked.onFilesChange)
        XCTAssertNil(picked.maxSizeLabel)
        XCTAssertNil(picked.value)
    }

    private func near(_ r: UInt8, _ g: UInt8, _ b: UInt8, _ colour: (UInt8, UInt8, UInt8), _ tolerance: Int) -> Bool {
        abs(Int(r) - Int(colour.0)) <= tolerance && abs(Int(g) - Int(colour.1)) <= tolerance && abs(Int(b) - Int(colour.2)) <= tolerance
    }

    @MainActor private func rgb(_ colour: Color, _ scheme: ColorScheme) throws -> (UInt8, UInt8, UInt8) {
        let drawn = try DrawnPixels.draw(Rectangle().fill(colour).frame(width: 4, height: 4).environment(\.colorScheme, scheme))
        let pixel = drawn.pixel(at: CGPoint(x: 2, y: 2))
        return (pixel.r, pixel.g, pixel.b)
    }
}
#endif
