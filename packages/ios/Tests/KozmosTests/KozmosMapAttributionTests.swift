import SwiftUI
import XCTest
import SnapshotTesting
@testable import Kozmos

final class KozmosMapAttributionTests: XCTestCase {
    func testCreditHeightDoesNotOscillateByOneDevicePixel() {
        var height: CGFloat = 18
        for measured: CGFloat in [17.333333333333332, 17, 17.333333333333332, 17] {
            height = AttributionRowHeight.stabilized(current: height, measured: measured, scale: 3)
            XCTAssertEqual(height, 52.0 / 3.0, accuracy: 0.0001)
        }
        height = AttributionRowHeight.stabilized(current: height, measured: 30.666666666666664, scale: 3)
        XCTAssertEqual(height, 92.0 / 3.0, accuracy: 0.0001)
        height = AttributionRowHeight.stabilized(current: height, measured: 15.333333333333332, scale: 3)
        XCTAssertEqual(height, 46.0 / 3.0, accuracy: 0.0001)
    }
    // Decision 246, one rule on every platform: unset, the credits show unless a brand is drawn
    // on a phone, where the attribution is the Pointr logo alone. With no brand drawn (white
    // label) they show; only `showCredits: false` turns them off.
    func testTheCreditsShowUnlessABrandIsDrawnOnAPhone() {
        for (showCredits, brand, phone, shown) in [
            (nil, true, true, false), (nil, true, false, true),
            (nil, false, true, true), (nil, false, false, true),
            (true, true, true, true), (false, false, true, false), (false, true, false, false),
        ] as [(Bool?, Bool, Bool, Bool)] {
            XCTAssertEqual(
                KozmosMapAttribution.showsCredits(showCredits, brand: brand, phone: phone), shown,
                "showCredits \(String(describing: showCredits)), brand \(brand), phone \(phone)"
            )
        }
    }
    // With no room in a shell: beside a side panel, and with no brand drawn, the brand gives way
    // first and the credits stay (decision 58); on a phone the logo with its credits gives way
    // whole (decision 246).
    func testWithNoRoomTheBrandGoesFirstBesideAPanelAndTheWholeOfItOnAPhone() {
        for (showBrand, showCredits, compact, phone, brand, line) in [
            (true, nil, false, true, true, false), (true, true, false, true, true, true),
            (true, true, true, true, false, false), (true, nil, true, true, false, false),
            (true, nil, false, false, true, true), (true, nil, true, false, false, true),
            (false, nil, false, true, false, true), (false, nil, true, true, false, true),
            (false, false, false, true, false, false), (true, false, true, false, false, false),
        ] as [(Bool, Bool?, Bool, Bool, Bool, Bool)] {
            let drawn = KozmosMapAttribution.drawn(
                showBrand: showBrand, showCredits: showCredits, hasCredits: true,
                compact: compact, phone: phone
            )
            let state = "brand \(showBrand), credits \(String(describing: showCredits)), compact \(compact), phone \(phone)"
            XCTAssertEqual(drawn.brand, brand, state)
            XCTAssertEqual(drawn.credits, line, state)
        }
        // A logo alone, with no credits, gives way whole wherever it is.
        for phone in [true, false] {
            let drawn = KozmosMapAttribution.drawn(
                showBrand: true, showCredits: nil, hasCredits: false, compact: true, phone: phone)
            XCTAssertFalse(drawn.brand || drawn.credits, "phone \(phone)")
        }
    }
    // A phone is the shell's bottom-sheet layout; beside a side panel the credits show, as on
    // the web. Outside a shell on a Mac, with no compact width class, they show too.
    @MainActor func testTheAttributionReadsItsShellsLayout() {
        let credits: [KozmosMapAttributionCredit] = [.init(id: "a", label: "Indoor")]
        func height(_ bottomSheet: Bool?, showBrand: Bool = true) -> CGFloat {
            let view = KozmosMapAttribution(credits: credits, showBrand: showBrand)
                .environment(\.kozmosMapShellBottomSheet, bottomSheet)
                .frame(width: 240)
            #if os(iOS)
            return UIHostingController(rootView: view.environment(\.horizontalSizeClass, .regular))
                .sizeThatFits(in: CGSize(width: 240, height: 1000)).height
            #else
            return NSHostingController(rootView: view).sizeThatFits(in: CGSize(width: 240, height: 1000)).height
            #endif
        }
        let logoAlone = height(true)
        XCTAssertGreaterThan(logoAlone, 30, "the logo shows in a bottom sheet")
        XCTAssertGreaterThan(height(false), logoAlone + 10, "beside a side panel the credits show under the logo")
        XCTAssertGreaterThan(height(nil), logoAlone + 10, "outside a shell, not compact, the credits show")
        XCTAssertGreaterThan(height(true, showBrand: false), 10, "with no brand the credits show in a bottom sheet")
    }
    func testOnlyWebDestinationsBecomeLinks() {
        for href in ["javascript:alert(1)", "file:///private/file", "/relative", "https://"] {
            XCTAssertNil(KozmosMapAttributionCredit(id: "x", label: "Credit", href: href).destination)
        }
        XCTAssertEqual(KozmosMapAttributionCredit(id: "x", label: "Credit", href: "https://example.com/credits").destination?.host, "example.com")
    }

    #if os(iOS)
    @MainActor func testMapAndSurfaceRendering() {
        let credits: [KozmosMapAttributionCredit] = [
            .init(id: "owner", label: "© Example indoor data"),
            .init(id: "outdoor", label: "Outdoor contributors", href: "https://example.com")
        ]
        let view = VStack(spacing: 0) {
            KozmosMapAttribution(credits: credits, showCredits: true).frame(maxWidth: .infinity).background(Color.white)
            KozmosMapAttribution(credits: credits, showCredits: true).frame(maxWidth: .infinity).background(Color.gray)
            KozmosMapAttribution(credits: credits, showCredits: true).frame(maxWidth: .infinity).background(Color.black)
            KozmosMapAttribution(credits: credits, showCredits: true, appearance: .surface).frame(maxWidth: .infinity)
            KozmosMapAttribution(credits: credits, showBrand: false, showCredits: true)
                .frame(width: 200).background(Color.gray)
                .environment(\.dynamicTypeSize, .accessibility2)
        }
        assertSnapshot(of: UIHostingController(rootView: view), as: .image(on: .iPhone13))
    }
    /// Decision 246: what a phone draws by default, the Pointr logo alone, on the map and on a surface.
    @MainActor func testLogoAloneByDefault() {
        let credits: [KozmosMapAttributionCredit] = [.init(id: "outdoor", label: "© OpenStreetMap contributors")]
        let view = VStack(spacing: 0) {
            KozmosMapAttribution(credits: credits).frame(maxWidth: .infinity).background(Color.white)
            KozmosMapAttribution(credits: credits).frame(maxWidth: .infinity).background(Color.gray)
            KozmosMapAttribution(credits: credits).frame(maxWidth: .infinity).background(Color.black)
            KozmosMapAttribution(credits: credits, appearance: .surface).frame(maxWidth: .infinity)
        }
        assertSnapshot(of: UIHostingController(rootView: view), as: .image(on: .iPhone13))
    }
    @MainActor func testCreditsUseTextHeightInsteadOfButtonHeight() {
        let host = UIHostingController(rootView: KozmosMapAttribution(credits: [
            .init(id: "a", label: "Indoor"),
            .init(id: "b", label: "Outdoor", href: "https://example.com")
        ], showBrand: false, showCredits: true))
        let size = host.sizeThatFits(in: CGSize(width: 240, height: 1000))
        XCTAssertLessThanOrEqual(size.height, 40, "One text row plus padding must not reserve a 48pt button row")
    }

    private static let accessibility = dlopen("/usr/lib/libAccessibility.dylib", RTLD_NOW)
    @MainActor func testBundledBrandCanBeReplacedOrHidden() async throws {
        let image = try XCTUnwrap(UIImage(named: "PointrLogo", in: Bundle.module, compatibleWith: nil))
        XCTAssertEqual(image.size.width / image.size.height, 98.0 / 34.0, accuracy: 0.01)
        let old = try XCTUnwrap(setAutomation(1))
        defer { _ = setAutomation(old) }
        for mode in 0...2 {
            var bounds = CGRect.zero
            let content = KozmosMapAttribution(
                credits: [.init(id: "a", label: "Indoor")],
                brand: mode == 1 ? AnyView(Text("Custom venue")) : nil,
                showBrand: mode != 2,
                showCredits: true
            ).frame(width: 240)
            .background(GeometryReader { proxy in
                Color.clear.preference(key: CreditBounds.self, value: proxy.frame(in: .global))
            })
            .onPreferenceChange(CreditBounds.self) { bounds = $0 }
            let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 280, height: 300))
            window.rootViewController = UIHostingController(rootView: content)
            window.makeKeyAndVisible()
            defer { window.isHidden = true }
            try await Task.sleep(nanoseconds: 300_000_000)
            let labels = elements(in: window).compactMap(\.accessibilityLabel)
            XCTAssertEqual(labels.contains("Pointr"), mode == 0, "\(labels)")
            XCTAssertEqual(labels.contains("Custom venue"), mode == 1, "\(labels)")
            let scroll = try XCTUnwrap(scrollView(in: window))
            XCTAssertGreaterThan(scroll.bounds.height, 0)
            XCTAssertGreaterThan(scroll.contentSize.width, 0)
            XCTAssertEqual(scroll.convert(scroll.bounds, to: window).maxY, bounds.maxY, accuracy: 1,
                           "The credit viewport ends at the slot edge, not above another bottom inset")
        }
    }
    private struct CreditBounds: PreferenceKey {
        static var defaultValue = CGRect.zero
        static func reduce(value: inout CGRect, nextValue: () -> CGRect) {
            let next = nextValue()
            if !next.isEmpty { value = next }
        }
    }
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
    // Decision 246: on a phone (here a compact width class) the attribution is the Pointr logo
    // alone; the credits are an option the product turns on, off by default. With no brand drawn
    // they show unless `showCredits` is false, which with the brand hidden draws nothing. In a
    // shell with no room, the logo never gives way to the credits: with the brand shown the whole
    // attribution leaves; credits drawn alone stay.
    @MainActor func testDrawsThePointrLogoAloneUnlessTheProductTurnsTheCreditsOn() async throws {
        let old = try XCTUnwrap(setAutomation(1))
        defer { _ = setAutomation(old) }
        let credits: [KozmosMapAttributionCredit] = [.init(id: "a", label: "Indoor")]
        for (showBrand, showCredits, compact, logo, line) in [
            (true, nil, false, true, false), (true, false, false, true, false),
            (true, true, false, true, true),
            (false, nil, false, false, true), (false, false, false, false, false),
            (true, true, true, false, false), (false, true, true, false, true),
            (false, nil, true, false, true),
        ] as [(Bool, Bool?, Bool, Bool, Bool)] {
            let content = KozmosMapAttribution(credits: credits, showBrand: showBrand, showCredits: showCredits)
                .environment(\.kozmosMapAttributionCompact, compact)
                .environment(\.horizontalSizeClass, .compact)
                .frame(width: 240)
            let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 280, height: 300))
            window.rootViewController = UIHostingController(rootView: content)
            window.makeKeyAndVisible()
            defer { window.isHidden = true }
            try await Task.sleep(nanoseconds: 300_000_000)
            let state = "brand \(showBrand), credits \(String(describing: showCredits)), compact \(compact)"
            let labels = elements(in: window).compactMap(\.accessibilityLabel)
            XCTAssertEqual(labels.contains("Pointr"), logo, "\(state): \(labels)")
            // An in-process AX walk can't see SwiftUI ScrollView children on iOS 26.5: the
            // credits are their native one-line viewport.
            XCTAssertEqual(scrollView(in: window) != nil, line, state)
        }
    }
    @MainActor func testWhiteLabelCreditsScrollAtLargeTextInBothDirections() async throws {
        // Same test-only accessibility activation as KozmosManoeuvreCardTests.
        let old = try XCTUnwrap(setAutomation(1))
        defer { _ = setAutomation(old) }
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
          for appearance in KozmosMapAttributionAppearance.allCases {
            let content = KozmosMapAttribution(
                credits: [
                    .init(id: "owner", label: "© Example indoor data"),
                    .init(id: "provider", label: "Outdoor contributors", href: "https://example.com")
                ],
                brand: AnyView(Text("Hidden brand")),
                showBrand: false,
                showCredits: true,
                appearance: appearance
            )
            .frame(width: 240)
            .environment(\.layoutDirection, direction)
            .environment(\.dynamicTypeSize, .accessibility2)
            let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 280, height: 700))
            window.rootViewController = UIHostingController(rootView: content)
            window.makeKeyAndVisible()
            try await Task.sleep(nanoseconds: 300_000_000)
            defer { window.isHidden = true }
            let elements = elements(in: window)
            let labels = elements.compactMap(\.accessibilityLabel)
            XCTAssertFalse(labels.contains("Hidden brand"))
            // An in-process AX walk cannot see SwiftUI ScrollView children on
            // iOS 26.5 (also documented by KozmosManoeuvreCardTests). Verify the
            // real native viewport here; individual VoiceOver links need XCUITest.
            let scroll = try XCTUnwrap(scrollView(in: window))
            XCTAssertGreaterThan(scroll.bounds.height, 20)
            XCTAssertLessThan(scroll.bounds.height, 60, "One scaled line, not wrapped credits")
            XCTAssertGreaterThan(scroll.contentSize.width, scroll.bounds.width)
            XCTAssertLessThanOrEqual(scroll.contentSize.height, scroll.bounds.height + 1)
            let end = scroll.contentSize.width - scroll.bounds.width
            scroll.setContentOffset(CGPoint(x: end, y: 0), animated: false)
            XCTAssertEqual(scroll.contentOffset.x, end, accuracy: 1)
          }
        }
    }

    @MainActor private func elements(in node: NSObject) -> [NSObject] {
        if node.accessibilityElementsHidden { return [] }
        if let view = node as? UIView, view.isHidden || view.alpha == 0 { return [] }
        if node.isAccessibilityElement { return [node] }
        let children: [NSObject]
        if let items = node.accessibilityElements as? [NSObject], !items.isEmpty {
            children = items
        } else if case let count = node.accessibilityElementCount(), count != NSNotFound, count > 0 {
            children = (0..<count).compactMap { node.accessibilityElement(at: $0) as? NSObject }
        } else if let view = node as? UIView {
            children = view.subviews
        } else { children = [] }
        return children.flatMap { elements(in: $0) }
    }
    @MainActor private func scrollView(in view: UIView) -> UIScrollView? {
        if let scroll = view as? UIScrollView { return scroll }
        return view.subviews.compactMap { scrollView(in: $0) }.first
    }
    #endif
}
