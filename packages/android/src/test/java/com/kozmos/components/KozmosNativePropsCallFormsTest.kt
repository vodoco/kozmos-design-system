package com.kozmos.components

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import com.kozmos.components.adaptivemapshell.KozmosAdaptiveMapShell
import com.kozmos.components.bottomsheet.KozmosBottomSheet
import com.kozmos.components.dialog.KozmosDialog
import com.kozmos.components.dialog.KozmosDialogSize
import com.kozmos.components.directionstep.DirectionType
import com.kozmos.components.manoeuvrecard.KozmosManoeuvreCard
import com.kozmos.components.mapcontrolsgroup.KozmosMapControlsGroup
import com.kozmos.components.mapview.KozmosMapView
import com.kozmos.components.mapview.KozmosMapViewVariant
import com.kozmos.components.navbar.KozmosNavbar
import com.kozmos.components.navbar.KozmosNavbarNavigationAlign
import com.kozmos.components.pagination.KozmosPagination
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanel
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanelPresentation
import com.kozmos.components.popover.KozmosPopover
import com.kozmos.components.toast.KozmosToaster
import com.kozmos.contracts.KozmosPOIDetailsPresentation
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.components.adaptivemapshell.KozmosDefaultPanelDetents
import com.kozmos.components.adaptivemapshell.KozmosMapPanelPlacement
import com.kozmos.components.drawer.DrawerHeader
import com.kozmos.components.drawer.KozmosDrawer
import com.kozmos.components.drawer.KozmosDrawerContent
import com.kozmos.components.drawer.KozmosDrawerPlacement
import com.kozmos.components.drawer.KozmosDrawerSide
import com.kozmos.components.input.KozmosInput
import com.kozmos.components.input.KozmosInputAction
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.tree.KozmosTree
import com.kozmos.components.tree.KozmosTreeDensity
import com.kozmos.components.tree.KozmosTreeItem
import com.kozmos.components.tree.KozmosTreeNode
import com.kozmos.contracts.KozmosMapCollisionInsets
import com.kozmos.contracts.KozmosMapReadiness
import org.junit.Test

/**
 * Every call Drawer, Tree, Input and AdaptiveMapShell took before decision
 * 134's native parameters (GAP-198, 201, 154, 123), and Drawer before its
 * `closeLabel` (GAP-372), by position, by name and with a trailing lambda,
 * beside the new ones. Nothing here runs: the target
 * fails to compile when a new parameter breaks an old call, as it did when
 * `placement` sat before the Drawer's lambdas and the shell's slots before
 * its detent callback. And the calls before decision 271's names and
 * decision 273's `dismissible` (20 Dec 2026), beside the new ones.
 */
@Suppress("unused")
class KozmosNativePropsCallFormsTest {
    @Test fun theFormsCompile() = Unit

    @Composable
    private fun DrawerForms() {
        KozmosDrawer(true, {}, Modifier, KozmosDrawerSide.Right, true, { Text("Drawer") }) { Text("Page") }
        KozmosDrawer(true, {}, Modifier, KozmosDrawerSide.Right, true, { Text("Drawer") }, { Text("Page") })
        KozmosDrawer(true, {}, drawerContent = { Text("Drawer") }) { Text("Page") }
        KozmosDrawer(true, {}, "Title", Modifier, null, null, KozmosDrawerSide.Left, true) { Text("Page") }
        KozmosDrawer(true, {}, "Title", Modifier, null, null, KozmosDrawerSide.Left, true, { Text("Page") })
        KozmosDrawer(true, {}, "Title") { Text("Page") }
        KozmosDrawer(true, {}, KozmosDrawerContent("Title"), Modifier) { Text("Page") }
        KozmosDrawer(true, {}, KozmosDrawerContent("Title", null, null, KozmosDrawerSide.Right, true))
        // The new ones.
        KozmosDrawer(true, {}, placement = KozmosDrawerPlacement.Inline, label = "Panel", drawerContent = { Text("D") }) { Text("Page") }
        KozmosDrawer(true, {}, "Title", placement = KozmosDrawerPlacement.Inline) { Text("Page") }
        KozmosDrawer(true, {}, KozmosDrawerContent("Title", placement = KozmosDrawerPlacement.Inline))
        // Before closeLabel (GAP-372), by position, and with it.
        KozmosDrawer(true, {}, Modifier, KozmosDrawerSide.Right, true, KozmosDrawerPlacement.Inline, "Panel", { Text("D") }) { Text("Page") }
        KozmosDrawer(true, {}, Modifier, KozmosDrawerSide.Right, true, KozmosDrawerPlacement.Inline, "Panel", { Text("D") }, { Text("Page") })
        KozmosDrawer(true, {}, "Title", Modifier, null, null, KozmosDrawerSide.Left, true, KozmosDrawerPlacement.Fixed) { Text("Page") }
        KozmosDrawer(true, {}, "Title", Modifier, null, null, KozmosDrawerSide.Left, true, KozmosDrawerPlacement.Fixed, { Text("Page") })
        KozmosDrawer(true, {}, KozmosDrawerContent("Title", null, null, KozmosDrawerSide.Right, true, KozmosDrawerPlacement.Fixed))
        KozmosDrawer(true, {}, label = "Panel", closeLabel = "Fermer", drawerContent = { Text("D") }) { Text("Page") }
        KozmosDrawer(true, {}, Modifier, KozmosDrawerSide.Right, true, KozmosDrawerPlacement.Inline, "Panel", "Fermer", { Text("D") }) { Text("Page") }
        KozmosDrawer(true, {}, "Title", closeLabel = "Fermer") { Text("Page") }
        KozmosDrawer(true, {}, "Title", Modifier, null, null, KozmosDrawerSide.Left, true, KozmosDrawerPlacement.Fixed, "Fermer") { Text("Page") }
        KozmosDrawer(true, {}, KozmosDrawerContent("Title", closeLabel = "Fermer"))
        DrawerHeader("Title", null, true, {})
        DrawerHeader("Title", closeLabel = "Fermer", onDismissRequest = {})
    }

    @Composable
    private fun DismissibleForms() {
        // Before `dismissible` (decision 273), by position and with a trailing lambda.
        KozmosDialog({}, Modifier, KozmosDialogSize.Default) { Text("Body") }
        KozmosDialog({}, Modifier, KozmosDialogSize.Default, { Text("Body") })
        KozmosDialog({}, "Title", Modifier, null, null, null, null, true, null, null, KozmosDialogSize.Default, null, "Close")
        KozmosPopover(true, {}, Modifier) { Text("Body") }
        KozmosPopover(true, {}, Modifier, { Text("Body") })
        KozmosBottomSheet({}, Modifier) { Text("Body") }
        KozmosBottomSheet({}, Modifier, { Text("Body") })
        KozmosDrawer(true, {}, Modifier, KozmosDrawerSide.Right, true, KozmosDrawerPlacement.Fixed, "Panel", "Close", { Text("D") }, { Text("Page") })
        KozmosDrawer(true, {}, "Title", Modifier, null, null, KozmosDrawerSide.Left, true, KozmosDrawerPlacement.Fixed, "Close", { Text("Page") })
        // The new ones.
        KozmosDialog({}, dismissible = false) { Text("Body") }
        KozmosDialog({}, Modifier, KozmosDialogSize.Default, false) { Text("Body") }
        KozmosDialog({}, "Title", dismissible = false)
        KozmosPopover(true, {}, dismissible = false) { Text("Body") }
        KozmosPopover(true, {}, "Title", dismissible = false)
        KozmosBottomSheet({}, dismissible = false) { Text("Body") }
        KozmosDrawer(true, {}, dismissible = false, drawerContent = { Text("D") }) { Text("Page") }
        KozmosDrawer(true, {}, "Title", dismissible = false) { Text("Page") }
        KozmosDrawer(true, {}, KozmosDrawerContent("Title", dismissible = false))
    }

    @Composable
    private fun RegionNameForms() {
        val poi = KozmosPOIPresentation(id = "cafe", name = "Cafe", floorId = "1", floorLabel = "Level 1")
        // Before decision 271's names, by position, the content inside the parentheses.
        KozmosMapView(Modifier, KozmosMapViewVariant.Framed, { Text("Map") })
        KozmosMapView(Modifier, KozmosMapViewVariant.Fill) { Text("Map") }
        KozmosPagination(Modifier, { Text("1") })
        KozmosPagination(Modifier) { Text("1") }
        KozmosNavbar(Modifier, true, KozmosNavbarNavigationAlign.Start, { Text("Logo") })
        KozmosManoeuvreCard(
            DirectionType.Left, "Turn left", true, {}, Modifier, null, "Show", "Hide", "Now",
            androidx.compose.ui.unit.Dp(320f), null, null, { Text("Step") }
        )
        KozmosPOIDetailPanel(
            poi, emptyMap(), { _, _ -> }, Modifier, emptyMap(), null, "Close", null, { a, b -> "$a/$b" },
            "Access", "Services", KozmosPOIDetailPanelPresentation.Inline, KozmosPOIDetailsPresentation(),
            emptyMap(), null, "More", "Less", "Tags", "Loading", emptyMap(), null, { Text("More") }
        )
        KozmosToaster(Modifier, "", kotlin.time.Duration.INFINITE, 3, "Dismiss")
        KozmosMapControlsGroup(Modifier, 0f, {}, {})
        // The new ones.
        KozmosMapView(mapLabel = "Carte") { Text("Map") }
        KozmosPagination(label = "Pages") { Text("1") }
        KozmosNavbar(navigationAlign = KozmosNavbarNavigationAlign.Center, navigationLabel = "Navigation principale", navigation = { Text("Maps") })
        KozmosManoeuvreCard(DirectionType.Left, "Turn left", true, {}, itineraryLabel = "Trajet") { Text("Step") }
        KozmosPOIDetailPanel(poi, emptyMap(), { _, _ -> }, actionsLabel = "Actions du lieu")
        KozmosToaster(label = "Notifications")
        KozmosMapControlsGroup(label = "Commandes de la carte")
        KozmosTree(listOf(KozmosTreeNode("a", "A")), label = "Arbre")
    }

    @Composable
    private fun TreeForms() {
        val data = listOf(KozmosTreeNode("a", "A"))
        KozmosTree(data, Modifier, KozmosTreeDensity.Compact)
        KozmosTree(data)
        KozmosTreeItem(data[0], 0, KozmosTreeDensity.Default)
        KozmosTreeItem(data[0], 0)
        // The new ones.
        KozmosTree(data, Modifier, KozmosTreeDensity.Default, true, androidx.compose.ui.unit.Dp(16f))
        KozmosTreeItem(data[0], 0, divided = true)
    }

    @Composable
    private fun InputForms() {
        KozmosInput("v", {}, "Placeholder", Modifier, true, false, "Label", KozmosInputStatus.Default, false, null, null)
        KozmosInput(value = "v", onValueChange = {})
        // The new ones.
        KozmosInput("v", {}, "P", Modifier, true, true, "L", KozmosInputStatus.Default, false, null, null, KozmosInputAction.Copy())
        KozmosInput(value = "v", onValueChange = {}, action = KozmosInputAction.Toggle("Featured", Icons.Default.Star, false) {})
    }

    @Composable
    private fun ShellForms() {
        KozmosAdaptiveMapShell(
            {}, Modifier, "Map", KozmosMapReadiness.Ready, null, null, null, null, null, "Details",
            KozmosMapPanelPlacement.End, KozmosMapCollisionInsets.Zero, null, KozmosSurfaceStyle.Solid,
            KozmosDefaultPanelDetents, null, null, null, false, null, "Map controls", "Map corner controls", { _ -> }
        )
        KozmosAdaptiveMapShell(
            {}, Modifier, "Map", KozmosMapReadiness.Ready, null, null, null, null, null, "Details",
            KozmosMapPanelPlacement.End, KozmosMapCollisionInsets.Zero, null, KozmosSurfaceStyle.Solid,
            KozmosDefaultPanelDetents, null, null, null, false, null, "Map controls", "Map corner controls"
        ) { _ -> }
        KozmosAdaptiveMapShell(map = {}, controlsLabel = "Map controls") { _ -> }
        // The new ones.
        KozmosAdaptiveMapShell(
            map = {},
            status = { Text("Route updated") },
            controlsTopStart = { Text("Exit") },
            controlsTopEnd = { Text("Info") },
            topControlsLabel = "Top",
            controlsPadCamera = true
        ) { _ -> }
    }
}
