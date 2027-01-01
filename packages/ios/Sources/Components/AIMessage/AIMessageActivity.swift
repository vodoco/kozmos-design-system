import SwiftUI

/// What the assistant is doing, before its first word (decision 330): muted
/// words in the reply's type, with a light in the assistant's colours passing
/// over them from the left to the right, as the web's `kozmos-ai-activity`.
/// They are plain and still while the reader asks for less motion, or a
/// snapshot turns motion off.
struct KozmosActivityWords: View {
    /// React's `AI_MESSAGE_ACTIVITY`: what a coming reply says before its
    /// first word, in an app that says nothing.
    static let thinking = "Thinking"
    /// How long the light takes to pass, from out of sight to out of sight.
    static let period: Double = 2.8

    let words: String
    /// How far through its passing the light is held, for a test; nil lets it
    /// pass.
    var held: Double?

    @KozmosReduceMotion private var reduceMotion
    @Environment(\.kozmosAssistantMotion) private var motion
    @State private var start = Date()

    init(_ words: String?, held: Double? = nil) {
        self.words = words.flatMap { $0.isEmpty ? nil : $0 } ?? Self.thinking
        self.held = held
    }

    /// Whether the light passes: unless the reader asks for less motion, or a
    /// snapshot turns motion off.
    static func moves(motion: Bool, reduceMotion: Bool) -> Bool { motion && !reduceMotion }

    var body: some View {
        if let held {
            drawn(Self.light(at: held))
        } else if Self.moves(motion: motion, reduceMotion: reduceMotion) {
            TimelineView(.animation) { context in
                drawn(Self.light(at: context.date.timeIntervalSince(start) / Self.period))
            }
        } else {
            drawn(KozmosColors.primitivesColorsForeground400)
        }
    }

    private func drawn(_ ink: some ShapeStyle) -> some View {
        Text(words)
            .kozmosFont(.small)
            .foregroundStyle(ink)
            .fixedSize(horizontal: false, vertical: true)
    }

    /// The muted ink with the six colours in it, three times as wide as the
    /// words, moved from where the colours are all left of them to where they
    /// are all right of them. SwiftUI turns no gradient of these round, right
    /// to left.
    static func light(at passed: Double) -> LinearGradient {
        let x = 2 * (passed - passed.rounded(.down) - 1)
        let muted = KozmosColors.primitivesColorsForeground400
        let colours = KozmosAIColors.onWords.enumerated().map { Gradient.Stop(color: $1, location: 0.4 + Double($0) * 0.04) }
        return LinearGradient(
            stops: [Gradient.Stop(color: muted, location: 0.34)] + colours + [Gradient.Stop(color: muted, location: 0.66)],
            startPoint: UnitPoint(x: x, y: 0.5), endPoint: UnitPoint(x: x + 3, y: 0.5))
    }
}
