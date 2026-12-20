import SwiftUI

/// One step of an itinerary, as the products present it: the SDK's own
/// wording, the arrow it gets, and whether it is the step under way.
public struct KozmosItineraryStep: Identifiable, Hashable, Sendable {
    public let id: String
    public let instructionParts: [KozmosInstructionPart]
    public var instruction: String { instructionParts.map(\.text).joined() }
    public let type: KozmosDirectionKind
    public let isCurrent: Bool
    /// Localized estimates for this step, not actual journey totals.
    public let distance: String?
    public let duration: String?

    public init(id: String, instruction: String, type: KozmosDirectionKind, isCurrent: Bool = false, distance: String? = nil, duration: String? = nil) {
        self.init(id: id, instruction: [KozmosInstructionPart(text: instruction)], type: type, isCurrent: isCurrent, distance: distance, duration: duration)
    }

    public init(id: String, instruction: [KozmosInstructionPart], type: KozmosDirectionKind, isCurrent: Bool = false, distance: String? = nil, duration: String? = nil) {
        self.id = id
        self.instructionParts = instruction
        self.type = type
        self.isCurrent = isCurrent
        self.distance = distance
        self.duration = duration
    }
}

/// The whole route as a list: where it starts, every step with the current one
/// emphasised, where it ends. Mirrors the product prototype's itinerary —
/// FROM and TO in 11-point capitals beside their names, steps in 15 with the
/// current one semibold in the theme colour.
///
/// VoiceOver hears the endpoints as "From, name" and "To, name", each step as
/// one element, the current one selected.
public struct KozmosItinerary: View {
    @Environment(\.kozmosGuidanceForeground) private var guidance
    let origin: String
    let steps: [KozmosItineraryStep]
    let destination: String
    let originLabel: String
    let destinationLabel: String
    let label: String
    let onEditOrigin: (() -> Void)?
    let onEditDestination: (() -> Void)?
    let changeLabel: String
    let editOriginLabel: String
    let editDestinationLabel: String

    /// `onEditOrigin` and `onEditDestination` each end their endpoint's row in
    /// a Change button, drawn only when passed; the host opens that endpoint
    /// for editing and moves focus there. `changeLabel` is the visible verb,
    /// RouteLocationField's. Each button is named for its endpoint, starting
    /// with that verb so a speech user can say what they see (WCAG 2.5.3). By
    /// default the name is `changeLabel` and the row's caption, `originLabel`
    /// or `destinationLabel`, "Change From" and "Change To": words the product
    /// translates, so the name is in one language.
    public init(
        origin: String,
        steps: [KozmosItineraryStep],
        destination: String,
        originLabel: String = "From",
        destinationLabel: String = "To",
        label: String = "Itinerary",
        onEditOrigin: (() -> Void)? = nil,
        onEditDestination: (() -> Void)? = nil,
        changeLabel: String = "Change",
        editOriginLabel: String? = nil,
        editDestinationLabel: String? = nil
    ) {
        self.origin = origin
        self.steps = steps
        self.destination = destination
        self.originLabel = originLabel
        self.destinationLabel = destinationLabel
        self.label = label
        self.onEditOrigin = onEditOrigin
        self.onEditDestination = onEditDestination
        self.changeLabel = changeLabel
        self.editOriginLabel = editOriginLabel ?? "\(changeLabel) \(originLabel)"
        self.editDestinationLabel = editDestinationLabel ?? "\(changeLabel) \(destinationLabel)"
    }

    public var body: some View {
        let uniqueCurrent = steps.filter(\.isCurrent).count == 1
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            endpoint(originLabel, name: origin, emphasised: false, onEdit: onEditOrigin, editLabel: editOriginLabel)
            ForEach(steps) { step in
                row(step, isCurrent: uniqueCurrent && step.isCurrent)
            }
            endpoint(destinationLabel, name: destination, emphasised: true, onEdit: onEditDestination, editLabel: editDestinationLabel)
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }

    /// An endpoint's action follows its name, on the name's first baseline,
    /// at the row's end: beside the name's first line even when a long name
    /// sits under its caption. The stack offers the button no more than half
    /// the row, so a long verb wraps instead of squeezing the name.
    @ViewBuilder
    private func endpoint(_ label: String, name: String, emphasised: Bool, onEdit: (() -> Void)?, editLabel: String) -> some View {
        if let onEdit {
            HStack(alignment: .kozmosItineraryName, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                endpointText(label, name: name, emphasised: emphasised)
                    .frame(maxWidth: .infinity, alignment: .leading)
                KozmosButton(changeLabel, variant: .ghost, size: .sm, action: onEdit)
                    .accessibilityLabel(editLabel)
            }
        } else {
            endpointText(label, name: name, emphasised: emphasised)
        }
    }

    /// The captions and the origin are muted, and on glass, in a glass
    /// manoeuvre card, the foreground colour (decision 48).
    private func endpointText(_ label: String, name: String, emphasised: Bool) -> some View {
        ViewThatFits(in: .horizontal) {
            HStack(alignment: .firstTextBaseline, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                endpointCaption(label).fixedSize(horizontal: true, vertical: false)
                    .frame(minWidth: KozmosDimensions.primitivesLayoutSizing500, alignment: .leading)
                endpointName(name, emphasised: emphasised)
                    .frame(minWidth: 80, alignment: .leading)
            }
            VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                endpointCaption(label).fixedSize(horizontal: false, vertical: true)
                endpointName(name, emphasised: emphasised)
            }
        }
        .fixedSize(horizontal: false, vertical: true)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(label), \(name)")
    }

    private func endpointCaption(_ label: String) -> some View {
        Text(label.uppercased()).font(KozmosTypography.caption2).kozmosMutedText()
    }

    private func endpointName(_ name: String, emphasised: Bool) -> some View {
        Text(name)
            .font(emphasised ? KozmosTypography.subheadline.weight(.semibold) : KozmosTypography.subheadline)
            .kozmosMutedText(emphasised ? KozmosColors.primitivesColorsForeground100 : KozmosColors.primitivesColorsForeground400)
            .fixedSize(horizontal: false, vertical: true)
            .alignmentGuide(.kozmosItineraryName) { $0[.firstTextBaseline] }
    }

    private func row(_ step: KozmosItineraryStep, isCurrent: Bool) -> some View {
        HStack(alignment: .top, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            KozmosDirectionGlyph(type: step.type, size: 14)
                .foregroundColor(guidance ?? (isCurrent ? KozmosColors.primitivesColorsTheme600 : KozmosColors.primitivesColorsForeground400))
                .frame(width: KozmosDimensions.primitivesLayoutSizing500, height: 20, alignment: .leading)
            VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing25) {
                KozmosInstructionText(parts: step.instructionParts)
                    .font(isCurrent ? KozmosTypography.subheadline.weight(.semibold) : KozmosTypography.subheadline)
                    .foregroundColor(guidance ?? (isCurrent ? KozmosColors.primitivesColorsTheme600 : KozmosColors.primitivesColorsForeground100))
                let metrics = [step.distance, step.duration].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: " • ")
                if !metrics.isEmpty {
                    Text(metrics).font(KozmosTypography.subheadline).kozmosMutedText()
                }
            }
            .fixedSize(horizontal: false, vertical: true)
        }
        .kozmosInstructionAccessibility(step.instructionParts, suffix: [step.distance, step.duration].compactMap { $0 }, selected: isCurrent)
    }
}

private extension VerticalAlignment {
    /// An itinerary endpoint's place name's first baseline, which its action
    /// sits on. Elsewhere, the button's included, a view's first baseline.
    enum KozmosItineraryName: AlignmentID {
        static func defaultValue(in dimensions: ViewDimensions) -> CGFloat { dimensions[.firstTextBaseline] }
    }
    static let kozmosItineraryName = VerticalAlignment(KozmosItineraryName.self)
}
