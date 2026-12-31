import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-533: a checkable tree's row whose check is off and which opens as any
/// row does: a client that already has a role, whose sites can still be
/// checked. Its box alone is drawn disabled; what would check it opens it;
/// no parent counts it, and it keeps the check the app gave it. The rules are
/// read apart from the drawing, so they run on a Mac as well.
final class KozmosTreeCheckDisabledTests: XCTestCase {
    private static let clients = [
        KozmosTreeNode(id: "acme", value: "Acme", children: [
            KozmosTreeNode(id: "acme-hq", value: "Acme HQ"),
            KozmosTreeNode(id: "acme-lab", value: "Acme Lab", isCheckDisabled: true),
        ], isCheckDisabled: true),
        KozmosTreeNode(id: "globex", value: "Globex", children: [
            KozmosTreeNode(id: "globex-east", value: "Globex East"),
            KozmosTreeNode(id: "globex-west", value: "Globex West", count: 3, isCheckDisabled: true),
        ]),
        KozmosTreeNode(id: "initech", value: "Initech", isCheckDisabled: true),
    ]

    private func toggled(_ id: String, _ checked: Set<String>, _ rule: KozmosTreeCheckRule) -> Set<String> {
        KozmosTreeChecks.toggle(id, in: Self.clients, checked: checked, rule: rule)
    }

    func testANodesCheckIsOnUnlessSaid() {
        XCTAssertFalse(KozmosTreeNode(value: "Acme").isCheckDisabled)
        XCTAssertFalse(KozmosTreeNode(value: "Acme", count: 3).isCheckDisabled)
        XCTAssertTrue(KozmosTreeNode(value: "Acme", count: 3, isCheckDisabled: true).isCheckDisabled)
        XCTAssertFalse(KozmosTreeNode(value: "Acme", isCheckDisabled: true).isDisabled, "the row is closed with its check")
    }

    /// Checking a site leaves the client's check as the app has it, and the
    /// other way round, where a check that is on would be cleared.
    func testItKeepsTheCheckTheAppGaveIt() {
        XCTAssertEqual(toggled("acme-hq", ["acme"], .exclusive), ["acme", "acme-hq"])
        XCTAssertEqual(toggled("globex", ["globex-east", "globex-west"], .exclusive), ["globex", "globex-west"])
    }

    /// A parent is mixed, checked and cleared by the rows that can be checked.
    func testNoParentCountsIt() {
        func state(_ checked: Set<String>) -> KozmosCheckboxState {
            KozmosTreeChecks.state(of: "globex", in: Self.clients, checked: checked, rule: .independent)
        }
        XCTAssertEqual(state(["globex-east"]), .unchecked, "its one row that can be checked is: nothing is mixed")
        XCTAssertEqual(state(["globex-west"]), .unchecked, "a check that is off made its parent mixed")
        XCTAssertEqual(state(["globex", "globex-east"]), .checked)
        XCTAssertEqual(toggled("globex", ["globex", "globex-east", "globex-west"], .independent), ["globex-west"])
        XCTAssertEqual(KozmosTreeChecks.enabledRows(below: Self.clients[0]), ["acme-hq"])
    }

    /// What would check it writes nothing: a tap, Space or Return on the row.
    func testATapWritesNoCheck() throws {
        var writes: [Set<String>] = []
        let binding = Binding<Set<String>>(get: { ["initech"] }, set: { writes.append($0) })
        let tree = KozmosTree(nodes: Self.clients, divided: false, selection: binding, checkable: true, expanded: [[0], [1]])
        let rows = KozmosTree.visibleRows(Self.clients, expanded: [[0], [1]])
        for id in ["acme", "acme-lab", "initech"] {
            let row = try XCTUnwrap(rows.first { $0.node.id == id })
            XCTAssertTrue(row.isSelectable, "\(id) takes no focus")
            tree.activate(row, rows: rows, modifiers: [])
            tree.toggleCheck(row)
        }
        XCTAssertEqual(writes, [], "a check that is off was written")
        // Any other tree selects the row as it did.
        let plain = KozmosTree(nodes: Self.clients, divided: false, selection: binding, expanded: [[0]])
        plain.activate(try XCTUnwrap(rows.first { $0.node.id == "acme" }), rows: rows, modifiers: [])
        XCTAssertEqual(writes, [["acme"]], "a tree with no checks took notice of it")
    }

    func testTheRowSaysItsCheckCannotBeChanged() {
        XCTAssertEqual(KozmosTreeChecks.spokenValue(checked: .unchecked, isParent: true, open: false, fixed: true),
                       "Unchecked, Cannot be changed, Collapsed")
        XCTAssertEqual(KozmosTreeChecks.spokenValue(checked: .checked, isParent: false, open: false, fixed: true),
                       "Checked, Cannot be changed")
        XCTAssertEqual(KozmosTreeChecks.spokenValue(checked: .checked, isParent: true, open: true), "Checked, Expanded")
    }

    // MARK: - Drawing

    @MainActor private func draw(_ node: KozmosTreeNode, checked: KozmosCheckboxState?, _ scheme: ColorScheme) throws -> DrawnPixels {
        try DrawnPixels.draw(
            KozmosTreeDividedRow(node: node, depth: 0, isParent: true, open: false, density: .default, bleed: 0, divided: false,
                                 checked: checked) {}
                .frame(width: 280).background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme), scale: 3)
    }

    /// The box is the disabled one, checked or not, and the name, the count
    /// and the chevron are drawn as on any row.
    @MainActor func testItsBoxAloneIsDrawnDisabled() throws {
        for scheme in [ColorScheme.light, .dark] {
            for checked in [KozmosCheckboxState.unchecked, .checked, .indeterminate] {
                let on = try draw(KozmosTreeNode(id: "a", value: "Acme", count: 3), checked: checked, scheme)
                let off = try draw(KozmosTreeNode(id: "a", value: "Acme", count: 3, isCheckDisabled: true), checked: checked, scheme)
                let box = CGRect(x: 8 + 16 + 8 - 1, y: 0, width: 22, height: on.size.height)
                for (part, region) in [("before the box", CGRect(x: 0, y: 0, width: box.minX, height: box.height)),
                                       ("after it", CGRect(x: box.maxX, y: 0, width: 280 - box.maxX, height: box.height))] {
                    XCTAssertLessThanOrEqual(try XCTUnwrap(off.cropped(to: region).largestDifference(from: on.cropped(to: region))), 1,
                                             "\(part) changed, \(checked), \(scheme)")
                }
                let ground = KozmosColors.primitivesColorsBackground0
                let expected = try DrawnPixels.draw(KozmosTreeCheckBox(state: checked, disabled: true).background(ground)
                    .environment(\.colorScheme, scheme), scale: 3)
                let drawn = off.cropped(to: CGRect(x: 32, y: (box.height - 20) / 2, width: 20, height: 20))
                XCTAssertLessThanOrEqual(try XCTUnwrap(drawn.largestDifference(from: expected)), 3, "the box, \(checked), \(scheme)")
            }
            // In a tree with no checks it changes nothing.
            let plain = try draw(KozmosTreeNode(id: "a", value: "Acme"), checked: nil, scheme)
            let same = try draw(KozmosTreeNode(id: "a", value: "Acme", isCheckDisabled: true), checked: nil, scheme)
            XCTAssertLessThanOrEqual(try XCTUnwrap(same.largestDifference(from: plain)), 1)
        }
    }

    #if os(iOS)
    // MARK: - VoiceOver

    /// The row says its check cannot be changed, is a button and no toggle,
    /// as its activation opens it, and stays enabled, or VoiceOver could not
    /// open it. `InteractionTests` opens one by touch.
    @MainActor func testTheRowIsAButtonAndNoToggle() async throws {
        func row(_ name: String, off: Bool) -> KozmosTreeDividedRow {
            KozmosTreeDividedRow(node: KozmosTreeNode(value: name, isCheckDisabled: off), depth: 0, isParent: true, open: false,
                                 density: .default, bleed: 0, divided: false, checked: .unchecked) {}
        }
        try await inspectAccessibility(VStack(spacing: 0) { row("Acme", off: true); row("Globex", off: false) }) { window in
            let rows = self.accessibilityElements(window)
            XCTAssertEqual(rows.map { $0.accessibilityLabel ?? "" }, ["Acme", "Globex"])
            XCTAssertEqual(rows.map { $0.accessibilityValue ?? "" }, ["Unchecked, Cannot be changed, Collapsed", "Unchecked, Collapsed"])
            XCTAssertTrue(rows.allSatisfy { $0.accessibilityTraits.contains(.button) && !$0.accessibilityTraits.contains(.notEnabled) })
            if #available(iOS 17, *) {
                XCTAssertEqual(rows.map { $0.accessibilityTraits.contains(.toggleButton) }, [false, true])
            }
        }
    }

    // MARK: - Words below the name (GAP-505)

    /// Words below a name stand 4 under it, at either density: a row of the
    /// two is 52, or 48 compact, and the lines are 4 further apart than their
    /// own heights.
    @MainActor func testWordsBelowTheNameStand4UnderIt() throws {
        for (density, height) in [(KozmosTreeDensity.default, 52.0), (.compact, 48)] {
            let row = KozmosTreeDividedRow(node: KozmosTreeNode(value: "Bean & Leaf", meta: "Changes awaiting publish"), depth: 0,
                                           isParent: false, open: false, density: density, bleed: 0, divided: false,
                                           metaPlacement: .below) {}
            let drawn = UIHostingController(rootView: row).sizeThatFits(in: CGSize(width: 320, height: 1000)).height
            // 6, or 4 compact, above and below 20, 4 and 16.
            XCTAssertEqual(drawn, height, accuracy: 0.5, "\(density)")
            // Beside the name they take no more room than the name does.
            let inline = KozmosTreeDividedRow(node: KozmosTreeNode(value: "Bean & Leaf", meta: "Changes"), depth: 0,
                                              isParent: false, open: false, density: density, bleed: 0, divided: false) {}
            XCTAssertEqual(UIHostingController(rootView: inline).sizeThatFits(in: CGSize(width: 320, height: 1000)).height, 44, accuracy: 0.5)
        }
    }
    #endif
}
