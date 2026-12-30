package com.kozmos.components.looks

import com.kozmos.tokens.KozmosColors
import java.lang.reflect.Method
import net.bytebuddy.ByteBuddy
import net.bytebuddy.dynamic.ClassFileLocator
import net.bytebuddy.dynamic.loading.ClassReloadingStrategy
import net.bytebuddy.dynamic.scaffold.TypeValidation
import net.bytebuddy.implementation.Implementation
import net.bytebuddy.implementation.MethodDelegation
import net.bytebuddy.implementation.bind.annotation.Origin
import net.bytebuddy.matcher.ElementMatchers

/**
 * Every token of the light palette in a colour of its own, while [painted]
 * draws: a part that takes the right grey from the wrong token shows it.
 * The palette is generated and has no way to be given others, so its getters
 * are rewritten and put back.
 */
object RoleColours {
    private val getters: List<Method> = KozmosColors::class.java.declaredMethods
        .filter { it.name.startsWith("get") && it.parameterCount == 0 && it.returnType == java.lang.Long.TYPE }
        .sortedBy { it.name }

    /** Far enough apart to be told apart on a pixel, and none of them near the next one's. */
    private val colours: Map<String, Long> = getters.mapIndexed { at, getter ->
        val argb = (0xFF shl 24) or ((40 + at * 97 % 211) shl 16) or ((40 + at * 53 % 199) shl 8) or (40 + at * 29 % 193)
        getter.toString() to (argb.toLong() shl 32)
    }.toMap()

    @JvmStatic fun colour(@Origin getter: String): Long = colours.getValue(getter)

    fun <T> painted(draw: () -> T): T {
        // By name: it hands back a class of the JVM's own that Android's tests do not compile against.
        Class.forName("net.bytebuddy.agent.ByteBuddyAgent").getMethod("install").invoke(null)
        val reload = ClassReloadingStrategy.fromInstalledAgent()
        val palette = KozmosColors::class.java
        // Kotlin's own names for them, `get…-0d7_KjU`, are not Java's.
        ByteBuddy().with(TypeValidation.DISABLED).with(Implementation.Context.Disabled.Factory.INSTANCE)
            .redefine(palette)
            .method(ElementMatchers.namedOneOf(*getters.map { it.name }.toTypedArray()))
            .intercept(MethodDelegation.to(RoleColours::class.java))
            .make()
            .load(palette.classLoader, reload)
        try {
            return draw()
        } finally {
            reload.reset(ClassFileLocator.ForClassLoader.of(palette.classLoader), palette)
        }
    }
}
