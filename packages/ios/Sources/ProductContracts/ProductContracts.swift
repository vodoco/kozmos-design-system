import Foundation

public enum KozmosInstructionPartRole: String, Sendable, Hashable, Codable {
    case secondary
}

/// Ordered localized words, including their own whitespace/punctuation.
public struct KozmosInstructionPart: Sendable, Hashable, Codable {
    public let text: String
    public let role: KozmosInstructionPartRole?
    /// BCP 47 speech language; nil inherits the surrounding language.
    public let lang: String?

    public init(text: String, role: KozmosInstructionPartRole? = nil, lang: String? = nil) {
        self.text = text
        self.role = role
        self.lang = lang
    }
}

/// Platform-neutral, already-localized presentation models.
///
/// These mirror the TypeScript contracts in `@kozmos-ds/product-contracts` so that
/// React, SwiftUI, and Compose Product / SDK components describe the same shape.
///
/// API and map-SDK objects must be adapted into these contracts outside UI
/// components. Human-readable labels are included alongside machine values so
/// each platform renders the same meaning without embedding English formatters.

/// Whether a place is open, and how close that is to changing.
///
/// openingSoon and closingSoon are their own states rather than a flag on the
/// other two: a visitor reads "closing soon" as a reason to hurry, and drawing
/// it as plain "open" is the difference between arriving and arriving too late.
/// Where the boundary sits is the product's, not this contract's.
public enum KozmosPOIAvailability: String, Sendable, Hashable, CaseIterable, Codable {
    case open
    case openingSoon
    case closingSoon
    case closed
    case unknown
}

/// Whether a place can take a visitor now, as a live feed reports it: a
/// room's occupancy, a desk's booking (decision 241, GAP-348).
///
/// Kept apart from ``KozmosPOIAvailability``, which is opening hours: a
/// meeting room can be open and busy. `unknown` is a feed with no answer for
/// this place, not a place with no feed, which has no live status at all.
/// Mirrors `LiveStatusState` on the web and Compose.
public enum KozmosLiveStatusState: String, Sendable, Hashable, CaseIterable, Codable {
    case available
    case busy
    case unknown
}

/// The tone a live status is drawn in, one of the tones a details summary
/// fact already takes. A status's ``KozmosLiveStatusPresentation/tone`` says
/// which. Mirrors `LiveStatusTone` on the web and Compose.
public enum KozmosLiveStatusTone: String, Sendable, Hashable, CaseIterable, Codable {
    case success
    case danger
    case warning
    case neutral
}

/// A place's live status, as a result card and `KozmosRouteSummary`'s
/// destination draw it (decision 241, GAP-348): its state, its words, and
/// when it is out of date, the time it was last true. The details card does
/// not read it; a product shows it there as a summary fact in its tone.
///
/// Drawn in words with its emotion: Available in success, Busy in danger,
/// Status unknown in warning, and out of date in neutral grey with its time,
/// "Busy · As of 09:36". The words are always drawn, so the colour is never
/// the only signal. Once a status has expired the product clears it, on the
/// result and on its place alike: a result card draws the result's status
/// or, without one, its place's. Mirrors `LiveStatusPresentation` on the web
/// and Compose.
public struct KozmosLiveStatusPresentation: Sendable, Hashable, Codable {
    public let state: KozmosLiveStatusState
    /// Already localized: "Available", "Busy", "Status unknown". What is
    /// drawn and what VoiceOver says. Empty, nothing is drawn.
    public let label: String
    /// Set only when the status is out of date, already localized with its
    /// time: "As of 09:36". The status is then drawn in neutral grey, this
    /// after its label, and said with it. Nil or empty, the status is current.
    public let staleLabel: String?

    public init(state: KozmosLiveStatusState, label: String, staleLabel: String? = nil) {
        self.state = state
        self.label = label
        self.staleLabel = staleLabel
    }

    /// Whether the status is out of date: it carries a stale time.
    public var isStale: Bool { !(staleLabel ?? "").isEmpty }

    /// The tone it is drawn in (decision 241), the web's `liveStatusTone`:
    /// neutral when out of date, else success for available, danger for busy
    /// and warning for unknown. The same colours on every platform.
    public var tone: KozmosLiveStatusTone {
        if isStale { return .neutral }
        switch state {
        case .available: return .success
        case .busy: return .danger
        case .unknown: return .warning
        }
    }

    /// What is drawn and said: the label, and out of date its time after it,
    /// "Busy · As of 09:36". Nil when the label is empty, and then nothing is
    /// drawn.
    public var text: String? {
        guard !label.isEmpty else { return nil }
        guard let staleLabel, !staleLabel.isEmpty else { return label }
        return label + " · " + staleLabel
    }
}

public enum KozmosPOIAccessRestrictions: String, Sendable, Hashable, CaseIterable, Codable {
    /// The POI is known to have no access restrictions.
    ///
    /// Reference this case fully qualified — `KozmosPOIAccessRestrictions.none` —
    /// wherever the value is optional, so it is never confused with `Optional.none`.
    case none
    case present
    case unknown
}

public enum KozmosPOIAction: String, Sendable, Hashable, CaseIterable, Codable {
    case navigate
    case favourite
    case bookmark
    case share
    case order
}

/// What a RESULT may offer: everything a POI offers, plus opening its own details.
///
/// Kept apart from ``KozmosPOIAction`` rather than folded into it, mirroring
/// the web contract. A detail panel cannot offer to open itself, and widening
/// the shared list would make every consumer handle a case that never arrives.
public enum KozmosPOIResultAction: String, Sendable, Hashable, CaseIterable, Codable {
    case navigate
    case favourite
    case bookmark
    case share
    case order
    case details
}

/// A short, already-localized tab above a result: "Alternative", "Similar",
/// "Step-free", in German "Barrierefrei". One or two words, never a phrase: it
/// is a label in a card's corner, and a longer one wraps there.
///
/// Deliberately not how ``KozmosPOIResultPresentation/featured`` is expressed.
/// Featured is a property of the POI in the CMS and is read by more than this
/// card - the map marker draws a featured POI with its logo - so it stays a
/// boolean with meaning, and this stays a label with none.
public struct KozmosPOIResultBadgePresentation: Sendable, Hashable, Codable {
    /// Already localized, one or two words in every language; it sits in a 24pt tab.
    public let label: String

    public init(label: String) {
        self.label = label
    }
}

/// An action the product defines itself, beside the ones Kozmos names
/// (GAP-028, GAP-130): "Reserve a table", "Book", "Get live directions in
/// Pointr Express". Kozmos draws it with the words and the icon it is given
/// and says which was pressed by its `id`; what it does is the product's.
///
/// `KozmosPOIResultCard` draws a result's `hostActions` after its `actions`,
/// on the selected result, and `KozmosPOIDetailPanel` draws
/// `details.hostActions` after the supplementary actions, in the same strip:
/// each in the order given, as an outlined button. Mirrors
/// `POIHostActionPresentation` on the web and Compose.
public struct KozmosPOIHostActionPresentation: Sendable, Hashable, Identifiable, Codable {
    /// The product's own name for the action, unique among the card's host
    /// actions: "reserve", "open-in-app". Handed back when it is pressed and
    /// reported as `hostActionId` in analytics; never shown or announced.
    public let id: String
    /// Already localized: the button's words, and what VoiceOver says.
    public let label: String
    /// A Kozmos icon by its registry name, drawn before the label and hidden
    /// from VoiceOver. A name Kozmos does not know draws no icon, never a
    /// stand-in: the label is the action.
    public let iconName: String?
    /// Drawn, but it cannot be pressed.
    public let disabled: Bool

    public init(id: String, label: String, iconName: String? = nil, disabled: Bool = false) {
        self.id = id
        self.label = label
        self.iconName = iconName
        self.disabled = disabled
    }

    private enum CodingKeys: String, CodingKey { case id, label, iconName, disabled }

    /// JSON may leave `iconName` and `disabled` out, as a Swift caller may.
    public init(from decoder: Decoder) throws {
        let values = try decoder.container(keyedBy: CodingKeys.self)
        id = try values.decode(String.self, forKey: .id)
        label = try values.decode(String.self, forKey: .label)
        iconName = try values.decodeIfPresent(String.self, forKey: .iconName)
        disabled = try values.decodeIfPresent(Bool.self, forKey: .disabled) ?? false
    }
}

/// What a result card offers on the selected result, in the order given.
public struct KozmosPOIResultActionPresentation: Sendable, Hashable, Identifiable, Codable {
    public var id: String { action.rawValue + "-" + label }
    public let action: KozmosPOIResultAction
    /// Already localized.
    public let label: String
    /// Drawn first and filled. Exactly one action should carry it.
    public let primary: Bool
    public let disabled: Bool

    public init(
        action: KozmosPOIResultAction,
        label: String,
        primary: Bool = false,
        disabled: Bool = false
    ) {
        self.action = action
        self.label = label
        self.primary = primary
        self.disabled = disabled
    }
}

public struct KozmosPOIMediaPresentation: Sendable, Hashable, Identifiable, Codable {
    public let id: String
    public let src: String
    public let alt: String

    public init(id: String, src: String, alt: String) {
        self.id = id
        self.src = src
        self.alt = alt
    }
}

/// What sort of attribute a chip is.
///
/// Access restrictions, dietary, accessibility and services are four meanings
/// and one shape - a short localized label with an optional icon - so they
/// share one list rather than gaining three more. The kind is what lets a card
/// order them, tone them, or show only some.
public enum KozmosPOIAttributeKind: String, Sendable, Hashable, CaseIterable, Codable {
    case service
    case dietary
    case accessibility
    case restriction
}

public struct KozmosPOIServicePresentation: Sendable, Hashable, Identifiable, Codable {
    public let id: String
    public let label: String
    public let iconName: String?
    /// Optional decorative asset; the label stays visible.
    public let iconUrl: String?
    /// Use the asset alpha as a current-colour mask (monochrome assets only).
    public let iconMonochrome: Bool
    /// Defaults to a plain service when absent.
    public let kind: KozmosPOIAttributeKind?

    public init(
        id: String,
        label: String,
        iconName: String? = nil,
        iconUrl: String? = nil,
        iconMonochrome: Bool = false,
        kind: KozmosPOIAttributeKind? = nil
    ) {
        self.id = id
        self.label = label
        self.iconName = iconName
        self.iconUrl = iconUrl
        self.iconMonochrome = iconMonochrome
        self.kind = kind
    }
}

public struct KozmosPOILogoPresentation: Sendable, Hashable, Codable {
    public let src: String
    public let alt: String

    public init(src: String, alt: String) {
        self.src = src
        self.alt = alt
    }
}

public struct KozmosPOIPresentation: Sendable, Hashable, Identifiable, Codable {
    public let id: String
    public let name: String
    public let categoryId: String?
    public let categoryLabel: String?
    /// Optional: a venue need not have levels.
    ///
    /// Story 15's edge case is a single-storey venue, where every result
    /// sitting on "Ground Floor" is noise rather than information. A product
    /// with levels supplies these exactly as before; one without omits them,
    /// and the card draws what is left rather than a floor nobody has.
    public let floorId: String?
    public let floorLabel: String?
    public let buildingId: String?
    public let buildingLabel: String?
    public let logo: KozmosPOILogoPresentation?
    public let media: [KozmosPOIMediaPresentation]
    public let availability: KozmosPOIAvailability?
    public let availabilityLabel: String?
    /// The place's live status, apart from its opening hours (decision 241):
    /// one value that serves the place everywhere. A result card draws it
    /// when its result carries none. `KozmosPOIDetailPanel` does not read it:
    /// a summary fact with the status's `tone` draws it there.
    public let liveStatus: KozmosLiveStatusPresentation?
    public let description: String?
    public let accessRestrictions: KozmosPOIAccessRestrictions?
    public let accessRestrictionsLabel: String?
    public let services: [KozmosPOIServicePresentation]?
    public let actions: [KozmosPOIAction]

    public init(
        id: String,
        name: String,
        categoryId: String? = nil,
        categoryLabel: String? = nil,
        floorId: String? = nil,
        floorLabel: String? = nil,
        buildingId: String? = nil,
        buildingLabel: String? = nil,
        logo: KozmosPOILogoPresentation? = nil,
        media: [KozmosPOIMediaPresentation] = [],
        availability: KozmosPOIAvailability? = nil,
        availabilityLabel: String? = nil,
        description: String? = nil,
        accessRestrictions: KozmosPOIAccessRestrictions? = nil,
        accessRestrictionsLabel: String? = nil,
        services: [KozmosPOIServicePresentation]? = nil,
        actions: [KozmosPOIAction] = [],
        liveStatus: KozmosLiveStatusPresentation? = nil
    ) {
        self.id = id
        self.name = name
        self.categoryId = categoryId
        self.categoryLabel = categoryLabel
        self.floorId = floorId
        self.floorLabel = floorLabel
        self.buildingId = buildingId
        self.buildingLabel = buildingLabel
        self.logo = logo
        self.media = media
        self.availability = availability
        self.availabilityLabel = availabilityLabel
        self.liveStatus = liveStatus
        self.description = description
        self.accessRestrictions = accessRestrictions
        self.accessRestrictionsLabel = accessRestrictionsLabel
        self.services = services
        self.actions = actions
    }

    /// Floor and building joined the same way every platform renders it.
    public var locationLabel: String {
        [floorLabel, buildingLabel]
            .compactMap { $0 }
            .filter { !$0.isEmpty }
            .joined(separator: " · ")
    }

    /// Single-character fallback used when no logo artwork is supplied.
    public var logoFallbackInitial: String {
        name.prefix(1).uppercased()
    }
}

public struct KozmosTravelEstimatePresentation: Sendable, Hashable, Codable {
    public let durationSeconds: Double
    /// The exact time, already localized: "3 min". The details card shows it.
    public let durationLabel: String
    public let distanceMetres: Double?
    public let distanceLabel: String?
    public let mode: String?
    public let modeLabel: String?
    /// Set when a result list shows this walk as a band rather than the exact
    /// minutes (decision 50): `KozmosTravelTimeBand(durationSeconds:)` gives it.
    ///
    /// `KozmosPOIResultCard` then draws the band's words, and Nearby in the
    /// success colour. `KozmosPOIDetailPanel` ignores it and keeps
    /// `durationLabel`, the exact minutes, so one estimate serves the list and
    /// the details card alike. Nil, a result shows `durationLabel`, as before.
    public let band: KozmosTravelTimeBand?
    /// What the time includes besides the walk itself, in the order to say
    /// it (GAP-047): "Includes security (about 8 min)" on an after-security
    /// board, where a walk crosses the security queue.
    ///
    /// `KozmosPOIResultCard` draws each part's `label` under the travel time,
    /// and `KozmosPOIDetailPanel` under its action strip when Navigate carries
    /// the estimate: one line, `breakdownLabel`, in the card's secondary text.
    /// Each card says it with the time, after it. The product chooses which
    /// parts to list and words each one; a part with an empty label is not
    /// drawn. Nil or empty, nothing is drawn, as before. Mirrors
    /// `TravelEstimatePresentation.breakdown` on the web and Compose.
    public let breakdown: [KozmosTravelEstimatePartPresentation]?

    public init(
        durationSeconds: Double,
        durationLabel: String,
        distanceMetres: Double? = nil,
        distanceLabel: String? = nil,
        mode: String? = nil,
        modeLabel: String? = nil,
        band: KozmosTravelTimeBand? = nil,
        breakdown: [KozmosTravelEstimatePartPresentation]? = nil
    ) {
        self.durationSeconds = durationSeconds
        self.durationLabel = durationLabel
        self.distanceMetres = distanceMetres
        self.distanceLabel = distanceLabel
        self.mode = mode
        self.modeLabel = modeLabel
        self.band = band
        self.breakdown = breakdown
    }

    /// The breakdown as the cards draw and say it: each part's label, in
    /// order, joined by " · ", leaving out empty ones. Nil when no part has
    /// words. The rule React's cards draw by.
    public var breakdownLabel: String? {
        let labels = (breakdown ?? []).map(\.label).filter { !$0.isEmpty }
        return labels.isEmpty ? nil : labels.joined(separator: " · ")
    }
}

/// What one part of a travel time is (GAP-047). `other` is a part Kozmos has
/// no name for, a shuttle or a check-in queue: its label says what it is.
/// Mirrors `TravelEstimatePartKind` on the web and Compose.
public enum KozmosTravelEstimatePartKind: String, Sendable, Hashable, CaseIterable, Codable {
    case walking
    case securityQueue
    case liftWait
    case other
}

/// One part of a travel time: the walk, a security queue, a lift wait.
/// Mirrors `TravelEstimatePartPresentation` on the web and Compose.
public struct KozmosTravelEstimatePartPresentation: Sendable, Hashable, Codable {
    public let kind: KozmosTravelEstimatePartKind
    /// How long this part takes, in seconds, as the estimate's own time.
    public let durationSeconds: Double
    /// Already localized, with the time in it: "Includes security (about
    /// 8 min)". What the card draws and VoiceOver says.
    public let label: String

    public init(kind: KozmosTravelEstimatePartKind, durationSeconds: Double, label: String) {
        self.kind = kind
        self.durationSeconds = durationSeconds
        self.label = label
    }
}

/// A walk as a result list shows it (decision 50): a band, not the exact
/// minutes. Nearby is under a minute; then 1–2, 2–5 and 5–10 minutes, and
/// more than 10.
///
/// The product passes the walking time it already has and Kozmos's rule,
/// `init(durationSeconds:)`, turns it into one of these, so every product
/// draws the edges in the same place. The words are the card's, and
/// translatable. Mirrors `TravelTimeBand` on the web and
/// `KozmosTravelTimeBand` on Compose.
public enum KozmosTravelTimeBand: String, Sendable, Hashable, CaseIterable, Codable {
    case nearby
    case oneToTwoMinutes
    case twoToFiveMinutes
    case fiveToTenMinutes
    case moreThanTenMinutes
}

/// The colour a band is drawn in: Nearby in the success colour, the others
/// in the card's normal text colour. A band's `tone` says which.
public enum KozmosTravelTimeTone: String, Sendable, Hashable, CaseIterable, Codable {
    case success
    case neutral
}

extension KozmosTravelTimeBand {
    /// The band a walk falls in, from its length in seconds: Kozmos's rule
    /// (decision 50), the web's `travelTimeBand`.
    ///
    /// Nearby is under a minute. Every band after it keeps its upper edge, so
    /// a place exactly 2, 5 or 10 minutes away reads "1–2 min", "2–5 min" or
    /// "5–10 min", and one a second further reads the next band. Past the
    /// first minute that is the walk rounded up to whole minutes: 1 or 2, 3
    /// to 5, 6 to 10, then 11 and more. No walk falls in two bands; a length
    /// below zero, or one that is not finite, falls in none (nil), and a card
    /// given no band shows the exact minutes. Tested against the table the web
    /// and Compose read, packages/product-contracts/tests/travel-time-bands.txt.
    public init?(durationSeconds: Double) {
        guard durationSeconds.isFinite, durationSeconds >= 0 else { return nil }
        if durationSeconds < 60 {
            self = .nearby
        } else if durationSeconds <= 120 {
            self = .oneToTwoMinutes
        } else if durationSeconds <= 300 {
            self = .twoToFiveMinutes
        } else if durationSeconds <= 600 {
            self = .fiveToTenMinutes
        } else {
            self = .moreThanTenMinutes
        }
    }

    /// The tone this band is drawn in: Nearby's is success, every other neutral.
    public var tone: KozmosTravelTimeTone {
        self == .nearby ? .success : .neutral
    }
}

/// Why a result is in the list.
///
/// So the further lists MAP-474 shows under their own headings come from data
/// rather than from the order a product happened to build. Absent means exact.
public enum KozmosPOIResultMatch: String, Sendable, Hashable, CaseIterable, Codable {
    case exact
    case alternative
    case unconfirmed
}

/// Why a search came back empty.
///
/// An empty list is not one situation, and "nothing found" leaves the visitor
/// to guess what to undo.
public enum KozmosSearchEmptyKind: String, Sendable, Hashable, CaseIterable, Codable {
    /// The query matched nothing anywhere in the venue.
    case noMatch
    /// Matches exist, but every one was excluded by a filter.
    case filteredOut
    /// The venue has no data for this at all - a category nobody has mapped.
    case unavailable
}

public struct KozmosPOIResultPresentation: Sendable, Hashable {
    public let poiId: String
    /// The result's number, counted from 1: the number its map marker shows,
    /// so the row and its pin share one number. A numbered list
    /// (`KozmosPOIResultList`'s `numbered`) draws it in the result's tab, and
    /// analytics reports it as the result's position. Kozmos draws and
    /// reports it as given and never renumbers, so number the results the way
    /// the map numbers their pins. With numbering enabled, SDK presentation
    /// keeps the number alongside Featured or badge labels, including grouped
    /// rows. Only explicit legacy presentation hides a Featured number and
    /// lets a number replace a badge. Marker sprites and logos are host-owned;
    /// a logo does not suppress the SDK card's supplied number.
    public let resultIndex: Int
    public let selected: Bool
    public let featured: Bool
    /// Optional for the same reason as `KozmosPOIPresentation.floorId`:
    /// no levels, no floor.
    public let floorId: String?
    public let travelEstimate: KozmosTravelEstimatePresentation?
    public let available: Bool?
    public let unavailableReason: String?
    /// The place's live status (decision 241, GAP-348), drawn in words with
    /// its emotion under the place's opening hours, and said with the result.
    /// Nil, the card draws `poi.liveStatus` if the place carries one, so a
    /// product may set it on either; this wins when both are set.
    public let liveStatus: KozmosLiveStatusPresentation?
    /// A quiet tab: why this result is in this list. Ignored when `featured`.
    /// SDK presentation keeps it beside the supplied number when numbering
    /// is enabled; only legacy presentation replaces it with a number.
    public let badge: KozmosPOIResultBadgePresentation?
    /// Whether this result answers the query exactly, stands in for one that
    /// would, or has not been confirmed. Absent means exact.
    public let match: KozmosPOIResultMatch?
    /// The unit or suite, where a venue has them: "Unit 214", "Suite 3B".
    /// Separate from `floorLabel` because a visitor is told both.
    public let unitLabel: String?
    /// BCP 47 tag for the language `poi.name` is authored in, when it differs
    /// from the interface language. MAP-474 Story 2 requires an authored name
    /// to be shown exactly as authored, and VoiceOver needs the tag to say it
    /// correctly.
    public let nameLanguage: String?
    /// A short generated line about this result: why it answers the query, or
    /// what marks it out from the results around it. One sentence, not a
    /// description — POIDetailPanel owns the long form. Written by the model
    /// in the query's language, which may not be the interface language: say
    /// which in `summaryLanguage`.
    ///
    /// Optional because most results do not have one. A card that is given
    /// nothing draws nothing.
    public let summary: String?
    /// Revealed when the result is selected. The product decides what a POI
    /// offers - a restaurant may book where a shop does not - so the card draws
    /// what it is given and never assumes a fixed pair.
    public let actions: [KozmosPOIResultActionPresentation]
    /// Explicit host evidence that the requested staff language is not listed.
    /// nil is unknown; false hides the note, not a guarantee of staff availability.
    /// Independent of query match, authored-name language and device/UI locale.
    public let languageNotListed: Bool?
    /// BCP 47 tag for the language `summary` is written in, when it differs
    /// from the interface language: a visitor who asks in Spanish on an
    /// English device reads a Spanish summary among English labels (MAP-474
    /// US2-EC1). VoiceOver needs the tag to say it in a Spanish voice (WCAG
    /// 3.1.2). Leave it out when the summary is in the interface language.
    public let summaryLanguage: String?
    /// The product's own actions, with their own words and icons, drawn
    /// after `actions` in the same row and revealed with them (GAP-028):
    /// "Reserve a table" on a restaurant. A press reaches the card's
    /// `onHostAction` with the action's `id`.
    public let hostActions: [KozmosPOIHostActionPresentation]

    public init(
        poiId: String,
        resultIndex: Int,
        selected: Bool = false,
        featured: Bool = false,
        floorId: String? = nil,
        travelEstimate: KozmosTravelEstimatePresentation? = nil,
        available: Bool? = nil,
        unavailableReason: String? = nil,
        badge: KozmosPOIResultBadgePresentation? = nil,
        match: KozmosPOIResultMatch? = nil,
        unitLabel: String? = nil,
        nameLanguage: String? = nil,
        summary: String? = nil,
        actions: [KozmosPOIResultActionPresentation] = [],
        languageNotListed: Bool? = nil,
        summaryLanguage: String? = nil,
        hostActions: [KozmosPOIHostActionPresentation] = [],
        liveStatus: KozmosLiveStatusPresentation? = nil
    ) {
        self.poiId = poiId
        self.resultIndex = resultIndex
        self.selected = selected
        self.featured = featured
        self.floorId = floorId
        self.travelEstimate = travelEstimate
        self.available = available
        self.unavailableReason = unavailableReason
        self.badge = badge
        self.match = match
        self.unitLabel = unitLabel
        self.nameLanguage = nameLanguage
        self.summary = summary
        self.actions = actions
        self.languageNotListed = languageNotListed
        self.summaryLanguage = summaryLanguage
        self.hostActions = hostActions
        self.liveStatus = liveStatus
    }

    /// Mirrors the web rule: only an explicit `false` marks a result unavailable.
    public var isAvailable: Bool {
        available != false
    }

    /// Returns a copy with `selected` driven by the single canonical selection ID.
    public func selecting(_ selectedPoiId: String?) -> KozmosPOIResultPresentation {
        guard let selectedPoiId else { return self }
        return KozmosPOIResultPresentation(
            poiId: poiId,
            resultIndex: resultIndex,
            selected: selectedPoiId == poiId,
            featured: featured,
            floorId: floorId,
            travelEstimate: travelEstimate,
            available: available,
            unavailableReason: unavailableReason,
            // Every stored property must be carried. Swift rebuilds the struct
            // by hand here rather than copying it, so a new field that is not
            // listed is silently dropped on every selection change -- which is
            // exactly what badge and actions did until a test asked.
            badge: badge,
            match: match,
            unitLabel: unitLabel,
            nameLanguage: nameLanguage,
            summary: summary,
            actions: actions,
            languageNotListed: languageNotListed,
            summaryLanguage: summaryLanguage,
            hostActions: hostActions,
            liveStatus: liveStatus
        )
    }
}

public struct KozmosFloorPresentation: Sendable, Hashable, Identifiable {
    public let id: String
    public let label: String
    public let shortLabel: String
    public let disabled: Bool
    /// How many results sit on this level. Drawn as a small marker on the
    /// floor's button, so a visitor can see that the answer is upstairs
    /// without changing level to find out.
    ///
    /// `nil` means unknown, which is not the same as zero: a selector given
    /// no counts marks nothing, rather than marking every level as empty.
    public let resultCount: Int?

    public init(
        id: String,
        label: String,
        shortLabel: String,
        disabled: Bool = false,
        resultCount: Int? = nil
    ) {
        self.id = id
        self.label = label
        self.shortLabel = shortLabel
        self.disabled = disabled
        self.resultCount = resultCount
    }
}

/// A building as the map reports it, for a product to draw: its name, and
/// its levels for `KozmosFloorSelector` (GAP-175).
///
/// The live Pointr map reports the building it shows and the site it is in;
/// a product names the building, offers the site's other buildings, and hands
/// `floors` to the floor selector as they are. Mirrors `BuildingPresentation`
/// on the web and `KozmosBuildingPresentation` on Compose.
public struct KozmosBuildingPresentation: Sendable, Hashable, Identifiable {
    /// The building's id, as the venue's data names it.
    public let id: String
    /// Already localized, as the venue titles it: "Terminal 2". Empty when
    /// the building has no title, for the product to name it or leave it
    /// unnamed.
    public let label: String
    /// The id of the site the building is in: its `KozmosSitePresentation.id`,
    /// which every building in a site's `buildings` carries. Empty when the
    /// venue's data names no site for a building reported on its own.
    public let siteId: String
    /// The building's levels, top floor first (decision 38), each once: the
    /// floors the floor selector takes, in the order it draws them.
    public let floors: [KozmosFloorPresentation]
    /// The level a product starts on, by its `id` in `floors`: Pointr's
    /// default level for the building, when the venue's data marks one
    /// (decision 141). `nil` when it marks none: start on the ground level
    /// then, which only the product can name (the floor selector's "Which
    /// level to start on").
    public let defaultFloorId: String?

    public init(
        id: String, label: String, siteId: String, floors: [KozmosFloorPresentation],
        defaultFloorId: String? = nil
    ) {
        self.id = id
        self.label = label
        self.siteId = siteId
        self.floors = floors
        self.defaultFloorId = defaultFloorId
    }
}

/// A site as the map reports it: its name and its buildings, for a site
/// switcher or a building list (GAP-175). Mirrors `SitePresentation` on the
/// web and `KozmosSitePresentation` on Compose.
public struct KozmosSitePresentation: Sendable, Hashable, Identifiable {
    /// The site's id, as the venue's data names it.
    public let id: String
    /// Already localized, as the venue titles it. Empty when it has no title.
    public let label: String
    /// The site's buildings, in the order the venue's data gives them.
    public let buildings: [KozmosBuildingPresentation]

    public init(id: String, label: String, buildings: [KozmosBuildingPresentation]) {
        self.id = id
        self.label = label
        self.buildings = buildings
    }
}

public struct KozmosCategoryPresentation: Sendable, Hashable, Identifiable {
    public let id: String
    public let label: String
    public let iconName: String?
    /// The venue's own category artwork, as the taxonomy publishes it.
    ///
    /// A quick-access category carries an `iconUrl` in the taxonomy's
    /// published JSON. That artwork belongs to the venue and is versioned on
    /// Pointr's cadence, not this package's, so it arrives as a URL rather
    /// than a bundled asset - the eight that were bundled went stale the
    /// moment a taxonomy release landed, and were removed.
    public let iconUrl: String?
    public let selected: Bool
    public let disabled: Bool
    public let resultCount: Int?
    public let resultCountLabel: String?

    public init(
        id: String,
        label: String,
        iconName: String? = nil,
        iconUrl: String? = nil,
        selected: Bool = false,
        disabled: Bool = false,
        resultCount: Int? = nil,
        resultCountLabel: String? = nil
    ) {
        self.id = id
        self.label = label
        self.iconName = iconName
        self.iconUrl = iconUrl
        self.selected = selected
        self.disabled = disabled
        self.resultCount = resultCount
        self.resultCountLabel = resultCountLabel
    }
}

/// Semantic manoeuvre. Raw-value initialization returns nil for unknown engine values; never infer a turn.
public enum KozmosDirectionKind: String, Sendable, Hashable, CaseIterable {
    case straight
    case left
    case right
    case destination
    case liftUp = "lift-up"
    case liftDown = "lift-down"
    case escalatorUp = "escalator-up"
    case escalatorDown = "escalator-down"
    case stairsUp = "stairs-up"
    case stairsDown = "stairs-down"
    case levelUp = "level-up"
    case levelDown = "level-down"
    case transition
    case turnBack = "turn-back"
    case walking
    case enter
    case exit
    case rampUp = "ramp-up"
    case rampDown = "ramp-down"
}

public enum KozmosRoutePreference: String, Sendable, Hashable, CaseIterable {
    case quickest
    case stepFree = "step-free"
    case custom
}

public struct KozmosRouteOptionPresentation: Sendable, Hashable, Identifiable {
    public let id: String
    public let label: String
    public let durationSeconds: Double
    public let durationLabel: String
    public let distanceMetres: Double
    public let distanceLabel: String
    public let preference: KozmosRoutePreference
    public let selected: Bool
    public let available: Bool
    public let warning: String?

    public init(
        id: String,
        label: String,
        durationSeconds: Double,
        durationLabel: String,
        distanceMetres: Double,
        distanceLabel: String,
        preference: KozmosRoutePreference,
        selected: Bool = false,
        available: Bool = true,
        warning: String? = nil
    ) {
        self.id = id
        self.label = label
        self.durationSeconds = durationSeconds
        self.durationLabel = durationLabel
        self.distanceMetres = distanceMetres
        self.distanceLabel = distanceLabel
        self.preference = preference
        self.selected = selected
        self.available = available
        self.warning = warning
    }
}

public enum KozmosRouteReadiness: String, Sendable, Hashable, CaseIterable {
    case idle
    case calculating
    case ready
    case noRoute = "no-route"
    case error
}

public enum KozmosMapReadiness: String, Sendable, Hashable, CaseIterable {
    case loading
    case ready
    case error
    case offline
    case unsupported
}

/// What the map is doing with the visitor's position, as the location control
/// shows it. `headingPaused` is heading remembered while the map has been moved
/// away from them (decision 45): the SDK's rotational Off. The next press goes
/// straight back to `heading`, which is the product's to do.
public enum KozmosUserLocationState: String, Sendable, Hashable, CaseIterable {
    case off
    case locating
    case following
    case heading
    case headingPaused = "heading-paused"
    case permissionDenied = "permission-denied"
    case stale
    case unavailable
}

public struct KozmosMapCollisionInsets: Sendable, Hashable {
    public let top: Double
    public let right: Double
    public let bottom: Double
    public let left: Double

    public static let zero = KozmosMapCollisionInsets()

    public init(top: Double = 0, right: Double = 0, bottom: Double = 0, left: Double = 0) {
        self.top = top
        self.right = right
        self.bottom = bottom
        self.left = left
    }
}

/// What part of the venue a search was held to.
public enum KozmosSearchScopeKind: String, Sendable, Hashable, CaseIterable, Codable {
    case building
    case area
}

/// The part of the venue a search was held to.
///
/// NH-D: a visitor types "coffee in this terminal" or "coffee after security",
/// and the list is limited to Terminal 2, or to the airside area. One chip says
/// which, and its x searches the whole venue again. Without this the chip was
/// hand-written (GAP-023).
///
/// Mirrors `SearchScopePresentation` on the web and
/// `KozmosSearchScopePresentation` on Compose.
public struct KozmosSearchScopePresentation: Sendable, Hashable {
    public let kind: KozmosSearchScopeKind
    /// The building's or the area's id, as the venue's data names it.
    public let id: String
    /// Already localized: "Terminal 2", "After security". The chip's text.
    public let label: String
    /// The query without the words that set the scope - "coffee" for "coffee
    /// in this terminal" - for the chip's x to search the whole venue with.
    /// Nil when nothing in the query set the scope, as when the host app
    /// chose it.
    public let queryWithoutScope: String?

    public init(
        kind: KozmosSearchScopeKind,
        id: String,
        label: String,
        queryWithoutScope: String? = nil
    ) {
        self.kind = kind
        self.id = id
        self.label = label
        self.queryWithoutScope = queryWithoutScope
    }
}

/// A search's results and what to say when there are none.
///
/// Mirrors `SearchResponsePresentation` on the web and
/// `KozmosSearchResponsePresentation` on Compose.
public struct KozmosSearchResponsePresentation: Sendable, Hashable {
    public let results: [KozmosPOIResultPresentation]
    /// Present only when `results` is empty.
    public let emptyKind: KozmosSearchEmptyKind?
    /// The filter that emptied the list, already localized - "HQ Building",
    /// "Gluten-free". Story 15 AC6: name what to undo.
    public let emptiedBy: String?
    /// Set when results were found in a language other than the one asked for,
    /// carrying the BCP 47 tag actually used. Story 2's unhappy path: a visitor
    /// reading Japanese who gets English names should be told, not left to
    /// wonder.
    public let languageFallback: String?
    /// The part of the venue the results were limited to. Nil means the whole
    /// venue, which is the default (US9-AC1): a scope is something a query or
    /// the host app asked for, never something the list assumes.
    public let appliedScope: KozmosSearchScopePresentation?

    public init(
        results: [KozmosPOIResultPresentation] = [],
        emptyKind: KozmosSearchEmptyKind? = nil,
        emptiedBy: String? = nil,
        languageFallback: String? = nil,
        appliedScope: KozmosSearchScopePresentation? = nil
    ) {
        self.results = results
        self.emptyKind = emptyKind
        self.emptiedBy = emptiedBy
        self.languageFallback = languageFallback
        self.appliedScope = appliedScope
    }
}

/// How far along an assistant turn is, `@kozmos-ds/product-contracts`'
/// `AIMessageStatus`.
///
/// `streaming` exists because MAP-474 Story 10 asks for a first visible
/// response within 2.5s and counts a streamed acknowledgement as one: the turn
/// must be able to say "Looking through this building…" before it has an
/// answer. `timedOut` is the ten-second hard stop from the same story — a
/// thread that simply stops is indistinguishable from one still thinking.
public enum KozmosAIMessageStatus: String, Sendable, Hashable, CaseIterable, Codable {
    case complete
    case streaming
    case timedOut
}

/// Where a spoken conversation with the assistant is (decision 22),
/// `@kozmos-ds/product-contracts`' `AIVoiceState`.
///
/// The product moves it along from its voice model: `connecting` while it
/// reaches the model, `listening` and `speaking` as the turns pass, `idle`
/// when it is over. `unavailable` is voice this product has but cannot start
/// now — the microphone refused, the model out of reach. `error` is a
/// conversation that failed to start or dropped; a press tries again.
public enum KozmosAIVoiceState: String, Sendable, Hashable, CaseIterable, Codable {
    case idle
    case connecting
    case listening
    case speaking
    case unavailable
    case error
}
