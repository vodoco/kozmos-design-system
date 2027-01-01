package com.kozmos.components

import app.cash.paparazzi.DeviceConfig
import com.android.resources.Density

/** A phone of 360 by 500 at two pixels to a dp: a frame of no more than 1000 is one Paparazzi does not scale. */
val SMALL_PHONE: DeviceConfig = DeviceConfig.NEXUS_5.copy(screenWidth = 720, screenHeight = 1000, xdpi = 320, ydpi = 320, density = Density.XHIGH)
