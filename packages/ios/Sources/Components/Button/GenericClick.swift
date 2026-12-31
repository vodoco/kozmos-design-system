import SwiftUI

private struct KozmosGenericClickKey: EnvironmentKey { static let defaultValue = true }

extension EnvironmentValues {
    /// Whether a button tells analytics of its own press: off inside
    /// `kozmosWithoutGenericClick()`.
    var kozmosGenericClick: Bool {
        get { self[KozmosGenericClickKey.self] }
        set { self[KozmosGenericClickKey.self] = newValue }
    }
}

extension View {
    /// Round the one button whose press its part tells analytics of by an
    /// event of its own, so one press is one event, as React's
    /// `WithoutGenericClick`. Never round an app's slot: a button there is the
    /// app's, and tells of itself.
    func kozmosWithoutGenericClick() -> some View { environment(\.kozmosGenericClick, false) }
}

/// Tells analytics that a button was pressed, as React's Button does before
/// the press runs: every Kozmos button's, and that of a control a part draws
/// where React's draws a Button. A button that is off or loading takes no
/// press, so what it says of `disabled` is always false.
@propertyWrapper
struct KozmosGenericClick: DynamicProperty {
    @Environment(\.kozmosAnalytics) private var trackEvent
    @Environment(\.kozmosGenericClick) private var tells

    struct Sender {
        let send: (_ variant: String, _ emotion: KozmosButtonEmotion?) -> Void

        /// `variant` is React's name for the button's look.
        func callAsFunction(_ variant: String, _ emotion: KozmosButtonEmotion? = nil) { send(variant, emotion) }
    }

    var wrappedValue: Sender {
        Sender { [trackEvent, tells] variant, emotion in
            guard tells else { return }
            trackEvent(KozmosAnalyticsEvent(eventName: "button_clicked", component: "Button", properties: [
                "variant": variant,
                "emotion": emotion.map { "\($0)" as Any } ?? NSNull(),
                "disabled": false,
            ]))
        }
    }
}

/// Round a `Link`: tells analytics where it goes, as React's Link does, and
/// then opens it as it would have been opened, by the app's own `openURL`
/// where it has set one.
struct KozmosToldLink: ViewModifier {
    @Environment(\.kozmosAnalytics) private var trackEvent
    @Environment(\.openURL) private var open

    func body(content: Content) -> some View {
        content.environment(\.openURL, OpenURLAction { [trackEvent, open] url in
            trackEvent(KozmosAnalyticsEvent(eventName: "link_clicked", component: "Link", properties: ["href": url.absoluteString]))
            open(url)
            return .handled
        })
    }
}
