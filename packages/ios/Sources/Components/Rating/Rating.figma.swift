import SwiftUI
import Figma

// State is the form. Default is the control, whole stars bound to an Int;
// Readonly is a score, which the set draws to the nearest half on the stars
// (decision 181) and `init(rating:)` takes as a Double.
struct KozmosRatingConnect: FigmaConnect {
    let component = KozmosRating.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=512-39747"
    var variant = ["State": "Default"]

    @FigmaEnum(
        "Value",
        mapping: [
            "0": 0,
            "1": 1,
            "2": 2,
            "3": 3,
            "4": 4,
            "5": 5
        ]
    )
    var value: Int = 3

    @FigmaEnum(
        "Scale",
        mapping: [
            "Stars": KozmosRatingVariant.stars,
            "Thumbs": KozmosRatingVariant.thumbs
        ]
    )
    var scale: KozmosRatingVariant = .stars

    // GAP-507: a rating in a line of small controls.
    @FigmaEnum(
        "Size",
        mapping: [
            "Default": KozmosRatingSize.default,
            "Small": KozmosRatingSize.sm
        ]
    )
    var size: KozmosRatingSize = .default

    // And thumbs up before thumbs down.
    @FigmaEnum("ThumbsUpFirst", mapping: ["False": false, "True": true])
    var thumbsUpFirst: Bool = false

    var body: some View {
        KozmosRating(
            value: .constant(self.value),
            variant: self.scale,
            max: 5,
            size: self.size,
            thumbsUpFirst: self.thumbsUpFirst
        )
    }
}

struct KozmosRatingReadonlyConnect: FigmaConnect {
    let component = KozmosRating.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=512-39747"
    var variant = ["Scale": "Stars", "State": "Readonly"]

    @FigmaEnum(
        "Value",
        mapping: [
            "0": 0,
            "0.5": 0.5,
            "1": 1,
            "1.5": 1.5,
            "2": 2,
            "2.5": 2.5,
            "3": 3,
            "3.5": 3.5,
            "4": 4,
            "4.5": 4.5,
            "5": 5
        ]
    )
    var rating: Double = 4.5

    // GAP-507: a rating in a line of small controls.
    @FigmaEnum(
        "Size",
        mapping: [
            "Default": KozmosRatingSize.default,
            "Small": KozmosRatingSize.sm
        ]
    )
    var size: KozmosRatingSize = .default

    var body: some View {
        KozmosRating(
            rating: self.rating,
            max: 5,
            size: self.size
        )
    }
}

// The answer to a choice of two, read: it is whole, so it is `init(value:)`.
struct KozmosRatingThumbsReadonlyConnect: FigmaConnect {
    let component = KozmosRating.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=512-39747"
    var variant = ["Scale": "Thumbs", "State": "Readonly"]

    @FigmaEnum("Value", mapping: ["0": 0, "1": 1, "2": 2])
    var value: Int = 2

    // GAP-507: a rating in a line of small controls.
    @FigmaEnum(
        "Size",
        mapping: [
            "Default": KozmosRatingSize.default,
            "Small": KozmosRatingSize.sm
        ]
    )
    var size: KozmosRatingSize = .default

    var body: some View {
        KozmosRating(
            value: .constant(self.value),
            variant: .thumbs,
            readOnly: true,
            size: self.size
        )
    }
}
