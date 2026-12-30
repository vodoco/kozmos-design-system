import SwiftUI

/// The AI search, beside the search field: a 48 circle whose thin ring is a
/// rainbow of the system's data colours and its success green, turning, with
/// a 16 icon in the theme's 600. The button shows the icon alone and is named
/// by its label.
public struct KozmosAISearchButton: View {
    let label: String
    let action: () -> Void

    public init(label: String = "AI search", action: @escaping () -> Void) {
        self.label = label
        self.action = action
    }

    /// The prototype's: a 48 circle, the gradient a band two and a half wide
    /// around a 43 white disc, the 16 icon at the centre.
    static let ring: CGFloat = 48
    static let disc: CGFloat = 43
    static let band: CGFloat = 2.5
    /// The button's own footprint is the ring: nothing overflows the row.
    static let footprint: CGFloat = 48

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// The ring's gradient turns in place, the prototype's 3.6 seconds a
    /// turn, unless motion is reduced; the first frame is the resting one.
    @State private var ringAngle: Double = 0
    static let spinDuration: Double = 3.6
    static let rainbow: [Color] = [
        KozmosColors.semanticsDataRed,
        KozmosColors.semanticsDataYellow,
        KozmosColors.primitivesColorsEmotionalSuccess500,
        KozmosColors.semanticsDataTeal,
        KozmosColors.semanticsDataBlue,
        KozmosColors.semanticsDataPurple,
        KozmosColors.semanticsDataRed,
    ]

    @Environment(\.isEnabled) private var isEnabled

    public var body: some View {
        Button(action: action) {
            ZStack {
                if isEnabled {
                    KozmosAISearchRing(angle: ringAngle)
                } else {
                    // Off, it is a pale ring and still.
                    Circle().fill(KozmosDisabledLook.edge).frame(width: Self.ring, height: Self.ring)
                }
                Circle()
                    .fill(isEnabled ? KozmosColors.primitivesColorsBackground0 : KozmosDisabledLook.fill)
                    .frame(width: Self.disc, height: Self.disc)
                // A theme-coloured icon on the white disc: theme 600, as
                // React's (decision 59).
                KozmosPartMark("stars-01", size: 16)
                    .foregroundColor(isEnabled ? KozmosColors.primitivesColorsTheme600 : KozmosDisabledLook.ink)
            }
            .frame(width: Self.footprint, height: Self.footprint)
            .contentShape(Circle())
        }
        .onAppear {
            guard !reduceMotion else { return }
            withAnimation(.linear(duration: Self.spinDuration).repeatForever(autoreverses: false)) {
                ringAngle = 360
            }
        }
        // Off, it is the disabled fill and foreground, as an icon button's:
        // the plain style drew each layer at half, and the ring's colours
        // showed through the disc.
        .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: Circle()))
        .accessibilityLabel(label)
    }
}

/// The ring at one point of its turn: `angle` degrees clockwise from rest.
///
/// The gradient turns; the circle it fills does not move. The prototype's
/// rainbow, from the system's own data colours and its success green: red,
/// yellow, green, teal, blue, purple and round to red. It turns clockwise in
/// every language, as React's `rotate(360deg)` does: right to left, SwiftUI
/// turns a rotation the other way, so it is drawn in a left-to-right
/// environment, as the spinner is.
struct KozmosAISearchRing: View {
    let angle: Double

    var body: some View {
        Circle()
            .fill(AngularGradient(colors: KozmosAISearchButton.rainbow, center: .center))
            .frame(width: KozmosAISearchButton.ring, height: KozmosAISearchButton.ring)
            .rotationEffect(.degrees(angle))
            .environment(\.layoutDirection, .leftToRight)
    }
}
