import SwiftUI

/// How large a dialog is, as React's `DialogContent size`.
public enum KozmosDialogSize: String, CaseIterable, Sendable {
    /// At most 512 wide, as tall as its content, 32 from the window's edges.
    case `default`
    /// The window less 16 on each side (decision 202, GAP-259), for media
    /// shown large: the header keeps its height and the content takes the
    /// rest.
    case full
}

public struct KozmosDialog<Content: View>: View {
    @Binding var isPresented: Bool
    let title: String?
    let description: String?
    let bodyText: String?
    let primaryActionTitle: String?
    let secondaryActionTitle: String?
    let showsCloseButton: Bool
    /// The close's name, read by VoiceOver: "Close dialog" by default, as
    /// Drawer's is "Close drawer" and React's `closeLabel` is (decision 245).
    let closeLabel: String
    let onPrimaryAction: (() -> Void)?
    let onSecondaryAction: (() -> Void)?
    let size: KozmosDialogSize
    /// False refuses every dismissal but the dialog's own: a tap on the
    /// scrim and VoiceOver's escape leave it open, and its close and the
    /// caller's `isPresented` still close it (decision 273).
    let dismissible: Bool
    let content: () -> Content
    /// Above the title (decision 195, GAP-214): set by `media(label:bleeds:_:)`.
    var media: AnyView?
    var mediaLabel: String?
    var mediaBleeds = false

    public init(
        isPresented: Binding<Bool>,
        showsCloseButton: Bool = true,
        closeLabel: String = "Close dialog",
        size: KozmosDialogSize = .default,
        dismissible: Bool = true,
        @ViewBuilder content: @escaping () -> Content
    ) {
        self._isPresented = isPresented
        self.title = nil
        self.description = nil
        self.bodyText = nil
        self.primaryActionTitle = nil
        self.secondaryActionTitle = nil
        self.showsCloseButton = showsCloseButton
        self.closeLabel = closeLabel
        self.onPrimaryAction = nil
        self.onSecondaryAction = nil
        self.size = size
        self.dismissible = dismissible
        self.content = content
    }

    public init(
        isPresented: Binding<Bool>,
        title: String,
        description: String? = nil,
        bodyText: String? = nil,
        primaryActionTitle: String? = nil,
        secondaryActionTitle: String? = nil,
        showsCloseButton: Bool = true,
        closeLabel: String = "Close dialog",
        onPrimaryAction: (() -> Void)? = nil,
        onSecondaryAction: (() -> Void)? = nil,
        size: KozmosDialogSize = .default,
        dismissible: Bool = true
    ) where Content == EmptyView {
        self._isPresented = isPresented
        self.title = title
        self.description = description
        self.bodyText = bodyText
        self.primaryActionTitle = primaryActionTitle
        self.secondaryActionTitle = secondaryActionTitle
        self.showsCloseButton = showsCloseButton
        self.closeLabel = closeLabel
        self.onPrimaryAction = onPrimaryAction
        self.onSecondaryAction = onSecondaryAction
        self.size = size
        self.dismissible = dismissible
        self.content = { EmptyView() }
    }

    /// Media above the title, an illustration or a photo (decision 195,
    /// GAP-214), as React's `DialogHeader media`.
    ///
    /// - Parameters:
    ///   - label: Its name, read as an image. Left out, the media is
    ///     decorative and VoiceOver skips it.
    ///   - bleeds: True reaches the dialog's edges and top corners, past its
    ///     24 of padding; false keeps it inside the padding. The close button
    ///     stays in the dialog's top corner, on its own surface, over the
    ///     media.
    public func media<Media: View>(
        label: String? = nil,
        bleeds: Bool = false,
        @ViewBuilder _ media: () -> Media
    ) -> KozmosDialog {
        var dialog = self
        dialog.media = AnyView(media())
        dialog.mediaLabel = label
        dialog.mediaBleeds = bleeds
        return dialog
    }

    public var body: some View {
        ZStack {
            if isPresented {
                KozmosColors.semanticsOverlayScrim
                    .edgesIgnoringSafeArea(.all)
                    .onTapGesture {
                        if dismissible { isPresented = false }
                    }

                dialogSurface
                    // A modal: VoiceOver stays in the dialog, and its escape
                    // gesture (a two-finger Z) closes it, as Drawer's panel
                    // takes it, so a dialog drawn with no close
                    // (`showsCloseButton: false`) still has a way out.
                    .accessibilityElement(children: .contain)
                    .accessibilityAddTraits(.isModal)
                    .accessibilityAction(.escape) {
                        if dismissible { withAnimation { isPresented = false } }
                    }
                    // The window less 16 each side, as the web's; full is
                    // all of that (decision 202).
                    .padding(KozmosDimensions.primitivesLayoutSpacing200)
            }
        }
        .animation(.easeInOut(duration: 0.2), value: isPresented)
    }

    private var dialogSurface: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing300) {
            VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing200) {
            if let media {
                mediaView(media)
            }
            HStack(alignment: .top, spacing: KozmosDimensions.primitivesLayoutSpacing200) {
                VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                    if let title {
                        // 10 over the words and 36 at least, as the web's:
                        // a description under one line starts where the
                        // close's target ends, 68 from the dialog's top, and
                        // with no close the words stay where they are.
                        Text(title)
                            .kozmosFont(.overlayTitle, weight: .semibold)
                            .foregroundColor(KozmosInk.default)
                            // Whole: in a least height a text is cut to it.
                            .fixedSize(horizontal: false, vertical: true)
                            .padding(.top, Self.titleTop)
                            .frame(minHeight: 36, alignment: .top)
                    }

                    if let description {
                        Text(description)
                            .kozmosFont(.relaxed)
                            .foregroundColor(KozmosColors.primitivesColorsForeground400)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)

                if showsCloseButton && media == nil {
                    closeButton
                        .kozmosOnFirstLine(of: title == nil ? nil : .overlayTitle)
                        .padding(.top, title == nil ? 0 : Self.titleTop)
                }
            }
            }
            // All its words first, as Drawer's; an illustration gives way.
            .layoutPriority(media == nil ? 1 : 0)

            if size == .full {
                // The content takes what the header and actions leave.
                dialogContent
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            } else {
                dialogContent
            }

            if primaryActionTitle != nil || secondaryActionTitle != nil {
                HStack(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                    Spacer()

                    if let secondaryActionTitle, let onSecondaryAction {
                        dialogActionButton(
                            title: secondaryActionTitle,
                            variant: .secondary,
                            action: onSecondaryAction
                        )
                    }

                    if let primaryActionTitle, let onPrimaryAction {
                        dialogActionButton(
                            title: primaryActionTitle,
                            variant: .primary,
                            action: onPrimaryAction
                        )
                    }
                }
            }
        }
        .padding(KozmosDimensions.primitivesLayoutSpacing300)
        .frame(
            maxWidth: size == .full ? .infinity : 512,
            maxHeight: size == .full ? .infinity : nil,
            alignment: .topLeading
        )
        .background(KozmosColors.semanticsSurface0)
        .cornerRadius(KozmosDimensions.semanticsRadiusContainer)
        .overlay(
            RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer)
                .strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1)
        )
        .overlay(alignment: .topTrailing) {
            // Over media the close keeps the dialog's top corner, 24 in, on
            // the dialog's surface so it reads over any picture; borderless,
            // as everywhere (decision 245).
            if showsCloseButton && media != nil {
                closeButton
                    .background(Circle().fill(KozmosColors.semanticsSurface0))
                    .padding(KozmosDimensions.primitivesLayoutSpacing300)
            }
        }
        .kozmosElevation(KozmosShadows.semanticsElevationOverlay)
    }

    /// The room over the title's words, as the web's.
    private static var titleTop: CGFloat { 10 }

    /// Drawer's close (decision 245, GAP-360): borderless, its glyph muted
    /// grey, Figma's 16 `x-close` in a 44 target (decisions 251 and 253),
    /// named by `closeLabel`. `showsCloseButton: false` draws none; a tap on the scrim,
    /// VoiceOver's escape and the dialog's own actions still close it.
    private var closeButton: some View {
        KozmosModalCloseButton(label: closeLabel) {
            withAnimation {
                isPresented = false
            }
        }
    }

    /// The media, inside the padding or, bleeding, out to the dialog's edges
    /// and top corners, where the surface's own corner clips it. Named, it is
    /// one image to VoiceOver; unnamed, it is hidden.
    @ViewBuilder
    private func mediaView(_ media: AnyView) -> some View {
        let placed = media
            .frame(maxWidth: .infinity)
            .padding(.horizontal, mediaBleeds ? -KozmosDimensions.primitivesLayoutSpacing300 : 0)
            .padding(.top, mediaBleeds ? -KozmosDimensions.primitivesLayoutSpacing300 : 0)
        if let mediaLabel {
            placed
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(mediaLabel)
                .accessibilityAddTraits(.isImage)
        } else {
            placed.accessibilityHidden(true)
        }
    }

    @ViewBuilder
    private var dialogContent: some View {
        if let bodyText {
            Text(bodyText)
                .kozmosFont(.body)
                .foregroundColor(KozmosInk.default)
        } else {
            content()
        }
    }

    private enum DialogActionVariant {
        case primary
        case secondary
    }

    private func dialogActionButton(
        title: String,
        variant: DialogActionVariant,
        action: @escaping () -> Void
    ) -> some View {
        KozmosButton(
            title,
            variant: variant == .primary ? .default : .outline,
            size: variant == .primary ? .lg : .default,
            action: action
        )
    }
}
