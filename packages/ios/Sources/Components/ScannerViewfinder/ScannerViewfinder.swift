import SwiftUI

/// What is drawn over a camera while a person scans a code (decision 278,
/// GAP-241), as React's `ScannerViewfinder` draws it: its picture dimmed but
/// for a clear square 250 wide, a close button and a title over it, and a card
/// with a hint and one action at its foot.
///
/// It draws and does nothing else. It never opens the camera, never asks for
/// it and never reads a code: your app asks for permission, gives the camera's
/// picture as `feed`, reads the code and passes `detected` when it has one.
/// Leave it out until your app has permission. To take a photo, use
/// `KozmosCameraViewfinder`.
///
/// It fills the box it is put in and runs to the screen's edges, as in a
/// `fullScreenCover`. At the largest text the square grows smaller first, then
/// it all scrolls: nothing is cut. On a phone on its side the square keeps its
/// size in the middle, with the title at its start and the card at its end.
/// Every word is yours.
public struct KozmosScannerViewfinder<Feed: View, Action: View>: View {
    let chrome: KozmosViewfinderChrome<Feed, Action, EmptyView>

    /// - Parameters:
    ///   - title: What the camera is for, in white over the picture.
    ///   - titleLevel: The title's rank: `.h1` when the viewfinder is a screen
    ///     of its own, `.h2` under a screen's own title.
    ///   - closeLabel: The close button's name.
    ///   - frameLabel: What VoiceOver says for the clear square. Left out, it
    ///     is not read, and the hint alone says what to do.
    ///   - hint: What to do, on the card at the foot. A new one is read out.
    ///   - detected: Your scanner has read a code: the square's edge turns
    ///     green, with a tick in its middle. Change `hint` with it, so it is
    ///     said too.
    ///   - feed: The camera's picture. It fills the part, so let it fill its
    ///     frame and be cut, never squeezed.
    ///   - action: One way on without the camera, under the hint: a link
    ///     Button such as "Enter a code instead".
    public init(
        title: String,
        titleLevel: KozmosHeadingLevel = .h1,
        closeLabel: String,
        frameLabel: String? = nil,
        hint: String,
        detected: Bool = false,
        onClose: @escaping () -> Void,
        @ViewBuilder feed: () -> Feed = { EmptyView() },
        @ViewBuilder action: () -> Action = { EmptyView() }
    ) {
        chrome = KozmosViewfinderChrome(
            size: 250, title: title, titleLevel: titleLevel, closeLabel: closeLabel, frameLabel: frameLabel,
            hint: hint, detected: detected, onClose: onClose, feed: feed(), action: action(), shutter: EmptyView())
    }

    public var body: some View { chrome }
}
