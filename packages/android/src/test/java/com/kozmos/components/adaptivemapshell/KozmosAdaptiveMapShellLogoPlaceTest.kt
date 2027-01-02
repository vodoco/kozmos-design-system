package com.kozmos.components.adaptivemapshell

import android.view.View
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.InputModeManager
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInRoot
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.UriHandler
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.semantics.SemanticsOwner
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.toSize
import app.cash.paparazzi.DeviceConfig
import com.android.resources.Density
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.ReadNode
import com.kozmos.components.live
import com.kozmos.components.mapattribution.KozmosMapAttribution
import com.kozmos.components.mapattribution.KozmosMapAttributionCredit
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.press
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosMapCollisionInsets
import kotlin.math.abs
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test

/**
 * Decisions 296 and 297. The map's logo and credits never move: they stand
 * centred at the bottom of the map, or 16 above the sheet and move with it,
 * in one box with and without controls and a status, which are drawn over
 * them. Every control keeps the place it has with no logo. And a side panel
 * opens at the start unless the product says otherwise.
 *
 * Each case hosts three shells of one size over each other: the logo alone,
 * the logo with every control, and the controls with no logo. The device is
 * one pixel to the dp, so what is read is in dp, and 1000 square: a taller
 * frame would be kept scaled down.
 */
class KozmosAdaptiveMapShellLogoPlaceTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    @Before fun aLargeDeviceOfOnePixelToTheDp() {
        paparazzi.unsafeUpdateConfig(
            deviceConfig = DeviceConfig.PIXEL_C.copy(screenWidth = 1000, screenHeight = 1000, density = Density.MEDIUM, xdpi = 160, ydpi = 160)
        )
    }

    /** Every frame is drawn to the end: enough for the dozen it takes to settle. */
    private val Short = 800L

    private data class Case(
        val width: Int,
        val height: Int,
        val detent: KozmosMapPanelDetent = KozmosMapPanelDetent.Medium,
        val corner: Int = 44,
        val cornerHeight: Int = 44,
        val direction: LayoutDirection = LayoutDirection.Ltr,
        /** With the panel asked for beside the map; else it is a sheet. */
        val beside: Boolean = false
    )

    private val phones = listOf(320, 360, 390, 430).flatMap { width ->
        listOf(KozmosMapPanelDetent.Collapsed, KozmosMapPanelDetent.Medium, KozmosMapPanelDetent.Large).flatMap { detent ->
            listOf(44 to 44, 104 to 48, 200 to 44, 60 to 140).map { (corner, height) -> Case(width, 800, detent, corner, height) }
        }
    } + Case(320, 800, corner = 200, direction = LayoutDirection.Rtl)

    private val tablets = listOf(744 to 1133, 1024 to 768, 1194 to 834).flatMap { (width, height) ->
        listOf(44 to 44, 200 to 44, 360 to 48, 60 to 140).map { (corner, tall) -> Case(width, height, corner = corner, cornerHeight = tall) }
    } + Case(1024, 768, corner = 360, direction = LayoutDirection.Rtl)

    private val sidePanels = tablets.map { it.copy(beside = true) }

    private val credits = listOf(
        KozmosMapAttributionCredit("indoor", "© Pointr indoor maps", "https://example.com/indoor"),
        KozmosMapAttributionCredit("outdoor", "© OpenStreetMap contributors", "https://example.com/osm")
    )

    /** What each shell laid out, by "shell/part", and what it told the camera. */
    private val seen = mutableMapOf<String, Rect>()
    private val insets = mutableMapOf<String, KozmosMapCollisionInsets>()

    private fun Modifier.report(id: String) = onGloballyPositioned { seen[id] = Rect(it.positionInRoot(), it.size.toSize()) }

    private fun part(id: String, width: Int, height: Int): @Composable () -> Unit =
        { Box(Modifier.size(width.dp, height.dp).report(id).semantics { contentDescription = id }) }

    @Composable private fun Shell(shell: String, case: Case, logo: Boolean, controls: Boolean) {
        KozmosAdaptiveMapShell(
            map = {},
            modifier = Modifier.wrapContentSize(Alignment.TopStart, unbounded = true).requiredSize(case.width.dp, case.height.dp),
            mapLabel = "$shell/map",
            attribution = if (logo) ({ Box(Modifier.report("$shell/logo")) { KozmosMapAttribution(credits) } }) else null,
            controls = if (controls) part("$shell/column", 44, 88) else null,
            controlsTopStart = if (controls) part("$shell/top start", 44, 44) else null,
            controlsTopEnd = if (controls) part("$shell/top end", 44, 44) else null,
            controlsBottomStart = if (controls) part("$shell/start", case.corner, case.cornerHeight) else null,
            controlsBottomEnd = if (controls) part("$shell/end", 44, 44) else null,
            status = if (controls) part("$shell/status", 100, 32) else null,
            panel = { Box(Modifier.fillMaxWidth().height(200.dp)) },
            panelLabel = "$shell/panel",
            panelDetent = case.detent,
            panelPresentation = if (case.beside) KozmosMapPanelPresentation.Side else KozmosMapPanelPresentation.Auto,
            onCollisionInsetsChange = { insets[shell] = it }
        )
    }

    /** Hosts the three shells for each of [cases] in turn and reads them once they hold still. */
    private fun forEach(cases: List<Case>, check: (Case, names: List<String>, frame: (String) -> Rect) -> Unit) {
        var shown by mutableStateOf<Case?>(null)
        paparazzi.live(durationMillis = 1000L + cases.size * 450, content = {
            shown?.let { case ->
                CompositionLocalProvider(LocalLayoutDirection provides case.direction) {
                    KozmosMaterialTheme {
                        key(case) {
                            Box(Modifier.fillMaxSize()) {
                                Shell("alone", case, logo = true, controls = false)
                                Shell("both", case, logo = true, controls = true)
                                Shell("none", case, logo = false, controls = true)
                            }
                        }
                    }
                }
            }
        }) {
            for (next in cases) {
                seen.clear(); insets.clear()
                shown = next
                frames(12)
                val tree = read()
                check(next, tree.names()) { tree.named(it).frame }
            }
        }
    }

    private fun assertSame(expected: Rect?, actual: Rect?, message: String) {
        val near = expected != null && actual != null && listOf(
            expected.left - actual.left, expected.top - actual.top, expected.right - actual.right, expected.bottom - actual.bottom
        ).all { abs(it) <= 0.5f }
        assertTrue("$message: $expected, now $actual", near)
    }

    // The logo and credits never move

    /** On a phone: one box alone and with every control and a status, at every width and detent. */
    @Test fun onAPhoneTheLogoKeepsItsPlaceWithControlsAndAStatus() = theLogoKeepsItsPlace(phones)

    /** On a tablet it is on the sheet, as on a phone (decision 349). */
    @Test fun onATabletTheLogoKeepsItsPlaceWithControlsAndAStatus() = theLogoKeepsItsPlace(tablets)

    /** Beside a side panel, where the credits show under it: the same. */
    @Test fun besideASidePanelTheCreditsKeepTheirPlaceWithControlsAndAStatus() = theLogoKeepsItsPlace(sidePanels)

    private fun theLogoKeepsItsPlace(cases: List<Case>) = forEach(cases) { case, _, frame ->
        val map = frame("both/map")
        val among = seen["both/logo"]
        assertSame(seen["alone/logo"], among, "$case: the logo moved for the controls and the status")
        assertEquals("$case: the logo is off the map's centre", map.center.x, among!!.center.x, 0.5f)
        val edge = if (case.beside) map.bottom else frame("both/panel").top
        assertEquals("$case: the logo is not 16 above the ${if (case.beside) "map's edge" else "sheet"}", edge - 16f, among.bottom, 0.5f)
    }

    // Every control keeps its place

    /**
     * The top corners, the column, both bottom corners and the status stand
     * where they do with no logo, and are on offer as they are there. At the
     * largest detent the logo keeps the sheet from reaching it, so the
     * sheet's own edge differs: left out.
     */
    @Test fun everyControlStandsWhereItDoesWithNoLogo() =
        forEach(phones.filter { it.detent != KozmosMapPanelDetent.Large } + tablets + sidePanels) { case, names, frame ->
            if (!case.beside) assertEquals("$case: the sheets differ, so nothing here compares", frame("none/panel").top, frame("both/panel").top, 0.5f)
            for (id in listOf("top start", "top end", "column", "start", "end", "status")) {
                assertSame(seen["none/$id"], seen["both/$id"], "$case: the logo moved the $id")
                assertTrue("$case: the $id is not on offer: $names", "both/$id" in names && "none/$id" in names)
            }
        }

    /**
     * The top corners, the status and the column take the logo's room too:
     * they leave for want of height alone. In 100 the top corners' 44 fits
     * its 68 with no logo, in 130 the status's 32 the 38 under them, and in
     * 200 a column of 80 the 108 there.
     */
    @Test fun theLogoTakesNoRoomFromTheControlsOrTheStatus() {
        val what = listOf(100 to "top start", 130 to "status", 200 to "column")
        for (logo in listOf(false, true)) for ((height, id) in what) {
            seen.clear()
            paparazzi.live(durationMillis = Short, content = {
                KozmosMaterialTheme {
                    Box(Modifier.fillMaxSize()) {
                        KozmosAdaptiveMapShell(
                            map = {}, modifier = Modifier.requiredSize(390.dp, height.dp),
                            attribution = if (logo) ({ Box(Modifier.size(200.dp, 20.dp)) }) else null,
                            controlsTopStart = part("top start", 44, 44),
                            controls = if (id == "column") part("column", 44, 80) else null,
                            status = if (id == "status") ({
                                Box(Modifier.size(160.dp, 32.dp).background(Color.Magenta).report("status"))
                            }) else null
                        )
                    }
                }
            }) {
                frames(12)
                val shown = when (id) {
                    // Not drawn, a status keeps its semantics, so its pixels say.
                    "status" -> null
                    else -> id in read().names()
                }
                if (shown != null) assertTrue("$height tall, logo $logo: the $id has room and is not drawn", shown)
            }
            if (id == "status") {
                val centre = seen.getValue("status").center
                assertEquals("$height tall, logo $logo: the status has room and is not drawn",
                    DrawnPixels.hex(Color.Magenta.toArgb()), DrawnPixels.hex(drawn().argb(centre.x.toInt(), centre.y.toInt())))
            }
        }
    }

    private fun drawn(): DrawnPixels = DrawnPixels(checkNotNull(frames.last) { "nothing was drawn" })

    // The credits' line

    private fun wide(count: Int) = (1..count).map { KozmosMapAttributionCredit("$it", "© Contributor number $it of the map") }

    /** The credits' line in a wide shell, with [corner]-wide bottom corners. */
    private fun line(width: Int, credits: List<KozmosMapAttributionCredit>, corner: Int? = null): ReadNode {
        var line: ReadNode? = null
        paparazzi.live(durationMillis = Short, content = {
            KozmosMaterialTheme {
                Box(Modifier.fillMaxSize()) {
                    KozmosAdaptiveMapShell(
                        map = {}, modifier = Modifier.requiredSize(width.dp, 700.dp),
                        attribution = { KozmosMapAttribution(credits) },
                        controlsBottomStart = corner?.let { part("start", it, 48) },
                        controlsBottomEnd = corner?.let { part("end", it, 48) }
                    )
                }
            }
        }) {
            frames(12)
            line = read().unmerged.single { it.placed && it.horizontalScrollMax != null }
        }
        return line!!
    }

    /** The credits have the map's whole width: a long line is whole where it scrolled between two wide corners. */
    @Test fun controlsNoLongerCutTheCreditsLine() {
        for (corner in listOf(44, 300, 420)) {
            val line = line(1024, wide(4), corner)
            assertTrue("corners $corner: the line is too short to prove anything, ${line.frame}", line.frame.width > 600)
            assertEquals("corners $corner: the credits are cut to ${line.frame.width}", 0f, line.horizontalScrollMax!!, 0f)
        }
    }

    /** Their row spans the map, and what is beside the credits is the map's: the line is only as wide as they are, and centred. */
    @Test fun theCreditsLineIsOnlyAsWideAsTheCredits() {
        val line = line(1024, credits)
        assertTrue("the line takes the map's presses beside the credits: ${line.frame}", line.frame.width < 400)
        assertEquals("the credits are cut", 0f, line.horizontalScrollMax!!, 0f)
        assertEquals(line(1024, wide(4)).frame.center.x, line.frame.center.x, 1f)
    }

    /** A line longer than the map still scrolls sideways in the map's width, centred there and resting at its start. */
    @Test fun creditsWiderThanTheMapStillScroll() {
        val line = line(744, wide(6))
        assertTrue("the credits do not overflow, so nothing here is proven", line.horizontalScrollMax!! > 40f)
        assertEquals("the line has less than the map's width", 744f - 32 - 16, line.frame.width, 1f)
        assertEquals("the line does not rest at its start", 0f, line.horizontalScroll!!.first, 0f)
    }

    // What is over what

    private val yellow = Color(0xFFFFD500)
    private val cyan = Color(0xFF00B8D4)

    /** Where they meet, the corner and the status are what is drawn, whole. */
    @Test fun theCornersAndTheStatusAreDrawnOverTheLogo() {
        fun block(id: String, width: Int, height: Int, colour: Color): @Composable () -> Unit =
            { Box(Modifier.size(width.dp, height.dp).background(colour).report(id)) }
        for (direction in LayoutDirection.values()) for (over in listOf("corner", "status")) {
            seen.clear()
            paparazzi.live(durationMillis = Short, content = {
                CompositionLocalProvider(LocalLayoutDirection provides direction) {
                    KozmosMaterialTheme {
                        Box(Modifier.fillMaxSize()) {
                            KozmosAdaptiveMapShell(
                                map = {}, modifier = Modifier.requiredSize(320.dp, 600.dp),
                                attribution = block("logo", 280, 60, cyan),
                                controlsBottomStart = if (over == "corner") block("corner", 200, 44, yellow) else null,
                                status = if (over == "status") block("status", 160, 32, yellow) else null
                            )
                        }
                    }
                }
            }) { frames(12) }
            val logo = seen.getValue("logo")
            val top = seen.getValue(over)
            assertTrue("$direction: the $over does not meet the logo, $top and $logo", top.overlaps(logo) && top.bottom == logo.bottom)
            val pixels = drawn()
            fun allOf(rect: Rect, colour: Color) = (rect.left.toInt() + 1 until rect.right.toInt() - 1 step 3).all { x ->
                (rect.top.toInt() + 1 until rect.bottom.toInt() - 1 step 3).all { y -> DrawnPixels.matches(pixels.argb(x, y), colour.toArgb(), 2) }
            }
            assertTrue("$direction: the logo is drawn over the $over", allOf(top, yellow))
            assertTrue("$direction: the logo is not under the $over", allOf(Rect(logo.left, logo.top, logo.right, top.top), cyan))
        }
    }

    /** What a press lands on, in a wide shell whose credits are links. */
    private fun presses(
        width: Int = 744,
        corner: Int? = null,
        cornerPresses: Boolean = false,
        status: Pair<Int, Int>? = 400 to 60,
        statusPresses: Boolean = false,
        at: (link: Rect) -> List<Offset>
    ): List<String> {
        val pressed = mutableListOf<String>()
        seen.clear()
        paparazzi.live(durationMillis = 1600, content = {
            CompositionLocalProvider(LocalUriHandler provides object : UriHandler { override fun openUri(uri: String) { pressed += "credit" } }) {
                KozmosMaterialTheme {
                    Box(Modifier.fillMaxSize()) {
                        KozmosAdaptiveMapShell(
                            map = { Box(Modifier.fillMaxSize().pointerInput(Unit) { detectTapGestures { pressed += "map" } }) },
                            modifier = Modifier.requiredSize(width.dp, 700.dp),
                            attribution = { KozmosMapAttribution(credits, showCredits = true) },
                            controlsBottomStart = corner?.let { { Box(Modifier.size(it.dp, 60.dp).report("corner")
                                .then(if (cornerPresses) Modifier.pointerInput(Unit) { detectTapGestures { pressed += "corner" } } else Modifier)) } },
                            controlsBottomEnd = corner?.let { { Box(Modifier.size(it.dp, 60.dp).report("end")
                                .pointerInput(Unit) { detectTapGestures { pressed += "end" } }) } },
                            status = status?.let { (w, h) -> { Box(Modifier.size(w.dp, h.dp).report("status")
                                .then(if (statusPresses) Modifier.pointerInput(Unit) { detectTapGestures { pressed += "status" } } else Modifier)) } }
                        )
                    }
                }
            }
        }) {
            frames(12)
            val link = read().merged.single { it.placed && it.texts == listOf("© Pointr indoor maps") }.frame
            for (point in at(link)) press(point, Press.Finger)
            frames(10)
        }
        return pressed
    }

    /** All a drawn status draws takes the press, a credit's link under it or the map; what is in it works. */
    @Test fun aPressOnAStatusIsTheStatuss() {
        val points = { link: Rect -> listOf(link.center, Offset(seen.getValue("status").left + 4, seen.getValue("status").center.y)) }
        assertEquals("a press went through the status", emptyList<String>(), presses(at = points))
        assertEquals("what is in the status does not work", listOf("status", "status"), presses(statusPresses = true, at = points))
    }

    /** The empty space beside a status in its row is the map's. */
    @Test fun aPressBesideAStatusIsTheMaps() = assertEquals(
        listOf("map", "map"),
        presses(statusPresses = true) { val pill = seen.getValue("status"); listOf(Offset(pill.left - 20, pill.center.y), Offset(pill.right + 20, pill.center.y)) }
    )

    /** With no middle slot a status is not drawn, and takes nothing: a press where it would be is what is there. */
    @Test fun aStatusThatIsNotDrawnTakesNoPress() = assertEquals(
        listOf("map", "credit"),
        presses(width = 360, corner = 124, status = 90 to 60, statusPresses = true) { link ->
            val pill = seen.getValue("status")
            assertTrue("the status is not where the press lands: $pill, $link", pill.overlaps(link))
            // On the logo, a picture the map is pressed through, and on the
            // link, between the corners, which end at 140 and start at 220.
            listOf(Offset(pill.center.x, pill.top + 20), Offset(maxOf(pill.left, link.left, 140f) + 4, link.center.y))
        }
    )

    /** A corner over a credit keeps the press, with an action of its own or none. */
    @Test fun aPressWhereACornerCoversACreditIsTheCorners() {
        val point = { link: Rect ->
            assertTrue("the corner does not cover the link", seen.getValue("corner").contains(link.center))
            listOf(link.center)
        }
        assertEquals(listOf("corner"), presses(corner = 340, cornerPresses = true, status = null, at = point))
        assertEquals("a press went through the corner", emptyList<String>(), presses(corner = 340, status = null, at = point))
    }

    /** Both corners keep their presses, the end one too, which stands outside the box their one name keeps to. */
    @Test fun bothCornersStillTakeTheirPresses() = assertEquals(
        listOf("corner", "end"),
        presses(corner = 60, cornerPresses = true, status = null) { listOf(seen.getValue("corner").center, seen.getValue("end").center) }
    )

    /** Beside the credits, and beside the logo over them, a press is the map's. */
    @Test fun aPressBesideTheCreditsIsTheMaps() = assertEquals(
        listOf("map", "map"),
        presses(status = null) { link -> listOf(Offset(link.left - 60, link.center.y), Offset(link.left + 10, link.top - 24)) }
    )

    // The camera

    /** The camera is padded for the logo where it stands: the same with a status and with corners that meet it as with neither. */
    @Test fun theCameraIsPaddedForTheLogoAloneWhateverIsOverIt() = forEach(phones + tablets + sidePanels) { case, _, frame ->
        assertEquals("$case: what is over the logo moved the camera", insets.getValue("alone").bottom, insets.getValue("both").bottom, 0.5)
        assertEquals("$case: the camera is not padded to the logo's top", (frame("both/map").bottom - seen.getValue("both/logo").top).toDouble(), insets.getValue("both").bottom, 0.5)
    }

    // Giving way

    /**
     * The logo gives way for want of height alone, under a tall top bar: the
     * same with corners over it as with none, and it holds still. A choice
     * that fed back on itself would go on changing.
     */
    @Test fun theLogoGivesWayForHeightAloneAndSettles() {
        val gave = mutableMapOf<Boolean, List<Boolean>>()
        val bars = (440..680 step 8).toList()
        for (corners in listOf(false, true)) {
            var bar by mutableStateOf(bars.first())
            val shown = mutableListOf<Boolean>()
            paparazzi.live(durationMillis = 1000L + bars.size * 500, content = {
                KozmosMaterialTheme {
                    Box(Modifier.fillMaxSize()) {
                        KozmosAdaptiveMapShell(
                            map = {}, modifier = Modifier.requiredSize(360.dp, 800.dp),
                            topBar = { Box(Modifier.fillMaxWidth().height(bar.dp)) },
                            attribution = { KozmosMapAttribution(credits, showCredits = true) },
                            controlsBottomStart = if (corners) part("start", 200, 44) else null,
                            controlsBottomEnd = if (corners) part("end", 44, 44) else null,
                            panel = { Box(Modifier.fillMaxWidth().height(120.dp)) },
                            panelDetent = KozmosMapPanelDetent.Collapsed
                        )
                    }
                }
            }) {
                for (next in bars) {
                    bar = next
                    frames(8)
                    val held = (0 until 5).map { frames(1); read().names().contains("Pointr") }.distinct()
                    assertEquals("bar $next, corners $corners: the logo never settles", 1, held.size)
                    shown += held.single()
                }
            }
            gave[corners] = shown
        }
        assertTrue("the sweep never reached both: ${gave[false]}", gave[false]!!.distinct().size == 2)
        assertEquals("the corners decided when the logo gives way", gave[false], gave[true])
        assertEquals("the logo came back under a taller bar", gave[false]!!.sortedDescending(), gave[false])
    }

    // TalkBack

    /**
     * The nodes TalkBack is given: Compose leaves out what later nodes cover
     * whole, and everything inside it. Its own walk, by reflection: nothing
     * public says it.
     */
    private fun uncovered(view: View): Set<Int> {
        val owner = (view as ViewRootForTest).semanticsOwner
        val walk = Class.forName("androidx.compose.ui.platform.AndroidComposeViewAccessibilityDelegateCompat_androidKt")
            .getMethod("access\$getAllUncoveredSemanticsNodesToMap", SemanticsOwner::class.java)
        @Suppress("UNCHECKED_CAST")
        return (walk.invoke(null, owner) as Map<Int, *>).keys
    }

    /** What TalkBack reads, by its words, with [status] and [start] over the credits. */
    private fun spoken(
        width: Int,
        showBrand: Boolean = true,
        showCredits: Boolean? = true,
        status: Pair<Int, Int>? = null,
        start: Pair<Int, Int>? = null,
        end: Pair<Int, Int>? = null,
        direction: LayoutDirection = LayoutDirection.Ltr,
        sheet: Boolean = false
    ): Map<String, Rect> {
        var spoken = emptyMap<String, Rect>()
        paparazzi.live(durationMillis = Short, content = {
            CompositionLocalProvider(LocalLayoutDirection provides direction) {
                KozmosMaterialTheme {
                    Box(Modifier.fillMaxSize()) {
                        KozmosAdaptiveMapShell(
                            map = {}, modifier = Modifier.requiredSize(width.dp, 700.dp),
                            attribution = { KozmosMapAttribution(credits, showBrand = showBrand, showCredits = showCredits) },
                            controlsBottomStart = start?.let { part("Start corner", it.first, it.second) },
                            controlsBottomEnd = end?.let { part("End corner", it.first, it.second) },
                            status = status?.let { part("Route notice", it.first, it.second) },
                            panel = if (sheet) ({ Box(Modifier.fillMaxWidth().height(200.dp)) }) else null
                        )
                    }
                }
            }
        }) {
            frames(12)
            val given = uncovered(view)
            spoken = read().merged.filter { it.id in given && it.placed }
                .mapNotNull { node -> (node.description ?: node.texts.firstOrNull())?.let { it to node.frame } }.toMap()
        }
        return spoken
    }

    private val links = credits.map { it.label }

    /** Between two corners that do not reach them, the logo and the credits are read: the corners' one name spans the map and hid them. */
    @Test fun talkBackReadsTheLogoAndCreditsBetweenTheCorners() {
        for (direction in LayoutDirection.values()) {
            val logo = spoken(360, showCredits = null, start = 44 to 44, end = 44 to 44, direction = direction)
            assertTrue("$direction, a phone's logo: ${logo.keys}", logo.keys.containsAll(listOf("Pointr", "Map corner controls", "Start corner", "End corner")))
            val alone = spoken(744, showBrand = false, start = 44 to 44, end = 44 to 44, direction = direction)
            assertTrue("$direction, credits alone: ${alone.keys}", alone.keys.containsAll(links + listOf("Map corner controls", "Start corner", "End corner")))
            // Read by place, from the start: the corners' name first, as before.
            val name = alone.getValue("Map corner controls")
            val shell = 744f
            val (corners, first) = if (direction == LayoutDirection.Ltr) name.left to links.minOf { alone.getValue(it).left }
                else shell - name.right to links.minOf { shell - alone.getValue(it).right }
            assertTrue("$direction: the corners are not read before the credits, $alone", corners < first)
        }
    }

    /** With only an end corner its name is still read first, and hides nothing. */
    @Test fun talkBackReadsTheCornersNameBeforeTheCreditsWithOnlyAnEndCorner() {
        val read = spoken(744, showBrand = false, end = 44 to 44)
        assertTrue("${read.keys}", read.keys.containsAll(links + listOf("Map corner controls", "End corner")))
        assertTrue("$read", read.getValue("Map corner controls").left < links.minOf { read.getValue(it).left })
    }

    /**
     * A credit's link is still reached under a status or a corner that covers
     * it whole, over a sheet too, whose handle is 48dp tall to TalkBack; and
     * what covers it, and the handle, are read as well.
     */
    @Test fun talkBackReachesTheCreditsUnderWhatCoversThemWhole() {
        for (showBrand in listOf(true, false)) {
            val under = listOf(
                "a notice" to spoken(744, showBrand, status = 600 to 120),
                "a corner" to spoken(744, showBrand, start = 640 to 120),
                "a notice over a sheet" to spoken(500, showBrand, status = 440 to 120, sheet = true),
                "a pill over a sheet" to spoken(360, showBrand, status = 160 to 32, start = 44 to 44, end = 44 to 44, sheet = true),
                "a corner over a sheet" to spoken(320, showBrand, start = 200 to 44, end = 44 to 44, sheet = true)
            )
            for ((what, read) in under) {
                val state = "$what, logo $showBrand: ${read.keys}"
                assertTrue(state, read.keys.containsAll(links))
                assertTrue(state, "Route notice" in read.keys || "Start corner" in read.keys)
                assertEquals(state, "sheet" in what, "Panel height" in read.keys)
            }
        }
    }

    // A hardware keyboard

    @OptIn(ExperimentalComposeUiApi::class)
    private val keyboard = object : InputModeManager {
        override val inputMode = InputMode.Keyboard
        override fun requestInputMode(inputMode: InputMode) = false
    }

    /**
     * A keyboard's focus never sits unseen: while a credit's link has it the
     * status moves off the credits, 16 above them, and the credits come in
     * front of a corner that covers them. Both go back when it leaves.
     */
    @Test fun aKeyboardsFocusIsNeverUnderAStatusOrACorner() {
        for (over in listOf("status", "corner")) for (focus in listOf(false, true)) {
            seen.clear()
            var rested: Rect? = null
            var link = Rect.Zero
            paparazzi.live(durationMillis = 2000, content = {
                CompositionLocalProvider(LocalInputModeManager provides keyboard) {
                    KozmosMaterialTheme {
                        Box(Modifier.fillMaxSize()) {
                            KozmosAdaptiveMapShell(
                                map = {}, modifier = Modifier.requiredSize(744.dp, 700.dp),
                                attribution = { Box(Modifier.report("credits")) { KozmosMapAttribution(credits) } },
                                controlsBottomStart = if (over == "corner") ({ Box(Modifier.size(360.dp, 60.dp).background(yellow).report("corner")) }) else null,
                                controlsBottomEnd = { Box(Modifier.size(44.dp).clickable {}.semantics { contentDescription = "Zoom" }) },
                                status = if (over == "status") ({ Box(Modifier.size(400.dp, 60.dp).background(yellow).report("status")) }) else null
                            )
                        }
                    }
                }
            }) {
                frames(12)
                rested = seen[over]
                fun first() = read().merged.single { it.placed && it.texts == listOf(links.first()) }
                link = first().frame
                assertTrue("the $over does not cover the link, so nothing is proven", rested!!.contains(link.center))
                if (focus) {
                    first().requestFocus!!.invoke()
                    frames(6)
                    assertEquals("the link did not take the focus", true, first().focused)
                    if (over == "status") {
                        assertEquals("the status is not 16 above the credits", 16f, seen.getValue("credits").top - seen.getValue("status").bottom, 1f)
                        read().named("Zoom").requestFocus!!.invoke()
                        frames(6)
                        assertSame(rested, seen["status"], "the status did not come back when the focus left")
                        first().requestFocus!!.invoke()
                        frames(6)
                    }
                    assertSame(link, first().frame, "the credits moved for the focus")
                }
            }
            val pixels = drawn()
            val covered = (link.left.toInt() + 2 until link.right.toInt() - 2).all { x ->
                (link.top.toInt() + 1 until link.bottom.toInt() - 1).all { y -> DrawnPixels.matches(pixels.argb(x, y), yellow.toArgb(), 2) }
            }
            assertEquals("the $over, focus in the credits $focus: the link is ${if (covered) "covered" else "seen"}", !focus, covered)
        }
    }

    // The side panel's side (decision 297)

    @Composable private fun Sides(width: Int, end: Boolean) {
        val column = part("column", 44, 88)
        val panel: @Composable () -> Unit = { Box(Modifier.fillMaxWidth().height(200.dp)) }
        val modifier = Modifier.requiredSize(width.dp, 700.dp)
        // Beside a tablet's map only where it is asked for (decision 337).
        val presentation = if (width >= 600) KozmosMapPanelPresentation.Side else KozmosMapPanelPresentation.Auto
        if (end) KozmosAdaptiveMapShell(map = {}, modifier = modifier, controls = column, panel = panel, panelPresentation = presentation,
            panelPlacement = KozmosMapPanelPlacement.End, onCollisionInsetsChange = { insets["shell"] = it })
        else KozmosAdaptiveMapShell(map = {}, modifier = modifier, controls = column, panel = panel, panelPresentation = presentation,
            onCollisionInsetsChange = { insets["shell"] = it })
    }

    private fun sides(width: Int, check: (state: String, map: Rect, panel: Rect, atStart: Boolean, ltr: Boolean) -> Unit) {
        for (direction in LayoutDirection.values()) for (end in listOf(false, true)) {
            seen.clear(); insets.clear()
            paparazzi.live(durationMillis = Short, content = {
                CompositionLocalProvider(LocalLayoutDirection provides direction) {
                    KozmosMaterialTheme { Box(Modifier.fillMaxSize()) { Sides(width, end) } }
                }
            }) {
                frames(12)
                val tree = read()
                check("$direction, ${if (end) "asked for the end" else "unasked"}", tree.named("Map").frame, tree.named("Map details").frame,
                    !end, direction == LayoutDirection.Ltr)
            }
        }
    }

    /** Unasked, the start: the left, and right to left the right; the controls column and the camera's padding with it. `End` is the way back. */
    @Test fun aSidePanelOpensAtTheStartUnlessAskedForTheEnd() = sides(1024) { state, map, panel, atStart, ltr ->
        val left = atStart == ltr
        val column = seen.getValue("column")
        assertEquals("$state: the panel is at the wrong side, $panel", 16f, if (left) panel.left - map.left else map.right - panel.right, 1f)
        assertEquals("$state: the column is not across from the panel, $column", 16f, if (left) map.right - column.right else column.left - map.left, 1f)
        val padded = insets.getValue("shell")
        assertEquals("$state: the camera is not padded for the panel, $padded", 416.0 + 32, if (left) padded.left else padded.right, 0.5)
        assertEquals("$state: $padded", 0.0, if (left) padded.right else padded.left, 0.5)
    }

    /**
     * Over a sheet the panel has no side, and the `controls` column still
     * stands across from the one named: unasked it is at the end, as the web
     * always draws it, and with `End` at the start, as before decision 297.
     */
    @Test fun overASheetTheColumnStandsAtTheEndUnlessTheEndIsAskedFor() = sides(390) { state, map, _, atStart, ltr ->
        val column = seen.getValue("column")
        assertEquals("$state: the column is at the wrong side, $column", 16f, if (atStart == ltr) map.right - column.right else column.left - map.left, 1f)
    }

    /** The recipe with both (decision 297): Exit building above the map's information at the top end, clear of the panel at the start. */
    @Test fun theTopEndHoldsExitAboveInformation() {
        for (direction in LayoutDirection.values()) for (width in listOf(390, 1024)) {
            seen.clear()
            var map = Rect.Zero
            paparazzi.live(durationMillis = Short, content = {
                CompositionLocalProvider(LocalLayoutDirection provides direction) {
                    KozmosMaterialTheme {
                        Box(Modifier.fillMaxSize()) {
                            KozmosAdaptiveMapShell(
                                map = {}, modifier = Modifier.requiredSize(width.dp, 700.dp),
                                controlsTopEnd = {
                                    Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                        part("exit", 140, 48)()
                                        part("information", 48, 48)()
                                    }
                                },
                                controls = part("column", 48, 48),
                                panel = { Box(Modifier.fillMaxWidth().height(200.dp).report("panel")) }
                            )
                        }
                    }
                }
            }) { frames(12); map = read().named("Map").frame }
            val state = "$direction, $width"
            val exit = seen.getValue("exit")
            val information = seen.getValue("information")
            fun toEnd(rect: Rect) = if (direction == LayoutDirection.Ltr) map.right - rect.right else rect.left - map.left
            assertEquals("$state: Exit is not at the top end", 16f, toEnd(exit), 1f)
            assertEquals("$state: Exit is not 16 under the top", 16f, exit.top - map.top, 1f)
            assertEquals("$state: Information is not under Exit's end", 16f, toEnd(information), 1f)
            assertEquals("$state: Information is not 8 under Exit", 8f, information.top - exit.bottom, 1f)
            assertEquals("$state: the column is not under both", 16f, seen.getValue("column").top - information.bottom, 1f)
            assertTrue("$state: the panel is under Exit", !exit.overlaps(seen.getValue("panel")))
        }
    }
}
