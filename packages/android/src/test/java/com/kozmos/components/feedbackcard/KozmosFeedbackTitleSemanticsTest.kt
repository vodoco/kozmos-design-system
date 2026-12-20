package com.kozmos.components.feedbackcard

import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * React's FeedbackCard title is a heading, an h3 unless `titleLevel` says
 * otherwise, so a screen reader moving by headings finds the question.
 * Compose's was plain text (decision 270, the owner's ruling of 20 Dec 2026;
 * GAP-470): it is a heading to TalkBack, with no rank, as Compose's headings
 * have none (decision 263). The description under it is not.
 */
class KozmosFeedbackTitleSemanticsTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    @Test fun theTitleIsAHeadingAndTheDescriptionIsNot() {
        val tree = paparazzi.readSemantics {
            KozmosMaterialTheme {
                KozmosFeedbackCard(title = "Rate your visit", description = "How was finding your gate?")
            }
        }
        val headings = tree.unmerged.filter { it.heading }.flatMap { it.texts }
        assertEquals("what TalkBack reads as a heading", listOf("Rate your visit"), headings)
    }
}
