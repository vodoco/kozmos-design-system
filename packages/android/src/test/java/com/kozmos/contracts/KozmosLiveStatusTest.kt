package com.kozmos.contracts

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/**
 * Decision 241 (the owner's ruling of 9 Dec 2026, GAP-348): a place's live
 * status is drawn in its emotion, Available green, Busy red, Status unknown
 * orange (the decision of 1 Dec), and grey when out of date. The web's
 * `liveStatusTone`, tested against the same nine cases
 * (packages/product-contracts/tests/live-status.test.ts).
 */
class KozmosLiveStatusTest {
    private fun tones(staleLabel: String?) = KozmosLiveStatusState.values().map {
        KozmosLiveStatusPresentation(it, "x", staleLabel).tone
    }

    @Test
    fun aCurrentStatusTakesItsStatesTone() {
        val current = listOf(KozmosLiveStatusTone.Success, KozmosLiveStatusTone.Danger, KozmosLiveStatusTone.Warning)
        assertEquals(current, tones(null))
        // An empty stale label is no stale label.
        assertEquals(current, tones(""))
    }

    @Test
    fun anOutOfDateStatusIsNeutralWhateverItsState() {
        assertEquals(List(3) { KozmosLiveStatusTone.Neutral }, tones("As of 09:36"))
    }

    @Test
    fun theWordsAreTheLabelAndOutOfDateItsTime() {
        assertEquals("Busy", KozmosLiveStatusPresentation(KozmosLiveStatusState.Busy, "Busy").text)
        assertEquals(
            "Busy · As of 09:36",
            KozmosLiveStatusPresentation(KozmosLiveStatusState.Busy, "Busy", "As of 09:36").text
        )
        assertNull(KozmosLiveStatusPresentation(KozmosLiveStatusState.Busy, "").text)
    }

    @Test
    fun selectingAResultKeepsItsStatus() {
        val busy = KozmosLiveStatusPresentation(KozmosLiveStatusState.Busy, "Busy")
        val result = KozmosPOIResultPresentation(poiId = "room-3b", resultIndex = 1, liveStatus = busy)
        assertEquals(busy, result.selecting("room-3b").liveStatus)
    }
}
