import SwiftUI
import Figma

struct KozmosDirectionStepConnect: FigmaConnect {
    let component = KozmosDirectionStep.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1340-6763"

    @FigmaString("Instruction Text")
    var instruction: String = "Continue past the escalators"

    @FigmaString("Distance Text")
    var distance: String = "40 m"

    @FigmaString("Duration Text")
    var duration: String = "1 min"

    // The nineteen cases: the four turns, the six level changes by lift,
    // escalator and stairs, a plain level change, a transition between
    // buildings, turning back, walking, entry, exit and the two ramps.
    @FigmaEnum(
        "Type",
        mapping: [
            "Straight": KozmosDirectionKind.straight,
            "Left": KozmosDirectionKind.left,
            "Right": KozmosDirectionKind.right,
            "Destination": KozmosDirectionKind.destination,
            "LiftUp": KozmosDirectionKind.liftUp,
            "LiftDown": KozmosDirectionKind.liftDown,
            "EscalatorUp": KozmosDirectionKind.escalatorUp,
            "EscalatorDown": KozmosDirectionKind.escalatorDown,
            "StairsUp": KozmosDirectionKind.stairsUp,
            "StairsDown": KozmosDirectionKind.stairsDown,
            "LevelUp": KozmosDirectionKind.levelUp,
            "LevelDown": KozmosDirectionKind.levelDown,
            "Transition": KozmosDirectionKind.transition,
            "TurnBack": KozmosDirectionKind.turnBack,
            "Walking": KozmosDirectionKind.walking,
            "Enter": KozmosDirectionKind.enter,
            "Exit": KozmosDirectionKind.exit,
            "RampUp": KozmosDirectionKind.rampUp,
            "RampDown": KozmosDirectionKind.rampDown
        ]
    )
    var type: KozmosDirectionKind = .straight

    var body: some View {
        KozmosDirectionStep(
            type: self.type,
            instruction: self.instruction,
            distance: self.distance,
            duration: self.duration
        )
    }
}
