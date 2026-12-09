package com.cinememoir.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import com.cinememoir.app.data.ColorThemeConfig

@Composable
fun CineMemoirTheme(
    darkTheme: Boolean,
    colorTheme: ColorThemeConfig,
    content: @Composable () -> Unit
) {
    val colorScheme = if (darkTheme) {
        darkColorScheme(
            primary = colorTheme.primaryColor,
            onPrimary = colorTheme.onPrimaryColor,
            background = Color(0xFF0A0A0A),
            surface = Color(0xFF141414),
            surfaceVariant = Color(0xFF1F1F1F),
            onBackground = Color(0xFFF5F5F5),
            onSurface = Color(0xFFF5F5F5),
            onSurfaceVariant = Color(0xFFA3A3A3),
            outline = Color(0xFF262626)
        )
    } else {
        lightColorScheme(
            primary = colorTheme.primaryColor,
            onPrimary = colorTheme.onPrimaryColor,
            background = Color(0xFFF5F5F5),
            surface = Color(0xFFFFFFFF),
            surfaceVariant = Color(0xFFF0F0F0),
            onBackground = Color(0xFF171717),
            onSurface = Color(0xFF171717),
            onSurfaceVariant = Color(0xFF737373),
            outline = Color(0xFFE5E5E5)
        )
    }

    MaterialTheme(
        colorScheme = colorScheme,
        content = content
    )
}
