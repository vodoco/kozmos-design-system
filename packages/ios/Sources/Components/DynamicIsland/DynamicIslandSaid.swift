import Accessibility
import SwiftUI

/// Says an island's new state to VoiceOver, politely and once (GAP-333), as
/// the web's island, a polite live region, has what is added to it said: the
/// words the state that comes in brings. UIKit has no live region, and an
/// island's content is the app's own views, so the words are read where
/// VoiceOver reads them, in the accessibility tree, once they are in it. What
/// the island first appears with is not said, and neither are words that
/// change while the state stays, a distance counting down. SwiftUI marks its
/// own views alone, so a UIKit view in an island is not read.
struct KozmosDynamicIslandSaid<State: Equatable>: ViewModifier {
    let state: State
    let live: Bool
    /// Marks the content of the state that comes in while it is read.
    @Binding var mark: String?
    @SwiftUI.State private var seen: State?

    func body(content: Content) -> some View {
        content.task(id: state) { @MainActor in
            let isNew = seen != nil && seen != state
            seen = state
            mark = nil
            #if canImport(UIKit) && !os(watchOS)
            guard live, isNew, KozmosVoiceOver.speaks() else { return }
            let mine = UUID().uuidString
            mark = mine
            defer { if mark == mine { mark = nil } }
            // In the tree within a frame or two; a second for a slow one.
            for _ in 0..<20 {
                try? await Task.sleep(nanoseconds: 50_000_000)
                if Task.isCancelled { return }
                let words = KozmosMarkedWords.read(mine, in: KozmosVoiceOver.windows())
                guard !words.isEmpty else { continue }
                return KozmosVoiceOver.say(words.joined(separator: "\n"), true)
            }
            #endif
        }
    }
}

extension View {
    /// Marks each element of a state's content, for the island to find its
    /// words among the page's: an island stands over a map, and its pins are
    /// not its own. Nil at all times but the moment it is read, so VoiceOver
    /// offers nothing more on it, and the content is one view either way.
    func kozmosDynamicIslandMark(_ mark: String?) -> some View {
        accessibilityCustomContent(
            AccessibilityCustomContentKey(Text(verbatim: KozmosMarkedWords.key), id: KozmosMarkedWords.key),
            mark.map { Text(verbatim: $0) }
        )
    }
}

/// The words of the elements that carry a mark, in VoiceOver's order.
enum KozmosMarkedWords {
    static let key = "kozmos.island"

    #if canImport(UIKit) && !os(watchOS)
    @MainActor static func read(_ mark: String, in windows: [UIWindow]) -> [String] {
        windows.flatMap { words(mark, under: $0, isMarked: false) }
    }

    /// `isMarked` under a container that has the mark: a container of the
    /// app's keeps it, and gives it to nothing in it.
    @MainActor private static func words(_ mark: String, under node: NSObject, isMarked: Bool) -> [String] {
        if node.accessibilityElementsHidden { return [] }
        if let view = node as? UIView, view.isHidden || view.alpha == 0 { return [] }
        let isMarked = isMarked || content(of: node).contains { $0.label == key && $0.value == mark }
        if node.isAccessibilityElement {
            guard isMarked else { return [] }
            // A control's value, a switch's "1", is VoiceOver's to put in words.
            var controls: UIAccessibilityTraits = .button
            if #available(iOS 17.0, tvOS 17.0, *) { controls.insert(.toggleButton) }
            let value = node.accessibilityTraits.isDisjoint(with: controls) ? node.accessibilityValue : nil
            let said = [node.accessibilityLabel, value].compactMap { $0 }.filter { !$0.isEmpty }
            return said.isEmpty ? [] : [said.joined(separator: ", ")]
        }
        let children: [NSObject]
        if let values = node.accessibilityElements as? [NSObject], !values.isEmpty {
            children = values
        } else if case let count = node.accessibilityElementCount(), count != NSNotFound, count > 0 {
            children = (0..<count).compactMap { node.accessibilityElement(at: $0) as? NSObject }
        } else {
            children = (node as? UIView)?.subviews ?? []
        }
        return children.flatMap { words(mark, under: $0, isMarked: isMarked) }
    }

    /// An element's custom content however it offers it, iOS 17's block, which
    /// SwiftUI's elements use, or the property. Asked for by name: SwiftUI's
    /// elements answer without saying they are an `AXCustomContentProvider`.
    @MainActor private static func content(of node: NSObject) -> [AXCustomContent] {
        let node = node as AnyObject
        if #available(iOS 17.0, tvOS 17.0, *), let block = node.accessibilityCustomContentBlock ?? nil, let content = block() {
            return content
        }
        return (node.accessibilityCustomContent ?? nil) ?? []
    }
    #endif
}
