// CameraViewfinder.mdx's SwiftUI snippet, word for word below this comment: compiled
// here, so a renamed or removed parameter fails in this target rather than in
// a reader's project. Change the two together.
import SwiftUI
import Kozmos

// The camera is the app's: it asks for it, starts it, stops it and takes the
// picture. CameraPicture is its preview layer, filling its frame.
struct BeaconPhoto<CameraPicture: View>: View {
    let picture: CameraPicture
    // You are taking the picture.
    let busy: Bool
    let onClose: () -> Void
    let onShutter: () -> Void

    var body: some View {
        KozmosCameraViewfinder(
            title: "Photo of the beacon",
            closeLabel: "Close the camera without a photo",
            hint: "Frame the beacon with its label in view.",
            shutterLabel: busy ? "Taking the photo" : "Take the photo",
            busy: busy,
            onShutter: onShutter,
            onClose: onClose
        ) {
            picture
        }
    }
}
