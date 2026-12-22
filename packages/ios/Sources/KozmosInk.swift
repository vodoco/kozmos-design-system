import SwiftUI

/// The ink Kozmos draws text and glyphs in.
///
/// Decision 284 (the owner's ruling of 20 Dec 2026): text ink is
/// foreground/0 on every platform, #000000 in light and #ffffff in dark, as
/// React's `text-foreground` and Text's default (`.kozmos-text-default`) draw
/// it. SwiftUI's parts drew their words and glyphs in foreground/100 (#17191c,
/// #e8e6e3), each picking the colour for itself; every part's default ink now
/// reads `KozmosInk.default`, so none can drift from it again.
/// `pnpm native:ink:check` fails on foreground/100 or foreground/0 named
/// anywhere else in the sources, but where `scripts/native-ink.json` says why.
///
/// A product's own words beside Kozmos's take it too, as `KozmosText` does.
/// Muted, tone, on-colour and disabled inks are their own roles, as React's
/// are.
public enum KozmosInk {
    /// The default ink: foreground/0, black in light and white in dark.
    public static var `default`: Color { KozmosColors.primitivesColorsForeground0 }
}
