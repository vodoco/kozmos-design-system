package com.kozmos.components.button

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.compositionLocalOf
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics

/** Whether a button tells analytics of its own press: off inside [KozmosWithoutGenericClick]. */
private val LocalKozmosGenericClick = compositionLocalOf { true }

/**
 * Round the one button whose press its part tells analytics of by an event of
 * its own, so one press is one event, as React's `WithoutGenericClick`. Never
 * round an app's slot: a button there is the app's, and tells of itself.
 */
@Composable
internal fun KozmosWithoutGenericClick(button: @Composable () -> Unit) =
    CompositionLocalProvider(LocalKozmosGenericClick provides false, content = button)

/**
 * [onClick], after telling analytics that a button was pressed, as React's
 * Button does: every Kozmos button's, and that of a control a part draws where
 * React's draws a Button. [variant] is React's name for its look. Its emotion
 * is told where it has one: React's null has no text.
 */
@Composable
internal fun kozmosButtonClick(
    variant: String,
    emotion: KozmosButtonEmotion? = null,
    enabled: Boolean = true,
    onClick: () -> Unit
): () -> Unit {
    if (!LocalKozmosGenericClick.current) return onClick
    val trackEvent = LocalKozmosAnalytics.current
    return {
        if (enabled) trackEvent(
            KozmosAnalyticsEvent(
                component = "Button", eventName = "button_clicked",
                properties = listOfNotNull("variant" to variant, emotion?.let { "emotion" to it.name.lowercase() }, "disabled" to "false").toMap()
            )
        )
        onClick()
    }
}
