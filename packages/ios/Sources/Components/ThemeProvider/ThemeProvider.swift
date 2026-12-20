import SwiftUI

public class KozmosThemeManager: ObservableObject {
    @AppStorage("selectedTheme") public var selectedTheme: String = "system"
    
    public init() {}
}

public struct KozmosThemeProvider<Content: View>: View {
    @StateObject private var themeManager = KozmosThemeManager()
    let content: Content
    
    public init(@ViewBuilder content: () -> Content) {
        self.content = content()
    }
    
    public var body: some View {
        content
            .environmentObject(themeManager)
            .preferredColorScheme(scheme)
    }
    
    var scheme: ColorScheme? {
        switch themeManager.selectedTheme {
        case "light": return .light
        case "dark": return .dark
        default: return nil
        }
    }
}

// The names before decision 274 (the owner's ruling of 20 Dec 2026): every
// public type takes the Kozmos prefix. Kept for one minor release.

@available(*, deprecated, renamed: "KozmosThemeManager")
public typealias ThemeManager = KozmosThemeManager
