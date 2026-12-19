// Search.mdx's Compose snippet ("Implementation"), word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.search.KozmosSearch

// A field with a search icon. A label, drawn over it, is read right before
// it, as Input's label is. With none, as here, the placeholder, shown while
// the field is empty, is its only words: React's aria-label has no
// counterpart. Given words, as React's error="...", it is in error: the edge
// is danger 600, the words are drawn under it in the danger text role, and
// TalkBack says them with the field.
@Composable
fun SearchPlaces(query: String, onQueryChange: (String) -> Unit, noMatch: String?) {
    KozmosSearch(
        value = query,
        onValueChange = onQueryChange,
        placeholder = "Search places",
        errorMessage = noMatch
    )
}
