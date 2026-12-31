// Slider.mdx's SwiftUI snippet ("Implementation"), word for word below this comment:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// The label is drawn over the slider and is its name, as React's label.
// Given words, as React's error="...", it is in error: the track's line, its
// range and the thumb's ring are danger 600, the label and the words under it
// are the danger text role, and VoiceOver says the words after the value.
struct VolumeSlider: View {
    @Binding var volume: Double
    let problem: String?

    var body: some View {
        KozmosSlider(value: $volume, range: 0...100, label: "Volume", errorMessage: problem)
    }
}
