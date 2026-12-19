// Slider.mdx's Compose snippet ("Implementation"), word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.slider.KozmosSlider

// The label is drawn over the slider and is its name, as React's label.
// Given words, as React's error="...", it is in error: the range, the thumb
// and a ring round the track are danger 600, the label and the words under
// it are the danger text role, and TalkBack says the words with the slider.
@Composable
fun VolumeSlider(volume: Float, onVolumeChange: (Float) -> Unit, problem: String?) {
    KozmosSlider(
        value = volume,
        onValueChange = onVolumeChange,
        valueRange = 0f..100f,
        label = "Volume",
        errorMessage = problem
    )
}
