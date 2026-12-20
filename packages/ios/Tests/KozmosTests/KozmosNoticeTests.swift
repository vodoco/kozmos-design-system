import XCTest
import SwiftUI
@testable import Kozmos

/// GAP-142, GAP-160 and GAP-033: React's Notice on SwiftUI, with the success
/// tone, the progress and done states, and its action under the text.
final class KozmosNoticeTests: XCTestCase {
    typealias A = KozmosNoticeAppearance

    // MARK: Tones

    func testEachToneDrawsToastsMark() {
        XCTAssertEqual(KozmosNoticeTone.allCases, [.warning, .info, .critical, .success])
        XCTAssertEqual(KozmosNoticeTone.warning.markName, "alert-triangle")
        XCTAssertEqual(KozmosNoticeTone.info.markName, "info-circle")
        XCTAssertEqual(KozmosNoticeTone.critical.markName, "alert-circle")
        XCTAssertEqual(KozmosNoticeTone.success.markName, "check")
        for tone in KozmosNoticeTone.allCases {
            XCTAssertTrue(KozmosIcon.drawsArtwork(for: tone.markName), "\(tone)'s mark has no artwork")
        }
    }

    /// The edge is half the tone's fill, critical's 60%, on a 5% wash; the
    /// words are the emotion's text role, as React's classes.
    @MainActor
    func testEachToneTakesItsEmotionsColours() throws {
        let pairs: [(KozmosNoticeTone, Color, Color)] = [
            (.warning, KozmosColors.primitivesColorsEmotionalAlert800, KozmosColors.semanticsEmotionAlertText),
            (.info, KozmosColors.primitivesColorsEmotionalInfo700, KozmosColors.semanticsEmotionInformativeText),
            (.critical, KozmosColors.primitivesColorsEmotionalDanger600, KozmosColors.semanticsEmotionDangerText),
            (.success, KozmosColors.primitivesColorsEmotionalSuccess800, KozmosColors.semanticsEmotionSuccessText),
        ]
        for (tone, fill, ink) in pairs {
            for scheme in [ColorScheme.light, .dark] {
                let want = try DrawnPixels.resolved(fill, in: scheme)
                let got = try DrawnPixels.resolved(tone.fill, in: scheme)
                XCTAssertEqual([want.r, want.g, want.b], [got.r, got.g, got.b], "\(tone) fill, \(scheme)")
                let wantInk = try DrawnPixels.resolved(ink, in: scheme)
                let gotInk = try DrawnPixels.resolved(tone.ink, in: scheme)
                XCTAssertEqual([wantInk.r, wantInk.g, wantInk.b], [gotInk.r, gotInk.g, gotInk.b], "\(tone) ink, \(scheme)")
            }
        }
        XCTAssertEqual(KozmosNoticeTone.warning.edgeOpacity, 0.5)
        XCTAssertEqual(KozmosNoticeTone.success.edgeOpacity, 0.5)
        XCTAssertEqual(KozmosNoticeTone.critical.edgeOpacity, 0.6)
        XCTAssertEqual(KozmosNoticeTone.washOpacity, 0.05)
    }

    // MARK: Marks

    func testWithNoStatusTheMarkIsTheTonesTheCallersOrNone() {
        XCTAssertEqual(A(tone: .success, status: nil, icon: .tone),
                       A(lead: .toneMark("check"), trailingCheck: false))
        XCTAssertEqual(A(tone: .info, status: nil, icon: .named("stars-01")),
                       A(lead: .named("stars-01"), trailingCheck: false))
        let none = A(tone: .info, status: nil, icon: .none)
        XCTAssertEqual(none, A(lead: .none, trailingCheck: false))
        // No mark, no column.
        XCTAssertFalse(none.drawsLead)
    }

    /// In progress the loading arc turns where the mark is, whatever the
    /// icon.
    func testInProgressTheArcTakesTheMarksPlace() {
        for icon in [KozmosNoticeIcon.tone, .none, .named("stars-01")] {
            let a = A(tone: .info, status: .progress, icon: icon)
            XCTAssertEqual(a, A(lead: .spinner, trailingCheck: false))
            XCTAssertTrue(a.drawsLead)
        }
    }

    /// Review of #522: a notice in progress is not marked busy in any
    /// state. `.updatesFrequently`, as React's aria-busy on its own live
    /// region, would let VoiceOver hold back "Saving the geometry".
    func testInProgressItIsNotBusySoItsWordsAreSaid() {
        for status in [nil, KozmosNoticeStatus.progress, .done] {
            let a = A(tone: .info, status: status, icon: .tone)
            XCTAssertFalse(a.traits.contains(.updatesFrequently), "\(String(describing: status))")
            XCTAssertEqual(a.traits, [])
        }
    }

    /// Review of #522: summary, then the done check, then More, as React.
    func testTheDoneCheckComesBeforeMore() {
        let done = A(tone: .success, status: .done, icon: .tone)
        XCTAssertEqual(done.trailing(hasMore: true), [.check, .more])
        XCTAssertEqual(done.trailing(hasMore: false), [.check])
        XCTAssertEqual(A(tone: .info, status: nil, icon: .tone).trailing(hasMore: true), [.more])
        XCTAssertEqual(A(tone: .info, status: .progress, icon: .tone).trailing(hasMore: false), [])
    }

    // MARK: Dismiss (decision 243, GAP-356)

    /// The close is last on the summary's row, after the done check and
    /// More, so it sits at the row's top end either way; with no onDismiss
    /// there is none.
    func testTheCloseComesLastAndOnlyWhenDismissible() {
        let done = A(tone: .success, status: .done, icon: .tone)
        XCTAssertEqual(done.trailing(hasMore: true, dismissible: true), [.check, .more, .dismiss])
        XCTAssertEqual(done.trailing(hasMore: true, dismissible: false), [.check, .more])
        XCTAssertEqual(A(tone: .info, status: nil, icon: .tone).trailing(hasMore: false, dismissible: true), [.dismiss])
    }

    /// Done ends the summary in a check, with no mark at its start unless the
    /// product gave one: "Geometry is set".
    func testDoneEndsInACheckAndKeepsOnlyACallersMark() {
        XCTAssertEqual(A(tone: .success, status: .done, icon: .tone),
                       A(lead: .none, trailingCheck: true))
        XCTAssertEqual(A(tone: .success, status: .done, icon: .none),
                       A(lead: .none, trailingCheck: true))
        XCTAssertEqual(A(tone: .success, status: .done, icon: .named("map-01")),
                       A(lead: .named("map-01"), trailingCheck: true))
    }

    // MARK: Announced

    /// A change of words while it is on screen is announced, politely
    /// unless asked; nothing when live is off.
    func testAChangeIsAnnouncedPolitelyUnlessAsked() {
        typealias N = KozmosNotice<EmptyView>
        XCTAssertEqual(N.announcement(from: "Saving the geometry", to: "Geometry is set", live: .polite),
                       KozmosNoticeAnnouncement(message: "Geometry is set", queued: true))
        XCTAssertEqual(N.announcement(from: "", to: "Call 112", live: .assertive),
                       KozmosNoticeAnnouncement(message: "Call 112", queued: false))
        XCTAssertNil(N.announcement(from: "Saving", to: "Geometry is set", live: .off))
        XCTAssertNil(N.announcement(from: "Saving", to: "", live: .polite))
        XCTAssertNil(N.announcement(from: "Geometry is set", to: "Geometry is set", live: .polite))
    }

    /// Review of #522, GAP-226: a notice that appears already holding its
    /// words is not announced (it is read in place), as React's and
    /// Compose's live regions are.
    func testItAppearsHoldingItsWordsAndSaysNothing() {
        typealias N = KozmosNotice<EmptyView>
        for live in KozmosNoticeLive.allCases {
            XCTAssertNil(N.announcement(from: nil, to: "Geometry is set", live: live), "\(live)")
        }
    }

    // MARK: Drawn

    @MainActor
    private func draw<V: View>(_ view: V, direction: LayoutDirection = .leftToRight) throws -> DrawnPixels {
        try DrawnPixels.draw(
            view.frame(width: 320)
                .environment(\.layoutDirection, direction)
                .environment(\.colorScheme, .light),
            scale: 2
        )
    }

    /// The action is drawn under the text in every state: a notice with
    /// one is taller by the action and its 12 than one without.
    @MainActor
    func testTheActionIsDrawnUnderTheTextInEveryState() throws {
        for status in [nil, KozmosNoticeStatus.progress, .done] {
            let without = try draw(KozmosNotice("Set Geometry", tone: .warning, status: status))
            let with = try draw(KozmosNotice("Set Geometry", tone: .warning, status: status) {
                Rectangle().fill(Color(red: 1, green: 0, blue: 1)).frame(width: 120, height: 32)
            })
            XCTAssertEqual(CGFloat(with.height - without.height) / with.scale, 32 + 12, accuracy: 1,
                           "status \(String(describing: status))")
            // The action starts under the summary, after the mark's column.
            let magenta = DrawnPixels.matches((255, 0, 255, 255), tolerance: 10)
            let action = try XCTUnwrap(with.boundingBox(where: magenta))
            XCTAssertEqual(action.height, 32, accuracy: 1)
            XCTAssertEqual(action.minX, status == .done ? 12 : 12 + 16 + 8, accuracy: 1)
        }
    }

    /// The done check sits at the inline end: on the left, right to left.
    @MainActor
    func testTheDoneCheckIsAtTheInlineEnd() throws {
        let ink = try DrawnPixels.resolved(KozmosColors.semanticsEmotionSuccessText, in: .light)
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let drawn = try draw(KozmosNotice("Set", tone: .success, status: .done), direction: direction)
            let width = CGFloat(drawn.width) / drawn.scale
            // The rightmost (or leftmost) 28 points hold the check.
            let end = direction == .leftToRight
                ? CGRect(x: width - 30, y: 0, width: 30, height: 36)
                : CGRect(x: 0, y: 0, width: 30, height: 36)
            XCTAssertGreaterThan(drawn.count(in: end, where: DrawnPixels.matches(ink, tolerance: 40)), 0,
                                 "no check at the inline end, \(direction)")
        }
    }

    /// Review of #522, GAP-118: the summary takes a view, a line holding a
    /// control, after the mark's column, centred on it with iconAlign center.
    @MainActor
    func testTheSummaryTakesAView() throws {
        let drawn = try draw(KozmosNotice(spokenSummary: "Not finding it?", tone: .info, iconAlign: .center) {
            HStack {
                Text("Not finding it?")
                Rectangle().fill(Color(red: 1, green: 0, blue: 1)).frame(width: 60, height: 28)
            }
        })
        let magenta = DrawnPixels.matches((255, 0, 255, 255), tolerance: 10)
        let control = try XCTUnwrap(drawn.boundingBox(where: magenta))
        XCTAssertEqual(control.height, 28, accuracy: 1)
        XCTAssertGreaterThan(control.minX, 12 + 16 + 8)
        // The words stay the convenience: a String summary still draws.
        XCTAssertNotNil(try draw(KozmosNotice("Geometry is set", tone: .success)).boundingBox(
            where: DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.semanticsEmotionSuccessText, in: .light), tolerance: 40)))
    }

    /// The close draws an × in the tone's colour at the inline end of a
    /// one-line notice (on the left, right to left), and the notice keeps its
    /// height: the × is laid out at the mark's 16 on the first line, so a
    /// notice with its mark is as tall with the close as without (GAP-118).
    @MainActor
    func testTheCloseIsAtTheTopEndInTheTonesColour() throws {
        let ink = try DrawnPixels.resolved(KozmosColors.semanticsEmotionInformativeText, in: .light)
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            // With the tone's mark, whose 16 on the first line the × matches.
            let plain = try draw(KozmosNotice("Set", tone: .info), direction: direction)
            let drawn = try draw(KozmosNotice("Set", tone: .info, onDismiss: {}), direction: direction)
            XCTAssertEqual(drawn.height, plain.height, "the close grew the notice, \(direction)")
            let width = CGFloat(drawn.width) / drawn.scale
            // The last 30 points hold the ×; the plain notice draws nothing there.
            let end = direction == .leftToRight
                ? CGRect(x: width - 30, y: 0, width: 30, height: 36)
                : CGRect(x: 0, y: 0, width: 30, height: 36)
            let inked = DrawnPixels.matches(ink, tolerance: 40)
            XCTAssertGreaterThan(drawn.count(in: end, where: inked), 0, "no close at the inline end, \(direction)")
            XCTAssertEqual(plain.count(in: end, where: inked), 0, "the plain notice inks its end, \(direction)")
        }
    }

    // MARK: More on the first line

    /// More's words and chevron sit on the summary's first line, centred on
    /// it, and More's box is that line's height, so a one-line notice with
    /// More is as tall as one without (React's More, 20 on a 20 line). Read
    /// with no mark, so the notice's height is its first line and padding
    /// whatever the platform's fonts measure.
    @MainActor
    func testMoreCentresOnTheFirstLineAndKeepsTheNoticeOneLineTall() throws {
        let ink = try DrawnPixels.resolved(KozmosColors.semanticsEmotionInformativeText, in: .light)
        let inked = DrawnPixels.matches(ink, tolerance: 40)
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let plain = try draw(KozmosNotice("Set", tone: .info, icon: .none), direction: direction)
            let drawn = try draw(KozmosNotice("Set", detail: "Later.", tone: .info, icon: .none), direction: direction)
            XCTAssertEqual(drawn.height, plain.height, "More grew the notice, \(direction)")
            let width = CGFloat(drawn.width) / drawn.scale
            let height = CGFloat(drawn.height) / drawn.scale
            // The chevron, 12 at the inline end inside the 12 padding.
            let end = direction == .leftToRight
                ? CGRect(x: width - 26, y: 0, width: 16, height: height)
                : CGRect(x: 10, y: 0, width: 16, height: height)
            let chevron = try XCTUnwrap(drawn.boundingBox(in: end, where: inked), "no chevron, \(direction)")
            XCTAssertEqual(chevron.midY, height / 2, accuracy: 0.25, "More is not centred on the first line, \(direction)")
        }
    }

    /// Decision 243: More and the close each take a 44 target round what they
    /// draw, as content shapes, which move nothing, and the two meet at
    /// More's end without overlapping. More's is 44 tall, ends at its own end
    /// and takes what its words lack of 44 towards the start; the close's is
    /// 44 square round its 16 × and reaches across the gap to More's edge.
    /// The row lays More's box out, then the gap, then the ×.
    func testMoreAndTheCloseTakeTargetsThatMeetAtMoresEdge() {
        typealias Notice = KozmosNotice<EmptyView>
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let ltr = direction == .leftToRight
            let more = CGRect(x: 100, y: 0, width: 30, height: 20)
            let crossX = ltr ? more.maxX + Notice.dismissGap : more.minX - Notice.dismissGap - 16
            let cross = CGRect(x: crossX, y: 2, width: 16, height: 16)
            let moreTarget = Notice.moreTarget(beforeClose: true, direction).frame(round: more)
            let closeTarget = Notice.closeTarget(afterMore: true, direction).frame(round: cross)
            XCTAssertEqual(moreTarget.size, CGSize(width: 44, height: 44), "\(direction)")
            XCTAssertEqual(moreTarget.midY, more.midY, "\(direction)")
            XCTAssertEqual(ltr ? moreTarget.maxX : moreTarget.minX, ltr ? more.maxX : more.minX,
                           "More's target reaches into the gap, \(direction)")
            XCTAssertEqual(closeTarget.height, 44, "\(direction)")
            XCTAssertEqual(closeTarget.midY, cross.midY, "\(direction)")
            XCTAssertEqual(ltr ? closeTarget.minX : closeTarget.maxX, ltr ? more.maxX : more.minX,
                           "the close's target does not meet More's, \(direction)")
            XCTAssertEqual(ltr ? closeTarget.maxX - cross.maxX : cross.minX - closeTarget.minX, 14,
                           "the close's target is not 44 round its × away from More, \(direction)")
            XCTAssertEqual(moreTarget.intersection(closeTarget).width, 0, "the targets overlap, \(direction)")
            // Words wider than 44 keep their own width.
            let wide = CGRect(x: 100, y: 0, width: 60, height: 20)
            XCTAssertEqual(Notice.moreTarget(beforeClose: true, direction).frame(round: wide).width, 60)
            // Alone, each is centred on what it draws.
            let lone = Notice.moreTarget(beforeClose: false, direction).frame(round: more)
            XCTAssertEqual(lone, CGRect(x: 93, y: -12, width: 44, height: 44), "\(direction)")
            let close = Notice.closeTarget(afterMore: false, direction).frame(round: cross)
            XCTAssertEqual(close, cross.insetBy(dx: -14, dy: -14), "\(direction)")
        }
    }
}
