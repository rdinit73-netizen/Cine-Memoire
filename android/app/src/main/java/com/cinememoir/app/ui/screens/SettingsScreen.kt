package com.cinememoir.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cinememoir.app.data.COLOR_THEMES
import com.cinememoir.app.data.ColorThemeConfig
import com.cinememoir.app.model.CardLayoutMode
import com.cinememoir.app.model.ColorThemeId

@Composable
fun SettingsScreen(
    isDarkTheme: Boolean,
    onToggleTheme: () -> Unit,
    currentColorThemeId: ColorThemeId,
    onColorThemeChange: (ColorThemeId) -> Unit,
    currentLayout: CardLayoutMode,
    onLayoutChange: (CardLayoutMode) -> Unit,
    colorTheme: ColorThemeConfig,
    moviesCount: Int,
    seriesCount: Int,
    onExportJson: () -> Unit,
    onOpenResetDialog: () -> Unit,
    onResetDefaults: () -> Unit
) {
    var confirmRestoreDefaults by remember { mutableStateOf(false) }
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(14.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            Text("Impostazioni & Set Colori", fontSize = 22.sp, fontWeight = FontWeight.Black)
            Text(
                "Personalizza l'aspetto del tuo diario cinematografico",
                fontSize = 12.sp,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        // Dark / Light Mode
        item {
            Surface(
                shape = RoundedCornerShape(18.dp),
                color = MaterialTheme.colorScheme.surface,
                border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onToggleTheme() }
                        .padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text("Modalità Cinema Dark", fontSize = 15.sp, fontWeight = FontWeight.Bold)
                        Text(
                            if (isDarkTheme) "Tema scuro attivo" else "Tema chiaro attivo",
                            fontSize = 12.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Switch(checked = isDarkTheme, onCheckedChange = { onToggleTheme() })
                }
            }
        }

        // 7 Color Themes
        item {
            Surface(
                shape = RoundedCornerShape(18.dp),
                color = MaterialTheme.colorScheme.surface,
                border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Set Colori Disponibili", fontSize = 15.sp, fontWeight = FontWeight.Bold)
                    COLOR_THEMES.forEach { theme ->
                        val selected = theme.id == currentColorThemeId
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .border(
                                    width = if (selected) 2.dp else 1.dp,
                                    color = if (selected) theme.primaryColor else MaterialTheme.colorScheme.outline,
                                    shape = RoundedCornerShape(12.dp)
                                )
                                .clickable { onColorThemeChange(theme.id) }
                                .padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(28.dp)
                                    .clip(CircleShape)
                                    .background(theme.primaryColor)
                            )
                            Column(modifier = Modifier.weight(1f)) {
                                Text(theme.name, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                                Text(theme.subtitle, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            if (selected) {
                                Icon(Icons.Default.CheckCircle, null, tint = theme.primaryColor)
                            }
                        }
                    }
                }
            }
        }

        // Card Layout Selector
        item {
            Surface(
                shape = RoundedCornerShape(18.dp),
                color = MaterialTheme.colorScheme.surface,
                border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Layout Schede Film", fontSize = 15.sp, fontWeight = FontWeight.Bold)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        CardLayoutMode.entries.forEach { mode ->
                            FilterChip(
                                selected = currentLayout == mode,
                                onClick = { onLayoutChange(mode) },
                                label = { Text(mode.label, fontSize = 11.sp) }
                            )
                        }
                    }
                }
            }
        }

        // Backup & Reset
        item {
            Surface(
                shape = RoundedCornerShape(18.dp),
                color = MaterialTheme.colorScheme.surface,
                border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Archivio Locale", fontSize = 15.sp, fontWeight = FontWeight.Bold)
                    Text(
                        "$moviesCount film e $seriesCount serie TV salvati sul dispositivo.",
                        fontSize = 12.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Button(
                        onClick = onExportJson,
                        colors = ButtonDefaults.buttonColors(containerColor = colorTheme.primaryColor, contentColor = colorTheme.onPrimaryColor),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Icon(Icons.Default.Download, null)
                        Spacer(Modifier.width(8.dp))
                        Text("Backup e Ripristino JSON", fontWeight = FontWeight.Bold)
                    }

                    val dangerRed = Color(0xFFDC2626)
                    OutlinedButton(
                        onClick = onOpenResetDialog,
                        border = androidx.compose.foundation.BorderStroke(1.dp, dangerRed.copy(alpha = 0.5f)),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = dangerRed),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Icon(Icons.Default.DeleteForever, null)
                        Spacer(Modifier.width(8.dp))
                        Text("Svuota Archivi / Reset Dati", fontWeight = FontWeight.Bold)
                    }
                    Text(
                        "Pulisce i dati di test o l'intero archivio (con doppia conferma) per iniziare l'inserimento reale.",
                        fontSize = 11.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )

                    HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))

                    if (confirmRestoreDefaults) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            OutlinedButton(
                                onClick = { confirmRestoreDefaults = false },
                                modifier = Modifier.weight(1f)
                            ) {
                                Text("Annulla", fontSize = 12.sp)
                            }
                            Button(
                                onClick = {
                                    confirmRestoreDefaults = false
                                    onResetDefaults()
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = colorTheme.primaryColor, contentColor = colorTheme.onPrimaryColor),
                                modifier = Modifier.weight(1f)
                            ) {
                                Text("Conferma", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    } else {
                        TextButton(
                            onClick = { confirmRestoreDefaults = true },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(Icons.Default.Refresh, null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Ripristina Titoli di Esempio", fontSize = 12.sp)
                        }
                    }
                }
            }
        }

        item { Spacer(Modifier.height(72.dp)) }
    }
}
