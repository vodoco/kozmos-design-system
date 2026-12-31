// Tooltip.mdx's Compose snippet ("Implementation"), word for word below the
// package line: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.tooltip.KozmosTooltip

// visible is the app's. Given onOpenChange the tooltip watches the button
// and asks for it: as a pointer rests on it, a finger holds it or the
// keyboard's focus reaches it. Without it nothing is watched. Its side is
// Top by default; Top, Right, Bottom and Left are physical, as React's are,
// and Leading and Trailing follow the reading direction.
@Composable
fun AddToLibrary(add: () -> Unit) {
    var open by remember { mutableStateOf(false) }
    KozmosTooltip(tooltip = "Add to library", visible = open, onOpenChange = { open = it }) {
        KozmosButton(onClick = add) { Text("Hover") }
    }
}
