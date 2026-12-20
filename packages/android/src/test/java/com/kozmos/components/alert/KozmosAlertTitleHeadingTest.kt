package com.kozmos.components.alert

import androidx.compose.foundation.layout.Column
import com.kozmos.components.heading.KozmosHeadingLevel
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * React's AlertTitle takes `level`: `none`, the default, draws a paragraph,
 * and 2 to 6 a heading of that rank, for an alert that is a region of the
 * page. Compose's KozmosAlertTitle was never a heading (decision 270, the
 * owner's ruling of 20 Dec 2026; GAP-470). It takes `level`: left out it is
 * React's `none`, and any level makes the title a heading to TalkBack, with
 * no rank, as Compose's headings have none (decision 263).
 */
class KozmosAlertTitleHeadingTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    @Test fun aTitleWithALevelIsAHeadingAndOneWithoutIsNot() {
        val tree = paparazzi.readSemantics {
            KozmosMaterialTheme {
                Column {
                    KozmosAlert {
                        KozmosAlertContent {
                            KozmosAlertTitle("Gate changed", level = KozmosHeadingLevel.H3)
                            KozmosAlertDescription("Now boarding at B14")
                        }
                    }
                    KozmosAlert {
                        KozmosAlertContent {
                            KozmosAlertTitle("Lift out of service")
                            KozmosAlertDescription("Use the ramp by gate A3")
                        }
                    }
                }
            }
        }
        val headings = tree.unmerged.filter { it.heading }.flatMap { it.texts }
        assertEquals("what TalkBack reads as a heading", listOf("Gate changed"), headings)
    }
}
