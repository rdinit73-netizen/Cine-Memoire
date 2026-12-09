package com.cinememoir.app.data

import androidx.compose.ui.graphics.Color
import com.cinememoir.app.model.ColorThemeId

data class ColorThemeConfig(
    val id: ColorThemeId,
    val name: String,
    val subtitle: String,
    val primaryColor: Color,
    val primaryHex: String,
    val onPrimaryColor: Color
)

val COLOR_THEMES = listOf(
    ColorThemeConfig(
        id = ColorThemeId.AMBER,
        name = "Oro & Ambra Cinema",
        subtitle = "Il classico dorato delle sale cinematografiche d'epoca",
        primaryColor = Color(0xFFF59E0B),
        primaryHex = "#F59E0B",
        onPrimaryColor = Color(0xFF0A0A0A)
    ),
    ColorThemeConfig(
        id = ColorThemeId.CRIMSON,
        name = "Rosso Velluto Sala",
        subtitle = "Le iconiche poltrone rosse dei grandi cinema storici",
        primaryColor = Color(0xFFEF4444),
        primaryHex = "#EF4444",
        onPrimaryColor = Color.White
    ),
    ColorThemeConfig(
        id = ColorThemeId.SAPPHIRE,
        name = "Blu Neon Blade Runner",
        subtitle = "Atmosfere sci-fi notturne e cieli metropolitani",
        primaryColor = Color(0xFF3B82F6),
        primaryHex = "#3B82F6",
        onPrimaryColor = Color.White
    ),
    ColorThemeConfig(
        id = ColorThemeId.EMERALD,
        name = "Verde Festival d'Autore",
        subtitle = "Ispirato alle palme dei festival e al cinema d'essai",
        primaryColor = Color(0xFF10B981),
        primaryHex = "#10B981",
        onPrimaryColor = Color(0xFF0A0A0A)
    ),
    ColorThemeConfig(
        id = ColorThemeId.VIOLET,
        name = "Viola Regia & Mistero",
        subtitle = "Eleganza visionaria e cinema d'avanguardia",
        primaryColor = Color(0xFF8B5CF6),
        primaryHex = "#8B5CF6",
        onPrimaryColor = Color.White
    ),
    ColorThemeConfig(
        id = ColorThemeId.NOIR,
        name = "Monocromo Noir 35mm",
        subtitle = "Il fascino intramontabile della pellicola in bianco e nero",
        primaryColor = Color(0xFF94A3B8),
        primaryHex = "#94A3B8",
        onPrimaryColor = Color(0xFF0A0A0A)
    ),
    ColorThemeConfig(
        id = ColorThemeId.ROSE,
        name = "Rosa Sunset Boulevard",
        subtitle = "Il glamour retrò della Hollywood classica",
        primaryColor = Color(0xFFEC4899),
        primaryHex = "#EC4899",
        onPrimaryColor = Color.White
    )
)

fun getColorTheme(id: ColorThemeId): ColorThemeConfig {
    return COLOR_THEMES.find { it.id == id } ?: COLOR_THEMES.first()
}

fun getColorThemeById(idString: String): ColorThemeConfig {
    val enumId = ColorThemeId.entries.find { it.id == idString } ?: ColorThemeId.AMBER
    return getColorTheme(enumId)
}
