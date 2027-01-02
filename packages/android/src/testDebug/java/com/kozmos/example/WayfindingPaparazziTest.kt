package com.kozmos.example

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.ComposeView
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.HtmlReportWriter
import app.cash.paparazzi.Paparazzi
import app.cash.paparazzi.SnapshotHandler
import app.cash.paparazzi.SnapshotVerifier
import com.android.resources.Density
import com.android.resources.ScreenOrientation
import com.kozmos.components.CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE
import com.kozmos.components.freeComposesDispatcher
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Rule
import org.junit.Test
import java.lang.reflect.Method
import java.lang.reflect.Proxy

/**
 * The directions example on every screen (decisions 336, 337 and 349): a
 * place, From asked first, From and To, and the route, on a phone and a
 * tablet either way up, as `Wayfinding.stories.tsx` draws them.
 */
class WayfindingPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(snapshotHandler = settled(CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)).also { freeComposesDispatcher() }

    private fun draw(width: Int, height: Int, start: WayfindingState, blueDot: Boolean = false, rtl: Boolean = false) {
        paparazzi.unsafeUpdateConfig(
            deviceConfig = DeviceConfig.PIXEL_C.copy(
                screenWidth = width * 2, screenHeight = height * 2, density = Density.XHIGH, xdpi = 320, ydpi = 320,
                orientation = if (width > height) ScreenOrientation.LANDSCAPE else ScreenOrientation.PORTRAIT
            )
        )
        // The map is told where the sheet stands after the first frame, and
        // moves its camera: what is kept is the last of these.
        paparazzi.gif(ComposeView(paparazzi.context).apply {
            setContent {
                CompositionLocalProvider(
                    LocalKozmosAnimatorScale provides 0f,
                    LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr
                ) { KozmosMaterialTheme { Wayfinding(blueDot = blueDot, start = start) } }
            }
        }, end = 800, fps = 20)
    }

    private fun phone(start: WayfindingState, blueDot: Boolean = false, rtl: Boolean = false) = draw(390, 844, start, blueDot, rtl)
    private fun phoneOnItsSide(start: WayfindingState, blueDot: Boolean = false, rtl: Boolean = false) = draw(844, 390, start, blueDot, rtl)
    private fun tablet(start: WayfindingState, rtl: Boolean = false) = draw(834, 1194, start, rtl = rtl)
    private fun tabletOnItsSide(start: WayfindingState, rtl: Boolean = false) = draw(1194, 834, start, rtl = rtl)

    @Test fun phonePlace() = phone(WayfindingStates.Place)
    @Test fun phoneAsksFrom() = phone(WayfindingStates.AsksFrom)
    @Test fun phoneFromAndTo() = phone(WayfindingStates.FromAndTo)
    @Test fun phoneRoute() = phone(WayfindingStates.Route)
    @Test fun phoneRouteRightToLeft() = phone(WayfindingStates.Route, rtl = true)
    @Test fun phoneWithABlueDotPlace() = phone(WayfindingStates.Place, blueDot = true)
    @Test fun phoneWithABlueDotRoute() = phone(WayfindingStates.LiveRoute, blueDot = true)

    @Test fun phoneOnItsSidePlace() = phoneOnItsSide(WayfindingStates.Place)
    @Test fun phoneOnItsSideAsksFrom() = phoneOnItsSide(WayfindingStates.AsksFrom)
    @Test fun phoneOnItsSideFromAndTo() = phoneOnItsSide(WayfindingStates.FromAndTo)
    @Test fun phoneOnItsSideRoute() = phoneOnItsSide(WayfindingStates.Route)
    @Test fun phoneOnItsSideSteps() = phoneOnItsSide(WayfindingStates.Route.copy(stepsOpen = true))
    @Test fun phoneOnItsSideRouteRightToLeft() = phoneOnItsSide(WayfindingStates.Route, rtl = true)
    @Test fun phoneOnItsSideWithABlueDotRoute() = phoneOnItsSide(WayfindingStates.LiveRoute, blueDot = true)
    @Test fun phoneOnItsSideInformation() = phoneOnItsSide(WayfindingStates.Route.copy(information = true))

    @Test fun tabletPlace() = tablet(WayfindingStates.Place)
    @Test fun tabletAsksFrom() = tablet(WayfindingStates.AsksFrom)
    @Test fun tabletFromAndTo() = tablet(WayfindingStates.FromAndTo)
    @Test fun tabletRoute() = tablet(WayfindingStates.Route)
    @Test fun tabletRouteRightToLeft() = tablet(WayfindingStates.Route, rtl = true)
    @Test fun tabletInformation() = tablet(WayfindingStates.Place.copy(information = true))

    @Test fun tabletOnItsSidePlace() = tabletOnItsSide(WayfindingStates.Place)
    @Test fun tabletOnItsSideAsksFrom() = tabletOnItsSide(WayfindingStates.AsksFrom)
    @Test fun tabletOnItsSideFromAndTo() = tabletOnItsSide(WayfindingStates.FromAndTo)
    @Test fun tabletOnItsSideRoute() = tabletOnItsSide(WayfindingStates.Route)
    @Test fun tabletOnItsSideRouteRightToLeft() = tabletOnItsSide(WayfindingStates.Route, rtl = true)
    @Test fun tabletOnItsSideInformation() = tabletOnItsSide(WayfindingStates.Place.copy(information = true))
}

/**
 * Paparazzi's own handler, handed the last frame of each film as one picture.
 * A [Proxy], as `KeptFrames` is: the frame's own type is not on the classpath.
 */
private fun settled(maxPercentDifference: Double): SnapshotHandler {
    val own: SnapshotHandler = if (System.getProperty("paparazzi.test.verify").toBoolean()) SnapshotVerifier(maxPercentDifference) else HtmlReportWriter()
    return object : SnapshotHandler by own {
        override fun newFrameHandler(snapshot: app.cash.paparazzi.Snapshot, frameCount: Int, fps: Int): SnapshotHandler.FrameHandler {
            var last: Pair<Method, Array<Any?>>? = null
            return Proxy.newProxyInstance(SnapshotHandler.FrameHandler::class.java.classLoader, arrayOf(SnapshotHandler.FrameHandler::class.java)) { _, method, args ->
                if (method.name == "handle") last = method to args
                if (method.name == "close") own.newFrameHandler(snapshot, 1, -1).use { one -> last?.let { (handle, frame) -> handle.invoke(one, *frame) } }
                null
            } as SnapshotHandler.FrameHandler
        }
    }
}
