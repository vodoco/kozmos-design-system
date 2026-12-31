import SwiftUI

public enum KozmosMenuContentType: String, CaseIterable {
    case basic
    case checkbox
    case radio
    case submenu
}

public struct KozmosMenuItem: Identifiable, Hashable {
    public let id: String
    public let text: String
    public let shortcut: String?
    public let isChecked: Bool
    public let isSelected: Bool
    public let submenuItems: [String]
    /// The item leaves the app (decision 152, as `KozmosLink`'s `external`):
    /// Pointr's new-tab icon, `link-external-01`, at the row's end, and
    /// `externalLabel` as VoiceOver's hint. Opening is still the caller's,
    /// in `onItemSelect`.
    public let external: Bool
    /// What VoiceOver says after the item when `external`, as a hint:
    /// "Opens in your browser" by default. Empty, it says nothing more.
    public let externalLabel: String
    /// The item is listed and cannot be chosen (GAP-437), as React's
    /// `disabled`: the menu draws it in the system's own grey, VoiceOver says
    /// it is dimmed, and a press chooses nothing. A submenu's row is drawn as
    /// an item with no submenu, and does not open: the system has no disabled
    /// submenu.
    public let disabled: Bool

    public init(
        id: String? = nil,
        text: String,
        shortcut: String? = nil,
        isChecked: Bool = false,
        isSelected: Bool = false,
        submenuItems: [String] = [],
        external: Bool = false,
        externalLabel: String = "Opens in your browser",
        disabled: Bool = false
    ) {
        self.id = id ?? text
        self.text = text
        self.shortcut = shortcut
        self.isChecked = isChecked
        self.isSelected = isSelected
        self.submenuItems = submenuItems
        self.external = external
        self.externalLabel = externalLabel
        self.disabled = disabled
    }
}

public struct KozmosMenuContent: Hashable {
    public let label: String?
    public let items: [KozmosMenuItem]
    public let contentType: KozmosMenuContentType

    public init(
        label: String? = nil,
        items: [KozmosMenuItem],
        contentType: KozmosMenuContentType = .basic
    ) {
        self.label = label
        self.items = items
        self.contentType = contentType
    }
}

public struct KozmosMenu: View {
    let title: String
    let content: KozmosMenuContent
    let disabled: Bool
    let onItemSelect: (KozmosMenuItem) -> Void

    /// - Parameter disabled: The menu cannot be opened (GAP-437): its title is
    ///   in the disabled grey, and VoiceOver says it is dimmed. `.disabled(true)`
    ///   round the menu closes it too, in the system's fainter grey.
    public init(title: String, items: [String], disabled: Bool = false, onSelect: @escaping (String) -> Void) {
        self.title = title
        self.disabled = disabled
        self.content = KozmosMenuContent(items: items.map { KozmosMenuItem(text: $0) })
        self.onItemSelect = { item in onSelect(item.text) }
    }

    /// - Parameter disabled: The menu cannot be opened, as above.
    public init(
        title: String,
        content: KozmosMenuContent,
        disabled: Bool = false,
        onItemSelect: @escaping (KozmosMenuItem) -> Void = { _ in }
    ) {
        self.title = title
        self.disabled = disabled
        self.content = content
        self.onItemSelect = onItemSelect
    }
    
    /// The rows the menu draws, which `kozmosContextMenu` draws too.
    var rows: KozmosMenuRows {
        KozmosMenuRows(content: content, onItemSelect: onItemSelect)
    }

    public var body: some View {
        Menu {
            rows
        } label: {
            label
        }
        // The title alone, as iOS draws a Menu: a Mac drew AppKit's
        // pull-down button round it.
        .kozmosMenuTriggerStyle(hoverShape: Rectangle())
        .disabled(disabled)
    }

    /// The title, in the tint, as iOS's Menu draws a title with no colour of
    /// its own: a Mac's menu is a button in Kozmos's borderless style, which
    /// sets no colour, so there the title names the tint itself. Disabled, it
    /// is Kozmos's one grey.
    @ViewBuilder private var label: some View {
        if disabled {
            Text(title).foregroundColor(KozmosDisabledLook.ink)
        } else {
            #if os(iOS) && !targetEnvironment(macCatalyst)
            Text(title)
            #else
            Text(title).foregroundStyle(.tint)
            #endif
        }
    }
}

/// A menu's rows: its label and its items, as `KozmosMenu` and
/// `kozmosContextMenu` both draw them, inside SwiftUI's `Menu` and
/// `.contextMenu`, which the system draws.
struct KozmosMenuRows: View {
    let content: KozmosMenuContent
    /// The menu is a context menu, as analytics hears of it.
    var isContextMenu = false
    let onItemSelect: (KozmosMenuItem) -> Void

    @Environment(\.kozmosAnalytics) private var trackEvent
    @Environment(\.layoutDirection) private var layoutDirection
    @Environment(\.displayScale) private var displayScale
    /// A mark's side: the body text's size, as a link's icon is.
    @ScaledMetric(relativeTo: .body) private var iconSide: CGFloat = 17

    var body: some View {
        if let label = content.label {
            Text(label)
                .kozmosFont(.small, weight: .semibold, lineBox: false)
                .foregroundColor(KozmosColors.primitivesColorsForeground500)
            Divider().overlay(KozmosColors.semanticsBorderSubtle)
        }

        ForEach(content.items) { item in
            menuRow(for: item)
                .disabled(item.disabled)
                .modifier(KozmosMenuExternalHint(item: item))
        }
    }

    /// An item chosen, which analytics hears of first. React's checkbox and
    /// radio rows, and the row that opens a submenu, are not items.
    private func choose(_ item: KozmosMenuItem) {
        trackEvent(KozmosAnalyticsEvent(eventName: "menu_item_selected", component: isContextMenu ? "ContextMenu" : "Menu"))
        onItemSelect(item)
    }

    @ViewBuilder
    private func menuRow(for item: KozmosMenuItem) -> some View {
        switch content.contentType {
        case .basic:
            Button {
                choose(item)
            } label: {
                if item.external {
                    Label { title(item) } icon: { image(KozmosLink.newTabGlyph, mirrored: isRightToLeft) }
                } else {
                    title(item)
                }
            }
        case .checkbox:
            Button {
                onItemSelect(item)
            } label: {
                marked(item.text, item.isChecked ? KozmosIcon.glyph(for: "check") : nil)
            }
            .accessibilityAddTraits(item.isChecked ? .isSelected : [])
        case .radio:
            Button {
                onItemSelect(item)
            } label: {
                marked(item.text, item.isSelected ? Self.chosenGlyph : nil)
            }
            .accessibilityAddTraits(item.isSelected ? .isSelected : [])
        case .submenu:
            // The system's submenu cannot be disabled: it stays black and
            // opens. A disabled one is a row that chooses nothing.
            if item.submenuItems.isEmpty || item.disabled {
                if item.external {
                    Button {
                        choose(item)
                    } label: {
                        Label { Text(item.text) } icon: { image(KozmosLink.newTabGlyph, mirrored: isRightToLeft) }
                    }
                } else {
                    Button(item.text) {
                        choose(item)
                    }
                }
            } else {
                // A submenu is a row of the menu it is in, which the system
                // draws, as it draws the rest; it takes no trigger style.
                Menu(item.text) {
                    ForEach(item.submenuItems, id: \.self) { submenuItem in
                        Button(submenuItem) {
                            choose(
                                KozmosMenuItem(
                                    id: "\(item.id)/\(submenuItem)",
                                    text: submenuItem
                                )
                            )
                        }
                    }
                }
            }
        }
    }

    @ViewBuilder
    private func title(_ item: KozmosMenuItem) -> some View {
        HStack {
            Text(item.text)

            if let shortcut = item.shortcut {
                Spacer()
                Text(shortcut)
                    .foregroundColor(KozmosColors.primitivesColorsForeground500)
            }
        }
    }

    /// A row and its mark: `check` for an item that is on, a dot for the one
    /// chosen of several, as the web's menu draws them, and none for an item
    /// that is off, where the menu drew SF Symbols' empty square and ring.
    @ViewBuilder
    private func marked(_ text: String, _ glyph: KozmosPointrGlyph?) -> some View {
        if let glyph {
            Label { Text(text) } icon: { image(glyph) }
        } else {
            Text(text)
        }
    }

    /// The dot beside the item chosen of several: the web's `Circle` at 8 in
    /// its 16 box, filled as well as stroked.
    static let chosenGlyph: KozmosPointrGlyph? = KozmosPointrGlyph.part("Circle").map { circle in
        var dot = circle.canonicalPath
        dot.addPath(dot.strokedPath(StrokeStyle(lineWidth: 2)))
        let half = CGAffineTransform(translationX: -12, y: -12)
            .concatenating(CGAffineTransform(scaleX: 0.5, y: 0.5))
            .concatenating(CGAffineTransform(translationX: 12, y: 12))
        return KozmosPointrGlyph(canonicalPath: dot.applying(half), isFilled: true)
    }

    private var isRightToLeft: Bool { layoutDirection == .rightToLeft }

    /// A glyph as an image, the one thing besides text a system menu's row
    /// draws: a template the menu tints as its words.
    private func image(_ glyph: KozmosPointrGlyph, mirrored: Bool = false) -> Image? {
        KozmosGlyphImage.image(glyph, side: iconSide, scale: displayScale, mirrored: mirrored)
    }
}

/// An external item's hint, "Opens in your browser" or the product's words.
private struct KozmosMenuExternalHint: ViewModifier {
    let item: KozmosMenuItem

    func body(content: Content) -> some View {
        if item.external && !item.externalLabel.isEmpty {
            content.accessibilityHint(Text(verbatim: item.externalLabel))
        } else {
            content
        }
    }
}
