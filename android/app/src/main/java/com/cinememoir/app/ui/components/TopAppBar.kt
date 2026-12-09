package com.cinememoir.app.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cinememoir.app.data.ColorThemeConfig
import com.cinememoir.app.model.ActiveTab

@Composable
fun CineTopAppBar(
    activeTab: ActiveTab,
    onTabChange: (ActiveTab) -> Unit,
    onOpenAddModal: () -> Unit,
    onOpenExportModal: () -> Unit,
    searchQuery: String,
    onSearchChange: (String) -> Unit,
    isDarkTheme: Boolean,
    onToggleTheme: () -> Unit,
    colorTheme: ColorThemeConfig,
    totalWatchedCount: Int,
    totalHours: Double,
    seriesUpdatesCount: Int = 0,
    onOpenSeriesUpdates: (() -> Unit)? = null
) {
    var searchOpen by remember { mutableStateOf(false) }

    Surface(
        color = MaterialTheme.colorScheme.surface.copy(alpha = 0.96f),
        tonalElevation = 2.dp,
        shadowElevation = 2.dp
    ) {
        Column(modifier = Modifier.fillMaxWidth()) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .statusBarsPadding()
                    .padding(horizontal = 14.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                // Brand Zone
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.clickable { onTabChange(ActiveTab.DIARY) }
                ) {
                    Box(
                        modifier = Modifier
                            .size(38.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(colorTheme.primaryColor.copy(alpha = 0.15f))
                            .border(1.dp, colorTheme.primaryColor.copy(alpha = 0.35f), RoundedCornerShape(12.dp)),
                        contentAlignment = Alignment.Center
                    ) {
                        val brandTint = colorTheme.primaryColor
                        Canvas(modifier = Modifier.size(22.dp)) {
                            val strokeW = size.width * 0.09f
                            val frameLeft = size.width * 0.10f
                            val frameTop = size.height * 0.17f
                            val frameW = size.width * 0.80f
                            val frameH = size.height * 0.52f
                            drawRoundRect(
                                color = brandTint,
                                topLeft = Offset(frameLeft, frameTop),
                                size = Size(frameW, frameH),
                                cornerRadius = CornerRadius(size.width * 0.12f, size.width * 0.12f),
                                style = Stroke(width = strokeW)
                            )
                            val playPath = Path().apply {
                                moveTo(size.width * 0.43f, size.height * 0.32f)
                                lineTo(size.width * 0.62f, size.height * 0.43f)
                                lineTo(size.width * 0.43f, size.height * 0.54f)
                                close()
                            }
                            drawPath(path = playPath, color = brandTint)
                            drawLine(
                                color = brandTint,
                                start = Offset(size.width * 0.50f, frameTop + frameH),
                                end = Offset(size.width * 0.50f, size.height * 0.82f),
                                strokeWidth = strokeW,
                                cap = StrokeCap.Round
                            )
                            drawLine(
                                color = brandTint,
                                start = Offset(size.width * 0.33f, size.height * 0.82f),
                                end = Offset(size.width * 0.67f, size.height * 0.82f),
                                strokeWidth = strokeW,
                                cap = StrokeCap.Round
                            )
                        }
                    }
                    Spacer(modifier = Modifier.width(10.dp))
                    Column {
                        Text(
                            text = "CineMemoir",
                            fontSize = 17.sp,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Text(
                            text = "$totalWatchedCount visti · ${String.format("%.1f", totalHours)}h",
                            fontSize = 11.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }

                // Action buttons
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    IconButton(
                        onClick = { searchOpen = !searchOpen },
                        modifier = Modifier
                            .size(36.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(10.dp))
                    ) {
                        Icon(Icons.Default.Search, contentDescription = "Cerca", modifier = Modifier.size(18.dp))
                    }

                    IconButton(
                        onClick = { onTabChange(ActiveTab.SETTINGS) },
                        modifier = Modifier
                            .size(36.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(10.dp))
                    ) {
                        Icon(
                            Icons.Default.Palette,
                            contentDescription = "Set Colori",
                            tint = colorTheme.primaryColor,
                            modifier = Modifier.size(18.dp)
                        )
                    }

                    if (onOpenSeriesUpdates != null) {
                        Box(modifier = Modifier.size(38.dp), contentAlignment = Alignment.Center) {
                            IconButton(
                                onClick = onOpenSeriesUpdates,
                                modifier = Modifier
                                    .size(36.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(10.dp))
                            ) {
                                Icon(
                                    Icons.Default.Notifications,
                                    contentDescription = "Avvisi Serie TV",
                                    tint = if (seriesUpdatesCount > 0) colorTheme.primaryColor else MaterialTheme.colorScheme.onSurface,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                            if (seriesUpdatesCount > 0) {
                                Box(
                                    modifier = Modifier
                                        .align(Alignment.TopEnd)
                                        .defaultMinSize(minWidth = 16.dp, minHeight = 16.dp)
                                        .clip(CircleShape)
                                        .background(colorTheme.primaryColor)
                                        .padding(horizontal = 4.dp),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Text(
                                        text = seriesUpdatesCount.toString(),
                                        fontSize = 9.sp,
                                        fontWeight = FontWeight.Black,
                                        color = colorTheme.onPrimaryColor
                                    )
                                }
                            }
                        }
                    }

                    IconButton(
                        onClick = onOpenExportModal,
                        modifier = Modifier
                            .size(36.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(10.dp))
                    ) {
                        Icon(Icons.Default.Download, contentDescription = "Backup", modifier = Modifier.size(18.dp))
                    }

                    IconButton(
                        onClick = onToggleTheme,
                        modifier = Modifier
                            .size(36.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(10.dp))
                    ) {
                        Icon(
                            imageVector = if (isDarkTheme) Icons.Default.LightMode else Icons.Default.DarkMode,
                            contentDescription = "Tema",
                            tint = if (isDarkTheme) colorTheme.primaryColor else MaterialTheme.colorScheme.onSurface,
                            modifier = Modifier.size(18.dp)
                        )
                    }

                    Button(
                        onClick = onOpenAddModal,
                        colors = ButtonDefaults.buttonColors(
                            containerColor = colorTheme.primaryColor,
                            contentColor = colorTheme.onPrimaryColor
                        ),
                        shape = RoundedCornerShape(10.dp),
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 0.dp),
                        modifier = Modifier.height(36.dp)
                    ) {
                        Icon(Icons.Default.Add, contentDescription = "Aggiungi", modifier = Modifier.size(18.dp))
                    }
                }
            }

            if (searchOpen) {
                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = onSearchChange,
                    placeholder = { Text("Cerca film, regista, citazione in italiano...", fontSize = 12.sp) },
                    singleLine = true,
                    leadingIcon = { Icon(Icons.Default.Search, contentDescription = null, modifier = Modifier.size(16.dp)) },
                    trailingIcon = {
                        if (searchQuery.isNotEmpty()) {
                            IconButton(onClick = { onSearchChange("") }) {
                                Icon(Icons.Default.Close, contentDescription = "Pulisci", modifier = Modifier.size(16.dp))
                            }
                        }
                    },
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 14.dp, vertical = 6.dp)
                )
            }
        }
    }
}
