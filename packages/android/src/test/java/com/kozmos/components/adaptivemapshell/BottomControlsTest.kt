package com.kozmos.components.adaptivemapshell

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosMapCollisionInsets
import com.kozmos.contracts.KozmosMapReadiness
import com.kozmos.components.live
import com.kozmos.components.readSettledSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.mapattribution.KozmosMapAttribution
import com.kozmos.components.mapattribution.KozmosMapAttributionCredit
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.Before
import org.junit.After
import android.os.Handler
import android.os.Looper
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.android.asCoroutineDispatcher
import kotlinx.coroutines.test.setMain
import kotlinx.coroutines.test.resetMain

@OptIn(ExperimentalCoroutinesApi::class)
class BottomControlsTest {
    @get:Rule val paparazzi = semanticsPaparazzi()
    @Before fun bindMain() { Dispatchers.setMain(Handler(Looper.getMainLooper()).asCoroutineDispatcher("paparazzi-main")) }
    @After fun resetMain() { Dispatchers.resetMain() }

    @Test fun bothControlRegionsHaveNamesAndKeepTheirChildren() {
        var presses = 0
        val tree = paparazzi.readSettledSemantics {
            KozmosMaterialTheme {
                KozmosAdaptiveMapShell(map = {}, modifier = Modifier.size(360.dp, 600.dp),
                    controls = { Box(Modifier.size(44.dp).clickable { presses++ }.semantics { contentDescription = "Locate" }) },
                    controlsBottomStart = { Box(Modifier.size(44.dp).clickable { presses++ }.semantics { contentDescription = "Language" }) },
                    controlsBottomEnd = { Box(Modifier.size(44.dp).clickable { presses++ }.semantics { contentDescription = "Zoom" }) })
            }
        }
        for (name in listOf("Map controls", "Map corner controls", "Locate", "Language", "Zoom")) {
            assertTrue("Missing $name", tree.names().contains(name))
        }
        for (name in listOf("Locate", "Language", "Zoom")) assertTrue(tree.named(name).click!!.invoke())
        assertEquals(3, presses)
    }

    @Test fun controlNamesCanBeLocalized() {
        val tree = paparazzi.readSettledSemantics {
            KozmosMaterialTheme {
                KozmosAdaptiveMapShell(map = {}, modifier = Modifier.size(360.dp, 600.dp),
                    controlsLabel = "Kartensteuerung", bottomControlsLabel = "Weitere Kartensteuerung",
                    controls = { Box(Modifier.size(44.dp).semantics { contentDescription = "Locate" }) },
                    controlsBottomEnd = { Box(Modifier.size(44.dp).semantics { contentDescription = "Zoom" }) })
            }
        }
        assertTrue(tree.names().containsAll(listOf("Kartensteuerung", "Weitere Kartensteuerung", "Locate", "Zoom")))
        assertFalse(tree.names().contains("Map controls"))
    }

    @Test fun absentControlsDoNotCreateEmptyContainers() {
        val tree = paparazzi.readSettledSemantics {
            KozmosMaterialTheme { KozmosAdaptiveMapShell(map = {}, modifier = Modifier.size(360.dp, 600.dp)) }
        }
        assertFalse(tree.names().contains("Map controls"))
        assertFalse(tree.names().contains("Map corner controls"))
    }

    @Test fun cornerPositionalSignatureAndTrailingCallbackStillCompile() {
        val tree = paparazzi.readSettledSemantics {
            KozmosMaterialTheme {
                KozmosAdaptiveMapShell({}, Modifier.size(360.dp, 300.dp), "Positional map", KozmosMapReadiness.Ready,
                    null, null, null, null, null, "Details", KozmosMapPanelPlacement.End,
                    KozmosMapCollisionInsets.Zero, null, com.kozmos.components.surface.KozmosSurfaceStyle.Solid,
                    KozmosDefaultPanelDetents, null, null, null, false, null) { _ -> }
            }
        }
        assertTrue(tree.names().contains("Positional map"))
    }

    @Test fun existingPositionalSignatureStillCompilesAndMounts() {
        val onDetent: (KozmosMapPanelDetent) -> Unit = {}
        val tree = paparazzi.readSettledSemantics {
            KozmosMaterialTheme {
                KozmosAdaptiveMapShell(
                    {}, Modifier.size(360.dp, 300.dp), "Legacy map", KozmosMapReadiness.Ready,
                    null, null, null, null, null, "Details", KozmosMapPanelPlacement.End,
                    KozmosMapCollisionInsets.Zero, null, com.kozmos.components.surface.KozmosSurfaceStyle.Solid,
                    KozmosDefaultPanelDetents, null, onDetent
                )
            }
        }
        assertTrue(tree.names().contains("Legacy map"))
    }

    @Test fun narrowCornersWrapWithoutOverlap() {
        val layout = bottomControlsGeometry(328, IntSize(220, 44), IntSize(144, 160), 16)
        assertEquals(220, layout.height)
        assertEquals(60, layout.end.y)
        assertEquals(184, layout.end.x)
    }

    @Test fun outOfRoomControlsAreNotExposedToAccessibility() {
        val tree = paparazzi.readSettledSemantics {
            KozmosMaterialTheme {
                KozmosAdaptiveMapShell(
                    modifier = Modifier.size(360.dp, 120.dp), map = {},
                    controlsBottomStart = { Box(Modifier.size(220.dp, 44.dp).semantics { contentDescription = "start" }) },
                    controlsBottomEnd = { Box(Modifier.size(144.dp, 160.dp).semantics { contentDescription = "end" }) }
                )
            }
        }
        assertFalse(tree.names().contains("start"))
        assertFalse(tree.names().contains("end"))
        assertFalse(tree.names().contains("Map corner controls"))
    }

    @Test fun hiddenLegacyControlsDoNotLeaveANamedContainer() {
        val tree = paparazzi.readSettledSemantics {
            KozmosMaterialTheme {
                KozmosAdaptiveMapShell(map = {}, modifier = Modifier.size(360.dp, 40.dp),
                    controls = { Box(Modifier.size(44.dp).semantics { contentDescription = "Locate" }) },
                    attribution = { Box(Modifier.size(100.dp, 20.dp)) })
            }
        }
        assertFalse(tree.names().contains("Map controls"))
        assertFalse(tree.names().contains("Locate"))
    }

    @Test fun cameraPaddingIsOffByDefault() = cameraPadding(false)
    @Test fun widePanelHugsContentAndCornersStayAtMapEdges() = widePanel(LayoutDirection.Ltr, 100)
    @Test fun widePanelHugsContentRTL() = widePanel(LayoutDirection.Rtl, 100)
    @Test fun widePanelBoundsLongContent() = widePanel(LayoutDirection.Ltr, 1200)
    @Test fun widePanelBoundsLongContentRTL() = widePanel(LayoutDirection.Rtl, 1200)
    private fun widePanel(direction: LayoutDirection, contentHeight: Int) {
        paparazzi.unsafeUpdateConfig(deviceConfig = app.cash.paparazzi.DeviceConfig.PIXEL_C)
            var density = 1f
            val tree = paparazzi.readSettledSemantics {
                density = LocalDensity.current.density
                CompositionLocalProvider(LocalLayoutDirection provides direction) {
                    KozmosMaterialTheme {
                        KozmosAdaptiveMapShell(
                            modifier = Modifier.size(1000.dp, 600.dp), map = {},
                            panelPlacement = KozmosMapPanelPlacement.Start,
                            panelPresentation = KozmosMapPanelPresentation.Side,
                            controlsBottomStart = { Box(Modifier.size(100.dp, 44.dp).semantics { contentDescription = "start" }) },
                            controlsBottomEnd = { Box(Modifier.size(60.dp, 140.dp).semantics { contentDescription = "end" }) },
                            panel = { Box(Modifier.size(300.dp, contentHeight.dp)) }
                        )
                    }
                }
            }
            val map = tree.named("Map").bounds
            val panel = tree.named("Map details").bounds
            val start = tree.named("start").bounds
            // 16 above the content, its 100, and 16 below it (GAP-085).
            if (contentHeight == 100) assertEquals(134f, panel.height / density, 1f)
            assertTrue(panel.bottom + 16f * density <= start.top)
            assertTrue(panel.height <= 412f * density + 1)
            assertFalse(panel.overlaps(start))
            assertEquals(16f, (if (direction == LayoutDirection.Ltr) start.left - map.left else map.right - start.right) / density, 1f)
    }
    @Test fun attributionClearsCollapsedPanelLTR() = attributionLayout(LayoutDirection.Ltr, KozmosMapPanelDetent.Collapsed)
    @Test fun attributionClearsCollapsedPanelRTL() = attributionLayout(LayoutDirection.Rtl, KozmosMapPanelDetent.Collapsed)
    @Test fun attributionClearsLargePanelLTR() = attributionLayout(LayoutDirection.Ltr, KozmosMapPanelDetent.Large)
    @Test fun attributionClearsLargePanelRTL() = attributionLayout(LayoutDirection.Rtl, KozmosMapPanelDetent.Large)
    /** Drawn over the logo and credits (decision 296), a column needs only its own height above the sheet: 80 here. */
    @Test fun controlsShowOverAttributionWhileTheyHaveRoomAboveTheSheet() =
        assertTrue(columnAboveAFullSheet(44).names().contains("Map information"))
    @Test fun controlsTooTallForTheRoomAboveTheSheetAreNotExposed() =
        assertFalse(columnAboveAFullSheet(100).names().contains("Map information"))
    private fun columnAboveAFullSheet(height: Int) =
        paparazzi.readSettledSemantics {
            KozmosMaterialTheme {
                KozmosAdaptiveMapShell(
                    modifier = Modifier.size(360.dp, 720.dp), map = {},
                    attribution = { Box(Modifier.size(280.dp, 64.dp)) },
                    controls = { Box(Modifier.size(44.dp, height.dp).semantics { contentDescription = "Map information" }) },
                    panel = { Box(Modifier.size(300.dp, 300.dp)) },
                    panelDetent = KozmosMapPanelDetent.Large
                )
            }
        }
    @Test fun attributionIsCenteredOnFullMapWithWidePanelLTR() = attributionSidePanel(LayoutDirection.Ltr)
    @Test fun attributionIsCenteredOnFullMapWithWidePanelRTL() = attributionSidePanel(LayoutDirection.Rtl)
    private fun attributionSidePanel(direction: LayoutDirection) {
        paparazzi.unsafeUpdateConfig(deviceConfig = app.cash.paparazzi.DeviceConfig.PIXEL_C)
        val tree = paparazzi.readSettledSemantics {
            CompositionLocalProvider(LocalLayoutDirection provides direction) {
                KozmosMaterialTheme {
                    KozmosAdaptiveMapShell(
                        modifier = Modifier.size(1000.dp, 600.dp), map = {},
                        attribution = { Box(Modifier.size(280.dp, 64.dp).semantics { contentDescription = "credits" }) },
                        panel = { Box(Modifier.size(300.dp, 900.dp)) },
                        panelPresentation = KozmosMapPanelPresentation.Side
                    )
                }
            }
        }
        val map = tree.named("Map").bounds
        val credit = tree.named("credits").bounds
        val panel = tree.named("Map details").bounds
        assertFalse(credit.overlaps(panel))
        assertEquals(map.center.x, credit.center.x, 1f)
    }
    @Test fun attributionCappedLargeSheetHandleCyclesFromItsActualDetent() {
        var requested: KozmosMapPanelDetent? = null
        val tree = paparazzi.readSettledSemantics {
            KozmosMaterialTheme {
                KozmosAdaptiveMapShell(
                    modifier = Modifier.size(360.dp, 720.dp), map = {},
                    attribution = { Box(Modifier.size(280.dp, 64.dp)) },
                    panel = { Box(Modifier.size(300.dp, 300.dp)) },
                    panelDetent = KozmosMapPanelDetent.Large,
                    onPanelDetentChange = { requested = it }
                )
            }
        }
        tree.named("Panel height").click!!.invoke()
        assertEquals(KozmosMapPanelDetent.Collapsed, requested)
    }
    // GAP-135: an opened direction card and the sheet can leave the attribution less room than
    // it needs. It is never clipped into a scroll region. On a phone the logo never gives way to
    // the credits (decision 246, replacing decision 58's logo-first): the logo, with the credits
    // under it when the product turns them on, is whole or absent; credits drawn alone, with the
    // brand hidden, keep their full height. The sheet gives way to a logo alone that fits half
    // the band (420: the test device gives the shell 640 of its 720), and with less room than
    // that it leaves (660). By default the credits are off: the logo alone.
    @Test fun roomyAttributionKeepsItsLogoAndCredits() = squeezedAttribution(200, showCredits = true, logoShown = true)
    @Test fun squeezedAttributionGivesWayWholeRatherThanDropTheLogo() = squeezedAttribution(560, showCredits = true, logoShown = false, creditsShown = false)
    @Test fun squeezedCreditsAloneKeepTheirFullHeight() = squeezedAttribution(560, showCredits = true, showBrand = false, logoShown = false)
    @Test fun squeezedLogoAloneStaysWholeWhenTheSheetGivesWay() = squeezedAttribution(420, showCredits = false, logoShown = true)
    @Test fun squeezedLogoAloneLeavesWithNoRoom() = squeezedAttribution(660, showCredits = false, logoShown = false)
    private fun squeezedAttribution(
        barHeight: Int,
        showCredits: Boolean,
        logoShown: Boolean,
        showBrand: Boolean = true,
        creditsShown: Boolean = showCredits
    ) {
        val tree = paparazzi.readSettledSemantics {
            KozmosMaterialTheme {
                KozmosAdaptiveMapShell(
                    modifier = Modifier.size(390.dp, 720.dp), map = {},
                    topBar = { Box(Modifier.fillMaxWidth().height(barHeight.dp)) },
                    attribution = {
                        KozmosMapAttribution(
                            credits = listOf(KozmosMapAttributionCredit("a", "Indoor contributors")),
                            showBrand = showBrand,
                            showCredits = showCredits
                        )
                    },
                    panel = { Box(Modifier.size(300.dp, 120.dp)) },
                    panelDetent = KozmosMapPanelDetent.Collapsed
                )
            }
        }
        val failures = mutableListOf<String>()
        fun expect(ok: Boolean, message: String) { if (!ok) failures += message }
        val logo = tree.merged.filter { it.description == "Pointr" }
        expect(logo.isNotEmpty() == logoShown, "logo shown ${logo.isNotEmpty()}, expected $logoShown: ${tree.names()}")
        for (node in logo) expect(node.frame.height - node.bounds.height < 1f, "the logo is cut, ${node.bounds} of ${node.frame}")
        // The copy the shell measures while the attribution has given way is never placed.
        val credit = tree.unmerged.filter { it.placed && "Indoor contributors" in it.texts }
        expect(credit.isNotEmpty() == creditsShown, "credits shown ${credit.isNotEmpty()}, expected $creditsShown")
        for (node in credit) expect(node.frame.height - node.bounds.height < 1f, "the credits are cut, ${node.bounds} of ${node.frame}")
        val scrolls = tree.unmerged.filter { it.scrollBy != null && it.horizontalScroll == null }
        expect(scrolls.isEmpty(), "a vertical scroll region at ${scrolls.map { it.frame }}")
        assertTrue("bar $barHeight, credits $showCredits, brand $showBrand:\n" + failures.joinToString("\n"), failures.isEmpty())
    }

    // Decision 246, one rule on every platform: on a tablet the credits show by default beside a side
    // panel, as on the web, and with too little room the brand gives way first and the credits keep
    // their full height (decision 58). A phone draws the logo alone, either way up and wherever its
    // panel is (decision 349): on its side, 851dp wide, too.
    @Test fun besideASidePanelTheCreditsShowByDefault() = sidePanelAttribution(app.cash.paparazzi.DeviceConfig.PIXEL_C, 100, logoShown = true)
    @Test fun besideASidePanelTheBrandGivesWayFirst() = sidePanelAttribution(app.cash.paparazzi.DeviceConfig.PIXEL_C, 440, logoShown = false)
    @Test fun aPhoneOnItsSideDrawsTheLogoAlone() = sidePanelAttribution(
        app.cash.paparazzi.DeviceConfig.PIXEL_5.copy(
            screenWidth = 2340, screenHeight = 1080, orientation = com.android.resources.ScreenOrientation.LANDSCAPE
        ), 40, logoShown = true, fill = true, creditsShown = false)
    private fun sidePanelAttribution(device: app.cash.paparazzi.DeviceConfig, barHeight: Int, logoShown: Boolean, fill: Boolean = false, creditsShown: Boolean = true) {
        paparazzi.unsafeUpdateConfig(deviceConfig = device)
        val tree = paparazzi.readSettledSemantics {
            KozmosMaterialTheme {
                KozmosAdaptiveMapShell(
                    modifier = if (fill) Modifier.fillMaxSize() else Modifier.size(1000.dp, 600.dp), map = {},
                    topBar = { Box(Modifier.fillMaxWidth().height(barHeight.dp)) },
                    attribution = {
                        KozmosMapAttribution(credits = listOf(KozmosMapAttributionCredit("a", "Indoor contributors")))
                    },
                    panel = { Box(Modifier.size(300.dp, 120.dp)) },
                    panelDetent = KozmosMapPanelDetent.Collapsed,
                    panelPresentation = KozmosMapPanelPresentation.Side
                )
            }
        }
        val failures = mutableListOf<String>()
        fun expect(ok: Boolean, message: String) { if (!ok) failures += message }
        val logo = tree.merged.filter { it.description == "Pointr" }
        expect(logo.isNotEmpty() == logoShown, "logo shown ${logo.isNotEmpty()}, expected $logoShown: ${tree.names()}")
        // The copy the shell measures while the brand has given way is never placed.
        val credit = tree.unmerged.filter { it.placed && "Indoor contributors" in it.texts }
        expect(credit.isNotEmpty() == creditsShown, "the credits beside a side panel, expected $creditsShown: ${tree.names()}")
        for (node in credit) expect(node.frame.height - node.bounds.height < 1f, "the credits are cut, ${node.bounds} of ${node.frame}")
        val scrolls = tree.unmerged.filter { it.scrollBy != null && it.horizontalScroll == null }
        expect(scrolls.isEmpty(), "a vertical scroll region at ${scrolls.map { it.frame }}")
        assertTrue("$device, bar $barHeight:\n" + failures.joinToString("\n"), failures.isEmpty())
    }

    // GAP-135's follow-up, after decision 296: two 120-wide corners on a phone are drawn over the
    // attribution, which rests level with them. However tall an opened direction card grows, the
    // attribution never reaches into it. Credits drawn alone, with the brand hidden, keep their
    // full height, and the corners leave only for want of their own; the logo with the credits
    // under it never drops the logo for them (decision 246), and gives way whole.
    @Test fun creditsAloneRestUnderTheCornersAndNeverReachTheTopBar() = attributionUnderCorners(showBrand = false)
    @Test fun theLogoUnderTheCornersNeverGivesWayToTheCredits() = attributionUnderCorners(showBrand = true)
    private fun attributionUnderCorners(showBrand: Boolean) {
        val reached = mutableSetOf<String>()
        val failures = mutableListOf<String>()
        var barHeight by mutableStateOf(300)
        // In a box, so the shell takes its own size rather than the window's.
        paparazzi.live(durationMillis = 15000, content = { Box {
            KozmosMaterialTheme {
                KozmosAdaptiveMapShell(
                    modifier = Modifier.size(390.dp, 720.dp), map = {},
                    topBar = { Box(Modifier.fillMaxWidth().height(barHeight.dp).semantics { contentDescription = "bar" }) },
                    attribution = {
                        KozmosMapAttribution(
                            credits = listOf(KozmosMapAttributionCredit("a", "Indoor contributors")),
                            showBrand = showBrand,
                            showCredits = true
                        )
                    },
                    controlsBottomStart = { Box(Modifier.size(120.dp, 44.dp).semantics { contentDescription = "start" }) },
                    controlsBottomEnd = { Box(Modifier.size(120.dp, 44.dp).semantics { contentDescription = "end" }) },
                    panel = { Box(Modifier.size(300.dp, 120.dp)) },
                    panelDetent = KozmosMapPanelDetent.Collapsed
                )
            }
        } }) {
            // Up to 560: past it, the card leaves less than the credits alone need even with no
            // corners, the extreme decision 58 leaves as it is.
            for (height in 300..560 step 20) {
                barHeight = height
                frames(8)
                val tree = read()
                // Settled, it holds still from one frame to the next.
                fun shape(read: com.kozmos.components.ReadSemantics) =
                    read.merged.map { it.description to it.frame }
                frames(4)
                if (shape(read()) != shape(tree)) failures += "bar $height: the layout never settles"
                val logo = tree.merged.filter { it.description == "Pointr" }.map { it.frame }
                // The copy the shell measures while the brand has given way is never placed,
                // and TalkBack, walking the merged tree, finds no second credit in it.
                val credits = tree.unmerged.filter { it.placed && "Indoor contributors" in it.texts }.map { it.frame }
                val spoken = tree.merged.count { "Indoor contributors" in it.texts }
                val bar = tree.named("bar").frame
                val corners = tree.names().containsAll(listOf("start", "end"))
                val state = "bar $height: logo $logo, credits $credits, top bar $bar, ${tree.names()}"
                if (showBrand && credits.isEmpty() && spoken == 0) {
                    // Given way whole: neither the logo nor the credits, and the corners stay.
                    if (logo.isNotEmpty()) failures += "the logo without the credits, $state"
                    reached += "none ${if (corners) "with corners" else "without corners"}"
                    continue
                }
                if (credits.size != 1 || spoken != 1) { failures += "one credit, $spoken spoken, $state"; continue }
                if (showBrand && logo.isEmpty()) failures += "the credits without the logo, $state"
                for (part in logo + credits) if (part.overlaps(bar)) failures += "the attribution reaches into the top bar, $state"
                if (corners && kotlin.math.abs(credits.single().bottom - tree.named("end").frame.bottom) > 2f) failures += "the credits do not rest level with the corners, $state"
                reached += "${if (logo.isNotEmpty()) "logo" else "credits"} ${if (corners) "with corners" else "without corners"}"
            }
        }
        val expectations = if (showBrand) listOf("logo with corners", "none with corners")
            else listOf("credits with corners", "credits without corners")
        for (expected in expectations)
            if (expected !in reached) failures += "the sweep never reached \"$expected\": $reached"
        assertTrue(failures.joinToString("\n"), failures.isEmpty())
    }

    // And the logo comes back once it fits again: after the text grows and shrinks back, and after
    // the shell narrows and widens back with a brand of words that wraps in between. The full
    // height used to be measured only while the brand showed, so it stayed at its largest. With
    // the credits on, the logo gives way with them, whole (decision 246); with them off, the
    // phone's default, it gives way alone, drawing nothing, and still comes back.
    @Test fun theLogoComesBackAfterATextRoundTrip() = roundTrip(text = true)
    @Test fun theLogoComesBackAfterAWidthRoundTrip() = roundTrip(text = false)
    @Test fun theLogoAloneComesBackAfterAWidthRoundTrip() = roundTrip(text = false, showCredits = false)
    private fun roundTrip(text: Boolean, showCredits: Boolean = true) {
        var fontScale by mutableFloatStateOf(1f)
        var width by mutableStateOf(390.dp)
        paparazzi.live(content = { Box {
            val density = LocalDensity.current
            CompositionLocalProvider(LocalDensity provides Density(density.density, fontScale)) {
                KozmosMaterialTheme {
                    KozmosAdaptiveMapShell(
                        modifier = Modifier.size(width, 720.dp), map = {},
                        // Half the band under the card is what the panel leaves the attribution:
                        // about 73 under a 430 card, 63 under a 450 one and 43 under a 510 one, on
                        // the test device: the last holds the brand of words on one line, not two.
                        topBar = {
                            Box(Modifier.fillMaxWidth().height(if (text) 430.dp else if (showCredits) 450.dp else 510.dp))
                        },
                        attribution = {
                            KozmosMapAttribution(
                                credits = listOf(KozmosMapAttributionCredit("a", "Indoor contributors")),
                                brand = if (text) null else ({
                                    Text("Pointr indoor maps partner", fontSize = 16.sp, lineHeight = 24.sp,
                                        modifier = Modifier.semantics { contentDescription = "Pointr" })
                                }),
                                showCredits = showCredits
                            )
                        },
                        panel = { Box(Modifier.size(300.dp, 120.dp)) },
                        panelDetent = KozmosMapPanelDetent.Collapsed
                    )
                }
            }
        } }) {
            // Settled, the logo and the sheet hold still from one frame to the next: a decision that
            // flipped them back and forth would show here.
            suspend fun settledLogo(step: String): Boolean {
                val seen = (0 until 6).map {
                    frames(2)
                    val tree = read()
                    tree.merged.any { node -> node.description == "Pointr" } to tree.named("Map details").frame
                }
                assertEquals("$step: the attribution settles, $seen", 1, seen.distinct().size)
                return seen.first().first
            }
            suspend fun settle() = frames(10)
            settle()
            assertTrue("the logo shows at first", settledLogo("at first"))
            if (text) fontScale = 2.5f else width = 200.dp
            settle()
            assertFalse("the logo gives way", settledLogo("given way"))
            if (text) fontScale = 1f else width = 390.dp
            settle()
            assertTrue("the logo comes back when it fits again", settledLogo("back"))
        }
    }

    private fun attributionLayout(direction: LayoutDirection, detent: KozmosMapPanelDetent) {
                var density = 1f
                var bottom = 0.0
                val tree = paparazzi.readSettledSemantics {
                    density = LocalDensity.current.density
                    CompositionLocalProvider(LocalLayoutDirection provides direction) {
                        KozmosMaterialTheme {
                            KozmosAdaptiveMapShell(
                                modifier = Modifier.size(360.dp, 720.dp), map = {},
                                attribution = { Box(Modifier.size(280.dp, 64.dp).semantics { contentDescription = "credits" }) },
                                controlsBottomStart = { Box(Modifier.size(100.dp, 44.dp).semantics { contentDescription = "start" }) },
                                controlsBottomEnd = { Box(Modifier.size(60.dp, 140.dp).semantics { contentDescription = "end" }) },
                                panel = { Box(Modifier.size(300.dp, 300.dp)) },
                                panelDetent = detent,
                                onCollisionInsetsChange = { bottom = it.bottom }
                            )
                        }
                    }
                }
                val map = tree.named("Map").bounds
                val credit = tree.named("credits").bounds
                val panel = tree.named("Map details").bounds
                assertEquals(64f, credit.height / density, 1f)
                assertEquals(map.center.x, credit.center.x, 1f)
                assertTrue(credit.top >= map.top)
                assertFalse("$credit overlaps $panel", credit.overlaps(panel))
                assertTrue(bottom >= (map.bottom - credit.top) / density - 1)
                if (detent == KozmosMapPanelDetent.Collapsed) {
                    for (id in listOf("start", "end")) {
                        assertEquals("the credits rest level with the $id corner", tree.named(id).bounds.bottom, credit.bottom, 1f)
                        assertEquals(16f, (panel.top - tree.named(id).bounds.bottom) / density, 1f)
                    }
                }
    }

    @Test fun cameraPaddingCanBeEnabled() = cameraPadding(true)
    private fun cameraPadding(pad: Boolean) {
            var bottom = -1.0
            paparazzi.readSettledSemantics {
                KozmosMaterialTheme {
                    KozmosAdaptiveMapShell(
                        modifier = Modifier.size(360.dp, 300.dp), map = {},
                        controlsBottomStart = { Box(Modifier.size(220.dp, 44.dp)) },
                        controlsBottomEnd = { Box(Modifier.size(144.dp, 160.dp)) },
                        bottomControlsPadCamera = pad,
                        onCollisionInsetsChange = { bottom = it.bottom }
                    )
                }
            }
            assertEquals(if (pad) 236.0 else 0.0, bottom, 1.0)
    }

    @Test fun hostedCornersWrapInLTR() = hostedCorners(LayoutDirection.Ltr)
    @Test fun hostedCornersWrapInRTL() = hostedCorners(LayoutDirection.Rtl)
    private fun hostedCorners(direction: LayoutDirection) {
            var density = 1f
            val tree = paparazzi.readSettledSemantics {
                density = LocalDensity.current.density
                CompositionLocalProvider(LocalLayoutDirection provides direction) {
                    KozmosMaterialTheme {
                        KozmosAdaptiveMapShell(
                            modifier = Modifier.size(360.dp, 300.dp),
                            map = {},
                            controlsBottomStart = {
                                Box(Modifier.size(220.dp, 44.dp).semantics { contentDescription = "start" })
                            },
                            controlsBottomEnd = {
                                Box(Modifier.size(144.dp, 160.dp).semantics { contentDescription = "end" })
                            }
                        )
                    }
                }
            }
            val map = tree.named("Map").bounds
            val a = tree.named("start").bounds
            val b = tree.named("end").bounds
            assertEquals(300f, map.height / density, 1f)
            assertFalse("$a overlaps $b", a.overlaps(b))
            for (rect in listOf(a, b)) {
                assertTrue(rect.left >= map.left && rect.top >= map.top)
                assertTrue(rect.right <= map.right && rect.bottom <= map.bottom)
                assertTrue(rect.height > 0)
            }
            assertEquals(if (direction == LayoutDirection.Ltr) 16f else 124f, (a.left - map.left) / density, 1f)
            assertEquals(if (direction == LayoutDirection.Ltr) 200f else 16f, (b.left - map.left) / density, 1f)
    }
}
