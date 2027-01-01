package com.kozmos.components.menu

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.InputModeManager
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test

/** Decision 342: the list a menu shows in its own place, under the row that goes back, as a finger opens it. */
class KozmosMenuSubmenuPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(maxPercentDifference = 0.0)

    private val menu = KozmosMenuContent(
        label = "Gate A12",
        items = listOf(KozmosMenuItem("Rename"), KozmosMenuItem("Move to", submenuItems = listOf("Level 1", "Level 2", "Level 3")), KozmosMenuItem("Delete")),
        contentType = KozmosMenuContentType.Submenu
    )

    @OptIn(ExperimentalComposeUiApi::class)
    private val finger = object : InputModeManager {
        override val inputMode = InputMode.Touch
        override fun requestInputMode(inputMode: InputMode) = false
    }

    private fun picture(dark: Boolean = false, direction: LayoutDirection = LayoutDirection.Ltr) = paparazzi.snapshot {
        CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark, LocalLayoutDirection provides direction, LocalInputModeManager provides finger) {
            KozmosMaterialTheme { Opened() }
        }
    }

    @Composable
    private fun Opened() {
        val level = remember { KozmosMenuLevel().apply { open(1, menu.items[1]) } }
        Box(Modifier.fillMaxWidth().background(KozmosThemeTokens.primitivesColorsBackground0).padding(32.dp)) {
            KozmosMenuPanel(scroll = level.scroll) { KozmosMenuItems(menu, {}, {}, level = level) }
        }
    }

    @Test fun theInnerListInLightMode() = picture()

    @Test fun theInnerListInDarkMode() = picture(dark = true)

    @Test fun theInnerListRightToLeft() = picture(direction = LayoutDirection.Rtl)
}
