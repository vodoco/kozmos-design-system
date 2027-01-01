import SwiftUI

/// The search field's form once a quick-access category is chosen — the
/// prototype's, measured: a 48-tall, control-radius field in the category's
/// colour at 12 % with a 1-point border of it, the category's icon at 28 in
/// the colour, its name at 15 semibold in the foreground, a 22-tall count
/// pill filled with the colour, and a 32 clear at the trailing edge with its
/// cross in the foreground, in a 44 hit area as the search bar's clear is. It takes the field's place in the search row, so
/// its width is the row's to give. The name and the cross are in the
/// foreground because the category colour on its own wash fails 4.5:1 for
/// seven of the eight tints (Olcay, 2026-09-21); the icon is decorative, the
/// name says what it shows. With no category it wears the theme: its accent
/// — the icon, the border and the wash's base — is theme 600, as React's, and
/// its count pill the theme fill with the theme foreground (decision 59).
///
/// Mirrors the React `CategoryField`.
public struct KozmosCategoryField<Icon: View>: View {
    private let label: String
    private let count: Int?
    /// The count's spoken form; the host pluralises and localises it.
    private let countLabel: (Int) -> String
    private let tint: KozmosCategoryTint
    private let clearLabel: String
    private let onClear: () -> Void
    private let icon: Icon
    /// What ends the search row, the assistant's button in the SDK's sheet.
    private let trailing: AnyView?
    @KozmosGenericClick private var tellClick

    public init(
        label: String,
        count: Int? = nil,
        countLabel: @escaping (Int) -> String = { $0 == 1 ? "1 place" : "\($0) places" },
        tint: KozmosCategoryTint = KozmosCategoryTint(accent: KozmosColors.primitivesColorsTheme600, fill: KozmosInkedFill(fill: KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle, ink: KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle)),
        clearLabel: String = "Clear category",
        onClear: @escaping () -> Void,
        @ViewBuilder icon: () -> Icon
    ) {
        self.label = label
        self.count = count
        self.countLabel = countLabel
        self.tint = tint
        self.clearLabel = clearLabel
        self.onClear = onClear
        self.icon = icon()
        trailing = nil
    }

    /// With `trailing`, what ends the search row beside the field, as
    /// `KozmosSearchBar`'s does: the field takes the search bar's place once a
    /// category is chosen, and the row around it does not change. The row is
    /// the component's: the field takes what is left of it, 8 before what you
    /// give.
    public init<Trailing: View>(
        label: String,
        count: Int? = nil,
        countLabel: @escaping (Int) -> String = { $0 == 1 ? "1 place" : "\($0) places" },
        tint: KozmosCategoryTint = KozmosCategoryTint(accent: KozmosColors.primitivesColorsTheme600, fill: KozmosInkedFill(fill: KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle, ink: KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle)),
        clearLabel: String = "Clear category",
        onClear: @escaping () -> Void,
        @ViewBuilder trailing: () -> Trailing,
        @ViewBuilder icon: () -> Icon
    ) {
        self.label = label
        self.count = count
        self.countLabel = countLabel
        self.tint = tint
        self.clearLabel = clearLabel
        self.onClear = onClear
        self.icon = icon()
        self.trailing = AnyView(trailing())
    }

    static var height: CGFloat { 48 }
    static var iconSize: CGFloat { 28 }
    static var pillHeight: CGFloat { 22 }
    static var clearSize: CGFloat { 32 }
    /// The clear's target: 44 around the 32 circle, as the search bar's.
    static var clearHitArea: CGFloat { 44 }

    @ViewBuilder public var body: some View {
        if let trailing {
            HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                field
                trailing
            }
        } else {
            field
        }
    }

    private var field: some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            icon
                .frame(width: Self.iconSize, height: Self.iconSize)
                // A KozmosIcon takes the accent too, as React's icon is
                // currentColor and Compose's follows LocalContentColor: it
                // kept its own foreground/100.
                .environment(\.kozmosIconHostInk, tint.accent)
                // It fills the box, whatever size it was asked for: a
                // `.md` icon stood 20 in the 28, on the web 28.
                .environment(\.kozmosIconHostSize, Self.iconSize)
                .foregroundColor(tint.accent)
                .accessibilityHidden(true)
            Text(label)
                .kozmosFont(.route, weight: .semibold)
                .foregroundColor(KozmosInk.default)
                // One line at the everyday text sizes, as the web's; at the
                // accessibility sizes it wraps and the field grows with it.
                .kozmosLines()
            if let count {
                Text("\(count)")
                    .kozmosFont(.caption, weight: .semibold)
                    .foregroundColor(tint.fill.ink)
                    .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing75)
                    .frame(minWidth: Self.pillHeight, minHeight: Self.pillHeight)
                    .background(Capsule().fill(tint.fill.fill))
                    .accessibilityLabel(countLabel(count))
            }
            Spacer(minLength: 0)
            // The clear: a 32 circle to see, the 44 button around it to hit,
            // as the search bar's (Olcay, 2026-09-21). The trailing padding is
            // 2, so the circle sits 8 from the edge, where the prototype
            // measured it.
            Button {
                tellClick("ghost", .neutral)
                onClear()
            } label: {
                // Pointr's x-close at 16, as the web's (decision 253).
                KozmosCloseMark(size: 16)
                    .kozmosInk(KozmosInk.default)
                    .frame(width: Self.clearSize, height: Self.clearSize)
                    .frame(width: Self.clearHitArea, height: Self.clearHitArea)
                    .contentShape(Rectangle())
            }
            .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: Rectangle()))
            .accessibilityLabel(clearLabel)
        }
        .padding(.leading, KozmosDimensions.primitivesLayoutSpacing150)
        .padding(.trailing, KozmosDimensions.primitivesLayoutSpacing25)
        .frame(minHeight: Self.height)
        .background(tint.accent.opacity(0.12))
        .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous)
                .strokeBorder(tint.accent, lineWidth: 1)
        )
        .accessibilityElement(children: .contain)
        .accessibilityLabel(count.map { "\(label), \(countLabel($0))" } ?? label)
    }
}
