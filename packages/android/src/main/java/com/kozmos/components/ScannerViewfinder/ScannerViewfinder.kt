package com.kozmos.components.scannerviewfinder

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier

/**
 * What is drawn over a camera while a person scans a code (GAP-241): its
 * picture dimmed but for a clear square 250dp wide, a close button and a title
 * over it, and a card with a hint and one action at its foot. It fills the box
 * it is put in, so give that box a height: the window, or a dialog's. It keeps
 * its words clear of the system's bars and a notch.
 *
 * It draws and does nothing else. It never opens the camera, never asks for it
 * and never reads a code. Your app asks for permission, puts the camera's
 * picture in as [feed], reads the code and passes [detected] when it has one.
 * Leave it out until you have permission; when that is refused, or there is no
 * camera, show a `KozmosEmptyState` with the way on without one.
 *
 * The square stays where it is when the hint changes. In a low box, or with
 * large text, it moves up to the title, then grows smaller; then all of it
 * scrolls. On a phone on its side it keeps its size in the middle, with the
 * title at its start and the card at its end.
 *
 * TalkBack hears the title as a heading, and a new [hint] where the reader is.
 * Compose's headings have no rank, so there is no `titleLevel` here.
 *
 * @param title What the camera is for, in white over the picture.
 * @param closeLabel The close button's name.
 * @param hint What to do, on the card at the foot. Keep a new one to what
 *   changed.
 * @param frameLabel What TalkBack says for the clear square. Left out, it is
 *   not read, and the hint alone says what to do.
 * @param action One way on without the camera, under the hint: a link button
 *   such as "Enter a code instead". A person who can't aim a camera needs it.
 * @param detected Your scanner has read a code: the square's edge turns green,
 *   with a tick in its middle. Change the hint with it, so it is said too.
 * @param feed The camera's picture, such as CameraX's `PreviewView` in an
 *   `AndroidView`, which you start and stop. It is given the whole part: have
 *   it fill that and cut its sides, not squeeze. Dark without one.
 */
@Composable
fun KozmosScannerViewfinder(
    title: String,
    closeLabel: String,
    onClose: () -> Unit,
    hint: String,
    modifier: Modifier = Modifier,
    frameLabel: String? = null,
    action: (@Composable () -> Unit)? = null,
    detected: Boolean = false,
    feed: @Composable () -> Unit = {}
) = ViewfinderChrome(
    title = title, closeLabel = closeLabel, onClose = onClose, hint = hint, modifier = modifier,
    size = ViewfinderScanSize, frameLabel = frameLabel, detected = detected, action = action, feed = feed
)
