import CoreGraphics

extension KozmosEmotion {
    /// The sign on a state's mark, so its colour is never all that tells it: the
    /// lines to stroke, on 16 by 16. Themed is the client's own colour, and no
    /// state.
    var chartGlyph: [[CGPoint]]? {
        func line(_ points: (Double, Double)...) -> [CGPoint] { points.map { CGPoint(x: $0.0, y: $0.1) } }
        switch self {
        case .success: return [line((4.75, 8.25), (7, 10.5), (11.25, 5.75))]
        case .alert: return [line((8, 4.5), (8, 8.25)), line((8, 11.25), (8.01, 11.25))]
        case .danger: return [line((10.75, 5.25), (5.25, 10.75)), line((5.25, 5.25), (10.75, 10.75))]
        case .informative: return [line((8, 11.5), (8, 7.75)), line((8, 4.75), (8.01, 4.75))]
        case .neutral: return [line((5, 8), (11, 8))]
        case .themed: return nil
        }
    }
}
