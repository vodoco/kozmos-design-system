import SwiftUI

/// A route whose points are places (decision 345): each in a field of its own,
/// marked by a circle, a smaller one and a pin, its name over the place; the
/// field a place is looked for in; and how a point is moved. Its words, sizes
/// and rules are `recipes/route-points.ts`'s.
@usableFromInline
enum KozmosRoutePointWords {
    /// A point's name by where it stands: it changes as the point is moved.
    @usableFromInline static func label(_ index: Int, _ count: Int) -> String {
        if index == 0 { return "From" }
        if index == count - 1 { return "To" }
        return count > 3 ? "Stop \(index.formatted())" : "Stop"
    }

    static func placeholder(_ point: KozmosRoutePoint, _ index: Int, _ count: Int) -> String {
        if let placeholder = point.placeholder, !placeholder.isEmpty { return placeholder }
        if index == 0 { return "Search for a starting point" }
        return index == count - 1 ? "Search for a destination" : "Search for a stop"
    }

    /// Where a chosen place is, and nothing while there is none.
    private static func place(_ point: KozmosRoutePoint) -> String? {
        guard !point.value.isEmpty, let description = point.description, !description.isEmpty else { return nil }
        return description
    }

    /// The line over a place: "From · Ground floor".
    static func line(_ point: KozmosRoutePoint, _ label: String) -> String {
        place(point).map { "\(label) · \($0)" } ?? label
    }

    /// What the field is called: "From, Door 6, Ground floor".
    static func said(_ point: KozmosRoutePoint, _ label: String, _ placeholder: String) -> String {
        [label, point.value.isEmpty ? placeholder : point.value, place(point)]
            .compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: ", ")
    }

    private static func name(_ point: KozmosRoutePoint, or other: String) -> String {
        if !point.value.isEmpty { return point.value }
        guard let label = point.label, !label.isEmpty else { return other }
        return label
    }

    @usableFromInline static func remove(_ point: KozmosRoutePoint) -> String { "Remove \(name(point, or: "stop"))" }
    @usableFromInline static func move(_ point: KozmosRoutePoint) -> String { "Move \(name(point, or: "point"))" }
    @usableFromInline static func moved(_ point: KozmosRoutePoint, _ position: Int, _ count: Int) -> String {
        "\(name(point, or: "Point")) moved to \(position.formatted()) of \(count.formatted())"
    }
}

/// The place Return would choose, and the one an arrow goes to.
enum KozmosRoutePlaces {
    /// The one moved to, or with words typed the first that can be chosen.
    /// Nothing typed and nothing moved to, it is none: what is on the way is
    /// offered, not picked.
    static func active(_ options: [KozmosListboxOption], movedTo: String?, query: String) -> String? {
        let open = options.filter { !$0.disabled }
        if let movedTo, open.contains(where: { $0.value == movedTo }) { return movedTo }
        return query.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? nil : open.first?.value
    }

    /// From the active one, or from none, past the ends and round.
    static func next(_ options: [KozmosListboxOption], from active: String?, back: Bool) -> String? {
        let open = options.filter { !$0.disabled }.map(\.value)
        guard !open.isEmpty else { return nil }
        guard let active, let at = open.firstIndex(of: active) else { return back ? open.last : open.first }
        return open[(at + (back ? -1 : 1) + open.count) % open.count]
    }
}

/// A point on its way along the list, under a finger.
struct KozmosRouteDrag: Equatable {
    /// How far a finger goes before its press is a move.
    static let threshold: CGFloat = 4
    /// Between two rows.
    static let gap: CGFloat = 8

    let id: String
    let from: Int
    /// Each row's, as the finger came down.
    let heights: [CGFloat]
    let start: CGFloat
    private(set) var isLifted = false
    private(set) var by: CGFloat = 0
    private(set) var to: Int

    init(id: String, from: Int, heights: [CGFloat], start: CGFloat) {
        self.id = id
        self.from = from
        self.heights = heights
        self.start = start
        to = from
    }

    /// The finger is at `y` of the list, where its row goes, no further than
    /// the list's ends. Past the middle of a row, the point takes its place.
    func moved(to y: CGFloat) -> KozmosRouteDrag {
        guard isLifted || abs(y - start) >= Self.threshold else { return self }
        var next = self
        next.isLifted = true
        let tops = heights.indices.map { heights[..<$0].reduce(0, +) + Self.gap * CGFloat($0) }
        let own = tops[from], height = heights[from]
        next.by = min(tops[tops.count - 1] + heights[heights.count - 1] - own - height, max(-own, y - start))
        next.to = from
        for index in heights.indices {
            let middle = tops[index] + heights[index] / 2
            if index > from, own + next.by + height > middle { next.to = index }
            if index < from, own + next.by < middle { next.to = min(next.to, index) }
        }
        return next
    }

    /// How far a row stands from its own place: the one that moves, with the
    /// finger, and those it passes by its room.
    func offset(at index: Int) -> CGFloat {
        guard isLifted else { return 0 }
        if index == from { return by }
        let room = heights[from] + Self.gap
        if index > from, index <= to { return -room }
        return index < from && index >= to ? room : 0
    }
}

/// What the group has beyond the typed points, while its points are places.
struct KozmosRoutePlaceEditing {
    let editingPointId: String?
    let query: String
    let options: [KozmosListboxOption]
    let statusText: String?
    let pointLabel: (Int, Int) -> String
    let cancelEditLabel: String
    let movePointLabel: (KozmosRoutePoint) -> String
    let moveUpLabel: String
    let moveDownLabel: String
    let movedPointLabel: (KozmosRoutePoint, Int, Int) -> String
    let onEditPoint: (String) -> Void
    let onSelectPlace: ((String, KozmosListboxOption) -> Void)?
    let onCancelEdit: ((String) -> Void)?
    let onMovePoint: ((String, Int) -> Void)?
}

/// The points as places, in `KozmosRoutingInputGroup`.
struct KozmosRoutePointFields: View {
    let points: [KozmosRoutePoint]
    let places: KozmosRoutePlaceEditing
    let swapLabel: String
    let addPointLabel: String
    let removePointLabel: (KozmosRoutePoint) -> String
    let onPointChange: (String, String) -> Void
    let onSwap: (() -> Void)?
    let onAddPoint: (() -> Void)?
    let onRemovePoint: ((String) -> Void)?

    /// What the keyboard or VoiceOver is on.
    enum Spot: Hashable { case search, add, place(String), grip(String), up(String), down(String) }

    @Environment(\.kozmosAnalytics) private var trackEvent
    @KozmosReduceMotion private var reduceMotion
    @Environment(\.accessibilityVoiceOverEnabled) private var voiceOver
    @FocusState private var focus: Spot?
    @AccessibilityFocusState private var spoken: Spot?

    /// The search that was open as the group first appeared: it takes no focus.
    @State private var openedWith: String?
    /// The place the arrows went to, for the words it was among.
    @State private var movedTo: (place: String, query: String)?
    /// The point whose grip was pressed: Move up and Move down stand in its
    /// buttons' place.
    @State private var stepped: String?
    @State private var drag: KozmosRouteDrag?
    @State private var heights: [String: CGFloat] = [:]
    /// Where a point was asked to go, and the order then: said once the app
    /// has moved it.
    @State private var asked: (id: String, to: Int, by: Int, order: [String])?
    /// What the focus goes back to, once the app has done what it was asked.
    @State private var back: (id: String, index: Int)?

    /// 16 as the reader's text size has it.
    @ScaledMetric(relativeTo: .body) private var rem: CGFloat = 16

    /// `stepped` and `drag` draw a grip pressed and a row lifted with no finger
    /// on it, for a test.
    init(points: [KozmosRoutePoint], places: KozmosRoutePlaceEditing, swapLabel: String, addPointLabel: String,
         removePointLabel: @escaping (KozmosRoutePoint) -> String, onPointChange: @escaping (String, String) -> Void,
         onSwap: (() -> Void)?, onAddPoint: (() -> Void)?, onRemovePoint: ((String) -> Void)?,
         stepped: String? = nil, drag: KozmosRouteDrag? = nil) {
        self.points = points
        self.places = places
        self.swapLabel = swapLabel
        self.addPointLabel = addPointLabel
        self.removePointLabel = removePointLabel
        self.onPointChange = onPointChange
        self.onSwap = onSwap
        self.onAddPoint = onAddPoint
        self.onRemovePoint = onRemovePoint
        _openedWith = State(initialValue: places.editingPointId)
        _stepped = State(initialValue: stepped)
        _drag = State(initialValue: drag)
    }

    /// What the app holds.
    private struct Held: Equatable {
        let points: [KozmosRoutePoint]
        let editing: String?
        var order: [String] { points.map(\.id) }
    }

    private var edited: Int? { points.firstIndex { $0.id == places.editingPointId } }
    private var options: [KozmosListboxOption] { KozmosListboxOption.byGroup(places.options) }
    private var active: String? {
        KozmosRoutePlaces.active(options, movedTo: movedTo?.query == places.query ? movedTo?.place : nil, query: places.query)
    }
    private func label(_ index: Int) -> String {
        if let own = points[index].label, !own.isEmpty { return own }
        return places.pointLabel(index, points.count)
    }

    var body: some View {
        let edited = edited
        VStack(alignment: .leading, spacing: 0) {
            // With large text and no room beside the points, the swap is under them.
            KozmosRouteWrap(basis: 10 * rem, gap: 12) {
                VStack(spacing: KozmosRouteDrag.gap) {
                    ForEach(Array(points.enumerated()), id: \.element.id) { index, point in
                        row(point, index, edited: edited)
                    }
                }
                .coordinateSpace(name: KozmosRouteTouches.space)
                .onPreferenceChange(KozmosRouteRowHeights.self) { heights = $0 }

                if points.count == 2, let onSwap, edited == nil {
                    KozmosIconButton(mark: KozmosPartMark("switch-vertical-01", size: 20, growsWith: .body, upTo: KozmosPartMark.boxLimit), variant: .outline) {
                        trackEvent(KozmosAnalyticsEvent(eventName: "points_swapped", component: "RoutingInputGroup"))
                        onSwap()
                    }
                    .forPlace()
                    .kozmosWithoutGenericClick()
                    .accessibilityLabel(swapLabel)
                }
            }
            if let onAddPoint, edited == nil {
                add(onAddPoint)
            }
            if let edited, !options.isEmpty {
                KozmosListbox(options: options, embedded: true, activeValue: active) { _, option in choose(option.value) }
                    .accessibilityElement(children: .contain)
                    .accessibilityLabel(label(edited))
                    .padding(.top, KozmosDimensions.primitivesLayoutSpacing150)
            }
            if edited != nil, let statusText = places.statusText, !statusText.isEmpty {
                Text(statusText)
                    .kozmosFont(.small)
                    .kozmosMutedText()
                    .fixedSize(horizontal: false, vertical: true)
                    .padding(.top, KozmosDimensions.primitivesLayoutSpacing100)
            }
        }
        .foregroundColor(KozmosInk.default)
        .frame(maxWidth: .infinity, alignment: .leading)
        .kozmosSaysAsItComes(edited == nil ? nil : places.statusText)
        .onChange(of: places.editingPointId) { now in
            if now != openedWith { openedWith = nil }
            movedTo = nil
            stepped = nil
        }
        // What the app has done: given here, as before iOS 17 what the closure
        // reads of the view is as it was.
        .onChange(of: Held(points: points, editing: places.editingPointId)) { now in
            if let drag, !(now.points.indices.contains(drag.from) && now.points[drag.from].id == drag.id && now.points.count == drag.heights.count) { self.drag = nil }
            sayMoved(now)
            settle(now)
        }
        // VoiceOver is on another part of the group.
        .onChange(of: spoken) { now in
            switch now {
            case .up(stepped ?? ""), .down(stepped ?? ""), nil: break
            default: stepped = nil
            }
        }
    }

    // MARK: A row

    private func row(_ point: KozmosRoutePoint, _ index: Int, edited: Int?) -> some View {
        let isLifted = drag?.isLifted == true && drag?.id == point.id
        return HStack(spacing: 12) {
            KozmosRouteMark(index: index, count: points.count)
            if index == edited {
                search(point, index)
            } else {
                chosen(point, index, edited: edited, isLifted: isLifted)
            }
        }
        .background(alignment: .leading) { KozmosRouteLine(index: index, count: points.count, isLifted: isLifted) }
        .background { GeometryReader { Color.clear.preference(key: KozmosRouteRowHeights.self, value: [point.id: $0.size.height]) } }
        // On a surface of its own, past its row all round.
        .background {
            if isLifted {
                let shape = RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusPanel, style: .continuous)
                shape.fill(KozmosColors.primitivesColorsBackground0)
                    .padding(EdgeInsets(top: -4, leading: -8, bottom: -4, trailing: -8))
                    .kozmosElevation(KozmosShadows.semanticsElevationOverlay)
            }
        }
        #if os(iOS)
        .background { if isLifted { KozmosRouteInView(by: drag?.by ?? 0).accessibilityHidden(true) } }
        #endif
        .offset(y: drag?.offset(at: index) ?? 0)
        // It is where the finger is; the rows it passes make room.
        .transaction { if isLifted { $0.animation = nil } }
        .zIndex(isLifted ? 1 : 0)
    }

    /// A point's place, pressed to change it, and its buttons beside it or
    /// under it.
    private func chosen(_ point: KozmosRoutePoint, _ index: Int, edited: Int?, isLifted: Bool) -> some View {
        let label = label(index), placeholder = KozmosRoutePointWords.placeholder(point, index, points.count)
        let settled = points.count > 2 && edited == nil
        let isStop = index > 0 && index < points.count - 1
        let removes = settled && isStop ? onRemovePoint : nil
        let moves = settled && places.onMovePoint != nil
        return KozmosRouteField {
            Button {
                stepped = nil
                if let edited { places.onCancelEdit?(points[edited].id) }
                places.onEditPoint(point.id)
            } label: {
                VStack(alignment: .leading, spacing: 0) {
                    Text(KozmosRoutePointWords.line(point, label))
                        .kozmosFont(.caption)
                        .kozmosMutedText()
                    Group {
                        if point.value.isEmpty {
                            Text(placeholder).kozmosFont(.body).kozmosMutedText()
                        } else {
                            Text(point.value).kozmosFont(.body, weight: .semibold)
                        }
                    }
                }
                .multilineTextAlignment(.leading)
                .fixedSize(horizontal: false, vertical: true)
                .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150)
                .padding(.vertical, 6)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                .contentShape(Rectangle())
            }
            .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: KozmosRouteField<EmptyView>.shape))
            .accessibilityLabel(KozmosRoutePointWords.said(point, label, placeholder))
            .modifier(KozmosRouteMoves(steps: moves ? steps(point, index) : []))
            .focused($focus, equals: .place(point.id))
            .modifier(spot(.place(point.id)))

            if removes != nil || moves {
                HStack(spacing: 0) {
                    if moves, stepped == point.id {
                        ForEach(steps(point, index)) { step in
                            KozmosIconButton(mark: mark(step.by < 0 ? "arrow-up" : "arrow-down"), emotion: .neutral) { step.act() }
                                .kozmosWithoutGenericClick()
                                .accessibilityLabel(step.label)
                                .modifier(spot(step.by < 0 ? .up(point.id) : .down(point.id)))
                        }
                    } else if let removes {
                        KozmosIconButton(mark: mark("x-close"), emotion: .neutral) {
                            stepped = nil
                            trackEvent(KozmosAnalyticsEvent(eventName: "point_removed", component: "RoutingInputGroup", properties: ["pointId": point.id]))
                            back = (point.id, index)
                            removes(point.id)
                        }
                        .kozmosWithoutGenericClick()
                        .accessibilityLabel(removePointLabel(point))
                    }
                    if moves {
                        KozmosRouteGrip(
                            label: places.movePointLabel(point), isHeld: isLifted, isStepping: stepped == point.id,
                            steps: steps(point, index), focus: $focus, spot: .grip(point.id),
                            touched: { touched($0, point, index) },
                            pressed: { show(point.id) },
                            escaped: { escape(point.id) }
                        )
                        .modifier(spot(.grip(point.id)))
                    }
                }
                .background {
                    #if os(iOS)
                    if stepped == point.id { KozmosRoutePressOutside { stepped = nil }.accessibilityHidden(true) }
                    #endif
                }
                .padding(.trailing, 4)
            }
        }
    }

    /// The field a place is looked for in, as large as the place it is typed for.
    private func search(_ point: KozmosRoutePoint, _ index: Int) -> some View {
        KozmosRouteField {
            TextField("", text: Binding(get: { places.query }, set: { onPointChange(point.id, $0) }),
                      prompt: .kozmosHint(KozmosRoutePointWords.placeholder(point, index, points.count)))
                .kozmosWordsAtStart()
                .kozmosFont(.body, lineBox: false)
                .textFieldStyle(.plain)
                .autocorrectionDisabled()
                .submitLabel(.search)
                .onSubmit { choose(active) }
                .modifier(KozmosComboboxKeys(isOn: true, press: press))
                .focused($focus, equals: .search)
                .accessibilityLabel(label(index))
                .modifier(spot(.search))
                .padding(.leading, KozmosDimensions.primitivesLayoutSpacing150)
                .frame(maxWidth: .infinity, minHeight: 44, maxHeight: .infinity, alignment: .leading)
                .kozmosFieldPress { focus = .search }
                .onAppear {
                    guard openedWith != point.id else { return }
                    // Once it is there to be typed in.
                    DispatchQueue.main.async { focus = .search }
                }

            if places.onCancelEdit != nil {
                KozmosIconButton(mark: mark("x-close"), emotion: .neutral, action: cancel)
                    .accessibilityLabel("\(places.cancelEditLabel) \(label(index))")
                    .padding(.trailing, 4)
            }
        }
        .overlay { if focus == .search { KozmosCalendarFocusRing(radius: KozmosDimensions.semanticsRadiusControl) } }
        .kozmosOverKeyboard(focus == .search)
    }

    private func add(_ onAddPoint: @escaping () -> Void) -> some View {
        Button {
            stepped = nil
            trackEvent(KozmosAnalyticsEvent(eventName: "point_added", component: "RoutingInputGroup"))
            onAddPoint()
        } label: {
            HStack(spacing: 12) {
                KozmosPartMark("plus", size: 20, growsWith: .body, upTo: 40)
                    .foregroundColor(KozmosColors.primitivesColorsTheme600)
                    .modifier(KozmosRouteColumn())
                Text(addPointLabel)
                    .kozmosFont(.body, weight: .semibold)
                    .foregroundColor(KozmosButtonLook.emotionForeground(.secondary, .themed))
                    .multilineTextAlignment(.leading)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .frame(minHeight: 44)
            .contentShape(Rectangle())
        }
        .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: KozmosRouteField<EmptyView>.shape))
        .focused($focus, equals: .add)
        .modifier(spot(.add))
        .padding(.top, 4)
    }

    private func mark(_ name: String) -> KozmosPartMark {
        KozmosPartMark(name, size: 18, growsWith: .body, upTo: KozmosPartMark.boxLimit)
    }

    /// VoiceOver is given a part only while it is on: a part it may be given
    /// is not drawn in a picture.
    private func spot(_ spot: Spot) -> KozmosRouteSpot { KozmosRouteSpot(spoken: $spoken, spot: spot, isOn: voiceOver || KozmosVoiceOver.explores()) }

    // MARK: What a press does

    private func cancel() {
        guard let edited else { return }
        back = (points[edited].id, points.count)
        places.onCancelEdit?(points[edited].id)
    }

    private func choose(_ place: String?) {
        guard let edited, let option = options.first(where: { $0.value == place }), !option.disabled else { return }
        back = (points[edited].id, edited)
        places.onSelectPlace?(points[edited].id, option)
    }

    private func press(_ key: KozmosComboboxKey) -> Bool {
        switch key {
        case .down, .up:
            guard let next = KozmosRoutePlaces.next(options, from: active, back: key == .up) else { return true }
            movedTo = (next, places.query)
            if let option = options.first(where: { $0.value == next }) {
                KozmosVoiceOver.say(KozmosListbox.accessibilityLabel(for: option), false)
            }
        case .escape:
            guard places.onCancelEdit != nil else { return false }
            cancel()
        case .return:
            guard active != nil else { return false }
            choose(active)
        }
        return true
    }

    // MARK: Moving a point

    private func steps(_ point: KozmosRoutePoint, _ index: Int) -> [KozmosRouteStep] {
        [(-1, places.moveUpLabel), (1, places.moveDownLabel)].compactMap { by, label in
            guard points.indices.contains(index + by) else { return nil }
            return KozmosRouteStep(by: by, label: label) { move(point.id, from: index, to: index + by) }
        }
    }

    private func move(_ id: String, from: Int, to: Int) {
        trackEvent(KozmosAnalyticsEvent(eventName: "point_moved", component: "RoutingInputGroup", properties: ["pointId": id]))
        asked = (id, to, to - from, points.map(\.id))
        places.onMovePoint?(id, to)
    }

    private func sayMoved(_ now: Held) {
        guard let asked, now.order != asked.order else { return }
        self.asked = nil
        guard now.points.indices.contains(asked.to), now.points[asked.to].id == asked.id else { return }
        KozmosVoiceOver.say(places.movedPointLabel(now.points[asked.to], asked.to + 1, now.points.count), true)
        // At an end, the step that took it there has gone.
        if stepped == asked.id, !now.points.indices.contains(asked.to + asked.by) {
            spoken = asked.by < 0 ? .down(asked.id) : .up(asked.id)
        }
    }

    private func show(_ id: String) {
        stepped = id
        guard let index = points.firstIndex(where: { $0.id == id }) else { return }
        DispatchQueue.main.async { spoken = index > 0 ? .up(id) : .down(id) }
    }

    /// Escape puts a lifted point back, and gives the point its own buttons.
    private func escape(_ id: String) -> Bool {
        if drag?.isLifted == true { drag = nil } else if stepped == id { stepped = nil } else { return false }
        return true
    }

    private func touched(_ touch: KozmosRouteTouch, _ point: KozmosRoutePoint, _ index: Int) {
        switch touch {
        case .began(let y):
            stepped = nil
            focus = .grip(point.id)
            let known = points.compactMap { heights[$0.id] }
            guard known.count == points.count else { return }
            drag = KozmosRouteDrag(id: point.id, from: index, heights: known, start: y)
        case .moved(let y):
            guard let held = drag, held.id == point.id else { return }
            let next = held.moved(to: y)
            guard next != held else { return }
            withAnimation(reduceMotion || next.to == held.to ? nil : KozmosMotion.semanticsMotionEasingStandard.animation(duration: 0.2)) { drag = next }
        case .lifted:
            guard let held = drag, held.id == point.id else { return }
            // The row's new place and its old look go in one frame.
            drag = nil
            if !held.isLifted { show(point.id) } else if held.to != held.from { move(point.id, from: held.from, to: held.to) }
        case .taken:
            drag = nil
        }
    }

    // MARK: Where the focus goes back to

    /// To the point whose field it was in; the point gone, to the one in its
    /// place, or to Add.
    private func settle(_ now: Held) {
        guard let back, !now.order.contains(where: { $0 == now.editing }) else { return }
        self.back = nil
        let at = now.order.firstIndex(of: back.id) ?? back.index
        let spot: Spot = now.order.indices.contains(at) ? .place(now.order[at]) : .add
        DispatchQueue.main.async {
            spoken = spot
            focus = spot
        }
    }
}

/// Move up or Move down, for a point.
struct KozmosRouteStep: Identifiable {
    let by: Int
    let label: String
    let act: () -> Void
    var id: Int { by }
}

/// VoiceOver's actions of a point's row, Move up offered first.
private struct KozmosRouteMoves: ViewModifier {
    let steps: [KozmosRouteStep]

    func body(content: Content) -> some View {
        content.accessibilityActions {
            ForEach(steps.reversed()) { step in Button(step.label, action: step.act) }
        }
    }
}

private struct KozmosRouteSpot: ViewModifier {
    let spoken: AccessibilityFocusState<KozmosRoutePointFields.Spot?>.Binding
    let spot: KozmosRoutePointFields.Spot
    let isOn: Bool

    @ViewBuilder func body(content: Content) -> some View {
        if isOn { content.accessibilityFocused(spoken, equals: spot) } else { content }
    }
}

private struct KozmosRouteRowHeights: PreferenceKey {
    static var defaultValue: [String: CGFloat] = [:]
    static func reduce(value: inout [String: CGFloat], nextValue: () -> [String: CGFloat]) { value.merge(nextValue()) { $1 } }
}

// MARK: The marks

/// The marks' column, 24 wide, and no wider than twice that.
struct KozmosRouteColumn: ViewModifier {
    @ScaledMetric(relativeTo: .body) private var rem: CGFloat = 16

    func body(content: Content) -> some View { content.frame(width: 24 * min(rem / 16, 2)) }
}

/// The start's circle, 14 in the theme's colour; a stop's, 12 and grey; and
/// the end's pin, 20. They grow with the words, to twice that.
struct KozmosRouteMark: View {
    let index: Int
    let count: Int
    @ScaledMetric(relativeTo: .body) private var rem: CGFloat = 16

    var body: some View {
        Group {
            if index > 0, index == count - 1 {
                KozmosPartMark("marker-pin-01", size: 20, growsWith: .body, upTo: 40)
                    .foregroundColor(KozmosColors.primitivesColorsTheme600)
            } else {
                let side = ((index == 0 ? 14 : 12) * min(rem / 16, 2)).rounded()
                Circle()
                    .strokeBorder(index == 0 ? KozmosColors.primitivesColorsTheme600 : KozmosColors.primitivesColorsForeground400, lineWidth: 3)
                    .frame(width: side, height: side)
            }
        }
        .modifier(KozmosRouteColumn())
        .accessibilityHidden(true)
    }
}

/// The line from a mark to the next, in halves that meet between two rows,
/// each 16 from the middle of its mark. A row has its own, and takes them with
/// it when it is moved.
private struct KozmosRouteLine: View {
    let index: Int
    let count: Int
    let isLifted: Bool
    @ScaledMetric(relativeTo: .body) private var rem: CGFloat = 16

    var body: some View {
        // Past the row's edge: lifted, no further than its surface.
        let past: CGFloat = isLifted ? -4 : -6
        VStack(spacing: 0) {
            half(index > 0).padding(.top, past)
            Color.clear.frame(height: 32 * min(rem / 16, 2))
            half(index < count - 1).padding(.bottom, past)
        }
        .modifier(KozmosRouteColumn())
        .accessibilityHidden(true)
    }

    private func half(_ isDrawn: Bool) -> some View {
        Capsule()
            .fill(isDrawn ? KozmosColors.semanticsBorderSubtle : Color.clear)
            .frame(width: 2)
            .frame(maxHeight: .infinity)
    }
}

// MARK: The fields

/// A point's field: 56 at least, its words and its buttons on one line, or the
/// buttons under them where large text leaves no room.
struct KozmosRouteField<Content: View>: View {
    static var shape: RoundedRectangle { RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous) }

    @ScaledMetric(relativeTo: .body) private var rem: CGFloat = 16
    @ViewBuilder let content: () -> Content

    var body: some View {
        KozmosRouteWrap(basis: 6 * rem, fills: true, least: 54) { content() }
            .padding(1)
            .background(Self.shape.fill(KozmosColors.primitivesColorsBackground0))
            .overlay(Self.shape.strokeBorder(KozmosColors.semanticsBorderInput, lineWidth: 1).allowsHitTesting(false))
    }
}

/// What grows and, beside it, what does not: under it, at the end, where the
/// first would have less than `basis`.
struct KozmosRouteWrap: Layout {
    let basis: CGFloat
    var gap: CGFloat = 0
    /// The first as tall as the line.
    var fills = false
    var least: CGFloat = 0

    private struct Plan { var width: CGFloat; var first: CGSize; var second: CGSize; var isOneLine: Bool; var height: CGFloat }

    private func plan(_ proposed: CGFloat?, _ subviews: Subviews) -> Plan {
        guard let first = subviews.first else { return Plan(width: 0, first: .zero, second: .zero, isOneLine: true, height: least) }
        let second = subviews.count > 1 ? subviews[1].sizeThatFits(.unspecified) : .zero
        let beside = subviews.count > 1 ? second.width + gap : 0
        let width = proposed.flatMap { $0.isFinite ? $0 : nil } ?? first.sizeThatFits(.unspecified).width + beside
        let isOneLine = beside == 0 || basis + beside <= width
        let room = max(0, isOneLine ? width - beside : width)
        let size = CGSize(width: room, height: first.sizeThatFits(ProposedViewSize(width: room, height: nil)).height)
        return Plan(width: width, first: size, second: second, isOneLine: isOneLine,
                    height: max(least, isOneLine ? max(size.height, second.height) : size.height + gap + second.height))
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let plan = plan(proposal.width, subviews)
        return CGSize(width: plan.width, height: plan.height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let plan = plan(bounds.width, subviews)
        guard let first = subviews.first else { return }
        let line = plan.isOneLine ? bounds.height : plan.first.height
        let height = fills ? line : plan.first.height
        first.place(at: CGPoint(x: bounds.minX, y: bounds.minY + (line - height) / 2), proposal: ProposedViewSize(width: plan.first.width, height: height))
        guard subviews.count > 1 else { return }
        let y = plan.isOneLine ? bounds.midY - plan.second.height / 2 : bounds.minY + plan.first.height + gap
        subviews[1].place(at: CGPoint(x: bounds.maxX - plan.second.width, y: y), proposal: ProposedViewSize(plan.second))
    }
}
