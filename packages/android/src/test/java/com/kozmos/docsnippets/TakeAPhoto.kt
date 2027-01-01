// CameraViewfinder.mdx's Compose snippet, word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.cameraviewfinder.KozmosCameraViewfinder

// The camera is yours: you ask for it, start it and stop it. Its picture is
// such as CameraX's PreviewView in an AndroidView, filling the room it is given.
@Composable
fun TakeAPhoto(
    camera: @Composable () -> Unit,
    // You are taking the picture.
    busy: Boolean,
    onClose: () -> Unit,
    onShutter: () -> Unit
) {
    KozmosCameraViewfinder(
        title = "Photo of the beacon",
        closeLabel = "Close the camera without a photo",
        onClose = onClose,
        hint = "Frame the beacon fixed in place with its label in view, so it can be checked.",
        shutterLabel = if (busy) "Taking the photo" else "Take the photo",
        onShutter = onShutter,
        busy = busy
    ) {
        camera()
    }
}
