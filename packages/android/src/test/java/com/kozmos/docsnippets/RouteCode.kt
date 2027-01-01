// QRCode.mdx's Compose snippet, word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import com.kozmos.components.qrcode.KozmosQRCode

@Composable
fun RouteCode() {
    KozmosQRCode(
        value = "https://example.com/r/4x9k2",
        label = "Opens the route on your phone",
        size = 132.dp
    )
}
