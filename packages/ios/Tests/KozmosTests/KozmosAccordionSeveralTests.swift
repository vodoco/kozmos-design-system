#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-403: several sections open at once, as React's `type="multiple"`, and an
/// accordion whose open section a second press does not close, as React's
/// single one that is not `collapsible`.
final class KozmosAccordionSeveralTests: XCTestCase {
    private struct Several: View {
        @State var open: Set<String> = ["access"]
        var variant = KozmosAccordionVariant.default
        var collapsible = true

        var body: some View {
            KozmosAccordion(variant: variant, collapsible: collapsible) {
                ForEach([("hours", "Opening hours", "Nine to five"), ("access", "Step-free access", "Lifts at both ends")], id: \.0) { value, title, words in
                    KozmosAccordionItem {
                        KozmosAccordionTrigger(value: value, title: title, selection: $open)
                        KozmosAccordionContent(value: value, selection: $open) { Text(words) }
                    }
                }
            }
            .frame(width: 360)
        }
    }

    private struct One: View {
        @State var open: String? = "access"
        var variant = KozmosAccordionVariant.default
        var collapsible: Bool?

        var body: some View {
            if let collapsible {
                KozmosAccordion(variant: variant, collapsible: collapsible) { items }
            } else {
                KozmosAccordion(variant: variant) { items }
            }
        }

        @ViewBuilder private var items: some View {
            ForEach([("hours", "Opening hours", "Nine to five"), ("access", "Step-free access", "Lifts at both ends")], id: \.0) { value, title, words in
                KozmosAccordionItem {
                    KozmosAccordionTrigger(value: value, title: title, selection: $open)
                    KozmosAccordionContent(value: value, selection: $open) { Text(words) }
                }
            }
        }
    }

    @MainActor private func press(_ name: String, _ window: UIWindow) async throws {
        _ = try accessibilityElement(named: name, in: window).accessibilityActivate()
        try await Task.sleep(nanoseconds: 400_000_000)
    }

    @MainActor private func open(_ window: UIWindow) -> [String] {
        accessibilityElements(window).compactMap(\.accessibilityLabel).filter { ["Nine to five", "Lifts at both ends"].contains($0) }
    }

    /// A press opens one and leaves the other, and closes it alone; a
    /// `collapsible` of false is not read.
    @MainActor func testSeveralAreOpenAtOnce() async throws {
        for view in [Several(), Several(variant: .boxed), Several(collapsible: false)] {
            try await inspectAccessibility(view) { window in
                XCTAssertEqual(open(window), ["Lifts at both ends"])
                try await press("Opening hours", window)
                XCTAssertEqual(open(window), ["Nine to five", "Lifts at both ends"], "\(view.variant)")
                try await press("Step-free access", window)
                XCTAssertEqual(open(window), ["Nine to five"], "\(view.variant)")
                try await press("Opening hours", window)
                XCTAssertEqual(open(window), [])
            }
        }
    }

    /// The open one stays open until another is opened, and is open and dimmed
    /// to VoiceOver.
    @MainActor func testTheOpenOneStaysOpen() async throws {
        for variant in [KozmosAccordionVariant.default, .boxed] {
            try await inspectAccessibility(One(variant: variant, collapsible: false)) { window in
                let access = try accessibilityElement(named: "Step-free access", in: window)
                XCTAssertTrue(access.accessibilityTraits.contains(.notEnabled), "\(variant)")
                XCTAssertFalse(try accessibilityElement(named: "Opening hours", in: window).accessibilityTraits.contains(.notEnabled), "\(variant)")
                if #available(iOS 18, *) { XCTAssertEqual(access.accessibilityExpandedStatus, .expanded, "\(variant)") }
                try await press("Step-free access", window)
                XCTAssertEqual(open(window), ["Lifts at both ends"], "\(variant): a second press closed it")
                try await press("Opening hours", window)
                XCTAssertEqual(open(window), ["Nine to five"], "\(variant)")
                XCTAssertFalse(try accessibilityElement(named: "Step-free access", in: window).accessibilityTraits.contains(.notEnabled), "\(variant)")
            }
            // As it was, unless told.
            try await inspectAccessibility(One(variant: variant)) { window in
                XCTAssertFalse(try accessibilityElement(named: "Step-free access", in: window).accessibilityTraits.contains(.notEnabled), "\(variant)")
                try await press("Step-free access", window)
                XCTAssertEqual(open(window), [], "\(variant)")
            }
        }
    }

    /// The one that stays open is drawn as any open one, and so is a trigger of
    /// several.
    @MainActor func testItIsDrawnAsAnyOpenOne() async throws {
        let size = CGSize(width: 360, height: 300)
        for variant in [KozmosAccordionVariant.default, .boxed] {
            for scheme in [ColorScheme.light, .dark] {
                func draw<V: View>(_ view: V) async throws -> RenderedPixels {
                    try await RenderedPixels.render(view.frame(width: 360, height: 300, alignment: .top).background(KozmosColors.primitivesColorsBackground0)
                        .environment(\.colorScheme, scheme), size: size)
                }
                let plain = try await draw(One(variant: variant)), stays = try await draw(One(variant: variant, collapsible: false)), several = try await draw(Several(variant: variant))
                XCTAssertEqual(stays.differingPixels(from: plain), 0, "\(variant), \(scheme): the one that stays open is drawn otherwise")
                XCTAssertEqual(several.differingPixels(from: plain), 0, "\(variant), \(scheme): several")
                let shut = try await draw(One(open: nil, variant: variant))
                XCTAssertGreaterThan(shut.differingPixels(from: plain) ?? 0, 100, "\(variant), \(scheme): nothing would show it")
            }
        }
    }
}
#endif
