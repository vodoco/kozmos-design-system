package com.kozmos.components.navigation

import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.listbox.KozmosPickerAction
import com.kozmos.components.listbox.validPickerActions
import com.kozmos.components.routelocationfield.KozmosRouteLocationField
import com.kozmos.components.routesetuppanel.KozmosRouteSetupPanel
import com.kozmos.components.routesummary.KozmosRoutePresentation
import com.kozmos.components.routelocationfield.KozmosRouteLocationStatus
import com.kozmos.components.routelocationfield.KozmosRouteLocationFilterMode
import com.kozmos.components.Press
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.live
import com.kozmos.components.press
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class KozmosRouteLocationFieldTest {
    @get:Rule val paparazzi = semanticsPaparazzi()
    private val lobby = KozmosListboxOption("lobby", "Lobby", "North Terminal · Ground floor")

    @Test fun listboxSelectionIsExposedAndCommandsNeverBecomeSelected() {
        for (multiple in listOf(false, true)) {
            val selected = mutableStateOf(listOf("lobby"))
            var changes = 0; var maps = 0
            paparazzi.live(content = { KozmosMaterialTheme {
                com.kozmos.components.listbox.KozmosListbox(
                    options = listOf(lobby, KozmosListboxOption("gallery", "Gallery"),
                        KozmosListboxOption("locked", "Locked", disabled = true)),
                    selectedValues = selected.value, multiple = multiple,
                    onSelectionChange = { values, _ -> selected.value = values; changes++ },
                    actions = listOf(KozmosPickerAction("lobby", "Map") { maps++ }))
            } }) {
                fun row(label: String) = read().merged.single { label in it.texts && it.click != null }
                assertEquals(true, row("Lobby").selected)
                assertEquals(false, row("Gallery").selected)
                assertFalse(row("Locked").enabled)
                assertNull(row("Map").selected)
                row("Gallery").click!!.invoke(); frames(3)
                assertEquals(true, row("Gallery").selected)
                assertEquals(multiple, row("Lobby").selected)
                row("Map").click!!.invoke(); frames(3)
                assertEquals(1, maps); assertEquals(1, changes)
                assertEquals(if (multiple) listOf("lobby", "gallery") else listOf("gallery"), selected.value)
            }
        }
    }

    @Test fun mapActionIsInsidePickerAndDoesNotSelectOrRewriteQuery() {
        var maps = 0; var writes = 0; var selections = 0
        paparazzi.live(content = { KozmosMaterialTheme {
            KozmosRouteLocationField("From", null, "unmatched", emptyList(), { writes++ }, { selections++ }, {},
                onChooseMap = { maps++ }, status = KozmosRouteLocationStatus.Error)
        } }) {
            assertFalse(read().merged.any { "Select from the map" in it.texts })
            read().named("Open options").click!!.invoke(); frames(3)
            read().merged.single { "Select from the map" in it.texts && it.click != null }.click!!.invoke(); frames(3)
            assertEquals(1, maps); assertEquals(0, writes); assertEquals(0, selections)
            assertFalse(read().merged.any { "Select from the map" in it.texts })
        }
    }

    @Test fun forcedOpenReadOnlyPickerCannotSelect() {
        var selections=0
        val tree=paparazzi.readSemantics { KozmosMaterialTheme {
            com.kozmos.components.combobox.KozmosCombobox("", { _, _ -> selections++ }, "", {}, listOf(lobby),
                readOnly=true, expanded=true)
        } }
        val options=tree.merged.filter { "Lobby" in it.texts && it.click != null }
        assertTrue(options.isEmpty() || options.all { !it.enabled })
        assertEquals(0,selections)
    }

    @Test fun suggestionStatusIsShownOnceWhenCommandsRemainAvailable() {
        paparazzi.live(content = { KozmosMaterialTheme {
            KozmosRouteLocationField("From", null, "unmatched", emptyList(), {}, {}, {},
                currentPosition = lobby, status = KozmosRouteLocationStatus.Error)
        } }) {
            read().named("Open options").click!!.invoke(); frames(3)
            assertEquals(1, read().unmerged.count { it.texts == listOf("Locations are unavailable") })
            assertTrue(read().merged.any { "Current position" in it.texts })
        }
    }

    @Test fun hostFilteredFieldSelectsSynonymButLocalAndLoadingDoNot() {
        for ((mode, status) in listOf(KozmosRouteLocationFilterMode.Local to KozmosRouteLocationStatus.Ready,
            KozmosRouteLocationFilterMode.Host to KozmosRouteLocationStatus.Loading,
            KozmosRouteLocationFilterMode.Host to KozmosRouteLocationStatus.Ready)) {
            var selected: String? = null
            paparazzi.live(content = { KozmosMaterialTheme {
                KozmosRouteLocationField("From", null, "lift", listOf(KozmosListboxOption("e1", "Elevator", "Ground floor")), {}, { selected = it.value }, {}, filterMode = mode, status = status)
            } }) {
                read().named("Open options").click!!.invoke()
                frames(3)
                val options = read().merged.filter { "Elevator" in it.texts && it.click != null }
                if (mode == KozmosRouteLocationFilterMode.Host && status == KozmosRouteLocationStatus.Ready) {
                    assertEquals(1, options.size)
                    options.single().click!!.invoke()
                    assertEquals("e1", selected)
                } else { assertTrue(options.isEmpty()); assertNull(selected) }
            }
        }
    }

    @Test fun currentPositionRequiresUsableHostIdentityAndIgnoresSuggestionStatus() {
        for (position in listOf(null, lobby.copy(value = " "), lobby.copy(disabled = true), lobby)) {
            var selected: KozmosListboxOption? = null
            paparazzi.live(content = { KozmosMaterialTheme {
                KozmosRouteLocationField("From", null, "unmatched", emptyList(), {}, { selected = it }, {},
                    currentPosition = position, status = KozmosRouteLocationStatus.Loading)
            } }) {
                read().named("Open options").click!!.invoke(); frames(3)
                val actions = read().merged.filter { "Current position" in it.texts && it.click != null }
                if (position == lobby) {
                    assertEquals(1, actions.size)
                    actions.single().click!!.invoke(); frames(3)
                    assertSame(lobby, selected)
                    assertFalse(read().merged.any { "Current position" in it.texts })
                } else { assertTrue(actions.isEmpty()); assertNull(selected) }
            }
        }
    }

    @Test fun controlledActionClosesBeforeCallbackWithoutWritingLocationOrQuery() {
      for (replaceQuery in listOf(false, true)) {
        val expanded = mutableStateOf(true)
        val query = mutableStateOf("unmatched")
        val events = mutableListOf<String>()
        paparazzi.live(content = { KozmosMaterialTheme {
            com.kozmos.components.combobox.KozmosCombobox("kept", { _, _ -> events.add("value") }, query.value,
                { events.add("query") }, emptyList(), controlLabels = com.kozmos.components.combobox.KozmosComboboxLabels(),
                filterLocally = true, popupActions = listOf(KozmosPickerAction("map", "Map") {
                    if (replaceQuery) query.value = "Host draft"
                    events.add("map:${expanded.value}")
                }),
                expanded = expanded.value, onExpandedChange = { expanded.value = it; events.add("open:$it") })
        } }) {
            read().merged.single { "Map" in it.texts && it.click != null }.click!!.invoke(); frames(3)
            assertEquals(listOf("open:false", "map:false"), events)
            assertEquals(if (replaceQuery) "Host draft" else "unmatched", query.value)
            assertFalse(read().merged.any { "Map" in it.texts })
        }
      }
    }

    @Test fun actionsHaveStableUnambiguousIdentityAndRespectDisabledState() {
        val actions = listOf(KozmosPickerAction("dup", "First") {}, KozmosPickerAction("dup", "Second") {},
            KozmosPickerAction(" ", "Blank") {}, KozmosPickerAction("valid", "Unavailable", disabled = true) {})
        assertEquals(listOf("valid"), validPickerActions(actions).map { it.id })
        val tree = paparazzi.readSemantics { KozmosMaterialTheme {
            com.kozmos.components.listbox.KozmosListbox(options = emptyList(), actions = actions)
        } }
        assertFalse(tree.merged.single { "Unavailable" in it.texts && it.click != null }.enabled)
        assertFalse(tree.merged.any { "First" in it.texts || "Second" in it.texts || "Blank" in it.texts })
    }

    /** Every way to write one before it had an icon, and with it; the icon is decoration, and the row a button. */
    @Test fun anActionTakesAnIconAndIsAButtonNamedByItsLabel() {
        val icon = com.kozmos.components.icon.KozmosPointrIcons.MarkerPin01
        val byPosition = KozmosPickerAction("a", "Place", false, {})
        val trailing = KozmosPickerAction("b", "Room") {}
        assertEquals(listOf(null, null), listOf(byPosition.icon, trailing.icon))
        val tree = paparazzi.readSemantics { KozmosMaterialTheme {
            com.kozmos.components.listbox.KozmosListbox(options = emptyList(), actions = listOf(KozmosPickerAction("map", "Map", icon = icon) {}))
        } }
        val row = tree.merged.single { "Map" in it.texts && it.click != null }
        assertEquals(androidx.compose.ui.semantics.Role.Button, row.role)
        assertEquals("the icon says nothing", null, row.description)
    }

    @Test fun resolvedLocationShowsContextAndDelegatesClearWithoutExternalMapAction() {
        var clears = 0
        var maps = 0
        val tree = paparazzi.readSemantics { KozmosMaterialTheme {
            KozmosRouteLocationField("From", lobby, "unrelated draft", listOf(lobby), {}, {}, { clears++ },
                onChooseMap = { maps++ }, clearLabel = "Clear origin", mapLabel = "Choose on map")
        } }
        val words = tree.unmerged.flatMap { it.texts }
        assertTrue(words.contains(lobby.description))
        assertFalse(words.contains("unrelated draft"))
        val clear = tree.merged.single { (it.description == "Clear origin" || "Clear origin" in it.texts) && it.click != null }
        assertTrue("Selected endpoints use a visible text action, not another close icon", "Clear origin" in clear.texts)
        val label = tree.unmerged.single { it.texts == listOf("From") }
        val name = tree.unmerged.single { it.texts == listOf("Lobby") }
        assertEquals("Clear is in the label's row, as React's", (label.frame.top + label.frame.bottom) / 2f,
            (clear.frame.top + clear.frame.bottom) / 2f, 1f)
        assertTrue("and over the name", clear.frame.bottom < name.frame.bottom && label.frame.bottom < name.frame.top)
        clear.click!!.invoke()
        assertFalse(tree.merged.any { "Choose on map" in it.texts })
        assertEquals(1, clears)
        assertEquals(0, maps)
    }

    @Test fun loadingKeepsInputAvailableAndResolvedIdentityAbsent() {
        var selections = 0
        val tree = paparazzi.readSemantics { KozmosMaterialTheme {
            KozmosRouteLocationField("From", null, "Lobby", listOf(lobby), {}, { selections++ }, {},
                status = KozmosRouteLocationStatus.Loading, statusText = "Searching places")
        } }
        assertTrue(tree.named("From").enabled)
        assertTrue(tree.unmerged.flatMap { it.texts }.contains("Searching places"))
        assertEquals(0, selections)
    }

    @Test fun disabledResolvedLocationCannotClear() {
        val tree = paparazzi.readSemantics { KozmosMaterialTheme {
            KozmosRouteLocationField("From", lobby, "", emptyList(), {}, {}, {}, enabled = false)
        } }
        assertFalse(tree.merged.single { "Clear location" in it.texts && it.click != null }.enabled)
    }

    @Test fun changeAndCancelPreserveHostIdentityAndIndependentCallbacks() {
        for (direction in LayoutDirection.values()) for (scale in listOf(1f, 2f)) {
            val editing = mutableStateOf(false)
            val events = mutableListOf<String>()
            var density = 1f
            var host = Rect.Zero
            paparazzi.live(content = {
                density = LocalDensity.current.density
                CompositionLocalProvider(LocalDensity provides Density(density, scale), LocalLayoutDirection provides direction) {
                    KozmosMaterialTheme { Box(Modifier.width(320.dp).onGloballyPositioned { host = it.boundsInRoot() }) {
                        KozmosRouteLocationField("From", if (editing.value) null else lobby, "", listOf(lobby),
                            {}, { events.add("select") }, { events.add("clear") },
                            onEdit = { events.add("edit"); editing.value = true }, changeLabel = "Ändern",
                            onCancelEdit = { events.add("cancel"); editing.value = false }, cancelEditLabel = "Abbrechen")
                    } }
                }
            }) {
                val action = read().merged.single { "Ändern" in it.texts && it.click != null }
                assertEquals("Ändern From", action.description)
                // The Core Button: drawn at least 44dp, its 48dp target Material's (D7).
                assertTrue(action.frame.height >= 44f * density - 1f)
                assertTrue("$direction $scale: ${action.frame} must fit $host", action.frame.left >= host.left && action.frame.right <= host.right + 1f)
                action.click!!.invoke()
                frames(3)
                assertEquals(listOf("edit"), events)
                read().merged.single { "Abbrechen" in it.texts && it.click != null }.click!!.invoke()
                frames(3)
                assertEquals(listOf("edit", "cancel"), events)
                assertTrue(read().unmerged.flatMap { it.texts }.contains(lobby.description))
            }
        }
    }

    /** Where Clear search and Cancel take a press, the words of each and the field under them, in dp from the top of a field 340 wide, its words [scale] times as large. */
    private class Above(val clear: Rect, val cancel: Rect, val clearsWords: Rect, val cancelsWords: Rect, val field: Rect)

    private fun above(label: String, scale: Float, direction: LayoutDirection = LayoutDirection.Ltr, clear: String = "Clear search", cancel: String = "Cancel"): Above {
        var density = 1f
        val tree = paparazzi.readSemantics {
            density = LocalDensity.current.density
            CompositionLocalProvider(LocalDensity provides Density(density, scale), LocalLayoutDirection provides direction) {
                KozmosMaterialTheme { Box(Modifier.width(340.dp)) {
                    KozmosRouteLocationField(label, null, "gate", emptyList(), {}, {}, {}, onCancelEdit = {}, cancelEditLabel = cancel)
                } }
            }
        }
        fun dp(it: Rect) = Rect(it.left / density, it.top / density, it.right / density, it.bottom / density)
        fun pressed(words: String) = dp(tree.merged.single { words in it.texts && it.click != null }.frame)
        fun said(words: String) = dp(tree.unmerged.single { it.texts == listOf(words) && it.click == null }.frame)
        return Above(pressed(clear), pressed(cancel), said(clear), said(cancel), dp(tree.merged.single { it.setText != null }.frame))
    }

    /** As React's row wraps: the buttons go together under a label that leaves them no room, and never squeeze it into a column of words. */
    @Test fun buttonsWithNoRoomBesideTheLabelStandTogetherUnderIt() {
        for ((name, label, scale) in listOf(Triple("a long label", "Where do you start from today, and on which level?", 1f), Triple("twice the text size", "From", 2f)))
            for (direction in LayoutDirection.values()) with(above(label, scale, direction)) {
                val start = if (direction == LayoutDirection.Ltr) clear.left else 340f - clear.right
                assertEquals("$name, $direction: Clear is at the start", 0f, start, 1f)
                assertEquals("$name, $direction: Cancel is on Clear's line", clearsWords.center.y, cancelsWords.center.y, 1f)
                assertTrue("$name, $direction: under the label, on one line or two: $clearsWords", listOf(1, 2).any { kotlin.math.abs(clearsWords.top - (it * clearsWords.height + 8f)) <= 1f })
                assertEquals("$name, $direction: the field is 8 under their words", clearsWords.bottom + 8f, field.top, 1f)
                assertTrue("$name, $direction: neither reaches the field", clear.bottom <= field.top + 0.5f && cancel.bottom <= field.top + 0.5f)
            }
        with(above("From", 1f)) {
            assertEquals("with room, Cancel ends the label's row", 340f, cancel.right, 1f)
            assertTrue("and Clear is before it", clear.right <= cancel.left)
            assertEquals("and both are on the label's line", listOf(10f, 10f), listOf(clearsWords.center.y, cancelsWords.center.y))
        }
    }

    /** Two that do not fit on one line stand one under the other, each with a press of its own. */
    @Test fun twoLongButtonsStandOneUnderTheOtherAndKeepTheirOwnPress() {
        for (direction in LayoutDirection.values()) with(above("From", 2f, direction, cancel = "Go back to the place I had")) {
            assertTrue("$direction: Cancel is under Clear: $clearsWords, $cancelsWords", cancelsWords.top >= clearsWords.bottom)
            assertTrue("$direction: $clear and $cancel share no press", clear.bottom <= cancel.top + 0.5f)
            assertTrue("$direction: neither reaches the field", cancel.bottom <= field.top + 0.5f)
            assertTrue("$direction: both fit", listOf(clear, cancel).all { it.left >= -0.5f && it.right <= 340.5f })
        }
    }

    /** Decision 321: the label's row is as tall as the label, whatever stands in it, so nothing moves under a hand that types. */
    @Test fun theFieldStaysWhereItWasWhenTypingStarts() {
        for (direction in LayoutDirection.values()) for ((scale, cancels) in listOf(1f to false, 1f to true, 2f to false)) {
            val query = mutableStateOf("")
            val editing = mutableStateOf(false)
            var density = 1f
            paparazzi.live(content = {
                density = LocalDensity.current.density
                CompositionLocalProvider(LocalDensity provides Density(density, scale), LocalLayoutDirection provides direction) {
                    KozmosMaterialTheme { Box(Modifier.width(340.dp)) {
                        KozmosRouteLocationField("From", null, query.value, emptyList(), { query.value = it }, {}, {}, onCancelEdit = if (editing.value) ({}) else null)
                    } }
                }
            }) {
                fun field() = read().merged.single { it.setText != null }.frame
                val said = "$direction, words $scale times as large, cancel $cancels"
                val before = field()
                if (scale == 1f) assertEquals("$said: 8 under the label", 28f * density, before.top, 1f)
                editing.value = cancels
                read().merged.single { it.setText != null }.setText!!.invoke("g")
                frames(3)
                assertEquals("$said: what is typed", "g", query.value)
                assertEquals("$said: the buttons are there", if (cancels) 2 else 1, read().merged.count { it.click != null && it.texts.any { words -> words.startsWith("C") } })
                assertEquals("$said: the field", before, field())
            }
        }
    }

    /**
     * 44, where the row is 20: it ends at the field and reaches further up.
     * Pressed one dp inside and outside of its top and its foot, by a pointer
     * and by a finger, whose press Compose widens to 48 unless it is told not to.
     */
    @Test fun clearSearchAndCancelTakeAPressIn44ThatNeverReachesTheField() {
        for (how in Press.values()) for (button in listOf("Clear search", "Cancel")) {
            val pressed = mutableListOf<String>()
            var density = 1f
            paparazzi.live(content = {
                density = LocalDensity.current.density
                KozmosMaterialTheme { CompositionLocalProvider(LocalIndication provides UnpaintedIndication) { Box(Modifier.padding(top = 80.dp).width(340.dp)) {
                    KozmosRouteLocationField("From", null, "gate", emptyList(), {}, {}, { pressed += "Clear search" }, onCancelEdit = { pressed += "Cancel" })
                } } }
            }) {
                val field = read().merged.single { it.setText != null }.frame
                val target = read().merged.single { button in it.texts && it.click != null }.frame
                assertTrue("$button is ${target.width / density} wide", target.width >= 48f * density - 1f)
                suspend fun answers(over: Float): List<String> {
                    pressed.clear()
                    press(Offset(target.center.x, field.top - over * density), how)
                    return pressed.toList()
                }
                val answered = listOf(-1f, 1f, 22f, 43f, 45f).associateWith { answers(it) }
                assertEquals("$button, $how: what answers so far over the field's edge", answered.mapValues { (over, _) -> if (over in 0f..44f) listOf(button) else emptyList() }, answered)
            }
        }
    }

    /** What stands 16 over a field keeps all of its own press: a setup's close over From, and From's own button over To. */
    @Test fun theirPressReachesOverNothingInARoutesSetup() {
        for (how in Press.values()) {
            val pressed = mutableListOf<String>()
            var density = 1f
            paparazzi.live(content = {
                density = LocalDensity.current.density
                KozmosMaterialTheme { CompositionLocalProvider(LocalIndication provides UnpaintedIndication) { Box(Modifier.width(340.dp)) {
                    KozmosRouteSetupPanel(true, {}, { pressed += "close" }, presentation = KozmosRoutePresentation.Standalone) {
                        KozmosRouteLocationField("From", null, "gate", emptyList(), {}, {}, { pressed += "Clear From" })
                        KozmosRouteLocationField("To", null, "gate", emptyList(), {}, {}, { pressed += "Clear To" })
                    }
                } } }
            }) {
                val tree = read()
                val close = tree.merged.single { it.description == "Close route setup" && it.click != null }.frame
                // As it is drawn, 44 about its middle: one dp inside its foot, between its round corners.
                press(Offset(close.center.x, close.center.y + 21f * density), how)
                assertEquals("$how: the foot of the close", listOf("close"), pressed)
                pressed.clear()
                val from = tree.merged.filter { it.setText != null }.minBy { it.frame.top }.frame
                val clears = tree.merged.filter { it.click != null && "Clear search" in it.texts }.maxBy { it.frame.top }.frame
                press(Offset(clears.center.x, clears.bottom - density), how)
                assertEquals("$how: To's own", listOf("Clear To"), pressed)
                pressed.clear()
                // Last: it opens From's list, in the page, which moves To down.
                press(Offset(clears.center.x, from.bottom - density), how)
                assertEquals("$how: the foot of the field over To", emptyList<String>(), pressed)
                frames(3)
                assertTrue("$how: From's list is open", read().merged.any { it.description == "Close options" })
            }
        }
    }

    /** Decision 322, the web's words: what is typed is a search, and what is chosen a location. */
    @Test fun whatIsTypedIsClearedAsASearchAndAChosenPlaceAsALocation() {
        fun said(location: KozmosListboxOption?) = paparazzi.readSemantics { KozmosMaterialTheme {
            KozmosRouteLocationField("From", location, "gate", emptyList(), {}, {}, {})
        } }.merged.filter { it.click != null }.flatMap { it.texts }.filter { it.startsWith("Clear") }
        assertEquals(listOf("Clear search"), said(null))
        assertEquals(listOf("Clear location"), said(lobby))
    }

    /** Each of the two in a product's own words, by name and, for a call that passes all of them, last. */
    @Test fun aProductNamesTheTwoClearsApart() {
        fun said(location: KozmosListboxOption?) = paparazzi.readSemantics { KozmosMaterialTheme {
            KozmosRouteLocationField("Von", location, "gate", emptyList(), {}, {}, {}, clearLabel = "Ort löschen", clearSearchLabel = "Suche leeren")
        } }.merged.filter { it.click != null }.flatMap { it.texts }
        assertTrue(said(null).let { "Suche leeren" in it && "Ort löschen" !in it })
        assertTrue(said(lobby).let { "Ort löschen" in it && "Suche leeren" !in it })
        paparazzi.readSemantics { KozmosMaterialTheme {
            KozmosRouteLocationField("From", null, "gate", emptyList(), {}, {}, {}, Modifier, null, KozmosRouteLocationStatus.Idle, null, "Search", "Clear location",
                "Open", "Close", "Map", "None", true, KozmosRouteLocationFilterMode.Local, null, "Change", null, "Cancel", null, "Here")
        } }
    }

    /** Change takes half of the box at most, as React's, so a long word for it leaves the place its half. */
    @Test fun aLongChangeWrapsInHalfTheBox() {
        var density = 1f
        val tree = paparazzi.readSemantics {
            density = LocalDensity.current.density
            CompositionLocalProvider(LocalDensity provides Density(density, 2f)) { KozmosMaterialTheme { Box(Modifier.width(320.dp)) {
                KozmosRouteLocationField("From", lobby, "", emptyList(), {}, {}, {}, onEdit = {}, changeLabel = "Choose another place to start")
            } } }
        }
        val change = tree.merged.single { it.description == "Choose another place to start From" && it.click != null }.frame
        assertTrue("${change.width / density} wide", change.width / density <= (320f - 26f - 12f) / 2 + 1f)
    }

    @Test fun disabledChangeAndCancelAreNotAvailableActions() {
        for (selected in listOf(true, false)) {
            val tree = paparazzi.readSemantics { KozmosMaterialTheme {
                KozmosRouteLocationField("From", if (selected) lobby else null, "", emptyList(), {}, {}, {},
                    enabled = false, onEdit = {}, onCancelEdit = {})
            } }
            val label = if (selected) "Change" else "Cancel"
            assertFalse(tree.merged.single { label in it.texts && it.click != null }.enabled)
        }
    }
}
