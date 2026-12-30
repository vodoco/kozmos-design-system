import SwiftUI

/// An Avatar's size, as React's `size` (decision 221).
public enum KozmosAvatarSize: Equatable, Sendable, CaseIterable {
    /// 40, the Avatar as it always was.
    case `default`
    /// 24, its initials in the caption type, 12: for a row that keeps its own
    /// height, such as an option's media (decision 215).
    case sm

    /// Its width and height.
    public var dimension: CGFloat {
        self == .sm ? KozmosDimensions.primitivesLayoutSizing300 : KozmosDimensions.primitivesLayoutSizing500
    }
}

/// Where an avatar's picture has got to, React's `onLoadingStatusChange`:
/// asked for, drawn, or not to be had, and the initials stay.
public enum KozmosAvatarLoadingStatus: String, CaseIterable, Sendable {
    case loading
    case loaded
    case error

    init(_ phase: AsyncImagePhase) {
        switch phase {
        case .success: self = .loaded
        case .failure: self = .error
        default: self = .loading
        }
    }
}

public struct KozmosAvatar: View {
    let imageURL: URL?
    let fallbackText: String
    let size: KozmosAvatarSize
    let delayMs: Int?
    let onLoadingStatusChange: ((KozmosAvatarLoadingStatus) -> Void)?
    /// The initials have waited their time: they wait for no later picture,
    /// as Radix's do not.
    @State private var waited: Bool

    /// `size` is `.default`, 40, or `.sm`, 24 (decision 221).
    ///
    /// `delayMs`, React's `AvatarFallback.delayMs` (GAP-406), is how long the
    /// initials wait for the picture, so that one that comes at once never
    /// flashes them. Until then nothing is drawn or said in its place. None,
    /// the default, and they are there at once.
    ///
    /// `onLoadingStatusChange`, React's `AvatarImage.onLoadingStatusChange`,
    /// is told as the picture loads, and again for another `imageURL`, which
    /// then starts afresh: the initials are there until it comes, as on the
    /// web. Never told for an avatar with none.
    public init(imageURL: URL?, fallbackText: String, size: KozmosAvatarSize = .default,
                delayMs: Int? = nil, onLoadingStatusChange: ((KozmosAvatarLoadingStatus) -> Void)? = nil) {
        self.imageURL = imageURL
        self.fallbackText = fallbackText
        self.size = size
        self.delayMs = delayMs
        self.onLoadingStatusChange = onLoadingStatusChange
        _waited = State(initialValue: Self.wait(delayMs) == .zero)
    }

    /// Nothing given, and nothing that can be waited for, is no wait.
    private static func wait(_ delayMs: Int?) -> Duration { .milliseconds(max(0, delayMs ?? 0)) }

    /// The initials, 14 medium in the page's ink on the pale grey, and 12 in
    /// the small one: larger with the reader's text size as far as the circle,
    /// which does not grow, holds them.
    private var initials: some View {
        Text(fallbackText)
            .kozmosFont(size == .sm ? .caption : .small, weight: size == .sm ? .regular : .medium, lineBox: false, shrinksToFit: true)
            .foregroundColor(KozmosInk.default)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(KozmosColors.primitivesColorsBackground200)
    }

    /// What stands in for the picture: the initials, or nothing while they
    /// wait for it. Only while there is a wait: an app may take it away.
    @ViewBuilder private var standIn: some View {
        if Self.wait(delayMs) > .zero && !waited {
            Color.clear
        } else {
            initials
        }
    }

    /// The photo fills the circle, cropped where it is not square.
    static func photo(_ image: Image) -> some View {
        image.resizable().scaledToFill()
    }

    public var body: some View {
        Group {
            if let imageURL = imageURL {
                AsyncImage(url: imageURL) { phase in
                    Group {
                        if let image = phase.image {
                            Self.photo(image)
                        } else {
                            standIn
                        }
                    }
                    .background(KozmosAvatarWatch(
                        status: .init(phase), tell: onLoadingStatusChange))
                }
                // The system keeps the last picture, and its status, until the
                // next has come: one that is told of has its own from the start.
                .id(onLoadingStatusChange == nil ? nil : imageURL)
            } else {
                standIn
            }
        }
        .frame(width: size.dimension, height: size.dimension)
        .clipShape(Circle())
        .task(id: delayMs) {
            guard !waited else { return }
            try? await Task.sleep(for: Self.wait(delayMs))
            if !Task.isCancelled { waited = true }
        }
    }
}

/// Tells how the picture is doing, once for each status.
private struct KozmosAvatarWatch: View {
    let status: KozmosAvatarLoadingStatus
    let tell: ((KozmosAvatarLoadingStatus) -> Void)?

    var body: some View {
        Color.clear
            .onAppear { tell?(status) }
            .onChange(of: status) { tell?($0) }
    }
}
