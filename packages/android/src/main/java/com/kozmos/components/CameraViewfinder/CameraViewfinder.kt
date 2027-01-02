package com.kozmos.components.cameraviewfinder

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.ripple.rememberRipple
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.kozmos.components.KozmosClickableSurface
import com.kozmos.components.button.kozmosButtonClick
import com.kozmos.components.scannerviewfinder.ViewfinderChrome
import com.kozmos.components.scannerviewfinder.ViewfinderPhotoSize
import com.kozmos.components.scannerviewfinder.ViewfinderWords
import com.kozmos.components.spinner.KozmosSpinner
import com.kozmos.tokens.KozmosThemeTokens

/**
 * What is drawn over a camera while a person takes a photo (GAP-246): its
 * picture dimmed but for a clear square 326dp wide, a close button and a title
 * over it, and at its foot a card with a hint and the shutter. It fills the
 * box it is put in, so give that box a height: the window, or a dialog's. It
 * keeps its words clear of the system's bars and a notch.
 *
 * It draws and does nothing else. It never opens the camera, never asks for it
 * and never takes a picture. Your app asks for permission, puts the camera's
 * picture in as [feed], and takes the photo when the shutter is pressed. The
 * square says what to frame; what the photo holds is your app's to cut. Leave
 * it out until you have permission; when that is refused, or there is no
 * camera, show a `KozmosEmptyState` with the way on without one.
 *
 * In a low box, or with large text, the square moves up to the title, then
 * grows smaller; then all of it scrolls. On a phone on its side it is as tall
 * as there is room for, in the middle, with the title at its start and the
 * card and the shutter at its end.
 *
 * TalkBack hears the title as a heading, and a new [hint] where the reader is.
 * Compose's headings have no rank, so there is no `titleLevel` here.
 *
 * @param title What the camera is for, in white over the picture.
 * @param closeLabel The close button's name.
 * @param hint What to frame, on the card at the foot. Keep a new one to what
 *   changed.
 * @param shutterLabel The shutter's words, under it and its name: "Take the
 *   photo".
 * @param onShutter The shutter is pressed: take the picture.
 * @param frameLabel What TalkBack says for the clear square. Left out, it is
 *   not read, and the hint alone says what to do.
 * @param busy Your app is taking the picture: an arc turns on the shutter and
 *   a second press does nothing. It keeps focus, and the close button still
 *   works. Change [shutterLabel] with it, so it is said too.
 * @param feed The camera's picture, such as CameraX's `PreviewView` in an
 *   `AndroidView`, which you start and stop. It is given the whole part: have
 *   it fill that and cut its sides, not squeeze. Dark without one.
 */
@Composable
fun KozmosCameraViewfinder(
    title: String,
    closeLabel: String,
    onClose: () -> Unit,
    hint: String,
    shutterLabel: String,
    onShutter: () -> Unit,
    modifier: Modifier = Modifier,
    frameLabel: String? = null,
    busy: Boolean = false,
    feed: @Composable () -> Unit = {}
) = ViewfinderChrome(
    title = title, closeLabel = closeLabel, onClose = onClose, hint = hint, modifier = modifier,
    size = ViewfinderPhotoSize, frameLabel = frameLabel, feed = feed,
    shutter = {
        Column(Modifier, Arrangement.spacedBy(8.dp), Alignment.CenterHorizontally) {
            Shutter(shutterLabel, busy, onShutter)
            // The button's name already says it.
            ViewfinderWords(shutterLabel, MaterialTheme.typography.bodyMedium, Modifier.clearAndSetSemantics { }, TextAlign.Center)
        }
    }
)

/** The shutter: a button of 72, a white ring 4 wide round a white disc of 56, and the arc on it, half black, while the picture is taken. */
@Composable
private fun Shutter(label: String, busy: Boolean, onPress: () -> Unit) {
    val white = KozmosThemeTokens.primitivesColorsWhite
    val ink = KozmosThemeTokens.semanticsOverlayScrim
    val source = remember { MutableInteractionSource() }
    val focused by source.collectIsFocusedAsState()
    val press = kozmosButtonClick("ghost", enabled = !busy, onClick = onPress)
    KozmosClickableSurface(
        // Busy, it is not disabled, which would take its focus: it hears no press.
        onClick = { if (!busy) press() },
        modifier = Modifier.size(72.dp).semantics {
            contentDescription = label
            if (busy) disabled()
        },
        enabled = true,
        shape = CircleShape,
        color = Color.Transparent,
        contentColor = ink,
        interactionSource = source,
        indication = if (busy) null else rememberRipple(),
        focusRing = focused,
        border = BorderStroke(4.dp, white)
    ) {
        Box(contentAlignment = Alignment.Center) {
            Box(Modifier.size(56.dp).background(white, CircleShape), Alignment.Center) {
                if (busy) KozmosSpinner(Modifier.clearAndSetSemantics { }, dimension = 32.dp, color = ink)
            }
        }
    }
}
