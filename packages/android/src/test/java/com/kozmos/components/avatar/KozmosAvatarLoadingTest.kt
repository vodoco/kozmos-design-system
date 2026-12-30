package com.kozmos.components.avatar

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.kozmos.components.KeptFrames
import com.kozmos.components.StandInImages
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import kotlinx.coroutines.awaitCancellation
import kotlinx.coroutines.delay
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Rule
import org.junit.Test

/** GAP-406: React's AvatarFallback `delayMs` and AvatarImage `onLoadingStatusChange`. */
class KozmosAvatarLoadingTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    @After fun restore() = StandInImages.stop()

    @Test fun theInitialsWaitAsLongAsTheyAreTold() {
        StandInImages.answer(paparazzi) { awaitCancellation() }
        paparazzi.live(content = { KozmosMaterialTheme { KozmosAvatar("https://a.test/1.png", "PC", delayMs = 400) } }) {
            fun shown() = read().unmerged.flatMap { it.texts }
            frames(4)
            assertEquals("a tenth of a second in", emptyList<String>(), shown())
            frames(14)
            assertEquals("past the time", listOf("PC"), shown())
        }
    }

    @Test fun theyWaitNoLongerOnceTheWaitIsTakenAway() {
        StandInImages.answer(paparazzi) { awaitCancellation() }
        var wait by mutableStateOf<Int?>(60_000)
        paparazzi.live(content = { KozmosMaterialTheme { KozmosAvatar("https://a.test/1.png", "PC", delayMs = wait) } }) {
            fun shown() = read().unmerged.flatMap { it.texts }
            frames(4)
            assertEquals(emptyList<String>(), shown())
            wait = null
            frames(2)
            assertEquals(listOf("PC"), shown())
        }
    }

    @Test fun aPictureThatComesInTimeNeverShowsThem() {
        StandInImages.answer(paparazzi) { delay(100); StandInImages.loaded(it) }
        paparazzi.live(content = { KozmosMaterialTheme { KozmosAvatar("https://a.test/1.png", "PC", delayMs = 400) } }) {
            repeat(24) {
                assertEquals("frame $it", emptyList<String>(), read().unmerged.flatMap { node -> node.texts })
                frames(1)
            }
        }
    }

    /** The disc is the initials' ground, as the web's is its fallback's. */
    @Test fun nothingIsDrawnWhileTheyWait() {
        StandInImages.answer(paparazzi) { awaitCancellation() }
        assertNull(paparazzi.drawPart(frames) { KozmosAvatar("https://a.test/1.png", "PC", delayMs = 400) }.extent())
        assertNotNull("with no delay, as it was", paparazzi.drawPart(frames) { KozmosAvatar("https://a.test/1.png", "PC") }.extent())
    }

    @Test fun theAppIsToldHowThePictureIsDoing() {
        StandInImages.answer(paparazzi) { delay(60); if ("good" in it.data.toString()) StandInImages.loaded(it) else StandInImages.failed(it) }
        val told = mutableListOf<KozmosAvatarLoadingStatus>()
        var url by mutableStateOf<String?>(null)
        paparazzi.live(content = { KozmosMaterialTheme { KozmosAvatar(url, "PC", onLoadingStatusChange = { told += it }) } }) {
            frames(6)
            assertEquals("no picture, nothing to tell", emptyList<KozmosAvatarLoadingStatus>(), told)
            url = "https://a.test/good.png"
            frames(10)
            assertEquals(listOf(KozmosAvatarLoadingStatus.Loading, KozmosAvatarLoadingStatus.Loaded), told)
            told.clear()
            url = "https://a.test/bad.png"
            frames(10)
            assertEquals(listOf(KozmosAvatarLoadingStatus.Loading, KozmosAvatarLoadingStatus.Error), told)
            assertEquals("and its initials are back", listOf("PC"), read().unmerged.flatMap { it.texts })
        }
    }
}
