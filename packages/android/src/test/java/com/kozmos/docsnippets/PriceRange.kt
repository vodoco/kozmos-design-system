// Slider.mdx's Compose snippet ("Several thumbs on Android"), word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import com.kozmos.components.slider.KozmosSlider

// A thumb for each value, in steps of 5 and never nearer than 10. The price
// follows the finger; the search runs once, as the drag ends. TalkBack hears
// "Price", then each thumb by its own name.
@Composable
fun PriceRange(initial: List<Float>, search: (List<Float>) -> Unit) {
    var price by remember { mutableStateOf(initial) }
    KozmosSlider(
        values = price,
        onValuesChange = { price = it },
        valueRange = 0f..100f,
        showValue = true,
        label = "Price",
        step = 5f,
        minStepsBetweenThumbs = 2,
        thumbLabels = listOf("Lowest price", "Highest price"),
        onValueCommit = search
    )
}
