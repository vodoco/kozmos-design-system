import SwiftUI

/// How tall a bottom sheet stands. A sheet given several opens at the
/// smallest, and a drag or its grip takes it from one to the next.
///
/// None is taller than `large`.
public enum KozmosBottomSheetDetent: Hashable, Sendable {
    /// Half of the screen.
    case medium
    /// All of the screen but 16 under the status bar.
    case large
    /// A share of the screen's height, from 0 to 1.
    case fraction(CGFloat)
    /// Room for this many points of contents, over the home indicator. The
    /// sheet's title and its close are counted in them.
    case height(CGFloat)
    /// As tall as what it holds, up to `large`, as the web's sheet and
    /// Android's are. Contents that take all the height they are offered, a
    /// scroll view or a list, stand at `large`.
    case content
}

extension KozmosBottomSheetDetent {
    /// The system's heights, as far as they can be told. They can be compared
    /// and not read, so each is looked up among the ones an app writes: medium
    /// and large, every whole per cent, and every whole point up to 1200. Any
    /// other, a custom one among them, is medium.
    static func reading(_ detents: Set<PresentationDetent>) -> Set<KozmosBottomSheetDetent> {
        Set(detents.map { known[$0] ?? .medium })
    }

    private static let known: [PresentationDetent: KozmosBottomSheetDetent] = {
        var known: [PresentationDetent: KozmosBottomSheetDetent] = [:]
        for points in 1...1200 { known[.height(CGFloat(points))] = .height(CGFloat(points)) }
        for hundredths in 1...100 { known[.fraction(CGFloat(hundredths) / 100)] = .fraction(CGFloat(hundredths) / 100) }
        known[.medium] = .medium
        known[.large] = .large
        return known
    }()

    /// What VoiceOver hears for it, in the words the map's panel uses.
    var spoken: String {
        switch self {
        case .medium: return "Half height"
        case .large: return "Expanded"
        case .content: return "Fitted to content"
        case .fraction(let share): return "\(Int((share * 100).rounded())) percent"
        case .height(let points): return "\(Int(points.rounded())) points"
        }
    }

    #if !os(iOS)
    /// For the system's sheet, which is as tall as what it holds without one.
    static func systems(_ detents: Set<KozmosBottomSheetDetent>) -> Set<PresentationDetent> {
        Set(detents.compactMap { detent in
            switch detent {
            case .medium: return .medium
            case .large: return .large
            case .fraction(let share): return .fraction(share)
            case .height(let points): return .height(points)
            case .content: return nil
            }
        })
    }
    #endif
}
