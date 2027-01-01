import SwiftUI

/// A label, a description and a message round a control that draws none of
/// its own. It only draws: each is text beside the control for VoiceOver, and
/// the control names itself, unless `group` says otherwise.
///
/// `labelAction { }` stands at the end of the label's line in place of
/// `optionalText`, a link or a button for the field, in its words: 12 on a 20
/// line, in foreground/400. Its touch target is its own.
///
/// `group` is for several controls under one label, each with its own:
/// VoiceOver is given one group named `label`, as React's `role="group"` is,
/// and the label it draws is not said a second time. `hideLabel` keeps a
/// group's name.
///
/// `count` is the words of a character count, "28/512", at the start of the
/// message's line: "28/512 · Please enter at least 50 characters.", or alone.
///
/// `mixed` says the control stands for several values that differ (GAP-153,
/// `KozmosMixedValue`). The control draws `mixedLabel` in place of a value and
/// the wrapper draws nothing: it says the words, once, after the control.
/// Empty, it says none, for a control that says them itself. `onResetMixed`
/// draws `resetMixedLabel` under the control while it is not mixed and not
/// disabled; pressed, VoiceOver goes to the control before it is called. Give
/// it for as long as the field stands for several values, mixed or edited: a
/// field given one as it is first typed in loses its keyboard. Leave it nil
/// while the control is read only.
public struct KozmosFieldWrapper<Content: View>: View {
    public let label: String?
    public let description: String?
    public let optionalText: String?
    public let required: Bool
    public let hideLabel: Bool
    public let status: KozmosInputStatus
    public let error: Bool
    public let helperText: String?
    public let errorMessage: String?
    public let group: Bool
    public let count: String?
    public let mixed: Bool
    public let mixedLabel: String
    public let onResetMixed: (() -> Void)?
    public let resetMixedLabel: String
    private let content: Content
    private var labelActionView: AnyView?
    @AccessibilityFocusState private var controlFocused: Bool
    /// The field in it is named by its hidden label (GAP-493).
    @State private var hiddenLabelTaken = false
    @Environment(\.isEnabled) private var isEnabled

    public init(
        label: String? = nil,
        description: String? = nil,
        optionalText: String? = nil,
        required: Bool = false,
        hideLabel: Bool = false,
        status: KozmosInputStatus = .default,
        error: Bool = false,
        helperText: String? = nil,
        errorMessage: String? = nil,
        group: Bool = false,
        count: String? = nil,
        mixed: Bool = false,
        mixedLabel: String = KozmosMixedValue.label,
        onResetMixed: (() -> Void)? = nil,
        resetMixedLabel: String = KozmosMixedValue.resetLabel,
        @ViewBuilder content: () -> Content
    ) {
        self.label = label
        self.description = description
        self.optionalText = optionalText
        self.required = required
        self.hideLabel = hideLabel
        self.status = status
        self.error = error
        self.helperText = helperText
        self.errorMessage = errorMessage
        self.group = group
        self.count = count
        self.mixed = mixed
        self.mixedLabel = mixedLabel
        self.onResetMixed = onResetMixed
        self.resetMixedLabel = resetMixedLabel
        self.content = content()
    }

    /// At the end of the label's line, a link or a button for the field, in
    /// the optional text's place (GAP-424), as React's `labelAction`. It is
    /// drawn where the label is hidden, too.
    public func labelAction<V: View>(@ViewBuilder _ action: () -> V) -> Self {
        var copy = self
        copy.labelActionView = AnyView(action())
        return copy
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            if shouldShowLabelRow {
                labelRow
            }

            KozmosFieldDescription(description)

            control
                .environment(\.kozmosHiddenFieldLabel, hiddenLabel)
                .onPreferenceChange(KozmosHiddenLabelTaken.self) { hiddenLabelTaken = $0 }

            if KozmosMixedValue.showsReset(mixed: mixed, onReset: onResetMixed, disabled: !isEnabled) {
                KozmosMixedReset(label: resetMixedLabel) {
                    // The reset goes as the field turns mixed again: VoiceOver
                    // goes to the control, read with its several values.
                    controlFocused = true
                    onResetMixed?()
                }
            }

            if let messageLine {
                Text(messageLine)
                    .kozmosFont(.small)
                    .foregroundColor(supportingTextColor)
                    .fixedSize(horizontal: false, vertical: true)
                    // Before the message, so after the control.
                    .background(alignment: .topLeading) { mixedWords }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        // Behind the field, so before it.
        .background(alignment: .topLeading) { hiddenWords }
        .overlay(alignment: .bottomLeading) {
            if messageLine == nil { mixedWords }
        }
        .kozmosNamedRegion(group ? label : nil)
    }

    private var labelRow: some View {
        // React's `gap-3`: a long label's words end 12 short of what is at
        // its line's end, which keeps its own width.
        HStack(alignment: .firstTextBaseline, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            Group {
                // A group carries this name; heard here too, it is said
                // twice. Never `.accessibilityHidden(false)`: that is said
                // of the mark in it as well, which is hidden.
                if group {
                    labelWords.accessibilityHidden(true)
                } else {
                    labelWords
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)

            if let labelActionView {
                labelActionView
                    .kozmosFont(.captionOnLabel)
                    .foregroundColor(KozmosColors.primitivesColorsForeground400)
                    .layoutPriority(1)
            } else if let optionalDisplayText {
                Text(optionalDisplayText)
                    .kozmosFont(.captionOnLabel)
                    .foregroundColor(KozmosColors.primitivesColorsForeground400)
                    .layoutPriority(1)
            }
        }
    }

    private var labelWords: some View {
        HStack(alignment: .firstTextBaseline, spacing: KozmosFieldLabel.markSpacing) {
            if let drawnLabel {
                KozmosFieldLabel(text: drawnLabel, required: marked, color: labelColor)
            } else if marked {
                KozmosFieldLabel.mark()
            }
        }
    }

    /// The control, held for VoiceOver where a reset can give it back. Never
    /// one view while the reset is drawn and another while it is not: a field
    /// being typed in would be made anew, without its keyboard.
    @ViewBuilder private var control: some View {
        if onResetMixed != nil {
            content.accessibilityFocused($controlFocused)
        } else {
            content
        }
    }

    /// The label it does not draw, for the field in it: a group's names the
    /// group.
    private var hiddenLabel: String? { hideLabel && !group ? KozmosFieldState.name(label, orHidden: nil) : nil }

    /// A hidden label no field took as its name, before a control of the
    /// app's own: said, as React's is read, and not drawn (GAP-493).
    @ViewBuilder private var hiddenWords: some View {
        if let hiddenLabel, !hiddenLabelTaken { Self.said(hiddenLabel) }
    }

    /// Words VoiceOver reads and nobody sees.
    private static func said(_ words: String) -> some View {
        Color.clear
            .frame(width: 1, height: 1)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: words))
            .allowsHitTesting(false)
    }

    /// What a mixed field says and does not draw. Never put on the control:
    /// several controls in one wrapper would each say it, and a view that
    /// came and went with `mixed` would take a field's keyboard with it.
    @ViewBuilder private var mixedWords: some View {
        if mixed, !mixedLabel.isEmpty { Self.said(mixedLabel) }
    }

    /// `errorMessage` alone is an error too, as in every other field: React's
    /// `error` is the words themselves (GAP-581).
    private var effectiveStatus: KozmosInputStatus {
        KozmosFieldState.inError(error, message: errorMessage) ? .error : status
    }

    /// The count, then the message, on one line: React's FieldWrapper.
    var messageLine: String? {
        KozmosFieldMessageLine.text(count: count, message: errorMessage ?? helperText)
    }

    private var drawnLabel: String? {
        hideLabel ? nil : label
    }

    private var marked: Bool {
        required && !hideLabel
    }

    private var shouldShowLabelRow: Bool {
        labelActionView != nil || (!hideLabel && (label != nil || optionalDisplayText != nil))
    }

    private var optionalDisplayText: String? {
        guard !required, !hideLabel else { return nil }
        guard let optionalText = optionalText, !optionalText.isEmpty else { return nil }
        return optionalText
    }

    private var labelColor: Color {
        effectiveStatus.fieldWords ?? KozmosInk.default
    }

    private var supportingTextColor: Color {
        effectiveStatus.fieldWords ?? KozmosColors.primitivesColorsForeground400
    }
}

public typealias KozmosFormField<Content: View> = KozmosFieldWrapper<Content>
