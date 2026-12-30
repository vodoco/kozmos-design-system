import SwiftUI

/// A field's character count, and what it means (GAP-432, GAP-461), as
/// React's `count` on Input and Textarea (`recipes/character-count.ts`).
///
/// `limit` is a soft maximum, not `maxLength`: going over is an error the
/// visitor is told about, never a keystroke refused, so a long answer pasted
/// in keeps its end and says it is too long. `minimum` is judged only once
/// something is typed: an empty field is unanswered, not wrong.
///
/// The count is drawn on the field's message line, before its message and in
/// its colour, "28/512 · Please enter at least 50 characters.", or alone in
/// the muted colour. VoiceOver hears it with the field, in its hint. The words
/// are the product's to translate: `label` writes the count ("52/512"),
/// `overLimit` and `underMinimum` the messages, each React's English by
/// default. Characters are counted as React counts them, by Unicode scalar,
/// so 👍 is one.
public struct KozmosCharacterCount {
    public let limit: Int
    public let minimum: Int?
    public let label: (Int, Int) -> String
    public let overLimit: String
    public let underMinimum: (Int) -> String

    public init(
        limit: Int,
        minimum: Int? = nil,
        label: @escaping (Int, Int) -> String = { count, limit in "\(count)/\(limit)" },
        overLimit: String = "Maximum character limit exceeded",
        underMinimum: @escaping (Int) -> String = { minimum in "Please enter at least \(minimum) characters." }
    ) {
        self.limit = limit
        self.minimum = minimum
        self.label = label
        self.overLimit = overLimit
        self.underMinimum = underMinimum
    }

    /// What the count says of `text`: its words, its message while wrong, and
    /// whether it is wrong, as React's `resolveCharacterCount`.
    func resolve(_ text: String) -> KozmosResolvedCharacterCount {
        let length = text.unicodeScalars.count
        let over = length > limit
        let under = minimum.map { length > 0 && length < $0 } ?? false
        return KozmosResolvedCharacterCount(
            text: label(length, limit),
            message: over ? overLimit : under ? minimum.map(underMinimum) : nil
        )
    }
}

/// A count read against a field's text: `text` is drawn, `message` is the
/// field's error while it is wrong.
struct KozmosResolvedCharacterCount: Equatable {
    let text: String
    let message: String?
    var invalid: Bool { message != nil }
}

/// A field's message line (GAP-432, GAP-461): the count before the message,
/// " · " between, as React's FieldWrapper draws them in one line; either
/// alone; nil when neither says anything.
enum KozmosFieldMessageLine {
    static func text(count: String?, message: String?) -> String? {
        let parts = [count, message].compactMap { $0 }.filter { !$0.isEmpty }
        return parts.isEmpty ? nil : parts.joined(separator: " · ")
    }

    /// The message a count stands in for: the caller's own words win, as
    /// React's `error || counted.message`; a flag without words keeps the
    /// count's message out, as React's `true` does; else the count's while
    /// it is wrong.
    static func message(errorMessage: String?, error: Bool, count: KozmosResolvedCharacterCount?) -> String? {
        if let errorMessage, !errorMessage.isEmpty { return errorMessage }
        if error { return nil }
        return count?.message
    }
}

/// `maxLength` (GAP-471): a field that takes at most `limit` characters,
/// as the browser's `maxlength` does. Characters are counted as the browser
/// counts them, in UTF-16 units.
///
/// Text within the limit is always taken, and so is an edit that only takes
/// text away, so a value the product set past the limit can be edited down.
/// Otherwise the edit is found by Unicode scalar, what it kept of the old
/// text at each end and what it put between, so a mark that joins the
/// character before it (an acute accent, a Thai vowel, a skin tone) is an
/// insertion of its own, not that character replaced. The insertion gets
/// the room the kept text leaves, none once that is past the limit, and is
/// taken whole character by whole character, so a family emoji goes in
/// whole or not at all: a keystroke past the limit is refused and the old
/// text kept, and a paste is cut to the room left, where it lands.
enum KozmosTextLimit {
    /// `new`, as a field holding `old` takes it.
    static func apply(_ new: String, to old: String, limit: Int?) -> String {
        guard let limit, new.utf16.count > limit else { return new }
        let before: [Unicode.Scalar] = Array(old.unicodeScalars)
        let after: [Unicode.Scalar] = Array(new.unicodeScalars)
        var start = 0
        while start < before.count, start < after.count, before[start] == after[start] { start += 1 }
        var end = 0
        while end < before.count - start, end < after.count - start,
              before[before.count - 1 - end] == after[after.count - 1 - end] { end += 1 }
        let insertion = text(after[start..<(after.count - end)])
        guard !insertion.isEmpty else { return new }
        let head = text(after[0..<start])
        let tail = text(after[(after.count - end)...])
        var room = max(0, limit - head.utf16.count - tail.utf16.count)
        var fitted = ""
        for character in insertion {
            let units = String(character).utf16.count
            guard units <= room else { break }
            room -= units
            fitted.append(character)
        }
        return head + fitted + tail
    }

    private static func text(_ scalars: ArraySlice<Unicode.Scalar>) -> String {
        var view = String.UnicodeScalarView()
        view.append(contentsOf: scalars)
        return String(view)
    }
}

extension View {
    /// All of a typed field's box takes a press, over its words and under them
    /// too, as the web's: iOS gave one there to the nearest button. Beside the
    /// text field's own: that takes a press on its line for itself, to set the
    /// caret, and a tap gesture alone never heard of one.
    func kozmosFieldPress(_ press: @escaping () -> Void) -> some View {
        contentShape(Rectangle())
            .simultaneousGesture(TapGesture().onEnded(press))
    }
}

extension View {
    /// A text field's words at its start edge, the right in an app that reads
    /// right to left, whatever language they are in, as on the web. Left to
    /// itself a field goes by the words: an English name in an Arabic app
    /// stood at the left, across the field from its own hint. How the words
    /// themselves run is still theirs. Given to the text field alone, inside
    /// its padding. `centred`, they stay in the middle. A `TextEditor` is an
    /// `area`: before iOS 26 it is left to itself.
    func kozmosWordsAtStart(centred: Bool = false, area: Bool = false) -> some View {
        modifier(KozmosWordsAtStart(centred: centred, area: area))
    }
}

private struct KozmosWordsAtStart: ViewModifier {
    let centred: Bool
    let area: Bool
    @Environment(\.layoutDirection) private var layoutDirection

    @ViewBuilder func body(content: Content) -> some View {
        #if os(iOS)
        #if compiler(>=6.2)
        if #available(iOS 26.0, *) {
            content
                .multilineTextAlignment(centred ? .center : .leading)
                .multilineTextAlignment(strategy: .layoutBased)
        } else {
            rightInRightToLeft(content)
        }
        #else
        rightInRightToLeft(content)
        #endif
        #else
        content.multilineTextAlignment(centred ? .center : .leading)
        #endif
    }

    /// Before iOS 26 there is no strategy to ask for, so the field is told the
    /// side: the trailing edge of one that reads left to right is always the
    /// right. Left to right, an Arabic value stands at the left, as on iOS 26.
    /// On iOS 18.4 `.leading` alone draws the same; 16 and 17 were never run.
    /// A text area's trailing edge is its words' own on iOS 26, where Arabic
    /// would go left by it, and may be before: it is not given it. Left to
    /// itself it stands at the start edge on iOS 18.4, in either language.
    @ViewBuilder private func rightInRightToLeft(_ content: Content) -> some View {
        if area {
            content
        } else {
            content
                .multilineTextAlignment(centred ? .center : layoutDirection == .rightToLeft ? .trailing : .leading)
                .environment(\.layoutDirection, .leftToRight)
        }
    }
}

/// A text field that takes at most `limit` characters (GAP-471), shown as
/// it holds them. A binding that refuses a keystroke is not enough: SwiftUI
/// sees no change and the field keeps showing what was typed. So a refused
/// or cut edit is shown first, as typed, and then taken back to what the
/// field holds, a change SwiftUI draws. `text` is only ever set within the
/// limit. A cut edit leaves the caret at the end, where SwiftUI puts it.
struct KozmosLimitedText<Field: View>: View {
    @Binding var text: String
    let limit: Int?
    let field: (Binding<String>) -> Field

    /// What was typed, while it is shown before being taken back.
    @State private var refused: String?

    init(text: Binding<String>, limit: Int?, @ViewBuilder field: @escaping (Binding<String>) -> Field) {
        self._text = text
        self.limit = limit
        self.field = field
    }

    var body: some View {
        if let limit {
            field(Binding(
                get: { refused ?? text },
                set: { (typed: String) in
                    let taken = KozmosTextLimit.apply(typed, to: text, limit: limit)
                    if taken != typed { refused = typed }
                    text = taken
                }
            ))
            .onChange(of: refused) { (shown: String?) in
                if shown != nil { refused = nil }
            }
        } else {
            field($text)
        }
    }
}
