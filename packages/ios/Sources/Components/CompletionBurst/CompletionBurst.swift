import SwiftUI

/// A long piece of work is done (decision 283, GAP-244), as React's
/// `CompletionBurst` draws it: a mark in the success colours, and sparks that
/// fly out from it once, in about half a second, and stay where they land. For
/// a save or a small step, use a toast.
///
/// It plays when it is first drawn and never loops; give it a new `id(_:)` to
/// play it again. With motion reduced, by the phone or by the app's
/// `KozmosDesignConfig`, the sparks are where they land from the start. Its box
/// is 260 by 168 and holds them, with the mark at its foot.
///
/// VoiceOver never meets it: your own words say what is done. Put a heading
/// under it, and move VoiceOver's focus there when the moment is a screen of
/// its own.
public struct KozmosCompletionBurst<Icon: View>: View {
    /// The app's icon; nil is the tick.
    private let icon: Icon?
    @KozmosReduceMotion private var reduceMotion
    @State private var landed = false

    /// - Parameter icon: The mark's icon, drawn at 32 in the success text
    ///   colour in place of the tick.
    public init(@ViewBuilder icon: () -> Icon) {
        self.icon = icon()
    }

    fileprivate init(tick: Void) {
        icon = nil
    }

    public var body: some View {
        ZStack(alignment: .bottom) {
            Self.sparks(flown: landed || reduceMotion)
            mark
        }
        .frame(width: KozmosBurstSparks.box.width, height: KozmosBurstSparks.box.height)
        .accessibilityHidden(true)
        .onAppear {
            withAnimation(reduceMotion ? nil : KozmosMotion.deliberate) { landed = true }
        }
    }

    /// Small and clear in the mark's middle, or where they land.
    static func sparks(flown: Bool) -> some View {
        ZStack {
            ForEach(KozmosBurstSparks.all, id: \.self) { group in
                group.stroke(group.emotion.text, style: StrokeStyle(lineWidth: group.width, lineCap: .round))
            }
        }
        .scaleEffect(flown ? 1 : 0.55, anchor: KozmosBurstSparks.centre)
        .opacity(flown ? 1 : 0)
    }

    private var mark: some View {
        let ink = KozmosEmotion.success.text
        return Group {
            if let icon { icon.scaledToFit() } else { KozmosPartMark("check", size: 32) }
        }
        .foregroundColor(ink)
        .environment(\.kozmosIconHostInk, ink)
        .environment(\.kozmosIconHostSize, 32)
        .frame(width: 32, height: 32)
        .frame(width: 96, height: 96)
        .background(Circle().fill(KozmosEmotion.success.surface))
    }
}

extension KozmosCompletionBurst where Icon == EmptyView {
    /// With a tick in the mark.
    public init() {
        self.init(tick: ())
    }
}

/// Some of the sparks: lines, or dots drawn as lines of no length with round
/// ends, in one colour and width. 0 0 is the mark's centre.
struct KozmosBurstSparks: Shape, Hashable {
    static let box = CGSize(width: 260, height: 168)
    /// The mark's centre, as a share of the box.
    static let centre = UnitPoint(x: 0.5, y: 120 / 168)

    /// Each spark's start and end: x, y, x, y.
    let lines: [[CGFloat]]
    let emotion: KozmosEmotion
    let width: CGFloat

    static let all = [
        KozmosBurstSparks(lines: [[-86, 0, -101, 0], [-24, -89, -28, -104], [74, -43, 88, -51]], emotion: .success, width: 3),
        KozmosBurstSparks(lines: [[-84, -39, -104, -48], [-55, -66, -74, -88], [15, -85, 19, -106],
                                  [53, -76, 69, -99], [92, -8, 114, -10], [81, 29, 108, 39]], emotion: .themed, width: 3),
        KozmosBurstSparks(lines: [[-111, -30, -111, -30], [0, -114, 0, -114], [111, -30, 111, -30]], emotion: .success, width: 10),
        KozmosBurstSparks(lines: [[-63, -109, -63, -109], [63, -109, 63, -109], [124, 22, 124, 22]], emotion: .themed, width: 7),
    ]

    func path(in rect: CGRect) -> Path {
        let middle = CGPoint(x: rect.minX + rect.width * Self.centre.x, y: rect.minY + rect.height * Self.centre.y)
        var path = Path()
        for line in lines {
            path.move(to: CGPoint(x: middle.x + line[0], y: middle.y + line[1]))
            path.addLine(to: CGPoint(x: middle.x + line[2], y: middle.y + line[3]))
        }
        return path
    }

    /// The same either way, as the web's: a drawing, not a direction.
    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }
}
