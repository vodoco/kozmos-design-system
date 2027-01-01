import Accessibility
import SwiftUI
#if os(iOS)
import UIKit
#endif

/// The step a person reads, and whether one is being read.
struct ChartReading: Equatable {
    var step = 0
    var isOpen = false

    /// Reads a step, or none any longer at nil.
    mutating func read(_ next: Int?) {
        if let next { step = next }
        isOpen = next != nil
    }

    /// The step being read, of so many.
    func shown(of count: Int) -> Int? { isOpen && count > 0 ? min(step, count - 1) : nil }
}

/// How a person reads a chart: a finger on it or across it, a pointer over it,
/// the arrows from one Tab stop, and VoiceOver's own gestures, to which it is a
/// value that goes up and down a step at a time and says each one's words. Its
/// numbers can be played there too, as an audio graph.
struct ChartReader: ViewModifier {
    @Binding var reading: ChartReading
    let count: Int
    let along: ChartStepDirection
    /// What it is: its name, and its summary after it.
    let said: String
    /// What a step says.
    let words: (Int) -> String
    /// A finger may be drawn over it sideways. Up and down is the page's, which
    /// it scrolls.
    let across: Bool
    /// The step under a point from its left and top, and whether a finger, which
    /// covers more than a pointer, is what is there.
    let under: (CGPoint, _ touch: Bool) -> Int?
    let sound: ChartSound
    /// Told as the keyboard comes to it and leaves, to draw its ring.
    let onFocus: (Bool) -> Void
    @Environment(\.layoutDirection) private var layoutDirection

    private var at: Int { min(reading.step, count - 1) }

    func body(content: Content) -> some View {
        content
            .contentShape(Rectangle())
            .chartFinger(across: across) { finger in
                switch finger {
                case let .on(point): reading.read(under(point, true))
                case .off: reading.read(nil)
                }
            }
            .onContinuousHover { phase in
                switch phase {
                case let .active(point): reading.read(under(point, false))
                case .ended: reading.read(nil)
                }
            }
            .modifier(ChartKeys(onFocus: { focused in
                onFocus(focused)
                reading.read(focused ? at : nil)
            }, onKey: key))
            .background { if reading.isOpen { KozmosTooltipDismiss { reading.read(nil) } } }
            .modifier(ChartVoice(said: said, value: words(at), steps: count > 1, sound: sound) { on in
                reading.step = on ? min(count - 1, at + 1) : max(0, at - 1)
            })
    }

    private func key(_ key: ChartKey) -> Bool {
        guard let next = key.step(from: at, of: count, along: along, rightToLeft: layoutDirection == .rightToLeft) else { return false }
        reading.read(next)
        return true
    }
}

/// To VoiceOver, one value that goes up and down a step at a time and says each
/// step's words.
struct ChartVoice: ViewModifier {
    let said: String
    let value: String
    let steps: Bool
    let sound: ChartSound
    let onStep: (_ on: Bool) -> Void

    @ViewBuilder
    func body(content: Content) -> some View {
        let element = content
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(said)
            .accessibilityValue(value)
            .accessibilityChartDescriptor(sound)
        if steps {
            element.accessibilityAdjustableAction { way in
                switch way {
                case .increment: onStep(true)
                case .decrement: onStep(false)
                @unknown default: break
                }
            }
        } else {
            element
        }
    }
}

/// The arrows, Home and End, from iOS 17.
private struct ChartKeys: ViewModifier {
    let onFocus: (Bool) -> Void
    let onKey: (ChartKey) -> Bool
    @FocusState private var focused: Bool

    func body(content: Content) -> some View {
        if #available(iOS 17.0, macOS 14.0, *) {
            content
                .focusable()
                .focused($focused)
                // The ring is the chart's own, round what is read.
                .focusEffectDisabled()
                .onKeyPress(keys: [.leftArrow, .rightArrow, .upArrow, .downArrow, .home, .end], phases: [.down, .repeat]) { press in
                    guard press.modifiers.isDisjoint(with: [.command, .control, .option]), let key = Self.key(press.key), onKey(key) else { return .ignored }
                    return .handled
                }
                .onChange(of: focused) { _, now in onFocus(now) }
        } else {
            content
        }
    }

    @available(iOS 17.0, macOS 14.0, *)
    private static func key(_ key: KeyEquivalent) -> ChartKey? {
        switch key {
        case .leftArrow: return .left
        case .rightArrow: return .right
        case .upArrow: return .up
        case .downArrow: return .down
        case .home: return .home
        case .end: return .end
        default: return nil
        }
    }
}

// MARK: - A finger

enum ChartFinger: Equatable {
    /// At a point from the chart's left and top.
    case on(CGPoint)
    /// It went on to scroll the page, which reads nothing. One that lifts leaves
    /// what it read, until the next press.
    case off
}

private extension View {
    /// Tells of a finger as it comes down and, `across`, as it is drawn
    /// sideways.
    @ViewBuilder
    func chartFinger(across: Bool, _ tell: @escaping (ChartFinger) -> Void) -> some View {
        #if os(iOS)
        if #available(iOS 18.0, *) {
            gesture(ChartFingerGesture(across: across, tell: tell))
        } else {
            overlay { ChartFingerPad(across: across, tell: tell).accessibilityHidden(true) }
        }
        #else
        self
        #endif
    }
}

#if os(iOS)
extension KozmosSliderTouch {
    /// What its state says of the finger, now at `point`.
    @MainActor func tellChart(at point: CGPoint, _ tell: (ChartFinger) -> Void) {
        switch state {
        case .began, .changed: tell(.on(point))
        default: break
        }
    }
}

/// The recogniser a slider reads a finger with: sideways is the chart's, and
/// any other drag the page's scroll.
@available(iOS 18.0, *)
private struct ChartFingerGesture: UIGestureRecognizerRepresentable {
    let across: Bool
    let tell: (ChartFinger) -> Void

    func makeUIGestureRecognizer(context: Context) -> KozmosSliderTouch { KozmosSliderTouch() }

    func updateUIGestureRecognizer(_ touch: KozmosSliderTouch, context: Context) {
        let converter = context.converter
        touch.takesDrags = across
        touch.onDown = { tell(.on(converter.localLocation)) }
        touch.onGivenUp = { tell(.off) }
    }

    func handleUIGestureRecognizerAction(_ touch: KozmosSliderTouch, context: Context) {
        touch.tellChart(at: context.converter.localLocation, tell)
    }
}

/// Before iOS 18, which has no such gesture: a clear view that holds it.
struct ChartFingerPad: UIViewRepresentable {
    let across: Bool
    let tell: (ChartFinger) -> Void

    func makeUIView(context: Context) -> Pad { Pad() }

    func updateUIView(_ pad: Pad, context: Context) {
        pad.touch.takesDrags = across
        pad.tell = tell
    }

    final class Pad: UIView {
        var tell: (ChartFinger) -> Void = { _ in }
        let touch = KozmosSliderTouch()

        init() {
            super.init(frame: .zero)
            touch.addTarget(self, action: #selector(moved))
            touch.onDown = { [weak self] in
                guard let self else { return }
                tell(.on(touch.location(in: self)))
            }
            touch.onGivenUp = { [weak self] in self?.tell(.off) }
            addGestureRecognizer(touch)
        }

        required init?(coder: NSCoder) { nil }

        @objc private func moved() { touch.tellChart(at: touch.location(in: self), tell) }
    }
}
#endif

// MARK: - What it sounds like

/// A chart as VoiceOver's audio graph plays it.
struct ChartSound: AXChartDescriptorRepresentable {
    struct Line {
        let name: String
        /// Each step's value, nil where nothing was measured.
        let values: [Double?]
    }

    let title: String
    let summary: String
    /// What a step is, such as "Day".
    let stepLabel: String
    let steps: [String]
    let lines: [Line]
    /// Steps that follow one another are joined.
    let continuous: Bool
    let format: ChartFormat

    func makeChartDescriptor() -> AXChartDescriptor {
        let known = lines.flatMap(\.values).compactMap { $0 }
        let low = min(0, known.min() ?? 0), high = max(0, known.max() ?? 0)
        let format = format
        return AXChartDescriptor(
            title: title,
            summary: summary.isEmpty ? nil : summary,
            xAxis: AXCategoricalDataAxisDescriptor(title: stepLabel, categoryOrder: steps),
            yAxis: AXNumericDataAxisDescriptor(title: lines.count == 1 ? lines[0].name : "", range: low...max(high, low + 1), gridlinePositions: []) { format($0) },
            additionalAxes: [],
            series: lines.map { line in
                AXDataSeriesDescriptor(name: line.name, isContinuous: continuous, dataPoints: zip(steps, line.values).compactMap { step, value in
                    value.map { AXDataPoint(x: step, y: $0) }
                })
            }
        )
    }

    func updateChartDescriptor(_ descriptor: AXChartDescriptor) {
        let next = makeChartDescriptor()
        descriptor.title = next.title
        descriptor.summary = next.summary
        descriptor.xAxis = next.xAxis
        descriptor.yAxis = next.yAxis
        descriptor.series = next.series
    }
}

// MARK: - What a step says

/// A line of what a step says: a value, the name it is of, and its sign.
struct ChartTipLine {
    let value: String
    let name: String
    /// Nil where there is one series, whose name says nothing its title does not.
    var ink: ChartInk?
    /// What the parts come to has no sign, and starts where they do.
    var isMarked = true
}

/// What the step being read says. The chart says its words, so VoiceOver does
/// not meet them here.
struct ChartTip: View {
    let title: String
    let lines: [ChartTipLine]
    let shape: ChartMarkShape
    @ChartGrown private var grown

    var body: some View {
        // 12, as every word of a chart, on 20: its lines are read one by one.
        VStack(alignment: .leading, spacing: 0) {
            ChartText(title, .words, .captionOnLabel, lines: nil)
            ForEach(lines.indices, id: \.self) { at in
                let line = lines[at]
                HStack(spacing: 6 * grown) {
                    if let ink = line.ink { ChartMark(ink: ink, shape: shape).opacity(line.isMarked ? 1 : 0) }
                    ChartText(line.value, .number, .captionOnLabel, amount: true)
                    ChartText(line.name, .words, .captionOnLabel, lines: nil)
                }
            }
        }
        .padding(.horizontal, 12 * grown + 1)
        .padding(.vertical, 8 * grown + 1)
        .background(round.fill(KozmosColors.primitivesColorsBackground0))
        .overlay(round.strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1))
        .kozmosElevation(KozmosShadows.semanticsElevationFloating)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    private var round: RoundedRectangle { RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl) }
}
