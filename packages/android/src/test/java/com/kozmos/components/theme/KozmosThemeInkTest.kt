package com.kozmos.components.theme

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import com.kozmos.components.KeptFrames
import com.kozmos.components.DrawnPixels
import com.kozmos.components.accordion.KozmosAccordion
import com.kozmos.components.accordion.KozmosAccordionContent
import com.kozmos.components.accordion.KozmosAccordionItem
import com.kozmos.components.accordion.KozmosAccordionTrigger
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.drawn
import com.kozmos.components.icon.KozmosIconColor
import com.kozmos.components.icon.resolveIconTint
import com.kozmos.components.mapinfopanel.KozmosMapInfoContent
import com.kozmos.components.mapinfopanel.KozmosMapInfoEntry
import com.kozmos.components.mapinfopanel.KozmosMapInfoFAQ
import com.kozmos.components.mapinfopanel.KozmosMapInfoPanel
import com.kozmos.components.mapstatuspill.KozmosMapStatusPill
import com.kozmos.components.mapstatuspill.KozmosMapStatusPillTone
import com.kozmos.components.navbar.KozmosNavbar
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.poicard.KozmosPOICard
import com.kozmos.components.readSemantics
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.table.KozmosTable
import com.kozmos.components.table.KozmosTableCell
import com.kozmos.components.table.KozmosTableRow
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.tree.KozmosTreeItem
import com.kozmos.components.tree.KozmosTreeNode
import com.kozmos.components.wayfindingcard.KozmosWayfindingCard
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Words and icons that name no colour, on a page with no Material `Surface`
 * round them (decision 284). Kozmos's theme set no content colour, so they
 * drew in Compose's own default, black: on a dark page, black on black.
 *
 * The theme now gives the default ink, foreground/0. It gives way to a host
 * that set a colour of its own, inside the theme or round it. The parts that
 * draw their own words name the ink themselves, so they read in an app's own
 * `MaterialTheme` too.
 */
class KozmosThemeInkTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    @Composable
    private fun Themed(dark: Boolean, content: @Composable () -> Unit) =
        CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) { KozmosMaterialTheme(content = content) }

    private fun words(content: @Composable () -> Unit): Map<String, Color?> =
        paparazzi.readSemantics(content).unmerged.filter { it.textLayout != null }
            .associate { it.texts.first() to it.textLayout!!.layoutInput.style.color }

    @Test fun wordsAndIconsThatNameNoColourTakeTheThemesInk() {
        for (dark in listOf(false, true)) {
            var ink = Color.Unspecified
            var icon = Color.Unspecified
            val drawn = words {
                Themed(dark) {
                    ink = KozmosInk.Default
                    icon = resolveIconTint(KozmosIconColor.Default)
                    Text("Gate B12")
                }
            }
            assertEquals("${if (dark) "dark" else "light"}: a Text", ink, drawn["Gate B12"])
            assertEquals("${if (dark) "dark" else "light"}: a KozmosIcon", ink, icon)
        }
    }

    @Test fun aLightThemeInsideADarkOneTakesItsOwnInk() {
        val drawn = words {
            Themed(true) {
                Column {
                    Text("Outside")
                    Themed(false) { Text("Inside") }
                }
            }
        }
        assertEquals(mapOf("Outside" to Color.White, "Inside" to Color.Black), drawn)
    }

    @Test fun aHostsOwnContentColourStands() {
        var pill = Color.Unspecified
        var button = Color.Unspecified
        var onButton = Color.Unspecified
        val drawn = words {
            Column {
                Surface(contentColor = Color.Red) { Themed(true) { Text("Round the theme") } }
                Themed(true) {
                    onButton = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle
                    Column {
                        Surface(contentColor = Color.Red) { Text("Inside the theme") }
                        // Black on a dark page, as a warning's own mark is on amber.
                        Surface(color = Color.Yellow, contentColor = Color.Black) { Text("Black inside") }
                        KozmosButton(onClick = {}) {
                            button = LocalContentColor.current
                            Text("Button")
                        }
                        KozmosMapStatusPill(
                            "Turn back", tone = KozmosMapStatusPillTone.Warning,
                            icon = { pill = LocalContentColor.current }
                        )
                    }
                }
            }
        }
        assertEquals(Color.Red, drawn["Round the theme"])
        assertEquals(Color.Red, drawn["Inside the theme"])
        assertEquals(Color.Black, drawn["Black inside"])
        assertEquals(onButton, button)
        assertEquals(onButton, drawn["Button"])
        assertEquals("the pill's mark", drawn["Turn back"], pill)
    }

    /** Parts that draw their own words, on a dark page in an app's own `MaterialTheme`. */
    private val parts: List<Pair<String, @Composable () -> Unit>> = listOf(
        "Accordion" to {
            KozmosAccordion {
                KozmosAccordionItem {
                    KozmosAccordionTrigger(value = "a", selectedValue = null, onValueChange = {}, title = "Opening hours")
                    KozmosAccordionContent(value = "a", selectedValue = null) {}
                }
            }
        },
        "Table" to { KozmosTable { KozmosTableRow { KozmosTableCell("Harbour Coffee") } } },
        "Tree" to { KozmosTreeItem(KozmosTreeNode(id = "a", name = "Terminal 1", children = listOf(KozmosTreeNode(id = "b", name = "Gates"))), depth = 0) },
        "Navbar" to { KozmosNavbar(title = "Harbour Mall") },
        "POICard" to { KozmosPOICard(title = "Harbour Coffee") },
        "WayfindingCard" to { KozmosWayfindingCard(title = "Navigation") {} },
        "MapInfoPanel" to {
            KozmosMapInfoPanel(
                KozmosMapInfoContent(
                    title = "About this map",
                    faqs = listOf(KozmosMapInfoFAQ("a", "Is it accurate?", "Within a few metres.")),
                    credits = listOf(KozmosMapInfoEntry("c", "Harbour Mall"))
                ),
                onClose = {}, expandedFAQ = "a", onExpandedFAQChange = {}
            )
        }
    )

    @Test fun thePartsWordsReadOnADarkPageInAnAppsOwnTheme() {
        val black = mutableListOf<String>()
        for ((name, part) in parts) {
            val drawn = words { CompositionLocalProvider(LocalKozmosUseDarkTokens provides true) { MaterialTheme { part() } } }
            assertTrue("$name drew no words", drawn.isNotEmpty())
            for ((text, colour) in drawn) if (colour == Color.Black) black += "$name: \"$text\""
        }
        assertEquals("words drawn black on a dark page", emptyList<String>(), black)
    }

    @Test fun theirChevronsReadThereToo() {
        val lost = mutableListOf<String>()
        for ((name, part) in listOf(
            "Accordion" to @Composable {
                KozmosAccordionTrigger(value = "a", selectedValue = null, onValueChange = {}, title = "")
            },
            "Tree" to @Composable {
                KozmosTreeItem(KozmosTreeNode(id = "a", name = "", children = listOf(KozmosTreeNode(id = "b", name = ""))), depth = 0)
            }
        )) {
            val picture = paparazzi.drawn(frames) {
                CompositionLocalProvider(LocalKozmosUseDarkTokens provides true) {
                    MaterialTheme {
                        Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)) { Row { part() } }
                    }
                }
            }
            // White, or the lighter grey a chevron beside white words is in.
            var light = 0
            for (y in 0 until picture.height) for (x in 0 until picture.width) {
                if (DrawnPixels.lightness(picture.argb(x, y)) > 3 * 0x90) light++
            }
            if (light < 10) lost += "$name ($light light pixels)"
        }
        assertEquals("chevrons drawn black on a dark page", emptyList<String>(), lost)
    }
}
