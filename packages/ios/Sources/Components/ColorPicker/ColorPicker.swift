import Foundation
import SwiftUI

public enum KozmosColorPickerFormat {
    case hex
    case rgb
    case hsl

    var label: String {
        switch self {
        case .hex:
            return "HEX"
        case .rgb:
            return "RGB"
        case .hsl:
            return "HSL"
        }
    }
}

/// A colour, "#135BEC", in a field that opens a panel of ways to choose one.
///
/// `format` is what the panel's values are first written in, and the visitor
/// switches it; `onFormatChange` hears that. With it, a `format` the app
/// changes is followed too, so an app can hold it. `open` holds the panel open
/// or closed, else it starts at `defaultOpen`; `onOpenChange` hears each change.
///
/// `showPickerPanel` false leaves the swatch and the hex alone, and the hex is
/// typed in the field, as React's always is: `value` is written a whole
/// colour, "#FFF" as "#FFFFFF", and half of one stays in the field.
///
/// `placeholder` is what the field shows while `value` is empty; without it an
/// empty value is drawn as #135BEC.
public struct KozmosColorPicker: View {
    @Binding public var value: String
    @Binding public var alpha: Double

    public let label: String?
    /// Words between the label and the field (GAP-416): grey whatever the
    /// field's status, and read by VoiceOver before it.
    public let description: String?
    public let helperText: String?
    public let paletteLabel: String
    public let presets: [String]
    public let disabled: Bool
    public let readOnly: Bool
    public let status: KozmosInputStatus
    /// Said on a read-only picker (decision 222, GAP-235).
    public let readOnlyLabel: String
    /// Said on the picker while required, with the mark beside the label
    /// (decision 265, GAP-469).
    public let required: Bool
    public let requiredLabel: String

    public let placeholder: String?
    public let showPickerPanel: Bool
    private let format: KozmosColorPickerFormat
    private let onFormatChange: ((KozmosColorPickerFormat) -> Void)?
    private let open: Binding<Bool>?
    private let onOpenChange: ((Bool) -> Void)?

    @State private var ownOpen: Bool
    @State private var currentFormat: KozmosColorPickerFormat
    /// What has been typed in the field without a panel, until it is a
    /// colour the app holds.
    @State private var draft: KozmosHexDraft?
    @FocusState private var hexFocused: Bool
    @Environment(\.locale) private var locale
    @Environment(\.kozmosAnalytics) private var trackEvent
    @Environment(\.isEnabled) private var isEnabled

    public init(
        value: Binding<String> = .constant("#135BEC"),
        alpha: Binding<Double> = .constant(100),
        label: String? = nil,
        helperText: String? = nil,
        paletteLabel: String = "Kozmos Design System 2.0",
        presets: [String] = KozmosColorPickerDefaultPresets,
        format: KozmosColorPickerFormat = .hsl,
        defaultOpen: Bool = false,
        disabled: Bool = false,
        readOnly: Bool = false,
        status: KozmosInputStatus = .default,
        readOnlyLabel: String = KozmosFieldState.readOnlyLabel,
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel,
        description: String? = nil,
        onFormatChange: ((KozmosColorPickerFormat) -> Void)? = nil,
        open: Binding<Bool>? = nil,
        onOpenChange: ((Bool) -> Void)? = nil,
        placeholder: String? = nil,
        showPickerPanel: Bool = true
    ) {
        self.description = description
        self.format = format
        self.onFormatChange = onFormatChange
        self.open = open
        self.onOpenChange = onOpenChange
        self.placeholder = placeholder
        self.showPickerPanel = showPickerPanel
        self.readOnlyLabel = readOnlyLabel
        self.required = required
        self.requiredLabel = requiredLabel
        self._value = value
        self._alpha = alpha
        self.label = label
        self.helperText = helperText
        self.paletteLabel = paletteLabel
        self.presets = presets
        self.disabled = disabled
        self.readOnly = readOnly
        self.status = status
        self._ownOpen = State(initialValue: defaultOpen)
        self._currentFormat = State(initialValue: format)
    }

    private var isOpen: Bool { openState.wrappedValue }

    private var openState: Binding<Bool> {
        KozmosOpenState(open: open, own: $ownOpen, onOpenChange: onOpenChange).binding
    }

    /// The format the visitor chooses, heard where the app asks to.
    var chosenFormat: Binding<KozmosColorPickerFormat> {
        Binding(get: { currentFormat }, set: { next in
            guard next != currentFormat else { return }
            currentFormat = next
            onFormatChange?(next)
        })
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            if let label = label {
                KozmosFieldLabel(text: label, required: required, color: labelColor)
            }

            KozmosFieldDescription(description)

            if readOnly && !drawsDisabled {
                // Read only (decision 222): its swatch and value at full
                // strength, the value selectable, said with "Read only", no
                // button and nothing dimmed.
                trigger(selectable: true)
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel(label ?? "Color")
                    .accessibilityValue(hint ?? normalizedValue)
                    .accessibilityHint(KozmosFieldState.hint(readOnly: true, readOnlyLabel: readOnlyLabel, inError: false,
                                                             errorMessage: nil, required: required, requiredLabel: requiredLabel))
            } else if !showPickerPanel {
                hexField
            } else {
                Button(action: toggleOpen) {
                    trigger(selectable: false)
                }
                // Disabled, it draws itself in the disabled colours: the
                // plain style drew those at half again.
                .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)))
                .disabled(disabled || readOnly)
                .accessibilityLabel(label ?? "Color")
                .accessibilityValue(hint ?? normalizedValue)
                // Required (GAP-469), then what a press does.
                .accessibilityHint(KozmosFieldState.hint(readOnly: false, readOnlyLabel: "", inError: false, errorMessage: nil,
                                                         leading: [isOpen ? "Closes the color picker" : "Opens the color picker"],
                                                         required: required, requiredLabel: requiredLabel))
            }

            if isOpen && showPickerPanel {
                pickerPanel
            }

            if let helperText = helperText, !helperText.isEmpty {
                Text(helperText)
                    .kozmosFont(.small)
                    .foregroundColor(helperTextColor)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        // Followed only where the app hears of the visitor's: else `format`
        // is where it starts.
        .onChange(of: format) { next in
            if onFormatChange != nil { currentFormat = next }
        }
    }

    private var pickerPanel: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            saturationLightnessArea

            labeledSlider(
                label: "Hue",
                value: Binding(
                    get: { currentHsl.h },
                    set: { updateColor(h: $0, s: currentHsl.s, l: currentHsl.l) }
                ),
                range: 0...360
            )

            labeledSlider(
                label: "Opacity",
                value: Binding(
                    get: { alpha },
                    set: { alpha = min(max($0, 0), 100) }
                ),
                range: 0...100
            )

            formatControls
            paletteSelector
            presetGrid
        }
        .padding(KozmosDimensions.primitivesLayoutSpacing150)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(KozmosColors.primitivesColorsBackground0)
        .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
        .overlay(
            RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                .strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1)
        )
        .kozmosElevation(KozmosShadows.semanticsElevationOverlay)
    }

    /// The colour area's corners: the panel's, less the 12 and the line it
    /// stands in from the panel's edge, so the two curves share a centre.
    private static var areaCorner: CGFloat {
        KozmosDimensions.semanticsRadiusControl - KozmosDimensions.primitivesLayoutSpacing150 - 1
    }

    private var saturationLightnessArea: some View {
        GeometryReader { proxy in
            let handleSize: CGFloat = 18
            let handleX = max(0, proxy.size.width - handleSize) * CGFloat(currentHsl.s / 100)
            let handleY = max(0, proxy.size.height - handleSize) * CGFloat(1 - (currentHsl.l / 100))

            ZStack(alignment: .topLeading) {
                RoundedRectangle(cornerRadius: Self.areaCorner)
                    .fill(
                        LinearGradient(
                            colors: [.white, hueColor],
                            startPoint: .leading,
                            endPoint: .trailing
                        )
                    )
                    .overlay(
                        LinearGradient(
                            colors: [.clear, .black],
                            startPoint: .top,
                            endPoint: .bottom
                        )
                        .clipShape(RoundedRectangle(cornerRadius: Self.areaCorner))
                    )

                Circle()
                    .fill(KozmosColors.primitivesColorsBackground0)
                    .frame(width: handleSize, height: handleSize)
                    .overlay(Circle().stroke(KozmosColors.primitivesColorsForeground0, lineWidth: 1.5))
                    .shadow(color: KozmosColors.primitivesColorsForeground900.opacity(0.2), radius: 2, x: 0, y: 1)
                    .offset(x: handleX, y: handleY)
            }
        }
        .frame(maxWidth: .infinity, minHeight: 144, maxHeight: 144)
        .clipShape(RoundedRectangle(cornerRadius: Self.areaCorner))
        .overlay(
            RoundedRectangle(cornerRadius: Self.areaCorner)
                .strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1)
        )
        // The square is drawn physically, as React draws it: white at the
        // left and the hue at the right in either reading direction. Laid
        // out right to left, the handle's top-leading alignment and offset
        // mirrored while the gradient did not, so the handle sat over the
        // wrong end of it.
        .environment(\.layoutDirection, .leftToRight)
        .accessibilityLabel("Saturation and lightness")
        .accessibilityValue("\(Int(currentHsl.s)) percent saturation, \(Int(currentHsl.l)) percent lightness")
    }

    /// Hue and Opacity: a slider with its own label, 6 over its thumb and its
    /// name to VoiceOver.
    private func labeledSlider(label: String, value: Binding<Double>, range: ClosedRange<Double>) -> some View {
        KozmosSlider(value: value, range: range, label: label)
            .disabled(disabled || readOnly)
    }

    // Each box fills the width the row gives it; the row decides that width
    // from the box's KozmosColorFormatBox, as the HStack it replaced did from
    // the boxes' own frames.
    private var formatControls: some View {
        KozmosColorFormatRowLayout(
            spacing: KozmosDimensions.primitivesLayoutSpacing75,
            // React's columns: minmax(3.5rem, 1fr), and 6rem for HEX.
            minimumColumn: currentFormat == .hex ? 96 : 56
        ) {
            KozmosColorFormatMenu(format: chosenFormat)
                .foregroundColor(textColor)
            // Disabled with the picker, and named, as React's select is
            // (`aria-label="Color format"`): VoiceOver heard only the format.
            .disabled(disabled || readOnly)
            .accessibilityLabel("Color format")
            .accessibilityValue(currentFormat.label)
            .background(fieldBackgroundColor)
            .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
            .overlay(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                    .strokeBorder(KozmosColors.semanticsBorderInput, lineWidth: 1)
            )
            .layoutValue(key: KozmosColorFormatBox.self, value: KozmosColorFormatBox(narrowest: 72))

            // By place, not by value: two channels can read the same, as
            // #FF0000's green and blue do.
            ForEach(Array(channelLabels.enumerated()), id: \.offset) { _, channel in
                Text(channel)
                    .monospacedDigit()
                    .kozmosFont(.small)
                    .foregroundColor(textColor)
                    .frame(maxWidth: .infinity, minHeight: 36)
                    .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing100)
                    .background(fieldBackgroundColor)
                    .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
                    .overlay(
                        RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                            .strokeBorder(KozmosColors.semanticsBorderInput, lineWidth: 1)
                    )
                    .layoutValue(
                        key: KozmosColorFormatBox.self,
                        value: currentFormat == .hex
                            ? KozmosColorFormatBox(narrowest: 120, widest: .infinity)
                            : KozmosColorFormatBox(narrowest: 60, widest: 72)
                    )
            }

            Text("\(Int(alpha))%")
                .monospacedDigit()
                .kozmosFont(.small)
                .foregroundColor(textColor)
                .frame(maxWidth: .infinity, minHeight: 36)
                .background(fieldBackgroundColor)
                .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
                .overlay(
                    RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                        .strokeBorder(KozmosColors.semanticsBorderInput, lineWidth: 1)
                )
                // It has no padding of its own: in a column it keeps 8pt
                // either side of its text, as the other boxes do.
                .layoutValue(key: KozmosColorFormatBox.self, value: KozmosColorFormatBox(narrowest: 52, inset: 16))
        }
    }

    private var paletteSelector: some View {
        HStack {
            Text(paletteLabel)
                .kozmosFont(.small)
                .foregroundColor(textColor)
                .lineLimit(1)
            Spacer(minLength: KozmosDimensions.primitivesLayoutSpacing100)
            KozmosPartMark("chevron-down", size: 16, growsWith: .caption)
                .foregroundColor(KozmosFieldLook.muted(disabled: drawsDisabled || readOnly))
        }
        .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150)
        .frame(maxWidth: .infinity, minHeight: 40)
        .background(fieldBackgroundColor)
        .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
        .overlay(
            RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                .strokeBorder(KozmosColors.semanticsBorderInput, lineWidth: 1)
        )
    }

    private var presetGrid: some View {
        // Swatches of 32, each in a 44 target of its own, from one edge of the
        // panel's contents to the other.
        KozmosSwatchGridLayout(swatch: Self.presetSize, target: Self.presetTarget) {
            ForEach(presets.map(normalizedHexColor), id: \.self) { preset in
                Button(action: { commitValue(preset) }) {
                    Self.swatchShape(Self.presetSize)
                        .fill(colorFromHex(preset))
                        .overlay(Self.swatchShape(Self.presetSize).strokeBorder(KozmosColors.semanticsBorderInput, lineWidth: 1))
                        .frame(width: Self.presetSize, height: Self.presetSize)
                        // The one chosen has the theme's ring, 2 wide and 2
                        // clear of it, its corner the swatch's and that 4.
                        .padding(4)
                        .overlay {
                            if preset == normalizedValue {
                                RoundedRectangle(cornerRadius: Self.swatchCorner(Self.presetSize) + 4, style: .continuous)
                                    .strokeBorder(KozmosColors.primitivesColorsTheme600, lineWidth: 2)
                            }
                        }
                        .frame(width: Self.presetTarget, height: Self.presetTarget)
                        .contentShape(Rectangle())
                }
                .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: Rectangle()))
                .disabled(disabled || readOnly)
                .accessibilityLabel("Use \(preset)")
                .accessibilityAddTraits(preset == normalizedValue ? .isSelected : [])
            }
        }
    }

    private static var presetSize: CGFloat { 32 }
    private static var presetTarget: CGFloat { 44 }

    /// A swatch is a rounded square whose corner is a quarter of its side
    /// (decision 318): 6 on the field's 24, 8 on a preset's 32.
    private static func swatchCorner(_ side: CGFloat) -> CGFloat { side / 4 }
    private static func swatchShape(_ side: CGFloat) -> RoundedRectangle {
        RoundedRectangle(cornerRadius: swatchCorner(side), style: .continuous)
    }

    /// Drawn disabled: by its own argument, or from outside it.
    private var drawsDisabled: Bool { disabled || !isEnabled }

    private var normalizedValue: String {
        normalizedHexColor(value)
    }

    private var color: Color {
        colorFromHex(normalizedValue)
    }

    private var hueColor: Color {
        colorFromHex(rgbToHex(hslToRgb(h: currentHsl.h, s: 100, l: 50)))
    }

    private var currentHsl: HSLColor {
        rgbToHsl(hexToRgb(normalizedValue))
    }

    private var channelLabels: [String] {
        switch currentFormat {
        case .hex:
            return [normalizedValue]
        case .rgb:
            let rgb = hexToRgb(normalizedValue)
            return ["\(rgb.r)", "\(rgb.g)", "\(rgb.b)"]
        case .hsl:
            let hsl = currentHsl
            return ["\(Int(hsl.h))", "\(Int(hsl.s))", "\(Int(hsl.l))"]
        }
    }

    private var fieldBackgroundColor: Color {
        KozmosFieldLook.fill(disabled: drawsDisabled, readOnly: readOnly)
    }

    private var fieldBorderColor: Color {
        switch status {
        case .error:
            return KozmosColors.primitivesColorsEmotionalDanger600
        case .warning:
            return KozmosColors.primitivesColorsEmotionalAlert800
        case .success:
            return KozmosColors.primitivesColorsEmotionalSuccess800
        case .default:
            return KozmosColors.semanticsBorderInput
        }
    }

    /// The label: the status's text role in a status, as every field's label
    /// is (decision 255).
    private var labelColor: Color {
        // The status's, or at rest the words' or the muted colour,
        // disabled or not, as React's FieldWrapper: only the field goes grey.
        switch status {
        case .error:
            return KozmosColors.semanticsEmotionDangerText
        case .warning:
            return KozmosColors.semanticsEmotionAlertText
        case .success:
            return KozmosColors.semanticsEmotionSuccessText
        case .default:
            return KozmosInk.default
        }
    }

    private var helperTextColor: Color {
        switch status {
        case .error:
            return KozmosColors.semanticsEmotionDangerText
        case .warning:
            return KozmosColors.semanticsEmotionAlertText
        case .success:
            return KozmosColors.semanticsEmotionSuccessText
        case .default:
            return KozmosColors.primitivesColorsForeground400
        }
    }

    /// The field without a panel: the hex typed beside its swatch, in
    /// capitals however it is typed, as the web's.
    private var hexField: some View {
        let shown = shownHex
        return HStack(spacing: 0) {
            swatch
            TextField("", text: Binding(get: { shown }, set: type))
                .kozmosWordsAtStart()
                .autocorrectionDisabled()
                #if os(iOS)
                .textInputAutocapitalization(.characters)
                #endif
                .focused($hexFocused)
                .foregroundColor(textColor)
                .disabled(disabled)
                .accessibilityLabel(label ?? "Color")
                // The hint is said as it was given, where it is drawn in
                // capitals: capitals can be heard letter by letter.
                .accessibilityValue(Text(verbatim: shown.isEmpty ? placeholder ?? "" : shown))
                .accessibilityHint(KozmosFieldState.hint(readOnly: false, readOnlyLabel: "", inError: status == .error,
                                                         errorMessage: helperText, required: required, requiredLabel: requiredLabel))
                .background(alignment: .leading) {
                    if shown.isEmpty, let placeholder { hintWords(placeholder) }
                }
                .kozmosFont(.small, lineBox: false)
                .padding(.leading, valueInset)
        }
        .modifier(KozmosColorFieldFrame(fill: fieldBackgroundColor, edge: fieldBorderColor, inset: Self.swatchInset))
        // The swatch is the field's too.
        .contentShape(Rectangle())
        .onTapGesture { if !drawsDisabled { hexFocused = true } }
        // What was typed goes to capitals, and is dropped once the field no
        // longer shows it.
        .onChange(of: draft) { _ in settle() }
        .onChange(of: value) { _ in settle() }
        .onChange(of: hexFocused) { _ in settle() }
    }

    private var shownHex: String {
        let text = KozmosHexDraft.shown(value: value, draft: draft)
        return text == draft?.text ? text : text.uppercased()
    }

    /// Kept as it is typed, and written once it is a whole colour.
    private func type(_ typed: String) {
        guard typed != shownHex else { return }
        draft = KozmosHexDraft(text: typed, over: value, within: !typed.hasPrefix(shownHex))
        if KozmosHexDraft.isColour(typed) { commitValue(typed) }
    }

    private func settle() {
        guard let draft else { return }
        let capitals = draft.text.uppercased()
        if draft.text != shownHex {
            self.draft = nil
        } else if draft.text != capitals, !(draft.within && hexFocused) {
            // Shown as typed first, then in capitals: SwiftUI leaves a field
            // as it was typed in where its text comes back changed at once.
            // A letter typed within the text waits for the field to be left:
            // a text that is changed takes the caret to its end.
            self.draft = KozmosHexDraft(text: capitals, over: draft.over)
        }
    }

    /// What an empty value says in its place.
    private var hint: String? {
        guard let placeholder, !placeholder.isEmpty, value.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return nil }
        return placeholder
    }

    /// The hint in capitals, as the hex it stands for and as the web draws it.
    private func hintWords(_ words: String) -> some View {
        Text(verbatim: words.uppercased(with: locale))
            .kozmosFont(.small)
            .foregroundColor(KozmosFieldLook.muted(disabled: drawsDisabled))
            .lineLimit(1)
            .accessibilityHidden(true)
    }

    /// The field: the swatch, the value and the chevron. Read only, the
    /// value can be selected and copied.
    @ViewBuilder private func trigger(selectable: Bool) -> some View {
        HStack(spacing: 0) {
            swatch

            if let hint {
                hintWords(hint)
                    .padding(.leading, valueInset)
            } else if selectable {
                Text(normalizedValue)
                    .kozmosFont(.small)
                    .foregroundColor(textColor)
                    .lineLimit(1)
                    .textSelection(.enabled)
                    .padding(.leading, valueInset)
            } else {
                Text(normalizedValue)
                    .kozmosFont(.small)
                    .foregroundColor(textColor)
                    .lineLimit(1)
                    .padding(.leading, valueInset)
            }

            Spacer(minLength: KozmosDimensions.primitivesLayoutSpacing300)

            if showPickerPanel {
                KozmosPartMark("chevron-down", size: 16, growsWith: .subheadline, upTo: KozmosPartMark.boxLimit)
                    .rotationEffect(.degrees(isOpen ? 180 : 0))
                    .foregroundColor(KozmosFieldLook.muted(disabled: drawsDisabled))
            }
        }
        .modifier(KozmosColorFieldFrame(fill: fieldBackgroundColor, edge: fieldBorderColor, inset: Self.swatchInset))
    }

    /// How far the swatch stands in from the field's start edge.
    private static var swatchInset: CGFloat { 10 }
    private static var swatchSize: CGFloat { 24 }

    /// What puts the value 48 in from the field's start edge, as React's.
    private var valueInset: CGFloat { 48 - Self.swatchInset - Self.swatchSize }

    /// The field's swatch, Figma's (decision 294): a 24 square whose corners
    /// are the field's less the 10 it stands in from the edge, so the two
    /// curves share a centre, filled with the colour to its one ring.
    private var swatch: some View {
        Self.swatchShape(Self.swatchSize)
            .fill(KozmosColors.semanticsBorderInput)
            .overlay(RoundedRectangle(cornerRadius: Self.swatchCorner(Self.swatchSize) - 1, style: .continuous).fill(color).padding(1))
            .frame(width: Self.swatchSize, height: Self.swatchSize)
    }

    private var textColor: Color {
        KozmosFieldLook.words(disabled: drawsDisabled)
    }

    private func toggleOpen() {
        guard !drawsDisabled, !readOnly else { return }
        openState.wrappedValue.toggle()
    }

    private func commitValue(_ nextValue: String) {
        value = normalizedHexColor(nextValue)
        trackEvent(KozmosAnalyticsEvent(eventName: "color_changed", component: "ColorPicker", properties: ["value": value]))
    }

    private func updateColor(h: Double, s: Double, l: Double) {
        commitValue(rgbToHex(hslToRgb(h: h, s: s, l: l)))
    }
}

/// The picker's field round its swatch and its words: 44 tall, and taller
/// where the reader's text is.
private struct KozmosColorFieldFrame: ViewModifier {
    let fill: Color
    let edge: Color
    let inset: CGFloat

    func body(content: Content) -> some View {
        content
            .padding(.leading, inset)
            .padding(.trailing, KozmosDimensions.primitivesLayoutSpacing150)
            .frame(maxWidth: .infinity, minHeight: 44)
            .background(fill)
            .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
            .overlay(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                    .strokeBorder(edge, lineWidth: 1)
            )
    }
}

/// What has been typed in the field without a panel, and the app's colour it
/// was typed over: React's `ColorPickerDraft` (GAP-318).
struct KozmosHexDraft: Equatable {
    let text: String
    let over: String
    /// Typed or deleted within the text, not after it.
    var within = false

    /// What the field shows, as React's `colorPickerFieldText`: a whole
    /// colour while it is the app's, half of one until the app's changes.
    static func shown(value: String, draft: KozmosHexDraft?) -> String {
        guard let draft else { return value }
        if isColour(draft.text) {
            return isColour(value) && normalizedHexColor(draft.text) == normalizedHexColor(value) ? draft.text : value
        }
        return draft.over == value ? draft.text : value
    }

    static func isColour(_ text: String) -> Bool {
        text.trimmingCharacters(in: .whitespacesAndNewlines)
            .range(of: "^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$", options: .regularExpression) != nil
    }
}

/// How wide the format row may draw one of its boxes while they all fit on
/// one line. Never narrower than the box's text needs.
private struct KozmosColorFormatBox: LayoutValueKey {
    static let defaultValue = KozmosColorFormatBox()

    /// The narrowest the line draws the box.
    var narrowest: CGFloat = 0
    /// The widest the line lets it grow; nil: as wide as its text, and no wider.
    var widest: CGFloat?
    /// What a column must give the box beyond its own width for its text to
    /// clear its rounded ends.
    var inset: CGFloat = 0
}

/// The open colour picker's format row: the format menu, the value boxes and
/// the opacity box.
///
/// Where every box fits on one line at its text's width it is laid out as the
/// HStack it replaces laid it out: the least flexible box first, each offered
/// an equal share of what is left and drawn between its `narrowest` and
/// `widest` (the menu 72pt, a value box 60–72, the opacity box 52 or its
/// text). That HStack could not shrink below 328pt, so the open picker
/// needed 352 and grew past a phone's 343, and at accessibility text sizes
/// it squeezed the boxes' text: digits one above another, the menu's label
/// an ellipsis.
///
/// Where they do not fit, it wraps as React's format grid does,
/// `repeat(auto-fit, minmax(3.5rem, 1fr))`: as many equal columns to a line
/// as fit, each at least `minimumColumn` and at least as wide as the widest
/// box's text, the boxes in reading order. Placement is logical; SwiftUI
/// mirrors it right to left.
private struct KozmosColorFormatRowLayout: Layout {
    var spacing: CGFloat
    var minimumColumn: CGFloat

    private struct Arrangement {
        var size: CGSize
        var frames: [CGRect]
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        arrange(width: proposal.width, subviews).size
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        // Arranged for the width offered, as the size was: the line can be
        // narrower than its bounds, and shared out again over its own width
        // it would come out differently.
        let arrangement = arrange(width: proposal.width ?? bounds.width, subviews)
        for (subview, frame) in zip(subviews, arrangement.frames) {
            subview.place(
                at: CGPoint(x: bounds.minX + frame.minX, y: bounds.minY + frame.minY),
                anchor: .topLeading,
                proposal: ProposedViewSize(frame.size)
            )
        }
    }

    private func arrange(width: CGFloat?, _ subviews: Subviews) -> Arrangement {
        guard !subviews.isEmpty else { return Arrangement(size: .zero, frames: []) }
        let offered = width.flatMap { $0.isFinite ? $0 : nil }
        let ideals = subviews.map { $0.sizeThatFits(.unspecified).width }
        let boxes = subviews.map { $0[KozmosColorFormatBox.self] }
        return line(width: offered, subviews, ideals, boxes) ?? columns(width: offered, subviews, ideals, boxes)
    }

    /// The boxes on one line, or nil when they do not all fit at their
    /// text's width.
    private func line(width: CGFloat?, _ subviews: Subviews, _ ideals: [CGFloat], _ boxes: [KozmosColorFormatBox]) -> Arrangement? {
        let count = subviews.count
        let gaps = spacing * CGFloat(count - 1)
        let lower = boxes.map(\.narrowest)
        let upper = boxes.indices.map { max(boxes[$0].narrowest, boxes[$0].widest ?? ideals[$0]) }
        var widths = ideals.indices.map { min(max(ideals[$0], lower[$0]), upper[$0]) }
        if let width {
            // As the HStack shared it out: least flexible first, ties in order.
            let order = boxes.indices.sorted { (upper[$0] - lower[$0], $0) < (upper[$1] - lower[$1], $1) }
            var remaining = width - gaps
            for (taken, index) in order.enumerated() {
                let offer = remaining / CGFloat(count - taken)
                widths[index] = min(max(offer, lower[index]), upper[index])
                remaining -= widths[index]
            }
            guard widths.reduce(0, +) + gaps <= width + 0.001 else { return nil }
        }
        guard widths.indices.allSatisfy({ widths[$0] + 0.001 >= ideals[$0] }) else { return nil }
        let heights = subviews.indices.map { subviews[$0].sizeThatFits(ProposedViewSize(width: widths[$0], height: nil)).height }
        let height = heights.max() ?? 0
        var x: CGFloat = 0
        let frames = subviews.indices.map { index -> CGRect in
            defer { x += widths[index] + spacing }
            return CGRect(x: x, y: (height - heights[index]) / 2, width: widths[index], height: heights[index])
        }
        // No wider than the offer by a rounding error, which the picker's own
        // width would round up to a pixel.
        let total = min(widths.reduce(0, +) + gaps, width ?? .infinity)
        return Arrangement(size: CGSize(width: total, height: height), frames: frames)
    }

    /// The boxes in equal columns, as many to a line as fit.
    private func columns(width: CGFloat?, _ subviews: Subviews, _ ideals: [CGFloat], _ boxes: [KozmosColorFormatBox]) -> Arrangement {
        let count = subviews.count
        let floor = max(minimumColumn, ideals.indices.map { ideals[$0] + boxes[$0].inset }.max() ?? 0)
        let width = width ?? floor * CGFloat(count) + spacing * CGFloat(count - 1)
        let perLine = max(1, min(count, Int((width + spacing) / (floor + spacing))))
        let column = max(0, (width - spacing * CGFloat(perLine - 1)) / CGFloat(perLine))
        let heights = subviews.map { $0.sizeThatFits(ProposedViewSize(width: column, height: nil)).height }
        var frames: [CGRect] = []
        var y: CGFloat = 0
        for start in stride(from: 0, to: count, by: perLine) {
            let indices = start..<min(count, start + perLine)
            let height = indices.map { heights[$0] }.max() ?? 0
            for index in indices {
                let x = CGFloat(index - start) * (column + spacing)
                frames.append(CGRect(x: x, y: y + (height - heights[index]) / 2, width: column, height: heights[index]))
            }
            y += height + spacing
        }
        return Arrangement(size: CGSize(width: width, height: max(0, y - spacing)), frames: frames)
    }
}

public let KozmosColorPickerDefaultPresets = [
    "#135BEC", "#8FB4FF", "#7C3AED", "#0F766E",
    "#1492A6", "#2E97CC", "#0EA5E9", "#38BDF8",
    "#C2410C", "#B91C1C", "#A16207", "#CA8A04",
    "#15803D", "#22C55E", "#BE185D", "#EC4899",
    "#4F46E5", "#6366F1", "#7E22CE", "#A855F7",
    "#111827", "#374151", "#747B8B", "#C7CAD1"
]

private struct RGBColor {
    let r: Int
    let g: Int
    let b: Int
}

private struct HSLColor {
    let h: Double
    let s: Double
    let l: Double
}

private func normalizedHexColor(_ value: String) -> String {
    let raw = value.trimmingCharacters(in: .whitespacesAndNewlines).replacingOccurrences(of: "#", with: "")
    if raw.count == 3, raw.range(of: #"^[0-9a-fA-F]{3}$"#, options: .regularExpression) != nil {
        return "#" + raw.map { "\($0)\($0)" }.joined().uppercased()
    }
    if raw.count == 6, raw.range(of: #"^[0-9a-fA-F]{6}$"#, options: .regularExpression) != nil {
        return "#\(raw.uppercased())"
    }
    return "#135BEC"
}

private func colorFromHex(_ value: String) -> Color {
    #if canImport(UIKit)
    return Color(UIColor(hex: normalizedHexColor(value)))
    #elseif canImport(AppKit)
    return Color(NSColor(hex: normalizedHexColor(value)))
    #else
    return KozmosColors.primitivesColorsTheme500
    #endif
}

private func hexToRgb(_ value: String) -> RGBColor {
    let hex = normalizedHexColor(value).dropFirst()
    let scanner = Scanner(string: String(hex))
    var int: UInt64 = 0
    scanner.scanHexInt64(&int)
    return RGBColor(
        r: Int((int >> 16) & 0xFF),
        g: Int((int >> 8) & 0xFF),
        b: Int(int & 0xFF)
    )
}

private func rgbToHex(_ rgb: RGBColor) -> String {
    String(format: "#%02X%02X%02X", clampInt(rgb.r, 0, 255), clampInt(rgb.g, 0, 255), clampInt(rgb.b, 0, 255))
}

private func rgbToHsl(_ rgb: RGBColor) -> HSLColor {
    let red = Double(rgb.r) / 255
    let green = Double(rgb.g) / 255
    let blue = Double(rgb.b) / 255
    let maxValue = max(red, green, blue)
    let minValue = min(red, green, blue)
    let lightness = (maxValue + minValue) / 2
    let delta = maxValue - minValue

    guard delta != 0 else {
        return HSLColor(h: 0, s: 0, l: round(lightness * 100))
    }

    let saturation = lightness > 0.5 ? delta / (2 - maxValue - minValue) : delta / (maxValue + minValue)
    var hue: Double
    if maxValue == red {
        hue = (green - blue) / delta + (green < blue ? 6 : 0)
    } else if maxValue == green {
        hue = (blue - red) / delta + 2
    } else {
        hue = (red - green) / delta + 4
    }

    return HSLColor(h: round(hue * 60), s: round(saturation * 100), l: round(lightness * 100))
}

private func hslToRgb(h: Double, s: Double, l: Double) -> RGBColor {
    let hue = ((h.truncatingRemainder(dividingBy: 360) + 360).truncatingRemainder(dividingBy: 360)) / 360
    let saturation = min(max(s, 0), 100) / 100
    let lightness = min(max(l, 0), 100) / 100

    guard saturation != 0 else {
        let value = Int(round(lightness * 255))
        return RGBColor(r: value, g: value, b: value)
    }

    let q = lightness < 0.5 ? lightness * (1 + saturation) : lightness + saturation - lightness * saturation
    let p = 2 * lightness - q
    func channel(_ offset: Double) -> Int {
        var t = hue + offset
        if t < 0 { t += 1 }
        if t > 1 { t -= 1 }
        let result: Double
        if t < 1 / 6 {
            result = p + (q - p) * 6 * t
        } else if t < 1 / 2 {
            result = q
        } else if t < 2 / 3 {
            result = p + (q - p) * (2 / 3 - t) * 6
        } else {
            result = p
        }
        return clampInt(Int(round(result * 255)), 0, 255)
    }

    return RGBColor(r: channel(1 / 3), g: channel(0), b: channel(-1 / 3))
}

private func clampInt(_ value: Int, _ minValue: Int, _ maxValue: Int) -> Int {
    min(max(value, minValue), maxValue)
}

/// The format box's menu, HEX, RGB or HSL: its label is the format's word,
/// filling the box, so the whole box opens it, as React's select does. The
/// picker draws the box round it.
struct KozmosColorFormatMenu: View {
    @Binding var format: KozmosColorPickerFormat

    var body: some View {
        Menu {
            Button("HEX") { format = .hex }
            Button("RGB") { format = .rgb }
            Button("HSL") { format = .hsl }
        } label: {
            Self.label(format)
        }
        // The box's word and nothing round it, whatever style is set round
        // the menu: a Mac draws an automatic Menu as AppKit's pull-down.
        .kozmosMenuTriggerStyle(hoverShape: RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
    }

    /// The format's word, filling the box. The frame and padding were the
    /// menu's once, outside its label, so it took a tap only on the word.
    static func label(_ format: KozmosColorPickerFormat) -> some View {
        Text(format.label)
            .kozmosFont(.small)
            .frame(maxWidth: .infinity)
            .frame(minHeight: 36)
            .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing100)
            .contentShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
    }
}

/// The presets in columns: a target of 44 round each swatch, as many columns
/// as leave the targets clear of one another, the first swatch of a row on
/// the start edge and the last column's on the end edge, with even spaces
/// between. The outer targets reach past those edges, by 6. A short last row
/// keeps the columns.
struct KozmosSwatchGridLayout: Layout {
    let swatch: CGFloat
    let target: CGFloat

    static func columns(_ width: CGFloat, swatch: CGFloat, target: CGFloat) -> Int {
        max(1, Int(((width + target - swatch) / target + 0.001).rounded(.down)))
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        // Asked for its ideal width, one row of all of them.
        let ideal = CGFloat(max(1, subviews.count)) * target - (target - swatch)
        let width = proposal.width.flatMap { $0.isFinite ? $0 : nil } ?? ideal
        let columns = Self.columns(width, swatch: swatch, target: target)
        return CGSize(width: width, height: CGFloat((subviews.count + columns - 1) / columns) * target)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let columns = Self.columns(bounds.width, swatch: swatch, target: target)
        let pitch = columns > 1 ? (bounds.width - swatch) / CGFloat(columns - 1) : 0
        for index in subviews.indices {
            subviews[index].place(
                at: CGPoint(x: bounds.minX + swatch / 2 + CGFloat(index % columns) * pitch,
                            y: bounds.minY + (CGFloat(index / columns) + 0.5) * target),
                anchor: .center, proposal: ProposedViewSize(width: target, height: target))
        }
    }
}
