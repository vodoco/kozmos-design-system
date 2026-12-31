package com.kozmos.components.navigationannouncer

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.unit.dp
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics

@Composable
fun KozmosNavigationAnnouncer(
    message: String,
    modifier: Modifier = Modifier,
    isActive: Boolean = true
) {
    val said = message.takeIf { isActive && it.isNotBlank() }
    val trackEvent = LocalKozmosAnalytics.current
    LaunchedEffect(said) {
        if (said != null) trackEvent(KozmosAnalyticsEvent(component = "A11y", eventName = "navigation_announced", properties = mapOf("message" to said)))
    }
    if (said == null) return

    Box(
        modifier = modifier
            .size(1.dp)
            .clearAndSetSemantics {
                liveRegion = LiveRegionMode.Assertive
                contentDescription = said
            }
    )
}
