package com.kozmos.components.chipinput

import android.view.KeyEvent
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.kozmos.components.LiveSemantics
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-414: the text being typed, the app's to hold, as React's `inputValue`. */
class KozmosChipInputTypedTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private var entries by mutableStateOf(emptyList<String>())
    private var typed by mutableStateOf("ca")
    private var takes = true
    private val told = mutableListOf<String>()

    private fun field(script: suspend LiveSemantics.() -> Unit) = paparazzi.live(content = {
        KozmosMaterialTheme { KozmosChipInput(entries, { entries = it }, typed, { told += it; if (takes) typed = it }, placeholder = "Add a word") }
    }, script = script)

    private fun LiveSemantics.input() = read().merged.single { it.setText != null }
    private suspend fun LiveSemantics.type(text: String) {
        input().setText!!(text)
        frames(3)
    }

    @Test fun whatTheAppHoldsIsShownAndWhatIsTypedIsTold() = field {
        assertEquals("ca", input().editableText)
        type("café")
        assertEquals(listOf("café"), told)
        assertEquals("café", input().editableText)
        typed = ""
        frames(3)
        assertEquals("the app clears it", "", input().editableText)
        assertTrue("and its hint is back", read().unmerged.any { "Add a word" in it.texts })
        takes = false
        type("tea")
        assertEquals("one it does not take is not shown", "", input().editableText)
    }

    @Test fun anEntryAddedLeavesItsTextToTheApp() = field {
        type("café, tea")
        assertEquals(listOf("café"), entries)
        assertEquals("the rest is told, and typed on", "tea", told.last())
        assertEquals("tea", input().editableText)
        type("café,")
        assertEquals("one that is there stays to be seen", "café", told.last())
        assertEquals(listOf("café"), entries)
    }

    @Test fun withoutTheAppsTextTheFieldKeepsItsOwn() = paparazzi.live(content = {
        KozmosMaterialTheme { KozmosChipInput(entries, { entries = it }) }
    }) {
        type("tea")
        assertEquals("tea", input().editableText)
        type("tea,")
        assertEquals(listOf("tea"), entries)
        assertEquals("", input().editableText)
    }

    /** Backspace takes an entry only where the app's text is empty; Enter adds the app's text. */
    @Test fun theKeysReadTheAppsText() = field {
        entries = listOf("tea")
        frames(3)
        input().requestFocus!!()
        frames(3)
        fun key(code: Int) = listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP).forEach { view.dispatchKeyEvent(KeyEvent(it, code)) }
        key(KeyEvent.KEYCODE_ENTER)
        frames(3)
        assertEquals(listOf("tea", "ca"), entries)
        assertEquals("", typed)
        key(KeyEvent.KEYCODE_DEL)
        frames(3)
        assertEquals(listOf("tea"), entries)
        typed = "x"
        frames(3)
        // Left to the field, which deletes the letter: this host has no keyboard map for it to.
        runCatching { key(KeyEvent.KEYCODE_DEL) }
        frames(3)
        assertEquals("a letter is there to delete", listOf("tea"), entries)
    }
}
