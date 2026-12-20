package com.kozmos.components

import android.view.View
import android.view.ViewGroup
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.unit.dp
import com.kozmos.components.bottomsheet.KozmosBottomSheet
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Rule
import org.junit.Test

/**
 * A sheet that refuses a dismissal draws its own grab bar (decision 273), so
 * its expand and collapse must say what Material's own grab bar says on a
 * dismissible sheet, in the phone's language. Read on a Turkish phone, where
 * Material 3 1.1.2's `values-tr` words differ from English ones, so words
 * written in English in Kozmos are heard in English beside Material's Turkish.
 */
class KozmosRefusedSheetGrabBarWordsTest {
    @get:Rule val paparazzi = semanticsPaparazzi(locale = "tr")

    private val sheetWindow = "androidx.compose.material3.ModalBottomSheetWindow"

    private fun windowsOf(root: View, className: String): List<View> = buildList {
        fun walk(view: View) {
            if (view.javaClass.name == className) add(view)
            if (view is ViewGroup) for (i in 0 until view.childCount) walk(view.getChildAt(i))
        }
        walk(root)
    }

    /** The nodes of the sheet's window, merged as TalkBack walks them. */
    private fun mergedNodes(window: View): List<SemanticsNode> {
        fun SemanticsNode.all(): List<SemanticsNode> = listOf(this) + children.flatMap { it.all() }
        val roots = buildList {
            fun walk(view: View) {
                if (view is ViewRootForTest) add(view)
                if (view is ViewGroup) for (i in 0 until view.childCount) walk(view.getChildAt(i))
            }
            walk(window)
        }
        return roots.flatMap { it.semanticsOwner.rootSemanticsNode.all() }
    }

    /** The grab bar, as TalkBack is given it: the one node that expands or collapses the sheet. */
    private fun grabBar(window: View): SemanticsNode = mergedNodes(window).single {
        it.config.getOrNull(SemanticsActions.Expand) != null || it.config.getOrNull(SemanticsActions.Collapse) != null
    }

    /**
     * What a sheet's grab bar offers TalkBack: its expand's words as the sheet
     * opens half up, then its collapse's once that expand has run.
     */
    private fun grabBarWords(dismissible: Boolean): Pair<String?, String?> {
        var words: Pair<String?, String?>? = null
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosBottomSheet(onDismissRequest = {}, dismissible = dismissible) {
                    Text("Levels")
                    // Taller than the screen, so the sheet opens half up and has both.
                    Spacer(Modifier.height(2000.dp))
                }
            }
        }) {
            frames(20)
            val window = windowsOf(view.rootView, sheetWindow).single()
            val expand = grabBar(window).config.getOrNull(SemanticsActions.Expand)
            checkNotNull(expand) { "the sheet did not open half up: its grab bar offers no expand" }
            expand.action?.invoke()
            frames(30)
            val collapse = grabBar(windowsOf(view.rootView, sheetWindow).single()).config.getOrNull(SemanticsActions.Collapse)
            words = expand.label to collapse?.label
        }
        return checkNotNull(words)
    }

    @Test fun aRefusedSheetsGrabBarSaysWhatMaterialsSaysInThePhonesLanguage() {
        val material = grabBarWords(dismissible = true)
        assertNotEquals(
            "Material's own grab bar speaks English on a Turkish phone, so this proves nothing",
            "Expand bottom sheet" to "Collapse bottom sheet",
            material
        )
        assertEquals(
            "the refused sheet's grab bar does not say what Material's says on a Turkish phone",
            material,
            grabBarWords(dismissible = false)
        )
    }
}
