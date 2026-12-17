import SwiftUI
import XCTest
@testable import Kozmos
#if os(iOS)
import UIKit
#elseif os(macOS)
import AppKit
#endif

/// The assistant's tests host their views in a real window, on a Mac or a
/// simulator alike, so a turn's `onAppear` and a state's `onChange` run as
/// they do in an app.
extension XCTestCase {
    /// `view` in a window `size` big, laid out and settled; the returned
    /// closure takes the window away.
    @MainActor func kozmosAssistantHost<V: View>(
        _ view: V, size: CGSize = CGSize(width: 390, height: 640)
    ) async -> () -> Void {
        let root = view.frame(width: size.width, height: size.height).environment(\.colorScheme, .light)
        #if os(iOS)
        let window = UIWindow(frame: CGRect(origin: .zero, size: size))
        window.rootViewController = UIHostingController(rootView: root)
        window.makeKeyAndVisible()
        await kozmosAssistantSettle()
        return { window.isHidden = true }
        #else
        let hosting = NSHostingView(rootView: root)
        hosting.frame = CGRect(origin: .zero, size: size)
        let window = NSWindow(contentRect: hosting.frame, styleMask: [.borderless], backing: .buffered, defer: false)
        window.appearance = NSAppearance(named: .aqua)
        window.isReleasedWhenClosed = false
        window.contentView = hosting
        window.orderFront(nil)
        await kozmosAssistantSettle()
        return { window.close() }
        #endif
    }

    /// Lets SwiftUI lay out, run its appear and change handlers and the
    /// main queue's work, a few frames' worth.
    @MainActor func kozmosAssistantSettle() async {
        for _ in 0..<6 {
            try? await Task.sleep(nanoseconds: 50_000_000)
        }
    }
}

/// Everything a hosted view says through the assistant's announcer, in order.
@MainActor final class KozmosAssistantEar {
    private(set) var heard: [String] = []

    var say: (String) -> Void { { [weak self] in self?.heard.append($0) } }

    /// What was heard since the last call.
    func take() -> [String] {
        defer { heard = [] }
        return heard
    }
}

/// A frame a hosted view reports, read back by a test.
final class KozmosAssistantFrame {
    var frame: CGRect = .null
}

extension View {
    /// Writes this view's frame in the window into `box` as it is laid out.
    func kozmosAssistantMeasured(_ box: KozmosAssistantFrame) -> some View {
        background(GeometryReader { proxy in
            Color.clear
                .onAppear { box.frame = proxy.frame(in: .global) }
                .onChange(of: proxy.frame(in: .global)) { box.frame = $0 }
        })
    }
}
