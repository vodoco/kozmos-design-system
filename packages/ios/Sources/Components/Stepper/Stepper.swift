import SwiftUI

public struct KozmosStepper: View {
    let steps: [String]
    let currentStep: Int
    
    public init(steps: [String], currentStep: Int) {
        self.steps = steps
        self.currentStep = currentStep
    }
    
    public var body: some View {
        // The circles are level whatever their labels take, and the line
        // between two is through their middles.
        HStack(alignment: .top, spacing: KozmosDimensions.primitivesLayoutSpacing0) {
            ForEach(0..<steps.count, id: \.self) { index in
                VStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                    // A 32 circle, as Figma and React draw it, its ring inside
                    // the circle: 2 for the current and completed steps, 1 for
                    // a pending one, as the plugin paints them. It was 24 with
                    // a centred 2 on every step until 2026-09-22. A completed
                    // step is a prominent fill (decision 59): the theme fill,
                    // ring and all, with the theme foreground's check, white in
                    // both themes. The current step's ring is a border on the
                    // surface, theme 600, with its number in ink; so is the
                    // connector, a line, as Progress is.
                    ZStack {
                        Circle()
                            .strokeBorder(stepRing(index), lineWidth: index <= currentStep ? 2 : 1)
                            .background(Circle().fill(index < currentStep ? KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle : Color.clear))
                            .frame(width: KozmosDimensions.primitivesLayoutSizing400, height: KozmosDimensions.primitivesLayoutSizing400)
                        
                        if index < currentStep {
                            // Decoration, as React's check.
                            KozmosPartMark("check", size: 16, growsWith: .caption, upTo: 24)
                                .foregroundColor(KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle)
                        } else {
                            Text("\(index + 1)")
                                .kozmosFont(.small, weight: .medium, lineBox: false, shrinksToFit: true)
                                .foregroundColor(index == currentStep ? KozmosInk.default : KozmosColors.primitivesColorsForeground400)
                                .lineLimit(1)
                                // Inside the circle, which does not grow.
                                .frame(maxWidth: 24, maxHeight: 24)
                        }
                    }
                    
                    // React's label: the current step's in the foreground at medium
                    // weight, every other in the muted foreground, foreground/400
                    // (4.8:1 even on a sheet's grey). It was foreground/100 and /500
                    // until 2026-09-22.
                    Text(steps[index])
                        .kozmosFont(.caption, weight: index == currentStep ? .medium : .regular)
                        .foregroundColor(index == currentStep ? KozmosInk.default : KozmosColors.primitivesColorsForeground400)
                        .multilineTextAlignment(.center)
                }
                // The words first, and the lines what is left, as the web's:
                // a label broke in two beside a line with room to give.
                .layoutPriority(1)
                // One element a step, its number and name together, and the
                // current step selected, as React's is `aria-current="step"`:
                // VoiceOver walked every number, then every name, and heard
                // nothing of which step was current.
                .accessibilityElement(children: .combine)
                .accessibilityAddTraits(index == currentStep ? .isSelected : [])
                
                if index < steps.count - 1 {
                    Capsule()
                        .fill(index < currentStep ? KozmosColors.primitivesColorsTheme600 : KozmosColors.semanticsBorderSubtle)
                        .frame(height: 2)
                        .frame(height: KozmosDimensions.primitivesLayoutSizing400)
                        .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing100)
                }
            }
        }
    }

    private func stepRing(_ index: Int) -> Color {
        if index < currentStep { return KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle }
        if index == currentStep { return KozmosColors.primitivesColorsTheme600 }
        return KozmosColors.primitivesColorsForeground500
    }
}
