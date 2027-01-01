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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.surface.kozmosDrawnHeight
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.rating.KozmosRating
import com.kozmos.components.input.KozmosWashedField
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosShadowedSurface
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.components.surface.KozmosSurfaceDefaults
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.kozmosMutedForeground
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import com.kozmos.components.button.KozmosWithoutGenericClick
import com.kozmos.components.fieldwrapper.KozmosCharacterCount
import com.kozmos.components.fieldwrapper.KozmosFieldFrame
import com.kozmos.components.fieldwrapper.kozmosFieldMessageLine
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.rating.KozmosRatingVariant
import com.kozmos.tokens.kozmosTextStyle

/**
 * [surface] is what the card is made of, as React's `surface` prop:
 * [KozmosSurfaceStyle.Solid] (the default) or [KozmosSurfaceStyle.Glass], for a
 * card over the map. Until 2026-09-22 Compose drew it solid only.
 *
 * [variant] is the scale asked with, Rating's own: stars, or the two thumbs
 * of a yes or a no, whose rating is 1 down and 2 up. [count] draws the
 * comment's characters under it, as Textarea's does: past its limit, or under
 * its minimum once something is typed, the comment is in error, and Submit
 * still works. [submitLabel], [submittingLabel] and [commentPlaceholder] are
 * the card's own words, for a product that translates (GAP-423).
 */
@Composable
fun KozmosFeedbackCard(
    modifier: Modifier = Modifier,
    surface: KozmosSurfaceStyle = KozmosSurfaceStyle.Solid,
    title: String = "Rate your experience",
    description: String = "How was your navigation today?",
    isSubmitting: Boolean = false,
    successMessage: String = "Thank you for the feedback!",
    // Before the callback, so a trailing lambda is still the callback.
    variant: KozmosRatingVariant = KozmosRatingVariant.Stars,
    count: KozmosCharacterCount? = null,
    submitLabel: String = "Submit Feedback",
    submittingLabel: String = "Submitting...",
    commentPlaceholder: String = "Tell us more about your experience...",
    onSubmitFeedback: ((Int, String) -> Unit)? = null
) {
    val trackEvent = LocalKozmosAnalytics.current
    var rating by remember { mutableStateOf(0) }
    var comment by remember { mutableStateOf("") }
    var submitted by remember { mutableStateOf(false) }

    KozmosShadowedSurface(
        style = surface,
        modifier = modifier,
        shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusPanel),
        tonalElevation = 6.dp,
        shadow = KozmosShadowRole.Overlay
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing200),
            modifier = Modifier
                .fillMaxWidth()
                .kozmosInsideEdge()
                .padding(KozmosDimensions.primitivesLayoutSpacing300)
        ) {
            if (submitted) {
                KozmosFeedbackThanks(successMessage)
            } else {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing75)
                ) {
                    // React's text-foreground, as the thanks: it was
                    // foreground/100.
                    // A heading, as React's title is an h3 (decision 270).
                    Text(
                        text = title,
                        style = kozmosTextStyle(18.sp, weight = FontWeight.SemiBold),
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
                }

                // 16 more over the stars and under them: 32 from the question and from the comment.
                KozmosRating(
                    value = rating,
                    onValueChange = { rating = it },
                    modifier = Modifier.padding(vertical = KozmosDimensions.primitivesLayoutSpacing200),
                    variant = variant
                )

                Column(verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing150)) {
                    // Washed, as React's comment box is, not the outlined text
                    // area: it was the standard one, 96 high, until 2026-09-22.
                    val counted = count?.resolve(comment)
                    KozmosFieldFrame(
                        label = null,
                        message = kozmosFieldMessageLine(counted?.text, counted?.message),
                        status = if (counted?.invalid == true) KozmosInputStatus.Error else KozmosInputStatus.Default,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        KozmosWashedField(
                            value = comment,
                            onValueChange = { comment = it },
                            placeholder = commentPlaceholder,
                            modifier = Modifier.fillMaxWidth(),
                            multiline = true,
                            errorMessage = counted?.message
                        )
                    }

                    KozmosWithoutGenericClick {
                        KozmosButton(
                            onClick = {
                                trackEvent(KozmosAnalyticsEvent(component = "FeedbackCard", eventName = "feedback_submitted", properties = mapOf("rating" to rating.toString())))
                                onSubmitFeedback?.invoke(rating, comment)
                                submitted = true
                            },
                            enabled = rating > 0 && !isSubmitting,
                            // Measured to what is drawn: 12 under the comment, 24 over the card's bottom.
                            modifier = Modifier.fillMaxWidth().kozmosDrawnHeight()
                        ) {
                            Text(if (isSubmitting) submittingLabel else submitLabel)
                        }
                    }
                }
            }
        }
    }
}

/** The call as it was before the card's own words: one that passes all of it by position still compiles. */
@Composable
fun KozmosFeedbackCard(
    modifier: Modifier,
    surface: KozmosSurfaceStyle,
    title: String,
    description: String,
    isSubmitting: Boolean,
    successMessage: String,
    onSubmitFeedback: ((Int, String) -> Unit)?
) = KozmosFeedbackCard(
    modifier, surface, title, description, isSubmitting, successMessage,
    variant = KozmosRatingVariant.Stars, onSubmitFeedback = onSubmitFeedback
)

/**
 * The thanks, once sent: the mark over the message, in the card's column. The
 * message is foreground/0, React's `text-foreground` (it was foreground/100).
 */
@Composable
internal fun KozmosFeedbackThanks(message: String) = Column(
    horizontalAlignment = Alignment.CenterHorizontally,
    verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing200),
    // 24 more than the card's own, over the mark and under the words.
    modifier = Modifier.padding(vertical = KozmosDimensions.primitivesLayoutSpacing300)
) {
    KozmosFeedbackMark()
    Text(
        text = message,
        style = kozmosTextStyle(18.sp, weight = FontWeight.SemiBold),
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
