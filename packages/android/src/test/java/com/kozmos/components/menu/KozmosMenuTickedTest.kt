package com.kozmos.components.menu

import androidx.compose.foundation.layout.Column
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.state.ToggleableState
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * TalkBack hears which of a menu's items is ticked or chosen, as a screen
 * reader hears React's `menuitemcheckbox` and `menuitemradio`. The mark was
 * drawn and said nothing, so every item of such a menu was read alike.
 */
class KozmosMenuTickedTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private fun heard(type: KozmosMenuContentType): List<Triple<Role?, ToggleableState?, Boolean?>> {
        val items = listOf(KozmosMenuItem("On", checked = true, selected = true), KozmosMenuItem("Off"))
        val tree = paparazzi.readSemantics {
            KozmosMaterialTheme { Column { KozmosMenuItems(KozmosMenuContent(items = items, contentType = type), {}, {}) } }
        }
        return listOf("On", "Off").map { tree.saying(it) }.map { Triple(it.role, it.toggleState, it.selected) }
    }

    @Test fun aCheckboxItemSaysWhetherItIsTicked() = assertEquals(
        listOf(Triple(Role.Checkbox, ToggleableState.On, null), Triple(Role.Checkbox, ToggleableState.Off, null)),
        heard(KozmosMenuContentType.Checkbox)
    )

    @Test fun aRadioItemSaysWhetherItIsTheOneChosen() = assertEquals(
        listOf(Triple(Role.RadioButton, null, true), Triple(Role.RadioButton, null, false)),
        heard(KozmosMenuContentType.Radio)
    )

    @Test fun aPlainItemSaysNeither() = assertEquals(
        List(2) { Triple<Role?, ToggleableState?, Boolean?>(null, null, null) },
        heard(KozmosMenuContentType.Basic)
    )
}
