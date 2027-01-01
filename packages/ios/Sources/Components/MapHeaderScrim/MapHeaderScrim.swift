import SwiftUI

/// The blur behind the words at the top of a map (decision 283, GAP-243), as
/// React's `MapHeaderScrim` draws it: the map under it, blurred, whole for 55 %
/// of `height` and clear at its foot, with no box and no edge.
///
/// Put it in the `ZStack` that holds the map, after the map and before the
/// words, or after your renderer in `KozmosAdaptiveMapShell`'s `map`. It stands
/// at the top of that box, as wide as it. A phone's map runs under the status
/// bar and its words start below it, so `height` is measured from there, and
/// the blur covers the status bar as well.
///
/// The blur is the system's ultra-thin material, as Kozmos's glass is: SwiftUI
/// has none that takes a radius, so the web's 28 and its saturation of 1.2 are
/// the system's own, with the little tint it puts in. Write on it in the text
/// ink: muted and theme-coloured words read too faintly. With transparency
/// reduced, by the phone or by the app's `KozmosDesignConfig`, or glass off, it
/// is a plain fade of surface/0 in the same shape.
///
/// It takes no touch, so the map under it still pans, and VoiceOver never meets
/// it.
public struct KozmosMapHeaderScrim: View {
    let height: CGFloat
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    @Environment(\.kozmosDesignConfig) private var config
    @Environment(\.kozmosMapTopInset) private var shellInset

    public init(height: CGFloat = 180) {
        self.height = height
    }

    public var body: some View {
        GeometryReader { box in
            // Out of the box as far as the safe area it stands below; in a map
            // shell the map's box already starts at the screen's edge.
            let outside = box.safeAreaInsets.top
            let above = max(outside, shellInset)
            look
                .frame(width: box.size.width, height: above + height)
                .mask(Self.fade(above: above, height: height))
                .offset(y: -outside)
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    @ViewBuilder private var look: some View {
        if reduceTransparency || config.wholeGlass {
            Rectangle().fill(KozmosColors.semanticsSurface0)
        } else {
            Rectangle().fill(.ultraThinMaterial)
        }
    }

    /// Whole over the status bar and for 55 % of the height, then out.
    static func fade(above: CGFloat, height: CGFloat) -> LinearGradient {
        let whole = (above + height * 0.55) / max(above + height, 1)
        let stops = [Gradient.Stop(color: .black, location: whole), Gradient.Stop(color: .clear, location: 1)]
        return LinearGradient(stops: stops, startPoint: .top, endPoint: .bottom)
    }
}

/// How far the map's box reaches above the safe area, in a map shell that runs
/// it to the screen's edge: 0 elsewhere.
private struct KozmosMapTopInsetKey: EnvironmentKey {
    static let defaultValue: CGFloat = 0
}

extension EnvironmentValues {
    var kozmosMapTopInset: CGFloat {
        get { self[KozmosMapTopInsetKey.self] }
        set { self[KozmosMapTopInsetKey.self] = newValue }
    }
}
