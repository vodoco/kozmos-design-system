package com.kozmos.components.languageswitcher

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.LayoutDirection
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * KozmosLanguageSwitcher keeps React's LanguageSwitcher rules: what the
 * trigger says, when the list opens, when a choice is requested, and what
 * TalkBack is told, read from the semantics tree as TalkBack gets it.
 */
class KozmosLanguageSwitcherTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val languages = listOf(
        KozmosLanguageOption("en-GB", "English (UK)"),
        KozmosLanguageOption("tr-TR", "Türkçe"),
        KozmosLanguageOption("de-DE", "Deutsch", disabled = true),
        KozmosLanguageOption("ar", "العربية", direction = LayoutDirection.Rtl)
    )

    private fun state(
        list: List<KozmosLanguageOption> = languages,
        selected: String = "en-GB",
        disabled: Boolean = false,
        pending: Boolean = false,
        error: String? = null
    ) = KozmosLanguageSwitcherState(list, selected, disabled, pending, error, "Language", "Choose language", "Changing language…")

    @Test fun theTriggerSaysTheCommittedLanguageInItsOwnName() {
        assertEquals("English (UK)", state().display)
        assertEquals("Language, English (UK)", state().accessibleName)
        assertEquals("العربية", state(selected = "ar").display)
    }

    @Test fun anUnknownLocaleShowsItsTagAndNoneThePlaceholder() {
        assertEquals("fr-FR", state(selected = "fr-FR").display)
        assertEquals("Choose language", state(selected = "").display)
    }

    @Test fun unavailableWithNothingElseToChoose() {
        val one = listOf(KozmosLanguageOption("en-GB", "English (UK)"), KozmosLanguageOption("de-DE", "Deutsch", disabled = true))
        assertTrue(state(one).unavailable)
        assertFalse(state(one).canChange)
        assertTrue(state(disabled = true).unavailable)
        assertTrue(state().canChange)
    }

    @Test fun pendingKeepsTheTriggerAvailableButOpensNothing() {
        val pending = state(pending = true)
        assertFalse(pending.unavailable)
        assertFalse(pending.canChange)
        assertTrue(pending.dimmed)
        assertEquals("Changing language…", pending.accessibleState)
    }

    @Test fun requestsOnlyAChangeToAnEnabledLanguage() {
        assertTrue(state().requests("tr-TR"))
        assertFalse(state().requests("en-GB"))
        assertFalse(state().requests("de-DE"))
        assertFalse(state().requests("fr-FR"))
        assertFalse(state(pending = true).requests("tr-TR"))
        assertFalse(state(disabled = true).requests("tr-TR"))
    }

    @Test fun anErrorDescribesTheTriggerAheadOfPendingAndRetryWaits() {
        assertEquals("Failed", state(pending = true, error = "Failed").accessibleState)
        assertNull(state().accessibleState)
        assertFalse(state(error = "Failed").retryBlocked)
        assertTrue(state(pending = true, error = "Failed").retryBlocked)
        assertTrue(state(disabled = true, error = "Failed").retryBlocked)
    }

    @Test fun eachNameCarriesItsOwnLanguage() {
        val name = kozmosLanguageName(KozmosLanguageOption("de-DE", "Deutsch"))
        val span = name.spanStyles.single()
        assertEquals(0, span.start)
        assertEquals("Deutsch".length, span.end)
        assertEquals("de-DE", span.item.localeList!![0].toLanguageTag())
    }

    @Test fun theTriggerIsOneNamedDropDownAtLeast48By128() {
        var density = 0f
        val read = paparazzi.readSemantics {
            density = LocalDensity.current.density
            KozmosMaterialTheme { KozmosLanguageSwitcher(languages, "en-GB", onLocaleRequest = {}) }
        }
        val trigger = read.named("Language, English (UK)")
        assertEquals(Role.DropdownList, trigger.role)
        assertTrue(trigger.enabled)
        assertTrue("the trigger is at least 48dp high", trigger.bounds.height / density >= 47.5f)
        assertTrue("the trigger is at least 128dp wide", trigger.bounds.width / density >= 127.5f)
    }

    @Test fun withNothingPendingAndNoErrorThePartIsTheTriggersHeight() {
        val read = paparazzi.readSemantics {
            KozmosMaterialTheme {
                KozmosLanguageSwitcher(languages, "en-GB", onLocaleRequest = {}, modifier = Modifier.testTag("switcher"))
            }
        }
        val part = read.unmerged.single { it.tag == "switcher" }
        val trigger = read.named("Language, English (UK)")
        assertEquals(
            "the empty regions add nothing under the trigger, as React's and iOS's",
            trigger.frame.height, part.frame.height, 0.5f
        )
    }

    @Test fun pendingIsDisabledButKeepsFocusAndSaysWhy() {
        val read = paparazzi.readSemantics {
            KozmosMaterialTheme { KozmosLanguageSwitcher(languages, "en-GB", onLocaleRequest = {}, pending = true) }
        }
        val trigger = read.named("Language, English (UK)")
        assertFalse(trigger.enabled)
        assertEquals("Changing language…", trigger.stateDescription)
        assertNotNull("pending keeps the trigger focusable", trigger.requestFocus)
        val status = read.merged.single { it.liveRegion == LiveRegionMode.Polite }
        assertEquals(listOf("Changing language…"), status.texts)
    }

    @Test fun disabledLeavesTheFocusOrder() {
        val read = paparazzi.readSemantics {
            KozmosMaterialTheme { KozmosLanguageSwitcher(languages, "en-GB", onLocaleRequest = {}, disabled = true) }
        }
        val trigger = read.named("Language, English (UK)")
        assertFalse(trigger.enabled)
        assertNull(trigger.requestFocus)
    }

    @Test fun anErrorIsAnAssertiveRegionWithRetryThatWaitsWhilePending() {
        val failed = paparazzi.readSemantics {
            KozmosMaterialTheme {
                KozmosLanguageSwitcher(languages, "en-GB", onLocaleRequest = {}, error = "Couldn't change the language.", onRetry = {})
            }
        }
        val alert = failed.merged.single { it.liveRegion == LiveRegionMode.Assertive }
        assertEquals(listOf("Couldn't change the language."), alert.texts)
        assertTrue(failed.saying("Retry").enabled)
        assertEquals("Couldn't change the language.", failed.named("Language, English (UK)").stateDescription)

        val waiting = paparazzi.readSemantics {
            KozmosMaterialTheme {
                KozmosLanguageSwitcher(languages, "en-GB", onLocaleRequest = {}, pending = true, error = "Failed", onRetry = {})
            }
        }
        assertFalse(waiting.saying("Retry").enabled)
    }

    @Test fun theRegionsAreMountedWithNothingToSay() {
        val read = paparazzi.readSemantics {
            KozmosMaterialTheme { KozmosLanguageSwitcher(languages, "en-GB", onLocaleRequest = {}) }
        }
        assertEquals(1, read.unmerged.count { it.liveRegion == LiveRegionMode.Polite })
        assertEquals(1, read.unmerged.count { it.liveRegion == LiveRegionMode.Assertive })
    }
}
