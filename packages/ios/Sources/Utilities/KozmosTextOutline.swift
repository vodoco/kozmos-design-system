import SwiftUI

/// Words over a map, with an outline of the ground's colour round the letters
/// in place of a box behind them, as the map writes its own names: a map
/// credit's, and the name beside a pin (decision 305).
///
/// The outline is painted, not extra `Text` views: SwiftUI's accessibility
/// bridge can expose background copies of a text even when their group is
/// hidden. It is drawn whole and then laid on at its strength, so that where
/// its copies overlap it is no stronger.
struct KozmosOutlinedText: View {
    let text: Text
    let step: KozmosTextStep
    var weight: Font.Weight = .regular
    let ink: Color
    /// None where the words stand on a surface.
    let outline: Color?
    var strength: Double = 1
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    var body: some View {
        text
            .kozmosFont(step, weight: weight)
            .foregroundColor(ink)
            .background {
                if let outline {
                    Canvas { context, size in
                        let width = KozmosDimensions.semanticsMapAttributionHaloWidth
                        let letters = context.resolve(text.font(step.font(weight: weight, at: dynamicTypeSize)).foregroundColor(outline))
                        for index in 0..<8 {
                            context.draw(letters, at: CGPoint(
                                x: size.width / 2 + CGFloat([-1, 0, 1, -1, 1, -1, 0, 1][index]) * width,
                                y: size.height / 2 + CGFloat([-1, -1, -1, 0, 0, 1, 1, 1][index]) * width
                            ))
                        }
                    }
                    // The letters' own outline reaches past their box.
                    .padding(-KozmosDimensions.semanticsMapAttributionHaloWidth)
                    .opacity(strength)
                    .accessibilityHidden(true)
                    .allowsHitTesting(false)
                }
            }
    }
}
