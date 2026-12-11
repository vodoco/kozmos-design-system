package com.kozmos.components.mapattribution

import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.UriHandler
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.adaptivemapshell.LocalKozmosMapAttributionCompact
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class KozmosMapAttributionTest {
    @get:Rule val paparazzi = semanticsPaparazzi()
    @Test fun mapTextEndsAtComponentBottomWithoutAnExtraInset() {
        var bounds = Rect.Zero
        val tree = paparazzi.readSemantics {
            KozmosMaterialTheme {
                KozmosMapAttribution(
                    credits = listOf(KozmosMapAttributionCredit("a", "Indoor")),
                    modifier = Modifier.width(240.dp).onGloballyPositioned { bounds = it.boundsInRoot() },
                    showCredits = true
                )
            }
        }
        val text = tree.merged.single { "Indoor" in it.texts }
        assertEquals("The shell's 16dp inset must apply to text, not extra padding", bounds.bottom, text.bounds.bottom, 1f)
    }
    @Test fun bundledBrandCanBeReplacedOrHidden() {
        for (mode in 0..2) {
            val tree = paparazzi.readSemantics {
                KozmosMaterialTheme {
                    KozmosMapAttribution(
                        credits = listOf(KozmosMapAttributionCredit("a", "Indoor")),
                        brand = if (mode == 1) { { Text("Custom venue") } } else null,
                        showBrand = mode != 2,
                        modifier = Modifier.width(240.dp),
                        showCredits = true
                    )
                }
            }
            assertEquals(mode == 0, "Pointr" in tree.names())
            assertEquals(mode == 1, tree.merged.any { "Custom venue" in it.texts })
            assertTrue(tree.merged.any { "Indoor" in it.texts })
        }
    }
    @Test fun creditsUseTextHeightInsteadOfButtonHeight() {
        var density = 1f
        val tree = paparazzi.readSemantics {
            density = LocalDensity.current.density
            KozmosMaterialTheme {
                KozmosMapAttribution(
                    credits = listOf(
                        KozmosMapAttributionCredit("a", "Indoor"),
                        KozmosMapAttributionCredit("b", "Outdoor", "https://example.com")
                    ),
                    modifier = Modifier.width(240.dp),
                    showCredits = true
                )
            }
        }
        val link = tree.merged.single { "Outdoor" in it.texts && it.click != null }
        assertTrue("Credits are text, not 48dp buttons", link.bounds.height / density <= 24f)
    }
    // Decision 246: on a phone the attribution is the Pointr logo alone; the credits are an option
    // the product turns on, off by default.
    @Test fun drawsThePointrLogoAloneUnlessTheProductTurnsTheCreditsOn() {
        for (showCredits in listOf(false, true)) {
            val tree = paparazzi.readSemantics {
                KozmosMaterialTheme {
                    if (showCredits) KozmosMapAttribution(credits = credits, modifier = Modifier.width(240.dp), showCredits = true)
                    else KozmosMapAttribution(credits = credits, modifier = Modifier.width(240.dp))
                }
            }
            assertTrue("showCredits $showCredits: the logo shows", "Pointr" in tree.names())
            assertEquals("showCredits $showCredits", showCredits, tree.merged.any { "Indoor" in it.texts })
            assertEquals("showCredits $showCredits", showCredits, tree.merged.any { "Outdoor" in it.texts && it.click != null })
        }
    }
    @Test fun drawsNothingWithTheBrandHiddenAndTheCreditsOff() {
        val tree = paparazzi.readSemantics {
            KozmosMaterialTheme {
                KozmosMapAttribution(credits = credits, showBrand = false, label = "Map attribution")
            }
        }
        assertFalse(tree.merged.any { "Indoor" in it.texts || "Pointr" in it.texts })
        assertFalse(tree.names().contains("Pointr"))
    }
    // In a map shell with no room for the whole attribution the logo never gives way to the
    // credits: with the brand shown the whole attribution gives way, as a logo alone always has;
    // credits drawn alone keep their place (decision 58's guarantee for them).
    @Test fun theLogoNeverGivesWayToTheCredits() {
        for ((showBrand, drawn) in listOf(true to false, false to true)) {
            val tree = paparazzi.readSemantics {
                CompositionLocalProvider(LocalKozmosMapAttributionCompact provides true) {
                    KozmosMaterialTheme {
                        KozmosMapAttribution(credits = credits, showBrand = showBrand, modifier = Modifier.width(240.dp), showCredits = true)
                    }
                }
            }
            assertFalse("showBrand $showBrand: never the credits without the logo", "Pointr" in tree.names())
            assertEquals("showBrand $showBrand", drawn, tree.merged.any { "Indoor" in it.texts })
        }
    }
    private val credits = listOf(
        KozmosMapAttributionCredit("a", "Indoor"),
        KozmosMapAttributionCredit("b", "Outdoor", "https://example.com")
    )
    @Test fun onlyWebDestinationsBecomeLinks() {
        for (href in listOf("javascript:alert(1)", "file:///private/file", "/relative", "https://")) {
            assertNull(KozmosMapAttributionCredit("x", "Credit", href).destination)
        }
        assertEquals("https://example.com", KozmosMapAttributionCredit("x", "Credit", "https://example.com").destination)
    }
    @Test fun whiteLabelRetainsCreditsAndLinkActionAtLargeTextInBothDirections() {
        for (direction in LayoutDirection.values()) {
          for (appearance in KozmosMapAttributionAppearance.values()) {
            var opened: String? = null
            var density = 1f
            val tree = paparazzi.readSemantics {
                density = LocalDensity.current.density
                CompositionLocalProvider(
                    LocalLayoutDirection provides direction,
                    LocalDensity provides Density(density, 2f),
                    LocalUriHandler provides object : UriHandler {
                        override fun openUri(uri: String) { opened = uri }
                    }
                ) {
                    KozmosMaterialTheme {
                        KozmosMapAttribution(
                            credits = listOf(
                                KozmosMapAttributionCredit("owner", "© Example indoor data"),
                                KozmosMapAttributionCredit("provider", "Outdoor contributors", "https://example.com")
                            ),
                            brand = { Text("Hidden brand") },
                            showBrand = false,
                            appearance = appearance,
                            modifier = Modifier.width(240.dp),
                            showCredits = true
                        )
                    }
                }
            }
            assertFalse(tree.merged.any { "Hidden brand" in it.texts })
            assertTrue(tree.merged.any { "© Example indoor data" in it.texts })
            val link = tree.merged.single { "Outdoor contributors" in it.texts && it.click != null }
            assertEquals(1, tree.merged.count { "Outdoor contributors" in it.texts })
            assertTrue(link.click!!.invoke())
            assertEquals("https://example.com", opened)
            assertTrue("Long credits expose native horizontal scrolling", tree.unmerged.any { (it.horizontalScrollMax ?: 0f) > 0 })
            assertTrue("The visible credit row has height", tree.merged.any { it.texts.isNotEmpty() && it.bounds.height > 0 })
            for (node in tree.merged.filter { it.texts.isNotEmpty() && it.bounds.width > 0 }) {
                assertTrue(node.bounds.height > 0)
                assertTrue(node.bounds.left >= 0)
                assertTrue(node.bounds.right / density <= 240.5f)
            }
          }
        }
    }
}
