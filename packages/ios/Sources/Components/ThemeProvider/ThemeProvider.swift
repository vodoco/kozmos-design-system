import SwiftUI

/// The theme a `KozmosThemeProvider` draws. Its raw values are the words
/// `KozmosThemeManager.selectedTheme` has, and that are remembered.
public enum KozmosThemeMode: String, CaseIterable, Sendable {
    case light
    case dark
    /// The phone's own, and as it changes.
    case system
}

public class KozmosThemeManager: ObservableObject {
    /// Where the theme is remembered unless an app names another place.
    static let storageKey = "selectedTheme"

    @AppStorage(KozmosThemeManager.storageKey) public var selectedTheme: String = "system"

    /// The design settings of the provider this manager is in. Set, they are
    /// what the parts inside it draw by, or, where the app holds them, what it
    /// is asked for.
    public var config: KozmosDesignConfig {
        get { ownConfig }
        set { ownConfig = newValue }
    }

    @Published fileprivate var ownConfig = KozmosDesignConfig()

    public init() {}

    fileprivate init(storageKey: String) {
        _selectedTheme = AppStorage(wrappedValue: "system", storageKey)
    }
}

/// The manager a provider puts round its content. What the app holds is read
/// from the app, and a change is asked of it.
final class KozmosProvidedTheme: KozmosThemeManager {
    // What stands over this manager's own, renewed as the provider is drawn.
    fileprivate var theme: Binding<KozmosThemeMode>?
    fileprivate var held: Binding<KozmosDesignConfig>?
    /// The provider round one that was given no settings.
    fileprivate var around: KozmosProvidedTheme?

    private let remembers: Bool
    private let persistKey: String?
    /// The theme, where it is not remembered.
    @Published private var unkept = KozmosThemeMode.system.rawValue

    init(storageKey: String?, initialConfig: KozmosDesignConfig, persistKey: String?) {
        remembers = storageKey != nil
        self.persistKey = persistKey
        super.init(storageKey: storageKey ?? KozmosThemeManager.storageKey)
        ownConfig = persistKey.map { .kept(under: $0, over: initialConfig) } ?? initialConfig
    }

    override var selectedTheme: String {
        get { theme?.wrappedValue.rawValue ?? (remembers ? super.selectedTheme : unkept) }
        set {
            if let theme {
                // The app's is told of another theme, and not of a word that is none.
                if let next = KozmosThemeMode(rawValue: newValue), next != theme.wrappedValue { theme.wrappedValue = next }
            } else if remembers {
                super.selectedTheme = newValue
            } else {
                unkept = newValue
            }
        }
    }

    override var config: KozmosDesignConfig {
        get { held?.wrappedValue ?? around?.config ?? ownConfig }
        set {
            guard newValue != config else { return }
            if let held {
                held.wrappedValue = newValue
            } else if let around {
                around.config = newValue
            } else {
                ownConfig = newValue
                if let persistKey { newValue.keep(under: persistKey) }
            }
        }
    }
}

/// Draws its content in a theme: the phone's, until something inside it sets
/// `KozmosThemeManager.selectedTheme`, which is remembered.
///
/// `init(theme:storageKey:config:initialConfig:persistKey:content:)` lets the
/// app hold the theme, name where it is remembered, and set what the parts
/// inside draw by.
public struct KozmosThemeProvider<Content: View>: View {
    @StateObject private var themeManager: KozmosProvidedTheme
    @Environment(\.kozmosThemeProvider) private var around
    @Environment(\.kozmosDesignConfig) private var configAround
    // Held by the app or not, each a binding of the view's own, so that the
    // provider is drawn anew when the app's changes and nothing else is.
    @Binding private var theme: KozmosThemeMode
    @Binding private var config: KozmosDesignConfig
    private let holdsTheme: Bool
    private let holdsConfig: Bool
    /// Given any settings: else it has those of the provider round it.
    private let hasConfig: Bool
    let content: Content

    public init(@ViewBuilder content: () -> Content) {
        self.init(theme: nil, content: content)
    }

    /// - Parameters:
    ///   - theme: The theme, held by the app. Something inside that sets
    ///     `KozmosThemeManager.selectedTheme` then writes to this, and nothing
    ///     is remembered: the app keeps it.
    ///   - storageKey: Where the theme is remembered in the app's user
    ///     defaults while the app does not hold it; nil, it is not. Two
    ///     providers with one key follow each other.
    ///   - config: The design settings, held by the app. Something inside that
    ///     sets `KozmosThemeManager.config` then writes to this.
    ///   - initialConfig: The settings the provider starts with where it holds
    ///     them itself.
    ///   - persistKey: Where the provider remembers its own settings; each that
    ///     was kept stands over `initialConfig`'s. Nil, they are not.
    ///
    /// A provider given none of the last three has the settings of the one
    /// round it, and one inside another where `reduceMotion` is true is still
    /// whatever its own says.
    public init(
        theme: Binding<KozmosThemeMode>? = nil,
        storageKey: String? = "selectedTheme",
        config: Binding<KozmosDesignConfig>? = nil,
        initialConfig: KozmosDesignConfig? = nil,
        persistKey: String? = nil,
        @ViewBuilder content: () -> Content
    ) {
        _theme = theme ?? .constant(.system)
        _config = config ?? .constant(KozmosDesignConfig())
        holdsTheme = theme != nil
        holdsConfig = config != nil
        hasConfig = config != nil || initialConfig != nil || persistKey != nil
        self.content = content()
        _themeManager = StateObject(wrappedValue: KozmosProvidedTheme(
            storageKey: storageKey, initialConfig: initialConfig ?? KozmosDesignConfig(), persistKey: persistKey
        ))
    }

    public var body: some View {
        let _ = hold()
        content
            .environmentObject(themeManager as KozmosThemeManager)
            .environment(\.kozmosThemeProvider, themeManager)
            .environment(\.kozmosDesignConfig, drawnConfig)
            .preferredColorScheme(scheme)
            // The manager's readers hear of what is not its own to publish.
            .onChange(of: theme) { _ in themeManager.objectWillChange.send() }
            .onChange(of: holdsConfig ? config : configAround) { _ in themeManager.objectWillChange.send() }
    }

    private func hold() {
        themeManager.theme = holdsTheme ? $theme : nil
        themeManager.held = holdsConfig ? $config : nil
        themeManager.around = hasConfig ? nil : around
    }

    private var drawnConfig: KozmosDesignConfig {
        var config = themeManager.config
        config.reduceMotion = config.reduceMotion || configAround.reduceMotion
        return config
    }

    var scheme: ColorScheme? {
        switch themeManager.selectedTheme {
        case "light": return .light
        case "dark": return .dark
        default: return nil
        }
    }
}

private struct KozmosThemeProviderKey: EnvironmentKey {
    static let defaultValue: KozmosProvidedTheme? = nil
}

private extension EnvironmentValues {
    /// The nearest provider's manager, for one inside it.
    var kozmosThemeProvider: KozmosProvidedTheme? {
        get { self[KozmosThemeProviderKey.self] }
        set { self[KozmosThemeProviderKey.self] = newValue }
    }
}

// The names before decision 274 (the owner's ruling of 20 Dec 2026): every
// public type takes the Kozmos prefix. Kept for one minor release.

@available(*, deprecated, renamed: "KozmosThemeManager")
public typealias ThemeManager = KozmosThemeManager
