package com.kozmos.components.tree

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.kozmos.components.ReadNode
import com.kozmos.components.live
import com.kozmos.components.looks.compositionsIn
import com.kozmos.components.menu.KozmosMenuContent
import com.kozmos.components.menu.KozmosMenuItem
import com.kozmos.components.readSemantics
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.readSettledSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.treeselect.KozmosTreeSelect
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** GAP-644: what TalkBack says of a tree's rows, in the app's own words. */
class KozmosTreeStateLabelsTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val german = KozmosTreeStateLabels(
        checked = "Markiert", unchecked = "Nicht markiert", mixed = "Teilweise markiert", checkDisabled = "Nicht änderbar",
        expanded = "Geöffnet", collapsed = "Geschlossen", expand = "Öffnen", collapse = "Schließen", selected = "Ausgewählt", showMenu = "Menü anzeigen"
    )
    private val clients = listOf(
        KozmosTreeNode("acme", "Acme", listOf(KozmosTreeNode("hq", "HQ"), KozmosTreeNode("lab", "Lab"))),
        KozmosTreeNode("globex", "Globex", listOf(KozmosTreeNode("east", "East"))),
        KozmosTreeNode("initech", "Initech", listOf(KozmosTreeNode("west", "West")), checkDisabled = true)
    )

    @Composable private fun Page(content: @Composable () -> Unit) = KozmosMaterialTheme { Box { Box(Modifier.size(300.dp, 500.dp)) { content() } } }

    /** Each row's name, its state and the name of its action. */
    private fun List<ReadNode>.said() = filter { it.placed && it.focused != null && it.texts.isNotEmpty() }.map { listOfNotNull(it.texts.first(), it.stateDescription, it.disclosureLabel).joinToString(" | ") }

    @Test fun aCheckableTreeSaysItsChecksInTheAppsWords() {
        fun tree(rule: KozmosTreeCheckRule, checked: Set<String>, open: Set<String>) = paparazzi.readSemantics {
            Page { KozmosTree(clients, checkable = true, checkRule = rule, selectedIds = checked, onSelectedIdsChange = { }, expandedIds = open, stateLabels = german) }
        }.merged.said()
        assertEquals(
            listOf("Acme | Teilweise markiert, Geöffnet | Schließen", "HQ | Markiert", "Lab | Nicht markiert", "Globex | Nicht markiert, Geschlossen | Öffnen", "Initech | Nicht markiert, Nicht änderbar, Geschlossen | Öffnen"),
            tree(KozmosTreeCheckRule.Independent, setOf("hq"), setOf("acme"))
        )
        assertEquals("Globex | Markiert, Geschlossen | Öffnen", tree(KozmosTreeCheckRule.Exclusive, setOf("globex"), emptySet())[1])
    }

    @Test fun aSelectedRowSaysSoInThem() {
        for ((chosen, said) in listOf(
            "acme" to listOf("Acme | Ausgewählt, Geöffnet | Schließen", "HQ", "Lab", "Globex | Geschlossen | Öffnen", "Initech | Geschlossen | Öffnen"),
            "hq" to listOf("Acme | Geöffnet | Schließen", "HQ | Ausgewählt", "Lab", "Globex | Geschlossen | Öffnen", "Initech | Geschlossen | Öffnen")
        )) assertEquals(said, paparazzi.readSemantics { Page { KozmosTree(clients, selectedIds = setOf(chosen), onSelectedIdsChange = { }, expandedIds = setOf("acme"), stateLabels = german) } }.merged.said())
    }

    @Test fun anItemOfItsOwnSaysThemToo() = assertEquals(
        listOf("Acme | Teilweise markiert, Geöffnet | Schließen", "HQ", "Lab"),
        paparazzi.readSemantics { Page { Column { KozmosTreeItem(clients[0], 0, checked = false, mixed = true, expandedIds = setOf("acme"), stateLabels = german) } } }.merged.said()
    )

    @OptIn(ExperimentalMaterial3Api::class)
    @Test fun aTreeSelectsListSaysThem() = paparazzi.live(content = { Page { KozmosTreeSelect(clients, "acme", { _, _ -> }, label = "Client", expanded = true, stateLabels = german) } }) {
        frames(20)
        val list = compositionsIn(view.rootView).single { it !== view }
        assertEquals(listOf("Acme | Ausgewählt, Geschlossen | Öffnen", "Globex | Geschlossen | Öffnen", "Initech | Geschlossen | Öffnen"), readSemanticsOf(list).merged.said())
    }

    /** A row's long press, and the tree's own while no row offers one: every row of it is off. */
    @Test fun aMenusLongPressIsNamedInThem() {
        fun named(nodes: List<KozmosTreeNode>, labels: KozmosTreeStateLabels?): List<String> {
            val menu: (KozmosTreeNode) -> KozmosMenuContent = { KozmosMenuContent(items = listOf(KozmosMenuItem("Umbenennen"))) }
            return paparazzi.readSettledSemantics {
                Page { if (labels == null) KozmosTree(nodes, contextMenu = menu) else KozmosTree(nodes, contextMenu = menu, stateLabels = labels) }
            }.merged.mapNotNull { it.longClickLabel }
        }
        val off = clients.map { it.copy(disabled = true) }
        assertEquals("each row", List(3) { "Menü anzeigen" }, named(clients, german))
        assertEquals("the tree", listOf("Menü anzeigen"), named(off, german))
        assertEquals("words that leave it out", List(3) { "Show menu" }, named(clients, KozmosTreeStateLabels(selected = "Ausgewählt")))
        assertEquals("no words given", List(3) { "Show menu" }, named(clients, null))
        assertEquals("no words given, the tree", listOf("Show menu"), named(off, null))
    }

    /** What every tree that gives none said, and says. */
    @Test fun withoutThemATreeSaysWhatItDid() = assertEquals(
        listOf("Acme | Partially checked, Expanded", "HQ", "Lab", "Globex | Not checked, Collapsed", "Initech | Not checked, Disabled, Collapsed"),
        paparazzi.readSemantics { Page { KozmosTree(clients, checkable = true, checkRule = KozmosTreeCheckRule.Independent, selectedIds = setOf("hq"), onSelectedIdsChange = { }, expandedIds = setOf("acme")) } }.merged.said()
    )
}
