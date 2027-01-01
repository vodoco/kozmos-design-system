import SwiftUI

public struct KozmosRoutePoint: Identifiable, Equatable {
    public let id: String
    public let value: String
    public let placeholder: String?
    public let label: String?
    /// Where the place is, drawn after the field's name while the group has
    /// `onEditPoint`: "Ground floor".
    public let description: String?

    public init(id: String, value: String, placeholder: String? = nil, label: String? = nil, description: String? = nil) {
        self.id = id
        self.value = value
        self.placeholder = placeholder
        self.label = label
        self.description = description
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
    private let presentation: KozmosRoutePresentation
    /// With it each point is a place in a field of its own.
    private let places: KozmosRoutePlaceEditing?

    /// The points typed in where they stand.
    ///
    /// `surface` is what the group is made of, as React's `surface` prop: `.solid`
    /// (the default) or `.glass`, for a card over the map. Until 2026-09-22
    /// SwiftUI drew it solid only. `presentation` `.hosted` draws the points
    /// alone, in a `KozmosRouteSetupPanel` or a sheet that is the card.
    public init(
        points: [KozmosRoutePoint],
        surface: KozmosSurfaceStyle = .solid,
        swapLabel: String = "Swap route points",
        addPointLabel: String = "Add route point",
        removePointLabel: @escaping (KozmosRoutePoint) -> String = { "Remove \($0.label ?? $0.placeholder ?? ($0.value.isEmpty ? "route point" : $0.value))" },
        onPointChange: @escaping (String, String) -> Void,
        onSwap: (() -> Void)? = nil,
        onAddPoint: (() -> Void)? = nil,
        onRemovePoint: ((String) -> Void)? = nil,
        presentation: KozmosRoutePresentation = .standalone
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
        self.presentation = presentation
        self.places = nil
    }

    /// Each point a place in a field of its own, as React's with `onEditPoint`
    /// (decision 345): pressed to change it, moved by its grip. The app holds
    /// the points, the search and its places; the group asks.
    ///
    /// - Parameters:
    ///   - editingPointId: The point whose place is being looked for. Its field
    ///     is typed in, and takes the focus as it opens.
    ///   - query: The words typed in that field: what `onPointChange` gave last.
    ///   - options: The places offered under the points, as given: the app
    ///     searches and ranks. `group` is the heading over them, `trailing` what
    ///     one adds to the way.
    ///   - statusText: What the search has to say: that it is looking, or found
    ///     nothing.
    ///   - pointLabel: A point's name by where it stands, its index and how many
    ///     there are, which changes as it is moved: "From", "Stop", "To". A
    ///     point's own `label` comes first.
    ///   - cancelEditLabel: The search's close: this, then the field's name.
    ///   - movePointLabel: A grip's name: "Move Coffee".
    ///   - moveUpLabel: What a press on a grip gives, for who cannot drag, and
    ///     an action of the row in VoiceOver; `moveDownLabel` is the other.
    ///   - movedPointLabel: Said once the app has moved a point, with its
    ///     position from 1 and how many there are: "Coffee moved to 2 of 4".
    ///   - onEditPoint: A point was pressed: set `editingPointId` to it.
    ///   - onSelectPlace: A place was chosen for the point: give the point its
    ///     name, and clear `editingPointId`.
    ///   - onCancelEdit: The search was given up, or another point pressed.
    ///     Clear `editingPointId`, and take the point out if it never had a place.
    ///   - onAddPoint: Add a point before the last, and set `editingPointId` to it.
    ///   - onMovePoint: With three points or more, each has a grip that moves it:
    ///     the point, and the index it goes to.
    public init(
        points: [KozmosRoutePoint],
        surface: KozmosSurfaceStyle = .solid,
        presentation: KozmosRoutePresentation = .standalone,
        editingPointId: String? = nil,
        query: String = "",
        options: [KozmosListboxOption] = [],
        statusText: String? = nil,
        pointLabel: @escaping (Int, Int) -> String = { KozmosRoutePointWords.label($0, $1) },
        swapLabel: String = "Swap route points",
        addPointLabel: String = "Add a stop",
        removePointLabel: @escaping (KozmosRoutePoint) -> String = { KozmosRoutePointWords.remove($0) },
        cancelEditLabel: String = "Cancel",
        movePointLabel: @escaping (KozmosRoutePoint) -> String = { KozmosRoutePointWords.move($0) },
        moveUpLabel: String = "Move up",
        moveDownLabel: String = "Move down",
        movedPointLabel: @escaping (KozmosRoutePoint, Int, Int) -> String = { KozmosRoutePointWords.moved($0, $1, $2) },
        onPointChange: @escaping (String, String) -> Void,
        onEditPoint: @escaping (String) -> Void,
        onSelectPlace: ((String, KozmosListboxOption) -> Void)? = nil,
        onCancelEdit: ((String) -> Void)? = nil,
        onSwap: (() -> Void)? = nil,
        onAddPoint: (() -> Void)? = nil,
        onRemovePoint: ((String) -> Void)? = nil,
        onMovePoint: ((String, Int) -> Void)? = nil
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
        self.presentation = presentation
        self.places = KozmosRoutePlaceEditing(
            editingPointId: editingPointId, query: query, options: options, statusText: statusText, pointLabel: pointLabel,
            cancelEditLabel: cancelEditLabel, movePointLabel: movePointLabel, moveUpLabel: moveUpLabel, moveDownLabel: moveDownLabel,
            movedPointLabel: movedPointLabel, onEditPoint: onEditPoint, onSelectPlace: onSelectPlace, onCancelEdit: onCancelEdit,
            onMovePoint: onMovePoint
        )
    }

    public var body: some View {
        if let places {
            KozmosRoutePointFields(
                points: points, places: places, swapLabel: swapLabel, addPointLabel: addPointLabel, removePointLabel: removePointLabel,
                onPointChange: onPointChange, onSwap: onSwap, onAddPoint: onAddPoint, onRemovePoint: onRemovePoint
            )
            .modifier(KozmosRoutePanelSurface(presentation: presentation, surface: surface))
        } else if presentation == .hosted {
            typed
        } else {
            typed
                // 16 inside the card's line, which is drawn inside its frame.
                .padding(KozmosCorner.padding)
                .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusPanel, style: .continuous))
                // The solid surface React's card sits on by default: the background
                // with the subtle border. It was the background at 90 % under a
                // near-black hairline at 8 % until 2026-09-22.
                .kozmosSurface(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusPanel, style: .continuous), style: surface)
                .kozmosElevation(KozmosShadows.semanticsElevationOverlay)
        }
    }

    /// The points typed in where they stand.
    private var typed: some View {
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
