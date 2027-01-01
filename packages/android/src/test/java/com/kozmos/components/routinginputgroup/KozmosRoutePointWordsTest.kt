package com.kozmos.components.routinginputgroup

import com.kozmos.components.listbox.KozmosListboxOption
import java.util.Locale
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/** Decision 345: the words of a route's points, the place a search is at, and where a carried point goes, as React's recipe has them. */
class KozmosRoutePointWordsTest {
    private val english = RoutePointWords(KozmosRoutePlaceLabels(), Locale.UK)
    private val door = KozmosRoutePoint("a", "Door 6", description = "Ground floor")
    private val empty = KozmosRoutePoint("b", "", description = "Ground floor")

    private fun RoutePointWords.names(count: Int) = (0 until count).map { name(empty, it, count) }

    @Test fun aPointIsNamedByWhereItStands() {
        assertEquals(listOf("From", "To"), english.names(2))
        assertEquals(listOf("From", "Stop", "To"), english.names(3))
        assertEquals(listOf("From", "Stop 1", "Stop 2", "To"), english.names(4))
        assertEquals("its own name first", "Gate", english.name(door.copy(label = "Gate"), 0, 2))
        assertEquals("a blank one is none", "From", english.name(door.copy(label = ""), 0, 2))
        val own = RoutePointWords(KozmosRoutePlaceLabels(point = { index, count -> "$index/$count" }), Locale.UK)
        assertEquals(listOf("0/3", "1/3", "2/3"), own.names(3))
    }

    @Test fun anEmptyPointSaysWhatIsLookedFor() {
        assertEquals(
            listOf("Search for a starting point", "Search for a stop", "Search for a destination"),
            (0..2).map { english.placeholder(empty, it, 3) }
        )
        assertEquals("Anywhere", english.placeholder(empty.copy(placeholder = "Anywhere"), 1, 3))
    }

    @Test fun theLineAndWhatIsSaid() {
        assertEquals("From · Ground floor", english.line(door, "From"))
        assertEquals("no place, no floor", "From", english.line(empty, "From"))
        assertEquals("To", english.line(door.copy(description = null), "To"))
        assertEquals("From, Door 6, Ground floor", english.said(door, "From", "Search"))
        assertEquals("From, Search", english.said(empty, "From", "Search"))
        assertEquals("From, Door 6", english.said(door.copy(description = ""), "From", "Search"))
    }

    @Test fun theActionsAreNamedByThePlaceOrElseThePoint() {
        val labels = KozmosRoutePlaceLabels()
        assertEquals(listOf("Remove Door 6", "Remove Gate", "Remove stop"), listOf(door, empty.copy(label = "Gate"), empty).map(labels.removePoint))
        assertEquals(listOf("Move Door 6", "Move Gate", "Move point"), listOf(door, empty.copy(label = "Gate"), empty).map(labels.movePoint))
        assertEquals("Add a stop", labels.addPoint)
        assertEquals("Swap route points", labels.swap)
        assertEquals("Door 6 moved to 2 of 4", english.moved(door, 2, 4))
        assertEquals("Point moved to 1 of 3", english.moved(empty, 1, 3))
        assertEquals("Door 6: 2", RoutePointWords(KozmosRoutePlaceLabels(movedPoint = { point, at, _ -> "${point.value}: $at" }), Locale.UK).moved(door, 2, 4))
    }

    /** Numbers and lists of words follow the app's language. */
    @Test fun numbersAndListsAreTheLanguages() {
        val arabic = RoutePointWords(KozmosRoutePlaceLabels(), Locale.forLanguageTag("ar-EG"))
        assertEquals("Stop ٢", arabic.name(empty, 2, 4))
        assertEquals("Door 6 moved to ٢ of ٤", arabic.moved(door, 2, 4))
        assertEquals("From، Door 6، Ground floor", arabic.said(door, "From", ""))
        assertEquals("From、Door 6、Ground floor", RoutePointWords(KozmosRoutePlaceLabels(), Locale.JAPAN).said(door, "From", ""))
    }

    private val places = listOf("a", "b", "c", "d").map { KozmosListboxOption(it, it, disabled = it == "a" || it == "c") }

    @Test fun enterChoosesWhatWasMovedToOrTheFirstThatIsCalledThat() {
        assertNull("nothing typed, nothing moved to", routeActivePlace(places, null, ""))
        assertNull("spaces are nothing", routeActivePlace(places, null, "  "))
        assertEquals("the first that can be chosen", "b", routeActivePlace(places, null, "x"))
        assertEquals("d", routeActivePlace(places, "d", ""))
        assertEquals("a place that is gone is not it", "b", routeActivePlace(places, "z", "x"))
        assertNull("nor one that cannot be chosen", routeActivePlace(places, "c", ""))
        assertNull(routeActivePlace(emptyList(), null, "x"))
    }

    @Test fun theArrowsGoRoundThoseThatCanBeChosen() {
        assertEquals(listOf("b", "d"), listOf(1, -1).map { routeNextPlace(places, null, it) })
        assertEquals(listOf("d", "d"), listOf(1, -1).map { routeNextPlace(places, "b", it) })
        assertEquals(listOf("b", "b"), listOf(1, -1).map { routeNextPlace(places, "d", it) })
        assertNull(routeNextPlace(places.map { it.copy(disabled = true) }, null, 1))
    }

    private fun lift(from: Int, heights: List<Float> = List(4) { 56f }) = RoutePointLift(listOf("a", "b", "c", "d"), from, heights, 8f)

    private fun RoutePointLift.rooms() = order.indices.map { room(it) }

    @Test fun aPointTakesAPlaceOncePastTheMiddleOfItsRow() {
        val second = lift(1)
        second.carry(36f)
        assertEquals("its foot on the middle of the next", 1, second.to)
        second.carry(36.5f)
        assertEquals(2, second.to)
        assertEquals("the next stands aside by a row and the 8", listOf(0f, 0f, -64f, 0f), second.rooms())
        second.carry(-36.5f)
        assertEquals(0, second.to)
        assertEquals(listOf(64f, 0f, 0f, 0f), second.rooms())
        second.carry(0f)
        assertEquals(1, second.to)
        assertEquals(listOf(0f, 0f, 0f, 0f), second.rooms())
    }

    @Test fun itIsCarriedNoFurtherThanTheList() {
        val last = lift(3)
        last.carry(-500f)
        assertEquals(-192f, last.by, 0f)
        assertEquals(0, last.to)
        assertEquals(listOf(64f, 64f, 64f, 0f), last.rooms())
        last.carry(500f)
        assertEquals(0f, last.by, 0f)
        assertEquals(3, last.to)
    }

    @Test fun rowsOfOtherHeightsMakeTheRoomOfTheOneCarried() {
        val tall = lift(0, listOf(104f, 56f, 80f, 56f))
        tall.carry(37f)
        assertEquals("past the middle of 56, 8 under it", 1, tall.to)
        assertEquals(listOf(0f, -112f, 0f, 0f), tall.rooms())
        tall.carry(1000f)
        assertEquals(3, tall.to)
        assertEquals(216f, tall.by, 0f)
    }

    @Test fun aPointIsLiftedOnlyFromAListThatIsLaidOut() {
        val moves = RoutePointMoves()
        assertNull(moves.lift(listOf("a", "b"), "a", 8f))
        moves.heights += mapOf("a" to 56, "b" to 56)
        assertNull("one that is not in it", moves.lift(listOf("a", "b"), "z", 8f))
        assertNull("one alone goes nowhere", moves.lift(listOf("a"), "a", 8f))
        assertEquals("b", moves.lift(listOf("a", "b"), "b", 8f)?.id)
    }
}
