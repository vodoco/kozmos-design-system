package com.kozmos.components

import android.graphics.drawable.ColorDrawable
import android.os.Handler
import android.os.Looper
import app.cash.paparazzi.Paparazzi
import coil.Coil
import coil.ImageLoader
import coil.decode.DataSource
import coil.intercept.Interceptor
import coil.request.ErrorResult
import coil.request.ImageRequest
import coil.request.ImageResult
import coil.request.SuccessResult
import java.io.IOException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.android.asCoroutineDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain

/**
 * Pictures with no network: Coil answers every request with what the test
 * says, on this test's own looper (`Dispatchers.Main` keeps the first looper
 * it was given, and Paparazzi makes one for every test). Call [answer] before
 * drawing and [stop] in an `@After`.
 */
@OptIn(ExperimentalCoroutinesApi::class)
object StandInImages {
    fun answer(paparazzi: Paparazzi, with: suspend (ImageRequest) -> ImageResult) {
        Dispatchers.setMain(Handler(Looper.getMainLooper()).asCoroutineDispatcher("paparazzi-main"))
        Coil.setImageLoader(
            ImageLoader.Builder(paparazzi.context)
                .interceptorDispatcher(Dispatchers.Main.immediate)
                .components {
                    add(object : Interceptor {
                        override suspend fun intercept(chain: Interceptor.Chain): ImageResult = with(chain.request)
                    })
                }
                .build()
        )
    }

    fun stop() {
        Coil.reset()
        Dispatchers.resetMain()
    }

    fun loaded(request: ImageRequest, colour: Int = 0xFFD0212E.toInt()): ImageResult =
        SuccessResult(ColorDrawable(colour), request, DataSource.MEMORY)

    fun failed(request: ImageRequest): ImageResult = ErrorResult(null, request, IOException("offline"))
}
