package com.kozmos.components.directionstep

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType
import com.kozmos.contracts.KozmosDirectionKind

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1340-6763")
class KozmosDirectionStepConnect {
    @FigmaProperty(FigmaType.Text, "Instruction Text")
    val instruction: String = "Continue past the escalators"

    @FigmaProperty(FigmaType.Text, "Distance Text")
    val distance: String = "40 m"

    @FigmaProperty(FigmaType.Text, "Duration Text")
    val duration: String = "1 min"

    // The nineteen cases: the four turns, the six level changes by lift,
    // escalator and stairs, a plain level change, a transition between
    // buildings, turning back, walking, entry, exit and the two ramps.
    @FigmaProperty(FigmaType.Enum, "Type")
    val type: KozmosDirectionKind = Figma.mapping(
        "Straight" to KozmosDirectionKind.Straight,
        "Left" to KozmosDirectionKind.Left,
        "Right" to KozmosDirectionKind.Right,
        "Destination" to KozmosDirectionKind.Destination,
        "LiftUp" to KozmosDirectionKind.LiftUp,
        "LiftDown" to KozmosDirectionKind.LiftDown,
        "EscalatorUp" to KozmosDirectionKind.EscalatorUp,
        "EscalatorDown" to KozmosDirectionKind.EscalatorDown,
        "StairsUp" to KozmosDirectionKind.StairsUp,
        "StairsDown" to KozmosDirectionKind.StairsDown,
        "LevelUp" to KozmosDirectionKind.LevelUp,
        "LevelDown" to KozmosDirectionKind.LevelDown,
        "Transition" to KozmosDirectionKind.Transition,
        "TurnBack" to KozmosDirectionKind.TurnBack,
        "Walking" to KozmosDirectionKind.Walking,
        "Enter" to KozmosDirectionKind.Enter,
        "Exit" to KozmosDirectionKind.Exit,
        "RampUp" to KozmosDirectionKind.RampUp,
        "RampDown" to KozmosDirectionKind.RampDown
    )

    @Composable
    fun ComponentExample() {
        KozmosDirectionStep(
            type = type,
            instruction = instruction,
            distance = distance,
            duration = duration
        )
    }
}
