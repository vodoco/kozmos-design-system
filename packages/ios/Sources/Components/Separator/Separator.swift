import SwiftUI

/// A line between two things: 1 pt of the subtle border, as every other edge
/// is. SwiftUI's own `Divider` is a third of a point of the system's
/// translucent grey, which a colour laid over it tints and does not replace.
public struct KozmosSeparator: View {
    let orientation: Axis
    
    public init(orientation: Axis = .horizontal) {
        self.orientation = orientation
    }
    
    public var body: some View {
        if orientation == .horizontal {
            Rectangle().fill(KozmosColors.semanticsBorderSubtle)
                .frame(height: 1)
        } else {
            Rectangle().fill(KozmosColors.semanticsBorderSubtle)
                .frame(width: 1)
                .frame(maxHeight: .infinity)
        }
    }
}
