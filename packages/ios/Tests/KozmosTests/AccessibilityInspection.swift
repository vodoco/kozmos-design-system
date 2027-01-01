#if os(iOS)
import Accessibility
import Darwin
import SwiftUI
import UIKit
import XCTest

/// Reads what VoiceOver is given: `view` hosted in a window with
/// accessibility automation on, without which SwiftUI builds no
/// accessibility tree in a unit test. The parts' own tests each kept a copy
/// of this; the 0.16.0 native props' tests share this one.
///
/// The window has no scene: it is made with `UIWindow(frame:)`, and the test
/// host connects none. SwiftUI runs no animation in it: an animated
/// `ScrollViewProxy.scrollTo` never moves, where an instant one lands. Host a
/// part with Reduce Motion on (`.environment(\._accessibilityReduceMotion,
/// true)`) to test what it does at once, and prove an animated path in the
/// interaction host, `packages/ios/UITestHost`, a real app with a scene.
extension XCTestCase {
    @MainActor func inspectAccessibility<V: View>(
        _ view: V,
        size: CGSize = CGSize(width: 390, height: 844),
        check: (UIWindow) async throws -> Void
    ) async throws {
        typealias Get = @convention(c) () -> Int32
        typealias Set = @convention(c) (Int32) -> Void
        let library = try XCTUnwrap(dlopen("/usr/lib/libAccessibility.dylib", RTLD_NOW))
        let get = unsafeBitCast(try XCTUnwrap(dlsym(library, "_AXSAutomationEnabled")), to: Get.self)
        let set = unsafeBitCast(try XCTUnwrap(dlsym(library, "_AXSSetAutomationEnabled")), to: Set.self)
        let old = get(); set(1); defer { set(old) }
        let window = UIWindow(frame: CGRect(origin: .zero, size: size))
        window.rootViewController = UIHostingController(rootView: view.frame(width: size.width, height: size.height))
        window.makeKeyAndVisible()
        defer { window.isHidden = true }
        try await Task.sleep(nanoseconds: 300_000_000)
        try await check(window)
    }

    /// A node's children as VoiceOver walks them, or nil for an element or a hidden node.
    @MainActor func accessibilityChildren(_ node: NSObject) -> [NSObject]? {
        if node.accessibilityElementsHidden { return nil }
        if let view = node as? UIView, view.isHidden || view.alpha == 0 { return nil }
        if node.isAccessibilityElement { return nil }
        if let values = node.accessibilityElements as? [NSObject], !values.isEmpty { return values }
        if case let count = node.accessibilityElementCount(), count != NSNotFound, count > 0 {
            return (0..<count).compactMap { node.accessibilityElement(at: $0) as? NSObject }
        }
        return (node as? UIView)?.subviews ?? []
    }

    /// Every element under `node`, in VoiceOver's order.
    @MainActor func accessibilityElements(_ node: NSObject) -> [NSObject] {
        if node.accessibilityElementsHidden { return [] }
        if let view = node as? UIView, view.isHidden || view.alpha == 0 { return [] }
        if node.isAccessibilityElement { return [node] }
        return (accessibilityChildren(node) ?? []).flatMap { accessibilityElements($0) }
    }

    /// Every node under `node`, containers too, in VoiceOver's order.
    @MainActor func accessibilityNodes(_ node: NSObject) -> [NSObject] {
        if node.accessibilityElementsHidden { return [] }
        if let view = node as? UIView, view.isHidden || view.alpha == 0 { return [] }
        return [node] + (accessibilityChildren(node) ?? []).flatMap { accessibilityNodes($0) }
    }

    /// The one element named `label`.
    @MainActor func accessibilityElement(named label: String, in window: UIWindow) throws -> NSObject {
        let found = accessibilityElements(window).filter { $0.accessibilityLabel == label }
        XCTAssertEqual(found.count, 1, "elements named \(label); the tree:\n\(describeAccessibility(window))")
        return try XCTUnwrap(found.first, "no element named \(label)")
    }

    /// The headings under `node`, in VoiceOver's order: each one's name and
    /// the level it is heard at, "Hours h2", or "h?" for one with none.
    @MainActor func accessibilityHeadings(_ node: NSObject) -> [String] {
        accessibilityElements(node).filter { $0.accessibilityTraits.contains(.header) }.map { heading in
            // An element of UIKit's says its level in its name. SwiftUI gives
            // VoiceOver it here, and in no public property.
            if let name = heading.accessibilityAttributedLabel, name.length > 0,
               let level = name.attribute(.accessibilityTextHeadingLevel, at: 0, effectiveRange: nil) as? Int {
                return "\(heading.accessibilityLabel ?? "") h\(level)"
            }
            let get = NSSelectorFromString("_accessibilityHeadingLevel")
            let level = heading.responds(to: get) ? heading.perform(get)?.takeUnretainedValue() as? Int : nil
            return "\(heading.accessibilityLabel ?? "") h\(level.map(String.init) ?? "?")"
        }
    }

    /// The tree, for a failure's message: each node's class, traits and name.
    @MainActor func describeAccessibility(_ node: NSObject, depth: Int = 0) -> String {
        let line = String(repeating: "  ", count: depth)
            + "\(type(of: node)) traits=\(node.accessibilityTraits.rawValue) element=\(node.isAccessibilityElement) label=\(node.accessibilityLabel ?? "-")"
        let below = (accessibilityChildren(node) ?? []).map { describeAccessibility($0, depth: depth + 1) }
        return ([line] + below).joined(separator: "\n")
    }

    /// The element's custom content however it offers it: the protocol, the
    /// property by name, or iOS 17's block, which SwiftUI's elements use.
    @MainActor func accessibilityCustomContent(of element: NSObject) -> [AXCustomContent] {
        if let provider = element as? AXCustomContentProvider, let content = provider.accessibilityCustomContent {
            return content
        }
        if element.responds(to: NSSelectorFromString("accessibilityCustomContent")),
           let content = element.value(forKey: "accessibilityCustomContent") as? [AXCustomContent] {
            return content
        }
        if element.responds(to: NSSelectorFromString("accessibilityCustomContentBlock")),
           let block = element.value(forKey: "accessibilityCustomContentBlock") {
            typealias Block = @convention(block) () -> NSArray?
            let call = unsafeBitCast(block as AnyObject, to: Block.self)
            return (call() as? [AXCustomContent]) ?? []
        }
        return []
    }

    /// The error a field says on itself whatever the reader's "Speak Hints"
    /// setting: its high-importance custom content named "Error" (GAP-394).
    @MainActor func accessibilityError(of element: NSObject) -> String? {
        accessibilityCustomContent(of: element).first { $0.label == "Error" && $0.importance == .high }?.value
    }
}
#endif
