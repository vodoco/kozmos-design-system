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
    let sheetContent: SheetContent

    public init(
        isPresented: Binding<Bool>,
        detents: Set<PresentationDetent> = [.medium, .large],
        dragIndicator: Visibility = .visible,
        dismissible: Bool = true,
        @ViewBuilder content: () -> SheetContent
    ) {
        self._isPresented = isPresented
        self.detents = detents
        self.dragIndicator = dragIndicator
        self.dismissible = dismissible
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
            sheetContent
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
    let sheetContent: SheetContent

    /// - Parameter dismissible: false refuses every dismissal but the
    ///   caller's own: a drag down and a tap outside leave the sheet open
    ///   (decision 273).
    public init(
        isPresented: Binding<Bool>,
        detents: Set<PresentationDetent> = [.medium, .large],
        dragIndicator: Visibility = .visible,
        dismissible: Bool = true,
        @ViewBuilder content: () -> SheetContent
    ) {
        self._isPresented = isPresented
        self.detents = detents
        self.dragIndicator = dragIndicator
        self.dismissible = dismissible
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
                    dismissible: dismissible
                ) {
                    sheetContent
                }
            )
    }
}

public extension View {
    func kozmosBottomSheet<SheetContent: View>(
        isPresented: Binding<Bool>,
        detents: Set<PresentationDetent> = [.medium, .large],
        dragIndicator: Visibility = .visible,
        dismissible: Bool = true,
        @ViewBuilder content: () -> SheetContent
    ) -> some View {
        modifier(
            KozmosBottomSheetModifier(
                isPresented: isPresented,
                detents: detents,
                dragIndicator: dragIndicator,
                dismissible: dismissible,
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
