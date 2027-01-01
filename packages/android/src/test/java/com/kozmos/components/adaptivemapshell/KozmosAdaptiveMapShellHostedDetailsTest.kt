package com.kozmos.components.adaptivemapshell

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import com.kozmos.components.ReadSemantics
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanel
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanelPresentation
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosPOIAction
import com.kozmos.contracts.KozmosPOIPresentation
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * GAP-083 (row 82), found on the MAP-474 boards: hosted in the shell's panel,
 * the details card's close button sat further from the panel's top than from
 * its side. The card's header pads 16 on every side, and a sheet that draws a
 * handle already leaves the handle's 16dp row above its content: 32 down and
 * 16 in. Each case is laid out as a device lays it out, and the button's
 * bounds read against the panel's as TalkBack is given them.
 */
class KozmosAdaptiveMapShellHostedDetailsTest {
    @get:Rule
    val paparazzi = semanticsPaparazzi()

    private var density = 1f

    private val poi = KozmosPOIPresentation(
        id = "harbour-coffee",
        name = "Harbour Coffee Co.",
        floorId = "2",
        floorLabel = "Level 2",
        actions = listOf(KozmosPOIAction.Favourite, KozmosPOIAction.Bookmark)
    )

    /** The card as a product hosts it: favourite and save, or [toggles], and its close button. */
    @Composable
    private fun Card(
        presentation: KozmosPOIDetailPanelPresentation,
        toggles: List<KozmosPOIAction> = poi.actions
    ) {
        KozmosPOIDetailPanel(
            poi = poi.copy(actions = toggles),
            actionLabels = mapOf(KozmosPOIAction.Favourite to "Favourite", KozmosPOIAction.Bookmark to "Save"),
            onAction = { _, _ -> },
            onClose = {},
            presentation = presentation
        )
    }

    /** A phone [widthDp] wide, as the default device is drawn: 3 pixels to the dp, 640 tall. */
    private fun phone(widthDp: Int) = DeviceConfig.NEXUS_5.copy(screenWidth = widthDp * 3)

    /** A tablet with the panel asked for beside the map: unasked it is a sheet in the middle (decision 337). */
    private fun besideTheMap() {
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_C)
        panelPresentation = KozmosMapPanelPresentation.Side
    }

    private var panelPresentation = KozmosMapPanelPresentation.Auto

    private fun read(
        presentation: KozmosPOIDetailPanelPresentation = KozmosPOIDetailPanelPresentation.Sheet,
        detents: List<KozmosMapPanelDetent> = KozmosDefaultPanelDetents,
        detent: KozmosMapPanelDetent = KozmosMapPanelDetent.Medium,
        direction: LayoutDirection = LayoutDirection.Ltr,
        toggles: List<KozmosPOIAction> = poi.actions,
        header: (@Composable () -> Unit)? = null
    ): ReadSemantics = paparazzi.readSemantics {
        density = LocalDensity.current.density
        CompositionLocalProvider(LocalLayoutDirection provides direction) {
            KozmosMaterialTheme {
                KozmosAdaptiveMapShell(
                    map = { Box(modifier = Modifier.fillMaxSize()) },
                    panel = { Card(presentation, toggles) },
                    panelHeader = header,
                    panelDetents = detents,
                    panelDetent = detent,
                    panelPresentation = panelPresentation
                )
            }
        }
    }

    /** In dp: how far the close button sits from the panel's top edge, and from its end edge — the left, right to left. */
    private data class Placed(val down: Float, val inward: Float)

    private fun ReadSemantics.closeButton(direction: LayoutDirection = LayoutDirection.Ltr): Placed {
        val panel = named("Map details").bounds
        val close = named("Close details").bounds
        assertEquals("not the close button's 44dp target: $close", 44f, close.width / density, 0.5f)
        return Placed(
            down = (close.top - panel.top) / density,
            inward = (if (direction == LayoutDirection.Rtl) close.left - panel.left else panel.right - close.right) / density
        )
    }

    private fun ReadSemantics.drawsHandle() = names().contains("Panel height")

    /** Docked: the panel runs the phone's whole width. */
    private fun ReadSemantics.assertSheet() {
        assertEquals("not the docked sheet", merged.first().bounds.width, named("Map details").bounds.width, 0.5f)
    }

    /** Beside the map, not docked: the panel is 416dp of the tablet's width, with no handle. */
    private fun ReadSemantics.assertSidePanel() {
        assertEquals("not the side panel", 416f, named("Map details").bounds.width / density, 0.5f)
        assertEquals("the side panel draws a handle", false, drawsHandle())
    }

    // A sheet

    /**
     * At the sheet's top the card is in its corner (decision 316): the button
     * is 8 inside the sheet's line, down and in, beside the handle, on every
     * phone from 360, the default device.
     */
    @Test
    fun underAHandleOnAPhoneTheCloseButtonSitsAsFarDownAsIn() {
        for (width in listOf(360, 390, 430)) {
            paparazzi.unsafeUpdateConfig(deviceConfig = phone(width))
            val tree = read()
            tree.assertSheet()
            assertEquals("$width: the sheet's width", width.toFloat(), tree.named("Map details").bounds.width / density, 0.5f)
            assertEquals("$width: the sheet draws no handle", true, tree.drawsHandle())
            tree.assertCorner("$width wide", down = 9f, inward = 9f)
        }
    }

    private fun ReadSemantics.assertCorner(where: String, down: Float, inward: Float, direction: LayoutDirection = LayoutDirection.Ltr) {
        val at = closeButton(direction)
        assertEquals("$where: the close button is ${at.down} from the panel's top", down, at.down, 0.5f)
        assertEquals("$where: the close button is ${at.inward} from the panel's side", inward, at.inward, 0.5f)
    }

    /** No button's 48 target is under the handle's: the handle is over the sheet, so it would take the press. */
    private fun ReadSemantics.assertHandleIsClear(where: String, buttons: List<String>) {
        val handle = named("Panel height").bounds
        assertEquals("$where: the handle's target", 48f to 48f, handle.width / density to handle.height / density)
        for (name in buttons) {
            val target = named(name).bounds.let { androidx.compose.ui.geometry.Rect(it.center, 24 * density) }
            assertTrue("$where: $name's target $target is under the handle's $handle", !target.deflate(0.5f).overlaps(handle))
        }
    }

    /**
     * A card with three buttons is beside the handle from 356 wide, in a sheet
     * 1 wider at each side; one narrower has its buttons under the handle's
     * target, 20 down and 16 in.
     */
    @Test
    fun theButtonsStandUnderTheHandleOnlyWhereTheirRowWouldReachItsTarget() {
        for (width in listOf(320, 350, 357, 358, 359, 375, 412, 440)) {
            paparazzi.unsafeUpdateConfig(deviceConfig = phone(width))
            val tree = read()
            val beside = width >= 358
            tree.assertHandleIsClear("$width wide", listOf("Favourite", "Save", "Close details"))
            tree.assertCorner("$width wide", down = if (beside) 9f else 21f, inward = if (beside) 9f else 17f)
        }
    }

    /** Fewer buttons reach it only on narrower sheets: a toggle and close under 258 wide, close alone under 158. */
    @Test
    fun withFewerButtonsTheyStandBesideTheHandleOnNarrowerSheets() {
        val cases = listOf(
            listOf(KozmosPOIAction.Favourite) to 257, listOf(KozmosPOIAction.Favourite) to 258,
            emptyList<KozmosPOIAction>() to 157, emptyList<KozmosPOIAction>() to 158
        )
        for ((toggles, width) in cases) {
            paparazzi.unsafeUpdateConfig(deviceConfig = phone(width))
            val tree = read(toggles = toggles)
            val name = "${toggles.size + 1} buttons, $width wide"
            val beside = width in listOf(258, 158)
            tree.assertHandleIsClear(name, listOf("Favourite", "Close details").takeLast(toggles.size + 1))
            tree.assertCorner(name, down = if (beside) 9f else 21f, inward = if (beside) 9f else 17f)
        }
    }

    /** Right to left the buttons stand at the header's left end, and turn at the same width. */
    @Test
    fun rightToLeftUnderAHandleTheCloseButtonSitsAsFarDownAsFromTheLeft() {
        for (width in listOf(390, 358, 357, 320)) {
            paparazzi.unsafeUpdateConfig(deviceConfig = phone(width))
            val tree = read(direction = LayoutDirection.Rtl)
            val beside = width >= 358
            tree.assertHandleIsClear("right to left, $width wide", listOf("Favourite", "Save", "Close details"))
            tree.assertCorner("right to left, $width wide", if (beside) 9f else 21f, if (beside) 9f else 17f, LayoutDirection.Rtl)
        }
    }

    /** A single detent draws no handle, and the card is in the sheet's corner all the same. */
    @Test
    fun aSingleDetentSheetDrawsNoHandleAndTheCardIsInItsCorner() {
        val tree = read(detents = listOf(KozmosMapPanelDetent.Medium))
        tree.assertSheet()
        assertEquals("a single detent draws a handle", false, tree.drawsHandle())
        tree.assertCorner("a single detent", down = 9f, inward = 9f)
    }

    /** Under a panel header the space above the card is the header, not empty, so the card keeps its own 16 under it. */
    @Test
    fun underAPanelHeaderTheCardKeepsItsOwnPadding() {
        val tree = read(detent = KozmosMapPanelDetent.Large) {
            Box(modifier = Modifier.fillMaxWidth().height(56.dp).semantics { contentDescription = "Search places" })
        }
        tree.assertSheet()
        assertEquals("the sheet draws no handle", true, tree.drawsHandle())
        val header = tree.named("Search places").bounds
        val under = (tree.named("Close details").bounds.top - header.bottom) / density
        val at = tree.closeButton()
        println("GAP-083 Android, under a panel header: the close button $under under the header, ${at.inward} from the side")
        assertEquals("the close button is $under under the panel header", 16f, under, 0.5f)
        assertEquals("the close button is ${at.inward} from the sheet's side", 17f, at.inward, 0.5f)
    }

    /**
     * An inline card keeps its own corner wherever it is placed: in the
     * sheet, inside its line and under the handle's 16, its button is 9 under
     * the card's top, its line and 8 (decision 313) — the presentation for a card lower in the
     * panel than its top.
     */
    @Test
    fun anInlineCardKeepsItsOwnPaddingUnderTheHandle() {
        val tree = read(presentation = KozmosPOIDetailPanelPresentation.Inline)
        tree.assertSheet()
        assertEquals("the sheet draws no handle", true, tree.drawsHandle())
        val at = tree.closeButton()
        println("GAP-083 Android, inline card under a handle: the close button ${at.down} from the top, ${at.inward} from the side")
        assertEquals("the inline card's close button is ${at.down} from the sheet's top", 26f, at.down, 0.5f)
        assertEquals("the inline card's close button is ${at.inward} from the sheet's side", 10f, at.inward, 0.5f)
    }

    /**
     * A card in its panel presentation draws its own bordered surface, so the
     * handle's row lies outside its border, not inside it. Topped up to the
     * row, its header met its own top border — the close button 4 under the
     * line; the web's visual review caught the same at 0, in a side panel. It
     * keeps its own corner, as the inline card does: the button 8 under the
     * card's line (decision 313), which is under the row.
     */
    @Test
    fun underAHandleABorderedPanelCardKeepsItsPaddingInsideItsBorder() {
        val tree = read(presentation = KozmosPOIDetailPanelPresentation.Panel)
        tree.assertSheet()
        assertEquals("the sheet draws no handle", true, tree.drawsHandle())
        val card = tree.named(poi.name).bounds
        val sheet = tree.named("Map details").bounds
        assertEquals("the card does not start under the handle's row", 17f, (card.top - sheet.top) / density, 0.5f)
        val under = (tree.named("Close details").bounds.top - card.top) / density
        val at = tree.closeButton()
        println("GAP-083 Android, panel card under a handle: the close button $under under the card's top edge, ${at.inward} from the side")
        assertEquals("the panel card's close button is $under under its own top edge", 9f, under, 0.5f)
        assertEquals("the panel card's close button is ${at.inward} from the sheet's side", 10f, at.inward, 0.5f)
    }

    // Beside the map

    /** The surfaceless card, which products host beside the map too, is in the panel's corner there as well (decision 316). */
    @Test
    fun inASidePanelTheSurfacelessCardSitsAsFarDownAsIn() {
        besideTheMap()
        val tree = read(presentation = KozmosPOIDetailPanelPresentation.Sheet)
        tree.assertSidePanel()
        tree.assertCorner("a side panel", down = 9f, inward = 9f)
    }

    /**
     * A bordered card keeps its button 8 inside its own border (decision
     * 313), in addition to the shell's 16 above the card. Surfaceless cards
     * consume that inset.
     */
    @Test
    fun inASidePanelTheBorderedCardKeepsItsInternalPadding() {
        besideTheMap()
        val tree = read(presentation = KozmosPOIDetailPanelPresentation.Panel)
        tree.assertSidePanel()
        val at = tree.closeButton()
        println("GAP-083 Android, side panel: the close button ${at.down} from the top, ${at.inward} from the end")
        assertEquals("the bordered card keeps its own top padding below the shell inset", at.inward + 16f, at.down, 0.5f)
        assertEquals("the close button is ${at.inward} from the panel's end", 10f, at.inward, 0.5f)
    }

    // What the shell tells its content

    /** What the panel's content is told the panel leaves above it, and asked to keep clear below that. */
    private fun told(
        detents: List<KozmosMapPanelDetent> = KozmosDefaultPanelDetents,
        header: (@Composable () -> Unit)? = null
    ): Pair<Dp, Dp> {
        var inset = Dp.Unspecified
        var clearance = Dp.Unspecified
        paparazzi.readSemantics {
            KozmosMaterialTheme {
                KozmosAdaptiveMapShell(
                    map = { Box(modifier = Modifier.fillMaxSize()) },
                    panel = {
                        inset = LocalKozmosPanelInsetTop.current
                        clearance = LocalKozmosPanelClearanceTop.current
                        Box(modifier = Modifier.fillMaxSize())
                    },
                    panelHeader = header,
                    panelDetents = detents,
                    panelPresentation = panelPresentation
                )
            }
        }
        return inset to clearance
    }

    /** Under a handle: its 16dp row, and 4 more for its target's spacing. */
    @Test
    fun underAHandleTheContentIsToldTheRowAndItsClearance() {
        assertEquals(16.dp to 4.dp, told())
    }

    /** A single detent draws no handle: the shell supplies the top inset. */
    @Test
    fun withASingleDetentTheContentIsToldTheTopInset() {
        assertEquals(16.dp to 0.dp, told(detents = listOf(KozmosMapPanelDetent.Medium)))
    }

    /** The header supplies a 16dp gap below itself. */
    @Test
    fun underAPanelHeaderTheContentIsToldTheGap() {
        assertEquals(16.dp to 0.dp, told { Box(modifier = Modifier.fillMaxWidth().height(56.dp)) })
    }

    /** A side panel supplies the same top inset as a gripless sheet. */
    @Test
    fun besideTheMapTheContentIsToldTheTopInset() {
        besideTheMap()
        assertEquals(16.dp to 0.dp, told())
    }

    /** Right to left the panel's end is its left edge, and the panel stands at the right, the start (decision 297). */
    @Test
    fun rightToLeftTheSidePanelsCloseButtonSitsAsFarDownAsFromTheLeft() {
        besideTheMap()
        val tree = read(presentation = KozmosPOIDetailPanelPresentation.Panel, direction = LayoutDirection.Rtl)
        tree.assertSidePanel()
        val panel = tree.named("Map details").bounds
        assertEquals("right to left, the side panel is not on the right", 16f, (tree.merged.first().bounds.right - panel.right) / density, 0.5f)
        val at = tree.closeButton(LayoutDirection.Rtl)
        println("GAP-083 Android, side panel right to left: the close button ${at.down} from the top, ${at.inward} from the left")
        assertEquals("the RTL bordered card keeps its own padding below the shell inset", at.inward + 16f, at.down, 0.5f)
        assertEquals("the close button is ${at.inward} from the panel's left", 10f, at.inward, 0.5f)
    }
}
