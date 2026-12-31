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

/// The status a dialog is about, as React's `DialogHeader tone` (GAP-531).
public enum KozmosDialogTone: String, CaseIterable, Sendable {
    /// No status: the plain dialog.
    case `default`
    /// What may be lost, such as changes that are not saved.
    case warning
    /// What cannot be undone.
    case critical
    case success
    case info

    /// Notice's tone of the same name, whose mark and ink the title takes, as
    /// Toast does; nil for a dialog with no status.
    var notice: KozmosNoticeTone? {
        switch self {
        case .default: return nil
        case .warning: return .warning
        case .critical: return .critical
        case .success: return .success
        case .info: return .info
        }
    }

    /// What VoiceOver hears before the title, until the app gives its own.
    var word: String {
        switch self {
        case .default: return ""
        case .warning: return "Warning"
        case .critical: return "Critical"
        case .success: return "Success"
        case .info: return "Information"
        }
    }

    /// The colour of the tint behind the title: the emotion's surface.
    var surface: Color {
        switch self {
        case .default: return .clear
        case .warning: return KozmosColors.semanticsEmotionAlertSurface
        case .critical: return KozmosColors.semanticsEmotionDangerSurface
        case .success: return KozmosColors.semanticsEmotionSuccessSurface
        case .info: return KozmosColors.semanticsEmotionInformativeSurface
        }
    }

    /// How much of `surface` is laid on at the dialog's top edge (decision 323).
    static let tintStrength = 0.35
}

/// How a dialog's two buttons are laid out, as React's `DialogFooter layout`
/// (GAP-422).
public enum KozmosDialogFooterLayout: String, CaseIterable, Sendable {
    /// A row at the contents' end, the main action last; where the two do not
    /// fit one row, a column at the end, the main one on top.
    case responsive
    /// A column at every width, each button as wide as the contents, the main
    /// action first: for a short choice of what to do next.
    case stacked
}

public struct KozmosDialog<Content: View>: View {
    @Binding var isPresented: Bool
    @KozmosReduceMotion private var reduceMotion
    @Environment(\.kozmosAnalytics) private var trackEvent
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
    /// The status the dialog is about (GAP-531): its mark stands before the
    /// title and a tint of its colour fades out behind it, in the title's area
    /// alone (decision 323). Nothing else moves.
    let tone: KozmosDialogTone
    /// The status in words, read before the title: "Warning, Delete the
    /// map?". Nil is the tone's own word, in English.
    let toneLabel: String?
    /// The first button's look (GAP-531). `tone` never sets it.
    let primaryActionVariant: KozmosButtonVariant
    /// How the two buttons are laid out (GAP-422).
    let footerLayout: KozmosDialogFooterLayout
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
        // Its content draws its own title, so there is nothing to mark.
        self.tone = .default
        self.toneLabel = nil
        self.primaryActionVariant = .default
        // And its own actions.
        self.footerLayout = .responsive
        self.content = content
    }

    /// - Parameters:
    ///   - tone: The status the dialog is about (GAP-531): `.warning` for what
    ///     may be lost, `.critical` for what cannot be undone, `.success` and
    ///     `.info`. It draws the title's area and nothing else: name what each
    ///     action does. Under `media` there is no tint, and the mark and the
    ///     word say it.
    ///   - toneLabel: The status in words, which VoiceOver hears before the
    ///     title: "Warning", "Critical", "Success" or "Information" by
    ///     default. Localize it here.
    ///   - primaryActionVariant: The first button's look: `.destructive`, red,
    ///     for what cannot be undone. `tone` never changes a button, so a
    ///     critical dialog's is the brand's until you say.
    ///   - footerLayout: `.stacked` puts the buttons one over the other at
    ///     every width, each as wide as the contents, the first action on top
    ///     and read first.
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
        dismissible: Bool = true,
        tone: KozmosDialogTone = .default,
        toneLabel: String? = nil,
        primaryActionVariant: KozmosButtonVariant = .default,
        footerLayout: KozmosDialogFooterLayout = .responsive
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
        self.tone = tone
        self.toneLabel = toneLabel
        self.primaryActionVariant = primaryActionVariant
        self.footerLayout = footerLayout
        self.content = { EmptyView() }
    }

    /// Media above the title, an illustration or a photo (decision 195,
    /// GAP-214), as React's `DialogHeader media`.
    ///
    /// - Parameters:
    ///   - label: Its name, read as an image. Left out, the media is
    ///     decorative and VoiceOver skips it.
    ///   - bleeds: True reaches the dialog's edges and top corners, past its
    ///     16 of padding; false keeps it inside the padding. The close button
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
                    .kozmosCoversHotspots()
                    .edgesIgnoringSafeArea(.all)
                    .onTapGesture {
                        if dismissible { close() }
                    }

                dialogSurface
                    .kozmosOverHotspotCover()
                    // A modal: VoiceOver stays in the dialog, and its escape
                    // gesture (a two-finger Z) closes it, as Drawer's panel
                    // takes it, so a dialog drawn with no close
                    // (`showsCloseButton: false`) still has a way out.
                    .accessibilityElement(children: .contain)
                    .accessibilityAddTraits(.isModal)
                    .accessibilityAction(.escape) {
                        if dismissible { close() }
                    }
                    // The window less 16 each side, as the web's; full is
                    // all of that (decision 202).
                    .padding(KozmosDimensions.primitivesLayoutSpacing200)
                    // It grows from 95 % as it comes in, as the web's.
                    .transition(.opacity.combined(with: .scale(scale: 0.95)))
            }
        }
        .animation(KozmosPartMotion.dialog(reduceMotion: reduceMotion), value: isPresented)
    }

    private var dialogSurface: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing300) {
            // The words under the media are 26 below it, as the web's.
            VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing300) {
            if let media {
                mediaView(media)
            }
            // The description runs under the title and its close, from edge to
            // edge, as the web's: the close is laid over the title's row, and
            // only the title keeps clear of it.
            VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                if let title {
                    // Level with the close, and 28 at least, as the web's: a
                    // description under one line starts where the close's
                    // target ends, 52 from the dialog's top, and with no close
                    // the words stay where they are.
                    titleWords(title)
                        .kozmosCornerTitle(.overlayTitle)
                        .frame(minHeight: Self.titleHeight, alignment: .top)
                        // Whole, and never offered as less: with a least
                        // height alone a text is cut to it, and the words
                        // under it are cut to what it was thought to take.
                        .fixedSize(horizontal: false, vertical: true)
                        .anchorPreference(key: KozmosDialogTitlePlace.self, value: .bounds) { $0 }
                        .padding(.trailing, closeInCorner ? KozmosCorner.room : 0)
                }

                if let description {
                    Text(description)
                        .kozmosFont(.relaxed)
                        .foregroundColor(KozmosColors.primitivesColorsForeground400)
                }
            }
            // With no title of the dialog's own, the close's row is its own.
            .frame(maxWidth: .infinity, minHeight: title == nil && closeInCorner ? KozmosCorner.gap + KozmosCorner.target - KozmosCorner.inset : nil,
                   alignment: .topLeading)
            .overlay(alignment: .topTrailing) {
                if closeInCorner {
                    closeButton
                        .kozmosCornerButton(beside: title == nil ? nil : .overlayTitle)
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
                actions
            }
        }
        .padding(KozmosCorner.padding)
        .frame(
            maxWidth: size == .full ? .infinity : 512,
            maxHeight: size == .full ? .infinity : nil,
            alignment: .topLeading
        )
        .backgroundPreferenceValue(KozmosDialogTitlePlace.self) { title in
            if let title, tone != .default, media == nil { tint(behind: title) }
        }
        .background(KozmosColors.semanticsSurface0)
        .cornerRadius(KozmosCorner.card)
        .overlay(
            RoundedRectangle(cornerRadius: KozmosCorner.card)
                .strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1)
        )
        .overlay(alignment: .topTrailing) {
            // Over media the close keeps the dialog's top corner, on the
            // dialog's surface so it reads over any picture; borderless, as
            // everywhere (decision 245).
            if showsCloseButton && media != nil {
                closeButton
                    .background(RoundedRectangle(cornerRadius: KozmosCorner.button).fill(KozmosColors.semanticsSurface0))
                    .padding(KozmosCorner.edge + KozmosCorner.gap)
            }
        }
        .kozmosElevation(KozmosShadows.semanticsElevationOverlay)
    }

    /// The close is in the dialog's corner, beside its title; over media it is
    /// the media's.
    private var closeInCorner: Bool { showsCloseButton && media == nil }

    /// The title, and with a status its mark before it: 20 on the middle of
    /// the title's first line, 8 from the words, which wrap beside it. The
    /// words say the status to VoiceOver.
    @ViewBuilder private func titleWords(_ title: String) -> some View {
        let words = Text(title)
            .kozmosFont(.overlayTitle, weight: .semibold)
            .foregroundColor(KozmosInk.default)
            .accessibilityAddTraits(.isHeader)
            .accessibilityHeading(.h2)
        if let status = tone.notice {
            HStack(alignment: .top, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                KozmosDialogMark(status: status)
                words.accessibilityLabel(Text(verbatim: "\(toneLabel ?? tone.word), \(title)"))
            }
        } else {
            words
        }
    }

    /// The status's tint, over the dialog's surface and under its words: from
    /// inside the edge at the top, gone where the title's area ends, at the
    /// description, 8 under the title, or 16 under it where there is none.
    private func tint(behind title: Anchor<CGRect>) -> some View {
        GeometryReader { dialog in
            LinearGradient(
                colors: [tone.surface.opacity(KozmosDialogTone.tintStrength), tone.surface.opacity(0)],
                startPoint: .top,
                endPoint: .bottom
            )
            .frame(height: max(0, dialog[title].maxY - KozmosCorner.edge + (
                description == nil ? KozmosCorner.inset : KozmosDimensions.primitivesLayoutSpacing100)))
            .padding(.top, KozmosCorner.edge)
        }
    }

    /// The least a title takes, so what is 8 under one line of it is under the
    /// close's target too.
    private static var titleHeight: CGFloat {
        KozmosCorner.gap + KozmosCorner.target - KozmosCorner.inset - KozmosDimensions.primitivesLayoutSpacing100
    }

    /// Drawer's close (decision 245, GAP-360): borderless, its glyph muted
    /// grey, Figma's 16 `x-close` in a 44 target (decisions 251 and 253),
    /// named by `closeLabel`. `showsCloseButton: false` draws none; a tap on the scrim,
    /// VoiceOver's escape and the dialog's own actions still close it.
    private var closeButton: some View {
        KozmosModalCloseButton(label: closeLabel, action: close)
    }

    /// The visitor closes it: the tracker hears `dialog_closed`, then the app
    /// is asked. What the app closes by itself is not told.
    private func close() {
        guard isPresented else { return }
        trackEvent(KozmosAnalyticsEvent(eventName: "dialog_closed", component: "Dialog"))
        withAnimation { isPresented = false }
    }

    /// The media, inside the padding or, bleeding, out to the dialog's edges
    /// and top corners, where the surface's own corner clips it. Named, it is
    /// one image to VoiceOver; unnamed, it is hidden.
    @ViewBuilder
    private func mediaView(_ media: AnyView) -> some View {
        let placed = media
            .frame(maxWidth: .infinity)
            .padding(.horizontal, mediaBleeds ? -KozmosCorner.padding : 0)
            .padding(.top, mediaBleeds ? -KozmosCorner.padding : 0)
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

    /// The actions in a row at the contents' end, 8 apart, the main one last;
    /// where the two do not fit one row, the main one on top, as the web's.
    /// Stacked, a column from edge to edge at every width.
    @ViewBuilder private var actions: some View {
        if footerLayout == .stacked {
            actionColumn
        } else {
            ViewThatFits(in: .horizontal) {
                HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                    secondaryAction
                    primaryAction
                }
                actionColumn
            }
            .frame(maxWidth: .infinity, alignment: .trailing)
        }
    }

    private var actionColumn: some View {
        VStack(alignment: .trailing, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            primaryAction
            secondaryAction
        }
    }

    @ViewBuilder private var primaryAction: some View {
        if let primaryActionTitle, let onPrimaryAction {
            dialogActionButton(title: primaryActionTitle, variant: primaryActionVariant, action: onPrimaryAction)
        }
    }

    @ViewBuilder private var secondaryAction: some View {
        if let secondaryActionTitle, let onSecondaryAction {
            dialogActionButton(title: secondaryActionTitle, variant: .outline, action: onSecondaryAction)
        }
    }

    private func dialogActionButton(
        title: String,
        variant: KozmosButtonVariant,
        action: @escaping () -> Void
    ) -> some View {
        KozmosButton(
            title,
            variant: variant,
            fillsWidth: footerLayout == .stacked,
            action: action
        )
    }
}

/// Where the title's box is, for the tint behind it.
private struct KozmosDialogTitlePlace: PreferenceKey {
    static let defaultValue: Anchor<CGRect>? = nil
    static func reduce(value: inout Anchor<CGRect>?, nextValue: () -> Anchor<CGRect>?) { value = value ?? nextValue() }
}

/// A status's mark before a dialog's title: Toast's for it, 20 and growing
/// with the title, in a box as tall as the title's line, so the two are level.
private struct KozmosDialogMark: View {
    let status: KozmosNoticeTone
    @ScaledMetric(relativeTo: KozmosTextStep.overlayTitle.curve) private var line = KozmosTextStep.overlayTitle.line

    var body: some View {
        KozmosPartMark(status.markName, size: 20, growsWith: KozmosTextStep.overlayTitle.curve)
            .foregroundColor(status.ink)
            .frame(height: line)
    }
}
