package com.kozmos.components.theme

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.accordion.KozmosAccordionContent
import com.kozmos.components.accordion.KozmosAccordionTrigger
import com.kozmos.components.adaptivemapshell.KozmosAdaptiveMapShell
import com.kozmos.components.adaptivemapshell.KozmosMapPanelDetent
import com.kozmos.components.drawn
import com.kozmos.components.dynamicisland.KozmosDynamicIsland
import com.kozmos.components.dynamicisland.KozmosDynamicIslandState
import com.kozmos.components.live
import com.kozmos.components.mapcontrolbutton.KozmosMapControlButton
import com.kozmos.components.mapcontrolbutton.KozmosMapControlButtonPresentation
import com.kozmos.components.motion.rememberKozmosAnimationsOn
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.radio.KozmosRadioGroupItem
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.kozmosSurface
import com.kozmos.components.themeprovider.KozmosDesignConfig
import com.kozmos.components.themeprovider.KozmosThemeManager
import com.kozmos.components.themeprovider.KozmosThemeMode
import com.kozmos.components.themeprovider.KozmosThemeProvider
import com.kozmos.components.themeprovider.LocalThemeManager
import com.kozmos.components.tree.KozmosTreeItem
import com.kozmos.components.tree.KozmosTreeNode
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * What a theme provider sets for the parts inside it beside the theme, held by
 * the app, told to it or remembered (GAP-462): glass drawn whole, and parts
 * that stand still.
 */
class KozmosDesignConfigTest {
    private val frames = KeptFrames()

    @get:Rule
    val paparazzi = pixelsPaparazzi(frames)

    private val preferences = MemoryPreferences()
    private val file = "com.example.guide_preferences"
    private lateinit var manager: KozmosThemeManager
    private var moves: Boolean? = null

    @Composable
    private fun Inside() {
        manager = LocalThemeManager.current
        moves = rememberKozmosAnimationsOn()
    }

    @Composable
    private fun InTheApp(content: @Composable () -> Unit) =
        CompositionLocalProvider(LocalContext provides preferences.over(LocalContext.current), content = content)

    @Test
    fun withNothingSaidThePartsMove() {
        paparazzi.live(content = { KozmosThemeProvider { Inside() } }) {
            assertEquals(KozmosDesignConfig(), manager.config)
            assertEquals("the parts move", true, moves)
        }
    }

    // Apart from the one above: a drawing after a live host, in one test, leaves the next test's window without frames.
    @Test
    fun withNothingSaidGlassIsGlass() {
        assertNotEquals(0xFFFFFFFF.toInt(), glassOverRed { KozmosThemeProvider(it) })
    }

    @Test
    fun glassIsWholeWhenTheConfigurationSaysSo() {
        val white = 0xFFFFFFFF.toInt()
        assertEquals("with no glass", white, glassOverRed { KozmosThemeProvider(config = KozmosDesignConfig(glassEnabled = false), content = it) })
        assertEquals("with less transparency", white, glassOverRed { KozmosThemeProvider(initialConfig = KozmosDesignConfig(reduceTransparency = true), content = it) })
    }

    /** The middle of a glass surface over red. */
    private fun glassOverRed(theme: @Composable (@Composable () -> Unit) -> Unit): Int = paparazzi.drawn(frames) {
        theme {
            Box(Modifier.fillMaxSize().background(Color.Red)) {
                Box(Modifier.size(80.dp).kozmosSurface(RoundedCornerShape(16.dp), KozmosSurfaceStyle.Glass))
            }
        }
    }.argb(40, 40)

    @Test
    fun heldByTheAppWhatIsInsideOnlyAsks() {
        val asked = mutableListOf<KozmosDesignConfig>()
        var held by mutableStateOf(KozmosDesignConfig())
        val still = KozmosDesignConfig(reduceMotion = true)
        paparazzi.live(content = { KozmosThemeProvider(config = held, onConfigChange = { asked += it }) { Inside() } }) {
            manager.config = manager.config.copy(reduceMotion = true)
            frames(2)
            assertEquals(listOf(still), asked)
            assertEquals("while the app says otherwise", true, moves)
            held = still
            frames(2)
            assertEquals(false, moves)
        }
        assertEquals("the app's own change is not told back", listOf(still), asked)
    }

    @Test
    fun theConfigurationIsKeptUnderTheAppsKeyOverTheOneItStartsFrom() {
        val told = mutableListOf<KozmosDesignConfig>()
        paparazzi.live(content = { InTheApp { KozmosThemeProvider(persistKey = "guide.design", onConfigChange = { told += it }) { Inside() } } }) {
            manager.config = manager.config
            manager.config = manager.config.copy(reduceMotion = true)
            frames(2)
        }
        assertEquals("told once, of another", listOf(KozmosDesignConfig(reduceMotion = true)), told)
        assertEquals(
            mapOf("guide.design.glassEnabled" to true, "guide.design.reduceMotion" to true, "guide.design.reduceTransparency" to false),
            preferences.files.getValue(file).values
        )

        // One setting that was never kept is the one the app starts from.
        preferences.files.getValue(file).values -= "guide.design.reduceTransparency"
        val start = KozmosDesignConfig(glassEnabled = false, reduceTransparency = true)
        paparazzi.live(content = { InTheApp { KozmosThemeProvider(initialConfig = start, persistKey = "guide.design") { Inside() } } }) {
            assertEquals(KozmosDesignConfig(glassEnabled = true, reduceMotion = true, reduceTransparency = true), manager.config)
        }
    }

    @Test
    fun aProviderInsideTakesTheOneRoundItAndNeverTurnsMotionBackOn() {
        paparazzi.live(content = {
            KozmosThemeProvider(initialConfig = KozmosDesignConfig(reduceMotion = true, glassEnabled = false)) {
                KozmosThemeProvider { Inside() }
            }
        }) {
            assertEquals("with none of its own", KozmosDesignConfig(glassEnabled = false, reduceMotion = true), manager.config)
            assertEquals(false, moves)
            // Asked of the one inside, it is the one round it that changes.
            manager.config = KozmosDesignConfig()
            frames(2)
            assertEquals(KozmosDesignConfig(), manager.config)
            assertEquals(true, moves)
        }
        paparazzi.live(content = {
            KozmosThemeProvider(config = KozmosDesignConfig(reduceMotion = true)) {
                KozmosThemeProvider(config = KozmosDesignConfig()) { Inside() }
            }
        }) { assertEquals("with one of its own that moves", false, moves) }
    }

    // The parts that asked Compose alone, which follows the phone's setting and knows nothing of a provider's.

    @Test
    fun anAccordionOpensAtOnce() = atOnce("the section") { open ->
        Column {
            KozmosAccordionTrigger("hours", if (open) "hours" else null, {}, "Hours")
            Box(Modifier.testTag("measured")) {
                KozmosAccordionContent("hours", if (open) "hours" else null) { Text("Monday\nTuesday\nWednesday") }
            }
        }
    }

    @Test
    fun aTreeOpensAtOnce() = atOnce("the branch") { open ->
        Box(Modifier.testTag("measured")) {
            KozmosTreeItem(
                KozmosTreeNode("a", "Terminal", children = listOf(KozmosTreeNode("b", "Level 1"), KozmosTreeNode("c", "Level 2"))),
                depth = 0,
                expandedIds = if (open) setOf("a") else emptySet(),
                onExpandedChange = {}
            )
        }
    }

    @Test
    fun aMapControlSaysItsNameAtOnce() = atOnce("the control") { open ->
        Box(Modifier.testTag("measured")) {
            KozmosMapControlButton(
                label = "Focus",
                onClick = {},
                presentation = if (open) KozmosMapControlButtonPresentation.Labelled else KozmosMapControlButtonPresentation.IconOnly
            )
        }
    }

    @Test
    fun anIslandOpensAtOnce() = atOnce("the island") { open ->
        Box(Modifier.testTag("measured")) {
            KozmosDynamicIsland(
                state = if (open) KozmosDynamicIslandState.Expanded else KozmosDynamicIslandState.Compact,
                expandedContent = { Text("Gate B12", Modifier.padding(40.dp)) }
            )
        }
    }

    @Test
    fun aMapsPanelIsAtItsHeightAtOnce() = atOnce("the panel") { open ->
        KozmosAdaptiveMapShell(
            map = {},
            panel = { Box(Modifier.testTag("measured").size(40.dp)) },
            panelDetent = if (open) KozmosMapPanelDetent.Large else KozmosMapPanelDetent.Medium
        )
    }

    /** The place and size [part] takes three frames after it is told to open are those it keeps, with motion reduced; and are not, without. */
    private fun atOnce(name: String, part: @Composable (Boolean) -> Unit) {
        for (reduced in listOf(true, false)) {
            var open by mutableStateOf(false)
            paparazzi.live(content = {
                KozmosThemeProvider(config = KozmosDesignConfig(reduceMotion = reduced), theme = KozmosThemeMode.LIGHT) { Column { part(open) } }
            }) {
                val closed = place()
                open = true
                frames(3)
                val soon = place()
                frames(45)
                val settled = place()
                assertNotEquals("$name opened", closed, settled)
                if (reduced) assertEquals("$name three frames on, with motion reduced", settled, soon)
                else assertNotEquals("$name three frames on", settled, soon)
            }
        }
    }

    private fun LiveSemantics.place() = read().unmerged.single { it.tag == "measured" }.frame

    @Test
    fun aRadiosDotIsThereAtOnce() {
        // The dot's size, read as the pixels of the theme's fill once the frames stop three after the press.
        fun dot(reduced: Boolean): Int {
            var chosen by mutableStateOf(false)
            frames.last = null
            var stop = false
            paparazzi.live(durationMillis = 230, content = {
                KozmosThemeProvider(config = KozmosDesignConfig(reduceMotion = reduced), theme = KozmosThemeMode.LIGHT) {
                    Box(Modifier.fillMaxSize().background(Color.White)) {
                        KozmosRadioGroupItem("lift", if (chosen) "lift" else "", {}, label = "Lift")
                    }
                }
            }) {
                chosen = true
                stop = true
            }
            assertTrue(stop)
            val drawn = DrawnPixels(checkNotNull(frames.last))
            var found = 0
            for (y in 0 until 200) for (x in 0 until 200) if (DrawnPixels.matches(drawn.argb(x, y), 0xFF135BEC.toInt(), 12)) found++
            return found
        }
        val still = dot(true)
        val moving = dot(false)
        assertTrue("$still pixels of dot with motion reduced, $moving without", still > moving + 20)
    }
}
