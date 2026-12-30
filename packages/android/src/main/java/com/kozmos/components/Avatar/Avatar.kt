package com.kozmos.components.avatar

import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import coil.compose.AsyncImage
import coil.compose.AsyncImagePainter
import com.kozmos.tokens.KozmosThemeTokens
import kotlinx.coroutines.delay

/** An Avatar's size, as React's `size` (decision 221). */
enum class KozmosAvatarSize(val dimension: androidx.compose.ui.unit.Dp) {
    /** 40, its initials 14 medium. */
    Default(KozmosDimensions.primitivesLayoutSizing500),

    /** 24, its initials 12: for a row that keeps its own height, such as an option's media (decision 215). */
    Sm(KozmosDimensions.primitivesLayoutSizing300)
}

/**
 * Where an avatar's picture has got to, React's `onLoadingStatusChange`:
 * asked for, drawn, or not to be had, and the initials stay.
 */
enum class KozmosAvatarLoadingStatus { Loading, Loaded, Error }

/**
 * A person's or a thing's picture in a circle, or its initials.
 *
 * [delayMs], React's `AvatarFallback.delayMs` (GAP-406), is how long the
 * initials wait for the picture, so one that comes at once never flashes
 * them; until then nothing is drawn in its place. Null, the default, they
 * show at once.
 *
 * [onLoadingStatusChange], React's `AvatarImage.onLoadingStatusChange`, is
 * told as the picture loads, and again for another [imageUrl]; never for an
 * avatar with none.
 */
@Composable
fun KozmosAvatar(
    imageUrl: String?,
    fallbackText: String,
    modifier: Modifier = Modifier,
    /** [KozmosAvatarSize.Default], 40, or [KozmosAvatarSize.Sm], 24 (decision 221). */
    size: KozmosAvatarSize = KozmosAvatarSize.Default,
    // Last, so a call by position still compiles.
    delayMs: Int? = null,
    onLoadingStatusChange: ((KozmosAvatarLoadingStatus) -> Unit)? = null
) {
    // The initials stand in until the image has loaded, and stay if it never
    // does, as React's Radix fallback and SwiftUI's AsyncImage placeholder.
    // With a URL, a slow or broken image left an empty grey circle until
    // 2026-10-20.
    var status by remember(imageUrl) { mutableStateOf<KozmosAvatarLoadingStatus?>(null) }
    val tell by rememberUpdatedState(onLoadingStatusChange)
    // Once waited for, the initials wait for no later picture, as Radix's.
    var waited by remember { mutableStateOf(delayMs == null) }
    if (delayMs != null) {
        LaunchedEffect(delayMs) {
            delay(delayMs.toLong())
            waited = true
        }
    }
    KozmosAvatarFace(
        fallbackText = fallbackText,
        loaded = status == KozmosAvatarLoadingStatus.Loaded,
        modifier = modifier,
        size = size,
        // Only while there is a wait: an app may take it away half way.
        waiting = delayMs != null && !waited
    ) {
        if (imageUrl != null) {
            AsyncImage(
                model = imageUrl,
                contentDescription = null,
                contentScale = ContentScale.Crop,
                onState = { state ->
                    val next = when (state) {
                        is AsyncImagePainter.State.Success -> KozmosAvatarLoadingStatus.Loaded
                        is AsyncImagePainter.State.Error -> KozmosAvatarLoadingStatus.Error
                        else -> KozmosAvatarLoadingStatus.Loading
                    }
                    if (next != status) {
                        status = next
                        tell?.invoke(next)
                    }
                },
                modifier = Modifier.matchParentSize()
            )
        }
    }
}

/**
 * What the avatar draws: a circle with the image in it, cropped. Until the
 * image has [loaded] the initials on the muted fill stand in for it; once it
 * has, nothing is drawn under it, as on the web, where the fallback goes once
 * the image loads. Nor is anything while they are [waiting] for it.
 */
@Composable
internal fun KozmosAvatarFace(
    fallbackText: String,
    loaded: Boolean,
    modifier: Modifier = Modifier,
    size: KozmosAvatarSize = KozmosAvatarSize.Default,
    waiting: Boolean = false,
    image: @Composable BoxScope.() -> Unit
) {
    val standsIn = !loaded && !waiting
    Box(
        modifier = modifier
            .size(size.dimension)
            .clip(CircleShape)
            .then(if (standsIn) Modifier.background(KozmosThemeTokens.primitivesColorsBackground200) else Modifier),
        contentAlignment = Alignment.Center
    ) {
        if (standsIn) {
            Text(
                text = fallbackText,
                style = if (size == KozmosAvatarSize.Sm) MaterialTheme.typography.bodySmall else MaterialTheme.typography.labelLarge,
                color = KozmosInk.Default
            )
        }
        image()
    }
}
