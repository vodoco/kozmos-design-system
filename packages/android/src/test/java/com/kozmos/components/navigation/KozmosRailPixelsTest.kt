package com.kozmos.components.navigation

import androidx.compose.foundation.layout.width
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.contracts.KozmosDirectionKind
import com.kozmos.components.routeprogressrail.KozmosRouteProgressRail
import com.kozmos.components.routeprogressrail.KozmosRouteProgressWaypoint
import com.kozmos.components.progress.KozmosProgressRange
import com.kozmos.components.progress.KozmosProgressTrackAppearance
import com.kozmos.components.progress.KozmosProgressPositionMode
import com.kozmos.components.progress.KozmosProgressTrack
import com.kozmos.components.progress.KozmosProgressMotion
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosColors
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class KozmosRailPixelsTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    @Test fun disabledSystemMotionStillDrawsADirectionalCueWithoutChangingFill() {
        // Animations off through the seam: Paparazzi drops a write to the
        // setting, so writing it drew with animations on.
        fun pixels(motion: KozmosProgressMotion) = paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides false, LocalKozmosAnimatorScale provides 0f) { KozmosMaterialTheme {
                Box(Modifier.fillMaxSize().background(Color.White)) {
                    KozmosProgressTrack(KozmosProgressRange(0f, 0.8f), 0.2f, Modifier.width(300.dp),
                        KozmosProgressTrackAppearance.Gradient, motion = motion)
                }
            } }
        }
        val plain = pixels(KozmosProgressMotion.None)
        val flow = pixels(KozmosProgressMotion.Directional)
        var differences = 0
        for (y in 0 until plain.height) for (x in 0 until plain.width) {
            if (plain.argb(x, y) != flow.argb(x, y)) differences++
        }
        assertTrue("Reduced motion retains a static cue", differences > 20)
    }

    @Test fun staticSectionAndLiveCumulativeGradientUseTheSharedAxis() {
        for (direction in listOf(LayoutDirection.Ltr, LayoutDirection.Rtl)) for (mode in KozmosProgressPositionMode.values()) for (progress in listOf(0f, 0.3f, 0.4f, null)) {
            // 0.3, not 0.2: at 0.2 the route form's 28 marker (decision 237)
            // covers the gradient's green end.
            var bounds = Rect.Zero
            var rootWidth = 0
            val pixels = paparazzi.drawn(frames) {
                CompositionLocalProvider(LocalLayoutDirection provides direction, LocalKozmosUseDarkTokens provides false) {
                    KozmosMaterialTheme {
                        val view = LocalView.current
                        Box(Modifier.fillMaxSize().background(Color.White)) {
                            KozmosRouteProgressRail(progress, KozmosDirectionKind.Walking, "Journey",
                                Modifier.width(300.dp).onGloballyPositioned { bounds = it.boundsInRoot(); rootWidth = view.width },
                                waypoints = listOf(KozmosRouteProgressWaypoint("lift", 0.4f, KozmosDirectionKind.LiftUp, "Elevator")),
                                activeLeg = KozmosProgressRange(0f, 0.4f), appearance = KozmosProgressTrackAppearance.Gradient, positionMode = mode)
                        }
                    }
                }
            }
            val cameraScale = pixels.width.toFloat() / rootWidth
            val scale = bounds.width * cameraScale / 300f
            val offset = bounds.left * cameraScale
            var green = 0
            var left = Int.MAX_VALUE
            var right = -1
            // The marker, the themed primary button's fill (decision 237).
            val marker = KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle.toArgb()
            for (y in 0 until pixels.height) for (x in 0 until pixels.width) {
                val color = pixels.argb(x, y)
                val r = color shr 16 and 255; val g = color shr 8 and 255; val b = color and 255
                if (g > r + 50 && g > b + 15) green++
                if (DrawnPixels.matches(color, marker)) { left = minOf(left, x); right = maxOf(right, x) }
            }
            if (mode == KozmosProgressPositionMode.Static || (progress != null && progress > 0f)) assertTrue("Gradient $progress / $direction / $mode", green > 20)
            else assertEquals("Unavailable/zero live position cannot paint a future leg", 0, green)
            if (progress == null || mode == KozmosProgressPositionMode.Static) assertEquals("Unknown/static position has no marker", -1, right) else {
                assertTrue("The marker must render", right >= 0)
                // The axis runs from 14 to 286 (decision 237).
                val center = 14 + 272 * (if (direction == LayoutDirection.Rtl) 1 - progress else progress)
                assertEquals("Shared route axis $progress / $direction", center, ((left + right + 1) / 2f - offset) / scale, 1.5f)
            }
        }
    }

    @Test fun waypointsAndCompletedTrackAreActuallyDrawn() {
        fun count(progress: Float?, completed: Boolean, points: List<KozmosRouteProgressWaypoint>, color: Int): Int {
            val pixels = paparazzi.drawn(frames) {
                CompositionLocalProvider(LocalKozmosUseDarkTokens provides false) { KozmosMaterialTheme {
                    Box(Modifier.fillMaxSize().background(Color.White)) {
                        KozmosRouteProgressRail(progress, KozmosDirectionKind.Left, "Journey", Modifier.width(300.dp),
                            waypoints = points, showCompletedTrack = completed)
                    }
                } }
            }
            var found = 0
            for (y in 0 until pixels.height) for (x in 0 until pixels.width) {
                if (DrawnPixels.matches(pixels.argb(x, y), color)) found++
            }
            return found
        }
        // The step form's waypoint glyph: the default ink, foreground/0, as
        // React's `bg-muted text-foreground` disc draws it (decision 284).
        val ink = KozmosColors.primitivesColorsForeground0.toArgb()
        // The travelled part is a line, as Progress is: theme 600, as React
        // and Figma draw it (decision 59). It was theme 500.
        val theme = KozmosColors.primitivesColorsTheme600.toArgb()
        assertEquals(0, count(null, false, emptyList(), ink))
        assertTrue(count(null, false, listOf(KozmosRouteProgressWaypoint("gallery", 0.5f, KozmosDirectionKind.Left, "Gallery")), ink) > 20)
        val plain = count(0.5f, false, emptyList(), theme)
        assertTrue(count(0.5f, true, emptyList(), theme) > plain + 100)
        assertEquals(0, count(null, true, emptyList(), theme))
    }

    @Test fun currentDiscUsesLogicalDirectionAndUnknownHasNoCurrentDisc() {
        for (direction in listOf(LayoutDirection.Ltr, LayoutDirection.Rtl)) {
            for (progress in listOf(0.25f, null)) {
                var bounds = Rect.Zero
                var rootWidth = 0
                val pixels = paparazzi.drawn(frames) {
                    CompositionLocalProvider(LocalLayoutDirection provides direction, LocalKozmosUseDarkTokens provides false) {
                        KozmosMaterialTheme {
                            val view = LocalView.current
                            Box(Modifier.fillMaxSize()) {
                              KozmosRouteProgressRail(progress, KozmosDirectionKind.Left, "Journey",
                                Modifier.width(300.dp).onGloballyPositioned {
                                    bounds = it.boundsInRoot(); rootWidth = view.width
                                }, valueText = null)
                            }
                        }
                    }
                }
                // Paparazzi scales the final snapshot to its camera bounds.
                // Layout coordinates are physical display pixels; map them to
                // the kept frame before sampling, rather than assuming 1:1.
                assertTrue(rootWidth > 0)
                val cameraScale = pixels.width.toFloat() / rootWidth
                bounds = Rect(bounds.left * cameraScale, bounds.top * cameraScale,
                    bounds.right * cameraScale, bounds.bottom * cameraScale)
                val scale = bounds.width / 300f
                // The current disc is theme 600, as the travelled part is (decision 59).
                val theme = KozmosColors.primitivesColorsTheme600.toArgb()
                var left = Int.MAX_VALUE
                var right = -1
                // Scan the complete camera height: its system-bar/crop origin
                // differs from the Compose root. Only this isolated rail is
                // rendered, and the horizontal inset excludes its endpoint dots.
                for (y in 0 until pixels.height) {
                    for (x in (bounds.left + 12 * scale).toInt() until (bounds.right - 12 * scale).toInt()) {
                        if (DrawnPixels.matches(pixels.argb(x, y), theme)) {
                            left = minOf(left, x); right = maxOf(right, x)
                        }
                    }
                }
                if (progress == null) assertEquals(-1, right) else {
                    assertTrue("current disc absent for $direction", right >= 0)
                    val leading = 10 + (300 - 54) * 0.25f
                    val expected = if (direction == LayoutDirection.Ltr) leading else 300 - 34 - leading
                    assertEquals(expected, (left - bounds.left) / scale, 1.5f)
                    assertEquals(34f, (right - left + 1) / scale, 1.5f)
                }
            }
        }
    }
}
