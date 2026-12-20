package com.kozmos.components.notice

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.LayoutDirection
import com.kozmos.components.ReadSemantics
import com.kozmos.components.live
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * React's Notice on Compose (GAP-142, GAP-160): its four tones, the progress
 * and done states, the disclosure, the action (GAP-033) and the live region.
 * Mirrors Notice.test.tsx.
 */
class KozmosNoticeTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private fun read(content: @Composable () -> Unit): ReadSemantics =
        paparazzi.readSemantics { KozmosMaterialTheme { content() } }

    @Test fun theFourTonesAndTheirMarks() {
        assertEquals(listOf("Warning", "Info", "Critical", "Success"), KozmosNoticeTone.values().map { it.name })
        assertEquals(
            listOf("alert-triangle", "info-circle", "alert-circle", "check"),
            KozmosNoticeTone.values().map(::kozmosNoticeToneIcon)
        )
        assertEquals(0.5f, kozmosNoticeEdgeAlpha(KozmosNoticeTone.Success))
        assertEquals(0.6f, kozmosNoticeEdgeAlpha(KozmosNoticeTone.Critical))
        assertEquals(0.05f, KozmosNoticeFillAlpha)
    }

    @Test fun progressTurnsTheArcWhereTheMarkIsAndDoneEndsInACheck() {
        val tone = KozmosNoticeAppearance.of(null, KozmosNoticeIcon.Tone)
        assertEquals(KozmosNoticeAppearance.Mark.Tone, tone.mark)
        assertFalse(tone.trailingCheck)

        val custom = KozmosNoticeIcon.Custom { Text("*") }
        val working = KozmosNoticeAppearance.of(KozmosNoticeStatus.Progress, custom)
        assertEquals(KozmosNoticeAppearance.Mark.Spinner, working.mark)
        assertFalse(working.trailingCheck)

        val done = KozmosNoticeAppearance.of(KozmosNoticeStatus.Done, KozmosNoticeIcon.Tone)
        assertEquals(KozmosNoticeAppearance.Mark.None, done.mark)
        assertTrue(done.trailingCheck)
        // The product's own mark stays at the start when done.
        assertEquals(KozmosNoticeAppearance.Mark.Custom, KozmosNoticeAppearance.of(KozmosNoticeStatus.Done, custom).mark)
        // None means none, and no column.
        assertEquals(KozmosNoticeAppearance.Mark.None, KozmosNoticeAppearance.of(null, KozmosNoticeIcon.None).mark)
    }

    @Test fun theMarksSayNothingOverTheWords() {
        val tree = read {
            KozmosNotice(summary = "Saving the geometry", tone = KozmosNoticeTone.Info, status = KozmosNoticeStatus.Progress)
        }
        assertTrue(
            "the arc is described: ${tree.merged.mapNotNull { it.description }}",
            tree.merged.none { it.description == "Loading" }
        )
        assertNotNull(tree.merged.firstOrNull { "Saving the geometry" in it.texts })
    }

    @Test fun itIsAPoliteLiveRegionUnlessToldOtherwise() {
        fun regions(live: KozmosNoticeLive) = read {
            KozmosNotice(summary = "Geometry is set", tone = KozmosNoticeTone.Success, status = KozmosNoticeStatus.Done, live = live)
        }.unmerged.mapNotNull { it.liveRegion }
        assertEquals(listOf(LiveRegionMode.Polite), regions(KozmosNoticeLive.Polite))
        assertEquals(listOf(LiveRegionMode.Assertive), regions(KozmosNoticeLive.Assertive))
        assertEquals(emptyList<LiveRegionMode>(), regions(KozmosNoticeLive.Off))
    }

    @Test fun theDetailOpensBehindMore() {
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosNotice(summary = "Check allergens with the venue.", detail = "These results are AI-assisted.")
            }
        }) {
            val more = read().merged.single { "More" in it.texts }
            assertNotNull("collapsed, More offers expand", more.expand)
            assertNull(more.collapse)
            assertTrue(read().merged.none { "These results are AI-assisted." in it.texts })
            more.click!!.invoke()
            frames(2)
            val open = read().merged.single { "More" in it.texts }
            assertNotNull("open, More offers collapse", open.collapse)
            assertTrue(read().merged.any { "These results are AI-assisted." in it.texts })
        }
    }

    @Test fun notCollapsibleShowsTheDetailAndNoMore() {
        val tree = read {
            KozmosNotice(
                summary = "If someone's life is in danger, call 112 now",
                detail = "Airport staff can help too.",
                tone = KozmosNoticeTone.Critical,
                collapsible = false,
                action = { Text("Call 112") }
            )
        }
        assertTrue(tree.merged.none { "More" in it.texts })
        assertTrue(tree.merged.any { "Airport staff can help too." in it.texts })
        assertTrue(tree.merged.any { "Call 112" in it.texts })
    }

    @Test fun theActionSitsUnderTheTextInEveryState() {
        for (status in listOf(null, KozmosNoticeStatus.Progress, KozmosNoticeStatus.Done)) {
            val tree = read {
                KozmosNotice(summary = "Set Geometry", status = status, action = { Text("Set Building Boundary") })
            }
            val summary = tree.unmerged.first { "Set Geometry" in it.texts }
            val action = tree.unmerged.first { "Set Building Boundary" in it.texts }
            assertTrue("$status: the action is not under the summary", action.bounds.top >= summary.bounds.bottom)
        }
    }

    @Test fun withNoIconTheTextStartsAtTheEdge() {
        fun start(icon: KozmosNoticeIcon) = read {
            KozmosNotice(summary = "Results are generated by AI.", tone = KozmosNoticeTone.Info, icon = icon)
        }.unmerged.first { "Results are generated by AI." in it.texts }.bounds.left
        assertTrue("no icon left a column", start(KozmosNoticeIcon.None) < start(KozmosNoticeIcon.Tone))
    }

    // Review of #522 (item 3): in progress, nothing holds its words back:
    // the notice is still a polite live region holding "Saving the geometry".
    @Test fun inProgressItsLiveRegionStillHoldsItsWords() {
        val tree = read {
            KozmosNotice(summary = "Saving the geometry", tone = KozmosNoticeTone.Info, status = KozmosNoticeStatus.Progress)
        }
        val region = tree.unmerged.single { it.liveRegion != null }
        assertEquals(LiveRegionMode.Polite, region.liveRegion)
        assertTrue(tree.merged.any { "Saving the geometry" in it.texts })
    }

    // Review of #522 (item 6c): React's order on the summary row: the
    // summary, then the done check, then More.
    @Test fun theDoneCheckSitsBetweenTheSummaryAndMore() {
        val tree = read {
            KozmosNotice(
                summary = "Geometry is set",
                detail = "The building's boundary is saved.",
                tone = KozmosNoticeTone.Success,
                status = KozmosNoticeStatus.Done
            )
        }
        val summary = tree.unmerged.first { "Geometry is set" in it.texts }
        val check = tree.unmerged.single { it.tag == KozmosNoticeDoneTag }
        val more = tree.merged.single { "More" in it.texts }
        assertTrue("the check is not after the summary", check.bounds.left >= summary.bounds.right)
        assertTrue("More is not after the check", more.bounds.left >= check.bounds.right)
    }

    // Review of #522 (item 6f): the disclosure says its state, in the
    // product's words, English by default.
    @Test fun theDisclosureSaysItsStateInTheProductsWords() {
        fun state(open: Boolean, expanded: String? = null, collapsed: String? = null) = read {
            KozmosNotice(
                summary = "Check allergens with the venue.",
                detail = "These results are AI-assisted.",
                expanded = open,
                onExpandedChange = {},
                expandLabel = "Mehr",
                expandedStateLabel = expanded ?: "Expanded",
                collapsedStateLabel = collapsed ?: "Collapsed"
            )
        }.merged.single { "Mehr" in it.texts }.stateDescription
        assertEquals("Collapsed", state(open = false))
        assertEquals("Expanded", state(open = true))
        assertEquals("Eingeklappt", state(open = false, collapsed = "Eingeklappt"))
        assertEquals("Ausgeklappt", state(open = true, expanded = "Ausgeklappt"))
    }

    // Decision 243 (GAP-356): a close inside the notice, never a swipe.
    @Test fun thereIsNoCloseUnlessTheProductCanDismissIt() {
        val tree = read { KozmosNotice(summary = "This status is out of date.") }
        assertTrue(tree.unmerged.none { it.tag == KozmosNoticeDismissTag })
        assertTrue(tree.merged.none { it.description == "Dismiss notice" })
    }

    @Test fun theCloseIsANamedButtonThatCallsOnDismiss() {
        var dismissed = 0
        val tree = read {
            KozmosNotice(summary = "This status is out of date.", onDismiss = { dismissed++ })
        }
        val close = tree.named("Dismiss notice")
        assertEquals(Role.Button, close.role)
        close.click!!.invoke()
        assertEquals(1, dismissed)
        val named = read {
            KozmosNotice(summary = "This status is out of date.", dismissLabel = "Hide the warning", onDismiss = {})
        }
        assertNotNull(named.named("Hide the warning"))
    }

    @Test fun theCloseEndsTheTopRowAfterMoreWithA48Target() {
        var density = 1f
        val tree = read {
            density = LocalDensity.current.density
            KozmosNotice(
                summary = "This status is out of date.",
                detail = "It was last updated three hours ago.",
                onDismiss = {},
                action = { Text("Update") }
            )
        }
        val close = tree.named("Dismiss notice")
        val more = tree.merged.single { "More" in it.texts }
        val action = tree.unmerged.first { "Update" in it.texts }
        assertTrue("the close is not after More", close.frame.center.x > more.bounds.right)
        assertTrue("the close is not on the top row", close.frame.center.y < action.bounds.top)
        assertEquals(48f * density, close.frame.width, 1f)
        assertEquals(48f * density, close.frame.height, 1f)
    }

    // GAP-118: the close does not move the mark, and a one-line notice keeps
    // its height: the × is laid out at the mark's 16.
    @Test fun theCloseLeavesTheMarkAndTheLineAsTheyWere() {
        fun summary(onDismiss: (() -> Unit)?) = read {
            KozmosNotice(summary = "Results are generated by AI.", tone = KozmosNoticeTone.Info, onDismiss = onDismiss)
        }.unmerged.first { "Results are generated by AI." in it.texts }.bounds
        val without = summary(null)
        val with = summary {}
        assertEquals(without.top, with.top, 0.5f)
        assertEquals(without.left, with.left, 0.5f)
        assertEquals(without.height, with.height, 0.5f)
    }

    // More sits on the summary's first line, as React's does: its words
    // and chevron centred on that line, laid out at their own height, so a
    // one-line notice with More is as tall as one without it. Its 48 target
    // reaches past the row instead of growing it.
    @Test fun moreSitsOnTheFirstLineAndKeepsTheNoticeOneLineTall() {
        var density = 1f
        fun notice(detail: String?) = read {
            density = LocalDensity.current.density
            KozmosNotice(summary = "This status is out of date.", detail = detail, onDismiss = {})
        }
        val plain = notice(null)
        val withMore = notice("It was last updated three hours ago.")
        val height = { tree: ReadSemantics -> tree.unmerged.first { it.liveRegion != null }.frame.height }
        assertEquals("More grew the notice", height(plain), height(withMore), 0.5f)
        val more = withMore.merged.single { "More" in it.texts }
        // More's words lie within the summary's first line.
        val summary = withMore.unmerged.first { "This status is out of date." in it.texts }
        val firstLine = summary.textLayout!!.getLineBottom(0)
        val words = withMore.unmerged.first { it.texts == listOf("More") }.frame
        assertTrue("More starts above the first line: ${words.top} < ${summary.frame.top}", words.top >= summary.frame.top - 0.5f)
        assertTrue("More ends below the first line: ${words.bottom} > ${summary.frame.top + firstLine}", words.bottom <= summary.frame.top + firstLine + 0.5f)
        // Centred on that line, as the mark is.
        assertEquals("More is not centred on the first line", summary.frame.top + firstLine / 2, words.center.y, 1f)
        // Its target is centred on its words, 48 tall.
        assertEquals(words.center.y, more.frame.center.y, 1f)
        assertEquals(48f * density, more.frame.height, 1f)
        assertTrue("More's target is under 48 wide", more.frame.width >= 48f * density - 1f)
    }

    // Centred with iconAlign Center, More is still laid out at its own height.
    @Test fun moreKeepsACentredNoticeOneLineTall() {
        fun notice(detail: String?) = read {
            KozmosNotice(summary = "Not finding it?", detail = detail, tone = KozmosNoticeTone.Info, iconAlign = KozmosNoticeIconAlign.Center)
        }.unmerged.first { it.liveRegion != null }.frame.height
        assertEquals("More grew the centred notice", notice(null), notice("Ask at the desk."), 0.5f)
    }

    // Decision 243: More's target and the close's meet at More's end and
    // never overlap, whatever More says. More's 48 was centred on it, so
    // with words under about 26 wide it reached into the gap, under the
    // close's, which won the press there. "더" is More in Korean.
    @Test fun moreAndTheCloseTargetsMeetAtMoresEndInBothDirections() {
        for (direction in listOf(LayoutDirection.Ltr, LayoutDirection.Rtl)) {
            var density = 1f
            val tree = read {
                density = LocalDensity.current.density
                CompositionLocalProvider(LocalLayoutDirection provides direction) {
                    KozmosNotice(
                        summary = "This status is out of date.",
                        detail = "It was last updated three hours ago.",
                        expandLabel = "더",
                        onDismiss = {}
                    )
                }
            }
            val close = tree.named("Dismiss notice").frame
            val more = tree.merged.single { "더" in it.texts }.frame
            val words = tree.unmerged.first { it.texts == listOf("더") }.frame
            assertTrue("More's words are 20 or wider, so nothing is tested: ${words.width / density}", words.width < 20f * density)
            assertEquals("More's target is not 48 wide ($direction)", 48f * density, more.width, 1f)
            assertEquals("More's target is not 48 tall ($direction)", 48f * density, more.height, 1f)
            val moreEnd = if (direction == LayoutDirection.Ltr) more.right else more.left
            val closeStart = if (direction == LayoutDirection.Ltr) close.left else close.right
            assertEquals("the targets do not meet at More's end ($direction)", moreEnd, closeStart, 1f)
            assertTrue("the targets overlap ($direction)", !more.overlaps(close.deflate(1f)))
            // What More draws stays where it was laid out: its words end its
            // 4 and its 14 chevron before More's end.
            val wordsEnd = if (direction == LayoutDirection.Ltr) more.right - words.right else words.left - more.left
            assertEquals("More's words moved ($direction)", 18f * density, wordsEnd, 1f)
        }
    }
}
