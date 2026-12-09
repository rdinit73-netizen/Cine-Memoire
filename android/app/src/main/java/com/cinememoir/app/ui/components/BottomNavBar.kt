package com.cinememoir.app.ui.components

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cinememoir.app.data.ColorThemeConfig
import com.cinememoir.app.model.ActiveTab

@Composable
fun CineBottomNavBar(
    activeTab: ActiveTab,
    onTabChange: (ActiveTab) -> Unit,
    colorTheme: ColorThemeConfig
) {
    val items: List<Triple<ActiveTab, String, ImageVector>> = listOf(
        Triple(ActiveTab.DIARY, "Film", Icons.Default.MovieFilter),
        Triple(ActiveTab.SERIES, "Serie TV", Icons.Default.Tv),
        Triple(ActiveTab.LIBRARY, "Libreria", Icons.Default.VideoLibrary),
        Triple(ActiveTab.STATS, "Statistiche", Icons.Default.BarChart),
        Triple(ActiveTab.SETTINGS, "Impostazioni", Icons.Default.Palette)
    )

    NavigationBar(
        containerColor = MaterialTheme.colorScheme.surface,
        tonalElevation = 6.dp
    ) {
        items.forEach { (tab, label, icon) ->
            val selected = activeTab == tab
            NavigationBarItem(
                selected = selected,
                onClick = { onTabChange(tab) },
                icon = {
                    Icon(
                        imageVector = icon,
                        contentDescription = label
                    )
                },
                label = {
                    Text(
                        text = label,
                        fontSize = 10.sp,
                        fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                        maxLines = 1
                    )
                },
                colors = NavigationBarItemDefaults.colors(
                    selectedIconColor = colorTheme.primaryColor,
                    selectedTextColor = colorTheme.primaryColor,
                    indicatorColor = colorTheme.primaryColor.copy(alpha = 0.18f),
                    unselectedIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
                    unselectedTextColor = MaterialTheme.colorScheme.onSurfaceVariant
                )
            )
        }
    }
}
