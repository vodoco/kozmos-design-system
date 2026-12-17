// FloatingActionButton.mdx's Compose snippet, word for word below the
// package line: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.floatingactionbutton.KozmosFloatingActionButton

// A plus by default: icon is an ImageVector. TalkBack calls it by
// contentDescription, as aria-label is on the web; without one it has no
// name. React's sm size is Sm, 48, and its secondary variant, the neutral
// fill, Secondary. It sits where you put it: there is no fixed placement.
@Composable
fun AddPlaceButton(addPlace: () -> Unit) {
    KozmosFloatingActionButton(onClick = addPlace, contentDescription = "Add place")
}
