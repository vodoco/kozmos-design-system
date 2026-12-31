import SwiftUI

/// What stops a toast's time (decision 343), as on the web and on Compose.
struct KozmosToastPause: Equatable {
    /// A finger is down on it.
    var held = false
    /// A pointer is over it.
    var hovered = false
    /// One of its buttons has the keyboard's focus.
    var focused = false
    /// The app is not the one in use, as the web's window without the focus.
    var away = false

    var paused: Bool { held || hovered || focused || away }
}

/// How much of a toast's time is left. It is not counted while it stands
/// still, and what was left of it then runs on after: it does not start again.
struct KozmosToastTime: Equatable {
    private(set) var left: TimeInterval
    /// When it last began to run; nil while it stands still.
    private var since: TimeInterval?

    init(_ time: TimeInterval) { left = time }

    mutating func run(at now: TimeInterval) {
        stop(at: now)
        since = now
    }

    mutating func stop(at now: TimeInterval) {
        if let since { left = max(0, left - (now - since)) }
        since = nil
    }
}

/// Runs a toast's time out, once, and starts it anew for the next one. It runs
/// on where the toast's page is covered by another, as the page's own would.
@MainActor final class KozmosToastTimer {
    private var time: KozmosToastTime?
    private var over: (() -> Void)?
    private var wait: Task<Void, Never>?
    private var isPaused = false

    nonisolated init() {}

    /// A new toast's time; nil keeps the toast until it is closed.
    func start(_ time: TimeInterval?, over: @escaping () -> Void) {
        stop()
        guard let time, !time.isNaN else { return }
        self.time = KozmosToastTime(time)
        self.over = over
        pause(isPaused)
    }

    func pause(_ paused: Bool) {
        isPaused = paused
        wait?.cancel()
        guard time != nil else { return }
        let now = ProcessInfo.processInfo.systemUptime
        guard !paused else { time?.stop(at: now); return }
        time?.run(at: now)
        // A toast that is to stay for ever has some thirty years.
        let left = min(time?.left ?? 0, 1_000_000_000)
        wait = Task {
            try? await Task.sleep(nanoseconds: UInt64(left * 1_000_000_000))
            guard !Task.isCancelled else { return }
            let over = over
            stop()
            over?()
        }
    }

    func stop() {
        wait?.cancel()
        wait = nil
        time = nil
        over = nil
    }
}

extension View {
    /// Tells when the app stops being the one in use, and when it is again.
    func kozmosAppAway(_ told: @escaping (Bool) -> Void) -> some View {
        #if canImport(UIKit)
        let (leaves, returns) = (UIApplication.willResignActiveNotification, UIApplication.didBecomeActiveNotification)
        #else
        let (leaves, returns) = (NSApplication.willResignActiveNotification, NSApplication.didBecomeActiveNotification)
        #endif
        let center = NotificationCenter.default
        return onReceive(center.publisher(for: leaves)) { _ in told(true) }
            .onReceive(center.publisher(for: returns)) { _ in told(false) }
    }
}
