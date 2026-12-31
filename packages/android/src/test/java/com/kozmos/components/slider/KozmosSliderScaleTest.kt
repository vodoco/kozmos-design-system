package com.kozmos.components.slider

import org.junit.Assert.assertEquals
import org.junit.Test

/** Where a slider's thumbs may stand (GAP-454): its steps, its ends and its neighbours. */
class KozmosSliderScaleTest {
    private fun scale(step: Float? = null, apart: Int = 0, range: ClosedFloatingPointRange<Float> = 0f..100f) = SliderScale(range, step, apart)

    private fun one(scale: SliderScale, from: Float, to: Float) = scale.settled(listOf(from), 0, to)

    @Test fun aStepIsCountedFromTheStartAndKeepsItsDecimals() {
        assertEquals(35f, one(scale(5f), 0f, 36.4f))
        assertEquals("0.3", one(scale(0.1f, range = 0f..1f), 0f, 0.31f).toString())
        assertEquals("from 2 by 3", 8f, one(scale(3f, range = 2f..20f), 2f, 8.9f))
        assertEquals("-0.2", one(scale(0.1f, range = -1f..1f), 0f, -0.21f).toString())
    }

    @Test fun theEndIsReachedThoughItIsOffTheSteps() {
        val thirties = scale(30f)
        assertEquals(100f, one(thirties, 0f, 97f))
        assertEquals(90f, one(thirties, 0f, 94f))
        assertEquals(listOf(100f, 90f, 60f), listOf(90f, 100f, 90f).zip(listOf(1, -1, -1)) { from, by -> thirties.moved(listOf(from), 0, by) })
    }

    @Test fun withNoStepItMovesFreelyAndAnArrowByAHundredth() {
        assertEquals(36.4f, one(scale(), 0f, 36.4f))
        for (none in listOf(0f, -5f, Float.NaN, Float.POSITIVE_INFINITY)) assertEquals("a step of $none", 36.4f, one(scale(none), 0f, 36.4f))
        assertEquals(51f, scale().moved(listOf(50f), 0, 1), 1e-4f)
        assertEquals(40f, scale().moved(listOf(50f), 0, -10), 1e-4f)
    }

    @Test fun anArrowFromBetweenTwoStepsTakesTheNextOfThem() {
        assertEquals(25f, scale(5f).moved(listOf(23f), 0, 1))
        assertEquals(20f, scale(5f).moved(listOf(23f), 0, -1))
    }

    @Test fun talkBackIsNeverLeftBetweenTwo() {
        // Compose asks for a part of the range as long as a step, or shorter where the end is off the steps.
        val thirties = scale(30f)
        assertEquals(3, thirties.stops)
        var at = 0f
        val up = List(5) { thirties.asked(listOf(at), 0, at + 25f).also { at = it } }
        assertEquals(listOf(30f, 60f, 90f, 100f, 100f), up)
        val down = List(5) { thirties.asked(listOf(at), 0, at - 25f).also { at = it } }
        assertEquals(listOf(90f, 60f, 30f, 0f, 0f), down)
        assertEquals("one step from end to end", 100f, scale(100f).asked(listOf(0f), 0, 5f))
        assertEquals("no step", 5f, scale().asked(listOf(0f), 0, 5f))
    }

    @Test fun theStopsAreThoseBetweenTheEnds() {
        assertEquals(listOf(19, 9, 0, 0), listOf(scale(5f), scale(0.1f, range = 0f..1f), scale(100f), scale()).map { it.stops })
    }

    @Test fun aThumbStopsAtTheNext() {
        assertEquals(80f, scale(5f).settled(listOf(20f, 80f), 0, 95f))
        assertEquals(20f, scale(5f).settled(listOf(20f, 80f), 1, 3f))
        assertEquals("two steps short", 70f, scale(5f, apart = 2).settled(listOf(20f, 80f), 0, 95f))
        assertEquals("on the steps, when the next is off them", 60f, scale(5f, apart = 2).settled(listOf(20f, 73f), 0, 95f))
        assertEquals("two hundredths short with no step", 78f, scale(apart = 2).settled(listOf(20f, 80f), 0, 95f), 1e-4f)
        assertEquals("0.6", scale(0.1f, apart = 2, range = 0f..1f).settled(listOf(0.1f, 0.8f), 0, 1f).toString())
    }

    @Test fun twoGivenTooNearMayPartAndNotCloseFurther() {
        val apart = scale(5f, apart = 4)
        assertEquals(40f, apart.settled(listOf(40f, 50f), 0, 60f))
        assertEquals(30f, apart.settled(listOf(40f, 50f), 0, 30f))
        assertEquals(65f, apart.settled(listOf(40f, 50f), 1, 65f))
    }

    @Test fun aValueOffTheRangeIsDrawnAtItsEnd() {
        assertEquals(listOf(0f, 1f, 0f, 0.5f), listOf(-20f, 140f, Float.NaN, 50f).map(scale()::share))
        assertEquals("a range of one", 0f, scale(range = 5f..5f).share(5f))
    }
}
