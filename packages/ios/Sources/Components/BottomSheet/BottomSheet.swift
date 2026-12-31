import SwiftUI

public struct KozmosBottomSheetModifier<SheetContent: View>: ViewModifier {
    @Binding var isPresented: Bool
    let detents: Set<PresentationDetent>
    let dragIndicator: Visibility
    /// False refuses every dismissal but the caller's own (decision 273): a
    /// drag down and a tap outside leave the sheet open, as the system's
    /// `interactiveDismissDisabled` does, and the caller's `isPresented`
    /// still closes it. True writes nothing, so a caller's own
    /// `interactiveDismissDisabled` in the content still holds.
    let dismissible: Bool
    let header: KozmosSheetHeader.Words
    let sheetContent: SheetContent

    /// The sheet's options are `KozmosBottomSheet`'s, which says what each is.
    public init(
        isPresented: Binding<Bool>,
        detents: Set<PresentationDetent> = [.medium, .large],
        dragIndicator: Visibility = .visible,
        dismissible: Bool = true,
        title: String? = nil,
        label: String? = nil,
        showsCloseButton: Bool = false,
        closeLabel: String = "Close bottom sheet",
        @ViewBuilder content: () -> SheetContent
    ) {
        self._isPresented = isPresented
        self.detents = detents
        self.dragIndicator = dragIndicator
        self.dismissible = dismissible
        self.header = .init(title: title, label: label, closeLabel: showsCloseButton ? closeLabel : nil)
        self.sheetContent = content()
    }

    /// The sheet's refusal by its old name: `interactiveDismissDisabled:
    /// true` is `dismissible: false`, the name Dialog, Drawer and Popover
    /// share (decision 273). Kept for one minor release.
    @available(*, deprecated, message: "Use dismissible: false (decision 273)")
    public init(
        isPresented: Binding<Bool>,
        detents: Set<PresentationDetent> = [.medium, .large],
        dragIndicator: Visibility = .visible,
        interactiveDismissDisabled: Bool,
        @ViewBuilder content: () -> SheetContent
    ) {
        self.init(
            isPresented: isPresented,
            detents: detents,
            dragIndicator: dragIndicator,
            dismissible: !interactiveDismissDisabled,
            content: content
        )
    }

    public func body(content host: Content) -> some View {
        host.sheet(isPresented: $isPresented) {
            KozmosSheetBody(header: header, close: { isPresented = false }) { sheetContent }
                .modifier(KozmosSheetSurface())
                .presentationDetents(detents)
                .presentationDragIndicator(dragIndicator)
                .kozmosRefusesInteractiveDismiss(!dismissible)
        }
    }
}

public struct KozmosBottomSheet<SheetContent: View>: View {
    @Binding var isPresented: Bool
    let detents: Set<PresentationDetent>
    let dragIndicator: Visibility
    let dismissible: Bool
    let header: KozmosSheetHeader.Words
    let sheetContent: SheetContent

    /// - Parameters:
    ///   - dismissible: false refuses every dismissal but the sheet's close
    ///     and the caller's own: a drag down and a tap outside leave the sheet
    ///     open (decision 273).
    ///   - title: Drawn at the sheet's top, beside the grip, and the sheet's
    ///     name to VoiceOver (GAP-409): a heading, as React's
    ///     `BottomSheetTitle`. The contents start where it ends, and the room
    ///     round them is still theirs: 16 of their own stands them as the
    ///     web's. One that loads late is empty until it is there, not nil, so
    ///     its room is kept and the contents stay as they are.
    ///   - label: The sheet's name to VoiceOver and nothing drawn, for
    ///     contents that draw their own title, as React's `title`. Beside
    ///     `title` it is what is heard for the sheet.
    ///   - showsCloseButton: The close in the sheet's corner, beside the grip.
    ///     With no title it has a row of its own, 52 tall. It closes a sheet
    ///     that is not `dismissible` too.
    ///   - closeLabel: The close's name to VoiceOver.
    public init(
        isPresented: Binding<Bool>,
        detents: Set<PresentationDetent> = [.medium, .large],
        dragIndicator: Visibility = .visible,
        dismissible: Bool = true,
        title: String? = nil,
        label: String? = nil,
        showsCloseButton: Bool = false,
        closeLabel: String = "Close bottom sheet",
        @ViewBuilder content: () -> SheetContent
    ) {
        self._isPresented = isPresented
        self.detents = detents
        self.dragIndicator = dragIndicator
        self.dismissible = dismissible
        self.header = .init(title: title, label: label, closeLabel: showsCloseButton ? closeLabel : nil)
        self.sheetContent = content()
    }

    /// `interactiveDismissDisabled: true` is `dismissible: false` (decision
    /// 273). Kept for one minor release.
    @available(*, deprecated, message: "Use dismissible: false (decision 273)")
    public init(
        isPresented: Binding<Bool>,
        detents: Set<PresentationDetent> = [.medium, .large],
        dragIndicator: Visibility = .visible,
        interactiveDismissDisabled: Bool,
        @ViewBuilder content: () -> SheetContent
    ) {
        self.init(
            isPresented: isPresented,
            detents: detents,
            dragIndicator: dragIndicator,
            dismissible: !interactiveDismissDisabled,
            content: content
        )
    }

    public var body: some View {
        Color.clear
            .frame(width: 0, height: 0)
            .accessibilityHidden(true)
            .modifier(
                KozmosBottomSheetModifier(
                    isPresented: $isPresented,
                    detents: detents,
                    dragIndicator: dragIndicator,
                    dismissible: dismissible,
                    title: header.title,
                    label: header.label,
                    showsCloseButton: header.closeLabel != nil,
                    closeLabel: header.closeLabel ?? ""
                ) {
                    sheetContent
                }
            )
    }
}

public extension View {
    /// The system's sheet in Kozmos's look. Its options are
    /// `KozmosBottomSheet`'s, which says what each is.
    func kozmosBottomSheet<SheetContent: View>(
        isPresented: Binding<Bool>,
        detents: Set<PresentationDetent> = [.medium, .large],
        dragIndicator: Visibility = .visible,
        dismissible: Bool = true,
        title: String? = nil,
        label: String? = nil,
        showsCloseButton: Bool = false,
        closeLabel: String = "Close bottom sheet",
        @ViewBuilder content: () -> SheetContent
    ) -> some View {
        modifier(
            KozmosBottomSheetModifier(
                isPresented: isPresented,
                detents: detents,
                dragIndicator: dragIndicator,
                dismissible: dismissible,
                title: title,
                label: label,
                showsCloseButton: showsCloseButton,
                closeLabel: closeLabel,
                content: content
            )
        )
    }

    /// `interactiveDismissDisabled: true` is `dismissible: false` (decision
    /// 273). Kept for one minor release.
    @available(*, deprecated, message: "Use dismissible: false (decision 273)")
    func kozmosBottomSheet<SheetContent: View>(
        isPresented: Binding<Bool>,
        detents: Set<PresentationDetent> = [.medium, .large],
        dragIndicator: Visibility = .visible,
        interactiveDismissDisabled: Bool,
        @ViewBuilder content: () -> SheetContent
    ) -> some View {
        kozmosBottomSheet(
            isPresented: isPresented,
            detents: detents,
            dragIndicator: dragIndicator,
            dismissible: !interactiveDismissDisabled,
            content: content
        )
    }
}

/// What a sheet holds, under its own title and close where it has them. With
/// neither, and no name, it is what the app gave and nothing round it.
private struct KozmosSheetBody<Content: View>: View {
    let header: KozmosSheetHeader.Words
    let close: () -> Void
    @ViewBuilder let content: () -> Content

    var body: some View {
        if header.isEmpty {
            content()
        } else {
            VStack(alignment: .leading, spacing: 0) {
                if header.isDrawn { KozmosSheetHeader(words: header, close: close) }
                content().frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            }
            .accessibilityElement(children: .contain)
            .accessibilityLabel(Text(verbatim: header.name))
        }
    }
}

/// A sheet's title and its close, at its top on either side of the system's
/// grip (decision 316), by the corner rule the other panels keep (decision
/// 313): the close 8 from the top and the end, and the title's first line, 16
/// in, level with it, whether it is there or not.
struct KozmosSheetHeader: View {
    struct Words: Equatable {
        var title: String?
        var label: String?
        /// The close's name; nil, there is none.
        var closeLabel: String?

        var isDrawn: Bool { title != nil || closeLabel != nil }
        var isEmpty: Bool { !isDrawn && label == nil }
        /// What VoiceOver calls the sheet.
        var name: String { label ?? title ?? "" }
    }

    let words: Words
    let close: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            if let title = words.title {
                // Empty until it loads, it is a line tall and nothing is heard.
                Text(verbatim: title.isEmpty ? " " : title)
                    .kozmosFont(.overlayTitle, weight: .semibold)
                    .foregroundColor(KozmosInk.default)
                    .fixedSize(horizontal: false, vertical: true)
                    .kozmosCornerTitle(.overlayTitle)
                    .padding(.trailing, words.closeLabel == nil ? 0 : KozmosCorner.room)
                    .accessibilityAddTraits(.isHeader)
                    .accessibilityHeading(.h2)
                    .accessibilityHidden(title.isEmpty)
            }
        }
        // With no title the close's row is its own.
        .frame(maxWidth: .infinity, minHeight: words.title == nil ? KozmosCorner.gap + KozmosCorner.target - KozmosCorner.inset : nil,
               alignment: .topLeading)
        .overlay(alignment: .topTrailing) {
            if let label = words.closeLabel {
                KozmosModalCloseButton(label: label, action: close)
                    .kozmosCornerButton(beside: words.title == nil ? nil : .overlayTitle)
            }
        }
        .padding([.top, .horizontal], KozmosCorner.inset)
    }
}

/// The sheet's one surface, Kozmos's background from top to bottom, with what
/// it holds at the top. Behind that alone it was a band across the system's
/// grey sheet.
private struct KozmosSheetSurface: ViewModifier {
    func body(content: Content) -> some View {
        if #available(iOS 16.4, macOS 13.3, *) {
            content
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                .presentationBackground(KozmosColors.primitivesColorsBackground0)
        } else {
            content
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                .background(KozmosColors.primitivesColorsBackground0.ignoresSafeArea())
        }
    }
}
