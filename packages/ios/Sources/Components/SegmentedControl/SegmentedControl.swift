import SwiftUI

public enum KozmosSegmentedControlSize {
    case sm
    case `default`
    case lg
}

/// An option of a `KozmosSegmentedControl`: its `value`, the words it draws,
/// and `disabled` for one that is shown and cannot be chosen now.
public struct KozmosSegmentedControlItem: Equatable, Hashable, Sendable {
    public let value: String
    public let label: String
    public let disabled: Bool

    public init(value: String, label: String, disabled: Bool = false) {
        self.value = value
        self.label = label
        self.disabled = disabled
    }
}

/// A choice of one option from a few, drawn as segments in a track.
///
/// Its options keep their width, 97, 117 or 137pt by `size`, when there is
/// room, and shrink toward their words when the space is short, never past
/// them (GAP-267, decision 201): no word is cut short or runs into the next
/// option's. Only when the words alone are wider than the space does the
/// track run past it.
///
/// `mixed` (decisions 188 and 191): the control stands for several values
/// that differ, a property of a multi-selection whose features chose
/// different options. No option is selected, and `mixedLabel` is drawn
/// under the track and read after the options: a segment has no mixed state
/// to say. Choosing an option writes `selection`, and the product clears
/// `mixed`. `onResetMixed` offers `resetMixedLabel` under the track once it
/// is no longer mixed, never while disabled; pressed, VoiceOver goes back to
/// the chosen option, and the product sets `mixed` again.
///
/// `label` is drawn over the track and names it to VoiceOver, as React's
/// names its group. `error` puts it in error, as React's `error`, a flag or
/// words (GAP-375): the flag, or an `errorMessage` that says something. In
/// error the track is edged in danger 600, 2 wide, as React's border and
/// ring are, and the chosen option's words are the danger text role, as
/// React's are; its label and its message, drawn under the track, are the
/// danger text role (decision 255). VoiceOver hears the message on each
/// option, after its name (GAP-394). Disabled, its words are the disabled grey and its
/// chosen option stands on background/200 (decision 301); its label and its
/// message keep the status.
public struct KozmosSegmentedControl: View {
    @Binding private var selection: Int
    private let disabled: Bool
    private let fullWidth: Bool
    private var items: [KozmosSegmentedControlItem]
    private let size: KozmosSegmentedControlSize
    let label: String?
    let error: Bool
    let errorMessage: String?
    let mixed: Bool
    private let mixedLabel: String
    private let onResetMixed: (() -> Void)?
    private let resetMixedLabel: String
    @AccessibilityFocusState private var chosenFocused: Bool
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.kozmosAnalytics) private var trackEvent

    public init(
        selection: Binding<Int>,
        items: [String],
        size: KozmosSegmentedControlSize = .default,
        disabled: Bool = false,
        fullWidth: Bool = false,
        label: String? = nil,
        error: Bool = false,
        errorMessage: String? = nil,
        mixed: Bool = false,
        mixedLabel: String = KozmosMixedValue.label,
        onResetMixed: (() -> Void)? = nil,
        resetMixedLabel: String = KozmosMixedValue.resetLabel
    ) {
        self._selection = selection
        self.items = items.map { KozmosSegmentedControlItem(value: $0, label: $0) }
        self.size = size
        self.disabled = disabled
        self.fullWidth = fullWidth
        self.label = label
        self.error = error
        self.errorMessage = errorMessage
        self.mixed = mixed
        self.mixedLabel = mixedLabel
        self.onResetMixed = onResetMixed
        self.resetMixedLabel = resetMixedLabel
    }

    /// The same, with a value behind each option's words, React's `items`
    /// (GAP-450): `value` is the chosen item's, nil for none. The words may
    /// then change with the language, or be the same twice, and an item may
    /// be disabled on its own: its words are grey, and VoiceOver says it is
    /// dimmed.
    public init(
        value: Binding<String?>,
        items: [KozmosSegmentedControlItem],
        size: KozmosSegmentedControlSize = .default,
        disabled: Bool = false,
        fullWidth: Bool = false,
        label: String? = nil,
        error: Bool = false,
        errorMessage: String? = nil,
        mixed: Bool = false,
        mixedLabel: String = KozmosMixedValue.label,
        onResetMixed: (() -> Void)? = nil,
        resetMixedLabel: String = KozmosMixedValue.resetLabel
    ) {
        self.init(
            selection: Binding(
                get: { items.firstIndex { $0.value == value.wrappedValue } ?? -1 },
                set: { value.wrappedValue = items[$0].value }
            ),
            items: [], size: size, disabled: disabled, fullWidth: fullWidth, label: label, error: error, errorMessage: errorMessage,
            mixed: mixed, mixedLabel: mixedLabel, onResetMixed: onResetMixed, resetMixedLabel: resetMixedLabel
        )
        self.items = items
    }

    /// Drawn disabled: by its own argument, or from outside it.
    private var drawsDisabled: Bool { disabled || !isEnabled }

    private var showsReset: Bool {
        KozmosMixedValue.showsReset(mixed: mixed, onReset: onResetMixed, disabled: drawsDisabled)
    }

    /// In error: the flag, or words (GAP-375).
    var inError: Bool { KozmosFieldState.inError(error, message: errorMessage) }

    /// The label drawn over the track: none when it says nothing.
    private var shownLabel: String? { label.flatMap { $0.isEmpty ? nil : $0 } }

    /// The message drawn under the track: the words, in error.
    private var shownMessage: String? {
        guard inError, let errorMessage, !errorMessage.isEmpty else { return nil }
        return errorMessage
    }

    /// The track's edge: danger 600 in error, 2 wide on its outline, 1 in
    /// and 1 out, as React's border and ring; the pale line at rest, 1 wide.
    var edgeColor: Color {
        inError ? KozmosColors.primitivesColorsEmotionalDanger600 : KozmosColors.semanticsBorderSubtle
    }

    var edgeWidth: CGFloat { inError ? 2 : 1 }

    /// The error's words, said on each option (GAP-394).
    var optionError: String? { KozmosFieldState.errorWords(inError: inError, message: errorMessage) }

    public var body: some View {
        // A label over the track, and a line under it, as a field draws them.
        // It is always the same stack, whatever its words: an option that
        // brings an error's words is not drawn anew, so VoiceOver stays on
        // it (GAP-375). With none, a stack of the track alone, laid out as
        // the track is.
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            if let shownLabel {
                Text(shownLabel)
                    .kozmosFont(.small, weight: .semibold)
                    .foregroundColor(KozmosFieldFrame<EmptyView>.labelColor(status: inError ? .error : .default))
            }
            track(resetFocus: mixed || showsReset)
            if mixed {
                KozmosMixedGroupLabel(mixedLabel)
            } else if showsReset {
                KozmosMixedReset(label: resetMixedLabel) {
                    // The reset goes as the control turns mixed again:
                    // VoiceOver goes to the option chosen.
                    chosenFocused = true
                    onResetMixed?()
                }
            }
            if let shownMessage {
                Text(shownMessage)
                    .kozmosFont(.small)
                    .foregroundColor(KozmosFieldFrame<EmptyView>.messageColor(status: .error))
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
    }

    /// Whether an option shows as chosen: none does while mixed (decision 191).
    func isSelected(_ index: Int) -> Bool {
        !mixed && index == selection
    }

    /// The option VoiceOver goes back to after a reset: the chosen one, or,
    /// where that is none or cannot be chosen, the first that can.
    var resetOption: Int? {
        let open = items.indices.filter { !items[$0].disabled }
        return open.contains(selection) ? selection : open.first
    }

    private func track(resetFocus: Bool) -> some View {
        KozmosSegmentedLayout(minimum: fullWidth ? 0 : metrics.itemMinWidth, share: fullWidth) {
            ForEach(Array(items.enumerated()), id: \.offset) { index, item in
                Button {
                    guard !drawsDisabled, !item.disabled else { return }
                    // The one it has is no choice made, as on the web.
                    if mixed || index != selection {
                        trackEvent(KozmosAnalyticsEvent(eventName: "segmented_control_toggled", component: "SegmentedControl", properties: ["value": item.value]))
                    }
                    selection = index
                } label: {
                    Text(item.label)
                        // Larger with the reader's text size as far as its
                        // segment holds it: a word cut short names nothing.
                        .kozmosFont(metrics.step, weight: .medium, shrinksToFit: true)
                        .lineLimit(1)
                        .foregroundColor(ink(index))
                        .padding(.horizontal, metrics.horizontalPadding)
                        // The width the track gives it: its minimum, its
                        // words, or between them when the space is short.
                        .frame(maxWidth: .infinity, minHeight: metrics.itemHeight)
                        .background(isSelected(index) ? selectedBackground : Color.clear)
                        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                        // The whole segment takes a tap: on its clear fill an
                        // unselected segment took one only on its word.
                        .contentShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                }
                .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: RoundedRectangle(cornerRadius: 12, style: .continuous)))
                .disabled(disabled || item.disabled)
                .accessibilityAddTraits(isSelected(index) ? .isSelected : [])
                .kozmosFieldError(optionError)
                .modifier(KozmosSegmentResetFocus(focus: resetFocus && index == resetOption ? $chosenFocused : nil))
            }
        }
        .padding(4)
        .frame(maxWidth: fullWidth ? .infinity : nil)
        .frame(minHeight: metrics.containerHeight)
        .background(drawsDisabled ? KozmosDisabledLook.fill : KozmosColors.primitivesColorsBackground100)
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 16, style: .continuous)
                .strokeBorder(edgeColor, lineWidth: edgeWidth)
        )
        .accessibilityElement(children: .contain)
        .modifier(KozmosSegmentedName(label: shownLabel))
    }

    private var metrics: Metrics {
        switch size {
        case .sm:
            return Metrics(
                containerHeight: 52,
                itemMinWidth: 97,
                itemHeight: 44,
                horizontalPadding: 12,
                step: .caption
            )
        case .default:
            return Metrics(
                containerHeight: 52,
                itemMinWidth: 117,
                itemHeight: 44,
                horizontalPadding: 16,
                step: .small
            )
        case .lg:
            return Metrics(
                containerHeight: 56,
                itemMinWidth: 137,
                itemHeight: 48,
                horizontalPadding: 20,
                step: .small
            )
        }
    }

    /// An option's words: one disabled alone is a step lighter than the rest,
    /// which are the disabled grey already.
    private func ink(_ index: Int) -> Color {
        if items[index].disabled, !drawsDisabled { return KozmosDisabledLook.quietInk }
        return isSelected(index) ? selectedForeground : idleForeground
    }

    /// The surface over the track, and disabled the grey next to the track's.
    private var selectedBackground: Color {
        drawsDisabled ? KozmosDisabledLook.raised : KozmosColors.primitivesColorsBackground0
    }

    /// The chosen option's words: foreground 0, and the danger text role in
    /// error, as React's `data-[state=on]:text-destructive-text`.
    var selectedForeground: Color {
        if drawsDisabled { return KozmosDisabledLook.ink }
        return inError ? KozmosColors.semanticsEmotionDangerText : KozmosInk.default
    }

    private var idleForeground: Color {
        KozmosFieldLook.muted(disabled: drawsDisabled)
    }

    private struct Metrics {
        let containerHeight: CGFloat
        let itemMinWidth: CGFloat
        let itemHeight: CGFloat
        let horizontalPadding: CGFloat
        let step: KozmosTextStep
    }
}

/// The track's name, its label, when it has one: as React's group takes it.
private struct KozmosSegmentedName: ViewModifier {
    let label: String?

    func body(content: Content) -> some View {
        if let label {
            content.accessibilityLabel(Text(label))
        } else {
            content
        }
    }
}

/// Where VoiceOver goes back to after a reset: the chosen option. Set only
/// on a control offering one, so a control without one is the view it
/// always was (an accessibility focus binding keeps `ImageRenderer` from
/// drawing a view at all).
private struct KozmosSegmentResetFocus: ViewModifier {
    let focus: AccessibilityFocusState<Bool>.Binding?

    func body(content: Content) -> some View {
        if let focus {
            content.accessibilityFocused(focus)
        } else {
            content
        }
    }
}

/// The options in a row, each `kozmosSegmentWidths` wide, centred on the
/// row's height (GAP-267). An option's words are its ideal width.
struct KozmosSegmentedLayout: Layout {
    let minimum: CGFloat
    let share: Bool

    private func widths(_ subviews: Subviews, in width: CGFloat?) -> [CGFloat] {
        let words = subviews.map { $0.sizeThatFits(.unspecified).width }
        let available = width.flatMap { $0.isFinite ? $0 : nil }
        return kozmosSegmentWidths(words: words, minimum: minimum, available: available, share: share)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let widths = widths(subviews, in: proposal.width)
        let height = zip(subviews, widths)
            .map { $0.sizeThatFits(ProposedViewSize(width: $1, height: proposal.height)).height }
            .max() ?? 0
        return CGSize(width: widths.reduce(0, +), height: height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = bounds.minX
        for (subview, width) in zip(subviews, widths(subviews, in: bounds.width)) {
            subview.place(
                at: CGPoint(x: x, y: bounds.midY),
                anchor: .leading,
                proposal: ProposedViewSize(width: width, height: bounds.height)
            )
            x += width
        }
    }
}

/// Each option's width in `available` (nil when unbounded): GAP-267's rule,
/// as React's options lay out (CSS flexbox). Not `share`d, an option takes
/// its minimum or its `words`, whichever is wider; short of room, each gives
/// up width in proportion to that width, never past its words, as a flex
/// item shrinks. `share`d (full width), the options split the space equally,
/// none narrower than its words. Past what the words need, they keep their
/// words and the track runs past `available`: never cut short.
func kozmosSegmentWidths(words: [CGFloat], minimum: CGFloat, available: CGFloat?, share: Bool) -> [CGFloat] {
    if words.isEmpty { return [] }
    let preferred = words.map { max($0, minimum) }
    guard let available else { return share ? words : preferred }
    var target = share ? Array(repeating: CGFloat(0), count: words.count) : preferred
    if !share && preferred.reduce(0, +) <= available { return preferred }
    var frozen = share ? Array(repeating: false, count: words.count) : preferred.indices.map { preferred[$0] <= words[$0] }
    while true {
        let open = target.indices.filter { !frozen[$0] }
        if open.isEmpty { break }
        let taken = target.indices.filter { frozen[$0] }.reduce(CGFloat(0)) { $0 + target[$1] }
        var violated = false
        if share {
            let each = (available - taken) / CGFloat(open.count)
            for i in open { target[i] = each }
        } else {
            let base = open.reduce(CGFloat(0)) { $0 + preferred[$1] }
            let free = available - taken - base
            for i in open { target[i] = preferred[i] + free * preferred[i] / base }
        }
        for i in open where target[i] < words[i] {
            target[i] = words[i]
            frozen[i] = true
            violated = true
        }
        if !violated { break }
    }
    return target
}

#Preview("In error, with words") {
    VStack(alignment: .leading, spacing: 24) {
        KozmosSegmentedControl(selection: .constant(0), items: ["Walk", "Lift"], label: "Route")
        KozmosSegmentedControl(selection: .constant(0), items: ["Walk", "Lift"], label: "Route",
                               errorMessage: "Lifts are closed tonight.")
    }
    .padding()
}
