import SwiftUI
#if canImport(UIKit)
import UIKit
#endif

/// What a toast tells VoiceOver as it appears.
struct KozmosToastAnnouncement: Equatable {
    let message: String
    /// Queued behind current speech (polite), or said over it (assertive).
    let queued: Bool
}

/// A toast's tone, React's `toast()` tones and Compose's `KozmosToastTone`
/// (GAP-167): Notice's (info, warning, critical) with success, and neutral,
/// the default, which draws no mark.
public enum KozmosToastTone: String, CaseIterable, Sendable {
    case neutral
    case success
    case info
    case warning
    case critical

    /// Notice's tone of the same name, whose mark and ink a toned toast draws.
    var notice: KozmosNoticeTone? {
        switch self {
        case .neutral: return nil
        case .success: return .success
        case .info: return .info
        case .warning: return .warning
        case .critical: return .critical
        }
    }
}

/// How a toast is said as it appears (GAP-464), as `toast()`'s `live` on the
/// web and on Compose: React's `type` is `foreground` for assertive and
/// `background` for polite.
public enum KozmosToastLive: String, CaseIterable, Sendable {
    /// After what VoiceOver is saying: news that can wait.
    case polite
    /// Over it, at once.
    case assertive
}

public struct KozmosToast: View {
    @Binding var isPresented: Bool
    let title: String
    let description: String?
    let actionTitle: String?
    let showsCloseButton: Bool
    let closeLabel: String
    let autoDismissAfter: TimeInterval?
    let onAction: (() -> Void)?
    let tone: KozmosToastTone
    let live: KozmosToastLive
    let actionAltText: String?
    let actionDisabled: Bool
    let closeDisabled: Bool
    /// `toast_shown` was sent for the toast that shows.
    @State private var told = false
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.kozmosAnalytics) private var trackEvent

    public init(isPresented: Binding<Bool>, message: String) {
        self.init(isPresented: isPresented, title: message, autoDismissAfter: 3)
    }

    public init(
        isPresented: Binding<Bool>,
        title: String,
        description: String? = nil,
        actionTitle: String? = nil,
        showsCloseButton: Bool = true,
        closeLabel: String = "Dismiss notification",
        autoDismissAfter: TimeInterval? = 3,
        /// Its tone (GAP-167): a mark at the start in the tone's colour, or
        /// none for `.neutral`, the default. The surface stays the same.
        tone: KozmosToastTone = .neutral,
        /// Said over what VoiceOver is saying, or after it with `.polite`.
        live: KozmosToastLive = .assertive,
        /// What the announcement says of the action, last, for a reader who
        /// may not reach its button in time: another way to the same thing,
        /// "Save again from the place's card". The button keeps its own words
        /// as its name.
        actionAltText: String? = nil,
        /// The action is drawn in the disabled grey and takes no press.
        actionDisabled: Bool = false,
        /// The close is drawn in the disabled grey and takes no press.
        closeDisabled: Bool = false,
        onAction: (() -> Void)? = nil
    ) {
        self._isPresented = isPresented
        self.title = title
        self.description = description
        self.actionTitle = actionTitle
        // Shown the whole time the toast is, or left out: there is no hover
        // here, so it is React's `closeVisible="always"` (GAP-268).
        self.showsCloseButton = showsCloseButton
        // The close button's spoken name, as React's ToastClose `aria-label`;
        // a product that translates passes its own.
        self.closeLabel = closeLabel
        self.autoDismissAfter = autoDismissAfter
        self.onAction = onAction
        self.tone = tone
        self.live = live
        self.actionAltText = actionAltText
        self.actionDisabled = actionDisabled
        self.closeDisabled = closeDisabled
    }

    public var body: some View {
        ZStack {
            if isPresented {
                KozmosToastPlace {
                    toastSurface
                        .transition(.move(edge: .bottom).combined(with: .opacity))
                        .onAppear {
                            Self.post(Self.announcement(
                                title: title, description: description,
                                actionAltText: actionTitle != nil && onAction != nil ? actionAltText : nil, live: live))
                            scheduleAutoDismiss()
                        }
                }
                .zIndex(1)
            }
        }
        .onAppear { tell(isPresented) }
        .onChange(of: isPresented) { tell($0) }
    }

    /// React's `toast_shown`, once as each toast appears and with none of its
    /// words (GAP-648): a page come back to with its toast still on it shows
    /// no other.
    private func tell(_ shown: Bool) {
        if shown, !told { trackEvent(KozmosAnalyticsEvent(eventName: "toast_shown", component: "Toast")) }
        told = shown
    }

    private var toastSurface: some View {
        HStack(alignment: .center, spacing: KozmosDimensions.primitivesLayoutSpacing200) {
            // A tone's mark, Notice's for it, at the start in the tone's text
            // colour, 16 from the words, as React's and Compose's (GAP-167).
            // Decoration: VoiceOver hears the words.
            if let notice = tone.notice {
                KozmosIcon(notice.markName, size: .sm)
                    .environment(\.kozmosIconHostInk, notice.ink)
                    .accessibilityHidden(true)
            }
            wordsAndAction {
                VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                    Text(title)
                        .kozmosFont(.small, weight: .semibold)
                        .foregroundColor(KozmosInk.default)

                    if let description {
                        Text(description)
                            .kozmosFont(.small)
                            .foregroundColor(KozmosColors.primitivesColorsForeground400)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)

                if let actionTitle, let onAction {
                    actionButton(actionTitle, onAction)
                }
            }

            if showsCloseButton {
                Button {
                    withAnimation {
                        isPresented = false
                    }
                } label: {
                    // Pointr's x-close at 16, as the web's (decision 253).
                    KozmosCloseMark(size: 16)
                        .foregroundColor(closeDisabled ? KozmosDisabledLook.ink : KozmosColors.primitivesColorsForeground400)
                        .frame(width: 44, height: 44)
                }
                .kozmosBorderlessButtonStyle(hoverShape: Circle())
                .disabled(closeDisabled)
                .accessibilityLabel(Text(verbatim: closeLabel))
                // Its cross is 16 from what is before it, and its target, 14
                // past the cross on every side, reaches into the toast's own
                // room: a toast of one line is no taller for it.
                .padding(.leading, -14)
                .padding(.vertical, -14)
            }
        }
        .padding(.leading, KozmosDimensions.primitivesLayoutSpacing300)
        // The cross ends 24 in, as the words start: 14 of it is the target's.
        .padding(.trailing, KozmosDimensions.primitivesLayoutSpacing300 - (showsCloseButton ? 14 : 0))
        .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing300)
        .frame(maxWidth: 420)
        .background(KozmosColors.primitivesColorsBackground0)
        .cornerRadius(KozmosDimensions.semanticsRadiusControl)
        .overlay(
            RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                .strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1)
        )
        .kozmosElevation(KozmosShadows.semanticsElevationFloating)
    }

    /// The words and the action, 16 apart; at the accessibility text sizes the
    /// action is under them, where beside them both were broken mid-word.
    private func wordsAndAction<Content: View>(@ViewBuilder _ content: () -> Content) -> some View {
        let layout = dynamicTypeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing150))
            : AnyLayout(HStackLayout(alignment: .center, spacing: KozmosDimensions.primitivesLayoutSpacing200))
        return layout(content)
    }

    /// The web's small outlined button (decision 306): the ink's words, a pale
    /// edge, 32 tall. Its target is 44, 6 past the edge above and below, in
    /// the toast's own room.
    private func actionButton(_ title: String, _ action: @escaping () -> Void) -> some View {
        let shape = RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
        return Button(action: action) {
            Text(title)
                .kozmosFont(.small, weight: .medium)
                .foregroundColor(KozmosFieldLook.words(disabled: !isEnabled || actionDisabled))
                .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150)
                .padding(.vertical, 6)
                .overlay(shape.strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1))
                .frame(minWidth: 44)
                .padding(.vertical, 6)
                .contentShape(Rectangle())
        }
        .kozmosBorderlessButtonStyle(hoverShape: KozmosReachedShape(reach: EdgeInsets(top: 6, leading: 0, bottom: 6, trailing: 0)))
        .disabled(actionDisabled)
        .padding(.vertical, -6)
    }

    /// What VoiceOver is told as the toast appears: its title and its
    /// description, a line apart, said over what VoiceOver is saying rather
    /// than queued behind it, as React's default (foreground) Radix toast is
    /// announced through an assertive live region. It posted nothing until
    /// 2026-10-21, so a toast came and went in silence. A polite one is queued,
    /// and an action's `actionAltText` is said last.
    static func announcement(title: String, description: String?, actionAltText: String? = nil,
                             live: KozmosToastLive = .assertive) -> KozmosToastAnnouncement {
        let words = [title, description, actionAltText].compactMap { $0 }.filter { !$0.isEmpty }
        return KozmosToastAnnouncement(message: words.joined(separator: "\n"), queued: live == .polite)
    }

    /// Where the announcement goes: VoiceOver, or a test's record of it.
    @MainActor static var post: (KozmosToastAnnouncement) -> Void = { announcement in
        #if canImport(UIKit)
        UIAccessibility.post(
            notification: .announcement,
            argument: NSAttributedString(
                string: announcement.message,
                attributes: [.accessibilitySpeechQueueAnnouncement: announcement.queued]
            )
        )
        #endif
    }

    private func scheduleAutoDismiss() {
        guard let autoDismissAfter else { return }

        DispatchQueue.main.asyncAfter(deadline: .now() + autoDismissAfter) {
            withAnimation {
                isPresented = false
            }
        }
    }
}
