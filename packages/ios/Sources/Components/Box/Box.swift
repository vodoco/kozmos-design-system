import SwiftUI

public struct KozmosBox<Content: View>: View {
    let content: Content
    
    public init(@ViewBuilder content: () -> Content) {
        self.content = content()
    }
    
    public var body: some View {
        content
    }
}

/// The box's name before decision 274 (the owner's ruling of 20 Dec 2026),
/// kept for one minor release.
@available(*, deprecated, renamed: "KozmosBox")
public typealias Box<Content: View> = KozmosBox<Content>
