import SwiftUI
import Figma

struct KozmosDialogBasicConnect: FigmaConnect {
    let component = KozmosDialog<EmptyView>.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=143-13060"
    var variant = ["Content": "Basic"]

    @FigmaString("Title Text")
    var title: String = "Edit profile"

    @FigmaString("Description Text")
    var description: String = "Make changes to your profile here."

    @FigmaString("Body Text")
    var bodyText: String = "Use dialog body content for a short task, form, or confirmation."

    // Decision 245 (GAP-360): the close, shown by default.
    @FigmaBoolean("Show Close")
    var showsCloseButton: Bool = true

    // GAP-531: the status the dialog is about.
    @FigmaEnum(
        "Tone",
        mapping: [
            "Default": KozmosDialogTone.default,
            "Warning": KozmosDialogTone.warning,
            "Critical": KozmosDialogTone.critical,
            "Success": KozmosDialogTone.success,
            "Info": KozmosDialogTone.info
        ]
    )
    var tone: KozmosDialogTone = .default

    var body: some View {
        KozmosDialog(
            isPresented: .constant(true),
            title: self.title,
            description: self.description,
            bodyText: self.bodyText,
            showsCloseButton: self.showsCloseButton,
            tone: self.tone
        )
    }
}

struct KozmosDialogFormConnect: FigmaConnect {
    let component = KozmosDialog<EmptyView>.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=143-13060"
    var variant = ["Content": "Form"]

    @FigmaString("Title Text")
    var title: String = "Edit profile"

    @FigmaString("Description Text")
    var description: String = "Make changes to your profile here."

    @FigmaString("Body Text")
    var bodyText: String = "Use dialog body content for a short task, form, or confirmation."

    // Decision 245 (GAP-360): the close, shown by default.
    @FigmaBoolean("Show Close")
    var showsCloseButton: Bool = true

    var body: some View {
        KozmosDialog(
            isPresented: .constant(true),
            title: self.title,
            description: self.description,
            bodyText: self.bodyText,
            primaryActionTitle: "Save changes",
            showsCloseButton: self.showsCloseButton,
            onPrimaryAction: {}
        )
    }
}

struct KozmosDialogFooterConnect: FigmaConnect {
    let component = KozmosDialog<EmptyView>.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=143-13060"
    var variant = ["Content": "Footer"]

    @FigmaString("Title Text")
    var title: String = "Review changes"

    @FigmaString("Description Text")
    var description: String = "Confirm the details before continuing."

    @FigmaString("Body Text")
    var bodyText: String = "Use dialog body content for a short task, form, or confirmation."

    // Decision 245 (GAP-360): the close, shown by default.
    @FigmaBoolean("Show Close")
    var showsCloseButton: Bool = true

    // GAP-531: the status the dialog is about.
    @FigmaEnum(
        "Tone",
        mapping: [
            "Default": KozmosDialogTone.default,
            "Warning": KozmosDialogTone.warning,
            "Critical": KozmosDialogTone.critical,
            "Success": KozmosDialogTone.success,
            "Info": KozmosDialogTone.info
        ]
    )
    var tone: KozmosDialogTone = .default

    var body: some View {
        KozmosDialog(
            isPresented: .constant(true),
            title: self.title,
            description: self.description,
            bodyText: self.bodyText,
            primaryActionTitle: "Save changes",
            secondaryActionTitle: "Cancel",
            showsCloseButton: self.showsCloseButton,
            onPrimaryAction: {},
            onSecondaryAction: {},
            tone: self.tone
        )
    }
}

// Decision 195, GAP-214: an illustration above the title, out to the
// dialog's edges and top corners.
struct KozmosDialogMediaConnect: FigmaConnect {
    let component = KozmosDialog<EmptyView>.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=143-13060"
    var variant = ["Content": "Media"]

    @FigmaString("Title Text")
    var title: String = "Edit profile"

    @FigmaString("Description Text")
    var description: String = "Make changes to your profile here."

    @FigmaString("Body Text")
    var bodyText: String = "Use dialog body content for a short task, form, or confirmation."

    // Decision 245 (GAP-360): the close, shown by default.
    @FigmaBoolean("Show Close")
    var showsCloseButton: Bool = true

    var body: some View {
        KozmosDialog(
            isPresented: .constant(true),
            title: self.title,
            description: self.description,
            bodyText: self.bodyText,
            showsCloseButton: self.showsCloseButton
        )
        .media(bleeds: true) {
            Image("Illustration")
                .resizable()
                .scaledToFill()
                .frame(height: 160)
                .clipped()
        }
    }
}

// Decision 202, GAP-259: the window less 16 on each side, for media shown
// large.
struct KozmosDialogFullConnect: FigmaConnect {
    let component = KozmosDialog<EmptyView>.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=143-13060"
    var variant = ["Content": "Full"]

    @FigmaString("Title Text")
    var title: String = "Edit profile"

    @FigmaString("Description Text")
    var description: String = "Make changes to your profile here."

    @FigmaString("Body Text")
    var bodyText: String = "Use dialog body content for a short task, form, or confirmation."

    // Decision 245 (GAP-360): the close, shown by default.
    @FigmaBoolean("Show Close")
    var showsCloseButton: Bool = true

    var body: some View {
        KozmosDialog(
            isPresented: .constant(true),
            title: self.title,
            description: self.description,
            bodyText: self.bodyText,
            showsCloseButton: self.showsCloseButton,
            size: .full
        )
    }
}
