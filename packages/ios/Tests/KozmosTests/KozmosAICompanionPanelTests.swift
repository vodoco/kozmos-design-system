import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 70, GAP-141: React's AICompanionPanel on SwiftUI. Focus moves in
/// only when the visitor opens the panel, never for one shown open from the
/// start (decision 16), and goes back as it closes; the product can redirect
/// either. In the map shell's panel it fills the panel (GAP-124).
final class KozmosAICompanionPanelTests: XCTestCase {
    private typealias F = KozmosAICompanionPanelFocus

    // MARK: The rules

    func testOnlyTheVisitorOpeningThePanelTakesFocus() {
        // `open` given and true as it appears: nobody opened it.
        XCTAssertFalse(F.opens(openGiven: true, wasOpen: nil, isOpen: true))
        // `open` left out: appearing is opening it, as React's mount.
        XCTAssertTrue(F.opens(openGiven: false, wasOpen: nil, isOpen: true))
        // `open` turning true.
        XCTAssertTrue(F.opens(openGiven: true, wasOpen: false, isOpen: true))
        XCTAssertFalse(F.opens(openGiven: true, wasOpen: true, isOpen: true))
        XCTAssertFalse(F.opens(openGiven: true, wasOpen: true, isOpen: false))
        XCTAssertFalse(F.opens(openGiven: true, wasOpen: nil, isOpen: false))
    }

    /// Focus that went down with the panel is handed back; focus the
    /// product has put elsewhere stays there.
    func testOnlyFocusThatWentDownWithThePanelIsHandedBack() {
        let panel = CGRect(x: 0, y: 100, width: 390, height: 600)
        XCTAssertTrue(F.focusLost(nil, panel: panel))
        XCTAssertTrue(F.focusLost(CGRect(x: 20, y: 300, width: 100, height: 44), panel: panel))
        XCTAssertFalse(F.focusLost(CGRect(x: 20, y: 20, width: 100, height: 44), panel: panel))
    }

    /// React's owned CSS: `max(clearance, 12 - inset)`, 12 outside a shell.
    func testTheHeaderTopsUpWhatTheShellLeavesToTwelve() {
        typealias P = KozmosAICompanionPanel<EmptyView, EmptyView>
        XCTAssertEqual(P.headerTop(insetTop: 0, clearanceTop: 0), 12)
        XCTAssertEqual(P.headerTop(insetTop: 16, clearanceTop: 0), 0)
        XCTAssertEqual(P.headerTop(insetTop: 16, clearanceTop: 4), 4)
        XCTAssertEqual(P.headerTop(insetTop: 8, clearanceTop: 0), 4)
    }

    func testReactsDefaults() {
        let panel = KozmosAICompanionPanel { EmptyView() }
        XCTAssertNil(panel.open)
        XCTAssertEqual(panel.title, "Assistant")
        XCTAssertEqual(panel.titleLevel, .h2)
        XCTAssertNil(panel.onClose)
        XCTAssertEqual(panel.closeLabel, "Close assistant")
    }

    // MARK: Drawn, with a test's ear on its focus

    @MainActor private final class State: ObservableObject {
        @Published var open: Bool
        init(_ open: Bool) { self.open = open }
    }

    private struct Host: View {
        @ObservedObject var state: State
        var openGiven = true
        var productOpens = false
        var productCloses = false
        let heard: (KozmosAICompanionFocusEventKind) -> Void

        var body: some View {
            Group {
                if openGiven {
                    KozmosAICompanionPanel(open: $state.open, onClose: {},
                                           onOpenAutoFocus: { productOpens },
                                           onCloseAutoFocus: { productCloses }) {
                        Color.clear
                    }
                } else if state.open {
                    KozmosAICompanionPanel(onClose: {}, onOpenAutoFocus: { productOpens },
                                           onCloseAutoFocus: { productCloses }) {
                        Color.clear
                    }
                }
            }
            .environment(\.kozmosAICompanionFocusEvent, heard)
        }
    }

    @MainActor private final class Heard {
        var events: [KozmosAICompanionFocusEventKind] = []
        func take() -> [KozmosAICompanionFocusEventKind] { defer { events = [] }; return events }
    }

    /// Shown open from the start, it asks for no focus; opened after, it
    /// moves focus in; closed, it hands it back. What the panel decides and
    /// asks VoiceOver for, heard through its events: with VoiceOver off
    /// nothing has its focus, so where VoiceOver lands is not measured here.
    @MainActor func testTheFocusRulesRunAsItIsShownClosedAndOpened() async throws {
        let heard = Heard()
        let state = State(true)
        let close = await kozmosAssistantHost(Host(state: state, heard: { heard.events.append($0) }))
        defer { close() }
        XCTAssertEqual(heard.take(), [], "a panel shown from the start took focus")
        state.open = false
        await kozmosAssistantSettle()
        XCTAssertEqual(heard.take(), [.handedBack])
        state.open = true
        await kozmosAssistantSettle()
        XCTAssertEqual(heard.take(), [.movedIn])
    }

    /// With `open` left out, the product mounting it is the opening, as
    /// React's; taking it away open is its closing.
    @MainActor func testWithOpenLeftOutAppearingIsOpening() async throws {
        let heard = Heard()
        let state = State(false)
        let close = await kozmosAssistantHost(Host(state: state, openGiven: false, heard: { heard.events.append($0) }))
        defer { close() }
        XCTAssertEqual(heard.take(), [])
        state.open = true
        await kozmosAssistantSettle()
        XCTAssertEqual(heard.take(), [.movedIn])
        state.open = false
        await kozmosAssistantSettle()
        XCTAssertEqual(heard.take(), [.handedBack])
    }

    /// onOpenAutoFocus and onCloseAutoFocus returning true, React's
    /// preventDefault(): the product's focus stays where it put it.
    @MainActor func testTheProductCanRedirectFocusBothWays() async throws {
        let heard = Heard()
        let state = State(false)
        let close = await kozmosAssistantHost(Host(state: state, productOpens: true, productCloses: true,
                                                   heard: { heard.events.append($0) }))
        defer { close() }
        state.open = true
        await kozmosAssistantSettle()
        XCTAssertEqual(heard.take(), [.productMovedIn])
        state.open = false
        await kozmosAssistantSettle()
        XCTAssertEqual(heard.take(), [.productHandedBack])
    }

    #if os(iOS)
    /// As the panel closes it hands back to its opener while that is still
    /// on screen; else to the element with its identifier; else to the one
    /// with its name nearest where it was. The matching alone: VoiceOver's
    /// landing on it is unmeasured on a device.
    @MainActor func testTheOpenerIsFoundAgainAsThePanelCloses() {
        let container = UIView()
        func element(_ label: String, _ x: CGFloat, id: String? = nil) -> UIAccessibilityElement {
            let made = UIAccessibilityElement(accessibilityContainer: container)
            made.accessibilityLabel = label
            made.accessibilityFrame = CGRect(x: x, y: 40, width: 48, height: 48)
            made.accessibilityIdentifier = id
            return made
        }
        let opener = element("AI search", 300, id: "ai-search")
        let seen = KozmosAICompanionOpener(opener)
        let other = element("Search", 20)
        XCTAssertTrue(seen.find(opener, among: [other, opener]) === opener, "the opener still on screen")

        let remade = element("Assistant search", 10, id: "ai-search")
        XCTAssertTrue(seen.find(opener, among: [other, remade]) === remade, "made again, found by its identifier")

        let unnamed = KozmosAICompanionOpener(element("AI search", 300))
        let far = element("AI search", 10), near = element("AI search", 296)
        XCTAssertTrue(unnamed.find(opener, among: [far, near, other]) === near, "with no identifier, by its name where it was")
        XCTAssertNil(unnamed.find(opener, among: [other]), "gone, nothing")
    }
    #endif

    // MARK: Filling the shell's panel

    /// Beside the map a part that fills the panel ends at its edge: the
    /// shell keeps no 16 below it (GAP-124), and tells it so. The panel's
    /// input ends the panel. On a Mac the shell lays its panel beside the
    /// map, as on an iPad.
    @MainActor func testBesideTheMapAFillingPartEndsAtThePanelsEdge() async throws {
        #if os(macOS)
        let size = CGSize(width: 1024, height: 700)
        let plain = KozmosAssistantFrame(), filled = KozmosAssistantFrame(), input = KozmosAssistantFrame()
        let insets = KozmosAssistantInsetBox()
        func shell<Panel: View>(@ViewBuilder _ panel: () -> Panel) -> some View {
            KozmosAdaptiveMapShell(map: { Color.red }, panel: panel)
        }
        let plainInsets = KozmosAssistantInsetBox()
        var close = await kozmosAssistantHost(shell {
            Color.blue.kozmosAssistantMeasured(plain).modifier(KozmosAssistantInsetProbe(box: plainInsets))
        }, size: size)
        close()
        XCTAssertEqual(plainInsets.bottom, 16, "the shell does not say it keeps 16 below a part that hugs")
        close = await kozmosAssistantHost(shell {
            Color.blue.kozmosAssistantMeasured(filled)
                .modifier(KozmosAssistantInsetProbe(box: insets))
                .preference(key: KozmosPanelFillsKey.self, value: true)
        }, size: size)
        close()
        XCTAssertEqual(filled.frame.minY, plain.frame.minY, accuracy: 0.5)
        XCTAssertEqual(filled.frame.maxY - plain.frame.maxY, 16, accuracy: 0.5,
                       "the shell kept \(16 - (filled.frame.maxY - plain.frame.maxY)) below a part that fills it")
        XCTAssertEqual(insets.bottom, 0)

        close = await kozmosAssistantHost(shell {
            KozmosAICompanionPanel(onClose: {}) {
                KozmosAIMessageList { KozmosAIMessage("Boots is on Level 1.") }
                KozmosAIInputBar(text: .constant(""), onSubmit: { _ in }).kozmosAssistantMeasured(input)
            }
        }, size: size)
        close()
        XCTAssertEqual(input.frame.maxY, filled.frame.maxY, accuracy: 0.5, "the input does not end the panel")
        #else
        throw XCTSkip("A Mac lays the shell's panel beside the map whatever its size class")
        #endif
    }

    /// Only the shell's panel's own content fills it: an assistant in the
    /// map slot, or anywhere else in the shell, leaves the panel's 16 below
    /// its content, and the inset it says, as they were.
    @MainActor func testAFillingPartOutsideThePanelLeavesThePanelAsItWas() async throws {
        #if os(macOS)
        let size = CGSize(width: 1024, height: 700)
        let plain = KozmosAssistantFrame(), beside = KozmosAssistantFrame()
        let insets = KozmosAssistantInsetBox()
        var close = await kozmosAssistantHost(
            KozmosAdaptiveMapShell(map: { Color.red }, panel: { Color.blue.kozmosAssistantMeasured(plain) }), size: size)
        close()
        close = await kozmosAssistantHost(
            KozmosAdaptiveMapShell(
                map: { KozmosAICompanionPanel(onClose: {}) { Color.clear } },
                panel: { Color.blue.kozmosAssistantMeasured(beside).modifier(KozmosAssistantInsetProbe(box: insets)) }),
            size: size)
        close()
        XCTAssertGreaterThan(plain.frame.height, 0, "the panel's content was not drawn")
        XCTAssertEqual(beside.frame.maxY, plain.frame.maxY, accuracy: 0.5,
                       "an assistant in the map slot moved the panel's end by \(beside.frame.maxY - plain.frame.maxY)")
        XCTAssertEqual(insets.bottom, 16, "an assistant in the map slot changed the inset the panel says")
        #else
        throw XCTSkip("A Mac lays the shell's panel beside the map whatever its size class")
        #endif
    }
}

/// Reads what the shell tells its content is below it.
private final class KozmosAssistantInsetBox {
    var bottom: CGFloat = -1
}

private struct KozmosAssistantInsetProbe: ViewModifier {
    let box: KozmosAssistantInsetBox

    func body(content: Content) -> some View {
        content.background(Reader(box: box))
    }

    private struct Reader: View {
        let box: KozmosAssistantInsetBox
        @Environment(\.kozmosPanelInsetBottom) private var bottom
        var body: some View {
            Color.clear
                .onAppear { box.bottom = bottom }
                .onChange(of: bottom) { box.bottom = $0 }
        }
    }
}
