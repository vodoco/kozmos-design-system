package com.kozmos.components.poimediagallery

import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.semantics.Role
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.StandInImages
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.readSemantics
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanel
import com.kozmos.contracts.KozmosPOIMediaPresentation
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.tokens.KozmosThemeTokens
import kotlinx.coroutines.awaitCancellation
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-441: React's MediaGallery `controlsLabel`, and `unavailableLabel` on a photo that cannot be loaded. */
class KozmosPOIMediaGalleryWordsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    @After fun restore() = StandInImages.stop()

    private val photos = listOf(
        KozmosPOIMediaPresentation(id = "a", src = "https://a.test/good.png", alt = "The counter"),
        KozmosPOIMediaPresentation(id = "b", src = "https://a.test/bad.png", alt = "The terrace")
    )

    private fun imagesAnswer() = StandInImages.answer(paparazzi) {
        if ("good" in it.data.toString()) StandInImages.loaded(it) else StandInImages.failed(it)
    }

    @Composable
    private fun Gallery(index: Int = 0, media: List<KozmosPOIMediaPresentation> = photos, controls: String? = null, unavailable: String? = null) =
        KozmosMaterialTheme {
            if (unavailable == null) KozmosPOIMediaGallery(media, "Photos", { at, of -> "$at of $of" }, defaultActiveIndex = index, controlsLabel = controls)
            else KozmosPOIMediaGallery(media, "Photos", { at, of -> "$at of $of" }, defaultActiveIndex = index, unavailableLabel = unavailable)
        }

    @Test fun theArrowsGroupHasTheProductsName() {
        imagesAnswer()
        assertTrue("Changer de photo" in paparazzi.readSemantics { Gallery(controls = "Changer de photo") }.unmerged.mapNotNull { it.description })
        assertTrue("Photos controls" in paparazzi.readSemantics { Gallery() }.unmerged.mapNotNull { it.description })
    }

    @Test fun aPhotoThatCannotBeLoadedSaysSo() {
        imagesAnswer()
        paparazzi.live(content = { Gallery(index = 1) }) {
            frames(4)
            val said = read().merged.filter { it.role == Role.Image }.mapNotNull { it.description }
            assertEquals(setOf("The counter", "The terrace: Image unavailable"), said.toSet())
        }
        paparazzi.live(content = { Gallery(media = listOf(photos[1].copy(alt = "")), unavailable = "Photo indisponible") }) {
            frames(4)
            assertEquals(listOf("Photo indisponible"), read().merged.filter { it.role == Role.Image }.mapNotNull { it.description })
        }
    }

    /** GAP-487: the panel handed the gallery none of them, so its buttons were English in every app. */
    @Test fun aPlacesPanelTakesTheGallerysWords() {
        imagesAnswer()
        val place = KozmosPOIPresentation(id = "p", name = "Café", media = photos.map { it.copy(alt = "") })
        fun said(panel: @Composable () -> Unit): Set<String> {
            var words = emptySet<String>()
            paparazzi.live(content = { KozmosMaterialTheme { panel() } }) {
                frames(4)
                words = read().unmerged.mapNotNull { it.description }.toSet()
            }
            return words
        }
        val theirs = said {
            KozmosPOIDetailPanel(
                place, emptyMap(), { _, _ -> }, mediaLabel = "Photos du café", mediaPreviousLabel = "Photo précédente",
                mediaNextLabel = "Photo suivante", mediaUnavailableLabel = "Photo indisponible", mediaControlsLabel = "Changer de photo"
            )
        }
        for (words in listOf("Photos du café", "Photo précédente", "Photo suivante", "Changer de photo", "Photo indisponible")) assertTrue("$words, of $theirs", words in theirs)
        val ours = said { KozmosPOIDetailPanel(place, emptyMap(), { _, _ -> }) }
        for (words in listOf("Café photos", "Previous image", "Next image", "Café photos controls", "Image unavailable")) assertTrue("$words, of $ours", words in ours)
        assertTrue("$theirs", theirs.filter { it.isNotBlank() }.none { it in ours - setOf("Café") })
    }

    /** The muted fill, its words in the middle of it in the muted ink. */
    @Test fun aPhotoOnItsWayStandsOnTheMutedGround() {
        StandInImages.answer(paparazzi) { awaitCancellation() }
        for (dark in listOf(false, true)) {
            var fill = 0
            val drawn = paparazzi.drawPart(frames, dark, zoom = 1f) {
                fill = KozmosThemeTokens.primitivesColorsBackground100.toArgb()
                Gallery(media = photos.take(1))
            }
            val tile = drawn.boxOf(drawn.tree.unmerged.single { it.role == Role.Image })
            assertTrue("dark $dark: ${DrawnPixels.hex(drawn.at(tile.center.x, tile.center.y))}", DrawnPixels.matches(drawn.at(tile.center.x, tile.center.y), fill))
        }
    }

    @Test fun theTileIsMutedAndItsWordsAreInItsMiddle() {
        imagesAnswer()
        for (dark in listOf(false, true)) {
            var fill = 0
            var ink = 0
            val drawn = paparazzi.drawPart(frames, dark, zoom = 1f) {
                fill = KozmosThemeTokens.primitivesColorsBackground100.toArgb()
                ink = KozmosThemeTokens.primitivesColorsForeground400.toArgb()
                Gallery(media = photos.drop(1))
            }
            val tile = drawn.boxOf(drawn.tree.unmerged.single { it.role == Role.Image })
            assertEquals("4 to 3", tile.height, tile.width * 3 / 4, 1f)
            assertTrue("its fill, dark $dark: ${DrawnPixels.hex(drawn.at(tile.left + 24f, tile.center.y))}", DrawnPixels.matches(drawn.at(tile.left + 24f, tile.center.y), fill))
            val words = checkNotNull(drawn.extent(tile.deflate(20f)) { DrawnPixels.matches(it, ink, 24) }) { "no words, dark $dark" }
            assertEquals("centred, dark $dark", tile.center.x, words.center.x, 1.5f)
            assertEquals("centred, dark $dark", tile.center.y, words.center.y, 4f)
        }
    }
}
