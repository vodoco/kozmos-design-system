package com.kozmos.components.icon

import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.VectorPath
import androidx.compose.ui.graphics.vector.addPathNodes
import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Every icon Kozmos draws is Kozmos's own artwork, the glyph the web draws in
 * the same place (decision 299): the names, held to the paths
 * `@kozmos-ds/icons` draws them with, and the marks parts turn round right to
 * left, which are the ones the web turns and no others.
 * `pnpm icons:names:check` refuses a system icon in a part's source.
 */
class KozmosOwnIconsTest {
    /** A file of the repository, found by walking up from the directory Gradle runs the tests in. */
    private fun source(path: String): String =
        generateSequence(File(System.getProperty("user.dir")).absoluteFile) { it.parentFile }
            .map { File(it, path) }.firstOrNull { it.isFile }?.readText()
            ?: error("no $path above ${System.getProperty("user.dir")}")

    /** The export the web draws each registry name with, `kozmosIconRegistry` in packages/icons/src/registry.ts. */
    private fun webExports(): Map<String, String> {
        val entry = Regex("^\\s*\"?([a-z0-9-]+)\"?\\s*:\\s*([A-Za-z0-9]+),?\\s*$")
        return source("packages/icons/src/registry.ts")
            .substringAfter("export const kozmosIconRegistry", "").substringBefore("};", "").lines()
            .mapNotNull { line -> entry.find(line.substringBefore("//"))?.let { it.groupValues[1] to it.groupValues[2] } }.toMap()
    }

    /** The path data of one of Pointr's outlines, as @kozmos-ds/icons holds it. */
    private fun webPaths(export: String): List<String> {
        val block = source("packages/icons/src/pointr/icons.generated.ts")
            .substringAfter("export const $export = ", "").substringBefore("\nexport const ")
        assertTrue("$export is not a Pointr outline", "createPointrIcon(" in block)
        return Regex("d: \"([^\"]+)\"").findAll(block).map { it.groupValues[1] }.toList()
    }

    /**
     * Every name the web's registry knows is drawn from the web's own paths,
     * stroked 2 on the 24 grid with round caps and joins, and never mirrored:
     * check, plus, home-line and the others that were a Material icon. The two
     * that are this package's own artwork are measured in [IconNamesTest], and
     * the names beyond the registry are held to their artwork there.
     */
    @Test
    fun everyRegistryNameIsDrawnFromTheWebsPaths() {
        val owned = setOf("utensils", "accessibility")
        val exports = webExports()
        assertTrue("${exports.size} names were read", exports.size >= 73)
        assertTrue(exports.keys.containsAll(owned))
        val wrong = (exports.keys - owned).filterNot { name ->
            val icon = knownIconVector(name) ?: return@filterNot false
            val paths = icon.root.filterIsInstance<VectorPath>()
            !icon.autoMirror && icon.viewportWidth == 24f && icon.viewportHeight == 24f && paths.size == icon.root.size &&
                paths.flatMap { it.pathData } == webPaths(exports.getValue(name)).flatMap { addPathNodes(it) } &&
                paths.all { it.fill == null && it.stroke is SolidColor && it.strokeLineWidth == 2f && it.strokeLineCap == StrokeCap.Round && it.strokeLineJoin == StrokeJoin.Round }
        }
        assertEquals("${wrong.size} names are not the web's drawing", emptyList<String>(), wrong)
    }

    /**
     * The marks a part turns round right to left are the web's own paths with
     * the mirroring the web gives them there, and the same names drawn by
     * `KozmosIcon` stay as they are, as the web's do.
     */
    @Test
    fun onlyTheMarksTheWebTurnsAreTurnedRoundRightToLeft() {
        for ((mark, icon) in listOf(
            KozmosPartMarks.ChevronBack to KozmosPointrIcons.ChevronLeft,
            KozmosPartMarks.ChevronForward to KozmosPointrIcons.ChevronRight,
            KozmosPartMarks.ArrowBack to KozmosPointrIcons.ArrowLeft,
            KozmosPartMarks.LinkExternal to KozmosPointrIcons.LinkExternal01
        )) {
            assertTrue("${icon.name} does not turn round in a part", mark.autoMirror)
            assertEquals("${icon.name} turns round by name", false, icon.autoMirror)
            assertEquals("${icon.name} is another drawing in a part",
                icon.root.map { (it as VectorPath).pathData }, mark.root.map { (it as VectorPath).pathData })
        }
    }
}
