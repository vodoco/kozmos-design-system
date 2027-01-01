// ScannerViewfinder.mdx's SwiftUI snippet, word for word below this comment: compiled
// here, so a renamed or removed parameter fails in this target rather than in
// a reader's project. Change the two together.
import SwiftUI
import Kozmos

// The camera is the app's: it asks for it, starts it, stops it and reads the
// code. CameraPicture is its preview layer, filling its frame.
struct CodeScanner<CameraPicture: View>: View {
    let picture: CameraPicture
    // Your scanner has read a code.
    let read: Bool
    let onClose: () -> Void
    let onEnter: () -> Void

    var body: some View {
        KozmosScannerViewfinder(
            title: "Scan a code",
            closeLabel: "Close the scanner",
            hint: read ? "Code found." : "Point the camera at the code on the wall.",
            detected: read,
            onClose: onClose
        ) {
            picture
        } action: {
            KozmosButton("Enter a code instead", variant: .link, action: onEnter)
        }
    }
}
