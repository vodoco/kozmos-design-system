import SwiftUI

/// How an accordion's sections are drawn, mirroring React's `variant`.
public enum KozmosAccordionVariant: String, CaseIterable, Sendable {
    /// Rows divided by a rule.
    case `default`
    /// Decision 149: each header a box of its own, 8 apart, a hairline while
    /// closed and a fill of theme 900 while open, with the section's content
    /// in the page's flow under it.
    case boxed
}

private struct KozmosAccordionVariantKey: EnvironmentKey {
    static let defaultValue = KozmosAccordionVariant.default
}

private struct KozmosAccordionItemDisabledKey: EnvironmentKey {
    static let defaultValue = false
}

private struct KozmosAccordionCollapsibleKey: EnvironmentKey {
    static let defaultValue = true
}

private struct KozmosAccordionHeadingLevelKey: EnvironmentKey {
    static let defaultValue = KozmosHeadingLevel.h3
}

private extension EnvironmentValues {
    var kozmosAccordionVariant: KozmosAccordionVariant {
        get { self[KozmosAccordionVariantKey.self] }
        set { self[KozmosAccordionVariantKey.self] = newValue }
    }

    var kozmosAccordionItemDisabled: Bool {
        get { self[KozmosAccordionItemDisabledKey.self] }
        set { self[KozmosAccordionItemDisabledKey.self] = newValue }
    }

    /// Whether a second press closes the one open item.
    var kozmosAccordionCollapsible: Bool {
        get { self[KozmosAccordionCollapsibleKey.self] }
        set { self[KozmosAccordionCollapsibleKey.self] = newValue }
    }

    /// The level of the accordion's headers: `.h3` where none sets one.
    var kozmosAccordionHeadingLevel: KozmosHeadingLevel {
        get { self[KozmosAccordionHeadingLevelKey.self] }
        set { self[KozmosAccordionHeadingLevelKey.self] = newValue }
    }
}

public struct KozmosAccordion<Content: View>: View {
    let variant: KozmosAccordionVariant
    let headingLevel: KozmosHeadingLevel
    let collapsible: Bool
    let content: Content

    /// Each trigger is a heading as well as a button, as React's and Compose's
    /// are (GAP-403), so VoiceOver's headings rotor stops on every section.
    /// `headingLevel` is the level it is heard at, `.h3` unless you say
    /// otherwise: use the one that follows the heading over the accordion. It
    /// changes nothing drawn.
    ///
    /// `collapsible` is whether a second press closes the open item (GAP-403),
    /// as it does unless you say otherwise. False, one item stays open until
    /// another is opened: a press on it does nothing, it is drawn as any open
    /// item, and VoiceOver hears it is open and dimmed, as React's single
    /// accordion that is not `collapsible`. Start with one open. It is not
    /// read by triggers given a set of values, which can always be closed.
    public init(
        variant: KozmosAccordionVariant = .default,
        headingLevel: KozmosHeadingLevel = .h3,
        collapsible: Bool = true,
        @ViewBuilder content: () -> Content
    ) {
        self.variant = variant
        self.headingLevel = headingLevel
        self.collapsible = collapsible
        self.content = content()
    }
    public var body: some View {
        VStack(spacing: variant == .boxed ? KozmosDimensions.primitivesLayoutSpacing100 : 0) { content }
            .environment(\.kozmosAccordionVariant, variant)
            .environment(\.kozmosAccordionHeadingLevel, headingLevel)
            .environment(\.kozmosAccordionCollapsible, collapsible)
    }
}

public struct KozmosAccordionItem<Content: View>: View {
    let disabled: Bool
    let content: Content
    @Environment(\.kozmosAccordionVariant) private var variant
    /// `disabled` takes no tap on the item's trigger, as React's item does: its
    /// content is left alone, so an open item stays open and its fields live.
    public init(disabled: Bool = false, @ViewBuilder content: () -> Content) {
        self.disabled = disabled
        self.content = content()
    }
    public var body: some View {
        VStack(spacing: 0) {
            content
            // The rule is under the item, its answer included. Decoration,
            // as React's item border.
            if variant != .boxed { KozmosSeparator().accessibilityHidden(true) }
        }
        .environment(\.kozmosAccordionItemDisabled, disabled)
        .environment(\.kozmosAccordionItemDrawsRule, true)
    }
}

private struct KozmosAccordionItemDrawsRuleKey: EnvironmentKey {
    static let defaultValue = false
}

private extension EnvironmentValues {
    /// Set by an item, which draws the rule itself; a trigger with no item
    /// round it still draws its own.
    var kozmosAccordionItemDrawsRule: Bool {
        get { self[KozmosAccordionItemDrawsRuleKey.self] }
        set { self[KozmosAccordionItemDrawsRuleKey.self] = newValue }
    }
}

public struct KozmosAccordionTrigger: View {
    let value: String
    @Binding var selection: String?
    /// The open items, where several can be open at once; else nothing.
    @Binding var selections: Set<String>
    let opensSeveral: Bool
    let title: String
    /// The boxed form's small line over the title, and the product's words.
    let label: String?
    /// The boxed form's mark at the start, drawn 20 square.
    let icon: AnyView?
    let loading: Bool
    let loadingLabel: String
    /// What a UI test finds the trigger by, as `app.buttons["…"]`.
    let identifier: String?
    /// The level of this trigger alone; none is its accordion's.
    let headingLevel: KozmosHeadingLevel?
    @Environment(\.kozmosAccordionHeadingLevel) private var accordionLevel
    @Environment(\.kozmosAccordionCollapsible) private var collapsible
    @Environment(\.kozmosAnalytics) var trackEvent
    @Environment(\.kozmosAccordionVariant) private var variant
    @Environment(\.kozmosAccordionItemDisabled) private var itemDisabled
    @Environment(\.kozmosAccordionItemDrawsRule) private var itemDrawsRule
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    /// `accessibilityIdentifier` is set on the trigger's one button alone:
    /// from iOS 18 the UIKit element laid over the trigger, and before iOS 18
    /// the button. A SwiftUI `.accessibilityIdentifier` applied to the
    /// trigger from outside does not set the UIKit element's own: XCUITest
    /// finds it on that button, but on the rule under the trigger as well.
    ///
    /// `label` is drawn by the boxed form alone. `loading` draws a spinner
    /// where the chevron is and disables the trigger while it is set, in
    /// either form; SwiftUI has no busy state, so VoiceOver hears
    /// `loadingLabel` as the trigger's value.
    ///
    /// `headingLevel` is this trigger's own heading level, over its
    /// accordion's.
    public init(
        value: String,
        title: String,
        selection: Binding<String?>,
        label: String? = nil,
        loading: Bool = false,
        loadingLabel: String = "Loading",
        accessibilityIdentifier: String? = nil,
        headingLevel: KozmosHeadingLevel? = nil
    ) {
        self.value = value
        self.title = title
        self._selection = selection
        self._selections = .constant([])
        self.opensSeveral = false
        self.label = label
        self.icon = nil
        self.loading = loading
        self.loadingLabel = loadingLabel
        self.identifier = accessibilityIdentifier
        self.headingLevel = headingLevel
    }

    /// The same, with the boxed form's `icon`, decoration to VoiceOver. It
    /// takes the header's ink: pass a `KozmosIcon`.
    public init<Icon: View>(
        value: String,
        title: String,
        selection: Binding<String?>,
        label: String? = nil,
        loading: Bool = false,
        loadingLabel: String = "Loading",
        accessibilityIdentifier: String? = nil,
        headingLevel: KozmosHeadingLevel? = nil,
        @ViewBuilder icon: () -> Icon
    ) {
        self.value = value
        self.title = title
        self._selection = selection
        self._selections = .constant([])
        self.opensSeveral = false
        self.label = label
        self.icon = AnyView(icon())
        self.loading = loading
        self.loadingLabel = loadingLabel
        self.identifier = accessibilityIdentifier
        self.headingLevel = headingLevel
    }

    /// Several items open at once (GAP-403), as React's `type="multiple"`:
    /// `selection` is the values of all that are open, and a press adds this
    /// one's or takes it out. Give the item's content the same set.
    public init(
        value: String,
        title: String,
        selection: Binding<Set<String>>,
        label: String? = nil,
        loading: Bool = false,
        loadingLabel: String = "Loading",
        accessibilityIdentifier: String? = nil,
        headingLevel: KozmosHeadingLevel? = nil
    ) {
        self.init(value: value, title: title, selections: selection, label: label, loading: loading, loadingLabel: loadingLabel,
                  accessibilityIdentifier: accessibilityIdentifier, headingLevel: headingLevel, icon: nil)
    }

    /// The same, with the boxed form's `icon`.
    public init<Icon: View>(
        value: String,
        title: String,
        selection: Binding<Set<String>>,
        label: String? = nil,
        loading: Bool = false,
        loadingLabel: String = "Loading",
        accessibilityIdentifier: String? = nil,
        headingLevel: KozmosHeadingLevel? = nil,
        @ViewBuilder icon: () -> Icon
    ) {
        self.init(value: value, title: title, selections: selection, label: label, loading: loading, loadingLabel: loadingLabel,
                  accessibilityIdentifier: accessibilityIdentifier, headingLevel: headingLevel, icon: AnyView(icon()))
    }

    private init(
        value: String,
        title: String,
        selections: Binding<Set<String>>,
        label: String?,
        loading: Bool,
        loadingLabel: String,
        accessibilityIdentifier: String?,
        headingLevel: KozmosHeadingLevel?,
        icon: AnyView?
    ) {
        self.value = value
        self.title = title
        self._selection = .constant(nil)
        self._selections = selections
        self.opensSeveral = true
        self.label = label
        self.icon = icon
        self.loading = loading
        self.loadingLabel = loadingLabel
        self.identifier = accessibilityIdentifier
        self.headingLevel = headingLevel
    }

    private var isExpanded: Bool { opensSeveral ? selections.contains(value) : selection == value }
    /// The one open item of an accordion that keeps one open: drawn as it is,
    /// and a press does nothing.
    private var staysOpen: Bool { isExpanded && !opensSeveral && !collapsible }
    private var isBoxed: Bool { variant == .boxed }
    private var isInert: Bool { loading || itemDisabled || !isEnabled }

    private func change(open: Bool) {
        // The boxed form is still under reduced motion, as React's is. The
        // default form animates as it always has.
        if isBoxed && reduceMotion {
            write(open: open)
        } else {
            withAnimation { write(open: open) }
        }
    }

    private func write(open: Bool) {
        if !opensSeveral {
            selection = open ? value : nil
        } else if open {
            selections.insert(value)
        } else {
            selections.remove(value)
        }
    }

    private func toggle() {
        guard !isInert, !staysOpen else { return }
        if !isExpanded {
            trackEvent(KozmosAnalyticsEvent(eventName: "accordion_toggled", component: "Accordion", properties: ["value": value]))
        }
        change(open: !isExpanded)
    }

    /// 16 and growing with the title's words; 20 in the boxed form's box of
    /// that size, as React's.
    private var chevron: some View {
        KozmosPartMark("chevron-down", size: isBoxed ? 20 : 16, growsWith: isBoxed ? nil : .subheadline)
            .rotationEffect(.degrees(isExpanded ? 180 : 0))
    }

    private var defaultRow: some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            Text(title)
                .kozmosFont(.small, weight: .medium)
                .foregroundColor(KozmosFieldLook.words(disabled: isInert))
                .frame(maxWidth: .infinity, alignment: .leading)
            if loading {
                KozmosSpinner(size: .sm, color: KozmosFieldLook.muted(disabled: isInert))
                    .accessibilityHidden(true)
            } else {
                chevron.foregroundColor(KozmosFieldLook.muted(disabled: isInert))
            }
        }
        .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing200)
        // The whole row takes a tap, as React's trigger does: with no
        // fill, the trigger took one only on its title and its chevron.
        .contentShape(Rectangle())
    }

    private var isFilled: Bool { isExpanded && !isInert }

    /// The header's words and marks: foreground 1000 on theme 900 turns over
    /// with the theme, so it reads in both.
    private var ink: Color {
        if isInert { return KozmosDisabledLook.ink }
        return isFilled ? KozmosColors.primitivesColorsForeground1000 : KozmosInk.default
    }

    private var labelInk: Color {
        isFilled ? KozmosColors.primitivesColorsTheme300 : KozmosFieldLook.muted(disabled: isInert)
    }

    private var fill: Color {
        if isInert { return KozmosDisabledLook.fill }
        return isFilled ? KozmosColors.primitivesColorsTheme900 : KozmosColors.primitivesColorsBackground0
    }

    /// The boxed form's row: 44 at least, as this platform's targets are, and
    /// as React's is at touch; the live page's 40 is compact's, which has no
    /// counterpart here. 8 inside a hairline that stays, clear, while open, as
    /// React's does, so nothing moves.
    private var boxedRow: some View {
        let shape = RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
        return HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            if let icon {
                icon
                    .environment(\.kozmosIconHostInk, ink)
                    .foregroundColor(ink)
                    .frame(width: 20, height: 20)
                    .accessibilityHidden(true)
            }
            VStack(alignment: .leading, spacing: 0) {
                if let label {
                    Text(label)
                        .kozmosFont(.tiny)
                        .foregroundColor(labelInk)
                        .fixedSize(horizontal: false, vertical: true)
                }
                Text(title)
                    .kozmosFont(.footnote)
                    .foregroundColor(ink)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            if loading {
                KozmosSpinner(diameter: 20, color: ink)
                    .accessibilityHidden(true)
            } else if !isInert {
                chevron.foregroundColor(ink)
            }
        }
        .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing100 + 1)
        .padding(.vertical, 3)
        .frame(minHeight: 44)
        .background(shape.fill(fill))
        .overlay(shape.strokeBorder(isFilled ? Color.clear : KozmosColors.semanticsBorderSubtle, lineWidth: 1))
        .contentShape(shape)
    }

    /// What VoiceOver is given: the small line, then the title, as React's
    /// trigger is named.
    private var spokenLabel: String {
        guard isBoxed, let label else { return title }
        return "\(label), \(title)"
    }

    /// The boxed form fills its row, so a press shows nothing more; SwiftUI's
    /// plain style also draws a disabled label at half, over its own greys.
    private struct BoxedButtonStyle: ButtonStyle {
        func makeBody(configuration: Configuration) -> some View { configuration.label }
    }

    /// One that stays open is disabled for VoiceOver's sake, and drawn as if
    /// it were not: what it holds is told it is live.
    @ViewBuilder private var button: some View {
        if isBoxed {
            Button(action: toggle) { boxedRow.environment(\.isEnabled, !isInert) }
                .buttonStyle(BoxedButtonStyle())
                .disabled(isInert || staysOpen)
        } else {
            Button(action: toggle) { defaultRow.environment(\.isEnabled, !isInert) }
                .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: Rectangle()))
                .disabled(isInert || staysOpen)
        }
    }

    public var body: some View {
        let busyLabel = loading ? loadingLabel : nil
        let level = headingLevel ?? accordionLevel
        #if os(iOS)
        if #available(iOS 18.0, *) {
            // VoiceOver is given the UIKit element laid over the trigger
            // instead, as React's trigger has `aria-expanded`: it says
            // "collapsed" or "expanded" in the visitor's own language, which
            // SwiftUI has no modifier for. Touches still reach the button
            // underneath. Before iOS 18 UIKit has no such status either, and
            // VoiceOver hears the button itself, as it always has.
            //
            // The button's accessibility is replaced by nothing, so the
            // element is the trigger's one button for VoiceOver and for
            // XCUITest alike. `.accessibilityHidden(true)` hid it from
            // VoiceOver only: XCUITest still found it, with its title and
            // its chevron, beside the element, and `app.buttons["Hours"]`
            // matched two (measured, iOS 26.5).
            button
                .accessibilityRepresentation { EmptyView() }
                .overlay(KozmosAccordionTriggerElement(
                    label: spokenLabel,
                    identifier: identifier,
                    isExpanded: isExpanded,
                    isEnabled: !isInert && !staysOpen,
                    busyLabel: busyLabel,
                    headingLevel: level,
                    toggle: toggle
                ))
        } else {
            button.kozmosHeading(level)
                .modifier(KozmosAccordionTriggerIdentifier(identifier: identifier, busyLabel: busyLabel))
        }
        #else
        button.kozmosHeading(level)
            .modifier(KozmosAccordionTriggerIdentifier(identifier: identifier, busyLabel: busyLabel))
        #endif
        if !isBoxed && !itemDrawsRule {
            // The rule is decoration, as React's item border.
            KozmosSeparator()
                .accessibilityHidden(true)
        }
    }
}

/// The trigger's identifier on its button, where the button is what
/// VoiceOver and XCUITest read; nothing where it has none. And what it says
/// while loading, as the value iOS has in place of a busy state.
private struct KozmosAccordionTriggerIdentifier: ViewModifier {
    let identifier: String?
    let busyLabel: String?

    @ViewBuilder func body(content: Content) -> some View {
        switch (identifier, busyLabel) {
        case let (identifier?, busyLabel?):
            content.accessibilityIdentifier(identifier).accessibilityValue(busyLabel)
        case let (identifier?, nil):
            content.accessibilityIdentifier(identifier)
        case let (nil, busyLabel?):
            content.accessibilityValue(busyLabel)
        case (nil, nil):
            content
        }
    }
}

#if os(iOS)
import UIKit

/// The accordion trigger as VoiceOver hears it from iOS 18: a button named by
/// its title that says whether its panel is open, through UIKit's
/// `accessibilityExpandedStatus`, and a heading, whose level UIKit takes as
/// an attribute of the name. It takes no touches, which reach the SwiftUI
/// button underneath, and acts only for VoiceOver: activation opens or closes
/// the panel. The floor switcher's tile is given to VoiceOver the same way.
/// Disabled or loading it is dimmed and acts for nothing, and loading it says
/// so as its value, which is what iOS has in place of a busy state.
@available(iOS 18.0, *)
struct KozmosAccordionTriggerElement: UIViewRepresentable {
    let label: String
    let identifier: String?
    let isExpanded: Bool
    var isEnabled = true
    var busyLabel: String?
    /// None is a button and no heading, as a place's opening hours are.
    var headingLevel: KozmosHeadingLevel?
    let toggle: () -> Void

    func makeUIView(context: Context) -> ElementView { ElementView() }

    func updateUIView(_ view: ElementView, context: Context) {
        view.accessibilityAttributedLabel = NSAttributedString(
            string: label, attributes: headingLevel.map { [.accessibilityTextHeadingLevel: $0.rawValue] })
        view.accessibilityIdentifier = identifier
        view.accessibilityValue = busyLabel
        var traits: UIAccessibilityTraits = isEnabled ? .button : [.button, .notEnabled]
        if headingLevel != nil { traits.insert(.header) }
        view.accessibilityTraits = traits
        view.toggle = toggle
        view.isExpanded = isExpanded
    }

    final class ElementView: UIView {
        var toggle: () -> Void = {}
        var isExpanded = false {
            didSet { report() }
        }

        override init(frame: CGRect) {
            super.init(frame: frame)
            backgroundColor = .clear
            isUserInteractionEnabled = false
            isAccessibilityElement = true
            accessibilityTraits = .button
            report()
        }

        required init?(coder: NSCoder) { nil }

        private func report() {
            accessibilityExpandedStatus = isExpanded ? .expanded : .collapsed
        }

        override func accessibilityActivate() -> Bool {
            guard !accessibilityTraits.contains(.notEnabled) else { return false }
            toggle()
            return true
        }
    }
}
#endif

public struct KozmosAccordionContent<Content: View>: View {
    let value: String
    @Binding var selection: String?
    @Binding var selections: Set<String>
    let content: Content
    @Environment(\.kozmosAccordionVariant) private var variant

    public init(value: String, selection: Binding<String?>, @ViewBuilder content: () -> Content) {
        self.value = value
        self._selection = selection
        self._selections = .constant([])
        self.content = content()
    }

    /// The content of an item that can be open with others: `selection` is the
    /// set its trigger is given.
    public init(value: String, selection: Binding<Set<String>>, @ViewBuilder content: () -> Content) {
        self.value = value
        self._selection = .constant(nil)
        self._selections = selection
        self.content = content()
    }

    public var body: some View {
        if selection == value || selections.contains(value) {
            if variant == .boxed {
                // In the page's flow under its header, 8 below it. It holds
                // a form as often as words, so no line's room is added.
                content
                    .kozmosFont(.small, lineBox: false)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.top, KozmosDimensions.primitivesLayoutSpacing100)
            } else {
                // Level with the title and 16 over the rule, as the web's,
                // and grey under its black title unless it names a colour.
                content
                    .kozmosFont(.small)
                    .foregroundColor(KozmosColors.primitivesColorsForeground400)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.bottom, KozmosDimensions.primitivesLayoutSpacing200)
            }
        }
    }
}
