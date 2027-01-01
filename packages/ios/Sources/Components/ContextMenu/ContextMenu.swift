import SwiftUI

public extension View {
    /// A context menu on the view (GAP-155): the same rows `KozmosMenu`
    /// draws, from the same `KozmosMenuContent`, opened as the system opens
    /// a context menu. A long press on touch; a secondary click on a pointer
    /// (iPad, Mac Catalyst, macOS). VoiceOver offers it as the element's
    /// menu. The system draws it, as it draws `KozmosMenu`.
    ///
    /// - Parameters:
    ///   - content: The menu's label and items, as `KozmosMenu` takes them.
    ///   - disabled: The menu is off on this view (GAP-419): a long press and
    ///     a secondary click open nothing, and VoiceOver offers none. The view
    ///     is not disabled: it draws as it did and takes its own presses.
    ///   - onItemSelect: Called with the item picked; the menu closes.
    func kozmosContextMenu(
        _ content: KozmosMenuContent,
        disabled: Bool = false,
        onItemSelect: @escaping (KozmosMenuItem) -> Void = { _ in }
    ) -> some View {
        modifier(KozmosContextMenuModifier(content: content, disabled: disabled, onItemSelect: onItemSelect))
    }
}

/// SwiftUI's `.contextMenu` with `KozmosMenu`'s rows.
struct KozmosContextMenuModifier: ViewModifier {
    let content: KozmosMenuContent
    var disabled = false
    let onItemSelect: (KozmosMenuItem) -> Void

    /// The rows the menu draws: `KozmosMenu`'s own.
    var rows: KozmosMenuRows {
        KozmosMenuRows(content: content, isContextMenu: true, onItemSelect: onItemSelect)
    }

    /// What the system is given: nothing while the menu is off.
    var shownRows: KozmosMenuRows? { disabled ? nil : rows }

    func body(content view: Content) -> some View {
        // A menu with nothing in it does not open. The rows go, and not the
        // menu, so what is in the view keeps its state as this changes.
        view.contextMenu { shownRows }
    }
}
