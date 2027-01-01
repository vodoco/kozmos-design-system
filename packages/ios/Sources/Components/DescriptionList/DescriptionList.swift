import SwiftUI

/// How a DescriptionList's items are laid out (GAP-221).
public enum KozmosDescriptionListLayout: Hashable, Sendable {
    /// One under another.
    case stack
    /// Side by side, as many as fit, wrapping onto the next line.
    case row
}

/// A label over its value with no field chrome (GAP-221, decision 199): a
/// record's read-only view, as MAP-619's Read-Only unit draws its values. A
/// value is text, a yes or no in words, or any view (tags), and an item can
/// carry a trailing action, such as Copy. It is not `KozmosMetaStrip`, a
/// strip of tiles that scrolls sideways.
///
/// VoiceOver hears each item as one element, its label, then its value; the
/// action is an element of its own after it.
public struct KozmosDescriptionList<Content: View>: View {
    let layout: KozmosDescriptionListLayout
    let content: Content

    /// 16 between items, one over the other.
    static var itemSpacing: CGFloat { KozmosDimensions.primitivesLayoutSpacing200 }
    /// 24 between two side by side, as the web's.
    static var columnSpacing: CGFloat { KozmosDimensions.primitivesLayoutSpacing300 }
    /// The narrowest an item sits beside another in `.row`.
    static var minimumColumnWidth: CGFloat { 160 }

    public init(layout: KozmosDescriptionListLayout = .stack, @ViewBuilder content: () -> Content) {
        self.layout = layout
        self.content = content()
    }

    public var body: some View {
        switch layout {
        case .stack:
            VStack(alignment: .leading, spacing: Self.itemSpacing) { content }
                .frame(maxWidth: .infinity, alignment: .leading)
        case .row:
            LazyVGrid(
                columns: [GridItem(.adaptive(minimum: Self.minimumColumnWidth), spacing: Self.columnSpacing, alignment: .topLeading)],
                alignment: .leading,
                spacing: Self.itemSpacing
            ) { content }
        }
    }
}

/// One item of a `KozmosDescriptionList`: a label, 12/16 in foreground 400,
/// over its value, 14/20 in the default ink (decision 284), 4 apart, with no border and no
/// fill; an action, if any, at the trailing end, on the value's line. A taller
/// one stands out of the line above and below, and makes the item no taller.
public struct KozmosDescriptionListItem<Value: View, Action: View>: View {
    let label: String
    /// The value as words, for VoiceOver; nil for a value drawn as a view,
    /// whose own elements' words are read.
    let valueWords: String?
    let value: Value
    let action: Action?
    var long: KozmosDescriptionListLongValue?

    /// 4 between the label and its value.
    static var labelSpacing: CGFloat { KozmosDimensions.primitivesLayoutSpacing50 }
    /// The value's line, at the reader's text size.
    @ScaledMetric(wrappedValue: KozmosTextStep.small.line, relativeTo: KozmosTextStep.small.curve) private var valueLine: CGFloat

    public var body: some View {
        if long == nil {
            row
        } else {
            // The value, its link and then the action, wherever they stand.
            row.accessibilityElement(children: .contain)
        }
    }

    private var row: some View {
        HStack(alignment: .kozmosItemValue, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            Group {
                if let long {
                    KozmosDescriptionListFoldedValue(label: label, long: long)
                        .accessibilityElement(children: .contain)
                        .accessibilitySortPriority(1)
                } else {
                    VStack(alignment: .leading, spacing: Self.labelSpacing) {
                        KozmosDescriptionListLabel(label)
                        value
                            .kozmosFont(.small)
                            .foregroundColor(KozmosInk.default)
                            .alignmentGuide(.kozmosItemValue) { $0[VerticalAlignment.center] }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .modifier(KozmosDescriptionListSpeech(label: label, valueWords: valueWords))
                }
            }
            if let action { action.frame(height: valueLine) }
        }
    }
}

/// An item's label, 12/16 in foreground 400.
private struct KozmosDescriptionListLabel: View {
    let label: String

    init(_ label: String) { self.label = label }

    var body: some View {
        Text(label)
            .kozmosFont(.caption)
            .foregroundColor(KozmosColors.primitivesColorsForeground400)
    }
}

/// A value held to its first lines (GAP-331), and what its link says.
struct KozmosDescriptionListLongValue: Equatable {
    let words: String
    let maxLines: Int
    let readMoreLabel: String
    let readLessLabel: String

    /// Nil where no lines are asked for, and the value is drawn whole.
    init?(_ words: String, maxLines: Int?, readMoreLabel: String, readLessLabel: String) {
        guard let maxLines, maxLines > 0 else { return nil }
        self.words = words
        self.maxLines = maxLines
        self.readMoreLabel = readMoreLabel
        self.readLessLabel = readLessLabel
    }
}

/// The label over a value of so many lines, and under a value cut there a
/// link that shows the rest and folds it again. Which of the two is drawn is
/// settled as it is laid out, by what fits in those lines, so a record never
/// draws one and then the other, and the link comes and goes with the width.
/// VoiceOver hears the label and the whole value, then the link, which says
/// whether the value is open.
private struct KozmosDescriptionListFoldedValue: View {
    let label: String
    let long: KozmosDescriptionListLongValue
    @State private var isOpen = false

    var body: some View {
        KozmosFoldedValueLayout {
            // The room those lines take. Measured, and never seen.
            item(lines: long.maxLines).hidden()
            ViewThatFits(in: .vertical) {
                item(lines: nil)
                    .modifier(KozmosDescriptionListSpeech(label: label, valueWords: long.words))
                VStack(alignment: .leading, spacing: 0) {
                    item(lines: isOpen ? nil : long.maxLines)
                        .modifier(KozmosDescriptionListSpeech(label: label, valueWords: long.words))
                    link
                }
                // The middle of the value and its link, where an action stands.
                .alignmentGuide(.kozmosItemValue) { ($0[.kozmosItemValueTop] + $0.height) / 2 }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func item(lines: Int?) -> some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing50) {
            KozmosDescriptionListLabel(label)
                .fixedSize(horizontal: false, vertical: true)
            Text(long.words)
                .kozmosFont(.small)
                .foregroundColor(KozmosInk.default)
                .lineLimit(lines)
                .fixedSize(horizontal: false, vertical: true)
                .alignmentGuide(.kozmosItemValue) { $0[VerticalAlignment.center] }
                .alignmentGuide(.kozmosItemValueTop) { $0[.top] }
        }
    }

    /// Its words start where the value's do (decision 312), and its own room
    /// is what stands between them.
    @ViewBuilder private var link: some View {
        let words = isOpen ? long.readLessLabel : long.readMoreLabel
        let button = KozmosButton(words, variant: .link) { isOpen.toggle() }.startsWithText()
        #if os(iOS)
        if #available(iOS 18.0, *) {
            button
                .accessibilityRepresentation { EmptyView() }
                .overlay(KozmosAccordionTriggerElement(label: words, identifier: nil, isExpanded: isOpen) { isOpen.toggle() })
        } else {
            button
        }
        #else
        button
        #endif
    }
}

/// Offers its second view the height of its first, which is measured and
/// nothing more, and is the size the second then takes.
private struct KozmosFoldedValueLayout: Layout {
    private func offer(_ width: CGFloat?, _ subviews: Subviews) -> ProposedViewSize {
        ProposedViewSize(width: width, height: subviews[0].sizeThatFits(ProposedViewSize(width: width, height: nil)).height)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        subviews[1].sizeThatFits(offer(proposal.width, subviews))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for view in subviews {
            view.place(at: bounds.origin, anchor: .topLeading, proposal: offer(proposal.width, subviews))
        }
    }

    func explicitAlignment(of guide: VerticalAlignment, in bounds: CGRect, proposal: ProposedViewSize,
                           subviews: Subviews, cache: inout ()) -> CGFloat? {
        guard guide == .kozmosItemValue else { return nil }
        return bounds.minY + subviews[1].dimensions(in: offer(proposal.width, subviews))[guide]
    }
}

private extension VerticalAlignment {
    private enum KozmosItemValue: AlignmentID {
        static func defaultValue(in context: ViewDimensions) -> CGFloat { context[VerticalAlignment.center] }
    }

    private enum KozmosItemValueTop: AlignmentID {
        static func defaultValue(in context: ViewDimensions) -> CGFloat { context[.top] }
    }

    /// The middle of an item's value, under its label.
    static let kozmosItemValue = VerticalAlignment(KozmosItemValue.self)
    /// Where the value starts, under the label.
    static let kozmosItemValueTop = VerticalAlignment(KozmosItemValueTop.self)
}

/// One element, heard as the label, then the value: the words given, or,
/// for a value drawn as a view, its own elements' words, combined.
private struct KozmosDescriptionListSpeech: ViewModifier {
    let label: String
    let valueWords: String?

    func body(content: Content) -> some View {
        if let valueWords {
            content
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(label)
                .accessibilityValue(valueWords)
        } else {
            content
                .accessibilityElement(children: .combine)
        }
    }
}

public extension KozmosDescriptionListItem where Value == Text, Action == EmptyView {
    /// A value in words. `maxLines` holds a long one, such as a record's
    /// notes, to its first lines, with a link under it, where it is cut, that
    /// shows the rest and folds it again (GAP-331).
    init(label: String, value: String, maxLines: Int? = nil, readMoreLabel: String = "Read more", readLessLabel: String = "Read less") {
        self.init(label: label, valueWords: value, value: Text(value), action: nil,
                  long: .init(value, maxLines: maxLines, readMoreLabel: readMoreLabel, readLessLabel: readLessLabel))
    }

    /// A yes or no, in words: `yesLabel` or `noLabel`, "Yes" and "No"
    /// unless the product gives its own.
    init(label: String, isOn: Bool, yesLabel: String = "Yes", noLabel: String = "No") {
        let words = isOn ? yesLabel : noLabel
        self.init(label: label, valueWords: words, value: Text(words), action: nil)
    }
}

public extension KozmosDescriptionListItem where Value == Text {
    /// A value in words with a trailing action, such as Copy, and with
    /// `maxLines` one held to its first lines (GAP-331).
    init(label: String, value: String, maxLines: Int? = nil, readMoreLabel: String = "Read more", readLessLabel: String = "Read less",
         @ViewBuilder action: () -> Action) {
        self.init(label: label, valueWords: value, value: Text(value), action: action(),
                  long: .init(value, maxLines: maxLines, readMoreLabel: readMoreLabel, readLessLabel: readLessLabel))
    }
}

public extension KozmosDescriptionListItem where Action == EmptyView {
    /// Any value drawn as a view, tags among them: VoiceOver reads its words
    /// after the label.
    init(label: String, @ViewBuilder value: () -> Value) {
        self.init(label: label, valueWords: nil, value: value(), action: nil)
    }
}

public extension KozmosDescriptionListItem {
    /// Any value drawn as a view, with a trailing action.
    init(label: String, @ViewBuilder value: () -> Value, @ViewBuilder action: () -> Action) {
        self.init(label: label, valueWords: nil, value: value(), action: action())
    }
}
