import SwiftUI

/// What an assistant's turn offers beside its words, as React's ActionCard
/// (decision 70, GAP-141): the results it found, a place to go. A column, 8
/// apart, the whole width: a muted, semibold caption for its title, if it has
/// one, then the product's content, such as `KozmosPOIResultCard`s. It draws
/// no surface of its own; its content brings its own.
///
/// Pass it to `KozmosAIMessage`'s `actionCard`, which puts it under the
/// bubble. The title is a caption, not a heading, as React's `<p>` is.
public struct KozmosActionCard<Content: View>: View {
    let title: String?
    let content: Content

    /// - Parameters:
    ///   - title: A caption over the content, "2 results"; nil or empty draws
    ///     none. In a `KozmosAIMessageList`, VoiceOver hears it after the
    ///     reply's words as the reply arrives and as it completes.
    ///   - content: What the card offers.
    public init(title: String? = nil, @ViewBuilder content: () -> Content) {
        self.title = title
        self.content = content()
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            // An empty title draws nothing, as React's and Compose's: an empty
            // Text would still take a line.
            if let title, !title.isEmpty {
                Text(title)
                    .font(KozmosTypography.caption.weight(.semibold))
                    .kozmosMutedText()
                    .fixedSize(horizontal: false, vertical: true)
            }
            content
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        // For the turn it is in, which says the title with its reply.
        .preference(key: KozmosActionCardTitlesKey.self, value: title.map { $0.isEmpty ? [] : [$0] } ?? [])
    }
}

#if DEBUG
private let previewPOI = KozmosPOIPresentation(
    id: "boots", name: "Boots", floorId: "l1", floorLabel: "Level 1", actions: []
)

private var previewResult: some View {
    KozmosPOIResultCard(
        poi: previewPOI,
        result: KozmosPOIResultPresentation(poiId: "boots", resultIndex: 1, floorId: "l1"),
        onSelect: { _ in }
    )
}

#Preview("Titled, with a result") {
    KozmosActionCard(title: "1 result") {
        previewResult
    }
    .padding(16)
}

#Preview("Right to left") {
    KozmosActionCard(title: "نتيجة واحدة") {
        previewResult
    }
    .padding(16)
    .environment(\.layoutDirection, .rightToLeft)
}

#Preview("Dark, largest text") {
    KozmosActionCard(title: "1 result") {
        previewResult
    }
    .padding(16)
    .background(KozmosColors.primitivesColorsBackground0)
    // The subtree's scheme, not the window's (tokens:theme).
    .environment(\.colorScheme, .dark)
    .dynamicTypeSize(.accessibility3)
}
#endif
