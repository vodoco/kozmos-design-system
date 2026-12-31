import SwiftUI
#if os(iOS)
import UIKit
#endif

/// One of the open picker's value boxes: which it is, whatever it is called
/// and whatever it says. An app's words can call two the same, and two can
/// say the same, as #FF0000's green and blue do.
enum KozmosColorBox: Hashable {
    case hex, red, green, blue, hue, saturation, lightness, opacity
}

/// What one of the open picker's value boxes takes (GAP-615).
enum KozmosColorValueKind: Equatable {
    /// A colour of three or six digits, with "#" or without.
    case hex
    /// A whole number from 0 to `most`.
    case number(most: Int)

    /// `text` as the box holds it: a number's digits, whoever's they are, and
    /// one decimal point; a hex in capitals.
    func held(_ text: String) -> String {
        switch self {
        case .hex: return text.uppercased()
        case .number:
            var hasPoint = false
            return text.filter { sign in
                guard Self.points.contains(sign) else { return Self.digit(sign) != nil }
                defer { hasPoint = true }
                return !hasPoint
            }
        }
    }

    /// What `text` counts as, in the box's own words, or nil while it counts
    /// as nothing: React's `Number(value)` in its bounds, where a part of one is
    /// rounded and a box with no digit in it waits, and its `isHexColor`.
    func counted(_ text: String) -> String? {
        switch self {
        case .hex: return KozmosHexDraft.isColour(text) ? normalizedHexColor(text) : nil
        case .number(let most):
            return Self.number(text).map { "\(Int(min($0, Double(most)).rounded()))" }
        }
    }

    /// What an arrow key makes of a number's box, as the web's does: the next
    /// whole number up or down, inside its ends, from 0 where it is empty. Nil
    /// where it would not go that way, and for a hex.
    func stepped(_ text: String, up: Bool) -> String? {
        guard case .number(let most) = self else { return nil }
        let now = Self.number(text)
        let next = up ? (now ?? 0).rounded(.down) + 1 : (now ?? 0).rounded(.up) - 1
        let held = min(max(next, 0), Double(most))
        if let now, up ? held <= now : held >= now { return nil }
        return "\(Int(held))"
    }

    private static let points = ".,٫"

    /// The number in a box's text, nil with no digit in it.
    private static func number(_ text: String) -> Double? {
        guard text.contains(where: { digit($0) != nil }) else { return nil }
        return Double("0" + text.map { sign in digit(sign).map(String.init) ?? "." }.joined())
    }

    private static func digit(_ sign: Character) -> Int? {
        sign.wholeNumberValue.flatMap { (0...9).contains($0) ? $0 : nil }
    }
}

/// What has been typed in a value box.
struct KozmosTypedColorValue: Equatable {
    let text: String
    /// What the box has stood at since it was typed in: what was there, then
    /// what each key made. An app may be late with any of them, and one it is
    /// late with looks as one it refused.
    let stood: [String]

    /// What the box shows: what was typed, until the colour is none of those.
    static func shown(_ typed: Self?, standing: String) -> String {
        guard let typed, typed.stood.contains(standing) else { return standing }
        return typed.text
    }
}

/// The field over one of the picker's value boxes, where its number or its hex
/// is typed. What is typed counts with each key, and stays as it was typed
/// until the box is left. At rest its words are clear, and the box draws them.
struct KozmosColorValueField: View {
    let box: KozmosColorBox
    /// What VoiceOver calls it.
    let name: String
    /// The colour that stands, in the box's words.
    let standing: String
    let kind: KozmosColorValueKind
    let ink: Color
    let typing: FocusState<KozmosColorBox?>.Binding
    /// Told what counts, in the box's words, when it is not what stands.
    let take: (String) -> Void

    @State private var typed: KozmosTypedColorValue?
    /// The text as the keyboard left it, for one pass: SwiftUI leaves a field
    /// as it was typed in where its text comes back changed at once.
    @State private var raw: String?

    private var shown: String { KozmosTypedColorValue.shown(typed, standing: standing) }

    var body: some View {
        TextField("", text: Binding(get: { raw ?? shown }, set: type))
            .kozmosWordsAtStart(centred: true)
            // A Mac draws a bezel of its own round a field.
            .textFieldStyle(.plain)
            .monospacedDigit()
            .kozmosFont(.small, lineBox: false)
            .foregroundColor(typing.wrappedValue == box ? ink : .clear)
            .autocorrectionDisabled()
            #if os(iOS)
            .textInputAutocapitalization(.characters)
            .keyboardType(kind == .hex ? .asciiCapable : .numberPad)
            #endif
            .submitLabel(.done)
            .focused(typing, equals: box)
            .modifier(KozmosColorBoxArrows(isOn: kind != .hex) { up in
                if let next = kind.stepped(raw ?? shown, up: up) { type(next) }
            })
            .accessibilityLabel(Text(verbatim: name))
            .accessibilityValue(Text(verbatim: shown))
            .onChange(of: raw) { if $0 != nil { raw = nil } }
            .onChange(of: standing) { now in
                if let typed, !typed.stood.contains(now) { self.typed = nil }
            }
            .onChange(of: typing.wrappedValue) { if $0 != box { typed = nil } }
    }

    private func type(_ text: String) {
        let before = raw ?? shown
        guard text != before else { return }
        // A small letter put in within a hex stays as it was typed: a text that
        // is changed takes the caret to its end.
        let held = kind == .hex && Self.isWithin(text, before) ? text : kind.held(text)
        var stood = typed?.stood ?? [standing]
        let counted = kind.counted(held).flatMap { $0 == stood.last ? nil : $0 }
        if let counted { stood.append(counted) }
        raw = text
        typed = KozmosTypedColorValue(text: held, stood: stood)
        if let counted { take(counted) }
    }

    /// Whether `text` was made of `before` by an edit that left some of it
    /// after the caret.
    static func isWithin(_ text: String, _ before: String) -> Bool {
        let kept = zip(text, before).prefix { $0 == $1 }.count
        let one = text.dropFirst(kept), other = before.dropFirst(kept)
        return !one.isEmpty && one.last == other.last
    }
}

/// A hardware keyboard's up and down arrows in a number's box, on iOS 17 and
/// macOS 14, where a view takes key presses.
private struct KozmosColorBoxArrows: ViewModifier {
    let isOn: Bool
    let step: (_ up: Bool) -> Void

    @ViewBuilder func body(content: Content) -> some View {
        if #available(iOS 17.0, macOS 14.0, *), isOn {
            content.onKeyPress(keys: [.upArrow, .downArrow], phases: [.down, .repeat]) { press in
                step(press.key == .upArrow)
                return .handled
            }
        } else {
            content
        }
    }
}

#if os(iOS)
/// The way out of a box over the number pad, which has no Return: the system's
/// own bar and button. A style of Kozmos's on it cuts its word short.
struct KozmosNumberPadDone: ToolbarContent {
    let words: String
    let leave: () -> Void

    var body: some ToolbarContent {
        ToolbarItemGroup(placement: .keyboard) {
            Spacer()
            Button(words, action: leave)
        }
    }
}

/// Behind a box while it is typed in: brings all of it over the keyboard, and
/// over the bar on it, in what it scrolls in.
///
/// SwiftUI brings only the line of the words over it, and in a sheet it leaves
/// that as low as the home indicator is tall, under the bar (iOS 26.5).
struct KozmosOverKeyboard: UIViewRepresentable {
    func makeUIView(context: Context) -> Box { Box() }
    func updateUIView(_ box: Box, context: Context) {}

    /// How far what a box scrolls in is to go on for it to end `gap` over the
    /// keyboard: never back, and no further than its content's end over it.
    static func distance(box: CGFloat, keyboard: CGFloat, view: ClosedRange<CGFloat>, offset: CGFloat, content: CGFloat) -> CGFloat {
        let foot = min(keyboard, view.upperBound)
        let most = content - (foot - view.lowerBound) - offset
        return max(0, min(box + gap - foot, most))
    }

    static let gap: CGFloat = 8

    final class Box: UIView {
        override init(frame: CGRect) {
            super.init(frame: frame)
            isUserInteractionEnabled = false
            NotificationCenter.default.addObserver(self, selector: #selector(clear), name: UIResponder.keyboardDidShowNotification, object: nil)
        }

        @available(*, unavailable) required init?(coder: NSCoder) { nil }

        @objc private func clear(_ note: Notification) {
            guard let keyboard = note.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect, let window,
                  let scroll = sequence(first: self as UIView, next: \.superview).lazy.compactMap({ $0 as? UIScrollView }).first(where: \.isScrollEnabled)
            else { return }
            let view = scroll.convert(scroll.bounds, to: window)
            let distance = KozmosOverKeyboard.distance(
                box: convert(bounds, to: window).maxY,
                keyboard: window.convert(keyboard, from: window.screen.coordinateSpace).minY,
                view: view.minY...view.maxY, offset: scroll.contentOffset.y, content: scroll.contentSize.height
            )
            guard distance > 0 else { return }
            let place = CGPoint(x: scroll.contentOffset.x, y: scroll.contentOffset.y + distance)
            scroll.setContentOffset(place, animated: !UIAccessibility.isReduceMotionEnabled)
        }
    }
}
#endif
