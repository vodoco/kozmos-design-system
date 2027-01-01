// ScannerViewfinder.mdx's Compose snippet, word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.scannerviewfinder.KozmosScannerViewfinder

// The camera is yours: you ask for it, start it and stop it. Its picture is
// such as CameraX's PreviewView in an AndroidView, filling the room it is given.
@Composable
fun ScanACode(
    camera: @Composable () -> Unit,
    // Your scanner has read a code.
    read: Boolean,
    onClose: () -> Unit,
    onEnter: () -> Unit
) {
    KozmosScannerViewfinder(
        title = "Scan a code",
        closeLabel = "Close the scanner",
        onClose = onClose,
        hint = if (read) "Code found." else "Point the camera at the code on the wall.",
        detected = read,
        action = {
            KozmosButton(onClick = onEnter, variant = KozmosButtonVariant.Link) {
                Text("Enter a code instead")
            }
        }
    ) {
        camera()
    }
}
