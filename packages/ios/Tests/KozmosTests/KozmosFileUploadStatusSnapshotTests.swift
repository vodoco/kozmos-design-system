// Snapshots render on a simulator, so they only build for iOS: on the host
// this file compiles to nothing and KozmosFieldStatusRolesTests' and
// KozmosFieldStateTests' rules still run. Recorded as
// KozmosButtonImageSnapshotTests' are, on the device
// scripts/check-ios-poi.mjs pins.
#if os(iOS)
import SnapshotTesting
import SwiftUI
import XCTest

@testable import Kozmos

/// React's FileUpload `status` (GAP-376), the cases Compose's
/// KozmosFileUploadStatusPaparazziTest draws: the drop area and the button
/// form, labelled and with a message, in each status, light and dark; and a
/// refused pick in error (GAP-280). The drop area and the button are edged in
/// the status's colour, danger 600, alert 800 or success 800, and the label
/// and the message are its text role (decision 255). Files held stay under
/// the drop area or the button, as React's.
final class KozmosFileUploadStatusSnapshotTests: XCTestCase {
    private struct Statuses: View {
        let variant: KozmosFileUploadVariant

        var body: some View {
            VStack(alignment: .leading, spacing: 20) {
                ForEach([KozmosInputStatus.default, .warning, .success, .error], id: \.self) { status in
                    KozmosFileUpload(browseLabel: variant == .button ? "Add logo" : nil, variant: variant,
                                     label: "Client logo", helperText: "PNG or SVG, up to 2 MB.", status: status)
                }
            }
            .padding(16)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            .background(KozmosColors.semanticsSurface0)
        }
    }

    @MainActor private func assertRendered(
        _ view: some View,
        named name: String,
        dark: Bool,
        file: StaticString = #file,
        testName: String = #function,
        line: UInt = #line
    ) {
        assertSnapshot(
            of: UIHostingController(rootView: view),
            as: .image(on: .iPhone13, traits: UITraitCollection(userInterfaceStyle: dark ? .dark : .light)),
            named: "\(name)-\(dark ? "dark" : "light")",
            file: file,
            testName: testName,
            line: line
        )
    }

    @MainActor func testTheDropAreaInEachStatus() {
        assertRendered(Statuses(variant: .dropzone), named: "dropzone", dark: false)
        assertRendered(Statuses(variant: .dropzone), named: "dropzone", dark: true)
    }

    @MainActor func testTheButtonInEachStatus() {
        assertRendered(Statuses(variant: .button), named: "button", dark: false)
        assertRendered(Statuses(variant: .button), named: "button", dark: true)
    }

    /// A refused pick is said in error over the helper text, and the drop
    /// area is edged in danger 600, whatever the product's status.
    @MainActor func testARefusedPickIsSaidInError() {
        let refused = KozmosFileUpload(holding: [], refusal: "Select up to 3 files.", label: "Floor plans",
                                       helperText: "PDF or PNG.", status: .success)
            .padding(16)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            .background(KozmosColors.semanticsSurface0)
        assertRendered(refused, named: "refused", dark: false)
    }

    /// Files held under the drop area and the button, in error: the drop
    /// area and the button stay, edged in danger 600, with the files listed
    /// 12 under them, 8 apart, and the words under the list, as React's
    /// (GAP-376). Each is React's row (`FILE_UPLOAD_ITEM_CLASS`): edged in
    /// the container border on the card, its icon, its name, its size and
    /// its remove button.
    @MainActor func testTheFilesHeldUnderTheDropAreaAndTheButton() {
        let plan = URL(fileURLWithPath: "/private/tmp/Grundriss Ebene 2.pdf")
        let site = URL(fileURLWithPath: "/private/tmp/Lageplan.pdf")
        let sizes: [URL: Int64] = [plan: 1_536_000, site: 2048]
        let held = VStack(alignment: .leading, spacing: 20) {
            KozmosFileUpload(holding: [plan, site], sizes: sizes, label: "Floor plans",
                             errorMessage: "Upload the signed plans.")
            KozmosFileUpload(holding: [plan], sizes: sizes, variant: .button, label: "Signed plan",
                             errorMessage: "Upload the signed plan.")
        }
        .padding(16)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .background(KozmosColors.semanticsSurface0)
        assertRendered(held, named: "held", dark: false)
        assertRendered(held, named: "held", dark: true)
    }
}
#endif
