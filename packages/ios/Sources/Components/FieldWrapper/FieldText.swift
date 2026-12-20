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
/// as the browser's `maxlength` does. A keystroke past it is refused, and
/// text pasted past it is cut to the room left; what was there before is
/// kept, and an edit that makes the text no longer is always taken, so a
/// value the product set past the limit can still be edited down. Characters are
/// counted as the browser counts them, in UTF-16 units, and a character is
/// never cut in two.
enum KozmosTextLimit {
    /// `new`, as a field holding `old` takes it.
    static func apply(_ new: String, to old: String, limit: Int?) -> String {
        guard let limit, new.utf16.count > limit, new.utf16.count > old.utf16.count else { return new }
        let before = Array(old)
        let after = Array(new)
        // What the edit kept of the old text at its start and at its end;
        // what it put between them is the insertion.
        var start = 0
        while start < before.count, start < after.count, before[start] == after[start] { start += 1 }
        var end = 0
        while end < before.count - start, end < after.count - start,
              before[before.count - 1 - end] == after[after.count - 1 - end] { end += 1 }
        let kept = String(before[0..<start]) + String(before[(before.count - end)...])
        var room = limit - kept.utf16.count
        var inserted = ""
        for character in after[start..<(after.count - end)] {
            let units = String(character).utf16.count
            guard units <= room else { break }
            room -= units
            inserted.append(character)
        }
        return String(after[0..<start]) + inserted + String(after[(after.count - end)...])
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
