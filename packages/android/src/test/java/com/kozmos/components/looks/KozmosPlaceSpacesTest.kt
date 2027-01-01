package com.kozmos.components.looks

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.kozmos.components.ReadSemantics
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.clientappbanner.KozmosClientAppBanner
import com.kozmos.components.mapcontrolsgroup.KozmosMapControlsGroup
import com.kozmos.components.mapinfopanel.KozmosMapInfoContent
import com.kozmos.components.mapinfopanel.KozmosMapInfoFAQ
import com.kozmos.components.mapinfopanel.KozmosMapInfoPanel
import com.kozmos.components.mapinfopanel.KozmosMapInfoVersion
import com.kozmos.components.poicard.KozmosPOICard
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanel
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanelPresentation
import com.kozmos.components.poiresultcard.KozmosPOIResultCard
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosLiveStatusPresentation
import com.kozmos.contracts.KozmosLiveStatusState
import com.kozmos.contracts.KozmosPOIDetailDescription
import com.kozmos.contracts.KozmosPOIDetailsPresentation
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultPresentation
import com.kozmos.contracts.KozmosPOIServicePresentation
import com.kozmos.contracts.KozmosTravelEstimatePartKind
import com.kozmos.contracts.KozmosTravelEstimatePartPresentation
import com.kozmos.contracts.KozmosTravelEstimatePresentation
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * The spaces between what the place and map parts hold, as React's. A button
 * is 44 drawn in a target of 48, so a space beside one is read to its middle.
 */
class KozmosPlaceSpacesTest {
    @get:Rule
    val paparazzi = semanticsPaparazzi()

    private var density = 1f

    private fun read(content: @Composable () -> Unit): ReadSemantics = paparazzi.readSemantics {
        density = LocalDensity.current.density
        KozmosMaterialTheme { Box(Modifier.width(370.dp).testTag("part")) { content() } }
    }

    private fun Rect.inDp() = Rect(left / density, top / density, right / density, bottom / density)
    private fun ReadSemantics.words(text: String): Rect = unmerged.first { it.textLayout != null && text in it.texts }.bounds.inDp()
    private fun ReadSemantics.button(name: String): Rect = merged.first { it.click != null && (it.description == name || name in it.texts) }.bounds.inDp()
    private val ReadSemantics.part: Rect get() = unmerged.first { it.tag == "part" }.bounds.inDp()
    private fun near(what: String, expected: Float, actual: Float) = assertEquals(what, expected, actual, 0.6f)

    private val quay = KozmosPOIPresentation(id = "quay", name = "Quay Bakery", floorId = "1", floorLabel = "Level 1", categoryLabel = "Food")

    @Test
    fun theZoomPairIs96Tall() {
        val tree = read { KozmosMapControlsGroup(onZoomIn = {}, onZoomOut = {}) }
        near("from the pair's top to its bottom", 96f, tree.button("Zoom out").bottom - tree.button("Zoom in").top)
    }

    @Test
    fun aBannersActionIs12UnderItsWordsAnd16OverItsEdge() {
        val tree = read { KozmosClientAppBanner("Quay", "Open in the Quay app", {}, promotionText = "Get the app", description = "Live gates and step-free routes, with every shop and café on the way to them.") }
        val action = tree.button("Open in the Quay app").center.y
        near("the action's middle under the words", 12f + 22f, action - tree.unmerged.filter { it.textLayout != null && "Open in the Quay app" !in it.texts }.maxOf { it.bounds.bottom } / density)
        near("the banner's edge under the action's middle", 22f + 16f + 1f, tree.part.bottom - action)
    }

    @Test
    fun aQuickCardsDescriptionAndActionsAreEach12Under() {
        val tree = read { KozmosPOICard("Quay Bakery", category = "Level 1", description = { Text("Coffee.") }, actions = { KozmosButton({}) { Text("Share") } }) }
        near("the description", 12f, tree.words("Coffee.").top - tree.words("Level 1").bottom)
        near("the action's middle", 12f + 22f, tree.button("Share").center.y - tree.words("Coffee.").bottom)
    }

    @Test
    fun aResultsLiveStatusIs4UnderAndItsTimeIs12FromTheFoot() {
        fun card(status: KozmosLiveStatusPresentation?, walk: KozmosTravelEstimatePresentation?) = read {
            KozmosPOIResultCard(quay, KozmosPOIResultPresentation("quay", 1, travelEstimate = walk, liveStatus = status), onSelect = {})
        }
        val busy = card(KozmosLiveStatusPresentation(KozmosLiveStatusState.Busy, "Busy"), null)
        near("the live status", 4f, busy.words("Busy").top - busy.words("Level 1").bottom)

        val walk = card(null, KozmosTravelEstimatePresentation(durationSeconds = 180.0, durationLabel = "3 min", breakdown = listOf(KozmosTravelEstimatePartPresentation(KozmosTravelEstimatePartKind.SecurityQueue, 60.0, "With security"))))
        near("what the time includes", 2f, walk.words("With security").top - walk.words("3 min").bottom)
        // And 1 of the card's line (decision 359); the two were in its middle.
        near("under what it includes", 12f + 1f, walk.part.bottom - walk.words("With security").bottom)
    }

    @Test
    fun theInformationsQuestionsAre8UnderTheirHeading() {
        val tree = read {
            KozmosMapInfoPanel(
                KozmosMapInfoContent("About", faqs = listOf(KozmosMapInfoFAQ("lift", "Is there a lift?", "Yes.")),
                    versions = listOf(KozmosMapInfoVersion("app", "App", "1"), KozmosMapInfoVersion("map", "Map", "2"))),
                onClose = {}
            )
        }
        near("the first question", 8f, tree.button("Is there a lift?").top - tree.words("Frequently asked questions").bottom)
        near("the second version", 12f, tree.words("Map: 2").top - tree.words("App: 1").bottom)
    }

    @Test
    fun aPlacesReadMoreIs44UnderItsWords() {
        val tree = read {
            KozmosPOIDetailPanel(
                poi = quay, actionLabels = emptyMap(), onAction = { _, _ -> },
                details = KozmosPOIDetailsPresentation(
                    description = KozmosPOIDetailDescription(preview = "Bread and coffee.", full = "Bread and coffee by the harbour."),
                    tags = listOf(KozmosPOIServicePresentation("wifi", "Free Wi-Fi"))
                )
            )
        }
        near("the button's middle", 22f, tree.button("Read more").center.y - tree.words("Bread and coffee.").bottom)
        // The next section's 20, and a chip's own line and 7 over its words.
        near("the tag's words", 22f + 20f + 8f, tree.words("Free Wi-Fi").top - tree.button("Read more").center.y)
    }

    /** The card draws its own 16, so in a sheet that is not the shell's the corner is the card's. */
    @Test
    fun inASheetOfTheProductsOwnAPlacesCloseIsInTheCorner() {
        val tree = read { KozmosPOIDetailPanel(poi = quay, actionLabels = emptyMap(), onAction = { _, _ -> }, onClose = {}, closeLabel = "Close", presentation = KozmosPOIDetailPanelPresentation.Sheet) }
        val close = tree.button("Close").center
        near("the close's middle under the card's top", 8f + 22f, close.y - tree.part.top)
        near("the close's middle before the card's end", 8f + 22f, tree.part.right - close.x)
    }
}
