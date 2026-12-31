import SwiftUI

/// The design settings Kozmos's parts read on a phone: React's `glass.enabled`,
/// `accessibility.reduceMotion` and `accessibility.reduceTransparency`
/// (GAP-462). As they start, each part draws and moves as it does with none.
public struct KozmosDesignConfig: Equatable, Sendable {
    /// False, a glass surface is whole: nothing shows through it, and it
    /// keeps its edge.
    public var glassEnabled: Bool
    /// True, the parts are still, as they are where the phone's own Reduce
    /// Motion asks. False never turns the phone's setting off.
    public var reduceMotion: Bool
    /// True, a glass surface is whole. False never turns the phone's setting
    /// off.
    public var reduceTransparency: Bool

    public init(glassEnabled: Bool = true, reduceMotion: Bool = false, reduceTransparency: Bool = false) {
        self.glassEnabled = glassEnabled
        self.reduceMotion = reduceMotion
        self.reduceTransparency = reduceTransparency
    }

    /// A glass surface lets nothing through.
    var wholeGlass: Bool { !glassEnabled || reduceTransparency }
}

extension KozmosDesignConfig {
    /// As it is kept: a setting that is missing was never kept.
    private struct Kept: Codable {
        var glassEnabled: Bool?
        var reduceMotion: Bool?
        var reduceTransparency: Bool?
    }

    /// What was kept under `key`, each setting over `start`'s.
    static func kept(under key: String, over start: KozmosDesignConfig) -> KozmosDesignConfig {
        guard let text = UserDefaults.standard.string(forKey: key),
              let kept = try? JSONDecoder().decode(Kept.self, from: Data(text.utf8)) else { return start }
        return KozmosDesignConfig(
            glassEnabled: kept.glassEnabled ?? start.glassEnabled,
            reduceMotion: kept.reduceMotion ?? start.reduceMotion,
            reduceTransparency: kept.reduceTransparency ?? start.reduceTransparency
        )
    }

    func keep(under key: String) {
        let kept = Kept(glassEnabled: glassEnabled, reduceMotion: reduceMotion, reduceTransparency: reduceTransparency)
        guard let data = try? JSONEncoder().encode(kept) else { return }
        UserDefaults.standard.set(String(decoding: data, as: UTF8.self), forKey: key)
    }
}

private struct KozmosDesignConfigKey: EnvironmentKey {
    static let defaultValue = KozmosDesignConfig()
}

extension EnvironmentValues {
    /// The settings of the nearest `KozmosThemeProvider`.
    var kozmosDesignConfig: KozmosDesignConfig {
        get { self[KozmosDesignConfigKey.self] }
        set { self[KozmosDesignConfigKey.self] = newValue }
    }
}

/// Whether a part is to be still: where the phone's Reduce Motion asks, or the
/// app's `KozmosDesignConfig`. Every part that moves reads this, and none the
/// phone's setting alone.
@propertyWrapper
struct KozmosReduceMotion: DynamicProperty {
    @Environment(\.accessibilityReduceMotion) private var phones
    @Environment(\.kozmosDesignConfig) private var config

    var wrappedValue: Bool { phones || config.reduceMotion }
}
