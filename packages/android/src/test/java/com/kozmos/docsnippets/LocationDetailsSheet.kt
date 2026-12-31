// BottomSheet.mdx's Compose snippet, word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import com.kozmos.components.bottomsheet.KozmosBottomSheet
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.text.KozmosText
import com.kozmos.tokens.KozmosDimensions

// The sheet is open while it is composed; a swipe down, a tap outside or its
// close asks for it to go. It draws a drag handle, its title and its close,
// and no description or padding of its own: the content pads itself. KozmosText
// takes no tone, so the description is not muted as SwiftUI's is.
@Composable
fun LocationDetailsSheet() {
    var isOpen by remember { mutableStateOf(false) }
    KozmosButton(onClick = { isOpen = true }) { Text("Show details") }
    if (isOpen) {
        KozmosBottomSheet(
            onDismissRequest = { isOpen = false },
            title = "Location details",
            showCloseButton = true
        ) {
            KozmosText(
                text = "Reception is on the ground floor.",
                modifier = Modifier.padding(KozmosDimensions.primitivesLayoutSpacing200)
            )
        }
    }
}
