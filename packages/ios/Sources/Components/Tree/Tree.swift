import SwiftUI
#if os(macOS)
import AppKit
#elseif canImport(GameController)
import GameController
#endif

public enum KozmosTreeDensity {
    case `default`
    case compact

    var verticalPadding: CGFloat {
        switch self {
        case .default:
            return KozmosDimensions.primitivesLayoutSpacing75
        case .compact:
            return KozmosDimensions.primitivesLayoutSpacing50
        }
    }

    /// A row's height: 44 at either density, the least a touch target is;
    /// compact takes its padding in, not its height.
    var rowHeight: CGFloat { 44 }

    /// A section heading's least height: 32, 24 compact.
    var sectionMinHeight: CGFloat {
        switch self {
        case .default:
            return KozmosDimensions.primitivesLayoutSpacing400
        case .compact:
            return KozmosDimensions.primitivesLayoutSpacing300
        }
    }
}

/// How many rows a tree's selection holds (GAP-151).
public enum KozmosTreeSelectionMode {
    /// One row: a tap selects it. With no `selection` bound, the tree draws
    /// no selection, as it always has.
    case single
    /// A set of rows: a tap adds or removes the row; with a hardware keyboard,
    /// Shift selects the rows from the last one picked to this one, and
    /// Command adds or removes this one, as iPadOS's and the Mac's lists do.
    case multiple
}

/// Where a row's `meta` is drawn (GAP-107).
public enum KozmosTreeMetaPlacement {
    /// After the name, on its line: the name is cut short to make room.
    case inline
    /// On a second line under the name, which is never cut short for it.
    case below
}

/// How a checkable tree's checks on a row and the rows under it go together
/// (GAP-277).
public enum KozmosTreeCheckRule {
    /// A row and the rows above or below it are never checked together:
    /// checking a client clears its sites, and checking a site its client.
    case exclusive
    /// Every row's check is its own.
    case independent
}

/// How a selected row's fill is drawn (GAP-217, decision 196), as React's
/// `rowFill`: an inset pill, as a navigation tree has it, or a band with no
/// corners across the panel, as the Dashboard's Map Content tree draws it.
public enum KozmosTreeRowFill: Hashable, Sendable {
    /// The default: a pill on the control radius (16), the tree's own width,
    /// inside the bleed, as React's `rounded-control` row.
    case inset
    /// A band with no corners across the row and its bleed on both sides,
    /// over an open row's surface, with or without `divided`.
    case band

    /// The selected fill's shape: its corners, and how far past the tree it
    /// reaches on each side.
    struct Shape: Equatable {
        let cornerRadius: CGFloat
        let reachesBleed: Bool
        let outset: CGFloat
    }

    func selectedFill(bleed: CGFloat) -> Shape {
        switch self {
        case .inset:
            return Shape(cornerRadius: KozmosDimensions.semanticsRadiusControl, reachesBleed: false, outset: 0)
        case .band:
            return Shape(cornerRadius: 0, reachesBleed: true, outset: max(0, bleed))
        }
    }

    /// The focus ring's corners: the fill's, so a band's ring is square.
    var focusRingRadius: CGFloat { selectedFill(bleed: 0).cornerRadius }

    /// What the row's outer box, the one that reaches the bleed, is filled
    /// with.
    enum OuterFill: Equatable { case none, openSurface, hoverFill }

    func outerFillRole(selected: Bool, divided: Bool, open: Bool) -> OuterFill {
        if self == .band, selected { return .hoverFill }
        return divided && open ? .openSurface : .none
    }

    /// The mark at the start of a divided tree's selected band (GAP-329), a
    /// rail item's bar: 2 wide in theme 600, the row's height without its
    /// stroke, at the bleed's edge. Beside an open row's surface the band's
    /// fill alone hardly shows.
    static let markWidth: CGFloat = 2

    func isMarked(selected: Bool, divided: Bool) -> Bool { self == .band && selected && divided }
}

/// Where a row's disclosure is drawn (GAP-277).
public enum KozmosTreeDisclosurePosition {
    /// Before the row's name, as every tree has it.
    case start
    /// At the row's end, after its name and meta.
    case end
}

/// The words VoiceOver hears of a row's state (GAP-627), for an app in another
/// language: English by default, as the row's own words are the app's. SwiftUI
/// has no state of its own for an open or a mixed row, so each is said in words.
public struct KozmosTreeStateLabels: Equatable, Sendable {
    /// A checkable row's check.
    public var checked: String
    public var unchecked: String
    /// A parent with only some of what is under it checked.
    public var mixed: String
    /// A row whose check is off (`KozmosTreeNode.isCheckDisabled`).
    public var checkDisabled: String
    /// Whether a parent is open.
    public var expanded: String
    public var collapsed: String
    /// VoiceOver's action on a checkable parent, whose activation checks it.
    public var expand: String
    public var collapse: String

    public init(
        checked: String = "Checked",
        unchecked: String = "Unchecked",
        mixed: String = "Mixed",
        checkDisabled: String = "Cannot be changed",
        expanded: String = "Expanded",
        collapsed: String = "Collapsed",
        expand: String = "Expand",
        collapse: String = "Collapse"
    ) {
        self.checked = checked
        self.unchecked = unchecked
        self.mixed = mixed
        self.checkDisabled = checkDisabled
        self.expanded = expanded
        self.collapsed = collapsed
        self.expand = expand
        self.collapse = collapse
    }
}

/// When a row's actions show (GAP-467), as React's `actionsVisibility`.
public enum KozmosTreeActionsVisibility: Hashable, Sendable {
    /// On the row that is selected, has the keyboard's focus or is under a
    /// pointer. Hidden, they keep their room and VoiceOver still reaches them;
    /// a finger's press there is the row's.
    case auto
    /// On every row: nothing hovers over a phone.
    case always
}

/// One item of a tree: its name, its children, and what is drawn beside it.
/// Named KozmosTreeNode since decision 274; `Node` was too wide a name for a
/// module's top level.
public struct KozmosTreeNode: Identifiable, Hashable {
    /// The node's id, which a tree's selection holds. A product that keeps a
    /// selection across rebuilding its nodes gives each one its own, stable
    /// id; with none, the node gets a new one each time it is made.
    public let id: String
    public let value: String
    public let children: [KozmosTreeNode]?
    /// Words about the item after its name, or under it with
    /// `metaPlacement: .below`: "Changes awaiting publish".
    public let meta: String?
    /// A number drawn after the name in a pill: how many items a parent or a
    /// section holds. Given as text, it is drawn as given; given as a number,
    /// this is its digits and `countValue` the number.
    public let count: String?
    /// The count given as a number: drawn grouped as the app's language
    /// writes it, 13,031 in English and 13.031 in German.
    public let countValue: Int?
    /// A section heading (GAP-151): its `value` and `count` drawn as a
    /// heading, and its `children` drawn under it at the section's own depth.
    /// Always open; never selected, focused or expanded.
    public let isSection: Bool
    /// The row is drawn in the disabled grey and cannot be picked; ranges skip
    /// it.
    public let isDisabled: Bool
    /// In a checkable tree, a row whose check cannot be changed but which opens
    /// as any row does (GAP-533): a client that already has a role, whose sites
    /// can still be checked. Its box alone is drawn disabled, with the check
    /// the app gave it, and VoiceOver hears "Cannot be changed" after the
    /// check. A tap, Space and Return open and close it instead, and neither a
    /// parent's mixed state nor the checking of its rows counts it. Say why in
    /// `meta`. `isDisabled` closes the whole row.
    public let isCheckDisabled: Bool
    /// The row's own icon (GAP-467), by the name `KozmosIcon` takes it:
    /// "building-01". Drawn 16 in the muted grey, for the eye alone. With none
    /// a parent has a folder and a leaf a file; an empty name draws no icon,
    /// and the name begins where it was.
    public let icon: String?

    public init(
        id: String? = nil,
        value: String,
        children: [KozmosTreeNode]? = nil,
        meta: String? = nil,
        count: String? = nil,
        isSection: Bool = false,
        isDisabled: Bool = false,
        isCheckDisabled: Bool = false,
        icon: String? = nil
    ) {
        self.id = id ?? UUID().uuidString
        self.value = value
        self.children = children
        self.meta = meta
        self.count = count
        self.countValue = nil
        self.isSection = isSection
        self.isDisabled = isDisabled
        self.isCheckDisabled = isCheckDisabled
        self.icon = icon
    }

    /// A node whose count is a number, drawn grouped as the app's language
    /// writes it: 13,031 in English, 13.031 in German.
    public init(
        id: String? = nil,
        value: String,
        children: [KozmosTreeNode]? = nil,
        meta: String? = nil,
        count: Int,
        isSection: Bool = false,
        isDisabled: Bool = false,
        isCheckDisabled: Bool = false,
        icon: String? = nil
    ) {
        self.id = id ?? UUID().uuidString
        self.value = value
        self.children = children
        self.meta = meta
        self.count = String(count)
        self.countValue = count
        self.isSection = isSection
        self.isDisabled = isDisabled
        self.isCheckDisabled = isCheckDisabled
        self.icon = icon
    }

    /// The count as drawn: a number grouped as `locale` writes it, text as
    /// given; nil with no count.
    func displayedCount(_ locale: Locale) -> String? {
        guard let countValue else { return count }
        let formatter = NumberFormatter()
        formatter.numberStyle = .decimal
        formatter.locale = locale
        return formatter.string(from: NSNumber(value: countValue)) ?? count
    }

    /// A section heading (GAP-151) over `children`, which are drawn at the
    /// section's own depth: Map Content's POI, Interior asset, Structural and
    /// Virtual under a level, each with its count.
    public static func section(_ value: String, id: String? = nil, count: String? = nil, children: [KozmosTreeNode]) -> KozmosTreeNode {
        KozmosTreeNode(id: id, value: value, children: children, count: count, isSection: true)
    }

    /// A section heading whose count is a number, drawn grouped as the app's
    /// language writes it.
    public static func section(_ value: String, id: String? = nil, count: Int, children: [KozmosTreeNode]) -> KozmosTreeNode {
        KozmosTreeNode(id: id, value: value, children: children, count: count, isSection: true)
    }
}

public struct KozmosTree: View {
    let nodes: [KozmosTreeNode]
    let density: KozmosTreeDensity
    let divided: Bool
    let bleed: CGFloat
    let selectionMode: KozmosTreeSelectionMode
    let selection: Binding<Set<String>>?
    let metaPlacement: KozmosTreeMetaPlacement
    let checkable: Bool
    let checkRule: KozmosTreeCheckRule
    let disclosurePosition: KozmosTreeDisclosurePosition
    let rowFill: KozmosTreeRowFill
    let contextMenu: ((KozmosTreeNode) -> KozmosMenuContent?)?
    let onContextMenuSelect: (KozmosTreeNode, KozmosMenuItem) -> Void
    /// The tree's name, "Tree" by default, as React's `ariaLabel` names its
    /// `role="tree"` (decision 271).
    let label: String
    /// The open parents' ids, where the app holds them (GAP-467).
    let expandedIds: Binding<Set<String>>?
    let indent: CGFloat
    let renderMeta: ((KozmosTreeNode) -> AnyView?)?
    let renderActions: ((KozmosTreeNode) -> AnyView?)?
    let actionsVisibility: KozmosTreeActionsVisibility
    let stateLabels: KozmosTreeStateLabels
    /// Set by `choosing(_:)`: the tree is the list a field picks from.
    private var choice: KozmosTreeChoice?

    /// The open parents of a tree that holds them itself, by their place in the tree: a node's id is new each
    /// time a product builds its nodes without ids, its place is not.
    @State private var expanded: Set<[Int]> = []
    /// The selection of a multiple tree with no `selection` bound.
    @State private var ownSelection: Set<String> = []
    /// Where a Shift range starts: the last row picked on its own.
    @State private var anchor: String?
    /// The row the keyboard is on.
    @State private var focusedID: String?
    @State private var typed = ""
    @State private var typedAt = Date.distantPast
    /// The tree's height, for a page of rows.
    @State private var viewHeight: CGFloat = 0
    @FocusState private var treeFocused: Bool
    /// A key has moved the row: a list a finger opened has the keyboard, and
    /// draws no ring until then.
    @State private var isKeyed = false
    @AccessibilityFocusState private var spokenID: String?
    @Environment(\.layoutDirection) private var layoutDirection
    @Environment(\.kozmosTreeRowRealised) private var rowRealised

    /// - Parameters:
    ///   - divided: A stroke in the border role under every row, and an open
    ///     parent row on a surface of its own, background 50 (GAP-201): a
    ///     tree of records, as Pointr Cloud's Map Content tree draws its
    ///     buildings and levels, rather than a navigation tree. The stroke is
    ///     under the row, outside its height, so a divided row is a point
    ///     taller.
    ///   - bleed: How far a divided row's stroke and an open row's surface
    ///     reach past the tree on each side, so they run to the panel's edges
    ///     while the rows stay where they are: the panel's own padding, 16 in
    ///     a panel. 0 by default, the tree's own edges.
    ///   - selectionMode: One row, or a set of rows (GAP-151).
    ///   - selection: The ids of the selected rows. Unbound, a single tree
    ///     draws no selection and a multiple tree keeps its own.
    ///   - metaPlacement: A row's `meta` after its name, or under it
    ///     (GAP-107).
    ///   - checkable: A checkbox on every row (GAP-277), its checks the ids
    ///     in `selection` (unbound, the tree keeps its own): a tap, Space or
    ///     Return checks or clears the row, and its chevron and the arrows
    ///     open and close it. Shift ranges and Command-A do not apply, and
    ///     closing a parent leaves its rows' checks.
    ///   - checkRule: `.exclusive`, the default, clears a row's ancestors'
    ///     and descendants' checks as it is checked; `.independent` leaves
    ///     them.
    ///   - disclosurePosition: The chevron before the name, or at the row's
    ///     end (GAP-277).
    ///   - rowFill: `.inset`, the default, draws a selected row as a pill on
    ///     the control radius inside the tree; `.band` as a band with no
    ///     corners across the row and its bleed (GAP-217, decision 196).
    ///   - contextMenu: The menu a row opens on a long press, or a secondary
    ///     click on iPad and Mac, as `kozmosContextMenu` draws it; nil for a
    ///     row with none.
    ///   - onContextMenuSelect: Called with the row and the item picked.
    ///   - label: The tree's name, "Tree" by default, as React's `ariaLabel`
    ///     (decision 271): the rows are one container of that name.
    ///     Give the product's own words, "Map content".
    ///   - expandedIds: The ids of the open parents, for an app that holds them
    ///     (GAP-467): to open a tree at a place, or to keep it open across
    ///     screens. A press then only asks, and the tree draws what the app
    ///     answers. The rows of a parent the app closes leave a multiple tree's
    ///     selection. Unbound, the tree holds them itself.
    ///   - indent: How far each level stands in from the one above it: 20.
    ///   - renderMeta: What to draw in a row's `meta`'s place, where words are
    ///     not enough: a Tag. A node's own `meta` wins; nil for a row with none.
    ///   - renderActions: A row's own buttons, at its end, before a chevron that
    ///     is at the end: `AnyView(KozmosIconButton(…))`, or a `Group` of them.
    ///     Each is a stop of its own for VoiceOver, and a press on one is not
    ///     the row's. An icon's button takes 44 of the row and makes it no
    ///     taller; nil for a row with none.
    ///   - actionsVisibility: `.always`, or `.auto` to show them only on the
    ///     row in use.
    ///   - stateLabels: The words VoiceOver hears of a row's state, English by
    ///     default (GAP-627).
    ///
    /// The tree is its own scroller, and draws only the rows in view: a tree
    /// of thousands of items scrolls as one of ten does.
    public init(
        nodes: [KozmosTreeNode],
        density: KozmosTreeDensity = .default,
        divided: Bool = false,
        bleed: CGFloat = 0,
        selectionMode: KozmosTreeSelectionMode = .single,
        selection: Binding<Set<String>>? = nil,
        metaPlacement: KozmosTreeMetaPlacement = .inline,
        checkable: Bool = false,
        checkRule: KozmosTreeCheckRule = .exclusive,
        disclosurePosition: KozmosTreeDisclosurePosition = .start,
        rowFill: KozmosTreeRowFill = .inset,
        contextMenu: ((KozmosTreeNode) -> KozmosMenuContent?)? = nil,
        onContextMenuSelect: @escaping (KozmosTreeNode, KozmosMenuItem) -> Void = { _, _ in },
        label: String = "Tree",
        expandedIds: Binding<Set<String>>? = nil,
        indent: CGFloat = 20,
        renderMeta: ((KozmosTreeNode) -> AnyView?)? = nil,
        renderActions: ((KozmosTreeNode) -> AnyView?)? = nil,
        actionsVisibility: KozmosTreeActionsVisibility = .always,
        stateLabels: KozmosTreeStateLabels = KozmosTreeStateLabels()
    ) {
        self.nodes = nodes
        self.density = density
        self.divided = divided
        self.bleed = max(0, bleed)
        self.selectionMode = selectionMode
        self.selection = selection
        self.metaPlacement = metaPlacement
        self.checkable = checkable
        self.checkRule = checkRule
        self.disclosurePosition = disclosurePosition
        self.rowFill = rowFill
        self.contextMenu = contextMenu
        self.onContextMenuSelect = onContextMenuSelect
        self.label = label
        self.expandedIds = expandedIds
        self.indent = max(0, indent)
        self.renderMeta = renderMeta
        self.renderActions = renderActions
        self.actionsVisibility = actionsVisibility
        self.stateLabels = stateLabels
    }

    /// A tree with these parents open, by their place: for tests.
    init(
        nodes: [KozmosTreeNode],
        density: KozmosTreeDensity = .default,
        divided: Bool,
        bleed: CGFloat = 0,
        selectionMode: KozmosTreeSelectionMode = .single,
        selection: Binding<Set<String>>? = nil,
        metaPlacement: KozmosTreeMetaPlacement = .inline,
        checkable: Bool = false,
        checkRule: KozmosTreeCheckRule = .exclusive,
        rowFill: KozmosTreeRowFill = .inset,
        expanded: Set<[Int]>
    ) {
        self.init(nodes: nodes, density: density, divided: divided, bleed: bleed, selectionMode: selectionMode,
                  selection: selection, metaPlacement: metaPlacement, checkable: checkable, checkRule: checkRule,
                  rowFill: rowFill)
        self._expanded = State(initialValue: expanded)
    }

    /// The tree as the list a field picks one row from (GAP-322). It opens at
    /// the choice, which its `selection` holds, and has the keyboard.
    func choosing(_ choice: KozmosTreeChoice) -> Self {
        var tree = self
        tree.choice = choice
        return tree
    }

    public var body: some View {
        let rows = Self.visibleRows(nodes, isOpen: isOpen)
        ScrollViewReader { proxy in
            ScrollView {
                // Lazy over the flattened rows: only those in view are made.
                LazyVStack(alignment: .leading, spacing: 0) {
                    ForEach(rows) { row in
                        rowView(row, rows: rows)
                            .id(row.path)
                    }
                }
                .padding(.horizontal, choice == nil ? 0 : KozmosOptionPanel.inset)
                .background {
                    if choice != nil {
                        GeometryReader { Color.clear.preference(key: KozmosTreeContentHeight.self, value: $0.size.height) }
                    }
                }
            }
            .background(GeometryReader { geometry in
                Color.clear
                    .onAppear { viewHeight = geometry.size.height }
                    .onChange(of: geometry.size.height) { viewHeight = $0 }
            })
            .modifier(KozmosTreeKeyboard(focused: $treeFocused) { key, modifiers in
                handle(key, modifiers: modifiers, rows: rows, proxy: proxy)
            } onType: { text in
                typeAhead(text, rows: rows, proxy: proxy)
            })
            .onAppear {
                guard choice != nil else { return }
                treeFocused = true
                guard let start = rows.first(where: { currentSelection.contains($0.node.id) }) else {
                    focusedID = rows.first(where: \.isSelectable)?.node.id
                    return
                }
                focusedID = start.node.id
                // Once its rows are there to go to.
                DispatchQueue.main.async {
                    proxy.scrollTo(start.path)
                    spokenID = start.node.id
                }
            }
        }
        // The app closed a parent: its rows leave a multiple tree's selection
        // now, and not as the press asked for it.
        .onChange(of: expandedIds?.wrappedValue) { [before = expandedIds?.wrappedValue] after in
            guard selectionMode == .multiple, !checkable, let before, let after else { return }
            setSelection(KozmosTreeSelection.hiding(closed: before.subtracting(after), in: nodes, from: currentSelection))
        }
        // One container named as React's tree is (decision 271).
        .kozmosNamedRegion(label)
        // Wider than its slot by the bleed on each side, so the strokes and
        // the surface reach the panel's edges; each row takes it back inside.
        .padding(.horizontal, -bleed)
    }

    // MARK: - Rows

    /// A row of the tree, flattened in reading order.
    struct Row: Identifiable {
        let path: [Int]
        let node: KozmosTreeNode
        /// Its indent: a section adds none to its items.
        let depth: Int
        var id: [Int] { path }
        var isParent: Bool { !node.isSection && !(node.children ?? []).isEmpty }
        /// A row a selection, a range or the keyboard can land on.
        var isSelectable: Bool { !node.isSection && !node.isDisabled }
    }

    /// The rows the tree draws: every root, the children of each open parent
    /// under it, and every section's items, at the section's depth.
    static func visibleRows(_ nodes: [KozmosTreeNode], expanded: Set<[Int]>) -> [Row] {
        visibleRows(nodes) { expanded.contains($0.path) }
    }

    static func visibleRows(_ nodes: [KozmosTreeNode], isOpen: (Row) -> Bool) -> [Row] {
        var rows: [Row] = []
        appendRows(nodes, isOpen: isOpen, prefix: [], depth: 0, to: &rows)
        return rows
    }

    private static func appendRows(_ nodes: [KozmosTreeNode], isOpen: (Row) -> Bool, prefix: [Int], depth: Int, to rows: inout [Row]) {
        for (index, node) in nodes.enumerated() {
            let path = prefix + [index]
            let row = Row(path: path, node: node, depth: depth)
            rows.append(row)
            if node.isSection {
                appendRows(node.children ?? [], isOpen: isOpen, prefix: path, depth: depth, to: &rows)
            } else if row.isParent, isOpen(row) {
                appendRows(node.children ?? [], isOpen: isOpen, prefix: path, depth: depth + 1, to: &rows)
            }
        }
    }

    /// The row a row is under, past any section between them: where the
    /// left arrow goes, as React's and Compose's parentId does.
    static func parentRow(of row: Row, in rows: [Row]) -> Row? {
        var path = row.path
        while path.count > 1 {
            path.removeLast()
            guard let ancestor = rows.first(where: { $0.path == path }) else { return nil }
            if !ancestor.node.isSection { return ancestor }
        }
        return nil
    }

    /// The paths of every parent beside `row`: its siblings under the same
    /// parent, a section's items counted with the sections beside them (`*`,
    /// as the APG tree pattern has it).
    static func siblingParents(of row: Row, in nodes: [KozmosTreeNode]) -> [[Int]] {
        siblingParentRows(of: row, in: nodes).map(\.path)
    }

    private static func siblingParentRows(of row: Row, in nodes: [KozmosTreeNode]) -> [Row] {
        // The path of the parent the siblings hang from, past any sections.
        var parentPath = row.path
        parentPath.removeLast()
        func node(at path: [Int]) -> KozmosTreeNode? {
            var level = nodes
            var found: KozmosTreeNode?
            for index in path {
                guard level.indices.contains(index) else { return nil }
                found = level[index]
                level = found?.children ?? []
            }
            return found
        }
        while let section = node(at: parentPath), section.isSection { parentPath.removeLast() }
        let siblings = parentPath.isEmpty ? nodes : (node(at: parentPath)?.children ?? [])
        var parents: [Row] = []
        func collect(_ level: [KozmosTreeNode], prefix: [Int]) {
            for (index, sibling) in level.enumerated() {
                let path = prefix + [index]
                if sibling.isSection {
                    collect(sibling.children ?? [], prefix: path)
                } else if !(sibling.children ?? []).isEmpty, !sibling.isDisabled {
                    parents.append(Row(path: path, node: sibling, depth: row.depth))
                }
            }
        }
        collect(siblings, prefix: parentPath)
        return parents
    }

    /// The rows a divided tree draws (GAP-201): the same rows as any tree's.
    static func dividedRows(_ nodes: [KozmosTreeNode], expanded: Set<[Int]>) -> [Row] {
        visibleRows(nodes, expanded: expanded)
    }

    @ViewBuilder
    private func rowView(_ row: Row, rows: [Row]) -> some View {
        if row.node.isSection {
            KozmosTreeSectionRow(node: row.node, depth: row.depth, density: density, bleed: bleed, indent: indent)
                .onAppear { rowRealised?(row.node) }
        } else {
            let open = row.isParent && isOpen(row)
            KozmosTreeDividedRow(
                node: row.node, depth: row.depth, isParent: row.isParent, open: open, density: density, bleed: bleed,
                divided: divided, selected: selectionShown && currentSelection.contains(row.node.id),
                focused: treeFocused && focusedID == row.node.id && (choice == nil || isKeyed), metaPlacement: metaPlacement,
                checked: checkable
                    ? KozmosTreeChecks.state(of: row.node.id, in: nodes, checked: currentSelection, rule: checkRule)
                    : nil,
                disclosurePosition: disclosurePosition,
                rowFill: rowFill,
                indent: indent,
                metaView: row.node.meta == nil ? renderMeta?(row.node) : nil,
                actions: renderActions?(row.node),
                actionsVisibility: actionsVisibility,
                stateLabels: stateLabels,
                picks: choice != nil,
                // A checkable row's tap checks it: its chevron opens it. One
                // whose check is off opens at a tap anywhere (GAP-533).
                onDisclosure: (checkable && !row.node.isCheckDisabled || choice?.leavesOnly == false) && row.isParent && !row.node.isDisabled
                    ? { toggleOpen(row) } : nil
            ) {
                activate(row, rows: rows, modifiers: KozmosTreeHeldKeys.current())
            }
            .modifier(KozmosTreeRowSpoken(spoken: $spokenID, id: choice == nil ? nil : row.node.id))
            .modifier(KozmosTreeRowMenu(menu: contextMenu?(row.node)) { item in
                onContextMenuSelect(row.node, item)
            })
            .onAppear { rowRealised?(row.node) }
        }
    }

    // MARK: - Open rows

    private func isOpen(_ row: Row) -> Bool {
        expandedIds.map { $0.wrappedValue.contains(row.node.id) } ?? expanded.contains(row.path)
    }

    // MARK: - Selection (GAP-151)

    /// A checkable tree draws its selection as checks (GAP-277).
    private var selectionShown: Bool { !checkable && (selection != nil || selectionMode == .multiple) }

    /// Checks or clears `row` (GAP-277), by the tree's rule. What would check
    /// a row opens or closes one whose check is off (GAP-533).
    func toggleCheck(_ row: Row) {
        guard checkable, row.isSelectable else { return }
        focusedID = row.node.id
        if row.node.isCheckDisabled {
            if row.isParent { toggleOpen(row) }
            return
        }
        setSelection(KozmosTreeChecks.toggle(row.node.id, in: nodes, checked: currentSelection, rule: checkRule))
    }

    private var currentSelection: Set<String> { selection?.wrappedValue ?? ownSelection }

    private func setSelection(_ ids: Set<String>) {
        guard ids != currentSelection else { return }
        if let selection { selection.wrappedValue = ids } else { ownSelection = ids }
    }

    /// A tap, or Return: a parent opens or closes, unless Shift or Command
    /// is held, and the row is picked. The selection is written once, with
    /// what a closing parent hid taken out of it.
    func activate(_ row: Row, rows: [Row], modifiers: EventModifiers) {
        guard row.isSelectable else { return }
        // A checkable row's tap checks or clears it; the arrows open it.
        if checkable { return toggleCheck(row) }
        focusedID = row.node.id
        if let choice {
            if choice.leavesOnly, row.isParent { toggleOpen(row) } else { choice.onChoose(row.node) }
            return
        }
        var next = currentSelection
        if row.isParent, modifiers.isDisjoint(with: [.shift, .command]) { next = toggle(row, selection: next) }
        if selectionShown {
            let result = KozmosTreeSelection.pick(row.node.id, rows: rows, mode: selectionMode, modifiers: modifiers,
                                                  selection: next, anchor: anchor)
            anchor = result.anchor
            next = result.selection
        }
        setSelection(next)
    }

    /// Opens or closes `row`. Closing it in a multiple tree, its now hidden
    /// descendants leave the selection, which is returned for the caller to
    /// write once; a single tree keeps its one row, hidden or not.
    private func toggle(_ row: Row, selection: Set<String>) -> Set<String> {
        if let expandedIds {
            // Asked of the app, which may keep the row as it is.
            expandedIds.wrappedValue.formSymmetricDifference([row.node.id])
            return selection
        }
        if expanded.contains(row.path) {
            expanded.remove(row.path)
            // A checkable tree keeps its checks through a collapse.
            guard selectionMode == .multiple, !checkable else { return selection }
            return KozmosTreeSelection.hiding(row.node, from: selection)
        }
        expanded.insert(row.path)
        return selection
    }

    /// The arrows' open and close: the selection written at most once.
    func toggleOpen(_ row: Row) {
        setSelection(toggle(row, selection: currentSelection))
    }

    /// How many rows Page Up and Page Down move: those that fit in the tree,
    /// less one, so the row left behind is still in view; at least one. The
    /// same rule as React's and Compose's.
    static func pageSize(viewHeight: CGFloat, density: KozmosTreeDensity, divided: Bool) -> Int {
        let rowHeight = density.rowHeight + (divided ? 1 : 0)
        return max(1, Int((viewHeight / rowHeight).rounded(.down)) - 1)
    }

    private var pageSize: Int { Self.pageSize(viewHeight: viewHeight, density: density, divided: divided) }

    // MARK: - Keyboard

    private func handle(_ key: KozmosTreeKey, modifiers: EventModifiers, rows: [Row], proxy: ScrollViewProxy) -> Bool {
        let focused = focusedID.flatMap { id in rows.first { $0.node.id == id } }
            ?? rows.first { $0.isSelectable }
        guard let focused else { return false }
        isKeyed = true
        // A Space in the middle of a word is typed, not a selection.
        if key == .space, KozmosTreeSelection.spaceTypes(typed: typed, since: Date().timeIntervalSince(typedAt)) {
            _ = typeAhead(" ", rows: rows, proxy: proxy)
            return true
        }
        // A checkable row: Space and Return check or clear it (GAP-277).
        if checkable, key == .space || key == .activate {
            toggleCheck(focused)
            return true
        }
        switch key {
        case .expand, .collapse:
            let opening = (key == .expand) == (layoutDirection == .leftToRight)
            if focused.isParent, isOpen(focused) != opening {
                toggleOpen(focused)
            } else if opening, focused.isParent {
                return handle(.down, modifiers: [], rows: rows, proxy: proxy)
            } else if !opening, let parent = Self.parentRow(of: focused, in: rows), parent.isSelectable {
                anchor = parent.node.id
                move(to: parent.node.id, proxy: proxy, rows: rows)
            }
            return true
        case .expandSiblings:
            let parents = Self.siblingParentRows(of: focused, in: nodes)
            if let expandedIds {
                expandedIds.wrappedValue.formUnion(parents.map(\.node.id))
            } else {
                expanded.formUnion(parents.map(\.path))
            }
            return true
        case .activate:
            activate(focused, rows: rows, modifiers: [])
            return true
        case .space where choice != nil:
            activate(focused, rows: rows, modifiers: [])
            return true
        default:
            guard selectionShown || KozmosTreeKey.moves.contains(key) else { return false }
            let result = KozmosTreeSelection.key(key, rows: rows, mode: selectionMode, modifiers: modifiers,
                                                 focused: focused.node.id, selection: currentSelection, anchor: anchor,
                                                 page: pageSize)
            anchor = result.anchor
            if selectionShown { setSelection(result.selection) }
            move(to: result.focused, proxy: proxy, rows: rows)
            return true
        }
    }

    /// Printable keys move to the next row whose name starts with what was
    /// typed, as React's tree does.
    private func typeAhead(_ text: String, rows: [Row], proxy: ScrollViewProxy) -> Bool {
        isKeyed = true
        let now = Date()
        typed = now.timeIntervalSince(typedAt) > 0.5 ? text : typed + text
        typedAt = now
        guard let target = KozmosTreeSelection.typeAhead(typed, rows: rows, from: focusedID) else { return false }
        anchor = target
        move(to: target, proxy: proxy, rows: rows)
        return true
    }

    private func move(to id: String, proxy: ScrollViewProxy, rows: [Row]) {
        focusedID = id
        if let row = rows.first(where: { $0.node.id == id }) { proxy.scrollTo(row.path) }
    }
}

/// How a field picks one row of a tree (GAP-322).
struct KozmosTreeChoice {
    /// Only a row with none under it: a press on a parent opens or closes it.
    let leavesOnly: Bool
    let onChoose: (KozmosTreeNode) -> Void
}

/// How tall a tree's rows are, all of them, in the list of a field.
struct KozmosTreeContentHeight: PreferenceKey {
    static var defaultValue: CGFloat { 0 }
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = max(value, nextValue()) }
}

/// Where VoiceOver goes as a field's list opens.
private struct KozmosTreeRowSpoken: ViewModifier {
    let spoken: AccessibilityFocusState<String?>.Binding
    let id: String?

    func body(content: Content) -> some View {
        if let id { content.accessibilityFocused(spoken, equals: id) } else { content }
    }
}

// MARK: - Selection rules

/// The keys a tree answers on a hardware keyboard.
enum KozmosTreeKey: Equatable {
    case up, down, home, end, pageUp, pageDown, space, selectAll, expand, collapse, activate, expandSiblings

    /// The keys that move the focus.
    static let moves: [KozmosTreeKey] = [.up, .down, .home, .end, .pageUp, .pageDown]
}

/// A tree's selection rules, apart from its drawing (GAP-151): the same as
/// React's Tree in multiple mode, but for a tap with no keys held, which
/// adds or removes the row rather than picking it alone, since touch has no
/// Command key.
enum KozmosTreeSelection {
    struct Result: Equatable {
        var selection: Set<String>
        var anchor: String?
        var focused: String
    }

    /// The ids a range, Select All or the keyboard can land on, in order.
    static func selectableIDs(_ rows: [KozmosTree.Row]) -> [String] {
        rows.filter(\.isSelectable).map(\.node.id)
    }

    /// The rows from `anchor` to `id`, either way, skipping section headings
    /// and disabled rows; just `id` when the anchor is not drawn.
    static func range(_ rows: [KozmosTree.Row], from anchor: String?, to id: String) -> [String] {
        let ids = selectableIDs(rows)
        guard let end = ids.firstIndex(of: id) else { return [] }
        guard let anchor, let start = ids.firstIndex(of: anchor) else { return [id] }
        return Array(ids[min(start, end)...max(start, end)])
    }

    /// `selection` without `node`'s descendants: what closing it hides.
    static func hiding(_ node: KozmosTreeNode, from selection: Set<String>) -> Set<String> {
        var next = selection
        func remove(_ nodes: [KozmosTreeNode]) {
            for child in nodes {
                next.remove(child.id)
                remove(child.children ?? [])
            }
        }
        remove(node.children ?? [])
        return next
    }

    /// `selection` without what is under the parents in `closed`.
    static func hiding(closed: Set<String>, in nodes: [KozmosTreeNode], from selection: Set<String>) -> Set<String> {
        guard !closed.isEmpty, !selection.isEmpty else { return selection }
        return nodes.reduce(selection) { kept, node in
            closed.contains(node.id) ? hiding(node, from: kept) : hiding(closed: closed, in: node.children ?? [], from: kept)
        }
    }

    /// A tap on the row `id`, with these keys held.
    static func pick(_ id: String, rows: [KozmosTree.Row], mode: KozmosTreeSelectionMode, modifiers: EventModifiers,
                     selection: Set<String>, anchor: String?) -> Result {
        guard mode == .multiple else { return Result(selection: [id], anchor: id, focused: id) }
        if modifiers.contains(.shift), anchor != nil {
            let span = Set(range(rows, from: anchor, to: id))
            return Result(selection: modifiers.contains(.command) ? selection.union(span) : span, anchor: anchor, focused: id)
        }
        var next = selection
        if next.contains(id) { next.remove(id) } else { next.insert(id) }
        return Result(selection: next, anchor: id, focused: id)
    }

    /// A key on the row `focused`; `page` rows to a Page Up or Page Down.
    /// A move without Shift takes the anchor with it, as React's does.
    static func key(_ key: KozmosTreeKey, rows: [KozmosTree.Row], mode: KozmosTreeSelectionMode, modifiers: EventModifiers,
                    focused: String, selection: Set<String>, anchor: String?, page: Int = 1) -> Result {
        let ids = selectableIDs(rows)
        guard !ids.isEmpty else { return Result(selection: selection, anchor: anchor, focused: focused) }
        let index = ids.firstIndex(of: focused)
        switch key {
        case .up, .down, .home, .end, .pageUp, .pageDown:
            let target: String
            let step = max(1, page)
            switch key {
            case .up: target = ids[max(0, (index ?? 0) - 1)]
            case .down: target = ids[min(ids.count - 1, index.map { $0 + 1 } ?? 0)]
            case .pageUp: target = ids[max(0, (index ?? 0) - step)]
            case .pageDown: target = ids[min(ids.count - 1, index.map { $0 + step } ?? 0)]
            case .home: target = ids[0]
            default: target = ids[ids.count - 1]
            }
            guard mode == .multiple, modifiers.contains(.shift) else {
                return Result(selection: selection, anchor: target, focused: target)
            }
            let start = anchor ?? focused
            let span = Set(range(rows, from: start, to: target))
            return Result(selection: modifiers.contains(.command) ? selection.union(span) : span, anchor: start, focused: target)
        case .space:
            return pick(focused, rows: rows, mode: mode, modifiers: modifiers.intersection(.shift), selection: selection,
                        anchor: anchor)
        case .selectAll:
            guard mode == .multiple else { return Result(selection: selection, anchor: anchor, focused: focused) }
            return Result(selection: Set(ids), anchor: anchor, focused: focused)
        default:
            return Result(selection: selection, anchor: anchor, focused: focused)
        }
    }

    /// The row type-ahead goes to from `focused`, wrapping, ignoring case,
    /// as React's does (the APG tree pattern): one letter, or the same
    /// letter again, moves on to the next row starting with it, so "p", "p"
    /// is the second row starting with p; more letters keep to the focused
    /// row while it still matches.
    static func typeAhead(_ typed: String, rows: [KozmosTree.Row], from focused: String?) -> String? {
        let candidates = rows.filter(\.isSelectable)
        guard let first = typed.first, !candidates.isEmpty else { return nil }
        let repeated = typed.allSatisfy { $0 == first }
        let search = repeated ? String(first) : typed
        let current = focused.flatMap { id in candidates.firstIndex { $0.node.id == id } } ?? -1
        let start = repeated ? current + 1 : max(current, 0)
        for offset in 0..<candidates.count {
            let row = candidates[(start + offset) % candidates.count]
            if row.node.value.range(of: search, options: [.caseInsensitive, .anchored]) != nil { return row.node.id }
        }
        return nil
    }

    /// Whether a Space types, as part of a type-ahead word: when a letter
    /// was typed within the last 500 ms, as React's does. Otherwise Space
    /// selects.
    static func spaceTypes(typed: String, since: TimeInterval) -> Bool {
        !typed.isEmpty && since <= 0.5
    }

    /// Whether a key types: never `+`, `-` or `*`, nor a key with Command,
    /// Control or Option held.
    static func types(_ characters: String, modifiers: EventModifiers) -> Bool {
        guard !characters.isEmpty, modifiers.isDisjoint(with: [.command, .control, .option]) else { return false }
        return !characters.contains { "+-*".contains($0) }
    }
}

/// The modifier keys held as a row is tapped: Shift and Command on a
/// hardware keyboard, on iPadOS and the Mac. None on touch alone.
enum KozmosTreeHeldKeys {
    static func current() -> EventModifiers {
        var held: EventModifiers = []
        #if os(macOS)
        let flags = NSEvent.modifierFlags
        if flags.contains(.shift) { held.insert(.shift) }
        if flags.contains(.command) { held.insert(.command) }
        #elseif canImport(GameController)
        guard let keys = GCKeyboard.coalesced?.keyboardInput else { return held }
        func down(_ code: GCKeyCode) -> Bool { keys.button(forKeyCode: code)?.isPressed == true }
        if down(.leftShift) || down(.rightShift) { held.insert(.shift) }
        if down(.leftGUI) || down(.rightGUI) { held.insert(.command) }
        #endif
        return held
    }
}

/// The tree's keys on a hardware keyboard, where SwiftUI has them (iOS 17,
/// macOS 14): the arrows, Home and End, Space, Return, Command-A and
/// type-ahead. The tree is one focus stop, as React's is.
struct KozmosTreeKeyboard: ViewModifier {
    let focused: FocusState<Bool>.Binding
    let onKey: (KozmosTreeKey, EventModifiers) -> Bool
    let onType: (String) -> Bool

    func body(content: Content) -> some View {
        if #available(iOS 17.0, macOS 14.0, *) {
            content.modifier(KozmosTreeKeys(focused: focused, onKey: onKey, onType: onType))
        } else {
            content
        }
    }
}

@available(iOS 17.0, macOS 14.0, *)
private struct KozmosTreeKeys: ViewModifier {
    let focused: FocusState<Bool>.Binding
    let onKey: (KozmosTreeKey, EventModifiers) -> Bool
    let onType: (String) -> Bool

    private static let keys: [KeyEquivalent: KozmosTreeKey] = [
        .upArrow: .up, .downArrow: .down, .home: .home, .end: .end, .space: .space,
        .rightArrow: .expand, .leftArrow: .collapse, .return: .activate, .pageUp: .pageUp, .pageDown: .pageDown,
    ]

    func body(content: Content) -> some View {
        content
            .focusable()
            .focused(focused)
            .onKeyPress(keys: Set(Self.keys.keys)) { press in
                guard let key = Self.keys[press.key] else { return .ignored }
                return onKey(key, press.modifiers) ? .handled : .ignored
            }
            .onKeyPress(characters: .alphanumerics.union(.punctuationCharacters).union(.symbols)) { press in
                if press.modifiers.contains(.command), press.modifiers.isDisjoint(with: [.control, .option]),
                   press.characters.lowercased() == "a" {
                    return onKey(.selectAll, press.modifiers) ? .handled : .ignored
                }
                if press.characters == "*", press.modifiers.isDisjoint(with: [.command, .control, .option]) {
                    return onKey(.expandSiblings, press.modifiers) ? .handled : .ignored
                }
                guard KozmosTreeSelection.types(press.characters, modifiers: press.modifiers) else { return .ignored }
                return onType(press.characters) ? .handled : .ignored
            }
    }
}

/// A row's context menu (GAP-155), when it has one.
private struct KozmosTreeRowMenu: ViewModifier {
    let menu: KozmosMenuContent?
    let onItemSelect: (KozmosMenuItem) -> Void

    func body(content: Content) -> some View {
        if let menu {
            content.kozmosContextMenu(menu, onItemSelect: onItemSelect)
        } else {
            content
        }
    }
}

// MARK: - Drawing

/// Told of each row as it is made: tests count them, to show only the rows
/// in view are.
struct KozmosTreeRowRealisedKey: EnvironmentKey {
    static let defaultValue: ((KozmosTreeNode) -> Void)? = nil
}

extension EnvironmentValues {
    var kozmosTreeRowRealised: ((KozmosTreeNode) -> Void)? {
        get { self[KozmosTreeRowRealisedKey.self] }
        set { self[KozmosTreeRowRealisedKey.self] = newValue }
    }
}

/// A count, in a pill after the name: a number grouped as the app's
/// language writes it, text as given.
struct KozmosTreeCount: View {
    let node: KozmosTreeNode
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.locale) private var locale

    var body: some View {
        Text(node.displayedCount(locale) ?? "")
            .monospacedDigit()
            .kozmosFont(.sectionCount, weight: .medium)
            .lineLimit(1)
            .foregroundColor(KozmosFieldLook.words(disabled: !isEnabled))
            .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing75)
            .frame(minWidth: 20, minHeight: 20)
            .background(Capsule().fill(KozmosColors.primitivesColorsBackground100))
            .overlay(Capsule().strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1))
            .fixedSize()
    }
}

/// A tree's row: its chevron, icon, name, count and meta; selected on the
/// hover fill at full strength (decision 173). Divided (GAP-201), an open
/// parent's surface under it and a stroke under the row, outside its height.
/// A parent says to VoiceOver whether it is open, and a selected row that it
/// is selected.
struct KozmosTreeDividedRow: View {
    let node: KozmosTreeNode
    let depth: Int
    let isParent: Bool
    let open: Bool
    let density: KozmosTreeDensity
    let bleed: CGFloat
    let divided: Bool
    let selected: Bool
    let focused: Bool
    let metaPlacement: KozmosTreeMetaPlacement
    /// A checkable tree's row (GAP-277): its check, mixed for a parent whose
    /// rows are partly checked under `.independent` (decision 211); nil in a
    /// tree that is not checkable.
    let checked: KozmosCheckboxState?
    let disclosurePosition: KozmosTreeDisclosurePosition
    /// The selected fill's shape (GAP-217): an inset pill or a band.
    let rowFill: KozmosTreeRowFill
    /// How far a level stands in from the one above it.
    let indent: CGFloat
    /// What the app draws in `meta`'s place, and at the row's end (GAP-467).
    let metaView: AnyView?
    let actions: AnyView?
    let actionsVisibility: KozmosTreeActionsVisibility
    let stateLabels: KozmosTreeStateLabels
    /// In the list a field picks from (GAP-322): the row's corner fits the
    /// panel's, as an option's does, and its end holds the choice's check, or
    /// its place, so no words move as the choice does.
    let picks: Bool
    /// Opens or closes a checkable parent, or one to choose, from its chevron,
    /// and from VoiceOver's Expand or Collapse action; nil where the row's tap
    /// does.
    let onDisclosure: (() -> Void)?
    let action: () -> Void
    @State private var hovered = false
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.isEnabled) private var isEnabled
    @KozmosReduceMotion private var reduceMotion

    /// Drawn disabled: its own node's, or from outside the tree.
    private var drawsDisabled: Bool { node.isDisabled || !isEnabled }

    /// A check that cannot be changed, on a row that opens (GAP-533); nothing
    /// in a tree that is not checkable.
    private var checkOff: Bool { checked != nil && node.isCheckDisabled }

    /// Whether a press does anything: one whose check is off, with nothing
    /// under it, is there to be read.
    private var answers: Bool { !checkOff || isParent }

    init(node: KozmosTreeNode, depth: Int, isParent: Bool, open: Bool, density: KozmosTreeDensity, bleed: CGFloat,
         divided: Bool = true, selected: Bool = false, focused: Bool = false,
         metaPlacement: KozmosTreeMetaPlacement = .inline, checked: KozmosCheckboxState? = nil,
         disclosurePosition: KozmosTreeDisclosurePosition = .start, rowFill: KozmosTreeRowFill = .inset,
         indent: CGFloat = 20, metaView: AnyView? = nil, actions: AnyView? = nil,
         actionsVisibility: KozmosTreeActionsVisibility = .always,
         stateLabels: KozmosTreeStateLabels = KozmosTreeStateLabels(), picks: Bool = false,
         onDisclosure: (() -> Void)? = nil, action: @escaping () -> Void) {
        self.node = node
        self.depth = depth
        self.isParent = isParent
        self.open = open
        self.density = density
        self.bleed = bleed
        self.divided = divided
        self.selected = selected
        self.focused = focused
        self.metaPlacement = metaPlacement
        self.checked = checked
        self.disclosurePosition = disclosurePosition
        self.rowFill = rowFill
        self.indent = indent
        self.metaView = metaView
        self.actions = actions
        self.actionsVisibility = actionsVisibility
        self.stateLabels = stateLabels
        self.picks = picks
        self.onDisclosure = onDisclosure
        self.action = action
    }

    var body: some View {
        if let actions {
            // The actions are beside the row's button and not in it, so each is
            // a stop of its own and takes its own press; the pill and the ring
            // are round them all.
            placed(
                HStack(spacing: 0) {
                    Button(action: action) {
                        content(before: true)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(KozmosTreePressStyle(dims: answers))
                    .disabled(node.isDisabled)
                    .modifier(spoken)
                    slot(actions)
                    if disclosurePosition == .end {
                        // The row's own press, for a finger: VoiceOver has it.
                        Button(action: action) {
                            disclosure
                                .padding(.trailing, KozmosDimensions.primitivesLayoutSpacing100)
                                .frame(minHeight: density.rowHeight)
                                .contentShape(Rectangle())
                        }
                        .buttonStyle(KozmosTreePressStyle(dims: answers))
                        .disabled(node.isDisabled)
                        .accessibilityHidden(true)
                    }
                }
                .background(pill)
                .overlay(ring)
                .kozmosPointerHover(hoverShape)
                .onHover { hovered = $0 }
            )
        } else {
            placed(
                Button(action: action) {
                    content(before: false)
                        // Inset (the default), the pill on the row itself, inside
                        // the bleed; a band's fill is the outer box's, below
                        // (GAP-217).
                        .background(pill)
                        .overlay(ring)
                        .contentShape(Rectangle())
                        .kozmosPointerHover(hoverShape)
                }
                .buttonStyle(KozmosTreePressStyle(dims: answers))
                .disabled(node.isDisabled)
            )
            .modifier(spoken)
        }
    }

    /// What the row's own button holds: all of it, or, `before` its actions,
    /// what stands before them.
    private func content(before: Bool) -> some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            if disclosurePosition == .start { disclosure }
            if let checked { KozmosTreeCheckBox(state: checked, disabled: drawsDisabled || checkOff) }
            icon
            text
            // A note beside the name has its own spacer; two shared the
            // room, and it stopped half way across.
            if !hasMeta || metaPlacement != .inline { Spacer(minLength: 0) }
            if disclosurePosition == .end, !before { disclosure }
            if picks {
                KozmosPartMark("check", size: 16, growsWith: .body)
                    .foregroundColor(drawsDisabled ? KozmosDisabledLook.ink : KozmosColors.primitivesColorsTheme600)
                    .opacity(selected ? 1 : 0)
                    .accessibilityHidden(true)
            }
        }
        .padding(.leading, CGFloat(depth) * indent)
        .padding(.vertical, density.verticalPadding)
        .padding(.leading, KozmosDimensions.primitivesLayoutSpacing100)
        .padding(.trailing, before ? 0 : KozmosDimensions.primitivesLayoutSpacing100)
        .frame(minHeight: density.rowHeight)
    }

    private var hoverShape: RoundedRectangle {
        picks ? KozmosOptionPanel.row : RoundedRectangle(cornerRadius: rowFill.focusRingRadius, style: .continuous)
    }

    private var pill: some View {
        (picks ? KozmosOptionPanel.row : RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous))
            .fill(selected && rowFill == .inset ? KozmosColors.semanticsHoverFill : Color.clear)
    }

    private var ring: some View {
        hoverShape
            .strokeBorder(focused ? KozmosColors.primitivesColorsTheme600 : Color.clear, lineWidth: 2)
    }

    /// The row in the tree: its bleed, its surface and its stroke.
    private func placed<Row: View>(_ row: Row) -> some View {
        row
            .padding(.horizontal, bleed)
            // The open row's surface, and the stroke under the row, outside its
            // height: the row and its stroke, as a row and a separator.
            // A band's selected fill is here too, over the surface, across the
            // bleed with no corners (GAP-217), and over that its mark.
            .background(alignment: .leading) {
                if rowFill.isMarked(selected: selected, divided: divided) {
                    KozmosColors.primitivesColorsTheme600.frame(width: KozmosTreeRowFill.markWidth)
                }
            }
            .background(outerFill)
            .padding(.bottom, divided ? 1 : 0)
            // No stroke under a selected row (decision 207, GAP-250): its fill is
            // the stroke's own colour in dark. The point stays, so no row moves
            // when the selection does.
            .background(alignment: .bottom) {
                if divided && !selected { KozmosColors.semanticsBorderSubtle.frame(height: 1) }
            }
    }

    private var spoken: KozmosTreeRowSpeech {
        KozmosTreeRowSpeech(value: KozmosTreeChecks.spokenValue(checked: checked, isParent: isParent, open: open, fixed: checkOff,
                                                                labels: stateLabels),
                            selected: selected, toggles: checked != nil && !checkOff,
                            disclosureName: open ? stateLabels.collapse : stateLabels.expand, onDisclosure: onDisclosure)
    }

    // MARK: Actions

    private var actionsShown: Bool { actionsVisibility == .always || selected || focused || hovered }

    /// The row's actions in their room. Hidden, they are masked and not
    /// faded, which would take them from VoiceOver as well, and a finger's press
    /// there is the row's.
    private func slot(_ actions: AnyView) -> some View {
        KozmosTreeActionsLayout { actions }
            .mask { Rectangle().padding(-KozmosDimensions.primitivesLayoutSpacing100).opacity(actionsShown ? 1 : 0) }
            .animation(reduceMotion ? nil : KozmosMotion.semanticsMotionEasingStandard.animation(duration: KozmosMotion.semanticsMotionDurationQuick),
                       value: actionsShown)
            .overlay {
                if !actionsShown {
                    Button(action: action) { Color.clear.contentShape(Rectangle()) }
                        .buttonStyle(KozmosTreePressStyle(dims: answers))
                        .disabled(node.isDisabled)
                        .accessibilityHidden(true)
                }
            }
    }

    private var outerFill: Color {
        switch rowFill.outerFillRole(selected: selected, divided: divided, open: open) {
        case .none: return Color.clear
        case .openSurface: return KozmosColors.primitivesColorsBackground50
        case .hoverFill: return KozmosColors.semanticsHoverFill
        }
    }

    /// The chevron, before the name or at the row's end; on a row with no
    /// children the room one takes.
    private var disclosure: some View {
        Group {
            if isParent {
                // It points on, so it is turned round right to left while the
                // branch is closed, as React's is; open, it points down.
                KozmosPartMark("chevron-right", size: 16, growsWith: .caption, upTo: 24, mirrored: true)
                    .rotationEffect(.degrees(open ? 90 : 0))
                    .foregroundColor(KozmosFieldLook.muted(disabled: drawsDisabled))
            } else {
                // A leaf keeps the chevron's room, so its icon, or its box,
                // lines up with its siblings', as React's does; an empty
                // Group would take none.
                Color.clear.frame(height: 1)
            }
        }
        .frame(width: Self.disclosureWidth)
        .modifier(KozmosTreeDisclosureTap(action: onDisclosure, atEnd: disclosurePosition == .end, row: action))
    }
    static let disclosureWidth: CGFloat = 16

    @ViewBuilder
    private var icon: some View {
        let ink = KozmosFieldLook.muted(disabled: drawsDisabled)
        if let name = node.icon {
            if !name.isEmpty, KozmosIcon.drawsArtwork(for: name) {
                KozmosPartMark(name, size: 16, growsWith: .body)
                    .foregroundColor(ink)
            }
        } else {
            KozmosPartMark(part: node.children == nil ? "File01" : "Folder", size: 16, growsWith: .body)
                .foregroundColor(ink)
        }
    }

    private var hasMeta: Bool { node.meta != nil || metaView != nil }

    /// The name with its count, on one line where a note stands after it.
    private func name(onOneLine: Bool) -> some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            Text(node.value)
                .kozmosFont(.small)
                .foregroundColor(KozmosFieldLook.words(disabled: drawsDisabled))
                .lineLimit(onOneLine ? 1 : nil)
            if node.count != nil { KozmosTreeCount(node: node) }
        }
    }

    @ViewBuilder
    private var text: some View {
        let name = name(onOneLine: hasMeta && metaPlacement == .inline)
        if let meta = node.meta {
            let words = Text(meta)
                .kozmosFont(.caption)
                .foregroundColor(KozmosFieldLook.muted(disabled: drawsDisabled))
            // A second line, so the name is never cut short for it
            // (GAP-107), 4 under it at either density (GAP-505).
            let below = VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                self.name(onOneLine: false)
                words.fixedSize(horizontal: false, vertical: true)
            }
            let space = Spacer(minLength: KozmosDimensions.primitivesLayoutSpacing100)
            switch metaPlacement {
            case .inline where dynamicTypeSize.isAccessibilitySize:
                // After the name while both are whole there; at these sizes a
                // long one leaves the name no room, and goes under it (GAP-627).
                ViewThatFits(in: .horizontal) {
                    HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                        name.fixedSize()
                        space
                        words.lineLimit(1).fixedSize()
                    }
                    below.frame(maxWidth: .infinity, alignment: .leading)
                }
            case .inline:
                name
                space
                // Whole while the row has room for it, before the name, as the
                // web's; longer than the row, it is cut short in it (GAP-627).
                words.lineLimit(1).fixedSize(horizontal: false, vertical: true).layoutPriority(1)
            case .below:
                below
            }
        } else if let metaView {
            // Text the app gives no look takes the note's own.
            let given = metaView
                .kozmosFont(.caption, lineBox: false)
                .foregroundColor(KozmosFieldLook.muted(disabled: drawsDisabled))
            switch metaPlacement {
            case .inline:
                name
                Spacer(minLength: KozmosDimensions.primitivesLayoutSpacing100)
                given.fixedSize()
            case .below:
                VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                    name
                    given
                }
            }
        } else {
            name
        }
    }
}

/// What VoiceOver hears of a row, and what it can ask of it.
private struct KozmosTreeRowSpeech: ViewModifier {
    let value: String
    let selected: Bool
    /// A row whose check is off opens when it is activated: no toggle.
    let toggles: Bool
    let disclosureName: String
    let onDisclosure: (() -> Void)?

    func body(content: Content) -> some View {
        content
            .accessibilityValue(value)
            .accessibilityAddTraits(selected ? .isSelected : [])
            .modifier(KozmosTreeToggleTrait(on: toggles))
            .modifier(KozmosTreeDisclosureAction(name: disclosureName, action: onDisclosure))
    }
}

/// A row's press: dimmed as a plain button is, but for a row that does nothing
/// at one (GAP-627). The pointer's hover is the caller's, round the whole row.
private struct KozmosTreePressStyle: ButtonStyle {
    let dims: Bool

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .opacity(configuration.isPressed && dims ? KozmosFillButtonStyle<Rectangle>.plainPressedOpacity : 1)
    }
}

/// A row's actions, at its end. An icon's button is given 44 and the next one's
/// 44 follows it, so what is drawn, 28, stands 16 from the next, 8 from what is
/// before it and 8 from the row's end; anything wider has 8 at each side.
private struct KozmosTreeActionsLayout: Layout {
    private static let target: CGFloat = 44
    private static let widestTarget: CGFloat = 48
    private static let gap = KozmosDimensions.primitivesLayoutSpacing100

    private func rooms(_ subviews: Subviews) -> [(room: CGFloat, size: CGSize)] {
        subviews.map { subview in
            let size = subview.sizeThatFits(.unspecified)
            return (size.width == 0 ? 0 : size.width <= Self.widestTarget ? max(size.width, Self.target) : size.width + 2 * Self.gap, size)
        }
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let rooms = rooms(subviews)
        return CGSize(width: rooms.map(\.room).reduce(0, +), height: rooms.map(\.size.height).max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = bounds.minX
        for (subview, (room, size)) in zip(subviews, rooms(subviews)) {
            subview.place(at: CGPoint(x: x + room / 2, y: bounds.midY), anchor: .center, proposal: ProposedViewSize(size))
            x += room
        }
    }
}

/// A checkable tree's rules and words (GAP-277), apart from its drawing.
enum KozmosTreeChecks {
    /// `checked` with `id` checked or cleared. Checked under `.exclusive`,
    /// the rows above it and below it are cleared, open or not, past any
    /// section: a client and its sites are never checked together. One whose
    /// check is off keeps the check the app gave it (GAP-533).
    ///
    /// Under `.independent` (decision 211), a mixed parent checks itself
    /// and every enabled row below it, and a checked parent clears itself
    /// and them; an unchecked parent checks itself alone.
    static func toggle(_ id: String, in nodes: [KozmosTreeNode], checked: Set<String>, rule: KozmosTreeCheckRule) -> Set<String> {
        var next = checked
        if rule == .independent, let node = path(to: id, in: nodes)?.last {
            let below = enabledRows(below: node)
            switch state(of: id, in: nodes, checked: checked, rule: rule) {
            case .indeterminate:
                next.insert(id)
                next.formUnion(below)
                return next
            case .checked:
                next.remove(id)
                next.subtract(below)
                return next
            case .unchecked:
                next.insert(id)
                return next
            }
        }
        if next.contains(id) {
            next.remove(id)
            return next
        }
        next.insert(id)
        guard rule == .exclusive, let path = path(to: id, in: nodes) else { return next }
        for ancestor in path.dropLast() where !ancestor.isSection && !ancestor.isCheckDisabled { next.remove(ancestor.id) }
        func clear(_ level: [KozmosTreeNode]) {
            for child in level {
                if !child.isCheckDisabled { next.remove(child.id) }
                clear(child.children ?? [])
            }
        }
        clear(path.last?.children ?? [])
        return next
    }

    /// The nodes from a root to `id`'s, or nil when it is not in `nodes`.
    static func path(to id: String, in nodes: [KozmosTreeNode]) -> [KozmosTreeNode]? {
        for node in nodes {
            if node.id == id { return [node] }
            if let below = path(to: id, in: node.children ?? []) { return [node] + below }
        }
        return nil
    }

    /// A row's check (decision 211): under `.independent`, a parent whose
    /// enabled rows below it, open or not and past any section, are some but
    /// not all checked is mixed, whatever its own check; otherwise, and
    /// always under `.exclusive`, its own check.
    static func state(of id: String, in nodes: [KozmosTreeNode], checked: Set<String>,
                      rule: KozmosTreeCheckRule) -> KozmosCheckboxState {
        let own = KozmosCheckboxState(checked.contains(id))
        guard rule == .independent, let node = path(to: id, in: nodes)?.last else { return own }
        let below = enabledRows(below: node)
        let count = below.filter(checked.contains).count
        return count > 0 && count < below.count ? .indeterminate : own
    }

    /// The ids of the rows below `node` that can be checked, open or not, past
    /// any section: what a mixed parent counts, checks and clears.
    static func enabledRows(below node: KozmosTreeNode) -> [String] {
        var ids: [String] = []
        func walk(_ level: [KozmosTreeNode]) {
            for child in level {
                if !child.isSection, !child.isDisabled, !child.isCheckDisabled { ids.append(child.id) }
                walk(child.children ?? [])
            }
        }
        walk(node.children ?? [])
        return ids
    }

    /// What VoiceOver reads as the row's value: its check, then whether a
    /// parent is open, "Checked, Collapsed"; a mixed row "Mixed", Checkbox's
    /// word. A check that is off (`fixed`) says so after it. The words, as the
    /// system's own "dimmed" comes only with a row that takes no activation,
    /// and this one opens.
    static func spokenValue(checked: KozmosCheckboxState?, isParent: Bool, open: Bool, fixed: Bool = false,
                            labels: KozmosTreeStateLabels = KozmosTreeStateLabels()) -> String {
        [
            checked.map { state -> String in
                switch state {
                case .checked: return labels.checked
                case .unchecked: return labels.unchecked
                case .indeterminate: return labels.mixed
                }
            },
            fixed ? labels.checkDisabled : nil,
            isParent ? (open ? labels.expanded : labels.collapsed) : nil,
        ]
        .compactMap { $0 }
        .joined(separator: ", ")
    }
}

/// A checkable parent's chevron, or a parent's to choose, takes its own tap,
/// over the row's: 44 by 44, from the check or the name 8 beside a glyph 16
/// wide to 20 past its other side, over the row's indent or its bleed. SwiftUI
/// gives a finger about 19 round what is drawn, half the check too, so a tap
/// outside the 44 is given back to the row.
private struct KozmosTreeDisclosureTap: ViewModifier {
    /// What is its own of the 20: with less, a finger misses the corners.
    private static let outward: CGFloat = 12
    let action: (() -> Void)?
    let atEnd: Bool
    let row: () -> Void
    @Environment(\.layoutDirection) private var direction

    func body(content: Content) -> some View {
        if let action {
            let outer: Edge.Set = atEnd ? .trailing : .leading
            content
                .frame(minHeight: 24)
                .padding(outer, Self.outward)
                .contentShape(Rectangle())
                .highPriorityGesture(SpatialTapGesture().onEnded { tap in
                    let wide = Self.outward + KozmosTreeDividedRow.disclosureWidth
                    let across = atEnd == (direction == .leftToRight) ? wide - tap.location.x : tap.location.x
                    if (-8...36).contains(across) { action() } else { row() }
                })
                .padding(outer, -Self.outward)
        } else {
            content
        }
    }
}

/// VoiceOver's Expand or Collapse on a checkable parent, whose activation
/// checks it.
private struct KozmosTreeDisclosureAction: ViewModifier {
    let name: String
    let action: (() -> Void)?

    func body(content: Content) -> some View {
        if let action {
            content.accessibilityAction(named: Text(name)) { action() }
        } else {
            content
        }
    }
}

/// A checkable row is a toggle to VoiceOver, where SwiftUI has the trait.
private struct KozmosTreeToggleTrait: ViewModifier {
    let on: Bool

    func body(content: Content) -> some View {
        if on, #available(iOS 17, macOS 14, macCatalyst 17, *) {
            content.accessibilityAddTraits(.isToggle)
        } else {
            content
        }
    }
}

/// Checkbox's box, drawn for the eye (GAP-277): the row is the control, and
/// its value says whether it is checked. Checked, the theme fill with the
/// theme foreground's mark (decision 59), as `KozmosCheckbox` draws it;
/// mixed (decision 211), the same fill with Checkbox's dash.
struct KozmosTreeCheckBox: View {
    let state: KozmosCheckboxState
    /// Drawn as a disabled Checkbox is.
    var disabled = false

    private var checked: Bool { state != .unchecked }
    private var mark: Color {
        disabled ? KozmosDisabledLook.ink : KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle
    }

    var body: some View {
        ZStack {
            RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusMarker)
                .strokeBorder(disabled ? KozmosDisabledLook.edge
                        : checked ? KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle : KozmosColors.semanticsBorderInput, lineWidth: 1)
                // Off, it has no fill: an open row's surface shows in it.
                .background(!checked ? .clear : disabled ? KozmosDisabledLook.fill : KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle)
                .frame(width: 20, height: 20)
                .cornerRadius(KozmosDimensions.semanticsRadiusMarker)
            if state == .checked {
                KozmosPartMark("check", size: 16)
                    .foregroundColor(mark)
            } else if state == .indeterminate {
                // The one mixed dash Checkbox, Switch and ToggleButton draw
                // (React's Minus at 16, 4/3 thick, round caps).
                KozmosMixedDash(color: mark)
            }
        }
        .accessibilityHidden(true)
    }
}

/// A section heading (GAP-151): its name in the theme's colour, 11 and
/// medium, and its count; no stroke and no surface. A heading to VoiceOver.
struct KozmosTreeSectionRow: View {
    let node: KozmosTreeNode
    let depth: Int
    let density: KozmosTreeDensity
    let bleed: CGFloat
    var indent: CGFloat = 20
    @Environment(\.locale) private var locale

    /// What VoiceOver reads: the name and the count as the heading draws
    /// it, "POI, 3,257" for the number 3257 in en_US; a count given as text,
    /// as given, as React's is.
    static func spokenName(_ node: KozmosTreeNode, locale: Locale) -> String {
        guard let shown = node.displayedCount(locale) else { return node.value }
        return "\(node.value), \(shown)"
    }

    var body: some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            Text(node.value)
                .kozmosFont(.tiny, weight: .medium)
                .foregroundColor(KozmosColors.primitivesColorsTheme600)
            if node.count != nil { KozmosTreeCount(node: node) }
            Spacer(minLength: 0)
        }
        .padding(.leading, CGFloat(depth) * indent)
        .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing100)
        .frame(minHeight: density.sectionMinHeight)
        .padding(.horizontal, bleed)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Self.spokenName(node, locale: locale))
        .accessibilityAddTraits(.isHeader)
    }
}

/// The tree node's name before decision 274 (the owner's ruling of 20 Dec
/// 2026), kept for one minor release.
@available(*, deprecated, renamed: "KozmosTreeNode")
public typealias Node = KozmosTreeNode
