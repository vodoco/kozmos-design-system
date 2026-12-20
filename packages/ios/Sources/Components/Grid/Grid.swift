import SwiftUI

/// Kozmos's grid: equal columns, two unless `cols` says otherwise. Named
/// KozmosGrid since decision 274. While the deprecated `Grid` alias below
/// stays, an app that imports SwiftUI and Kozmos still has two `Grid`s and
/// writes `SwiftUI.Grid` for SwiftUI's; once the alias is removed, it has one.
public struct KozmosGrid<Content: View>: View {
    let cols: Int
    let spacing: CGFloat
    let content: Content
    
    public init(
        cols: Int = 2,
        spacing: CGFloat = 16,
        @ViewBuilder content: () -> Content
    ) {
        self.cols = cols
        self.spacing = spacing
        self.content = content()
    }
    
    public var body: some View {
        let columns = Array(repeating: GridItem(.flexible(), spacing: spacing), count: cols)
        
        LazyVGrid(columns: columns, spacing: spacing) {
            content
        }
    }
}

/// The grid's name before decision 274 (the owner's ruling of 20 Dec 2026),
/// kept for one minor release: SwiftUI has a `Grid` of its own.
@available(*, deprecated, renamed: "KozmosGrid")
public typealias Grid<Content: View> = KozmosGrid<Content>
