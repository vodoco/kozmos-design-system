import SwiftUI

/// How a `KozmosStepper` draws its steps, React's `variant`.
public enum KozmosStepperVariant: String, CaseIterable, Sendable {
    /// A numbered circle over each step's name.
    case numbered
    /// One dot a step and no name drawn, as a tour's progress is.
    case dots
}

/// Where someone is in a few steps. `currentStep` counts from 0; the steps
/// before it are done, and at `steps.count` all of them are.
///
/// In `.dots` (GAP-457) the current dot is the long one, so its shape says it
/// as well as its colour. They are as wide as they need: an app that wants
/// them in the middle puts them there. VoiceOver hears the group as
/// `positionLabel`, given the step from 1 and how many there are, "Step 2 of
/// 5" by default, and each dot by its step's name. The numbered steps have no
/// such name, as on the web.
public struct KozmosStepper: View {
    let steps: [String]
    let currentStep: Int
    let variant: KozmosStepperVariant
    let positionLabel: (Int, Int) -> String
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    public init(
        steps: [String],
        currentStep: Int,
        variant: KozmosStepperVariant = .numbered,
        positionLabel: @escaping (Int, Int) -> String = { "Step \($0) of \($1)" }
    ) {
        self.steps = steps
        self.currentStep = currentStep
        self.variant = variant
        self.positionLabel = positionLabel
    }

    public var body: some View {
        switch variant {
        case .numbered: numbered
        case .dots: dots
        }
    }

    /// What the dots are called: the step from 1, the first before any and the
    /// last once all are done. With no steps there is nothing to name.
    private var position: String? {
        steps.isEmpty ? nil : positionLabel(min(max(currentStep, 0), steps.count - 1) + 1, steps.count)
    }

    private var dots: some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            ForEach(0..<steps.count, id: \.self) { index in
                Capsule()
                    .fill(index <= currentStep ? KozmosColors.primitivesColorsTheme500 : KozmosColors.primitivesColorsForeground500)
                    .frame(width: index == currentStep ? 20 : 8, height: 8)
                    .accessibilityElement()
                    .accessibilityLabel(steps[index])
                    .accessibilityAddTraits(index == currentStep ? .isSelected : [])
            }
        }
        .animation(reduceMotion ? nil : KozmosMotion.standard, value: currentStep)
        .kozmosNamedRegion(position)
    }

    private var numbered: some View {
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
