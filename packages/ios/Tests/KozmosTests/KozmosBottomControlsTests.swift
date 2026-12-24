import SwiftUI
import XCTest
#if os(macOS)
import AppKit
#endif
@testable import Kozmos

final class KozmosBottomControlsTests: XCTestCase {
    func testNarrowCornersWrapWithoutOverlapAndMirror() {
        for rtl in [false, true] {
            let frames = KozmosBottomControlsLayout.frames(
                width: 328, start: CGSize(width: 220, height: 44),
                end: CGSize(width: 144, height: 160), gap: 16, rtl: rtl
            )
            XCTAssertFalse(frames[0].intersects(frames[1]))
            XCTAssertEqual(frames[1].minY, 60)
            XCTAssertEqual(frames[0].minX, rtl ? 108 : 0)
            XCTAssertEqual(frames[1].minX, rtl ? 0 : 184)
        }
    }

    func testWideCornersShareARowAtTheirBottomEdges() {
        let frames = KozmosBottomControlsLayout.frames(
            width: 568, start: CGSize(width: 220, height: 44),
            end: CGSize(width: 144, height: 160), gap: 16, rtl: false
        )
        XCTAssertEqual(frames[0].maxY, frames[1].maxY)
        XCTAssertFalse(frames[0].intersects(frames[1]))
    }

    #if os(iOS)
    @MainActor func testWidePanelFitsScrollableContentAndKeepsBottomCornersAtMapEdges() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            for contentHeight in [CGFloat(100), CGFloat(1200)] {
                var frames: [String: CGRect] = [:]
                let view = KozmosAdaptiveMapShell(
                    panelPlacement: .start,
                    controlsBottomStart: { Self.probe("start", width: 100, height: 44) },
                    controlsBottomEnd: { Self.probe("end", width: 60, height: 140) },
                    map: { Color.clear },
                    panel: {
                        KozmosPanelScrollView {
                            Color.clear.frame(height: contentHeight)
                        }.background(GeometryReader { p in
                            Color.clear.preference(key: Frames.self, value: ["panel": p.frame(in: .global)])
                        })
                    }
                ).frame(width: 1000, height: 600)
                    .environment(\.horizontalSizeClass, .regular)
                    .environment(\.layoutDirection, direction)
                    .onPreferenceChange(Frames.self) { frames = $0 }
                let window = TestWindow(frame: CGRect(x: 0, y: 0, width: 1000, height: 600))
                window.rootViewController = UIHostingController(rootView: view)
                window.makeKeyAndVisible()
                defer { window.isHidden = true }
                try await Task.sleep(nanoseconds: 500_000_000)
                let panel = try XCTUnwrap(frames["panel"])
                let start = try XCTUnwrap(frames["start"])
                let end = try XCTUnwrap(frames["end"])
                // This probe is the content scroll view, below the shell's
                // 16-point top inset (the shell itself still starts at 16),
                // and laid out above the 16 it leaves below the content
                // (GAP-085), which a long list scrolls under.
                XCTAssertEqual(panel.minY, 32, accuracy: 1)
                XCTAssertEqual(panel.height, min(contentHeight, 380), accuracy: 1)
                XCTAssertFalse(panel.intersects(start))
                XCTAssertEqual(direction == .leftToRight ? start.minX : 1000 - start.maxX, 16, accuracy: 1)
                XCTAssertEqual(start.maxY, 584, accuracy: 1)
                XCTAssertEqual(end.maxY, 584, accuracy: 1)
            }
        }
    }

    // The controls take the attribution's room (decision 296): over a sheet at its largest detent,
    // which leaves the attribution's 64 and 16 around it, a control of 44 is drawn and read, over
    // the attribution. One too tall for that room is not (GAP-548 says what one does with none).
    @MainActor func testControlsShowOverAttributionWhileTheyHaveRoomAboveTheSheet() async throws {
      let old = try XCTUnwrap(setAutomation(1))
      defer { _ = setAutomation(old) }
      for (detent, tall, shown) in [
        (KozmosMapPanelDetent.collapsed, CGFloat(44), true), (.large, 44, true), (.collapsed, 100, true), (.large, 100, false),
      ] {
        let view = KozmosAdaptiveMapShell(
            panelDetent: .constant(detent),
            attribution: AnyView(Self.probe("credits", width: 280, height: 64)),
            map: { Color.clear }, mapStatusContent: { EmptyView() },
            controls: { Button("Map information") {}.frame(height: tall) },
            topBar: { EmptyView() }, panel: { Text("Details") }
        ).frame(width: 390, height: 720).environment(\.horizontalSizeClass, .compact)
        let window = TestWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 720))
        window.rootViewController = UIHostingController(rootView: view)
        window.makeKeyAndVisible()
        try await Task.sleep(nanoseconds: 350_000_000)
        XCTAssertEqual(elements(in: window).contains { $0.accessibilityLabel == "Map information" }, shown, "\(detent), \(tall) tall")
        window.isHidden = true
      }
    }

    // GAP-135: an opened direction card and the sheet can leave the attribution less room than
    // it needs. It is never clipped into a scroll region. On a phone the logo never gives way to
    // the credits (decision 246, replacing decision 58's logo-first): the logo, with the credits
    // under it when the product turns them on, is whole or absent; credits drawn alone, with the
    // brand hidden, keep their full height. The sheet gives way to a logo alone that fits half the
    // band (560), and with less room than that it leaves (660). By default the credits are off.
    @MainActor func testSqueezedAttributionGivesWayWholeAndIsNeverClipped() async throws {
        let old = try XCTUnwrap(setAutomation(1))
        defer { _ = setAutomation(old) }
        for (barHeight, showCredits, showBrand, logoShown, creditsShown) in [
            (CGFloat(200), true, true, true, true), (CGFloat(560), true, true, false, false),
            (CGFloat(560), true, false, false, true),
            (CGFloat(560), false, true, true, false), (CGFloat(660), false, true, false, false),
        ] {
            let view = KozmosAdaptiveMapShell(
                panelDetent: .constant(.collapsed),
                attribution: AnyView(KozmosMapAttribution(
                    credits: [.init(id: "a", label: "Indoor contributors")],
                    showBrand: showBrand,
                    showCredits: showCredits
                )),
                map: { Color.clear }, mapStatusContent: { EmptyView() },
                controls: { EmptyView() },
                topBar: { Color.clear.frame(height: barHeight) },
                panel: { Text("Details").frame(height: 120) }
            ).frame(width: 390, height: 720).environment(\.horizontalSizeClass, .compact)
            let window = TestWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 720))
            window.rootViewController = UIHostingController(rootView: view)
            window.makeKeyAndVisible()
            defer { window.isHidden = true }
            try await Task.sleep(nanoseconds: 600_000_000)
            let state = "bar \(barHeight), credits \(showCredits), brand \(showBrand)"
            let labels = elements(in: window).compactMap(\.accessibilityLabel)
            XCTAssertEqual(labels.contains("Pointr"), logoShown, "\(state): \(labels)")
            // An in-process AX walk can't see SwiftUI ScrollView children on iOS 26.5
            // (KozmosMapAttributionTests): the credits are their native one-line viewport.
            let scrolls = scrollViews(in: window)
            let creditRow = scrolls.first {
                $0.bounds.height > 10 && $0.bounds.height < 60 && $0.contentSize.width > 0
                    && $0.contentSize.height <= $0.bounds.height + 1
            }
            XCTAssertEqual(creditRow != nil, creditsShown, "\(state): \(scrolls.map(\.frame))")
            let clipped = scrolls.filter { $0.bounds.height > 0 && $0.contentSize.height > $0.bounds.height + 1 }
            XCTAssertTrue(clipped.isEmpty, "\(state): clipped into \(clipped.map(\.frame))")
        }
    }

    // GAP-135's follow-up (decision 58, extended), since decision 296: two 120-point corners on a
    // phone meet the attribution, and stand over it at the bottom of the map, level with it, until
    // an opened direction card leaves them too little height. However tall the card grows, the
    // attribution never reaches into it. Credits drawn alone, with the brand hidden, keep their full
    // height, corners or none; the logo with the credits under it never drops the logo for them
    // (decision 246), and gives way whole, leaving the corners where they are.
    @MainActor func testCreditsAloneRestUnderTheCornersAndNeverReachTheTopBar() async throws {
        try await attributionUnderCorners(showBrand: false)
    }
    @MainActor func testTheLogoUnderTheCornersNeverGivesWayToTheCredits() async throws {
        try await attributionUnderCorners(showBrand: true)
    }
    @MainActor private func attributionUnderCorners(showBrand: Bool) async throws {
        let old = try XCTUnwrap(setAutomation(1))
        defer { _ = setAutomation(old) }
        var reached = Set<String>()
        for barHeight in stride(from: CGFloat(300), through: 600, by: 20) {
            var frames: [String: CGRect] = [:]
            let view = KozmosAdaptiveMapShell(
                panelDetent: .constant(.collapsed),
                attribution: AnyView(KozmosMapAttribution(
                    credits: [.init(id: "a", label: "Indoor contributors")],
                    showBrand: showBrand,
                    showCredits: true
                ).background(AttributionProbe())),
                controlsBottomStart: { Self.corner("Language") },
                controlsBottomEnd: { Self.corner("Floor") },
                map: { Color.clear }, mapStatusContent: { EmptyView() },
                controls: { EmptyView() },
                topBar: { Self.probe("bar", width: 358, height: barHeight) },
                panel: { Text("Details").frame(height: 120) }
            ).frame(width: 390, height: 720).environment(\.horizontalSizeClass, .compact)
                .onPreferenceChange(Frames.self) { frames = $0 }
            let window = TestWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 720))
            window.rootViewController = UIHostingController(rootView: view)
            window.makeKeyAndVisible()
            defer { window.isHidden = true }
            try await Task.sleep(nanoseconds: 600_000_000)
            let labels = elements(in: window).compactMap(\.accessibilityLabel)
            let logo = labels.contains("Pointr")
            let corners = labels.contains("Language") && labels.contains("Floor")
            let creditsShown = labels.contains("Indoor contributors") || scrollViews(in: window).contains {
                $0.bounds.height > 10 && $0.contentSize.width > 0 }
            if showBrand && !logo {
                // Given way whole, so nothing is drawn to measure: no credits without the
                // logo, and the corners stay.
                XCTAssertFalse(creditsShown, "the credits without the logo, bar \(barHeight): \(labels)")
                reached.insert("none \(corners ? "with corners" : "without corners")")
                continue
            }
            let attribution = try XCTUnwrap(AttributionProbe.drawn(in: frames), "bar \(barHeight): \(frames)")
            let bar = try XCTUnwrap(frames["bar"])
            let state = "bar \(barHeight): attribution \(attribution), top bar \(bar), \(labels)"
            XCTAssertFalse(attribution.intersects(bar), "the attribution reaches into the top bar, \(state)")
            XCTAssertTrue(creditsShown, "the credits never go, \(state)")
            if corners {
                for id in ["Language", "Floor"] {
                    XCTAssertEqual(try XCTUnwrap(frames[id]).maxY, attribution.maxY, accuracy: 1, "\(id) is not level with the attribution, \(state)")
                }
            }
            reached.insert("\(logo ? "logo" : "credits") \(corners ? "under corners" : "without corners")")
        }
        let expectations = showBrand ? ["logo under corners", "none with corners"]
            : ["credits under corners", "credits without corners"]
        for expected in expectations {
            XCTAssertTrue(reached.contains(expected), "the sweep reached \"\(expected)\": \(reached)")
        }
    }

    // And the logo comes back once it fits again: after the text grows and shrinks back, and
    // after the shell narrows and widens back with a brand of words that wraps in between. The
    // full height used to be measured only while the brand showed, so it stayed at its largest.
    // With the credits on, the logo gives way with them, whole (decision 246); with them off, the
    // phone's default, it gives way alone, drawing nothing, and still comes back.
    @MainActor func testTheLogoComesBackAfterATextAndAWidthRoundTrip() async throws {
        let old = try XCTUnwrap(setAutomation(1))
        defer { _ = setAutomation(old) }
        for (trip, showCredits) in [("text", true), ("width", true), ("width", false)] {
            func shell(_ size: DynamicTypeSize, width: CGFloat) -> some View {
                KozmosAdaptiveMapShell(
                    panelDetent: .constant(.collapsed),
                    attribution: AnyView(KozmosMapAttribution(
                        credits: [.init(id: "a", label: "Indoor contributors")],
                        brand: trip == "width" ? AnyView(Text(verbatim: "Pointr indoor maps partner")
                            .font(.system(size: 16)).accessibilityLabel(Text(verbatim: "Pointr"))) : nil,
                        showCredits: showCredits
                    ).background(AttributionProbe())),
                    map: { Color.clear }, mapStatusContent: { EmptyView() },
                    controls: { EmptyView() },
                    // Half the band under the card is what the panel leaves the attribution:
                    // 78 points with a 500-point card, 58 with a 540-point one, 33 with a
                    // 590-point one, which holds the brand of words on one line but not on two.
                    topBar: { Color.clear.frame(height: trip == "text" ? 500 : showCredits ? 540 : 590) },
                    panel: { Text("Details").frame(height: 120) }
                ).frame(width: width, height: 720)
                    .environment(\.horizontalSizeClass, .compact)
                    .environment(\.dynamicTypeSize, size)
            }
            let window = TestWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 720))
            let host = UIHostingController(rootView: shell(.large, width: 390))
            window.rootViewController = host
            window.makeKeyAndVisible()
            defer { window.isHidden = true }
            func logoShown() async throws -> Bool {
                try await Task.sleep(nanoseconds: 600_000_000)
                return elements(in: window).compactMap(\.accessibilityLabel).contains("Pointr")
            }
            let first = try await logoShown()
            XCTAssertTrue(first, "\(trip), credits \(showCredits): the logo shows at first")
            host.rootView = trip == "text" ? shell(.accessibility5, width: 390) : shell(.large, width: 200)
            let away = try await logoShown()
            XCTAssertFalse(away, "\(trip), credits \(showCredits): the logo gives way")
            host.rootView = shell(.large, width: 390)
            let back = try await logoShown()
            XCTAssertTrue(back, "\(trip), credits \(showCredits): the logo comes back when it fits again")
        }
    }

    // Decision 246, one rule on every platform: a phone is the shell's bottom-sheet layout. Beside
    // a side panel, a tablet's (a regular width class), the credits show by default, as on the
    // web, and with too little room the brand gives way first and the credits keep their full
    // height (decision 58). A landscape phone, in a compact width class, is the bottom-sheet
    // layout: the logo alone.
    @MainActor func testBesideASidePanelTheCreditsShowAndTheBrandGivesWayFirst() async throws {
        let old = try XCTUnwrap(setAutomation(1))
        defer { _ = setAutomation(old) }
        for (sizeClass, width, height, barHeight, logoShown, creditsShown) in [
            (UserInterfaceSizeClass.regular, CGFloat(1024), CGFloat(768), CGFloat(200), true, true),
            (.regular, 1024, 768, 600, false, true),
            (.compact, 844, 390, 40, true, false),
        ] {
            let view = KozmosAdaptiveMapShell(
                panelDetent: .constant(.collapsed),
                attribution: AnyView(KozmosMapAttribution(credits: [.init(id: "a", label: "Indoor contributors")])),
                map: { Color.clear }, mapStatusContent: { EmptyView() },
                controls: { EmptyView() },
                topBar: { Color.clear.frame(height: barHeight) },
                panel: { Text("Details").frame(height: 120) }
            ).frame(width: width, height: height).environment(\.horizontalSizeClass, sizeClass)
            let window = TestWindow(frame: CGRect(x: 0, y: 0, width: width, height: height))
            window.rootViewController = UIHostingController(rootView: view)
            window.makeKeyAndVisible()
            defer { window.isHidden = true }
            try await Task.sleep(nanoseconds: 600_000_000)
            let state = "\(sizeClass) \(width) × \(height), bar \(barHeight)"
            let labels = elements(in: window).compactMap(\.accessibilityLabel)
            XCTAssertEqual(labels.contains("Pointr"), logoShown, "\(state): \(labels)")
            let scrolls = scrollViews(in: window)
            let creditRow = scrolls.first {
                $0.bounds.height > 10 && $0.bounds.height < 60 && $0.contentSize.width > 0
                    && $0.contentSize.height <= $0.bounds.height + 1
            }
            XCTAssertEqual(creditRow != nil, creditsShown, "\(state): \(scrolls.map(\.frame))")
            let clipped = scrolls.filter { $0.bounds.height > 0 && $0.contentSize.height > $0.bounds.height + 1 }
            XCTAssertTrue(clipped.isEmpty, "\(state): clipped into \(clipped.map(\.frame))")
        }
    }

    /// Two 120 × 44 corner controls, as a phone's language and floor buttons.
    private static func corner(_ label: String) -> some View {
        probe(label, width: 120, height: 44)
            .accessibilityElement()
            .accessibilityLabel(Text(verbatim: label))
    }

    /// Reports the attribution's frame, telling the one drawn from the unseen
    /// copy the shell measures while the brand has given way.
    private struct AttributionProbe: View {
        @Environment(\.kozmosMapAttributionCompact) private var compact
        var body: some View {
            GeometryReader { p in
                Color.clear.preference(key: Frames.self, value: [compact ? "drawn" : "whole": p.frame(in: .global)])
            }
        }
        /// While the brand has given way the copy reports the whole attribution, and the one
        /// drawn reports itself; otherwise the one drawn is the whole.
        static func drawn(in frames: [String: CGRect]) -> CGRect? { frames["drawn"] ?? frames["whole"] }
    }

    @MainActor private func scrollViews(in view: UIView) -> [UIScrollView] {
        ((view as? UIScrollView).map { [$0] } ?? []) + view.subviews.flatMap { scrollViews(in: $0) }
    }

    @MainActor private func elements(in node: NSObject) -> [NSObject] {
        if node.accessibilityElementsHidden { return [] }
        if let view = node as? UIView, view.isHidden || view.alpha == 0 { return [] }
        if node.isAccessibilityElement { return [node] }
        let children: [NSObject]
        if let items = node.accessibilityElements as? [NSObject], !items.isEmpty { children = items }
        else if case let count = node.accessibilityElementCount(), count != NSNotFound, count > 0 {
            children = (0..<count).compactMap { node.accessibilityElement(at: $0) as? NSObject }
        } else if let view = node as? UIView { children = view.subviews }
        else { children = [] }
        return children.flatMap { elements(in: $0) }
    }

    // Activate the simulator accessibility tree, as the other hosted AX tests do.
    // This test-only hook is never linked into the library.
    private static let accessibility = dlopen("/usr/lib/libAccessibility.dylib", RTLD_NOW)
    private func setAutomation(_ on: Int32) -> Int32? {
        typealias Get = @convention(c) () -> Int32
        typealias Set = @convention(c) (Int32) -> Void
        guard let library = Self.accessibility,
              let get = dlsym(library, "_AXSAutomationEnabled"),
              let set = dlsym(library, "_AXSSetAutomationEnabled") else { return nil }
        let old = unsafeBitCast(get, to: Get.self)()
        unsafeBitCast(set, to: Set.self)(on)
        return old
    }

    @MainActor func testAttributionIsCenteredOnFullMapWithWidePanel() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            var frames: [String: CGRect] = [:]
            let view = KozmosAdaptiveMapShell(
                attribution: AnyView(Self.probe("credits", width: 280, height: 64)),
                map: { Color.clear }, panel: {
                    Color.clear.background(GeometryReader { p in
                        Color.clear.preference(key: Frames.self, value: ["panel": p.frame(in: .global)])
                    })
                }
            )
            .frame(width: 1000, height: 600)
            .environment(\.horizontalSizeClass, .regular)
            .environment(\.layoutDirection, direction)
            .onPreferenceChange(Frames.self) { frames = $0 }
            let window = TestWindow(frame: CGRect(x: 0, y: 0, width: 1000, height: 600))
            window.rootViewController = UIHostingController(rootView: view)
            window.makeKeyAndVisible()
            try await Task.sleep(nanoseconds: 350_000_000)
            let credit = try XCTUnwrap(frames["credits"])
            let panel = try XCTUnwrap(frames["panel"])
            XCTAssertFalse(credit.intersects(panel))
            XCTAssertEqual(credit.midX, 500, accuracy: 1)
            window.isHidden = true
        }
    }

    @MainActor func testAttributionCappedMediumSheetAllowsContentScrolling() async throws {
        var canScroll = false
        let view = KozmosAdaptiveMapShell(
            panelDetent: .constant(.medium),
            attribution: AnyView(Self.probe("credits", width: 280, height: 200)),
            map: { Color.clear }, panel: { ScrollProbe() }
        )
        .frame(width: 390, height: 390)
        .environment(\.horizontalSizeClass, .compact)
        .onPreferenceChange(ScrollEnabled.self) { canScroll = $0 }
        let window = TestWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 390))
        window.rootViewController = UIHostingController(rootView: view)
        window.makeKeyAndVisible()
        try await Task.sleep(nanoseconds: 350_000_000)
        defer { window.isHidden = true }
        XCTAssertTrue(canScroll, "A sheet at its attribution-imposed height limit must scroll")
    }

    private struct ScrollEnabled: PreferenceKey {
        static var defaultValue = false
        static func reduce(value: inout Bool, nextValue: () -> Bool) { value = nextValue() }
    }
    private struct ScrollProbe: View {
        @Environment(\.kozmosPanelScrollEnabled) var enabled
        var body: some View { Color.clear.preference(key: ScrollEnabled.self, value: enabled) }
    }

    @MainActor func testAttributionClearsThePanelAndRestsLevelWithTheCornersInBothDirections() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            for detent in [KozmosMapPanelDetent.collapsed, .large] {
                var frames: [String: CGRect] = [:]
                var bottom = 0.0
                let view = KozmosAdaptiveMapShell(
                    panelDetent: .constant(detent),
                    onCollisionInsetsChange: { bottom = $0.bottom },
                    attribution: AnyView(Color.clear.frame(height: 64).background(GeometryReader { p in
                        Color.clear.preference(key: Frames.self, value: ["credits": p.frame(in: .global)])
                    })),
                    controlsBottomStart: { Self.probe("start", width: 100, height: 44) },
                    controlsBottomEnd: { Self.probe("end", width: 60, height: 140) },
                    map: { Color.clear }, panel: {
                        Color.clear.background(GeometryReader { p in
                            Color.clear.preference(key: Frames.self, value: ["panel": p.frame(in: .global)])
                        })
                    }
                )
                .frame(width: 390, height: 720)
                .environment(\.layoutDirection, direction)
                .environment(\.horizontalSizeClass, .compact)
                .onPreferenceChange(Frames.self) { frames = $0 }
                let window = TestWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 720))
                window.rootViewController = UIHostingController(rootView: view)
                window.makeKeyAndVisible()
                try await Task.sleep(nanoseconds: 350_000_000)
                let credit = try XCTUnwrap(frames["credits"])
                let panel = try XCTUnwrap(frames["panel"])
                XCTAssertEqual(credit.height, 64, accuracy: 1)
                XCTAssertEqual(credit.midX, 195, accuracy: 1)
                XCTAssertGreaterThanOrEqual(credit.minY, 0)
                XCTAssertFalse(credit.intersects(panel), "\(credit) overlaps \(panel)")
                XCTAssertGreaterThanOrEqual(bottom, 720 - credit.minY - 1)
                if detent == .collapsed {
                    for id in ["start", "end"] {
                        XCTAssertEqual(try XCTUnwrap(frames[id]).maxY, credit.maxY, accuracy: 1, "\(id) moved the attribution")
                        // Probe is the content's frame, 16pt below the sheet edge.
                        XCTAssertEqual(try XCTUnwrap(frames[id]).maxY, panel.minY - 32, accuracy: 1)
                    }
                }
                window.isHidden = true
            }
        }
    }

    @MainActor func testHostedCornersWrapAndRemainInsideAShortShell() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            var frames: [String: CGRect] = [:]
            let view = KozmosAdaptiveMapShell(
                controlsBottomStart: { Self.probe("start", width: 220, height: 44) },
                controlsBottomEnd: { Self.probe("end", width: 144, height: 160) },
                map: { Color.clear },
                panel: { EmptyView() }
            )
            .frame(width: 360, height: 300)
            .environment(\.layoutDirection, direction)
            .environment(\.horizontalSizeClass, .compact)
            .onPreferenceChange(Frames.self) { frames = $0 }
            let window = TestWindow(frame: CGRect(x: 0, y: 0, width: 360, height: 300))
            window.rootViewController = UIHostingController(rootView: view)
            window.makeKeyAndVisible()
            try await Task.sleep(nanoseconds: 250_000_000)
            defer { window.isHidden = true }
            let a = try XCTUnwrap(frames["start"])
            let b = try XCTUnwrap(frames["end"])
            XCTAssertFalse(a.intersects(b), "\(a) overlaps \(b)")
            XCTAssertGreaterThan(a.height, 0)
            XCTAssertGreaterThan(b.height, 0)
            for frame in [a, b] {
                XCTAssertGreaterThanOrEqual(frame.minX, 0)
                XCTAssertGreaterThanOrEqual(frame.minY, 0)
                XCTAssertLessThanOrEqual(frame.maxX, 360)
                XCTAssertLessThanOrEqual(frame.maxY, 300)
            }
            XCTAssertEqual(a.minX, direction == .leftToRight ? 16 : 124, accuracy: 1)
            XCTAssertEqual(b.minX, direction == .leftToRight ? 200 : 16, accuracy: 1)
        }
    }

    @MainActor func testCornerCameraPaddingIsOptInAndRemovedWhenOutOfRoom() async throws {
        for (height, pad, expected) in [(300.0, false, 0.0), (300.0, true, 236.0), (120.0, true, 0.0)] {
            var bottom: Double = -1
            let view = KozmosAdaptiveMapShell(
                onCollisionInsetsChange: { bottom = $0.bottom },
                bottomControlsPadCamera: pad,
                controlsBottomStart: { Self.probe("start", width: 220, height: 44) },
                controlsBottomEnd: { Self.probe("end", width: 144, height: 160) },
                map: { Color.clear }, panel: { EmptyView() }
            )
            .frame(width: 360, height: height)
            .environment(\.horizontalSizeClass, .compact)
            let window = TestWindow(frame: CGRect(x: 0, y: 0, width: 360, height: height))
            window.rootViewController = UIHostingController(rootView: view)
            window.makeKeyAndVisible()
            try await Task.sleep(nanoseconds: 250_000_000)
            XCTAssertEqual(bottom, expected, accuracy: 1)
            window.isHidden = true
        }
    }

    private final class TestWindow: UIWindow {
        override var safeAreaInsets: UIEdgeInsets { .zero }
    }
    #endif

    // MARK: One corner, or a corner with nothing in it

    /// The layout tells the corners apart by place, so each must be one
    /// subview whatever it holds. An `EmptyView` or an `if` that is false is
    /// no subview of its own: a shell given one corner read past its
    /// subviews and crashed, "Index out of range". Hosted on a Mac as well,
    /// so `swift test` runs these too. The end corner is what its default
    /// gives, an `EmptyView`.
    @MainActor func testAStartCornerAloneSitsAtTheStartEdge() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let hosted = try await hostedCorners(direction: direction) {
                Self.probe("start", width: 100, height: 44)
            } end: {
                EmptyView()
            }
            let start = try XCTUnwrap(hosted.frames["start"], "\(direction): the start corner was not laid out")
            XCTAssertEqual(start.width, 100, accuracy: 1)
            XCTAssertEqual(start.height, 44, accuracy: 1)
            XCTAssertEqual(direction == .leftToRight ? start.minX : 360 - start.maxX, 16, accuracy: 1, "\(direction)")
            XCTAssertEqual(start.maxY, 284, accuracy: 1, "\(direction)")
            XCTAssertEqual(hosted.cameraPadding, 44 + 16, accuracy: 1, "\(direction): the empty end corner takes room")
        }
    }

    /// Decision 246: a phone is the shell's bottom-sheet layout, as React's
    /// reads its shell's presentation. The shell tells its attribution which
    /// layout it is in; on a Mac, and in a regular width class, it is beside a
    /// side panel, where the attribution draws its credits as the web does.
    @MainActor func testTheShellTellsItsAttributionItsLayout() async throws {
        var sizeClasses: [UserInterfaceSizeClass?] = [nil]
        #if os(iOS)
        sizeClasses = [.compact, .regular]
        #endif
        for sizeClass in sizeClasses {
            var told: [String: CGRect] = [:]
            let view = KozmosAdaptiveMapShell(
                attribution: AnyView(ShellLayoutProbe()),
                map: { Color.clear }, panel: { Text("Details") }
            )
            .frame(width: 1000, height: 600)
            .onPreferenceChange(Frames.self) { told = $0 }
            #if os(iOS)
            let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 1000, height: 600))
            window.rootViewController = UIHostingController(rootView: view.environment(\.horizontalSizeClass, sizeClass))
            window.makeKeyAndVisible()
            defer { window.isHidden = true }
            try await Task.sleep(nanoseconds: 300_000_000)
            #else
            let host = NSHostingView(rootView: view)
            let window = NSWindow(contentRect: CGRect(x: 0, y: 0, width: 1000, height: 600),
                                  styleMask: [.borderless], backing: .buffered, defer: false)
            window.isReleasedWhenClosed = false
            window.contentView = host
            window.orderFront(nil)
            defer { window.close() }
            for _ in 0..<5 {
                host.layoutSubtreeIfNeeded()
                try await Task.sleep(nanoseconds: 50_000_000)
            }
            #endif
            let expected = sizeClass == .compact ? "bottom sheet" : "side panel"
            XCTAssertEqual(Set(told.keys.filter { $0.hasPrefix("layout:") }), ["layout: \(expected)"],
                           "size class \(String(describing: sizeClass)): \(told.keys.sorted())")
        }
    }

    /// Reports the shell layout the attribution is told, by its preference key.
    private struct ShellLayoutProbe: View {
        @Environment(\.kozmosMapShellBottomSheet) private var bottomSheet
        var body: some View {
            Color.clear.frame(height: 20).preference(key: Frames.self, value: [
                "layout: \(bottomSheet.map { $0 ? "bottom sheet" : "side panel" } ?? "none")": .zero
            ])
        }
    }

    /// The end corner alone stays at the end edge rather than taking the
    /// start corner's place. The start corner is what its default gives.
    @MainActor func testAnEndCornerAloneSitsAtTheEndEdge() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let hosted = try await hostedCorners(direction: direction) {
                EmptyView()
            } end: {
                Self.probe("end", width: 60, height: 140)
            }
            let end = try XCTUnwrap(hosted.frames["end"], "\(direction): the end corner was not laid out")
            XCTAssertEqual(end.width, 60, accuracy: 1)
            XCTAssertEqual(end.height, 140, accuracy: 1)
            XCTAssertEqual(direction == .leftToRight ? 360 - end.maxX : end.minX, 16, accuracy: 1, "\(direction)")
            XCTAssertEqual(end.maxY, 284, accuracy: 1, "\(direction)")
            XCTAssertEqual(hosted.cameraPadding, 140 + 16, accuracy: 1, "\(direction)")
        }
    }

    /// A corner the product supplies with nothing in it for now — a control
    /// it shows only sometimes — takes no room, and the other corner keeps
    /// its own edge, whichever of the two is empty.
    @MainActor func testACornerWithNothingInItLeavesTheOtherAtItsEdge() async throws {
        let shown = false
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let startOnly = try await hostedCorners(direction: direction) {
                Self.probe("start", width: 100, height: 44)
            } end: {
                if shown { Self.probe("end", width: 60, height: 140) }
            }
            let start = try XCTUnwrap(startOnly.frames["start"], "\(direction): the start corner was not laid out")
            XCTAssertNil(startOnly.frames["end"])
            XCTAssertEqual(direction == .leftToRight ? start.minX : 360 - start.maxX, 16, accuracy: 1, "\(direction)")
            XCTAssertEqual(start.maxY, 284, accuracy: 1, "\(direction)")
            XCTAssertEqual(startOnly.cameraPadding, 44 + 16, accuracy: 1, "\(direction): the empty end corner takes room")

            let endOnly = try await hostedCorners(direction: direction) {
                if shown { Self.probe("start", width: 100, height: 44) }
            } end: {
                Self.probe("end", width: 60, height: 140)
            }
            let end = try XCTUnwrap(endOnly.frames["end"], "\(direction): the end corner was not laid out")
            XCTAssertNil(endOnly.frames["start"])
            XCTAssertEqual(direction == .leftToRight ? 360 - end.maxX : end.minX, 16, accuracy: 1, "\(direction)")
            XCTAssertEqual(end.maxY, 284, accuracy: 1, "\(direction)")
            XCTAssertEqual(endOnly.cameraPadding, 140 + 16, accuracy: 1, "\(direction)")
        }
    }

    /// Both corners on one row, each at its own edge, their bottoms level.
    @MainActor func testBothCornersSitAtTheirOwnEdges() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let hosted = try await hostedCorners(direction: direction) {
                Self.probe("start", width: 100, height: 44)
            } end: {
                Self.probe("end", width: 60, height: 140)
            }
            let start = try XCTUnwrap(hosted.frames["start"], "\(direction): the start corner was not laid out")
            let end = try XCTUnwrap(hosted.frames["end"], "\(direction): the end corner was not laid out")
            XCTAssertEqual(hosted.cameraPadding, 140 + 16, accuracy: 1, "\(direction)")
            XCTAssertEqual(direction == .leftToRight ? start.minX : 360 - start.maxX, 16, accuracy: 1, "\(direction)")
            XCTAssertEqual(direction == .leftToRight ? 360 - end.maxX : end.minX, 16, accuracy: 1, "\(direction)")
            XCTAssertEqual(start.maxY, 284, accuracy: 1, "\(direction)")
            XCTAssertEqual(end.maxY, 284, accuracy: 1, "\(direction)")
        }
    }

    /// Where the probes in a shell's bottom corners are laid out, in a
    /// 360 × 300 shell with no panel: 16 in from each edge. With the
    /// camera padded for the corners, the padding is their region's height
    /// and the 16 above it, so an empty corner can be seen to measure nothing.
    @MainActor private func hostedCorners<Start: View, End: View>(
        direction: LayoutDirection,
        @ViewBuilder start: () -> Start,
        @ViewBuilder end: () -> End
    ) async throws -> (frames: [String: CGRect], cameraPadding: CGFloat) {
        var frames: [String: CGRect] = [:]
        var cameraPadding: CGFloat = -1
        let size = CGSize(width: 360, height: 300)
        let view = KozmosAdaptiveMapShell(
            onCollisionInsetsChange: { cameraPadding = $0.bottom },
            bottomControlsPadCamera: true,
            controlsBottomStart: start, controlsBottomEnd: end,
            map: { Color.clear }, panel: { EmptyView() }
        )
        .frame(width: size.width, height: size.height)
        .environment(\.layoutDirection, direction)
        .onPreferenceChange(Frames.self) { frames = $0 }
        #if os(iOS)
        let window = TestWindow(frame: CGRect(origin: .zero, size: size))
        window.rootViewController = UIHostingController(rootView: view.environment(\.horizontalSizeClass, .compact))
        window.makeKeyAndVisible()
        defer { window.isHidden = true }
        try await Task.sleep(nanoseconds: 250_000_000)
        #else
        let host = NSHostingView(rootView: view)
        let window = NSWindow(contentRect: CGRect(origin: .zero, size: size),
                              styleMask: [.borderless], backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.contentView = host
        window.orderFront(nil)
        defer { window.close() }
        for _ in 0..<5 {
            host.layoutSubtreeIfNeeded()
            try await Task.sleep(nanoseconds: 50_000_000)
        }
        #endif
        return (frames, cameraPadding)
    }

    private struct Frames: PreferenceKey {
        static var defaultValue: [String: CGRect] = [:]
        static func reduce(value: inout [String: CGRect], nextValue: () -> [String: CGRect]) {
            value.merge(nextValue(), uniquingKeysWith: { _, new in new })
        }
    }
    private static func probe(_ id: String, width: CGFloat, height: CGFloat) -> some View {
        Color.blue.frame(width: width, height: height)
            .background(GeometryReader { p in
                Color.clear.preference(key: Frames.self, value: [id: p.frame(in: .global)])
            })
    }
}
