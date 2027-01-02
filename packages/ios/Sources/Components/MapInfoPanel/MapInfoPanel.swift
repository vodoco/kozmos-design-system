import SwiftUI

public struct KozmosMapInfoEntry: Identifiable, Equatable, Sendable {
    public let id: String
    public let label: String
    public let href: String?
    public init(id: String, label: String, href: String? = nil) { self.id = id; self.label = label; self.href = href }
    var destination: URL? { KozmosSafeLink.destination(href, contact: true) }
}
public struct KozmosMapInfoFAQ: Identifiable, Equatable, Sendable {
    public let id: String
    public let question: String
    public let answer: String
    public init(id: String, question: String, answer: String) { self.id = id; self.question = question; self.answer = answer }
}
public struct KozmosMapInfoVersion: Identifiable, Equatable, Sendable {
    public let id: String
    public let label: String
    public let value: String
    public init(id: String, label: String, value: String) { self.id = id; self.label = label; self.value = value }
}
/// Localized presentation data. The host owns legal copy, provider attribution and versions.
public struct KozmosMapInfoContent: Equatable, Sendable {
    public var title: String
    public var introduction: String?
    public var faqs: [KozmosMapInfoFAQ]
    public var credits: [KozmosMapInfoEntry]
    public var links: [KozmosMapInfoEntry]
    public var versions: [KozmosMapInfoVersion]
    public init(title: String, introduction: String? = nil, faqs: [KozmosMapInfoFAQ] = [], credits: [KozmosMapInfoEntry] = [], links: [KozmosMapInfoEntry] = [], versions: [KozmosMapInfoVersion] = []) {
        self.title = title; self.introduction = introduction; self.faqs = faqs; self.credits = credits; self.links = links; self.versions = versions
    }
}
enum KozmosMapInfoLayout {
    static let panelWidth: CGFloat = 384
    /// What is left of the map beside the panel: enough to see where one is,
    /// and the way back.
    static let leastMap: CGFloat = 216
    static func isWide(width: CGFloat) -> Bool { width >= leastMap + panelWidth }
}

/// Where the button that opens a map's information stands.
public enum KozmosMapInfoTriggerPlacement: String, Sendable, Hashable, CaseIterable {
    /// Over the top end corner of whatever map is inside.
    case overlay
    /// In the top end corner of the `KozmosAdaptiveMapShell` inside, under what
    /// its `controlsTopEnd` holds, so that neither covers the other. Any other
    /// map draws no button for it.
    case shell
}

private struct KozmosMapInfoTriggerKey: EnvironmentKey {
    static var defaultValue: AnyView? { nil }
}

extension EnvironmentValues {
    /// The button that opens the map's information, handed by `KozmosMapInfo`
    /// to the shell inside it (`.shell`).
    var kozmosMapInfoTrigger: AnyView? {
        get { self[KozmosMapInfoTriggerKey.self] }
        set { self[KozmosMapInfoTriggerKey.self] = newValue }
    }
}

/// Content only: place in a scrollable host, or use KozmosMapInfo for presentation.
public struct KozmosMapInfoPanel: View {
    let content: KozmosMapInfoContent
    let brand: AnyView?
    let onClose: () -> Void
    let closeLabel: String
    let faqLabel: String
    let copyrightLabel: String
    let minimumHeight: CGFloat
    /// How far the close stands out of the words' 24, up and to the side: to 16.
    private static let closeReach = KozmosDimensions.primitivesLayoutSpacing200 - KozmosDimensions.primitivesLayoutSpacing300
    @State private var localSelection: String?
    let expandedFAQ: Binding<String?>?
    let expandedLabel: String
    let collapsedLabel: String
    private var selection: Binding<String?> { expandedFAQ ?? $localSelection }
    @AccessibilityFocusState private var closeFocused: Bool
    @KozmosReduceMotion private var reduceMotion
    public init(content: KozmosMapInfoContent, brand: AnyView? = nil, closeLabel: String = "Close information", faqLabel: String = "Frequently asked questions", copyrightLabel: String = "Copyright", minimumHeight: CGFloat = 0, expandedFAQ: Binding<String?>? = nil, expandedLabel: String = "Expanded", collapsedLabel: String = "Collapsed", onClose: @escaping () -> Void) {
        self.content = content; self.brand = brand; self.closeLabel = closeLabel; self.faqLabel = faqLabel; self.copyrightLabel = copyrightLabel; self.minimumHeight = minimumHeight; self.onClose = onClose
        self.expandedFAQ = expandedFAQ; self.expandedLabel = expandedLabel; self.collapsedLabel = collapsedLabel
    }
    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing200) {
            HStack(alignment: .top, spacing: 0) {
                VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing200) {
                    if let brand { KozmosMapInfoBrandRoom { brand } }
                    Text(verbatim: content.title).kozmosFont(.title, weight: .semibold).accessibilityAddTraits(.isHeader)
                }
                Spacer(minLength: KozmosDimensions.primitivesLayoutSpacing50)
                // Black in the pale edge, as a place's close (decision 319).
                KozmosIconButton(closeMarkSize: 20, variant: .outline, action: onClose)
                    .forPlace()
                    .accessibilityLabel(Text(verbatim: closeLabel))
                    .accessibilityFocused($closeFocused)
                    .keyboardShortcut(.cancelAction)
                    // 16 from the panel's top and its side, where the words
                    // are 24, as the web's. That is on the title's line, which
                    // it keeps to as the text grows; it takes no more of the
                    // row than the title does.
                    .kozmosOnFirstLine(of: brand == nil ? .title : nil)
                    .padding(.vertical, brand == nil ? 0 : Self.closeReach)
                    .padding(.trailing, Self.closeReach)
            }
            if let introduction = content.introduction, !introduction.isEmpty {
                Text(verbatim: introduction).kozmosFont(.small).foregroundColor(KozmosColors.primitivesColorsForeground400)
            }
            if !content.faqs.isEmpty {
                VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                    Text(verbatim: faqLabel).kozmosFont(.small, weight: .semibold).foregroundColor(KozmosColors.primitivesColorsForeground400)
                        .accessibilityAddTraits(.isHeader)
                    KozmosAccordion {
                        ForEach(content.faqs) { faq in
                            KozmosAccordionItem {
                                KozmosAccordionTrigger(value: faq.id, title: faq.question, selection: selection)
                                    .accessibilityValue(Text(verbatim: selection.wrappedValue == faq.id ? expandedLabel : collapsedLabel))
                                KozmosAccordionContent(value: faq.id, selection: selection) {
                                    Text(verbatim: faq.answer)
                                        .fixedSize(horizontal: false, vertical: true)
                                }
                            }
                        }
                    }
                }
            }
            if !content.credits.isEmpty || !content.links.isEmpty || !content.versions.isEmpty {
                // At least 48 over the foot, with the 16 on both its sides.
                Spacer(minLength: KozmosDimensions.primitivesLayoutSpacing200)
                VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                    if !content.credits.isEmpty {
                        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                            Text(verbatim: copyrightLabel).kozmosFont(.small, weight: .semibold).foregroundColor(KozmosColors.primitivesColorsForeground400)
                                .accessibilityAddTraits(.isHeader)
                            ForEach(content.credits) { entry in entryView(entry) }
                        }
                    }
                    if !content.links.isEmpty {
                        // Side by side where they fit, as the web's.
                        FlowLayout(spacing: KozmosDimensions.primitivesLayoutSpacing200, lineSpacing: KozmosDimensions.primitivesLayoutSpacing100) {
                            ForEach(content.links) { entry in entryView(entry) }
                        }
                    }
                    ForEach(content.versions) { version in
                        Text(verbatim: "\(version.label): \(version.value)").kozmosFont(.caption).foregroundColor(KozmosColors.primitivesColorsForeground400)
                    }
                }
            }
        }
        .padding(KozmosDimensions.primitivesLayoutSpacing300)
        .frame(minHeight: minimumHeight, alignment: .top)
        .frame(maxWidth: .infinity, alignment: .leading)
        .foregroundColor(KozmosInk.default)
        .background(KozmosColors.primitivesColorsBackground0)
        .transaction { if reduceMotion { $0.disablesAnimations = true } }
        .onAppear { closeFocused = true }
    }
    @ViewBuilder private func entryView(_ entry: KozmosMapInfoEntry) -> some View {
        if let url = entry.destination {
            // The colour is on the words: the panel's own ink won over the
            // link's from outside.
            Link(destination: url) {
                Text(verbatim: entry.label).underline().foregroundColor(KozmosColors.primitivesColorsTheme600)
                    .kozmosFont(.small, weight: .medium)
            }
                .modifier(KozmosToldLink())
                .accessibilityAddTraits(.isLink).accessibilityRemoveTraits(.isButton)
        } else { Text(verbatim: entry.label).kozmosFont(.small) }
    }
}

/// A brand in the 160 by 48 it may have, and no taller than it is: a picture
/// fits the room, and words take their own lines.
private struct KozmosMapInfoBrandRoom: Layout {
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let sizes = subviews.map { $0.sizeThatFits(room(proposal)) }
        return CGSize(width: sizes.map(\.width).max() ?? 0, height: sizes.map(\.height).max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for view in subviews { view.place(at: bounds.origin, anchor: .topLeading, proposal: room(proposal)) }
    }

    private func room(_ proposal: ProposedViewSize) -> ProposedViewSize {
        ProposedViewSize(width: min(proposal.width ?? 160, 160), height: 48)
    }
}

/// The information over a map, which keeps its place and its size under it.
/// From 600 points wide, on a tablet and on a phone on its side, it is a pane of
/// 384 at the map's end, and the map beside it stays in use; below that, on a
/// phone held upright, the system's full screen, never a drawer from the side.
public struct KozmosMapInfo<MapContent: View>: View {
    @Binding var isOpen: Bool
    let content: KozmosMapInfoContent
    let brand: AnyView?
    let triggerLabel: String
    let triggerPlacement: KozmosMapInfoTriggerPlacement
    let closeLabel: String
    let faqLabel: String
    let copyrightLabel: String
    let available: Bool
    let map: MapContent
    let expandedLabel: String
    let collapsedLabel: String
    @State private var selectedFAQ: String?
    @AccessibilityFocusState private var triggerFocused: Bool
    public init(isOpen: Binding<Bool>, content: KozmosMapInfoContent, brand: AnyView? = nil, available: Bool = true, triggerLabel: String = "Information", triggerPlacement: KozmosMapInfoTriggerPlacement = .overlay, closeLabel: String = "Close information", faqLabel: String = "Frequently asked questions", copyrightLabel: String = "Copyright", expandedLabel: String = "Expanded", collapsedLabel: String = "Collapsed", @ViewBuilder map: () -> MapContent) {
        self._isOpen = isOpen; self.content = content; self.brand = brand; self.available = available; self.triggerLabel = triggerLabel; self.triggerPlacement = triggerPlacement; self.closeLabel = closeLabel; self.faqLabel = faqLabel; self.copyrightLabel = copyrightLabel; self.map = map()
        self.expandedLabel = expandedLabel; self.collapsedLabel = collapsedLabel
    }
    public var body: some View {
        GeometryReader { proxy in
            let safe = proxy.safeAreaInsets
            let wide = KozmosMapInfoLayout.isWide(width: proxy.size.width + safe.leading + safe.trailing)
            let shown = isOpen && available
            map.frame(maxWidth: .infinity, maxHeight: .infinity)
                .environment(\.kozmosMapInfoTrigger, available && triggerPlacement == .shell ? AnyView(trigger(shown: shown)) : nil)
                .overlay(alignment: .topTrailing) {
                    if available && triggerPlacement == .overlay {
                        trigger(shown: shown).padding(KozmosDimensions.primitivesLayoutSpacing200)
                    }
                }
                .overlay(alignment: .trailing) {
                    // Over the map from the screen's own edge, what it holds
                    // inside the device's.
                    if shown && wide {
                        panel.padding(.leading, 1)
                            .frame(width: max(0, KozmosMapInfoLayout.panelWidth - safe.trailing))
                            .overlay(alignment: .leading) {
                                KozmosColors.semanticsBorderSubtle.frame(width: 1).ignoresSafeArea(.container, edges: .vertical)
                            }
                    }
                }
            #if os(iOS)
            .fullScreenCover(isPresented: Binding(get: { shown && !wide }, set: { if !$0 && !wide { isOpen = false } }), onDismiss: { if !isOpen { triggerFocused = true } }) { panel }
            #else
            .sheet(isPresented: Binding(get: { shown && !wide }, set: { if !$0 { isOpen = false } })) { panel }
            #endif
            .onChange(of: isOpen) { if !$0 { triggerFocused = true } }
        }
    }
    /// Unseen while the information is open, and still in its place, so nothing
    /// round it moves.
    private func trigger(shown: Bool) -> some View {
        KozmosMapControlButton(label: triggerLabel, action: { isOpen.toggle() },
                               icon: { KozmosPartMark("info-circle", size: 24, growsWith: .body, upTo: 32) })
            .accessibilityFocused($triggerFocused)
            .opacity(shown ? 0 : 1)
            .allowsHitTesting(!shown)
            .accessibilityHidden(shown)
    }
    private var panel: some View {
        GeometryReader { proxy in
            ScrollView {
                KozmosMapInfoPanel(content: content, brand: brand, closeLabel: closeLabel, faqLabel: faqLabel, copyrightLabel: copyrightLabel, minimumHeight: proxy.size.height, expandedFAQ: $selectedFAQ, expandedLabel: expandedLabel, collapsedLabel: collapsedLabel, onClose: { isOpen = false })
            }.background(KozmosColors.primitivesColorsBackground0)
        }
    }
}
