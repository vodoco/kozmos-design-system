import XCTest
import SwiftUI
@testable import Kozmos
#if canImport(UIKit)
import UIKit
#elseif canImport(AppKit)
import AppKit
#endif

/// The map's control cluster, decided without rendering.
///
/// These mirror MapControlsGroup.test.tsx. Row 67 gave every control a name the
/// product can translate. Row 77 gave the location control a mark and a
/// pressed state for each mode, and put a step-free toggle in its place while a
/// route is shown (Olcay, 2026-09-27).
final class KozmosMapControlsGroupTests: XCTestCase {
    typealias Group = KozmosMapControlsGroup

    // MARK: - Row 67: the names

    /// Hard-coded English until row 67: a German device announced "Zoom in"
    /// whatever else the product had translated.
    func testEveryControlTakesTheProductsName() {
        let group = Group(
            onZoomIn: {},
            onZoomOut: {},
            onCompassReset: {},
            onMyLocation: {},
            zoomInLabel: "Vergrößern",
            zoomOutLabel: "Verkleinern",
            compassResetLabel: "Nach Norden ausrichten",
            locationLabel: "Mein Standort"
        )

        XCTAssertEqual(group.zoomInLabel, "Vergrößern")
        XCTAssertEqual(group.zoomOutLabel, "Verkleinern")
        XCTAssertEqual(group.compassResetLabel, "Nach Norden ausrichten")
        XCTAssertEqual(group.modeControl?.label, "Mein Standort")
    }

    /// A design system has no locale of its own, so the defaults stay English —
    /// and stay the words they were, so a product that passes none hears
    /// nothing new.
    func testTheNamesDefaultToTheEnglishTheyWere() {
        let group = Group(onMyLocation: {})

        XCTAssertEqual(group.zoomInLabel, "Zoom in")
        XCTAssertEqual(group.zoomOutLabel, "Zoom out")
        XCTAssertEqual(group.compassResetLabel, "Reset bearing")
        XCTAssertEqual(group.modeControl?.label, "Locate me")
    }

    // MARK: - Row 77: the location control

    /// One mark per mode, the revamp's, as React's group draws them (decision
    /// 299): the outline pointer at rest, the solid one in a ring of its tint
    /// while the map follows, the upright one under its arc while the map
    /// turns with the visitor, and the pointer struck through when there is no
    /// position to show.
    func testTheLocationControlDrawsAMarkForEachMode() {
        let expected: [KozmosUserLocationState: Group.ModeControl.Mark] = [
            .off: .named("navigation-pointer-01"),
            .locating: .named("navigation-pointer-01"),
            .stale: .named("navigation-pointer-01"),
            .following: .following,
            .heading: .heading,
            // Decision 45: heading remembered while the map is moved away —
            // the SDK's rotational Off, the upright pointer in outline.
            .headingPaused: .part("NavigationPointer02"),
            .permissionDenied: .part("NavigationPointerOff01"),
            .unavailable: .part("NavigationPointerOff01"),
        ]
        XCTAssertEqual(Set(expected.keys), Set(KozmosUserLocationState.allCases))

        for (state, mark) in expected {
            let control = Group(onMyLocation: {}, locationState: state).modeControl
            XCTAssertEqual(control?.kind, .location, "\(state)")
            XCTAssertEqual(control?.icon, mark, "\(state)")
        }
    }

    /// Every mark a mode names is artwork Kozmos has: a name it does not have
    /// would draw nothing.
    func testEveryMarkIsArtworkKozmosHas() {
        for mark in KozmosUserLocationState.allCases.map(Group.locationMark) + [Group.stepFreeMark] {
            switch mark {
            case .named(let name): XCTAssertNotNil(KozmosIcon.glyph(for: name), name)
            case .part(let component): XCTAssertNotNil(KozmosPointrGlyph.part(component), component)
            case .following, .heading: break
            case .given: XCTFail("the group's own mark is an app's image")
            }
        }
    }

    /// Pressed only while the map follows the visitor. It was pressed whatever
    /// the state until row 77, so a map that was not following at all drew a
    /// control that said it was.
    func testTheLocationControlIsOnOnlyWhileTheMapFollows() {
        for state in KozmosUserLocationState.allCases {
            let control = Group(onMyLocation: {}, locationState: state).modeControl
            XCTAssertEqual(control?.pressed, state == .following || state == .heading, "\(state)")
        }
        // Off unless told otherwise, as React's is.
        XCTAssertEqual(Group(onMyLocation: {}).modeControl?.pressed, false)
    }

    /// The button's spinner says "locating"; no other mode turns.
    func testOnlyLocatingSpins() {
        for state in KozmosUserLocationState.allCases {
            let control = Group(onMyLocation: {}, locationState: state).modeControl
            XCTAssertEqual(control?.isLoading, state == .locating, "\(state)")
        }
    }

    /// A product with its own artwork for a mode passes that mode alone; the
    /// others keep the group's marks.
    func testTheProductCanDrawItsOwnMarkForAMode() {
        let own = Image(systemName: "safari")

        let heading = Group(onMyLocation: {}, locationState: .heading, locationIcons: [.heading: own])
        XCTAssertEqual(heading.modeControl?.icon, .given(own))

        let following = Group(onMyLocation: {}, locationState: .following, locationIcons: [.heading: own])
        XCTAssertEqual(following.modeControl?.icon, .following)
    }

    /// Pressing it still asks the product to locate, and says so in the name
    /// and state the product gave it.
    func testTheLocationControlCarriesItsNameAndStateAndCallsBack() {
        var located = 0
        let control = Group(
            onMyLocation: { located += 1 },
            locationState: .following,
            locationLabel: "Focus",
            locationStateLabel: "On"
        ).modeControl

        XCTAssertEqual(control?.label, "Focus")
        XCTAssertEqual(control?.stateLabel, "On")
        control?.action()
        XCTAssertEqual(located, 1)
    }

    /// How the SDK's control reads: icon-only over the map, "Focus / On" for a
    /// moment when the mode changes. Both are off unless asked for, so a
    /// product that relies on a fixed presentation sees nothing move.
    func testTheLocationControlRevealsAndStacksOnlyWhenAsked() {
        let sdk = Group(onMyLocation: {}, locationRevealOnChange: true, locationLabelPlacement: .stacked).modeControl
        XCTAssertEqual(sdk?.revealOnChange, true)
        XCTAssertEqual(sdk?.labelPlacement, .stacked)

        let plain = Group(onMyLocation: {}).modeControl
        XCTAssertEqual(plain?.revealOnChange, false)
        XCTAssertEqual(plain?.labelPlacement, .inline)
        XCTAssertEqual(plain?.presentation, .iconOnly)
    }

    // MARK: - Decision 40: the SDK's words

    /// With no position the control reads its state alone, on one line — the
    /// SDK's "No Location" — and its name still starts the spoken name.
    func testNoPositionReadsItsStateAlone() {
        for state in KozmosUserLocationState.allCases {
            let control = Group(
                onMyLocation: {},
                locationState: state,
                locationLabel: "Focus",
                locationStateLabel: "No Location"
            ).modeControl
            let noPosition = state == .unavailable || state == .permissionDenied
            XCTAssertEqual(control?.showsLabel, !noPosition, "\(state)")
        }
    }

    /// Heading reads "On", as following does and as the SDK's control does; its
    /// mark tells them apart on screen, and a screen reader hears what the
    /// group adds after the words. The product translates it.
    func testHeadingSaysMoreThanItsWordsToAScreenReader() {
        let heading = Group(
            onMyLocation: {},
            locationState: .heading,
            locationLabel: "Focus",
            locationStateLabel: "On"
        ).modeControl
        XCTAssertEqual(heading?.stateLabel, "On")
        XCTAssertEqual(heading?.stateDescription, "map turns with you")

        for state in KozmosUserLocationState.allCases where state != .heading && state != .headingPaused {
            XCTAssertNil(Group(onMyLocation: {}, locationState: state).modeControl?.stateDescription, "\(state)")
        }

        let translated = Group(
            onMyLocation: {},
            locationState: .heading,
            locationStateLabel: "Ein",
            locationHeadingDescription: "Karte dreht sich mit"
        ).modeControl
        XCTAssertEqual(translated?.stateDescription, "Karte dreht sich mit")
    }

    /// Decision 45: heading is remembered while the map is moved away. The
    /// control reads as off — "Focus / Off", grey, the upright arrow in outline
    /// — and VoiceOver hears after the words that the next press brings the
    /// turning map back. The product translates it.
    func testAPausedHeadingReadsOffAndSaysAPressBringsItBack() {
        let paused = Group(
            onMyLocation: {},
            locationState: .headingPaused,
            locationLabel: "Focus",
            locationStateLabel: "Off"
        ).modeControl
        XCTAssertEqual(paused?.pressed, false)
        XCTAssertEqual(paused?.isLoading, false)
        XCTAssertEqual(paused?.showsLabel, true)
        XCTAssertEqual(paused?.stateLabel, "Off")
        XCTAssertEqual(paused?.stateDescription, "press to turn the map with you again")
        XCTAssertEqual(paused?.icon, .part("NavigationPointer02"))

        let translated = Group(
            onMyLocation: {},
            locationState: .headingPaused,
            locationStateLabel: "Aus",
            locationHeadingPausedDescription: "Tippen, damit sich die Karte wieder mitdreht"
        ).modeControl
        XCTAssertEqual(translated?.stateDescription, "Tippen, damit sich die Karte wieder mitdreht")
    }

    /// Step-free says everything in its words: no description, its name shown.
    func testStepFreeNeedsNoDescription() {
        let control = Group(onStepFreeChange: { _ in }, stepFree: true).modeControl
        XCTAssertNil(control?.stateDescription)
        XCTAssertEqual(control?.showsLabel, true)
    }

    // MARK: - Step-free, in the location control's place during a route

    /// The same button, in the same place, during wayfinding. Passing the
    /// handler draws it; the location control is not drawn beside it.
    func testStepFreeTakesTheLocationControlsPlaceDuringARoute() {
        var asked: [Bool] = []
        var located = 0
        let control = Group(
            onMyLocation: { located += 1 },
            locationLabel: "Focus",
            onStepFreeChange: { asked.append($0) },
            stepFree: false
        ).modeControl

        XCTAssertEqual(control?.kind, .stepFree)
        XCTAssertEqual(control?.label, "Step-free")
        XCTAssertEqual(control?.stateLabel, "Off")
        XCTAssertEqual(control?.pressed, false)
        XCTAssertEqual(control?.icon, .named("accessibility"))

        // Called with the setting the visitor asked for, and nothing else.
        control?.action()
        XCTAssertEqual(asked, [true])
        XCTAssertEqual(located, 0)
    }

    func testStepFreeSaysItIsOnInTheProductsLanguage() {
        var asked: [Bool] = []
        let control = Group(
            onStepFreeChange: { asked.append($0) },
            stepFree: true,
            stepFreeLabel: "Stufenlos",
            stepFreeOnLabel: "Ein",
            stepFreeOffLabel: "Aus"
        ).modeControl

        XCTAssertEqual(control?.label, "Stufenlos")
        XCTAssertEqual(control?.stateLabel, "Ein")
        XCTAssertEqual(control?.pressed, true)

        control?.action()
        XCTAssertEqual(asked, [false])
    }

    /// It follows the location control's three presentation settings, so the
    /// corner keeps its character between exploring and wayfinding.
    func testStepFreeReadsAsTheLocationControlIsSetTo() {
        let control = Group(
            locationPresentation: .labelled,
            locationRevealOnChange: true,
            locationLabelPlacement: .stacked,
            onStepFreeChange: { _ in }
        ).modeControl

        XCTAssertEqual(control?.presentation, .labelled)
        XCTAssertEqual(control?.revealOnChange, true)
        XCTAssertEqual(control?.labelPlacement, .stacked)
        // A toggle's wait is its own; it never spins.
        XCTAssertEqual(control?.isLoading, false)
    }

    func testTheProductCanDrawItsOwnStepFreeMark() {
        let own = Image(systemName: "figure.walk")
        XCTAssertEqual(Group(onStepFreeChange: { _ in }, stepFreeIcon: own).modeControl?.icon, .given(own))
    }

    /// Leaving the handler out brings the location control back; with neither
    /// handler there is nothing to draw.
    func testWithoutItsHandlerTheControlIsNotDrawn() {
        XCTAssertNil(Group().modeControl)
        XCTAssertEqual(Group(onMyLocation: {}).modeControl?.kind, .location)
    }
}
