import SwiftUI

#if canImport(UIKit)
import UIKit
#endif

/// One language the host supports, as React's `LanguageOption`: its BCP 47
/// tag as `id`, unique and never empty, and its name in its own language as
/// `label` ("Deutsch", "العربية"), never a flag or a country's name.
/// `direction` is the direction of that name alone; the host sets the app's.
public struct KozmosLanguageOption: Identifiable, Equatable {
    public let id: String
    public let label: String
    public let direction: LayoutDirection?
    public let disabled: Bool

    public init(id: String, label: String, direction: LayoutDirection? = nil, disabled: Bool = false) {
        self.id = id
        self.label = label
        self.direction = direction
        self.disabled = disabled
    }

    /// A language's name marked with its own language (its tag), as React's
    /// `lang` on each item: SwiftUI gives VoiceOver the mark as the speech
    /// language, so "Deutsch" can be said in a German voice.
    static func spoken(_ language: KozmosLanguageOption) -> AttributedString {
        var name = AttributedString(language.label)
        name.languageIdentifier = language.id
        return name
    }
}

/// What the switcher shows and allows, from its inputs alone: React's
/// `LanguageSwitcher` rules, kept apart from the view so a test reads them.
struct KozmosLanguageSwitcherState: Equatable {
    let languages: [KozmosLanguageOption]
    let selectedLocale: String
    let disabled: Bool
    let pending: Bool
    let error: String?
    let label: String
    let placeholder: String
    let pendingLabel: String

    /// The committed language, when the list has it.
    var selected: KozmosLanguageOption? { languages.first { $0.id == selectedLocale } }

    /// The trigger's words: the committed language's own name, else its tag,
    /// else the placeholder.
    var display: String {
        if let selected { return selected.label }
        return selectedLocale.isEmpty ? placeholder : selectedLocale
    }

    /// Nothing is chosen, and the trigger's words are the placeholder.
    var showsPlaceholder: Bool { selected == nil && selectedLocale.isEmpty }

    /// Nothing to choose: disabled, or no enabled language but the committed
    /// one. Pending is not unavailable: the trigger keeps VoiceOver's focus
    /// while the host applies the choice.
    var unavailable: Bool {
        disabled || !languages.contains { !$0.disabled && $0.id != selectedLocale }
    }

    /// The list opens and a choice is requested only here.
    var canChange: Bool { !unavailable && !pending }

    /// Retry waits while disabled or pending.
    var retryBlocked: Bool { disabled || pending }

    /// Pending looks as unavailable as disabled does: grey.
    var dimmed: Bool { unavailable || pending }

    /// What VoiceOver calls the trigger: the label, then the language.
    var accessibilityLabel: String { "\(label), \(display)" }

    /// The trigger's hint: the pending words while pending, unless an error
    /// is said in their place, as React's `aria-describedby` has it.
    var accessibilityHint: String? { error == nil && pending ? pendingLabel : nil }

    /// The error's words, said on the trigger (GAP-394).
    var accessibilityError: String? { KozmosFieldState.errorWords(inError: true, message: error) }

    /// Whether choosing `locale` asks the host for it: only a change to an
    /// enabled language, and only while a change can be made.
    func requests(_ locale: String) -> Bool {
        canChange && locale != selectedLocale && languages.contains { $0.id == locale && !$0.disabled }
    }
}

/// The map's language control, as React's `LanguageSwitcher` (decision 70),
/// for iPad and other large-screen apps; on phones the SDK hides it. A map
/// control 48 high and at least 128 wide (the map control's surface, radius
/// and lift) that says the committed language in its own name and opens the
/// system menu of languages, each by its own name, the committed one
/// checked, which VoiceOver reads as selected. As wide as the name, up to
/// the room it is given, where a long name ends in an ellipsis.
///
/// It never changes the language itself: a choice is `onLocaleRequest`, and
/// the host applies it, rolls it back or keeps it, and passes the committed
/// locale back as `selectedLocale`. While `pending` the trigger is dimmed and
/// opens nothing, and keeps VoiceOver's focus ("dimmed"), with
/// `pendingLabel` under it; an `error` is drawn under it in the danger text
/// role with a ghost Retry, which waits while disabled or pending. Both are
/// announced as they appear, the pending words after what VoiceOver is
/// saying, the error at once, as React's status and alert regions are.
///
/// Built on `KozmosSelect`, so on the system `Menu`: the system places the
/// list, above the trigger at the bottom of the screen and below it at the
/// top, where React's list always opens above. Each name in the list is
/// marked with its own language, as React's `lang`, and SwiftUI gives that
/// mark to VoiceOver as the name's speech language. The menu's rows are the
/// system's: that they keep the mark there is not verified. The trigger is
/// read in the interface's voice ("Language, Deutsch"), as React's
/// `aria-label` is.
///
/// The interface direction is the environment's `layoutDirection`, as
/// React's `dir` inherits from its ThemeProvider.
public struct KozmosLanguageSwitcher: View {
    let languages: [KozmosLanguageOption]
    let selectedLocale: String
    let onLocaleRequest: (String) -> Void
    let disabled: Bool
    let pending: Bool
    let error: String?
    let onRetry: (() -> Void)?
    let label: String
    let placeholder: String
    let pendingLabel: String
    let retryLabel: String
    @Environment(\.kozmosAnalytics) private var trackEvent

    public init(
        languages: [KozmosLanguageOption],
        selectedLocale: String,
        onLocaleRequest: @escaping (String) -> Void,
        disabled: Bool = false,
        pending: Bool = false,
        error: String? = nil,
        onRetry: (() -> Void)? = nil,
        label: String = "Language",
        placeholder: String = "Choose language",
        pendingLabel: String = "Changing language…",
        retryLabel: String = "Retry"
    ) {
        self.languages = languages
        self.selectedLocale = selectedLocale
        self.onLocaleRequest = onLocaleRequest
        self.disabled = disabled
        self.pending = pending
        self.error = error
        self.onRetry = onRetry
        self.label = label
        self.placeholder = placeholder
        self.pendingLabel = pendingLabel
        self.retryLabel = retryLabel
    }

    var state: KozmosLanguageSwitcherState {
        KozmosLanguageSwitcherState(
            languages: languages, selectedLocale: selectedLocale, disabled: disabled, pending: pending,
            error: error, label: label, placeholder: placeholder, pendingLabel: pendingLabel
        )
    }

    public var body: some View {
        let state = state
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            KozmosSelect(disabled: !state.canChange) {
                KozmosLanguageSwitcherTrigger(state: state)
            } content: {
                ForEach(languages) { language in
                    KozmosLanguageSwitcherItem(language: language, chosen: language.id == selectedLocale) {
                        choose(language.id, in: state)
                    }
                }
            }
            // The list in the order given, top to bottom, wherever the system
            // opens it.
            .menuOrder(.fixed)
            // On the menu: one said on the trigger inside it is not heard.
            .kozmosFieldError(state.accessibilityError)

            if pending {
                Text(pendingLabel)
                    .kozmosFont(.small)
                    .foregroundColor(KozmosColors.primitivesColorsForeground400)
                    .fixedSize(horizontal: false, vertical: true)
            }
            if let error {
                VStack(alignment: .leading, spacing: 0) {
                    Text(error)
                        .kozmosFont(.small)
                        .foregroundColor(KozmosColors.semanticsEmotionDangerText)
                        .fixedSize(horizontal: false, vertical: true)
                    if let onRetry {
                        KozmosButton(retryLabel, variant: .ghost, isDisabled: state.retryBlocked) {
                            if !state.retryBlocked { onRetry() }
                        }
                    }
                }
            }
        }
        .onChange(of: pending) { now in
            post(Self.announcement(pendingFrom: !now, to: now, error: nil, pendingLabel: pendingLabel))
        }
        .onChange(of: error) { now in
            post(Self.announcement(pendingFrom: pending, to: pending, error: now, pendingLabel: pendingLabel))
        }
    }

    private func choose(_ locale: String, in state: KozmosLanguageSwitcherState) {
        // As React's Select: a change of value is tracked, then requested.
        guard locale != state.selectedLocale else { return }
        trackEvent(KozmosAnalyticsEvent(eventName: "select_value_changed", component: "Select", properties: ["value": locale]))
        if state.requests(locale) { onLocaleRequest(locale) }
    }

    /// What VoiceOver is told as the state changes: an error at once, as
    /// React's alert; the pending words once pending starts, after what is
    /// being said, as React's polite status. Nothing else.
    static func announcement(
        pendingFrom wasPending: Bool, to isPending: Bool, error: String?, pendingLabel: String
    ) -> KozmosNoticeAnnouncement? {
        if let error, !error.isEmpty { return KozmosNoticeAnnouncement(message: error, queued: false) }
        if isPending && !wasPending { return KozmosNoticeAnnouncement(message: pendingLabel, queued: true) }
        return nil
    }

    private func post(_ announcement: KozmosNoticeAnnouncement?) {
        #if canImport(UIKit)
        guard let announcement else { return }
        UIAccessibility.post(
            notification: .announcement,
            argument: NSAttributedString(
                string: announcement.message,
                attributes: [.accessibilitySpeechQueueAnnouncement: announcement.queued]
            )
        )
        #endif
    }
}

/// One language in the list, by its own name, the committed one checked.
struct KozmosLanguageSwitcherItem: View {
    let language: KozmosLanguageOption
    let chosen: Bool
    let choose: () -> Void

    /// On for the committed language; turning any on chooses it.
    var isOn: Binding<Bool> {
        Binding(get: { chosen }, set: { _ in choose() })
    }

    /// A toggle, on for the committed language: the system menu draws it
    /// with its checkmark and VoiceOver reads it as selected, as React's
    /// aria-selected.
    var body: some View {
        Toggle(isOn: isOn) {
            // Marked with its own language, as React's `lang` on the item.
            Text(KozmosLanguageOption.spoken(language))
        }
        .disabled(language.disabled)
    }
}

/// The closed switcher: the map control's surface (background/0, the control
/// radius, the map control's lift, no edge), 48 high and at least 128 wide,
/// 12 in at each end and 8 above and below, the language's name in the field's words and the
/// Select's chevron at the end. Grey while unavailable or pending, as React's
/// trigger is; the lift stays, so it is still the map's control.
struct KozmosLanguageSwitcherTrigger: View {
    let state: KozmosLanguageSwitcherState

    static let height: CGFloat = 48
    static let minWidth: CGFloat = 128

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
        // As wide as the name, up to the room it is given, as React's
        // max-w-full: there a long name ends in an ellipsis.
        KozmosHugToRoom {
            HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                name
                    .kozmosFont(.small)
                    // The placeholder is muted, as every field's is: in the
                    // ink it read as a language chosen.
                    .foregroundColor(state.dimmed ? KozmosDisabledLook.ink : state.showsPlaceholder ? KozmosColors.primitivesColorsForeground400 : KozmosInk.default)
                    .lineLimit(1)
                    .frame(maxWidth: .infinity, alignment: .leading)
                KozmosPartMark("chevron-down", size: 16, growsWith: .footnote)
                    .foregroundColor(KozmosFieldLook.muted(disabled: state.dimmed))
            }
            .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150)
            // 8 above and below, as React's py-2: a larger text size grows the
            // control past 48 rather than clipping its words.
            .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing100)
            .frame(minWidth: Self.minWidth, minHeight: Self.height)
        }
        .background(KozmosFieldLook.fill(disabled: state.dimmed))
        .clipShape(shape)
        .contentShape(shape)
        .kozmosElevation(KozmosShadows.semanticsElevationMapControl, in: shape, fill: KozmosFieldLook.fill(disabled: state.dimmed))
        // One element: "Language, Deutsch", then the pending words, as
        // React's aria-label and aria-describedby.
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(state.accessibilityLabel)
        .modifier(KozmosOptionalHint(hint: state.accessibilityHint))
    }

    /// The name in its own direction, when the language gives one, as
    /// React's `<bdi dir>`.
    @ViewBuilder private var name: some View {
        if let direction = state.selected?.direction {
            Text(state.display).environment(\.layoutDirection, direction)
        } else {
            Text(state.display)
        }
    }
}

/// Its one view at its own width, up to the width offered: React's
/// `w-fit max-w-full`.
struct KozmosHugToRoom: Layout {
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard let child = subviews.first else { return .zero }
        let own = child.sizeThatFits(.unspecified)
        let width = min(own.width, proposal.width ?? own.width)
        return child.sizeThatFits(ProposedViewSize(width: width, height: proposal.height))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        subviews.first?.place(at: bounds.origin, proposal: ProposedViewSize(bounds.size))
    }
}

/// A hint only where there is one: an empty hint is no hint, but it is not
/// nothing either.
private struct KozmosOptionalHint: ViewModifier {
    let hint: String?

    func body(content: Content) -> some View {
        if let hint {
            content.accessibilityHint(hint)
        } else {
            content
        }
    }
}

#if DEBUG
private let previewLanguages = [
    KozmosLanguageOption(id: "en-GB", label: "English (UK)"),
    KozmosLanguageOption(id: "tr-TR", label: "Türkçe"),
    KozmosLanguageOption(id: "de-DE", label: "Deutsch"),
    KozmosLanguageOption(id: "ar", label: "العربية", direction: .rightToLeft),
]

#Preview("Default") {
    KozmosLanguageSwitcher(languages: previewLanguages, selectedLocale: "en-GB", onLocaleRequest: { _ in })
        .padding(24)
}

#Preview("Pending") {
    KozmosLanguageSwitcher(languages: previewLanguages, selectedLocale: "en-GB", onLocaleRequest: { _ in }, pending: true)
        .padding(24)
}

#Preview("Failure") {
    KozmosLanguageSwitcher(
        languages: previewLanguages, selectedLocale: "en-GB", onLocaleRequest: { _ in },
        error: "Couldn't change the language.", onRetry: {}
    )
    .padding(24)
}

#Preview("Disabled") {
    KozmosLanguageSwitcher(languages: previewLanguages, selectedLocale: "en-GB", onLocaleRequest: { _ in }, disabled: true)
        .padding(24)
}

#Preview("Right to left") {
    KozmosLanguageSwitcher(languages: previewLanguages, selectedLocale: "ar", onLocaleRequest: { _ in }, label: "اللغة")
        .padding(24)
        .environment(\.layoutDirection, .rightToLeft)
}

#Preview("Dark, largest text") {
    KozmosLanguageSwitcher(languages: previewLanguages, selectedLocale: "tr-TR", onLocaleRequest: { _ in })
        .padding(24)
        .background(KozmosColors.semanticsSurface0)
        // The subtree's scheme, not the window's (tokens:theme).
        .environment(\.colorScheme, .dark)
        .dynamicTypeSize(.accessibility3)
}
#endif
