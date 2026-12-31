package com.kozmos.components.theme

import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosThemeManager
import com.kozmos.components.themeprovider.KozmosThemeMode
import com.kozmos.components.themeprovider.KozmosThemeProvider
import com.kozmos.components.themeprovider.LocalThemeManager
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The theme held by the app, told to it, or remembered under its key
 * (GAP-462). The phone these run on is in its light theme.
 */
class KozmosThemeOptionsTest {
    @get:Rule
    val paparazzi = semanticsPaparazzi()

    private val preferences = MemoryPreferences()
    private val file = "com.example.guide_preferences"

    /** What a provider gives what is inside it: the manager, and each theme drawn in turn. */
    private class Inside {
        lateinit var manager: KozmosThemeManager
        val drawnDark = mutableListOf<Boolean>()

        @Composable
        fun Read() {
            manager = LocalThemeManager.current
            val dark = KozmosThemeTokens.isDark
            if (drawnDark.lastOrNull() != dark) drawnDark += dark
        }
    }

    @Composable
    private fun InTheApp(content: @Composable () -> Unit) =
        CompositionLocalProvider(LocalContext provides preferences.over(LocalContext.current), content = content)

    @Test
    fun withNothingSaidItIsThePhonesUntilSomethingInsideSetsItAndNothingIsKept() {
        val inside = Inside()
        paparazzi.live(content = { InTheApp { KozmosThemeProvider { inside.Read() } } }) {
            assertEquals(KozmosThemeMode.SYSTEM, inside.manager.mode)
            inside.manager.setThemeMode(KozmosThemeMode.DARK)
            frames(2)
            inside.manager.mode = KozmosThemeMode.LIGHT
            frames(2)
        }
        assertEquals("the themes it drew", listOf(false, true, false), inside.drawnDark)
        assertEquals("the preferences it opened", emptyList<String>(), preferences.opened)
    }

    @Test
    fun heldByTheAppWhatIsInsideOnlyAsks() {
        val inside = Inside()
        val asked = mutableListOf<KozmosThemeMode>()
        var held by mutableStateOf(KozmosThemeMode.LIGHT)
        paparazzi.live(content = { KozmosThemeProvider(theme = held, onThemeChange = { asked += it }) { inside.Read() } }) {
            inside.manager.setThemeMode(KozmosThemeMode.DARK)
            frames(2)
            assertEquals("what the app was asked for", listOf(KozmosThemeMode.DARK), asked)
            assertEquals("the theme while the app says light", KozmosThemeMode.LIGHT, inside.manager.mode)
            assertEquals(listOf(false), inside.drawnDark)
            held = KozmosThemeMode.DARK
            frames(2)
            assertEquals(KozmosThemeMode.DARK, inside.manager.mode)
        }
        assertEquals("the themes it drew", listOf(false, true), inside.drawnDark)
        assertEquals("the app's own change is not told back", listOf(KozmosThemeMode.DARK), asked)
    }

    @Test
    fun theAppIsToldOfAnotherThemeAndNotOfTheOneItIs() {
        val inside = Inside()
        val told = mutableListOf<KozmosThemeMode>()
        paparazzi.live(content = { KozmosThemeProvider(onThemeChange = { told += it }) { inside.Read() } }) {
            inside.manager.setThemeMode(KozmosThemeMode.SYSTEM)
            inside.manager.setThemeMode(KozmosThemeMode.DARK)
            inside.manager.setThemeMode(KozmosThemeMode.DARK)
            frames(2)
            assertEquals(listOf(false, true), inside.drawnDark)
        }
        assertEquals(listOf(KozmosThemeMode.DARK), told)
    }

    @Test
    fun theThemeIsKeptUnderTheAppsKeyAndIsThereAtTheFirstFrame() {
        val inside = Inside()
        paparazzi.live(content = { InTheApp { KozmosThemeProvider(storageKey = "guide.appearance") { inside.Read() } } }) {
            inside.manager.setThemeMode(KozmosThemeMode.DARK)
            frames(2)
        }
        assertEquals(mapOf("guide.appearance" to "dark"), preferences.files.getValue(file).values)

        val again = Inside()
        val told = mutableListOf<KozmosThemeMode>()
        paparazzi.live(content = {
            InTheApp { KozmosThemeProvider(storageKey = "guide.appearance", onThemeChange = { told += it }) { again.Read() } }
        }) { frames(2) }
        assertEquals("the themes it drew", listOf(true), again.drawnDark)
        assertEquals("what is read back is not told", emptyList<KozmosThemeMode>(), told)
    }

    @Test
    fun whatIsFoundAndIsNoThemeIsLeft() {
        for (found in listOf("purple", "DARK", 2)) {
            preferences.files.getOrPut(file) { MemoryPreferences.Store() }.values["guide.appearance"] = found
            val inside = Inside()
            paparazzi.live(content = { InTheApp { KozmosThemeProvider(storageKey = "guide.appearance") { inside.Read() } } }) {
                assertEquals("with $found kept", KozmosThemeMode.SYSTEM, inside.manager.mode)
            }
        }
    }

    @Test
    fun heldByTheAppNothingIsReadAndNothingIsKept() {
        preferences.files[file] = MemoryPreferences.Store().apply { values["guide.appearance"] = "dark" }
        val inside = Inside()
        paparazzi.live(content = {
            InTheApp { KozmosThemeProvider(theme = KozmosThemeMode.LIGHT, storageKey = "guide.appearance") { inside.Read() } }
        }) {
            inside.manager.setThemeMode(KozmosThemeMode.SYSTEM)
            frames(2)
        }
        assertEquals(listOf(false), inside.drawnDark)
        assertEquals("dark", preferences.files.getValue(file).values["guide.appearance"])
    }

    @Test
    fun providersWithOneKeyFollowEachOtherUntilTheyGo() {
        val first = Inside()
        val second = Inside()
        var shown by mutableStateOf(true)
        paparazzi.live(content = {
            InTheApp {
                Column {
                    if (shown) KozmosThemeProvider(storageKey = "guide.appearance") { first.Read() }
                    KozmosThemeProvider(storageKey = "guide.appearance") { second.Read() }
                }
            }
        }) {
            first.manager.setThemeMode(KozmosThemeMode.DARK)
            frames(2)
            assertEquals("the other one's theme", KozmosThemeMode.DARK, second.manager.mode)
            shown = false
            frames(2)
            assertEquals("the providers still listening", 1, preferences.files.getValue(file).listeners.size)
        }
        assertEquals(listOf(false, true), second.drawnDark)
        assertTrue(preferences.files.getValue(file).listeners.isEmpty())
    }
}
