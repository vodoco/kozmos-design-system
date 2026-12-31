package com.kozmos.components.fieldwrapper

import android.view.View
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.semantics.LiveRegionMode
import com.kozmos.components.LiveSemantics
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.combobox.KozmosComboboxLabels
import com.kozmos.components.combobox.KozmosComboboxPopupLayout
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.listbox.KozmosPickerAction
import com.kozmos.components.live
import com.kozmos.components.multiselect.KozmosMultiSelect
import com.kozmos.components.routelocationfield.KozmosRouteLocationField
import com.kozmos.components.routelocationfield.KozmosRouteLocationStatus
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * GAP-224: that typing leaves nothing is said, once and politely, in a live
 * region that is on the page before its words are: one that comes with them is
 * not heard.
 */
class KozmosFieldSaysTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private var typed by mutableStateOf("")
    private val gates = listOf(KozmosListboxOption("a", "Gate A"), KozmosListboxOption("b", "Gate B"))

    private val fields: Map<String, @Composable () -> Unit> = mapOf(
        "Combobox" to { KozmosCombobox("", { _, _ -> }, typed, { typed = it }, gates, label = "Gate", emptyText = Empty) },
        "Combobox, over the page" to {
            KozmosCombobox("", { _, _ -> }, typed, { typed = it }, gates, label = "Gate", emptyText = Empty, popupLayout = KozmosComboboxPopupLayout.Overlay)
        },
        "Combobox, with a command" to {
            KozmosCombobox(
                "", { _, _ -> }, typed, { typed = it }, gates, label = "Gate", emptyText = Empty,
                controlLabels = KozmosComboboxLabels(), filterLocally = true, popupActions = listOf(KozmosPickerAction("add", "Add a gate") {})
            )
        },
        "MultiSelect" to { KozmosMultiSelect(emptyList(), {}, typed, { typed = it }, gates, label = "Gates", emptyText = Empty) },
        "MultiSelect, with a limit" to {
            KozmosMultiSelect(emptyList(), {}, typed, { typed = it }, gates, label = "Gates", emptyText = Empty, maxSelected = 2)
        },
        "RouteLocationField" to { KozmosRouteLocationField("From", null, typed, gates, { typed = it }, {}, {}, emptyText = Empty) }
    )

    private fun LiveSemantics.regions() = read().unmerged.filter { it.liveRegion != null }

    @Test fun thatTypingLeavesNothingIsSaidOnce() {
        for ((name, field) in fields) {
            typed = ""
            paparazzi.live(durationMillis = 6000, content = { KozmosMaterialTheme { field() } }) {
                frames(2)
                val there = regions()
                assertTrue("$name: a region from the start, that says nothing", there.isNotEmpty() && there.all { it.description == null })
                suspend fun type(words: String): List<String> {
                    val heard = mutableListOf<String?>(regions().mapNotNull { it.description }.singleOrNull())
                    read().merged.single { it.setText != null }.setText!!(words)
                    repeat(4) {
                        frames(1)
                        val now = regions().mapNotNull { it.description }.singleOrNull()
                        if (now != heard.last()) heard += now
                    }
                    return heard.drop(1).filterNotNull()
                }
                assertEquals("$name: something is left", emptyList<String>(), type("Gat"))
                assertEquals("$name: nothing is", listOf(Empty), type("Gatz"))
                val saying = regions().single { it.description != null }
                assertEquals("$name: politely", LiveRegionMode.Polite, saying.liveRegion)
                assertTrue("$name: the region that was there", saying.id in there.map { it.id })
                assertEquals("$name: not again for each letter", emptyList<String>(), type("Gatzz"))
                assertEquals("$name: something is again", emptyList<String>(), type("Gate"))
                assertEquals("$name: and nothing is again", listOf(Empty), type("Gate z"))
                // TalkBack is told of it: a node wholly under another is left out.
                val told = view.accessibilityNodeProvider.createAccessibilityNodeInfo(saying.id)
                assertEquals("$name: to TalkBack", Empty to View.ACCESSIBILITY_LIVE_REGION_POLITE, told?.contentDescription to told?.liveRegion)
            }
        }
    }

    /** As the web's status: words under the field are its own, and a route's request says how it ended there. */
    @Test fun wordsTheFieldShowsUnderItAreNotSaidForItsList() {
        val shown: Map<String, @Composable () -> Unit> = mapOf(
            "Combobox" to { KozmosCombobox("", { _, _ -> }, typed, { typed = it }, gates, label = "Gate", emptyText = Empty, helperText = Empty) },
            "RouteLocationField" to {
                KozmosRouteLocationField("From", null, typed, gates, { typed = it }, {}, {}, emptyText = Empty, status = KozmosRouteLocationStatus.Empty)
            }
        )
        for ((name, field) in shown) {
            typed = ""
            paparazzi.live(content = { KozmosMaterialTheme { field() } }) {
                frames(2)
                read().merged.single { it.setText != null }.setText!!("Gatz")
                repeat(4) {
                    frames(1)
                    assertEquals(name, listOf<String?>(null), regions().map { it.description })
                }
                assertTrue("$name: they are under it", read().merged.any { Empty in it.texts })
            }
        }
    }

    private companion object {
        const val Empty = "Nothing by that name"
    }
}
