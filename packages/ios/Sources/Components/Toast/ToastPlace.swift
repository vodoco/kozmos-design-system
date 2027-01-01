import SwiftUI
#if canImport(UIKit)
import UIKit
#endif

/// Where a toast stands: at the foot of the room it is given, 16 from its
/// sides and from the safe area, over a tab bar or a keyboard (decision 306).
/// Where another one shows, the newest is the lowest, and the others stand 8
/// over it and over each other.
struct KozmosToastPlace<Toast: View>: View {
    private let isHeld: Bool
    private let stopped: (Bool) -> Void
    private let toast: Toast
    @State private var id = UUID()
    @State private var height: CGFloat = 0
    @State private var room: CGRect = .zero
    @State private var window: AnyObject?
    @ObservedObject private var shown = KozmosShownToasts.shared
    @KozmosReduceMotion private var reduceMotion

    private static var edge: CGFloat { KozmosDimensions.primitivesLayoutSpacing200 }

    /// `isHeld` while something is on this toast, and `stopped` hears whether
    /// something is on any: the time of all of them stands still together.
    init(isHeld: Bool, stopped: @escaping (Bool) -> Void, @ViewBuilder toast: () -> Toast) {
        self.isHeld = isHeld
        self.stopped = stopped
        self.toast = toast()
    }

    var body: some View {
        let lift = shown.lift(of: id)
        VStack {
            Spacer()
            toast
                .background(GeometryReader { Color.clear.preference(key: KozmosToastHeightKey.self, value: $0.size.height) })
                .padding(.horizontal, Self.edge)
                .padding(.bottom, Self.edge + lift)
                .animation(reduceMotion ? nil : KozmosMotion.standard, value: lift)
        }
        .background(GeometryReader { Color.clear.preference(key: KozmosToastRoomKey.self, value: $0.frame(in: .global)) })
        .background(KozmosToastWindow { window = $0 })
        .onPreferenceChange(KozmosToastHeightKey.self) { height = $0 }
        .onPreferenceChange(KozmosToastRoomKey.self) { room = $0 }
        .onChange(of: alone) { shown.stand(id, at: $0, in: window) }
        .onChange(of: window.map(ObjectIdentifier.init)) { _ in shown.stand(id, at: alone, in: window) }
        .onChange(of: isHeld) { shown.hold(id, $0) }
        .onChange(of: shown.isHeld) { stopped($0) }
        .onAppear {
            shown.join(id)
            shown.stand(id, at: alone, in: window)
            shown.hold(id, isHeld)
            stopped(shown.isHeld)
        }
        .onDisappear {
            shown.leave(id)
            stopped(false)
        }
    }

    /// The toast where it stands with no other on the screen.
    private var alone: CGRect {
        CGRect(x: room.minX, y: room.maxY - Self.edge - height, width: room.width, height: height)
    }
}

/// The toasts on the screen, the newest last. Each `KozmosToast` has a binding
/// of its own and knows nothing of the others, so they are told apart here.
@MainActor final class KozmosShownToasts: ObservableObject {
    static let shared = KozmosShownToasts()
    static let gap = KozmosDimensions.primitivesLayoutSpacing100

    private struct Shown {
        let id: UUID
        weak var window: AnyObject?
        var alone: CGRect = .zero
        var isHeld = false
    }
    @Published private var toasts: [Shown] = []

    func join(_ id: UUID) {
        // And those whose window closed with them in it.
        toasts.removeAll { $0.id == id || ($0.window == nil && $0.alone.height > 0) }
        toasts.append(Shown(id: id))
    }

    /// Where a toast that shows would stand alone. One that has gone is not
    /// put back: its place may be read once more on its way out.
    func stand(_ id: UUID, at alone: CGRect, in window: AnyObject?) {
        guard let index = toasts.firstIndex(where: { $0.id == id }), toasts[index].alone != alone || toasts[index].window !== window else { return }
        toasts[index].alone = alone
        toasts[index].window = window
    }

    func leave(_ id: UUID) {
        toasts.removeAll { $0.id == id }
    }

    /// Something is on a toast, a finger or the keyboard's focus, or no longer.
    func hold(_ id: UUID, _ held: Bool) {
        guard let index = toasts.firstIndex(where: { $0.id == id }), toasts[index].isHeld != held else { return }
        toasts[index].isHeld = held
    }

    /// Whether something is on any of them, as the web's and Compose's time
    /// stops for all of theirs.
    var isHeld: Bool { toasts.contains { $0.isHeld } }

    /// How far a toast is over its own place: clear of every newer one that
    /// would lie over it in the same window.
    func lift(of id: UUID) -> CGFloat {
        guard let index = toasts.firstIndex(where: { $0.id == id }), let window = toasts[index].window else { return 0 }
        var placed: [CGRect] = []
        for toast in toasts[index...].reversed() where toast.window === window && toast.alone.height > 0 {
            var frame = toast.alone
            for lower in placed where frame.minX < lower.maxX && lower.minX < frame.maxX
                && frame.maxY > lower.minY - Self.gap && lower.maxY > frame.minY - Self.gap {
                frame.origin.y = lower.minY - Self.gap - frame.height
            }
            placed.append(frame)
        }
        return placed.last.map { toasts[index].alone.minY - $0.minY } ?? 0
    }
}

private struct KozmosToastHeightKey: PreferenceKey {
    static var defaultValue: CGFloat { 0 }
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = max(value, nextValue()) }
}

private struct KozmosToastRoomKey: PreferenceKey {
    static var defaultValue: CGRect { .zero }
    static func reduce(value: inout CGRect, nextValue: () -> CGRect) { value = value == .zero ? nextValue() : value }
}

#if canImport(UIKit)
/// The window a toast is in: an app on iPad may show one in each of two.
private struct KozmosToastWindow: UIViewRepresentable {
    let found: (AnyObject?) -> Void

    func makeUIView(context: Context) -> ReaderView {
        let view = ReaderView()
        view.isUserInteractionEnabled = false
        view.isAccessibilityElement = false
        view.found = found
        return view
    }

    func updateUIView(_ view: ReaderView, context: Context) { view.found = found }

    final class ReaderView: UIView {
        var found: ((AnyObject?) -> Void)?

        override func didMoveToWindow() {
            super.didMoveToWindow()
            guard let window else { return }
            DispatchQueue.main.async { [weak self] in self?.found?(window) }
        }
    }
}
#else
/// One window, where there is no UIKit to ask.
private struct KozmosToastWindow: View {
    let found: (AnyObject?) -> Void
    private final class Window {}
    private static let one = Window()

    var body: some View { Color.clear.onAppear { found(Self.one) } }
}
#endif
