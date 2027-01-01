import SwiftUI

/// How a part that opens or grows moves: on the web's curve and in its time,
/// and not at all where the phone or the theme asks for less motion.
enum KozmosPartMotion {
    /// CSS's `ease`: what a web part that names no curve enters and leaves on.
    private static let ease = KozmosCubicBezierToken(x1: 0.25, y1: 0.1, x2: 0.25, y2: 1)
    private static let standard = KozmosMotion.semanticsMotionEasingStandard

    /// A drawer slides in slower than it leaves.
    static func drawer(opening: Bool, reduceMotion: Bool) -> Animation? {
        reduceMotion ? nil : standard.animation(duration: opening ? 0.3 : 0.2)
    }

    /// A bottom sheet is a drawer at the foot, and fades where a drawer comes at
    /// once: it covers the app's bars.
    static func bottomSheet(opening: Bool, reduceMotion: Bool) -> Animation {
        reduceMotion ? ease.animation(duration: bottomSheetLeaves) : standard.animation(duration: opening ? bottomSheetArrives : bottomSheetLeaves)
    }

    /// How long one takes to come and to go, its scrim with it.
    static let bottomSheetArrives: TimeInterval = 0.3
    static let bottomSheetLeaves: TimeInterval = 0.2

    static func dialog(reduceMotion: Bool) -> Animation? {
        reduceMotion ? nil : ease.animation(duration: 0.3)
    }

    static func tooltip(reduceMotion: Bool) -> Animation? {
        reduceMotion ? nil : ease.animation(duration: 0.15)
    }

    /// A card's picture, which grows under a pointer.
    static func picture(reduceMotion: Bool) -> Animation? {
        reduceMotion ? nil : standard.animation(duration: 0.5)
    }

    /// A map button that widens for its name.
    static func name(reduceMotion: Bool) -> Animation? {
        reduceMotion ? nil : standard.animation(duration: 0.3)
    }
}
