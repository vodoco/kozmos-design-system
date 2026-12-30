package com.kozmos.components.clientappbanner

import androidx.compose.ui.semantics.Role
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** GAP-415: React's `appIconAlt`, for an icon that says something the app's name does not. */
class KozmosClientAppBannerIconAltTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private fun images(alt: String?): List<String?> = paparazzi.readSemantics {
        KozmosMaterialTheme { KozmosClientAppBanner("Northfield Airport", "Open", {}, appIconAlt = alt) }
    }.merged.filter { it.role == Role.Image }.map { it.description }

    @Test fun anIconWithWordsIsAnImageThatSaysThem() = assertEquals(listOf<String?>("Airport of the year"), images("Airport of the year"))
    @Test fun anIconWithNoneIsDecoration() = assertEquals(emptyList<String?>(), images(null))
    @Test fun emptyWordsAreNone() = assertEquals(emptyList<String?>(), images(""))
}
