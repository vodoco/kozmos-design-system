package com.kozmos.components.progress

import com.kozmos.components.heardNodes
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import kotlin.math.roundToInt
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** GAP-445: React's `getValueLabel`, how far it has got in the product's words. */
class KozmosProgressValueLabelTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val levels: (Float) -> String = { "${(it * 15).roundToInt()} of 15" }

    private fun said(progress: Float, shape: KozmosProgressShape, placement: KozmosProgressPlacement, label: ((Float) -> String)?) =
        paparazzi.heardNodes(content = {
            KozmosMaterialTheme { KozmosProgress(progress, shape = shape, placement = placement, getValueLabel = label) }
        }).single { it.info.rangeInfo != null }.info.stateDescription?.toString()

    private val forms = listOf(
        KozmosProgressShape.Linear to KozmosProgressPlacement.Inline,
        KozmosProgressShape.Linear to KozmosProgressPlacement.Top,
        KozmosProgressShape.Circular to KozmosProgressPlacement.Inline
    )

    @Test fun itIsSaidInTheProductsWords() {
        for ((shape, placement) in forms) assertEquals("$shape $placement", "11 of 15", said(11f / 15, shape, placement, levels))
    }

    @Test fun pastTheEndItIsGivenTheEnd() {
        for ((shape, placement) in forms) assertEquals("$shape $placement", "15 of 15", said(16f / 15, shape, placement, levels))
    }

    @Test fun withNoneItIsAPercentageAsItWas() {
        for ((shape, placement) in forms) assertEquals("$shape $placement", "73 percent.", said(11f / 15, shape, placement, null))
    }
}
