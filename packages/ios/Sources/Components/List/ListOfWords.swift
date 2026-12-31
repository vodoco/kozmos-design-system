import SwiftUI

/// What stands before each item of a list of words, as React's `marker`.
public enum KozmosListMarker: String, CaseIterable, Sendable {
    /// Its number and a dot: steps, in their order.
    case number
    /// A dot: things in no order.
    case bullet

    /// What stands before the item at `place`, counted from 0, as it is read:
    /// "2. Press Book." A bullet is drawn and not read, as an empty state's is.
    func said(_ words: String, at place: Int, from start: Int) -> String {
        self == .number ? "\(start + place). \(words)" : words
    }
}

/// How a list of words is drawn, as the web's (GAP-502). Every length is at
/// the default text size and grows as the words do, so a number keeps its room
/// at the largest.
enum KozmosListOfWordsLook {
    /// Between two items, and over a list inside one.
    static let between: CGFloat = KozmosDimensions.primitivesLayoutSpacing50
    /// From the list's start to its words: room for 99 and its dot from the
    /// first item on, so a tenth step moves nothing. A longer number reaches
    /// back past the list's start.
    static let numberRoom: CGFloat = 28
    /// From a number's dot to its words.
    static let numberEnd: CGFloat = 4
    static let bulletRoom: CGFloat = 20
    static let bulletStart: CGFloat = 4
    static let bullet: CGFloat = 5
    /// From the line's baseline up to the bullet's middle, half a small letter.
    static let bulletRise: CGFloat = 4
}

/// The items one under the other, each after its mark.
///
/// SwiftUI hands the list its items one by one, whichever way they were
/// written, a `ForEach` or an `if` among them: there is no other way to count
/// them before iOS 18. The list draws the marks beside them. It can hand an
/// item nothing back, so an item says what it is through a preference, and
/// hears its place in the environment of them all.
struct KozmosListOfWords<Content: View>: View {
    let marker: KozmosListMarker
    let start: Int
    let content: Content
    @Environment(\.kozmosListLead) private var lead
    @State private var places: [UUID: Int] = [:]

    var body: some View {
        _VariadicView.Tree(KozmosListOfWordsItems(marker: marker, start: start)) { content }
            .environment(\.kozmosListOfWords, KozmosListPlaces(marker: marker, start: start, lead: lead, places: places))
            .environment(\.kozmosListLead, nil)
            .accessibilityElement(children: .contain)
            .onPreferenceChange(KozmosSaidWordsKey.self) { said in
                let items = said.compactMap(\.item)
                places = Dictionary(items.enumerated().map { ($1, $0) }, uniquingKeysWith: { first, _ in first })
            }
            // Numbered here, where the order is known: a reply, and an item of
            // another list, are told the words as they are read.
            .transformPreference(KozmosSaidWordsKey.self) { said in
                var place = 0
                for index in said.indices where said[index].item != nil {
                    said[index] = KozmosSaidWords(words: marker.said(said[index].words, at: place, from: start))
                    place += 1
                }
            }
    }
}

private struct KozmosListOfWordsItems: _VariadicView.UnaryViewRoot {
    let marker: KozmosListMarker
    let start: Int

    func body(children: _VariadicView.Children) -> some View {
        VStack(alignment: .leading, spacing: KozmosListOfWordsLook.between) {
            ForEach(Array(children.enumerated()), id: \.element.id) { place, child in
                HStack(alignment: .firstTextBaseline, spacing: KozmosDimensions.primitivesLayoutSpacing0) {
                    KozmosListMark(marker: marker, number: start + place)
                    child
                }
            }
        }
    }
}

/// An item's mark in its room, level with the item's first line. The item says
/// the number itself.
private struct KozmosListMark: View {
    let marker: KozmosListMarker
    let number: Int
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.layoutDirection) private var layoutDirection

    private typealias Look = KozmosListOfWordsLook

    var body: some View {
        let grown = KozmosTextStep.small.size(at: dynamicTypeSize) / KozmosTextStep.small.size
        Group {
            switch marker {
            case .number: digits(grown)
            case .bullet: bullet(grown)
            }
        }
        .accessibilityHidden(true)
    }

    private func digits(_ grown: CGFloat) -> some View {
        Text(verbatim: words)
            .kozmosFont(.small)
            .fixedSize()
            .padding(.trailing, Look.numberEnd * grown)
            .frame(width: Look.numberRoom * grown, alignment: .trailing)
    }

    /// The number is 1, 2, 3 in every language, as the web's. Right to left
    /// its dot is at its left: the mark before it is drawn as nothing, and
    /// says which way the two run.
    private var words: String { (layoutDirection == .rightToLeft ? "\u{200F}" : "") + "\(number)." }

    private func bullet(_ grown: CGFloat) -> some View {
        Circle()
            .frame(width: Look.bullet * grown, height: Look.bullet * grown)
            .padding(.leading, Look.bulletStart * grown)
            .frame(width: Look.bulletRoom * grown, alignment: .leading)
            .alignmentGuide(.firstTextBaseline) { $0[VerticalAlignment.center] + Look.bulletRise * grown }
    }
}

/// Words that are read: an item's own before its list has numbered it, with
/// which item it is, or a paragraph's or an item's as they are.
struct KozmosSaidWords: Equatable {
    var item: UUID?
    var words: String
}

/// What the lists and the paragraphs of a reply say, in the order they are
/// read.
struct KozmosSaidWordsKey: PreferenceKey {
    static let defaultValue: [KozmosSaidWords] = []
    static func reduce(value: inout [KozmosSaidWords], nextValue: () -> [KozmosSaidWords]) { value += nextValue() }
}

/// The list of words an item is in, and where each of its items stands.
struct KozmosListPlaces: Equatable {
    let marker: KozmosListMarker
    let start: Int
    /// Read before the first item's words, and never drawn: who is speaking,
    /// where the list is the first thing in the assistant's reply.
    let lead: String?
    let places: [UUID: Int]

    /// What VoiceOver reads for an item.
    func said(_ words: String, by item: UUID) -> String {
        guard let place = places[item] else { return words }
        return KozmosAssistantAnnouncement.spoken(place == 0 ? lead : nil, marker.said(words, at: place, from: start))
    }
}

private struct KozmosListOfWordsKey: EnvironmentKey {
    static let defaultValue: KozmosListPlaces? = nil
}

private struct KozmosListLeadKey: EnvironmentKey {
    static let defaultValue: String? = nil
}

extension EnvironmentValues {
    /// The list of words an item is in; nil in a list of rows.
    var kozmosListOfWords: KozmosListPlaces? {
        get { self[KozmosListOfWordsKey.self] }
        set { self[KozmosListOfWordsKey.self] = newValue }
    }

    /// What the first item of the list inside is to read before its own words.
    var kozmosListLead: String? {
        get { self[KozmosListLeadKey.self] }
        set { self[KozmosListLeadKey.self] = newValue }
    }
}

/// An item's words as VoiceOver reads them, after their number. A row of a list
/// of rows is left as it is.
struct KozmosSaysItsPlace: ViewModifier {
    let list: KozmosListPlaces?
    let item: UUID
    let words: String

    @ViewBuilder func body(content: Content) -> some View {
        if let list {
            content
                .accessibilityLabel(Text(verbatim: list.said(words, by: item)))
                .preference(key: KozmosSaidWordsKey.self, value: [KozmosSaidWords(item: item, words: words)])
        } else {
            content
        }
    }
}
