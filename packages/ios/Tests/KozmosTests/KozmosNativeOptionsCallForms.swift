import SwiftUI
import XCTest
@testable import Kozmos

/// The calls an app could write before the parts took more of React's words
/// and looks, each with everything it could name, and with a closure at the
/// end where one could stand there. Nothing here runs: the target fails to
/// compile when one stops resolving, is ambiguous beside a new initialiser or
/// makes another type.
@MainActor
enum KozmosNativeOptionsCallForms {
    @ViewBuilder static func words(chosen: Binding<String?>, url: URL, press: @escaping () -> Void) -> some View {
        let _: KozmosHeading = KozmosHeading("Gates", level: .h2, size: .display, tone: .muted)
        let _: KozmosAvatar = KozmosAvatar(imageURL: url, fallbackText: "PC", size: .sm)
        let _: KozmosProgress = KozmosProgress(value: 1, total: 4, shape: .linear, size: .md, tone: .themed, placement: .inline, accessibilityName: "Levels")
        let _: KozmosProgress = KozmosProgress(value: 1, total: 4, shape: .circular, size: .md, tone: .themed, labelPlacement: .center) { Text("1 of 4") }
        let _: KozmosProgress = KozmosProgress(value: 0.5)
        let _: KozmosTooltip = KozmosTooltip(text: "Level", side: .bottom, tone: .default, isAccessibilityHint: false)
        KozmosAccordion(variant: .default) {
            KozmosAccordionItem {
                KozmosAccordionTrigger(value: "a", title: "Hours", selection: chosen, label: "Opening hours", loading: false, loadingLabel: "Loading", accessibilityIdentifier: "hours")
                KozmosAccordionTrigger(value: "a", title: "Hours", selection: chosen, accessibilityIdentifier: "hours") { KozmosIcon("clock") }
                KozmosAccordionContent(value: "a", selection: chosen) { Text("Nine to five") }
            }
        }
        KozmosAccordion { KozmosAccordionItem { KozmosAccordionTrigger(value: "a", title: "Hours", selection: chosen) } }
        KozmosAlert(variant: .default) { KozmosAlertTitle("Lift out", color: .red); KozmosAlertDescription("Use the stairs") }
        KozmosAlert { KozmosAlertTitle("Lift out") }
        KozmosCard { KozmosCardHeader { KozmosCardTitle("Search", size: .sm); KozmosCardTitle("Search") } }
        KozmosClientAppBanner(appName: "Maps", actionLabel: "Open", promotionText: "New", description: "Faster", appIconURL: url, dismissLabel: "Dismiss", onAction: press, onDismiss: press)
        KozmosClientAppBanner(appName: "Maps", actionLabel: "Open", onAction: press)
        KozmosClientAppBanner(appName: "Maps", actionLabel: "Open") { press() }
        KozmosFeedbackCard(title: "How was it?", description: "Your walk", isSubmitting: false, successMessage: "Thanks", initialRating: 3, initialComment: "Fine", surface: .glass) { _, _ in }
        KozmosFeedbackCard { rating, comment in _ = "\(rating) \(comment)" }
        KozmosFeedbackCard()
    }

    @ViewBuilder static func parts(index: Binding<Int>, url: URL, press: @escaping () -> Void) -> some View {
        let _: KozmosBadge = KozmosBadge("New", variant: .outline, size: .sm, counter: "2", showCounter: true)
        let _: KozmosBreadcrumb = KozmosBreadcrumb(items: ["Home", "Maps"], onSelect: { _ in })
        let _: KozmosBreadcrumb = KozmosBreadcrumb(items: ["Home", "Maps"]) { index in _ = index + 1 }
        let _: KozmosLink = KozmosLink("Terms", destination: url, external: true, externalLabel: "Opens in your browser")
        let _: KozmosMetaStripItem = KozmosMetaStripItem(id: "walk", label: "Walk", value: "4 min", showLabel: true, systemImage: "clock")
        let _: KozmosStepper = KozmosStepper(steps: ["Upload", "Check"], currentStep: 1)
        KozmosMetaStrip("About", items: [.init(label: "Walk", value: "4 min"), .init(label: "Far", value: "210 m", showLabel: true)])
        KozmosChipGroup(spacing: 4) {
            KozmosChip(text: "Cafes", variant: .neutral, emotion: .themed, size: .sm, selected: true, active: nil, disabled: false, removeLabel: "Remove", onRemove: press, icon: { KozmosIcon("coffee") }, action: press)
            KozmosChip(text: "Cafes") { press() }
            KozmosChip(text: "Cafes", selected: true, onRemove: press)
        }
        KozmosChipGroup { KozmosChip(text: "Cafes", action: press) }
        KozmosIconButton(iconName: "clock", variant: .outline, size: .sm, isDisabled: false, isLoading: false, counter: 2, counterLabel: { "\($0) new" }, action: press)
        KozmosIconButton(iconName: "clock") { press() }
        KozmosFloatingActionButton(iconName: "plus", accessibilityLabel: "Add", variant: .default, size: .sm, action: press)
        KozmosFloatingActionButton { press() }
        KozmosSegmentedControl(selection: index, items: ["List", "Map"], size: .sm, disabled: false, fullWidth: true, label: "Show as", error: true, errorMessage: "Choose one",
                               mixed: true, mixedLabel: "Mixed", onResetMixed: press, resetMixedLabel: "Reset")
        KozmosSegmentedControl(selection: index, items: ["List", "Map"])
        KozmosSplitButton(label: "Save", mainAction: press, menuItems: [("Save a copy", press)], menuLabel: "More")
        KozmosSplitButton(label: "Save", mainAction: press)
        KozmosSplitButton(label: "Save", mainAction: press, items: [.action("Save a copy", action: press)], menuLabel: "More")
        KozmosSplitButton(label: "Save", mainAction: press) { Button("Save a copy", action: press) }
    }

    @ViewBuilder static func menus(shown: Binding<Bool>, press: @escaping () -> Void) -> some View {
        let item: KozmosMenuItem = KozmosMenuItem(id: "copy", text: "Copy", shortcut: "C", isChecked: true, isSelected: true, submenuItems: ["Here"], external: true, externalLabel: "Opens in your browser")
        let content = KozmosMenuContent(label: "Gate", items: [item, KozmosMenuItem(text: "Move")], contentType: .basic)
        let _: KozmosMenu = KozmosMenu(title: "Options", items: ["Copy"], onSelect: { _ in })
        KozmosMenu(title: "Options", items: ["Copy"]) { word in _ = word.count }
        KozmosMenu(title: "Options", content: content, onItemSelect: { _ in })
        KozmosMenu(title: "Options", content: content) { item in _ = item.text }
        KozmosMenu(title: "Options", content: content)
        Text("Gate").kozmosContextMenu(content, onItemSelect: { _ in })
        Text("Gate").kozmosContextMenu(content) { item in _ = item.text }
        Text("Gate").kozmosContextMenu(content)
        let _: KozmosDialog<EmptyView> = KozmosDialog(isPresented: shown, title: "Leave?", description: "It is not saved.", primaryActionTitle: "Leave", secondaryActionTitle: "Stay",
                                                      showsCloseButton: true, closeLabel: "Close dialog", onPrimaryAction: press, onSecondaryAction: press, size: .default, dismissible: true,
                                                      tone: .warning, toneLabel: "Warning", primaryActionVariant: .default)
        KozmosDialog(isPresented: shown, title: "Leave?")
        KozmosDialog(isPresented: shown) { Text("Leave?") }
        let _: KozmosBottomSheet<Text> = KozmosBottomSheet(isPresented: shown, detents: [.medium], dragIndicator: .visible, dismissible: false, content: { Text("Hours") })
        KozmosBottomSheet(isPresented: shown) { Text("Hours") }
        // Written as the system's heights were, and read as Kozmos's own.
        KozmosBottomSheet(isPresented: shown, detents: [.medium, .large]) { Text("Hours") }
        Text("Gate").kozmosBottomSheet(isPresented: shown, detents: [.height(320), .fraction(0.8), .content]) { Text("Hours") }
        Text("Gate").kozmosBottomSheet(isPresented: shown, detents: [.medium], dragIndicator: .hidden, dismissible: false) { Text("Hours") }
        Text("Gate").kozmosBottomSheet(isPresented: shown) { Text("Hours") }
        Text("Gate").modifier(KozmosBottomSheetModifier(isPresented: shown, dismissible: true) { Text("Hours") })
        KozmosSidebar(variant: .rail, inset: .flush) { Text("Maps") }
        KozmosSidebar { Text("Maps") }
        KozmosSidebar(variant: .rail, inset: .flush, header: { Text("Work") }, navigation: { Text("Maps") }, tools: { Text("Help") }, footer: { Text("Account") })
        KozmosSidebar { Text("Work") } navigation: { Text("Maps") } tools: { Text("Help") } footer: { Text("Account") }
    }

    struct Floor: Identifiable { let id: String }

    @ViewBuilder static func tables(floors: [Floor], picked: Binding<Set<String>>) -> some View {
        let _: KozmosTableCell = KozmosTableCell("Ground")
        let _: KozmosTableHeaderCell = KozmosTableHeaderCell("Floor")
        let _: [KozmosTableCell] = ["Ground", "Roof"].map(KozmosTableCell.init)
        let _: [KozmosTableHeaderCell] = ["Floor", "POIs"].map(KozmosTableHeaderCell.init)
        KozmosTable(floors, density: .compact) { KozmosTableCell($0.id) }
        KozmosTable(floors, density: .compact) { KozmosTableCell($0.id) } header: { KozmosTableHeaderCell("Floor") }
        KozmosTable(floors, selection: picked) { KozmosTableCell($0.id) }
        KozmosTable(floors, selection: picked) { KozmosTableCell($0.id) } header: { KozmosTableHeaderCell("Floor") }
        KozmosTable(floors, selection: picked, selectAllLabel: "All", rowSelectLabel: { $0.id }, selectionAnnouncement: { count, total in "\(count) of \(total)" }, density: .compact,
                    rowContent: { KozmosTableCell($0.id) })
        KozmosTable(floors, selection: picked, selectAllLabel: "All", rowSelectLabel: { $0.id }, selectionAnnouncement: { count, total in "\(count) of \(total)" }, density: .compact,
                    rowContent: { KozmosTableCell($0.id) }, header: { KozmosTableHeaderCell("Floor") })
    }

    @ViewBuilder static func trees(picked: Binding<Set<String>>, asked: @escaping (KozmosTreeNode) -> Void) -> some View {
        let leaf: KozmosTreeNode = KozmosTreeNode(id: "a", value: "Atrium", children: nil, meta: "Draft", count: "3", isSection: false, isDisabled: false, isCheckDisabled: true)
        let nodes = [leaf, KozmosTreeNode(id: "b", value: "Bridge", children: [leaf], meta: "Draft", count: 3, isSection: false, isDisabled: true, isCheckDisabled: false), KozmosTreeNode(value: "Court")]
        KozmosTree(nodes: nodes, density: .compact, divided: true, bleed: 16, selectionMode: .multiple, selection: picked, metaPlacement: .below, checkable: true, checkRule: .independent,
                   disclosurePosition: .end, rowFill: .band, contextMenu: { _ in nil }, onContextMenuSelect: { _, _ in }, label: "Places")
        KozmosTree(nodes: nodes)
        // A lone trailing block is the row's menu, whatever it returns.
        KozmosTree(nodes: nodes) { node in asked(node); return KozmosMenuContent(items: [KozmosMenuItem(text: "Move")]) }
        KozmosTree(nodes: nodes) { node in asked(node); return nil }
        KozmosTree(nodes: nodes) { _ in nil } onContextMenuSelect: { node, _ in asked(node) }
    }

    @ViewBuilder static func toasts(shown: Binding<Bool>, press: @escaping () -> Void) -> some View {
        let _: KozmosToast = KozmosToast(isPresented: shown, title: "Saved", description: "Your route", actionTitle: "Undo", showsCloseButton: true, closeLabel: "Close", autoDismissAfter: 5, tone: .success,
                                         onAction: press)
        KozmosToast(isPresented: shown, title: "Saved", actionTitle: "Undo") { press() }
        KozmosToast(isPresented: shown, message: "Saved")
    }

    @ViewBuilder static func accordions(open: Binding<String?>) -> some View {
        let _: KozmosAccordion<Text> = KozmosAccordion(variant: .boxed, headingLevel: .h2, content: { Text("Hours") })
        KozmosAccordion {
            KozmosAccordionTrigger(value: "hours", title: "Hours", selection: open, label: "Today", loading: false, loadingLabel: "Loading", accessibilityIdentifier: "hours", headingLevel: .h4)
            KozmosAccordionTrigger(value: "hours", title: "Hours", selection: open) { Text("H") }
            KozmosAccordionTrigger(value: "hours", title: "Hours", selection: .constant(nil))
            KozmosAccordionTrigger(value: "hours", title: "Hours", selection: .constant("hours"))
            KozmosAccordionContent(value: "hours", selection: open) { Text("Nine to five") }
            KozmosAccordionContent(value: "hours", selection: .constant("hours"), content: { Text("Nine to five") })
        }
    }
    @ViewBuilder static func shells(detent: Binding<KozmosMapPanelDetent>) -> some View {
        KozmosAdaptiveMapShell(
            mapLabel: "Map", mapStatus: .ready, panelLabel: "Details", panelPlacement: .start, controlsPlacement: .top,
            panelDetent: detent, panelDetents: [.collapsed, .large], panelSurface: .solid, collisionInsets: .zero,
            onCollisionInsetsChange: { _ in }, bottomControlsPadCamera: true, attribution: AnyView(Text("Credits")), controlsLabel: "Controls",
            bottomControlsLabel: "Corners", topControlsLabel: "Top", controlsPadCamera: true,
            controlsBottomStart: { Text("a") }, controlsBottomEnd: { Text("b") }, status: { Text("c") },
            controlsTopStart: { Text("d") }, controlsTopEnd: { Text("e") },
            map: { Color.clear }, mapStatusContent: { Text("Loading") }, controls: { Text("f") }, topBar: { Text("g") },
            panel: { Text("h") }, panelHeader: { Text("i") })
        KozmosAdaptiveMapShell(controlsPadCamera: true, map: { Color.clear }, mapStatusContent: { EmptyView() }, controls: { Text("f") }, panel: { Text("h") })
        KozmosAdaptiveMapShell(onCollisionInsetsChange: { _ in }, map: { Color.clear }, panel: { Text("h") })
        KozmosAdaptiveMapShell(panelDetent: detent, map: { Color.clear }) { Text("h") }
        KozmosAdaptiveMapShell { Color.clear } panel: { Text("h") }
        KozmosAdaptiveMapShell { Color.clear } mapStatusContent: { EmptyView() } controls: { EmptyView() } topBar: { EmptyView() } panel: { Text("h") }
        KozmosMapOverlay(position: .topEnd) { Text("Level 2") }
        KozmosMapOverlay { Text("Level 2") }
    }

    @ViewBuilder static func places(items: [KozmosPOIResultListItem], chosen: Binding<[String]>, press: @escaping () -> Void) -> some View {
        KozmosCategoryField(label: "Cafes", count: 3, countLabel: { "\($0)" }, tint: .init(accent: .red, fill: .init(fill: .red, ink: .white)),
                            clearLabel: "Clear", onClear: press, icon: { KozmosIcon("coffee") })
        KozmosCategoryField(label: "Cafes", onClear: press) { KozmosIcon("coffee") }
        KozmosPOICard(title: "Atrium", category: "Cafe", imageContent: { Color.red }, descriptionContent: { Text("Coffee") },
                      actionsContent: { KozmosButton("Go", action: press) }, closeLabel: "Close", onClose: press)
        KozmosPOICard(title: "Atrium")
        KozmosPOICard(title: "Atrium", category: "Cafe", onClose: press)
        KozmosPOICard(title: "Atrium", descriptionContent: { Text("Coffee") })
        KozmosPOICard(title: "Atrium", actionsContent: { Text("Go") }) { press() }
        KozmosPOIResultList(items: items, resultCountLabel: "3 results", label: "Places", selectedPoiId: "a", featuredLabel: "Featured",
                            currentFloorId: "1", actionsLabel: "Actions", travelTimeBandLabels: [:], numbered: true, onSelect: { _ in },
                            onAction: { _, _ in }, languageNotListedLabel: "Not listed", presentationStyle: .sdk, onOpen: { _ in },
                            openLabel: "Open", onHostAction: { _, _ in }, emptyState: { Text("None") })
        KozmosPOIResultList(items: items, resultCountLabel: "3 results", onSelect: { _ in }) { Text("None") }
        KozmosPOIResultList(items: items, resultCountLabel: "3 results", onSelect: { _ in }, onHostAction: { _, _ in })
        KozmosPOIResultList(items: [], resultCountLabel: "No results", onSelect: { _ in })
        let _: KozmosUserLocationMarker = KozmosUserLocationMarker(heading: 45, showHeading: true, label: "You", compact: true)
        let _: KozmosUserLocationMarker = KozmosUserLocationMarker()
        let _: KozmosListbox = KozmosListbox(
            options: [.init(value: "a", label: "A")], selectedValues: chosen, multiple: true, disabled: false, maxHeight: 200,
            actions: [.init(id: "new", label: "New", action: press)], emptyText: "None", embedded: true, activeValue: "a",
            onValueChange: { _, _ in })
        let _: KozmosListbox = KozmosListbox(options: [.init(value: "a", label: "A")], selectedValues: chosen) { values, option in _ = "\(values) \(option)" }
    }

    /// The slider's, with its lone trailing closure the words of its value.
    @ViewBuilder static func sliders(value: Binding<Double>, words: @escaping (Double) -> String, optional: ((Double) -> String)?) -> some View {
        KozmosSlider(value: value)
        KozmosSlider(value: value, range: 0...100, showValue: true)
        KozmosSlider(value: value, range: 0...100, showValue: true, label: "Volume", error: true, errorMessage: nil, formatValue: { "\($0)%" })
        KozmosSlider(value: value, range: 0...100, showValue: true, label: "Volume", error: true, errorMessage: "Too loud", formatValue: words)
        KozmosSlider(value: value, formatValue: optional)
        KozmosSlider(value: value) { "\(Int($0))%" }
        KozmosSlider(value: value, range: 0...100, label: "Volume") { value in
            let whole = Int(value)
            return "\(whole)%"
        }
    }

    /// The provider given its content alone, by its label and trailing, and
    /// with each of the settings that stand before it.
    @ViewBuilder static func themes(mode: Binding<KozmosThemeMode>, config: Binding<KozmosDesignConfig>, content: @escaping () -> Text) -> some View {
        let _: KozmosThemeProvider<Text> = KozmosThemeProvider { Text("Map") }
        let _: KozmosThemeProvider<Text> = KozmosThemeProvider(content: content)
        KozmosThemeProvider(theme: mode) { Text("Map") }
        KozmosThemeProvider(storageKey: "theme", persistKey: "design") { Text("Map") }
        KozmosThemeProvider(storageKey: nil, initialConfig: KozmosDesignConfig(reduceMotion: true)) { Text("Map") }
        KozmosThemeProvider(theme: mode, config: config, content: content)
    }

    /// The new ones, each with a closure at the end where one can stand.
    @ViewBuilder static func newSliders(value: Binding<Double>, values: Binding<[Double]>, range: Binding<ClosedRange<Double>>) -> some View {
        KozmosSlider(value: value, range: 0...100, step: 5, showValueTooltip: true, inverted: true)
        KozmosSlider(value: value, range: 0...100, step: 5) { told in _ = told + 1 }
        KozmosSlider(value: value, formatValue: { "\($0)" }) { told in _ = told + 1 }
        KozmosSlider(value: value) { "\($0)" } onValueCommit: { told in _ = told + 1 }
        KozmosSlider(values: values, range: 0...100) { "\($0)" }
        KozmosSlider(values: values, minStepsBetweenThumbs: 1, thumbLabels: ["Least", "Most"], onValueCommit: { told in _ = told.count })
        KozmosSlider(value: range, range: 0...100) { "\($0)" }
        KozmosSlider(value: range, range: 0...100, onValueCommit: { told in _ = told.lowerBound })
    }
}

final class KozmosNativeOptionsCallFormsTests: XCTestCase {
    /// The forms above compiled, or this target would not have built.
    func testTheOldCallsCompile() {}

    /// The slider's lone trailing closure is still the words of its value.
    @MainActor func testASlidersLoneTrailingClosureIsItsWords() {
        XCTAssertEqual(KozmosSlider(value: .constant(0.5)) { "\(Int($0 * 100))%" }.readout, "50%")
        XCTAssertNil((KozmosSlider(value: .constant(0.5)) { "\($0)" }).onValueCommit)
        XCTAssertEqual(KozmosSlider(values: .constant([1, 2])) { "\(Int($0)) m" }.readout, "1 m – 2 m")
    }

    #if os(iOS)
    /// A tree's lone trailing block was its rows' menu, and none of the blocks
    /// that came after it takes it.
    @MainActor func testATreesLoneTrailingBlockIsItsMenu() {
        let nodes = [KozmosTreeNode(value: "Atrium")]
        let trees: [KozmosTree] = [KozmosTree(nodes: nodes) { _ in KozmosMenuContent(items: []) }, KozmosTree(nodes: nodes) { _ in nil }]
        for tree in trees {
            XCTAssertNotNil(tree.contextMenu)
            XCTAssertNil(tree.renderMeta)
            XCTAssertNil(tree.renderActions)
        }
    }
    #endif

    @ViewBuilder static func lists(press: @escaping () -> Void) -> some View {
        let row: KozmosListItem = KozmosListItem("Atrium", description: "Ground floor", meta: "2 min", selected: true)
        let _: KozmosList<KozmosListItem> = KozmosList(scrolls: false) { row }
        KozmosList { row; KozmosListItem("Bridge").leading { KozmosIcon("clock") }.titleAddon { Text("New") }.metaContent { Text("2 min") }.trailing { Text("3") } }
        KozmosList(scrolls: true, content: { KozmosListItem("Bridge") })
        let _: [KozmosListItem] = ["Atrium", "Bridge"].map { KozmosListItem($0) }
    }

    @ViewBuilder static func assistants(open: Binding<Bool>, focus: @escaping () -> Bool, press: @escaping () -> Void) -> some View {
        let _: KozmosAICompanionPanel<EmptyView, Text> = KozmosAICompanionPanel { Text("Thread") }
        let _: KozmosAICompanionPanel<Text, Text> = KozmosAICompanionPanel(open: open, title: "Assistant", titleLevel: .h3, onClose: press, closeLabel: "Close",
                                                                          onOpenAutoFocus: focus, onCloseAutoFocus: focus) { Text("Offline") } content: { Text("Thread") }
        KozmosAICompanionPanel(onClose: press) { Text("Thread") }
        KozmosAICompanionPanel(open: open, onClose: press, onCloseAutoFocus: focus) { Text("Thread") }
        KozmosAICompanionPanel(onClose: press, banner: { Text("Offline") }, content: { Text("Thread") })
        KozmosAICompanionPanel(onClose: press) { Text("Offline") } content: { Text("Thread") }
        Color.clear.kozmosAICompanionPanel(open: open, onClose: press) { Text("Thread") }
        Color.clear.kozmosAICompanionPanel(open: open, title: "Assistant", titleLevel: .h3, onClose: press, closeLabel: "Close",
                                           onOpenAutoFocus: focus, onCloseAutoFocus: focus) { Text("Offline") } content: { Text("Thread") }
    }

    @ViewBuilder static func replies(words: String?, press: @escaping () -> Void) -> some View {
        let _: KozmosAIMessage<EmptyView, EmptyView> = KozmosAIMessage()
        let _: KozmosAIMessage<EmptyView, EmptyView> = KozmosAIMessage(words, status: .streaming, streamingLabel: "Replying", timedOutLabel: "No reply", speakerLabel: "Assistant")
        let _: KozmosAIMessage<EmptyView, Text> = KozmosAIMessage("Boots is on Level 1.", status: .complete, actionCard: { Text("2 results") })
        let _: KozmosAIMessage<Text, EmptyView> = KozmosAIMessage(status: .complete, speakerLabel: "Assistant", trailing: { Text("Copy") })
        KozmosAIMessage(words) { Text("Copy") } actionCard: { Text("2 results") }
        KozmosAIMessage(status: .complete) { Text("Copy") } actionCard: { Text("2 results") }
        KozmosAIMessage(status: .complete, trailing: { Text("Copy") }, actionCard: { Text("2 results") })
        KozmosAIMessage("One moment", status: .streaming)
        KozmosAIMessage(words, status: .streaming, activity: "Looking", speakerLabel: "Assistant") { Text("Copy") } actionCard: { Text("2 results") }
        KozmosAIMessage(status: .streaming, activity: "Looking", content: { "Yes." }, trailing: { Text("Copy") })
    }

    @ViewBuilder static func pages(press: @escaping () -> Void) -> some View {
        KozmosEmptyState(title: "No results", description: "Try another word", size: .compact, progress: .init(value: 0.5, label: "Reading"), list: ["A"], listLabel: "Missing", tone: .alert) { KozmosIcon("clock") } action: { KozmosButton("Clear", action: press) }
        KozmosEmptyState(title: "No results", icon: { KozmosIcon("clock") }, action: { KozmosButton("Clear", action: press) })
        let _: KozmosEmptyState<EmptyView, EmptyView> = KozmosEmptyState(title: "No results", description: "Try another word", size: .default, progress: nil, list: [], listLabel: nil, tone: nil)
        let _: KozmosEmptyState<EmptyView, EmptyView> = KozmosEmptyState(title: "No results")
        let _: KozmosPageHeader<Text, EmptyView, EmptyView> = KozmosPageHeader("Settings") { Text("Home") }
        let _: KozmosPageHeader<Text, EmptyView, KozmosButton> = KozmosPageHeader("Settings") { Text("Home") } actions: { KozmosButton("Save", action: press) }
        let _: KozmosPageHeader<Text, Text, Text> = KozmosPageHeader("Settings", description: "The site", tone: .default, size: .lg, inset: .panel, breadcrumb: { Text("Home") }, info: { Text("?") }, actions: { Text("Save") }).titleAddon { Text("Draft") }
        let _: KozmosPageHeader<EmptyView, EmptyView, EmptyView> = KozmosPageHeader("Settings")
        let _: KozmosDescriptionListItem<Text, EmptyView> = KozmosDescriptionListItem(label: "Name", value: "Gate A12")
        let _: KozmosDescriptionListItem<Text, KozmosButton> = KozmosDescriptionListItem(label: "Name", value: "Gate A12") { KozmosButton("Copy", action: press) }
        let _: KozmosDescriptionListItem<Text, EmptyView> = KozmosDescriptionListItem(label: "Open", isOn: true, yesLabel: "Oui", noLabel: "Non")
        let _: KozmosDescriptionListItem<KozmosTag, EmptyView> = KozmosDescriptionListItem(label: "Tags") { KozmosTag("Food") }
        let _: KozmosDescriptionListItem<KozmosTag, Text> = KozmosDescriptionListItem(label: "Tags") { KozmosTag("Food") } action: { Text("Copy") }
    }
}
