package com.kozmos.components.feedbackcard

import android.view.accessibility.AccessibilityNodeProvider
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.semantics.Role
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.drawPart
import com.kozmos.components.fieldwrapper.KozmosCharacterCount
import com.kozmos.components.heardNodes
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.rating.KozmosRatingVariant
import com.kozmos.components.readSemantics
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-423: React's FeedbackCard words, its count and its scale. */
class KozmosFeedbackCardWordsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private fun texts(content: @androidx.compose.runtime.Composable () -> Unit) =
        paparazzi.readSemantics { KozmosMaterialTheme { content() } }.unmerged.flatMap { it.texts }

    @Test fun theCardsWordsAreTheProducts() {
        val words = texts { KozmosFeedbackCard(submitLabel = "Envoyer", submittingLabel = "Envoi", commentPlaceholder = "Dites-nous tout") }
        assertTrue("$words", "Envoyer" in words && "Dites-nous tout" in words)
        assertTrue("Envoi" in texts { KozmosFeedbackCard(isSubmitting = true, submittingLabel = "Envoi") })
        val old = texts { KozmosFeedbackCard() }
        assertTrue("as it was: $old", "Submit Feedback" in old && "Tell us more about your experience..." in old)
        assertTrue("Submitting..." in texts { KozmosFeedbackCard(isSubmitting = true) })
    }

    private fun LiveSemantics.marks() = read().merged.filter { it.role == Role.RadioButton }

    @Test fun aYesOrANoIsAskedWithTwoThumbs() {
        var sent: Pair<Int, String>? = null
        paparazzi.live(content = {
            KozmosMaterialTheme { KozmosFeedbackCard(variant = KozmosRatingVariant.Thumbs) { rating, comment -> sent = rating to comment } }
        }) {
            assertEquals(2, marks().size)
            marks().last().click!!()
            frames(3)
            read().merged.single { "Submit Feedback" in it.texts }.click!!()
            assertEquals("up is 2, as Rating's", 2 to "", sent)
        }
    }

    @Test fun fiveStarsUnlessAsked() = paparazzi.live(content = { KozmosMaterialTheme { KozmosFeedbackCard() } }) {
        assertEquals(5, marks().size)
        assertTrue("no count", read().unmerged.none { node -> node.texts.any { "/" in it } })
    }

    /** Past its limit the comment is in error, and still sent. */
    @Test fun aCountIsDrawnUnderTheComment() {
        var sent: Pair<Int, String>? = null
        val heard = paparazzi.heardNodes(content = {
            KozmosMaterialTheme { KozmosFeedbackCard(count = KozmosCharacterCount(limit = 8)) { rating, comment -> sent = rating to comment } }
        }) {
            assertTrue("0/8" in read().unmerged.flatMap { it.texts })
            read().unmerged.single { it.setText != null }.setText!!("The lift is shut")
            marks()[2].click!!()
            frames(4)
            assertTrue("16/8 · Maximum character limit exceeded" in read().unmerged.flatMap { it.texts })
            val provider = view.accessibilityNodeProvider!!
            val field = read().unmerged.single { it.setText != null }
            assertEquals("Maximum character limit exceeded", provider.createAccessibilityNodeInfo(field.id)?.error?.toString())
            check(provider.createAccessibilityNodeInfo(AccessibilityNodeProvider.HOST_VIEW_ID) != null)
            read().merged.single { "Submit Feedback" in it.texts }.click!!()
        }
        assertTrue(heard.isNotEmpty())
        assertEquals(3 to "The lift is shut", sent)
    }

    @Test fun theCountIsMutedWhileItIsRight() {
        for (dark in listOf(false, true)) {
            var muted = 0
            val drawn = paparazzi.drawPart(frames, dark, zoom = 1f) {
                muted = KozmosThemeTokens.primitivesColorsForeground400.toArgb()
                KozmosFeedbackCard(count = KozmosCharacterCount(limit = 8))
            }
            val line = drawn.tree.unmerged.last { it.texts == listOf("0/8") }
            assertTrue("dark $dark", drawn.count(muted, drawn.boxOf(line), tolerance = 24) > 6)
        }
    }
}
