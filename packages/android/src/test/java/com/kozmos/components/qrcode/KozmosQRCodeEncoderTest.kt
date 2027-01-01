package com.kozmos.components.qrcode

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test
import java.io.File
import java.security.MessageDigest

/** The encoder against the codes Core Image draws, which React's is held to as well (GAP-126). */
class KozmosQRCodeEncoderTest {
    private class Code(val text: String, val level: KozmosQRErrorCorrection, val size: Int, val sha256: String)

    private val fixtures = generateSequence(File("").absoluteFile) { it.parentFile }
        .map { File(it, "packages/react/src/recipes/qr-code.fixtures.json") }.first { it.exists() }.readText()

    /** The unit tests' `org.json` is Android's stub, and the file's codes are flat. */
    private val codes = Regex("""\{\s*"text": "([^"]*)",(?:\s*"level": "(\w+)",)?(?:\s*"times": (\d+),)?(?:\s*"level": "(\w+)",)?\s*"size": (\d+),\s*"sha256": "(\w+)"""")
        .findAll(fixtures).map { found ->
            val (text, before, times, after, size, sha256) = found.destructured
            val level = (before + after).replaceFirstChar(Char::uppercase)
            Code(text.repeat(times.ifEmpty { "1" }.toInt()), KozmosQRErrorCorrection.valueOf(level), size.toInt(), sha256)
        }.toList()

    private fun rows(matrix: QRMatrix) = (0 until matrix.size).map { y ->
        (0 until matrix.size).joinToString("") { x -> if (matrix.isDark(x, y)) "1" else "0" }
    }

    @Test fun drawsWhatCoreImageDrawsSquareForSquare() {
        assertEquals("every code in the file is read", Regex(""""sha256"""").findAll(fixtures).count(), codes.size)
        assertEquals("every version at every level", 160, codes.map { it.level to it.size }.distinct().size)
        val wrong = codes.filter { code ->
            val matrix = encodeQR(code.text, code.level)
            val sha256 = MessageDigest.getInstance("SHA-256").digest(rows(matrix).joinToString("\n").toByteArray())
                .joinToString("") { "%02x".format(it) }
            matrix.size != code.size || sha256 != code.sha256
        }
        assertEquals(emptyList<String>(), wrong.map { "${it.text.take(40)} ${it.level} ${it.size}" })
    }

    @Test fun showsWhereASquareIsWrong() {
        val first = Regex("""[01]{21,}""").findAll(fixtures.substringAfter("\"rows\"")).map { it.value }.toList()
        assertEquals(codes[0].size, first.size)
        assertEquals(first, rows(encodeQR(codes[0].text, codes[0].level)))
    }

    @Test fun correctsAboutFifteenPercentUnlessTold() {
        assertEquals(rows(encodeQR("a", KozmosQRErrorCorrection.Medium)), rows(encodeQR("a")))
    }

    @Test fun saysSoWhenNoCodeCanHoldTheText() {
        assertEquals(177, encodeQR("x".repeat(2331)).size)
        val refused = assertThrows(IllegalArgumentException::class.java) { encodeQR("x".repeat(2332)) }
        assertEquals("A QR code can't hold this text: 2332 characters at Medium error correction.", refused.message)
    }

    @Test fun hasACodeForNoText() {
        assertEquals(21, encodeQR("").size)
    }
}
