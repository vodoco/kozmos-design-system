import SwiftUI

/// Optional remote taxonomy artwork. Missing/failed artwork leaves the label
/// intact; text-only values do not receive an invented fallback icon.
struct POIDetailIcon: View {
    /// A Kozmos icon name, drawn by `KozmosIcon` where it knows the name.
    var iconName: String? = nil
    let systemImage: String?
    let url: String?
    let monochrome: Bool
    var size: KozmosIconSize = .sm
    /// What to draw where nothing above does: a summary's kind's mark.
    var mark: KozmosPartMark? = nil

    /// Whether the icon draws anything at all: an asset, a Kozmos icon it
    /// knows, or an SF Symbol. A chip with none starts with its words.
    static func draws(iconName: String?, systemImage: String?, url: String?) -> Bool {
        remoteURL(url) != nil || systemImage != nil
            || iconName.map { KozmosIcon.drawsArtwork(for: $0) } == true
    }

    static func remoteURL(_ raw: String?) -> URL? {
        guard let raw, let url = URL(string: raw),
              url.scheme?.lowercased() == "https", url.host != nil,
              url.user == nil, url.password == nil else { return nil }
        return url
    }

    var body: some View {
        Group {
            if let url = Self.remoteURL(url) {
                AsyncImage(url: url) { phase in
                    if let image = phase.image {
                        image.resizable()
                            .renderingMode(monochrome ? .template : .original)
                            .scaledToFit()
                            .frame(width: size.pointSize, height: size.pointSize)
                    } else if case .failure = phase {
                        // An asset that fails to load falls back as an
                        // unsafe one does, on all three platforms (GAP-178,
                        // the owner's rule of 21 Oct). It left no icon until
                        // then. While it loads, nothing is drawn.
                        fallback
                    }
                }
            } else {
                fallback
            }
        }
        .accessibilityHidden(true)
    }

    /// The icon's name, else its SF Symbol, else nothing: the label stands alone.
    @ViewBuilder private var fallback: some View {
        if let iconName, KozmosIcon.drawsArtwork(for: iconName) {
            KozmosIcon(iconName, size: size)
        } else if let systemImage {
            Image(systemName: systemImage)
                .font(.system(size: size.pointSize))
                .frame(width: size.pointSize, height: size.pointSize)
        } else if let mark {
            mark
        }
    }
}

struct POIDetailTags: View {
    let items: [KozmosPOIDetailTag]

    var body: some View {
        FlowLayout(spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            ForEach(items) { item in
                HStack(spacing: 4) {
                    POIDetailIcon(iconName: item.iconName, systemImage: item.systemImage, url: item.iconUrl,
                                  monochrome: item.iconMonochrome == true)
                    Text(item.label).kozmosFont(.placeChip).fixedSize(horizontal: false, vertical: true)
                }
                .foregroundColor(KozmosInk.default)
                // A chip that starts with its 16 icon sits it concentric
                // with the round end, as far from the end as from the top
                // and bottom, the vertical padding (GAP-341, decision 238).
                // Words at a plain end keep 12 inside the line.
                .padding(.leading, POIDetailIcon.draws(iconName: item.iconName, systemImage: item.systemImage,
                                                       url: item.iconUrl) ? 8 : 13)
                .padding(.trailing, 13)
                .padding(.vertical, 8)
                .overlay(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous)
                    .strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1))
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(item.label)
            }
        }
    }
}

/// Equal columns, shared measured height, no scroll and no second row. Keeping
/// the intrinsic icon/text cluster centered avoids the web's flex-wrap gap.
struct POIDetailSummary: View {
    let items: [KozmosPOIDetailSummary]
    /// On glass its muted text takes the foreground colour (decision 48);
    /// the card says which surface it sits on.
    @Environment(\.kozmosSurfaceStyle) private var surfaceStyle

    var body: some View {
        POISummaryLayout {
            ForEach(Array(items.prefix(3).enumerated()), id: \.element.id) { index, item in
                Group {
                    // An address that is not safe draws nothing, and is no
                    // icon: a layout of two with one view in it crashed.
                    if item.kind?.mark != nil || POIDetailIcon.draws(iconName: nil, systemImage: item.systemImage, url: item.iconUrl) {
                        POIFactLayout {
                            icon(item).frame(width: 20, height: 20)
                            text(item)
                        }
                    } else {
                        text(item)
                    }
                }
                .padding(.horizontal, 8)
                .padding(.vertical, 12)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .overlay(alignment: .leading) {
                    if index > 0 {
                        Rectangle().fill(KozmosColors.semanticsBorderSubtle).frame(width: 1)
                    }
                }
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(item.label)
                .accessibilityValue([item.value, item.detail].compactMap { $0 }.joined(separator: ", "))
                .accessibilityIdentifier("poi-summary-\(item.id)")
            }
        }
        .overlay(alignment: .top) { KozmosSeparator() }
        .overlay(alignment: .bottom) { KozmosSeparator() }
    }

    private func icon(_ item: KozmosPOIDetailSummary) -> some View {
        // The theme's text colour, as the web's, or the fact's tone.
        let ink = item.tone == nil ? KozmosColors.primitivesColorsTheme600 : Self.color(item.tone)
        return POIDetailIcon(systemImage: item.systemImage, url: item.iconUrl,
                             monochrome: item.iconMonochrome == true, size: .md, mark: item.kind?.mark)
            .foregroundColor(ink)
    }

    private func text(_ item: KozmosPOIDetailSummary) -> some View {
        ViewThatFits(in: .horizontal) {
            HStack(alignment: .firstTextBaseline, spacing: 6) {
                value(item); detail(item)
            }
            VStack(alignment: .leading, spacing: 2) {
                value(item); detail(item)
            }
        }
        .fixedSize(horizontal: false, vertical: true)
    }

    @ViewBuilder private func detail(_ item: KozmosPOIDetailSummary) -> some View {
        if let detail = item.detail {
            Text(detail).kozmosFont(.caption)
                .foregroundColor(kozmosMutedForeground(on: surfaceStyle))
        }
    }

    @ViewBuilder private func value(_ item: KozmosPOIDetailSummary) -> some View {
        if let price = item.priceLevel, (1...4).contains(price) {
            (Text(String(repeating: "$", count: price))
                .foregroundColor(KozmosInk.default)
             + Text(String(repeating: "$", count: 4 - price))
                .foregroundColor(kozmosMutedForeground(on: surfaceStyle)))
                .kozmosFont(.price, weight: .semibold)
        } else {
            Text(item.value).kozmosFont(.small).foregroundColor(Self.color(item.tone))
        }
    }

    /// A tone as text on the card's white or the sheet's grey, in either
    /// scheme: the emotion's text role, which reads at 4.5:1 on every neutral
    /// surface, and the theme's 600 for brand — the roles the web's summary
    /// names (`text-success-text`, `text-warning-text`,
    /// `text-destructive-text`, `text-primary`). A fill colour is one step
    /// too light: the alert fill read at 1.6:1 on the sheet, and the theme's
    /// 500 at 3.7:1 on black.
    static func color(_ tone: KozmosPOIDetailTone?) -> Color {
        switch tone {
        case .success: return KozmosColors.semanticsEmotionSuccessText
        case .warning: return KozmosColors.semanticsEmotionAlertText
        case .danger: return KozmosColors.semanticsEmotionDangerText
        case .brand: return KozmosColors.primitivesColorsTheme600
        default: return KozmosInk.default
        }
    }
}

/// Measures the text using only the space beside the icon, then centers their
/// combined intrinsic bounds. Nested ViewThatFits/HStacks otherwise choose a
/// vertical icon before considering the narrower, two-line text alternative.
struct POIFactLayout: Layout {

    private func sizes(_ proposal: ProposedViewSize, _ subviews: Subviews) -> (CGSize, CGSize) {
        let icon = subviews[0].sizeThatFits(.unspecified)
        let width = proposal.width.map { max(1, $0 - icon.width - 6) }
        return (icon, subviews[1].sizeThatFits(.init(width: width, height: nil)))
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let (icon, text) = sizes(proposal, subviews)
        return CGSize(width: icon.width + 6 + text.width, height: max(icon.height, text.height))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let (icon, text) = sizes(.init(width: bounds.width, height: bounds.height), subviews)
        // Layout positions are logical: SwiftUI mirrors them for RTL.
        subviews[0].place(at: CGPoint(x: bounds.minX, y: bounds.midY - icon.height / 2), proposal: .init(icon))
        subviews[1].place(at: CGPoint(x: bounds.minX + icon.width + 6, y: bounds.midY - text.height / 2), proposal: .init(text))
    }
}

struct POISummaryLayout: Layout {

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard !subviews.isEmpty else { return .zero }
        let width = proposal.width ?? subviews.map { $0.sizeThatFits(.unspecified).width }.max()! * CGFloat(subviews.count)
        let cell = width / CGFloat(subviews.count)
        let height = subviews.map { $0.sizeThatFits(.init(width: cell, height: nil)).height }.max() ?? 0
        return CGSize(width: width, height: max(64, height))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        guard !subviews.isEmpty else { return }
        let width = bounds.width / CGFloat(subviews.count)
        for index in subviews.indices {
            subviews[index].place(at: CGPoint(x: bounds.minX + CGFloat(index) * width, y: bounds.minY),
                                 proposal: .init(width: width, height: bounds.height))
        }
    }
}

extension KozmosPOIDetailsPresentation {
    /// Whether `POIDetailExtendedContent` draws anything.
    var hasExtendedContent: Bool {
        groups.contains { !$0.items.isEmpty } || openingHours != nil || description != nil || !tags.isEmpty
    }
}

struct POIDetailExtendedContent: View {
    let details: KozmosPOIDetailsPresentation
    let readMoreLabel: String
    let readLessLabel: String
    let tagsLabel: String
    @State private var expanded = false
    /// On glass its headings and the opening hours' note take the foreground
    /// colour (decision 48); the card says which surface it sits on.
    @Environment(\.kozmosSurfaceStyle) private var surfaceStyle

    var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            ForEach(details.groups.filter { !$0.items.isEmpty }) { group in
                VStack(alignment: .leading, spacing: 8) {
                    heading(group.heading)
                    POIDetailTags(items: group.items)
                }
            }
            if let hours = details.openingHours {
                VStack(alignment: .leading, spacing: 8) {
                    heading(hours.label)
                    POIDetailHours(hours: hours)
                }
            }
            if let description = details.description {
                // Read more's own target is the room between them.
                VStack(alignment: .leading, spacing: 0) {
                    Text(expanded ? description.full : description.preview)
                        .kozmosFont(.small)
                        .fixedSize(horizontal: false, vertical: true)
                    if description.full != description.preview {
                        KozmosButton(expanded ? readLessLabel : readMoreLabel, variant: .link) { expanded.toggle() }
                            .startsWithText()
                    }
                }
            }
            if !details.tags.isEmpty {
                POIDetailTags(items: details.tags)
                    .accessibilityElement(children: .contain).accessibilityLabel(tagsLabel)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func heading(_ words: String) -> some View {
        Text(words).kozmosFont(.small)
            .foregroundColor(kozmosMutedForeground(on: surfaceStyle))
            .accessibilityAddTraits(.isHeader)
    }
}

/// The opening hours: today's in a box that opens onto the week's, with
/// Kozmos's own chevron at its end, half turned while it is open (decision
/// 299). Hours with no rows, only the venue's own words, are those words.
struct POIDetailHours: View {
    let hours: KozmosPOIOpeningHours
    @State private var isOpen: Bool
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    init(hours: KozmosPOIOpeningHours, isOpen: Bool = false) {
        self.hours = hours
        _isOpen = State(initialValue: isOpen)
    }

    private var shape: RoundedRectangle {
        RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous)
    }

    var body: some View {
        if hours.rows.isEmpty {
            Text([hours.summary, hours.note].compactMap { $0 }.joined(separator: " — "))
                .kozmosFont(.small)
                .foregroundColor(KozmosInk.default)
                .fixedSize(horizontal: false, vertical: true)
        } else {
            VStack(alignment: .leading, spacing: 0) {
                trigger
                if isOpen {
                    VStack(alignment: .leading, spacing: 0) {
                        ForEach(hours.rows) { row in
                            ViewThatFits(in: .horizontal) {
                                HStack(spacing: KozmosDimensions.primitivesLayoutSpacing200) {
                                    Text(row.day).kozmosFont(.small)
                                    Spacer(minLength: 0)
                                    Text(row.hours).kozmosFont(.small)
                                }
                                VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                                    Text(row.day).kozmosFont(.small)
                                    Text(row.hours).kozmosFont(.small)
                                }
                            }
                            .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing50)
                        }
                        if let note = hours.note {
                            Text(note).kozmosFont(.small)
                                .fixedSize(horizontal: false, vertical: true)
                                .padding(.top, KozmosDimensions.primitivesLayoutSpacing150)
                        }
                    }
                    .padding([.horizontal, .bottom], KozmosDimensions.primitivesLayoutSpacing150)
                }
            }
            .foregroundColor(KozmosInk.default)
            // Inside its line.
            .padding(1)
            .clipShape(shape)
            .overlay(shape.strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1))
        }
    }

    private func toggle() {
        withAnimation(reduceMotion ? nil : KozmosMotion.standard) { isOpen.toggle() }
    }

    /// It says whether it is open, as an accordion's title does.
    @ViewBuilder private var trigger: some View {
        let label = hours.label + ", " + hours.summary
        let button = Button(action: toggle) {
            HStack(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                Text(hours.summary).kozmosFont(.small)
                    .multilineTextAlignment(.leading)
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(maxWidth: .infinity, alignment: .leading)
                KozmosPartMark("chevron-down", size: 16)
                    .foregroundColor(KozmosColors.primitivesColorsForeground400)
                    .rotationEffect(.degrees(isOpen ? 180 : 0))
            }
            .padding(KozmosDimensions.primitivesLayoutSpacing150)
            .frame(minHeight: KozmosCorner.target)
            .contentShape(Rectangle())
        }
        .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: Rectangle()))
        #if os(iOS)
        if #available(iOS 18.0, *) {
            button
                .accessibilityRepresentation { EmptyView() }
                .overlay(KozmosAccordionTriggerElement(label: label, identifier: nil, isExpanded: isOpen, toggle: toggle))
        } else {
            button.accessibilityLabel(label)
        }
        #else
        button.accessibilityLabel(label)
        #endif
    }
}
