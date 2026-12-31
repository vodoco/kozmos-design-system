// Snapshots render on a simulator, so they only build for iOS: on the host
// this file compiles to nothing and the assistant's rule tests still run.
// Recorded as KozmosButtonImageSnapshotTests' are, on the device
// scripts/check-ios-poi.mjs pins.
#if os(iOS)
import SnapshotTesting
import SwiftUI
import XCTest

@testable import Kozmos

/// React's assistant stories, drawn by SwiftUI (decision 70, GAP-141): the
/// turns in each status, a long answer with a result, the streaming dots at
/// rest, the input bar in each voice state and disabled, the panel with and
/// without its banner and close, and the thread's jump control (decision
/// 261), plain and with its dot; each light, dark, right to left and at
/// the largest text. The dots are drawn at rest everywhere, so a recording
/// never catches them mid-pulse.
final class KozmosAssistantSnapshotTests: XCTestCase {
    private let result = KozmosPOIResultCard(
        poi: KozmosPOIPresentation(id: "boots", name: "Boots", floorId: "l1", floorLabel: "Level 1", actions: []),
        result: KozmosPOIResultPresentation(poiId: "boots", resultIndex: 1, floorId: "l1"),
        onSelect: { _ in }
    )

    @MainActor private func assertRendered(
        _ view: some View,
        named name: String,
        dark: Bool = false,
        file: StaticString = #file,
        testName: String = #function,
        line: UInt = #line
    ) {
        let drawn = view
            .environment(\.kozmosAssistantMotion, false)
            .background(KozmosColors.primitivesColorsBackground0)
        assertSnapshot(
            of: UIHostingController(rootView: drawn),
            // Dark through the host's traits, so the system background and
            // every dynamic colour resolve dark together.
            as: .image(on: .iPhone13, traits: UITraitCollection(userInterfaceStyle: dark ? .dark : .light)),
            named: name,
            file: file,
            testName: testName,
            line: line
        )
    }

    private var turns: some View {
        VStack(spacing: 16) {
            KozmosUserMessage("Where is the nearest pharmacy?")
            KozmosAIMessage("Boots is on Level 1, about 2 minutes' walk.")
            KozmosAIMessage(status: .streaming)
            KozmosAIMessage(status: .streaming, activity: "Looking through this building")
            KozmosAIMessage(status: .timedOut)
        }
        .padding(16)
    }

    @MainActor func testTheTurns() {
        assertRendered(turns, named: "light")
        assertRendered(turns, named: "dark", dark: true)
        assertRendered(
            VStack(spacing: 16) {
                KozmosUserMessage("أين أقرب صيدلية؟", speakerLabel: "قلت")
                KozmosAIMessage("صيدلية بوتس في الطابق الأول.", speakerLabel: "قال المساعد")
                KozmosAIMessage(status: .streaming, activity: "أبحث في هذا المبنى", speakerLabel: "قال المساعد")
            }
            .padding(16)
            .environment(\.layoutDirection, .rightToLeft),
            named: "rtl"
        )
        assertRendered(turns.dynamicTypeSize(.accessibility3), named: "largest-text")
    }

    @MainActor func testALongAnswerWithAResult() {
        assertRendered(
            KozmosAIMessage(
                "The nearest pharmacy is Boots, on Level 1 beside gate 12. From here, take the lifts by the information desk down one floor, turn left and walk past the cafés; it is on your right, about 2 minutes away. It is open until 22:00 and has step-free access from the east entrance.",
                actionCard: {
                    KozmosActionCard(title: "1 result") { result }
                }
            )
            .padding(16),
            named: "long-answer"
        )
    }

    @MainActor func testTheInputBarInEachVoiceState() {
        let bars = VStack(spacing: 0) {
            KozmosAIInputBar(text: .constant(""), onSubmit: { _ in })
            KozmosAIInputBar(text: .constant("Where is the nearest pharmacy?"), onSubmit: { _ in })
            KozmosAIInputBar(text: .constant(""), onSubmit: { _ in }, disabled: true, onVoiceStart: {}, onVoiceEnd: {})
            ForEach(KozmosAIVoiceState.allCases, id: \.self) { state in
                KozmosAIInputBar(text: .constant(""), onSubmit: { _ in }, onVoiceStart: {}, onVoiceEnd: {},
                                 voiceState: state)
            }
        }
        assertRendered(bars, named: "light")
        assertRendered(bars, named: "dark", dark: true)
        assertRendered(
            KozmosAIInputBar(text: .constant("أين أقرب صيدلية؟"), onSubmit: { _ in }, placeholder: "اسأل أي شيء",
                             sendLabel: "إرسال", inputLabel: "اسأل المساعد", onVoiceStart: {}, onVoiceEnd: {},
                             voiceState: .listening)
                .environment(\.layoutDirection, .rightToLeft),
            named: "rtl"
        )
        assertRendered(
            KozmosAIInputBar(text: .constant(""), onSubmit: { _ in }, onVoiceStart: {}, onVoiceEnd: {},
                             voiceState: .speaking)
                .dynamicTypeSize(.accessibility3),
            named: "largest-text"
        )
    }

    private func panel(banner: Bool, close: Bool = true) -> some View {
        Group {
            if banner {
                KozmosAICompanionPanel(onClose: close ? {} : nil) {
                    KozmosNotice("Answers can be wrong. Check opening times with the store.", tone: .info)
                } content: {
                    thread
                }
            } else {
                KozmosAICompanionPanel(onClose: close ? {} : nil) { thread }
            }
        }
    }

    @ViewBuilder private var thread: some View {
        // No jump control (decision 261): at the largest text the turns may
        // overflow, and these references were recorded before it.
        KozmosAIMessageList(followLatest: false, jumpToLatest: false) {
            KozmosUserMessage("Where is the nearest pharmacy?")
            KozmosAIMessage("Boots is on Level 1, about 2 minutes' walk.", actionCard: {
                KozmosActionCard(title: "1 result") { result }
            })
        }
        KozmosAIInputBar(text: .constant(""), onSubmit: { _ in }, onVoiceStart: {}, onVoiceEnd: {})
    }

    /// Decision 261's control: the small FloatingActionButton, neutral, the
    /// arrow down; then with FloorSelector's dot for something new below.
    @MainActor func testTheJumpToLatestControl() {
        let controls = HStack(spacing: 24) {
            KozmosThreadJumpControl(label: "Jump to latest", news: nil) {}
            KozmosThreadJumpControl(label: "Jump to latest", news: "New messages below") {}
        }
        .padding(24)
        assertRendered(controls, named: "light")
        assertRendered(controls, named: "dark", dark: true)
        assertRendered(controls.environment(\.layoutDirection, .rightToLeft), named: "rtl")
        assertRendered(controls.dynamicTypeSize(.accessibility3), named: "largest-text")
    }

    @MainActor func testThePanel() {
        assertRendered(panel(banner: false), named: "light")
        assertRendered(panel(banner: true), named: "banner")
        assertRendered(panel(banner: false, close: false), named: "no-close")
        assertRendered(panel(banner: true), named: "dark", dark: true)
        assertRendered(panel(banner: false).environment(\.layoutDirection, .rightToLeft), named: "rtl")
        assertRendered(panel(banner: false).dynamicTypeSize(.accessibility3), named: "largest-text")
    }
}
#endif
