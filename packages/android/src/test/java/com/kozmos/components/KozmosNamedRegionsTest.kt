package com.kozmos.components

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.kozmos.components.button.KozmosButton
import com.kozmos.contracts.KozmosDirectionKind
import com.kozmos.components.mapcontrolsgroup.KozmosMapControlsGroup
import com.kozmos.components.manoeuvrecard.KozmosManoeuvreCard
import com.kozmos.components.mapview.KozmosMapView
import com.kozmos.components.navbar.KozmosNavbar
import com.kozmos.components.pagination.KozmosPagination
import com.kozmos.components.pagination.KozmosPaginationLink
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanel
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.toast.KozmosToastStore
import com.kozmos.components.toast.KozmosToaster
import com.kozmos.components.toast.toast
import com.kozmos.components.tree.KozmosTree
import com.kozmos.components.tree.KozmosTreeNode
import com.kozmos.contracts.KozmosPOIAction
import com.kozmos.contracts.KozmosPOIPresentation
import kotlin.time.Duration
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test

/**
 * Decision 271 (the owner's ruling of 20 Dec 2026, GAP-472): each part names
 * the region or group React names, by React's default words: Navbar's
 * navigation "Main navigation", MapControlsGroup "Map controls", MapView
 * "Map", ManoeuvreCard's open itinerary "Itinerary", POIDetailPanel's action
 * strip "Place actions", Pagination "pagination", Tree "Tree" and the
 * Toaster's toasts "Notifications". Each is one traversal group whose
 * description is the name, and what it holds stays a node of its own, with
 * its own action: what TalkBack is given. Compose 1.6 sets no container
 * title, so this is all a group can carry here.
 */
class KozmosNamedRegionsTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    @Before fun emptyTheQueue() = KozmosToastStore.reset()

    private fun read(content: @Composable () -> Unit) =
        paparazzi.readSemantics { KozmosMaterialTheme { Box(Modifier.size(400.dp, 700.dp)) { content() } } }

    /** [tree]'s one node named [name] is a group, no control, and holds [child], a node of its own. */
    private fun assertRegion(tree: ReadSemantics, name: String, child: String) {
        val region = tree.named(name)
        assertTrue("$name is no traversal group", region.traversalGroup)
        assertNull("$name is a control, not a group", region.click)
        assertTrue("$name took its children's words: ${region.texts}", child !in region.texts)
        val inner = tree.merged.filter { it.words == child }
        assertEquals("$name's \"$child\" is not one node of its own: ${tree.merged.mapNotNull { it.words }}", 1, inner.size)
        assertTrue("$name's \"$child\" is not inside it", region.frame.contains(inner.single().frame.center))
    }

    @Test fun theNavigationIsNamedMainNavigation() {
        assertRegion(
            read { KozmosNavbar(logo = { Text("Kozmos") }, navigation = { KozmosButton(onClick = {}) { Text("Maps") } }) },
            "Main navigation", "Maps"
        )
        val translated = read {
            KozmosNavbar(navigationAlign = com.kozmos.components.navbar.KozmosNavbarNavigationAlign.Start, navigationLabel = "Navigation principale", navigation = { KozmosButton(onClick = {}) { Text("Cartes") } })
        }
        assertRegion(translated, "Navigation principale", "Cartes")
        val none = read { KozmosNavbar(logo = { Text("Kozmos") }) }
        assertTrue("a bar with no navigation names an empty group", none.merged.none { it.description == "Main navigation" })
    }

    /** A bar that leaves its navigation centred, as most do, still takes its name. */
    @Test fun theCentredNavigationTakesTheCallersName() =
        assertRegion(
            read { KozmosNavbar(navigationLabel = "Sections", navigation = { KozmosButton(onClick = {}) { Text("Maps") } }) },
            "Sections", "Maps"
        )

    @Test fun theMapControlsAreNamedMapControls() =
        assertRegion(read { KozmosMapControlsGroup(onZoomIn = {}) }, "Map controls", "Zoom in")

    @Test fun theMapIsNamedMap() =
        assertRegion(read { KozmosMapView(Modifier.size(300.dp)) { KozmosButton(onClick = {}) { Text("Floor 1") } } }, "Map", "Floor 1")

    @Test fun theOpenItineraryIsNamedItinerary() {
        assertRegion(
            read {
                KozmosManoeuvreCard(type = KozmosDirectionKind.Right, instruction = "Turn right", expanded = true, onToggle = {}) {
                    KozmosButton(onClick = {}) { Text("Step one") }
                }
            },
            "Itinerary", "Step one"
        )
    }

    @Test fun thePlaceActionsAreNamedPlaceActions() {
        val poi = KozmosPOIPresentation(id = "cafe", name = "Café", floorId = "1", floorLabel = "Level 1", actions = listOf(KozmosPOIAction.Navigate))
        assertRegion(
            read { KozmosPOIDetailPanel(poi = poi, actionLabels = mapOf(KozmosPOIAction.Navigate to "Go"), onAction = { _, _ -> }) },
            "Place actions", "Go"
        )
    }

    @Test fun thePagesAreNamedPagination() =
        assertRegion(read { KozmosPagination { KozmosPaginationLink(text = "1", onClick = {}) } }, "pagination", "1")

    @Test fun theTreeIsNamedTree() =
        assertRegion(read { KozmosTree(listOf(KozmosTreeNode("atrium", "Atrium"))) }, "Tree", "Atrium")

    @Test fun theToastsAreNamedNotificationsWhileTheyHoldOne() {
        var empty: ReadSemantics? = null
        var holding: ReadSemantics? = null
        paparazzi.live(content = { KozmosMaterialTheme { Box(Modifier.size(400.dp, 700.dp)) { KozmosToaster() } } }) {
            frames(2)
            empty = read()
            toast("Route copied", duration = Duration.INFINITE)
            frames(15)
            holding = read()
        }
        assertTrue("an empty toaster names a group", checkNotNull(empty).merged.none { it.description == "Notifications" })
        val region = checkNotNull(holding).named("Notifications")
        assertTrue("the toasts' region is no traversal group", region.traversalGroup)
        assertEquals("the toast is not a node of its own", 1, holding!!.merged.count { "Route copied" in it.texts })
    }
}
