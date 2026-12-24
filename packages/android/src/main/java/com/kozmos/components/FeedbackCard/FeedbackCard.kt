package com.kozmos.components.feedbackcard

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.rating.KozmosRating
import com.kozmos.components.input.KozmosWashedField
import com.kozmos.components.surface.KozmosInk
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosShadows
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.components.surface.KozmosSurfaceDefaults
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.kozmosMutedForeground
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics

/**
 * [surface] is what the card is made of, as React's `surface` prop:
 * [KozmosSurfaceStyle.Solid] (the default) or [KozmosSurfaceStyle.Glass], for a
 * card over the map. Until 2026-09-22 Compose drew it solid only.
 */
@Composable
fun KozmosFeedbackCard(
    modifier: Modifier = Modifier,
    surface: KozmosSurfaceStyle = KozmosSurfaceStyle.Solid,
    title: String = "Rate your experience",
    description: String = "How was your navigation today?",
    isSubmitting: Boolean = false,
    successMessage: String = "Thank you for the feedback!",
    onSubmitFeedback: ((Int, String) -> Unit)? = null
) {
    val trackEvent = LocalKozmosAnalytics.current
    var rating by remember { mutableStateOf(0) }
    var comment by remember { mutableStateOf("") }
    var submitted by remember { mutableStateOf(false) }

    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusPanel),
        // The solid surface React's card sits on by default, themed: the
        // background with the subtle border. It was the background at 90 %
        // under a near-black hairline at 8 % until 2026-09-22.
        color = KozmosSurfaceDefaults.tint(surface),
        tonalElevation = 6.dp,
        shadowElevation = KozmosShadows.semanticsElevationOverlay,
        border = KozmosSurfaceDefaults.border(surface)
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing200),
            modifier = Modifier
                .fillMaxWidth()
                .padding(KozmosDimensions.primitivesLayoutSpacing300)
        ) {
            if (submitted) {
                KozmosFeedbackThanks(successMessage)
            } else {
                // React's text-foreground, as the thanks: it was
                // foreground/100.
                // A heading, as React's title is an h3 (decision 270).
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleMedium,
                    color = KozmosInk.Default,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.semantics { heading() }
                )
                // Muted, and on glass the foreground colour (decision 48).
                Text(
                    text = description,
                    style = MaterialTheme.typography.bodyMedium,
                    color = kozmosMutedForeground(surface),
                    textAlign = TextAlign.Center
                )

                KozmosRating(value = rating, onValueChange = { rating = it })

                // Washed, as React's comment box is, not the outlined text
                // area: it was the standard one, 96 high, until 2026-09-22.
                KozmosWashedField(
                    value = comment,
                    onValueChange = { comment = it },
                    placeholder = "Tell us more about your experience...",
                    modifier = Modifier.fillMaxWidth(),
                    multiline = true
                )

                KozmosButton(
                    onClick = {
                        trackEvent(KozmosAnalyticsEvent(component = "FeedbackCard", eventName = "feedback_submitted", properties = mapOf("rating" to rating.toString())))
                        onSubmitFeedback?.invoke(rating, comment)
                        submitted = true
                    },
                    enabled = rating > 0 && !isSubmitting,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(if (isSubmitting) "Submitting..." else "Submit Feedback")
                }
            }
        }
    }
}

/**
 * The thanks, once sent: the mark over the message, in the card's column. The
 * message is foreground/0, React's `text-foreground` (it was foreground/100).
 */
@Composable
internal fun KozmosFeedbackThanks(message: String) {
    KozmosFeedbackMark()
    Text(
        text = message,
        style = MaterialTheme.typography.titleMedium,
        color = KozmosInk.Default,
        textAlign = TextAlign.Center
    )
}

/**
 * The thanks' mark, as React's: a 24dp check in the success text role on a
 * 48dp disc of success 800 at 10 %, `bg-success/10 text-success-text`. It was
 * a 48dp filled check with no disc.
 */
@Composable
internal fun KozmosFeedbackMark() {
    Box(
        modifier = Modifier
            .size(48.dp)
            .background(KozmosThemeTokens.primitivesColorsEmotionalSuccess800.copy(alpha = 0.1f), CircleShape),
        contentAlignment = Alignment.Center
    ) {
        Icon(
            imageVector = KozmosPointrIcons.CheckCircle,
            contentDescription = null,
            tint = KozmosThemeTokens.semanticsEmotionSuccessText,
            modifier = Modifier.size(24.dp)
        )
    }
}
