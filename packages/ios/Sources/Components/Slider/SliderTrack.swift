import SwiftUI

/// A slider's colours, the web's. In error the track's line, its filled part
/// and the thumb's ring are danger 600 (GAP-397, the owner's ruling of 19 Dec
/// 2026), with no box round them. Disabled they are the greys, in error too:
/// the label and the message keep the status.
struct KozmosSliderLook {
    let disabled: Bool
    let inError: Bool

    private var danger: Color { KozmosColors.primitivesColorsEmotionalDanger600 }

    var track: Color { disabled ? KozmosDisabledLook.fill : KozmosColors.primitivesColorsBackground200 }

    var trackLine: Color {
        if disabled { return KozmosDisabledLook.edge }
        return inError ? danger : KozmosColors.semanticsBorderInput
    }

    /// The filled part. Theme 600, and not 500, which reads under 3:1 on the
    /// track (decision 59).
    var range: Color {
        if disabled { return KozmosDisabledLook.raised }
        return inError ? danger : KozmosColors.primitivesColorsTheme600
    }

    var thumb: Color { KozmosColors.primitivesColorsBackground0 }

    var thumbLine: Color {
        if disabled { return KozmosColors.semanticsBorderInput }
        return inError ? danger : KozmosColors.primitivesColorsTheme600
    }
}

/// The slider itself, as the web draws it: a track 8 tall in its line, filled
/// from the least value to the thumb or between two, and round thumbs of 20
/// in a ring of 2. It is as tall as its thumb, and takes a finger in 44.
struct KozmosSliderTrack: View {
    let values: Binding<[Double]>
    let scale: KozmosSliderScale
    let inverted: Bool
    let inError: Bool
    /// The track's colours, evenly from the least value to the greatest, in
    /// place of the fill: the colour picker's hue and opacity. Not public, as
    /// it is not on the web. Disabled, it keeps them, as a swatch does.
    var paint: [Color] = []
    var reach = KozmosSliderReach()
    /// What each thumb is called, says and shows in its bubble.
    let name: (Int) -> String?
    let spoken: (Int) -> String
    let bubble: ((Int) -> String)?
    var bubbleShownOn: Int?
    /// The slider's error, said on each thumb (GAP-394).
    let error: String?
    /// What VoiceOver moves it by; nil for the scale's own.
    var spokenStep: Double?
    let commit: ([Double]) -> Void
    var lifted: () -> Void = {}

    @StateObject private var hand = KozmosSliderHand()
    @State private var pointed: Int?
    @FocusState private var focused: Int?
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.layoutDirection) private var layoutDirection

    var body: some View {
        GeometryReader { box in
            let lane = KozmosSliderLane(width: box.size.width, fromLeft: (layoutDirection == .leftToRight) != inverted)
            let grip = KozmosSliderGrip(lane: lane, scale: scale, values: values, commit: commit, lifted: lifted)
            ZStack(alignment: .topLeading) {
                track(lane)
                ForEach(values.wrappedValue.indices, id: \.self) { index in
                    thumb(index).offset(x: middle(index, lane) - KozmosSliderLane.thumb / 2)
                }
                ForEach(values.wrappedValue.indices, id: \.self) { index in
                    element(index, grip)
                }
            }
            .frame(width: box.size.width, height: KozmosSliderLane.thumb, alignment: .topLeading)
            .overlay(alignment: .top) {
                Color.clear
                    .frame(height: KozmosSliderReach.height)
                    .contentShape(Rectangle())
                    .kozmosSliderTouch(hand, grip: grip)
                    .onContinuousHover { point(at: $0, grip) }
                    .allowsHitTesting(isEnabled)
                    .offset(y: -reach.over)
            }
            // Laid out as it lies on the screen: the lane turns it.
            .environment(\.layoutDirection, .leftToRight)
        }
        .frame(minWidth: 0, idealWidth: 0, maxWidth: .infinity)
        .frame(height: KozmosSliderLane.thumb)
        .onChange(of: isEnabled) { if !$0 { hand.release() } }
    }

    private var look: KozmosSliderLook { KozmosSliderLook(disabled: !isEnabled, inError: inError) }

    private func middle(_ index: Int, _ lane: KozmosSliderLane) -> CGFloat {
        lane.middle(scale.fraction(values.wrappedValue[index]))
    }

    // MARK: The track

    private func track(_ lane: KozmosSliderLane) -> some View {
        let places = values.wrappedValue.map(scale.fraction)
        // From the least value with one thumb; between the two furthest apart.
        let filled = lane.filled(from: places.count > 1 ? places.min() ?? 0 : 0, to: places.max() ?? 0)
        return Capsule()
            .fill(paint.isEmpty ? look.track : KozmosColors.primitivesColorsBackground0)
            .overlay {
                if paint.isEmpty {
                    Rectangle().fill(look.range)
                        .frame(width: filled.width)
                        .offset(x: filled.x)
                        .frame(maxWidth: .infinity, alignment: .leading)
                } else {
                    painted(lane)
                }
            }
            .clipShape(Capsule())
            .overlay(Capsule().strokeBorder(look.trackLine, lineWidth: 1))
            .frame(height: 8)
            .frame(height: KozmosSliderLane.thumb)
            .accessibilityHidden(true)
    }

    /// The colours, the first and the last under the middle of a thumb at
    /// either end.
    private func painted(_ lane: KozmosSliderLane) -> LinearGradient {
        let last = Double(max(1, paint.count - 1))
        return LinearGradient(
            stops: paint.enumerated().map { index, color in
                Gradient.Stop(color: color, location: lane.width > 0 ? lane.middle(Double(index) / last) / lane.width : 0)
            }.sorted { $0.location < $1.location },
            startPoint: .leading, endPoint: .trailing
        )
    }

    // MARK: A thumb

    private func thumb(_ index: Int) -> some View {
        Circle()
            .fill(look.thumb)
            .overlay(Circle().strokeBorder(look.thumbLine, lineWidth: 2))
            // The keyboard's ring, 2 clear of the thumb, on the page's ground.
            .background {
                if focused == index {
                    Circle().fill(KozmosColors.primitivesColorsBackground0)
                        .overlay(Circle().strokeBorder(KozmosColors.primitivesColorsTheme600, lineWidth: 2))
                        .padding(-4)
                }
            }
            .frame(width: KozmosSliderLane.thumb, height: KozmosSliderLane.thumb)
            .overlay(alignment: .top) {
                // Its foot 8 over the inside of the thumb's ring, as the web's:
                // 6 over the thumb. The guide is a container's round it: set
                // on a bubble that comes and goes it is lost.
                ZStack {
                    if let bubble, shown == index {
                        KozmosSliderBubble(text: bubble(index)).environment(\.layoutDirection, layoutDirection)
                    }
                }
                .alignmentGuide(.top) { $0.height + KozmosDimensions.primitivesLayoutSpacing100 - 2 }
            }
            .accessibilityHidden(true)
    }

    /// The thumb whose bubble is drawn: under a finger, else under a pointer,
    /// else the keyboard's.
    private var shown: Int? { isEnabled ? hand.thumb ?? pointed ?? focused ?? bubbleShownOn : nil }

    private func point(at phase: HoverPhase, _ grip: KozmosSliderGrip) {
        guard bubble != nil else { return }
        var over: Int?
        if case let .active(place) = phase {
            over = grip.values.wrappedValue.indices.last {
                abs(middle($0, grip.lane) - place.x) <= KozmosSliderLane.thumb / 2
            }
        }
        if over != pointed { pointed = over }
    }

    // MARK: What VoiceOver and a keyboard have

    /// One thumb: the whole slider, as the system's is. One of several: its
    /// own 44.
    private func element(_ index: Int, _ grip: KozmosSliderGrip) -> some View {
        let alone = values.wrappedValue.count == 1
        let place = middle(index, grip.lane)
        let width = alone ? grip.lane.width : KozmosSliderReach.height
        return Color.clear
            .frame(width: width, height: KozmosSliderReach.height)
            .modifier(KozmosSliderKeys(focused: $focused, index: index, enabled: isEnabled, fromLeft: grip.lane.fromLeft) { count in
                grip.step(index, by: count, of: scale.keyStep)
            })
            .accessibilityRepresentation {
                // The system's, for what it is called: a slider, and in an
                // app's own tests `app.sliders`. It is never drawn, and is
                // moved by the action below alone.
                Slider(value: .constant(scale.fraction(values.wrappedValue[index])))
                    .modifier(KozmosSliderName(label: name(index)))
                    .accessibilityValue(Text(verbatim: spoken(index)))
                    .kozmosFieldError(error)
                    .accessibilityAdjustableAction { direction in
                        guard isEnabled else { return }
                        let step = spokenStep ?? scale.spokenStep
                        switch direction {
                        case .increment: grip.step(index, by: 1, of: step)
                        case .decrement: grip.step(index, by: -1, of: step)
                        @unknown default: break
                        }
                    }
            }
            .accessibilityActivationPoint(UnitPoint(x: alone && width > 0 ? place / width : 0.5, y: 0.5))
            .offset(x: alone ? 0 : place - width / 2, y: -reach.over)
    }
}

/// The value over a thumb (GAP-454): the web's bubble. It takes no room and no
/// touch, and VoiceOver hears the thumb, not it.
private struct KozmosSliderBubble: View {
    let text: String

    var body: some View {
        Text(verbatim: text)
            .monospacedDigit()
            .kozmosFont(.caption)
            .foregroundColor(KozmosInk.default)
            .lineLimit(1)
            .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing100)
            .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing50)
            .padding(1)
            .background(KozmosColors.primitivesColorsBackground0, in: shape)
            .overlay(shape.strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1))
            .kozmosElevation(KozmosShadows.semanticsElevationOverlay)
            .fixedSize()
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }

    private var shape: RoundedRectangle { RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl) }
}

/// The slider's name, when it has one: as React's thumb takes it.
private struct KozmosSliderName: ViewModifier {
    let label: String?

    func body(content: Content) -> some View {
        if let label, !label.isEmpty {
            content.accessibilityLabel(Text(label))
        } else {
            content
        }
    }
}

/// A hardware keyboard on a thumb, on iOS 17 and macOS 14, where a view takes
/// key presses: an arrow moves it by a step, with Shift by ten as Page Up and
/// Page Down do, and Home and End take it as far as it goes.
private struct KozmosSliderKeys: ViewModifier {
    let focused: FocusState<Int?>.Binding
    let index: Int
    let enabled: Bool
    let fromLeft: Bool
    let step: (Double) -> Void

    func body(content: Content) -> some View {
        if #available(iOS 17.0, macOS 14.0, *) {
            content
                .focusable(enabled)
                .focused(focused, equals: index)
                // The ring is the thumb's, drawn on it.
                .focusEffectDisabled()
                .onKeyPress(keys: KozmosSliderKey.taken, phases: [.down, .repeat]) { press in
                    guard enabled, let count = KozmosSliderKey.steps(press.key, shift: press.modifiers.contains(.shift), fromLeft: fromLeft) else {
                        return .ignored
                    }
                    step(count)
                    return .handled
                }
        } else {
            content
        }
    }
}

/// How many steps a key moves a thumb by.
@available(iOS 17.0, macOS 14.0, *)
enum KozmosSliderKey {
    static let taken: Set<KeyEquivalent> = [.leftArrow, .rightArrow, .upArrow, .downArrow, .pageUp, .pageDown, .home, .end]

    /// Left and right go the way they point; up is always more.
    static func steps(_ key: KeyEquivalent, shift: Bool, fromLeft: Bool) -> Double? {
        let far = 1e9
        switch key {
        case .rightArrow: return (fromLeft ? 1 : -1) * (shift ? 10 : 1)
        case .leftArrow: return (fromLeft ? -1 : 1) * (shift ? 10 : 1)
        case .upArrow: return shift ? 10 : 1
        case .downArrow: return shift ? -10 : -1
        case .pageUp: return 10
        case .pageDown: return -10
        case .home: return -far
        case .end: return far
        default: return nil
        }
    }
}
