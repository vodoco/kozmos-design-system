package com.kozmos.components.qrcode

import kotlin.math.abs
import kotlin.math.max

/*
 * A QR code's squares, from its text (decision 276): Kozmos's own encoder, so
 * no app takes a dependency for one picture. It is `packages/react/src/recipes/
 * qr-code.ts` in Kotlin, step for step, and both are held to the codes Core
 * Image draws (`qr-code.fixtures.json` beside that file).
 *
 * The two tables and the order of the steps are those of Project Nayuki's QR
 * Code generator library, used under the MIT License:
 *
 * Copyright (c) Project Nayuki.
 * https://www.nayuki.io/page/qr-code-generator-library
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions: The above copyright
 * notice and this permission notice shall be included in all copies or
 * substantial portions of the Software. The Software is provided "as is",
 * without warranty of any kind, express or implied, including but not limited
 * to the warranties of merchantability, fitness for a particular purpose and
 * noninfringement. In no event shall the authors or copyright holders be liable
 * for any claim, damages or other liability, whether in an action of contract,
 * tort or otherwise, arising from, out of or in connection with the Software or
 * the use or other dealings in the Software.
 */

/**
 * How much of a code can be covered or dirty and still be read: about 7, 15,
 * 25 and 30 %. More of it makes a denser code.
 */
enum class KozmosQRErrorCorrection(
    /** Its name in the code itself. */
    internal val bits: Int
) { Low(1), Medium(0), Quartile(3), High(2) }

/** A square of [size] by [size] modules, row by row; true is a dark one. */
internal class QRMatrix(val size: Int, private val modules: ByteArray) {
    fun isDark(x: Int, y: Int) = modules[y * size + x].toInt() == 1
}

private fun table(vararg rows: String) = rows.map { row -> row.split(" ").map(String::toInt) }

/** Error-correction bytes in a block, by level, for versions 1 to 40. */
private val BlockBytes = table(
    "7 10 15 20 26 18 20 24 30 18 20 24 26 30 22 24 28 30 28 28 28 28 30 30 26 28 30 30 30 30 30 30 30 30 30 30 30 30 30 30",
    "10 16 26 18 24 16 18 22 22 26 30 22 22 24 24 28 28 26 26 26 26 28 28 28 28 28 28 28 28 28 28 28 28 28 28 28 28 28 28 28",
    "13 22 18 26 18 24 18 22 20 24 28 26 24 20 30 24 28 28 26 30 28 30 30 30 30 28 30 30 30 30 30 30 30 30 30 30 30 30 30 30",
    "17 28 22 16 22 28 26 26 24 28 24 28 22 24 24 30 28 28 26 28 30 24 30 30 30 30 30 30 30 30 30 30 30 30 30 30 30 30 30 30"
)

/** Blocks, by level, for versions 1 to 40. */
private val Blocks = table(
    "1 1 1 1 1 2 2 2 2 4 4 4 4 4 6 6 6 6 7 8 8 9 9 10 12 12 12 13 14 15 16 17 18 19 19 20 21 22 24 25",
    "1 1 1 2 2 4 4 4 5 5 5 8 9 9 10 10 11 13 14 16 17 17 18 20 21 23 25 26 28 29 31 33 35 37 38 40 43 45 47 49",
    "1 1 2 2 4 4 6 6 8 8 8 10 12 16 12 17 16 18 21 20 23 23 25 27 29 34 34 35 38 40 43 45 48 51 53 56 59 62 65 68",
    "1 1 2 4 4 4 5 6 8 8 11 11 16 16 18 16 19 21 25 25 25 34 30 32 35 37 40 42 45 48 51 54 57 60 63 66 70 74 77 81"
)

private const val Alphanumeric = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:"

/** The middles of the alignment squares, on both axes. */
private fun alignment(version: Int, size: Int): List<Int> {
    if (version == 1) return emptyList()
    val count = version / 7 + 2
    val apart = count * 2 - 2
    val step = if (version == 32) 26 else (version * 4 + 4 + apart - 1) / apart * 2
    return listOf(6) + List(count - 1) { size - 7 - step * (count - 2 - it) }
}

/** The modules left for data and its error correction. */
private fun roomFor(version: Int): Int {
    var bits = (16 * version + 128) * version + 64
    if (version > 1) {
        val count = version / 7 + 2
        bits -= (25 * count - 10) * count - 55
        if (version > 6) bits -= 36
    }
    return bits
}

private fun dataBytes(version: Int, level: Int) =
    roomFor(version) / 8 - BlockBytes[level][version - 1] * Blocks[level][version - 1]

/** Multiplies in GF(256), modulo x^8 + x^4 + x^3 + x^2 + 1. */
private fun multiply(a: Int, b: Int): Int {
    var product = 0
    for (bit in 7 downTo 0) {
        product = (product shl 1) xor ((product shr 7) * 0x11d)
        product = product xor (((b shr bit) and 1) * a)
    }
    return product
}

/** The divisor polynomial of a block's error correction. */
private fun divisorOf(degree: Int): IntArray {
    val divisor = IntArray(degree)
    divisor[degree - 1] = 1
    var root = 1
    repeat(degree) {
        for (j in 0 until degree) {
            divisor[j] = multiply(divisor[j], root) xor (if (j + 1 < degree) divisor[j + 1] else 0)
        }
        root = multiply(root, 2)
    }
    return divisor
}

private fun remainderOf(data: IntArray, divisor: IntArray): IntArray {
    val rest = IntArray(divisor.size)
    for (byte in data) {
        val factor = byte xor rest[0]
        rest.copyInto(rest, 0, 1)
        rest[rest.size - 1] = 0
        for (i in divisor.indices) rest[i] = rest[i] xor multiply(divisor[i], factor)
    }
    return rest
}

/** How the letters of a stretch are kept: bytes, 45 capitals and signs, or digits. */
private class Kind(val mode: Int, val countBits: List<Int>)

private val Kinds = listOf(Kind(4, listOf(8, 16, 16)), Kind(2, listOf(9, 11, 13)), Kind(1, listOf(10, 12, 14)))

/** Bits, one to a place, most significant first. */
private class Bits {
    val all = ArrayList<Int>()

    fun write(value: Int, length: Int) {
        for (i in length - 1 downTo 0) all += (value ushr i) and 1
    }
}

private class Segment(val mode: Int, val countBits: Int, val count: Int, val bits: List<Int>)

/**
 * The text in stretches of one kind each, so that all of it is as short as it
 * can be: an address in bytes, the number at its end in digits. Changing kind
 * costs a header, whose size follows the version, so [group] is the version's:
 * 1 to 9, 10 to 26, 27 to 40. A letter's cost is in sixths of a bit. Of two
 * ways as short, the one with more in digits, as Core Image has it.
 */
private fun segmentsOf(text: String, group: Int): List<Segment> {
    // Whole letters: one outside the first 65,536 is two of a String's chars.
    val letters = ArrayList<String>()
    var next = 0
    while (next < text.length) {
        val length = Character.charCount(text.codePointAt(next))
        letters += text.substring(next, next + length)
        next += length
    }
    val never = Int.MAX_VALUE / 2
    val heads = Kinds.map { (4 + it.countBits[group]) * 6 }
    // For each letter and each kind that may follow it, the kind it is kept in.
    val from = ArrayList<IntArray>()
    var costs = heads
    for (letter in letters) {
        val now = intArrayOf(
            costs[0] + letter.toByteArray().size * 48,
            if (letter in Alphanumeric) costs[1] + 33 else never,
            if (letter[0] in '0'..'9') costs[2] + 20 else never
        )
        val kept = intArrayOf(0, 1, 2)
        for (to in 0..2) for (of in 0..2) {
            val cost = (now[of] + 5) / 6 * 6 + heads[to]
            if (cost < now[to] || (cost == now[to] && of > kept[to])) {
                now[to] = cost
                kept[to] = of
            }
        }
        from += kept
        costs = now.toList()
    }
    val ends = costs.map { (it + 5) / 6 }
    var kind = ends.lastIndexOf(ends.min())
    val kinds = IntArray(letters.size)
    for (i in letters.indices.reversed()) {
        kind = from[i][kind]
        kinds[i] = kind
    }

    val segments = ArrayList<Segment>()
    var i = 0
    while (i < letters.size) {
        val start = i
        while (i < letters.size && kinds[i] == kinds[start]) i++
        segments += segmentOf(letters.subList(start, i).joinToString(""), Kinds[kinds[start]], group)
    }
    return segments
}

private fun segmentOf(text: String, kind: Kind, group: Int): Segment {
    val bits = Bits()
    var count = text.length
    when (kind.mode) {
        1 -> text.chunked(3) { bits.write(it.toString().toInt(), it.length * 3 + 1) }
        2 -> text.chunked(2) {
            val first = Alphanumeric.indexOf(it[0])
            if (it.length == 2) bits.write(first * 45 + Alphanumeric.indexOf(it[1]), 11) else bits.write(first, 6)
        }
        else -> {
            val bytes = text.toByteArray()
            bytes.forEach { bits.write(it.toInt() and 0xff, 8) }
            count = bytes.size
        }
    }
    return Segment(kind.mode, kind.countBits[group], count, bits.all)
}

/** The data in its blocks, each with its error correction, interleaved. */
private fun interleave(data: IntArray, version: Int, level: Int): IntArray {
    val count = Blocks[level][version - 1]
    val ecc = BlockBytes[level][version - 1]
    val total = roomFor(version) / 8
    val short = count - total % count
    val length = total / count - ecc
    val divisor = divisorOf(ecc)
    var at = 0
    val blocks = List(count) { i ->
        val end = at + length + if (i < short) 0 else 1
        val part = data.copyOfRange(at, end)
        at = end
        part to remainderOf(part, divisor)
    }
    val out = ArrayList<Int>(total)
    for (i in 0..length) for ((part) in blocks) if (i < part.size) out += part[i]
    for (i in 0 until ecc) for ((_, correction) in blocks) out += correction[i]
    return out.toIntArray()
}

private val Masks: List<(Int, Int) -> Int> = listOf(
    { x, y -> (x + y) % 2 },
    { _, y -> y % 2 },
    { x, _ -> x % 3 },
    { x, y -> (x + y) % 3 },
    { x, y -> (x / 3 + y / 2) % 2 },
    { x, y -> x * y % 2 + x * y % 3 },
    { x, y -> (x * y % 2 + x * y % 3) % 2 },
    { x, y -> ((x + y) % 2 + x * y % 3) % 2 }
)

/**
 * How hard a code is to read: long runs, blocks of one colour, what looks like
 * a finder, and too much dark or light. The standard leaves room in the last
 * two; these are Core Image's, so a page and an iPhone draw one text alike.
 */
private fun penaltyOf(modules: ByteArray, size: Int): Int {
    var result = 0
    var dark = 0
    for (across in listOf(true, false)) for (line in 0 until size) {
        var run = 0
        var last = -1
        var window = 0
        for (i in 0 until size) {
            val module = modules[if (across) line * size + i else i * size + line].toInt()
            run = if (module == last) run + 1 else 1
            last = module
            if (run == 5) result += 3 else if (run > 5) result++
            // 1:1:3:1:1 beside four light modules, counted once with four on both.
            window = ((window shl 1) or module) and 0x7fff
            val eleven = window and 0x7ff
            if (i > 9 && (eleven == 0x05d || (eleven == 0x5d0 && (i < 14 || window > 0x7ff)))) result += 40
            if (across) dark += module
        }
    }
    for (y in 1 until size) for (x in 1 until size) {
        val at = y * size + x
        val module = modules[at]
        if (module == modules[at - 1] && module == modules[at - size] && module == modules[at - size - 1]) result += 3
    }
    val total = size * size
    return result + abs(dark * 200 - total * 100) / total
}

/**
 * The code for [text]. The smallest version that holds it at [level]. Throws
 * an [IllegalArgumentException] when no version does: over 2,953 bytes at
 * `Low`, or 2,331 at `Medium`.
 */
internal fun encodeQR(text: String, level: KozmosQRErrorCorrection = KozmosQRErrorCorrection.Medium): QRMatrix {
    val ecl = level.ordinal
    var segments = emptyList<Segment>()
    val smallest = (1..40).firstOrNull { version ->
        val group = if (version < 10) 0 else if (version < 27) 1 else 2
        if (version == 1 || version == 10 || version == 27) segments = segmentsOf(text, group)
        segments.sumOf { 4 + it.countBits + it.bits.size } <= dataBytes(version, ecl) * 8 &&
            segments.all { it.count < 1 shl it.countBits }
    }
    val version = requireNotNull(smallest) {
        "A QR code can't hold this text: ${text.length} characters at $level error correction."
    }

    // The data: each stretch's kind, its length and itself, an end, and filler.
    val room = dataBytes(version, ecl)
    val bits = Bits()
    for (segment in segments) {
        bits.write(segment.mode, 4)
        bits.write(segment.count, segment.countBits)
        bits.all += segment.bits
    }
    val data = IntArray(room)
    bits.all.forEachIndexed { at, bit -> data[at / 8] = data[at / 8] or (bit shl (7 - at % 8)) }
    var pad = 0xec
    for (i in (minOf(bits.all.size + 4, room * 8) + 7) / 8 until room) {
        data[i] = pad
        pad = pad xor 0xec xor 0x11
    }
    val codewords = interleave(data, version, ecl)

    // What is the same in every code of this version.
    val size = version * 4 + 17
    val base = ByteArray(size * size)
    val fixed = BooleanArray(size * size)
    fun ByteArray.fix(x: Int, y: Int, dark: Boolean) {
        this[y * size + x] = if (dark) 1 else 0
        fixed[y * size + x] = true
    }
    for (i in 0 until size) {
        base.fix(6, i, i % 2 == 0)
        base.fix(i, 6, i % 2 == 0)
    }
    fun square(cx: Int, cy: Int, reach: Int) {
        for (dy in -reach..reach) for (dx in -reach..reach) {
            val ring = max(abs(dx), abs(dy))
            if (cx + dx in 0 until size && cy + dy in 0 until size) {
                base.fix(cx + dx, cy + dy, if (reach == 2) ring != 1 else ring != 2 && ring != 4)
            }
        }
    }
    square(3, 3, 4)
    square(size - 4, 3, 4)
    square(3, size - 4, 4)
    val places = alignment(version, size)
    val end = places.lastIndex
    places.forEachIndexed { i, x ->
        places.forEachIndexed { j, y ->
            // Not over the three finders.
            if (!((i == 0 && j == 0) || (i == 0 && j == end) || (i == end && j == 0))) square(x, y, 2)
        }
    }
    if (version > 6) {
        var rest = version
        repeat(12) { rest = (rest shl 1) xor ((rest shr 11) * 0x1f25) }
        val name = (version shl 12) or rest
        for (i in 0 until 18) {
            val dark = (name shr i) and 1 == 1
            base.fix(size - 11 + i % 3, i / 3, dark)
            base.fix(i / 3, size - 11 + i % 3, dark)
        }
    }

    /** Which level and which mask, twice, round the finders. */
    fun ByteArray.format(mask: Int) {
        val value = (level.bits shl 3) or mask
        var rest = value
        repeat(10) { rest = (rest shl 1) xor ((rest shr 9) * 0x537) }
        val name = ((value shl 10) or rest) xor 0x5412
        for (i in 0 until 15) {
            val dark = (name shr i) and 1 == 1
            if (i < 8) {
                fix(8, if (i < 6) i else i + 1, dark)
                fix(size - 1 - i, 8, dark)
            } else {
                fix(if (i == 8) 7 else 14 - i, 8, dark)
                fix(8, size - 15 + i, dark)
            }
        }
        fix(8, size - 8, true)
    }
    base.format(0)

    // The codewords, in columns of two from the right, up and down in turn.
    var next = 0
    for (column in size - 1 downTo 1 step 2) {
        val right = if (column <= 6) column - 1 else column
        for (step in 0 until size) for (x in right downTo right - 1) {
            val y = if ((right + 1) and 2 == 0) size - 1 - step else step
            val where = y * size + x
            if (fixed[where] || next >= codewords.size * 8) continue
            base[where] = ((codewords[next / 8] shr (7 - next % 8)) and 1).toByte()
            next++
        }
    }

    return Masks.mapIndexed { mask, masks ->
        base.copyOf().also { tried ->
            for (y in 0 until size) for (x in 0 until size) {
                val at = y * size + x
                if (!fixed[at] && masks(x, y) == 0) tried[at] = (1 - tried[at]).toByte()
            }
            tried.format(mask)
        }
    }.minBy { penaltyOf(it, size) }.let { QRMatrix(size, it) }
}
