import SwiftUI

public struct KozmosRoutePoint: Identifiable, Equatable {
    public let id: String
    public let value: String
    public let placeholder: String?
    public let label: String?

    public init(id: String, value: String, placeholder: String? = nil, label: String? = nil) {
        self.id = id
        self.value = value
        self.placeholder = placeholder
        self.label = label
    }
}

public struct KozmosRoutingInputGroup: View {
    @Environment(\.kozmosAnalytics) private var trackEvent

    private let points: [KozmosRoutePoint]
    private let surface: KozmosSurfaceStyle
    private let onPointChange: (String, String) -> Void
    private let onSwap: (() -> Void)?
    private let onAddPoint: (() -> Void)?
    private let onRemovePoint: ((String) -> Void)?
    private let swapLabel: String
    private let addPointLabel: String
    private let removePointLabel: (KozmosRoutePoint) -> String

    /// `surface` is what the group is made of, as React's `surface` prop: `.solid`
    /// (the default) or `.glass`, for a card over the map. Until 2026-09-22
    /// SwiftUI drew it solid only.
    public init(
        points: [KozmosRoutePoint],
        surface: KozmosSurfaceStyle = .solid,
        swapLabel: String = "Swap route points",
        addPointLabel: String = "Add route point",
        removePointLabel: @escaping (KozmosRoutePoint) -> String = { "Remove \($0.label ?? $0.placeholder ?? ($0.value.isEmpty ? "route point" : $0.value))" },
        onPointChange: @escaping (String, String) -> Void,
        onSwap: (() -> Void)? = nil,
        onAddPoint: (() -> Void)? = nil,
        onRemovePoint: ((String) -> Void)? = nil
    ) {
        self.points = points
        self.surface = surface
        self.onPointChange = onPointChange
        self.onSwap = onSwap
        self.onAddPoint = onAddPoint
        self.onRemovePoint = onRemovePoint
        self.swapLabel = swapLabel
        self.addPointLabel = addPointLabel
        self.removePointLabel = removePointLabel
    }

    public var body: some View {
        HStack(alignment: .top, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            KozmosRoutePointsLayout {
                ForEach(Array(points.enumerated()), id: \.element.id) { index, point in
                    HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                        KozmosWashedField(
                            text: Binding(
                                get: { point.value },
                                set: { onPointChange(point.id, $0) }
                            ),
                            placeholder: point.placeholder ?? defaultPlaceholder(for: index),
                            label: point.label ?? (index == 0 ? "Origin" : index == points.count - 1 ? "Destination" : "Stop \(index)")
                        )

                        if canRemove(index: index), let onRemovePoint {
                            // Pointr's x-close at 16, as the web's (decision 253).
                            iconAction(
                                label: removePointLabel(point),
                                filled: false
                            ) {
                                trackEvent(KozmosAnalyticsEvent(eventName: "point_removed", component: "RoutingInputGroup", properties: ["pointId": point.id]))
                                onRemovePoint(point.id)
                            }
                        }
                    }
                    .layoutValue(key: KozmosRoutePiece.self, value: .row)
                }
                ForEach(Array(points.enumerated()), id: \.element.id) { index, _ in
                    mark(at: index)
                        .accessibilityHidden(true)
                        .layoutValue(key: KozmosRoutePiece.self, value: .mark)
                }
                ForEach(points.dropFirst()) { _ in
                    Capsule()
                        .fill(KozmosColors.semanticsBorderSubtle)
                        .accessibilityHidden(true)
                        .layoutValue(key: KozmosRoutePiece.self, value: .line)
                }
            }

            // React's action column: with two points the swap sits 24 down,
            // between the fields, in the secondary fill, and the add 20 below
            // it (8 apart and its own 20); with more, the add is at the top.
            // They were 40 circles washed at 5 % in foreground/900 until
            // 2026-09-22, the swap 28 down.
            VStack(spacing: 0) {
                let swaps = points.count == 2 && onSwap != nil
                if swaps, let onSwap {
                    iconAction("switch-vertical-01", label: swapLabel, filled: true) {
                        trackEvent(KozmosAnalyticsEvent(eventName: "points_swapped", component: "RoutingInputGroup"))
                        onSwap()
                    }
                    .padding(.top, 24)
                }

                if let onAddPoint {
                    iconAction("plus", label: addPointLabel, filled: false) {
                        trackEvent(KozmosAnalyticsEvent(eventName: "point_added", component: "RoutingInputGroup"))
                        onAddPoint()
                    }
                    .padding(.top, points.count == 2 ? (swaps ? 28 : 20) : 0)
                }
            }
        }
        // 16 inside the card's line, which is drawn inside its frame.
        .padding(KozmosCorner.padding)
        .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusPanel, style: .continuous))
        // The solid surface React's card sits on by default: the background
        // with the subtle border. It was the background at 90 % under a
        // near-black hairline at 8 % until 2026-09-22.
        .kozmosSurface(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusPanel, style: .continuous), style: surface)
        .kozmosElevation(KozmosShadows.semanticsElevationOverlay)
    }

    /// A point's mark, as React's: a 14 ring for each point but the last, the
    /// start's in the accent over a fifth of it and a waypoint's in the muted
    /// foreground, and a 16 pin for the end.
    @ViewBuilder private func mark(at index: Int) -> some View {
        if index == points.count - 1 {
            KozmosPartMark("marker-pin-01", size: 16)
                .foregroundColor(KozmosColors.primitivesColorsTheme600)
        } else {
            Circle()
                .strokeBorder(index == 0 ? KozmosColors.primitivesColorsTheme600 : KozmosColors.primitivesColorsForeground400, lineWidth: 2)
                .background(
                    Circle()
                        .fill(index == 0 ? KozmosColors.primitivesColorsTheme600.opacity(0.2) : Color.clear)
                )
                .frame(width: 14, height: 14)
        }
    }

    /// One of the group's 44-point icon actions, with the control radius. `filled`
    /// is the swap's secondary fill with the page ink; the others are ghost in
    /// the muted foreground, as React's are.
    /// An action at the field's end, its mark at 16 as the web's: the remove's
    /// cross unless another is named (decision 253).
    private func iconAction(_ mark: String = "x-close", label: String, filled: Bool, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            KozmosPartMark(mark, size: 16)
                .kozmosInk(filled ? KozmosInk.default : KozmosColors.primitivesColorsForeground400)
                .frame(width: 44, height: 44)
                .background(
                    RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous)
                        .fill(filled ? KozmosColors.primitivesColorsBackground200 : Color.clear)
                )
                .contentShape(Rectangle())
        }
        .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous)))
        .accessibilityLabel(label)
    }

    private func defaultPlaceholder(for index: Int) -> String {
        index == 0 ? "Choose Starting Point" : "Choose Destination"
    }

    private func canRemove(index: Int) -> Bool {
        points.count > 2 && index > 0 && index < points.count - 1
    }
}

/// What a view in `KozmosRoutePointsLayout` is.
private enum KozmosRoutePiece: LayoutValueKey {
    case row, mark, line
    static let defaultValue = KozmosRoutePiece.row
}

/// A route's points, one under another, with the route drawn beside them: each
/// point's mark in the middle of its own row, whatever its height, and a line
/// between two marks, 8 clear of both (decision 320).
private struct KozmosRoutePointsLayout: Layout {
    /// The marks' column, as wide as the pin.
    private let column: CGFloat = 16
    private var gap: CGFloat { KozmosDimensions.primitivesLayoutSpacing150 }
    private var clear: CGFloat { KozmosDimensions.primitivesLayoutSpacing100 }

    private func pieces(_ piece: KozmosRoutePiece, _ subviews: Subviews) -> [LayoutSubview] {
        subviews.filter { $0[KozmosRoutePiece.self] == piece }
    }

    private func rowSizes(_ width: CGFloat?, _ subviews: Subviews) -> [CGSize] {
        let proposal = ProposedViewSize(width: width.map { max(0, $0 - column - gap) }, height: nil)
        return pieces(.row, subviews).map { $0.sizeThatFits(proposal) }
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let rows = rowSizes(proposal.width, subviews)
        return CGSize(width: column + gap + (rows.map(\.width).max() ?? 0),
                      height: rows.map(\.height).reduce(0, +) + gap * CGFloat(max(0, rows.count - 1)))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let rows = pieces(.row, subviews), sizes = rowSizes(bounds.width, subviews)
        var y = bounds.minY, middles: [CGFloat] = []
        for (row, size) in zip(rows, sizes) {
            row.place(at: CGPoint(x: bounds.minX + column + gap, y: y), proposal: ProposedViewSize(width: max(0, bounds.width - column - gap), height: size.height))
            middles.append(y + size.height / 2)
            y += size.height + gap
        }
        let x = bounds.minX + column / 2
        var marks: [(top: CGFloat, bottom: CGFloat)] = []
        for (mark, middle) in zip(pieces(.mark, subviews), middles) {
            let height = mark.sizeThatFits(.unspecified).height
            mark.place(at: CGPoint(x: x, y: middle), anchor: .center, proposal: .unspecified)
            marks.append((middle - height / 2, middle + height / 2))
        }
        for (line, ends) in zip(pieces(.line, subviews), zip(marks, marks.dropFirst())) {
            let top = ends.0.bottom + clear
            line.place(at: CGPoint(x: x, y: top), anchor: .top, proposal: ProposedViewSize(width: 2, height: max(0, ends.1.top - clear - top)))
        }
    }
}
