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
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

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
    }

    public var body: some View {
        ZStack {
            if isPresented {
                VStack {
                    Spacer()
                    toastSurface
                        .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200)
                        .padding(.bottom, KozmosDimensions.primitivesLayoutSpacing600)
                        .transition(.move(edge: .bottom).combined(with: .opacity))
                        .onAppear {
                            Self.post(Self.announcement(title: title, description: description))
                            scheduleAutoDismiss()
                        }
                }
                .edgesIgnoringSafeArea(.bottom)
                .zIndex(1)
            }
        }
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
                        .foregroundColor(KozmosColors.primitivesColorsForeground500)
                        .frame(width: 44, height: 44)
                }
                .kozmosBorderlessButtonStyle(hoverShape: Circle())
                .accessibilityLabel(Text(verbatim: closeLabel))
                // Its cross is 16 from what is before it, and its target, 14
                // past the cross on every side, reaches into the toast's own
                // room: a toast of one line is no taller for it.
                .padding(.leading, -14)
                .padding(.vertical, -14)
            }
        }
        .padding(.leading, KozmosDimensions.primitivesLayoutSpacing300)
        .padding(.trailing, showsCloseButton ? KozmosDimensions.primitivesLayoutSpacing100 : KozmosDimensions.primitivesLayoutSpacing300)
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
                .foregroundColor(KozmosInk.default)
                .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150)
                .padding(.vertical, 6)
                .overlay(shape.strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1))
                // Disabled, at half, as the web's: the borderless style
                // leaves a coloured label as it is.
                .opacity(isEnabled ? 1 : 0.5)
                .frame(minWidth: 44)
                .padding(.vertical, 6)
                .contentShape(Rectangle())
        }
        .kozmosBorderlessButtonStyle()
        .padding(.vertical, -6)
    }

    /// What VoiceOver is told as the toast appears: its title and its
    /// description, a line apart, said over what VoiceOver is saying rather
    /// than queued behind it, as React's default (foreground) Radix toast is
    /// announced through an assertive live region. It posted nothing until
    /// 2026-10-21, so a toast came and went in silence.
    static func announcement(title: String, description: String?) -> KozmosToastAnnouncement {
        let words = [title, description].compactMap { $0 }.filter { !$0.isEmpty }
        return KozmosToastAnnouncement(message: words.joined(separator: "\n"), queued: false)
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
