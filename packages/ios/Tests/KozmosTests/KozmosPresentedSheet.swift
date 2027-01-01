#if os(iOS)
import SwiftUI
import XCTest

@testable import Kozmos

/// A bottom sheet that a view in a test's window presents, at rest over it. A
/// window with no scene finishes no presentation and runs no arrival.
@MainActor enum KozmosPresentedSheet {
    @discardableResult static func show(in window: UIWindow, at textSize: DynamicTypeSize = .large) async throws -> UIViewController {
        let deadline = Date().addingTimeInterval(5)
        while window.rootViewController?.presentedViewController == nil, Date() < deadline { try await Task.sleep(nanoseconds: 50_000_000) }
        let sheet = try XCTUnwrap(window.rootViewController?.presentedViewController, "no sheet")
        // It takes its text's size from its own traits, and not from the page's
        // environment.
        if #available(iOS 17.0, *) { sheet.traitOverrides.preferredContentSizeCategory = UIContentSizeCategory(textSize) }
        if sheet.view.window !== window { window.addSubview(sheet.view) }
        sheet.view.frame = window.bounds
        sheet.view.layoutIfNeeded()
        try await Task.sleep(nanoseconds: 500_000_000)
        return sheet
    }
}
#endif
