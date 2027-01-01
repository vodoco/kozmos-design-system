import SwiftUI

/// What is drawn over a camera while a person takes a photo (decision 278,
/// GAP-246), as React's `CameraViewfinder` draws it: its picture dimmed but for
/// a clear square 326 wide, a close button and a title over it, and at its
/// foot a card with a hint and the shutter.
///
/// It draws and does nothing else. It never opens the camera, never asks for
/// it and never takes a picture: your app asks for permission, gives the
/// camera's picture as `feed`, and takes the photo when the shutter is pressed.
/// What the photo holds is your app's to cut. To read a code, use
/// `KozmosScannerViewfinder`, which says how the two fill the screen.
public struct KozmosCameraViewfinder<Feed: View>: View {
    let chrome: KozmosViewfinderChrome<Feed, EmptyView, KozmosViewfinderShutter>

    /// - Parameters:
    ///   - title: What the camera is for, in white over the picture.
    ///   - titleLevel: The title's rank: `.h1` when the viewfinder is a screen
    ///     of its own, `.h2` under a screen's own title.
    ///   - closeLabel: The close button's name.
    ///   - frameLabel: What VoiceOver says for the clear square. Left out, it
    ///     is not read, and the hint alone says what to do.
    ///   - hint: What to do, on the card. A new one is read out.
    ///   - shutterLabel: The shutter's words, under it and its name: "Take the
    ///     photo".
    ///   - busy: Your app is taking the picture: the shutter turns an arc and
    ///     hears no second press. It keeps its focus. Change `shutterLabel`
    ///     with it.
    ///   - onShutter: The shutter is pressed: take the picture.
    ///   - feed: The camera's picture. It fills the part, so let it fill its
    ///     frame and be cut, never squeezed.
    public init(
        title: String,
        titleLevel: KozmosHeadingLevel = .h1,
        closeLabel: String,
        frameLabel: String? = nil,
        hint: String,
        shutterLabel: String,
        busy: Bool = false,
        onShutter: @escaping () -> Void,
        onClose: @escaping () -> Void,
        @ViewBuilder feed: () -> Feed = { EmptyView() }
    ) {
        chrome = KozmosViewfinderChrome(
            size: 326, title: title, titleLevel: titleLevel, closeLabel: closeLabel, frameLabel: frameLabel,
            hint: hint, onClose: onClose, feed: feed(), action: EmptyView(),
            shutter: KozmosViewfinderShutter(label: shutterLabel, busy: busy, onPress: onShutter))
    }

    public var body: some View { chrome }
}

/// The shutter over its words: a button of 72, a white ring 4 wide round a
/// white disc of 56, which the arc turns on while the app takes the picture.
struct KozmosViewfinderShutter: View {
    let label: String
    let busy: Bool
    let onPress: () -> Void
    @KozmosGenericClick private var tellClick

    var body: some View {
        VStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            Button(action: press) { disc }
                .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: Circle()))
                // Busy, it only hears no press: disabled, it would lose a
                // keyboard's focus. VoiceOver is told it is dimmed.
                .accessibilityRepresentation { Button(label, action: press).disabled(busy) }
            // The button's name already says it.
            KozmosText(label, style: .subheadline, tone: .onEmphasis)
                .multilineTextAlignment(.center)
                .fixedSize(horizontal: false, vertical: true)
                .kozmosViewfinderShade()
                .accessibilityHidden(true)
        }
    }

    private var disc: some View {
        let white = KozmosColors.primitivesColorsWhite
        return Circle().fill(white)
            .frame(width: 56, height: 56)
            .overlay {
                if busy { KozmosSpinner(diameter: 32, color: KozmosColors.semanticsOverlayScrim) }
            }
            .frame(width: 72, height: 72)
            .overlay(Circle().strokeBorder(white, lineWidth: 4))
            .contentShape(Circle())
    }

    func press() {
        guard !busy else { return }
        tellClick("ghost")
        onPress()
    }
}
