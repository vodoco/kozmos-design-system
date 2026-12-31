import Foundation
import SwiftUI

public enum KozmosColorPickerFormat {
    case hex
    case rgb
    case hsl

    /// In the order the panel lists them.
    static let listed: [KozmosColorPickerFormat] = [.hex, .rgb, .hsl]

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

/// The colour picker's own words, in the product's language: those it draws
/// over its sliders, and those VoiceOver alone is told. English, unless you
/// pass your own.
public struct KozmosColorPickerLabels {
    /// What VoiceOver calls the square.
    public var area: String
    /// Where the colour is on it, its saturation and its lightness out of 100.
    public var areaValue: (_ saturation: Int, _ lightness: Int) -> String
    /// VoiceOver's actions on the square, each by ten.
    public var lighter: String
    public var darker: String
    public var moreSaturated: String
    public var lessSaturated: String
    /// The button over the number pad, which has no Return.
    public var done: String
    /// What the field is called where the picker has no `label`.
    public var field: String
    /// What a press on the field does, closed and open.
    public var show: String
    public var hide: String
    /// The two sliders'.
    public var hue: String
    public var opacity: String
    /// The two lists'.
    public var format: String
    public var palette: String
    /// The value boxes'.
    public var hexValue: String
    public var redValue: String
    public var greenValue: String
    public var blueValue: String
    public var hueValue: String
    public var saturationValue: String
    public var lightnessValue: String
    public var opacityValue: String
    /// A preset's, given its colour, "#135BEC".
    public var preset: (_ color: String) -> String

    public init(
        area: String = "Choose saturation and lightness",
        areaValue: @escaping (_ saturation: Int, _ lightness: Int) -> String = { "\($0) percent saturation, \($1) percent lightness" },
        lighter: String = "Lighter",
        darker: String = "Darker",
        moreSaturated: String = "More saturated",
        lessSaturated: String = "Less saturated",
        done: String = "Done",
        field: String = "Color",
        show: String = "Show color picker",
        hide: String = "Hide color picker",
        hue: String = "Hue",
        opacity: String = "Opacity",
        format: String = "Color format",
        palette: String = "Color palette",
        hexValue: String = "Hex value",
        redValue: String = "Red value",
        greenValue: String = "Green value",
        blueValue: String = "Blue value",
        hueValue: String = "Hue value",
        saturationValue: String = "Saturation value",
        lightnessValue: String = "Lightness value",
        opacityValue: String = "Opacity value",
        preset: @escaping (_ color: String) -> String = { "Use \($0)" }
    ) {
        self.area = area
        self.areaValue = areaValue
        self.lighter = lighter
        self.darker = darker
        self.moreSaturated = moreSaturated
        self.lessSaturated = lessSaturated
        self.done = done
        self.field = field
        self.show = show
        self.hide = hide
        self.hue = hue
        self.opacity = opacity
        self.format = format
        self.palette = palette
        self.hexValue = hexValue
        self.redValue = redValue
        self.greenValue = greenValue
        self.blueValue = blueValue
        self.hueValue = hueValue
        self.saturationValue = saturationValue
        self.lightnessValue = lightnessValue
        self.opacityValue = opacityValue
        self.preset = preset
    }
}

/// A colour, "#135BEC", in a field that opens a panel of ways to choose one.
///
/// In the panel the square chooses the saturation and the lightness, two
/// sliders the hue and the opacity, and each value is a field to type in.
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
///
/// `labels` are the picker's own words, in your app's language.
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
    public let labels: KozmosColorPickerLabels
    private let format: KozmosColorPickerFormat
    private let onFormatChange: ((KozmosColorPickerFormat) -> Void)?
    private let open: Binding<Bool>?
    private let onOpenChange: ((Bool) -> Void)?

    @State private var ownOpen: Bool
    @State private var currentFormat: KozmosColorPickerFormat
    /// What has been typed in the field without a panel, until it is a
    /// colour the app holds.
    @State private var draft: KozmosHexDraft?
    /// The hue, the saturation and the lightness last chosen or shown, which a
    /// hex cannot always keep (GAP-604).
    @State private var heldHsl: HSLColor?
    @FocusState private var hexFocused: Bool
    /// The value box that is typed in.
    @FocusState private var typing: KozmosColorBox?
    /// The colours of a finger that is on the square or on the hue.
    @State private var press = KozmosColorPress()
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
        showPickerPanel: Bool = true,
        labels: KozmosColorPickerLabels = KozmosColorPickerLabels()
    ) {
        self.labels = labels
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
                    .accessibilityLabel(label ?? labels.field)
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
                .accessibilityLabel(label ?? labels.field)
                .accessibilityValue(hint ?? normalizedValue)
                // Required (GAP-469), then what a press does.
                .accessibilityHint(KozmosFieldState.hint(readOnly: false, readOnlyLabel: "", inError: false, errorMessage: nil,
                                                         leading: [isOpen ? labels.hide : labels.show],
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
        // The app's colour is read afresh; a grey has no hue and keeps the
        // one that was shown.
        .onChange(of: normalizedValue) { [normalizedValue] next in
            heldHsl = .held(by: next, chosen: heldHsl ?? .held(by: normalizedValue, chosen: nil))
        }
    }

    private var pickerPanel: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            saturationLightnessArea

            hueSlider
            opacitySlider

            formatControls
                // 16 under the track: Opacity takes a finger 6 under itself,
                // and the format 4 over its box.
                .padding(.top, KozmosDimensions.primitivesLayoutSpacing50)
            paletteSelector
            presetGrid
                // The first swatches 12 under the palette, and the last 12
                // from the panel's end: their targets reach past them, by 6.
                .padding(.vertical, (Self.presetSize - Self.presetTarget) / 2)
        }
        // 12 inside the panel's line, as the web's and Android's.
        .padding(KozmosDimensions.primitivesLayoutSpacing150 + 1)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(KozmosColors.primitivesColorsBackground0)
        .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
        .overlay(
            RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                .strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1)
        )
        .kozmosElevation(KozmosShadows.semanticsElevationOverlay)
        // 8 under the field.
        .padding(.top, KozmosDimensions.primitivesLayoutSpacing100 - KozmosDimensions.primitivesLayoutSpacing75)
    }

    /// The colour area's corners: the panel's, less the 12 and the line it
    /// stands in from the panel's edge, so the two curves share a centre.
    private static var areaCorner: CGFloat {
        KozmosDimensions.semanticsRadiusControl - KozmosDimensions.primitivesLayoutSpacing150 - 1
    }

    private var saturationLightnessArea: some View {
        KozmosColorSquare(hsl: currentHsl, hue: hueColor, corner: Self.areaCorner, enabled: !drawsDisabled && !readOnly, labels: labels, moved: move)
    }

    private func move(_ move: KozmosColorSquare.Move) {
        switch move {
        case let .held(s, l): hold(HSLColor(h: currentHsl.h, s: s, l: l))
        case .lifted: lift()
        case let .stepped(s, l): change(to: HSLColor(h: currentHsl.h, s: s, l: l))
        }
    }

    /// The square's and the hue's: the app has the colour as a finger moves,
    /// and the event once it is gone, when it changed the colour. A key's and
    /// VoiceOver's are told at once.
    private func hold(_ hsl: HSLColor) {
        press.hold(Self.hex(hsl), over: normalizedValue)
        change(to: hsl, tells: false)
    }

    private func lift() {
        if let colour = press.end() { tell(colour) }
        typing = nil
    }

    /// Every hue, from red round to red.
    static let hues = ["#FF0000", "#FFFF00", "#00FF00", "#00FFFF", "#0000FF", "#FF00FF", "#FF0000"].map(colorFromHex)

    private var hueSlider: some View {
        let hue = Binding(get: { currentHsl.h }, set: { next in
            let now = currentHsl
            hold(HSLColor(h: next, s: now.s, l: now.l))
        })
        var slider = KozmosSlider(value: hue, range: 0...360, label: labels.hue, formatValue: { "\(Int($0))" }, step: 1, onValueCommit: { _ in lift() })
        slider.lifted = lift
        return painted(slider, Self.hues)
    }

    /// From nothing of the colour to all of it, over the page's ground.
    private var opacitySlider: some View {
        painted(KozmosSlider(value: $alpha, range: 0...100, label: labels.opacity, step: 1, onValueCommit: { _ in typing = nil }), [color.opacity(0), color])
    }

    /// Hue and Opacity: Kozmos's own slider, its label 6 over its thumb, its
    /// track the scale it chooses from. VoiceOver moves it by a tenth, as it
    /// did. A finger has 18 over it and 6 under, so that what stands under it
    /// has its own 44. Moved, it takes the reader out of a value box, as the
    /// square and a preset do.
    private func painted(_ slider: KozmosSlider, _ paint: [Color]) -> some View {
        var slider = slider
        slider.paint = paint
        slider.reach = KozmosSliderReach(over: 18)
        slider.spokenStep = (slider.scale.range.upperBound - slider.scale.range.lowerBound) / 10
        return slider.disabled(disabled || readOnly)
    }

    /// The format and the values, on one row that they fill between them.
    private var formatControls: some View {
        KozmosColorValuesLayout(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            KozmosColorPanelSelect(
                name: labels.format, chosen: currentFormat.label, options: KozmosColorPickerFormat.listed.map(\.label),
                inset: KozmosDimensions.primitivesLayoutSpacing100, drawsDisabled: drawsDisabled, readOnly: readOnly
            ) { label in
                if let next = KozmosColorPickerFormat.listed.first(where: { $0.label == label }) { chosenFormat.wrappedValue = next }
            }
            .layoutValue(key: KozmosColorValueWidth.self, value: KozmosColorValueWidth(least: 72, grows: false))

            ForEach(channels) { channel in
                valueBox(channel)
                    .layoutValue(key: KozmosColorValueWidth.self, value: KozmosColorValueWidth(least: channel.kind == .hex ? 96 : 44))
            }
            valueBox(Channel(id: .opacity, name: labels.opacityValue, words: "\(Int(min(max(alpha, 0), 100).rounded()))", kind: .number(most: 100)) { alpha = Self.number($0) })
                .layoutValue(key: KozmosColorValueWidth.self, value: KozmosColorValueWidth(least: 44))
        }
        #if os(iOS)
        .toolbar {
            if let typing, typing != .hex {
                KozmosNumberPadDone(words: labels.done) { self.typing = nil }
            }
        }
        #endif
    }

    /// One of the values. Its name is what VoiceOver says it is.
    private struct Channel: Identifiable {
        let id: KozmosColorBox
        let name: String
        let words: String
        let kind: KozmosColorValueKind
        let take: (String) -> Void
    }

    private static func number(_ words: String) -> Double { Double(words) ?? 0 }

    /// A value, in a field to type in; read only, words to read.
    @ViewBuilder private func valueBox(_ channel: Channel) -> some View {
        if readOnly && !drawsDisabled {
            boxed(channel.words)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(channel.name)
                .accessibilityValue(channel.words)
                .accessibilityAddTraits(.isStaticText)
        } else {
            typedBox(channel)
                // 44 to a finger, all of it the field's.
                .padding(.vertical, Self.boxReach)
                .kozmosFieldPress { if !drawsDisabled { typing = channel.id } }
                .padding(.vertical, -Self.boxReach)
                .disabled(drawsDisabled)
        }
    }

    /// How far a finger has a box over it and under it: 36 of its 44 are drawn.
    private static let boxReach: CGFloat = 4

    /// At rest the box's own words are drawn, and not the field's, which stand
    /// a third of a point to their left.
    private func typedBox(_ channel: Channel) -> some View {
        let isTyping = typing == channel.id
        let field = KozmosColorValueField(box: channel.id, name: channel.name, standing: channel.words, kind: channel.kind, ink: textColor, typing: $typing, take: channel.take)
        return boxed(channel.words, hidden: isTyping)
            .accessibilityHidden(true)
            .overlay { field.padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing100) }
            #if os(iOS)
            .background { if isTyping { KozmosOverKeyboard() } }
            #endif
    }

    private func boxed(_ words: String, hidden: Bool = false) -> some View {
        Text(verbatim: words)
            .monospacedDigit()
            .kozmosFont(.small)
            .foregroundColor(textColor)
            .lineLimit(1)
            .opacity(hidden ? 0 : 1)
            .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing100)
            .frame(maxWidth: .infinity, minHeight: 36)
            .background(fieldBackgroundColor)
            .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
            .overlay(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                    .strokeBorder(KozmosColors.semanticsBorderInput, lineWidth: 1)
            )
    }

    /// The palette the presets are of: a list of one, as on the web.
    private var paletteSelector: some View {
        KozmosColorPanelSelect(name: labels.palette, chosen: paletteLabel, options: [paletteLabel], drawsDisabled: drawsDisabled, readOnly: readOnly)
    }

    private var presetGrid: some View {
        // Swatches of 32, each in a 44 target of its own, from one edge of the
        // panel's contents to the other.
        KozmosSwatchGridLayout(swatch: Self.presetSize, target: Self.presetTarget) {
            ForEach(presets.map(normalizedHexColor), id: \.self) { preset in
                Button(action: {
                    typing = nil
                    commitValue(preset)
                }) {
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
                .accessibilityLabel(labels.preset(preset))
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
        .held(by: normalizedValue, chosen: heldHsl)
    }

    private var channels: [Channel] {
        switch currentFormat {
        case .hex:
            return [Channel(id: .hex, name: labels.hexValue, words: normalizedValue, kind: .hex) { commitValue($0) }]
        case .rgb:
            let rgb = hexToRgb(normalizedValue)
            func channel(_ id: KozmosColorBox, _ name: String, _ part: WritableKeyPath<RGBColor, Int>) -> Channel {
                Channel(id: id, name: name, words: "\(rgb[keyPath: part])", kind: .number(most: 255)) { typed in
                    var next = rgb
                    next[keyPath: part] = Int(Self.number(typed))
                    commitValue(rgbToHex(next))
                }
            }
            return [channel(.red, labels.redValue, \.r), channel(.green, labels.greenValue, \.g), channel(.blue, labels.blueValue, \.b)]
        case .hsl:
            let hsl = currentHsl
            func channel(_ id: KozmosColorBox, _ name: String, _ part: WritableKeyPath<HSLColor, Double>, most: Int) -> Channel {
                Channel(id: id, name: name, words: "\(Int(hsl[keyPath: part]))", kind: .number(most: most)) { typed in
                    var next = hsl
                    next[keyPath: part] = Self.number(typed)
                    change(to: next)
                }
            }
            return [channel(.hue, labels.hueValue, \.h, most: 360), channel(.saturation, labels.saturationValue, \.s, most: 100),
                    channel(.lightness, labels.lightnessValue, \.l, most: 100)]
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
                .accessibilityLabel(label ?? labels.field)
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
        let next = normalizedHexColor(nextValue)
        // A grey keeps the hue, whichever control chose it.
        heldHsl = .held(by: next, chosen: currentHsl)
        value = next
        tell(next)
    }

    /// A colour of the square's, the hue's or a value box's. On black, white or a grey it
    /// can be held with no change to the colour, and then nobody is told.
    private func change(to hsl: HSLColor, tells: Bool = true) {
        let next = Self.hex(hsl)
        // An app that is late still shows the colour before the last one it
        // was given: back to that one is a change too.
        let isLate = heldHsl.map { $0 != currentHsl } ?? false
        heldHsl = hsl
        guard isLate || next != normalizedValue else { return }
        value = next
        if tells { tell(next) }
    }

    private func tell(_ colour: String) {
        trackEvent(KozmosAnalyticsEvent(eventName: "color_changed", component: "ColorPicker", properties: ["value": colour]))
    }

    static func hex(_ hsl: HSLColor) -> String {
        rgbToHex(hslToRgb(h: hsl.h, s: hsl.s, l: hsl.l))
    }
}

/// The colour a finger began from, and the last it chose. Not a value of the
/// view's: a key moves a slider and is done with it in one event, in which a
/// `State` still reads as it did before.
final class KozmosColorPress {
    private var from: String?
    private var to: String?

    func hold(_ colour: String, over standing: String) {
        from = from ?? standing
        to = colour
    }

    /// The finger is gone: the colour it leaves, if that is another.
    func end() -> String? {
        defer { from = nil; to = nil }
        return from == to ? nil : to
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

/// How wide a box of the values' row is.
private struct KozmosColorValueWidth: LayoutValueKey {
    static let defaultValue = KozmosColorValueWidth()

    /// The least, and never less than its words need.
    var least: CGFloat = 0
    /// Whether it takes a share of what the row has left.
    var grows = true
}

/// The open picker's format and values, as the web's row lays them out
/// (`flex-wrap`): as many on a line as fit at their least widths, and what is
/// left shared evenly among those that grow. What does not fit, at the
/// largest text sizes, fills the next line. Placement is logical; SwiftUI
/// mirrors it right to left.
private struct KozmosColorValuesLayout: Layout {
    let spacing: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        arrange(width: proposal.width, subviews).size
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        // Arranged for the width offered, as the size was.
        for (subview, frame) in zip(subviews, arrange(width: proposal.width ?? bounds.width, subviews).frames) {
            subview.place(at: CGPoint(x: bounds.minX + frame.minX, y: bounds.minY + frame.minY), anchor: .topLeading,
                          proposal: ProposedViewSize(frame.size))
        }
    }

    private func arrange(width offered: CGFloat?, _ subviews: Subviews) -> (size: CGSize, frames: [CGRect]) {
        let boxes = subviews.map { $0[KozmosColorValueWidth.self] }
        let least = subviews.indices.map { max(boxes[$0].least, subviews[$0].sizeThatFits(.unspecified).width.rounded(.up)) }
        // Asked for its ideal width, one line of them.
        let width = offered.flatMap { $0.isFinite ? $0 : nil } ?? least.reduce(0, +) + spacing * CGFloat(max(0, least.count - 1))
        var lines: [[Int]] = []
        var taken: CGFloat = 0
        for index in subviews.indices {
            if !lines.isEmpty, taken + spacing + least[index] <= width + 0.001 {
                lines[lines.count - 1].append(index)
                taken += spacing + least[index]
            } else {
                lines.append([index])
                taken = least[index]
            }
        }
        var frames: [CGRect] = []
        var y: CGFloat = 0
        for line in lines {
            let left = width - line.map { least[$0] }.reduce(0, +) - spacing * CGFloat(line.count - 1)
            let growing = line.filter { boxes[$0].grows }.count
            let share = growing > 0 ? max(0, left) / CGFloat(growing) : 0
            let widths = line.map { min(width, least[$0] + (boxes[$0].grows ? share : 0)) }
            let heights = zip(line, widths).map { subviews[$0].sizeThatFits(ProposedViewSize(width: $1, height: nil)).height }
            let height = heights.max() ?? 0
            var x: CGFloat = 0
            for (boxWidth, boxHeight) in zip(widths, heights) {
                frames.append(CGRect(x: x, y: y + (height - boxHeight) / 2, width: boxWidth, height: boxHeight))
                x += boxWidth + spacing
            }
            y += height + spacing
        }
        return (CGSize(width: width, height: max(0, y - spacing)), frames)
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
    var r: Int
    var g: Int
    var b: Int
}

struct HSLColor: Equatable {
    var h: Double
    var s: Double
    var l: Double

    /// A colour's, as it was last chosen while the colour is still the one
    /// that gives, as React's `colorPickerHeldHsl`. Eight bits a channel hold
    /// fewer colours than there are steps here, so read back from the hex a
    /// dark colour's can be the step before, a hue of 360 is 0, and black,
    /// white and every grey have no hue at all (GAP-604). A grey chosen some
    /// other way keeps the hue, which colours it once it has a saturation.
    static func held(by hex: String, chosen: HSLColor?) -> HSLColor {
        let read = rgbToHsl(hexToRgb(hex))
        guard let chosen else { return read }
        if KozmosColorPicker.hex(chosen) == normalizedHexColor(hex) { return chosen }
        return read.s == 0 ? HSLColor(h: chosen.h, s: 0, l: read.l) : read
    }
}

func normalizedHexColor(_ value: String) -> String {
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

/// A list in the picker's panel, its format's or its palette's: the phone's own
/// Select, drawn 36 tall as the value boxes are and 44 to touch. The option
/// already chosen, chosen again, tells nothing.
struct KozmosColorPanelSelect: View {
    let name: String
    let chosen: String
    let options: [String]
    var inset = KozmosDimensions.primitivesLayoutSpacing150
    var drawsDisabled = false
    var readOnly = false
    var choose: (String) -> Void = { _ in }

    /// What its box takes over it and under it for a finger.
    private static var reach: CGFloat { (44 - 36) / 2 }

    var body: some View {
        KozmosSelect(disabled: drawsDisabled || readOnly) {
            field.padding(.vertical, Self.reach)
        } content: {
            ForEach(options, id: \.self) { option in
                KozmosSelectItem(value: option, label: option, selection: selection)
            }
            // The picker's own events say what changed.
            .environment(\.kozmosAnalytics) { _ in }
        }
        .padding(.vertical, -Self.reach)
    }

    var selection: Binding<String> {
        Binding(get: { chosen }, set: { if $0 != chosen { choose($0) } })
    }

    /// The box, as it is drawn.
    var field: KozmosSelectField {
        var field = KozmosSelectField(value: chosen, placeholder: "", disabled: drawsDisabled)
        field.inPanel = KozmosSelectField.InPanel(name: name, inset: inset, readOnly: readOnly)
        return field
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
