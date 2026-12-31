#if os(iOS)
import CoreGraphics
import SwiftUI
import UIKit

/// The texts a view draws, each with its words, its size, its weight and the
/// place of every line: read from the drawing, not from the source.
///
/// SwiftUI draws each text into a layer. Asked to draw into a PDF, that layer
/// writes the glyphs as text: the font's size, its name, which carries the
/// weight, and where each line stands. So a part is hosted in a window as an
/// app hosts it, scroll views and text fields included, and read back.
struct DrawnText: CustomStringConvertible {
    /// The words, a space between two lines.
    var words: String
    /// The font's size in points, at the text size it was drawn at.
    let size: CGFloat
    /// The CSS weight: 400, 500, 600 or 700.
    let weight: Int
    let mono: Bool
    /// The baseline of each line, from the top of the view.
    var baselines: [CGFloat]
    /// Where the first line starts, from the view's left.
    let x: CGFloat

    /// How far apart the lines stand, or nil for a text of one line.
    var pitch: CGFloat? {
        guard baselines.count > 1, let first = baselines.first, let last = baselines.last else { return nil }
        return (last - first) / CGFloat(baselines.count - 1)
    }

    var description: String {
        let lines = pitch.map { String(format: ", %d lines %.2f apart", baselines.count, $0) } ?? ""
        return String(format: "\"%@\" %g/%d%@%@", words, (size * 100).rounded() / 100, weight, mono ? " mono" : "", lines)
    }
}

enum DrawnTexts {
    /// Hosts `view` in a window of its own and reads its texts, top to bottom.
    /// `size` is the window's; the view takes its own height from the top.
    /// Where a part comes in a later turn of the main queue, `enough` says when
    /// it is there: the read goes on until then, or for 3 s, and gives what is
    /// drawn at the end of it.
    @MainActor
    static func read<V: View>(
        _ view: V,
        width: CGFloat = 390,
        height: CGFloat = 844,
        at textSize: DynamicTypeSize = .large,
        settle: TimeInterval = 0.05,
        until enough: ([DrawnText]) -> Bool = { _ in true }
    ) -> [DrawnText] {
        let bounds = CGRect(x: 0, y: 0, width: width, height: height)
        let window = UIWindow(frame: bounds)
        let host = UIHostingController(rootView: view.dynamicTypeSize(textSize).frame(
            maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading))
        if #available(iOS 16.4, *) { host.safeAreaRegions = [] }
        window.rootViewController = host
        window.isHidden = false
        window.frame = bounds
        window.layoutIfNeeded()
        RunLoop.main.run(until: Date().addingTimeInterval(settle))
        window.layoutIfNeeded()
        defer { window.isHidden = true; window.rootViewController = nil }
        let deadline = Date().addingTimeInterval(3)
        var texts = read(layersOf: window)
        while !enough(texts), Date() < deadline {
            RunLoop.main.run(until: Date().addingTimeInterval(0.05))
            window.layoutIfNeeded()
            texts = read(layersOf: window)
        }
        return texts
    }

    /// The texts every layer of a window draws.
    @MainActor
    static func read(layersOf window: UIWindow) -> [DrawnText] {
        var texts: [DrawnText] = []
        let height = window.bounds.height
        func visit(_ layer: CALayer) {
            guard !layer.isHidden, layer.opacity > 0 else { return }
            if layer.contents != nil || layer.delegate is UIView {
                let origin = layer.convert(CGPoint.zero, to: window.layer)
                let data = NSMutableData()
                UIGraphicsBeginPDFContextToData(data, window.bounds, nil)
                UIGraphicsBeginPDFPage()
                if let context = UIGraphicsGetCurrentContext() {
                    context.translateBy(x: origin.x - layer.bounds.minX, y: origin.y - layer.bounds.minY)
                    layer.draw(in: context)
                }
                UIGraphicsEndPDFContext()
                texts += PDFTextReader.lines(in: data as Data, height: height)
            }
            for sublayer in layer.sublayers ?? [] { visit(sublayer) }
        }
        visit(window.layer)
        return texts.sorted { ($0.baselines[0], $0.x) < ($1.baselines[0], $1.x) }
    }
}

/// Reads the text a PDF page shows: every run's words, font and place.
private final class PDFTextReader {
    private struct PDFFont { let weight: Int; let mono: Bool; let wide: Bool; let words: [Int: String] }
    private struct State { var matrix = CGAffineTransform.identity; var font: PDFFont?; var fontSize: CGFloat = 0 }

    private var state = State()
    private var stack: [State] = []
    private var textMatrix = CGAffineTransform.identity
    private var lineMatrix = CGAffineTransform.identity
    private var fonts: [String: PDFFont] = [:]
    private var runs: [(words: String, size: CGFloat, font: PDFFont, at: CGPoint)] = []
    private var pending = ""

    /// One layer's texts: the lines of one size and weight are one text.
    static func lines(in data: Data, height: CGFloat) -> [DrawnText] {
        guard let provider = CGDataProvider(data: data as CFData), let document = CGPDFDocument(provider),
              let page = document.page(at: 1) else { return [] }
        let reader = PDFTextReader()
        reader.scan(CGPDFContentStreamCreateWithPage(page))
        var texts: [DrawnText] = []
        for run in reader.runs where !run.words.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || !texts.isEmpty {
            let y = height - run.at.y
            if var last = texts.last, abs(last.size - run.size) < 0.01, last.weight == run.font.weight, last.mono == run.font.mono {
                if abs(last.baselines.last! - y) < 3 {
                    last.words += run.words
                } else {
                    last.words = last.words.trimmingCharacters(in: .whitespaces) + " " + run.words
                    last.baselines.append(y)
                }
                texts[texts.count - 1] = last
            } else {
                texts.append(DrawnText(words: run.words, size: run.size, weight: run.font.weight, mono: run.font.mono, baselines: [y], x: run.at.x))
            }
        }
        return texts.compactMap { text in
            var text = text
            text.words = text.words.trimmingCharacters(in: .whitespacesAndNewlines)
            return text.words.isEmpty ? nil : text
        }
    }

    private func scan(_ stream: CGPDFContentStreamRef) {
        let table = CGPDFOperatorTableCreate()!
        func on(_ name: String, _ body: @escaping CGPDFOperatorCallback) { CGPDFOperatorTableSetCallback(table, name, body) }
        on("q") { _, info in let r = PDFTextReader.from(info); r.stack.append(r.state) }
        on("Q") { _, info in let r = PDFTextReader.from(info); if let s = r.stack.popLast() { r.state = s } }
        on("cm") { scanner, info in let r = PDFTextReader.from(info); r.state.matrix = PDFTextReader.matrix(scanner).concatenating(r.state.matrix) }
        on("BT") { _, info in let r = PDFTextReader.from(info); r.textMatrix = .identity; r.lineMatrix = .identity }
        on("ET") { _, info in PDFTextReader.from(info).flush() }
        on("Tm") { scanner, info in let r = PDFTextReader.from(info); r.flush(); r.lineMatrix = PDFTextReader.matrix(scanner); r.textMatrix = r.lineMatrix }
        on("Td") { scanner, info in PDFTextReader.from(info).move(scanner) }
        on("TD") { scanner, info in PDFTextReader.from(info).move(scanner) }
        on("Tf") { scanner, info in
            let r = PDFTextReader.from(info); r.flush()
            var size: CGPDFReal = 0, name: UnsafePointer<CChar>?
            CGPDFScannerPopNumber(scanner, &size); CGPDFScannerPopName(scanner, &name)
            r.state.fontSize = size
            if let name { r.state.font = r.font(String(cString: name), CGPDFScannerGetContentStream(scanner)) }
        }
        on("Tj") { scanner, info in
            var string: CGPDFStringRef?
            if CGPDFScannerPopString(scanner, &string), let string { PDFTextReader.from(info).show(string) }
        }
        on("TJ") { scanner, info in
            var array: CGPDFArrayRef?
            guard CGPDFScannerPopArray(scanner, &array), let array else { return }
            for i in 0..<CGPDFArrayGetCount(array) {
                var string: CGPDFStringRef?
                if CGPDFArrayGetString(array, i, &string), let string { PDFTextReader.from(info).show(string) }
            }
        }
        on("Do") { scanner, info in
            var name: UnsafePointer<CChar>?
            guard CGPDFScannerPopName(scanner, &name), let name else { return }
            let r = PDFTextReader.from(info), parent = CGPDFScannerGetContentStream(scanner)
            var stream: CGPDFStreamRef?
            guard let object = CGPDFContentStreamGetResource(parent, "XObject", name), CGPDFObjectGetValue(object, .stream, &stream),
                  let stream, let dictionary = CGPDFStreamGetDictionary(stream) else { return }
            var kind: UnsafePointer<CChar>?, resources: CGPDFDictionaryRef?, numbers: CGPDFArrayRef?
            guard CGPDFDictionaryGetName(dictionary, "Subtype", &kind), let kind, String(cString: kind) == "Form",
                  CGPDFDictionaryGetDictionary(dictionary, "Resources", &resources), let resources else { return }
            let before = r.state, fontsBefore = r.fonts
            r.fonts = [:]
            if CGPDFDictionaryGetArray(dictionary, "Matrix", &numbers), let numbers {
                var v = [CGPDFReal](repeating: 0, count: 6)
                for i in 0..<6 { CGPDFArrayGetNumber(numbers, i, &v[i]) }
                r.state.matrix = CGAffineTransform(a: v[0], b: v[1], c: v[2], d: v[3], tx: v[4], ty: v[5]).concatenating(r.state.matrix)
            }
            r.scan(CGPDFContentStreamCreateWithStream(stream, resources, parent))
            r.state = before; r.fonts = fontsBefore
        }
        let scanner = CGPDFScannerCreate(stream, table, Unmanaged.passUnretained(self).toOpaque())
        CGPDFScannerScan(scanner)
        CGPDFScannerRelease(scanner); CGPDFOperatorTableRelease(table); CGPDFContentStreamRelease(stream)
    }

    private static func from(_ info: UnsafeMutableRawPointer?) -> PDFTextReader {
        Unmanaged<PDFTextReader>.fromOpaque(info!).takeUnretainedValue()
    }

    private static func matrix(_ scanner: CGPDFScannerRef) -> CGAffineTransform {
        var v = [CGPDFReal](repeating: 0, count: 6)
        for i in (0..<6).reversed() { CGPDFScannerPopNumber(scanner, &v[i]) }
        return CGAffineTransform(a: v[0], b: v[1], c: v[2], d: v[3], tx: v[4], ty: v[5])
    }

    private func move(_ scanner: CGPDFScannerRef) {
        flush()
        var x: CGPDFReal = 0, y: CGPDFReal = 0
        CGPDFScannerPopNumber(scanner, &y); CGPDFScannerPopNumber(scanner, &x)
        lineMatrix = CGAffineTransform(translationX: x, y: y).concatenating(lineMatrix)
        textMatrix = lineMatrix
    }

    /// The words a string shows, by its font's own map from code to character.
    private func show(_ string: CGPDFStringRef) {
        guard let font = state.font, let bytes = CGPDFStringGetBytePtr(string) else { return }
        let count = CGPDFStringGetLength(string), step = font.wide ? 2 : 1
        for i in stride(from: 0, to: count - step + 1, by: step) {
            let code = font.wide ? Int(bytes[i]) << 8 | Int(bytes[i + 1]) : Int(bytes[i])
            // A font of plain Latin letters has no map of its own: its codes
            // are Mac Roman's.
            pending += font.words[code] ?? String(bytes: [UInt8(code & 0xFF)], encoding: .macOSRoman) ?? "\u{FFFD}"
        }
    }

    private func flush() {
        guard !pending.isEmpty, let font = state.font else { pending = ""; return }
        let whole = textMatrix.concatenating(state.matrix)
        let size = state.fontSize * hypot(whole.c, whole.d)
        runs.append((pending, size, font, CGPoint(x: whole.tx, y: whole.ty)))
        pending = ""
    }

    private func font(_ name: String, _ stream: CGPDFContentStreamRef) -> PDFFont? {
        if let known = fonts[name] { return known }
        var dictionary: CGPDFDictionaryRef?, base: UnsafePointer<CChar>?, kind: UnsafePointer<CChar>?, map: CGPDFStreamRef?
        guard let object = CGPDFContentStreamGetResource(stream, "Font", name),
              CGPDFObjectGetValue(object, .dictionary, &dictionary), let dictionary else { return nil }
        let baseName = CGPDFDictionaryGetName(dictionary, "BaseFont", &base) ? String(cString: base!) : ""
        let wide = CGPDFDictionaryGetName(dictionary, "Subtype", &kind) && String(cString: kind!) == "Type0"
        var words: [Int: String] = [:]
        var format = CGPDFDataFormat.raw
        if CGPDFDictionaryGetStream(dictionary, "ToUnicode", &map), let map, let data = CGPDFStreamCopyData(map, &format) {
            words = Self.characters(String(decoding: data as Data, as: UTF8.self))
        }
        let font = PDFFont(weight: Self.weight(baseName), mono: baseName.contains("Mono"), wide: wide, words: words)
        fonts[name] = font
        return font
    }

    /// The system font writes its weight axis in its name, as 16.16 fixed
    /// point in hexadecimal: `wght1FE0000` is 510, the system's medium. A
    /// static font ends in its weight's name.
    private static func weight(_ name: String) -> Int {
        var value = 400.0
        if let range = name.range(of: "wght") {
            let digits = name[range.upperBound...].prefix { $0.isHexDigit }
            if let fixed = Int(digits, radix: 16) { value = Double(fixed) / 65536 }
        } else if name.contains("Semibold") {
            value = 600
        } else if name.contains("Medium") {
            value = 500
        } else if name.contains("Bold") {
            value = 700
        }
        return [400, 500, 600, 700].min { abs(Double($0) - value) < abs(Double($1) - value) }!
    }

    /// A ToUnicode map's codes: `<21> <0041>` in a bfchar block, and
    /// `<21> <2A> <0041>` or `<21> <22> [<0041> <0042>]` in a bfrange one.
    private static func characters(_ map: String) -> [Int: String] {
        func text(_ hex: Substring) -> String {
            var units: [UInt16] = [], rest = hex
            while rest.count >= 4 { units.append(UInt16(rest.prefix(4), radix: 16) ?? 0xFFFD); rest = rest.dropFirst(4) }
            return String(decoding: units, as: UTF16.self)
        }
        var words: [Int: String] = [:]
        func blocks(_ kind: String) -> [Substring] {
            map.components(separatedBy: "begin\(kind)").dropFirst().compactMap { $0.components(separatedBy: "end\(kind)").first.map { Substring($0) } }
        }
        func hexes(_ line: Substring) -> [Substring] {
            line.split(separator: "<").dropFirst(line.hasPrefix("<") ? 0 : 1).compactMap { $0.split(separator: ">", omittingEmptySubsequences: false).first }
        }
        for block in blocks("bfchar") {
            let all = hexes(block)
            for i in stride(from: 0, to: all.count - 1, by: 2) { if let code = Int(all[i], radix: 16) { words[code] = text(all[i + 1]) } }
        }
        for block in blocks("bfrange") {
            for line in block.split(whereSeparator: \.isNewline) {
                let all = hexes(line)
                guard all.count >= 3, let from = Int(all[0], radix: 16), let to = Int(all[1], radix: 16), from <= to else { continue }
                if line.contains("[") {
                    for (i, hex) in all.dropFirst(2).enumerated() { words[from + i] = text(hex) }
                } else {
                    let start = text(all[2])
                    guard let last = start.unicodeScalars.last else { continue }
                    let head = String(String.UnicodeScalarView(start.unicodeScalars.dropLast()))
                    for code in from...to {
                        if let scalar = Unicode.Scalar(last.value + UInt32(code - from)) { words[code] = head + String(scalar) }
                    }
                }
            }
        }
        return words
    }
}
#endif
