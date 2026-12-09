package com.cinememoir.app.ui.modals

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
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
import androidx.compose.ui.window.Dialog
import com.cinememoir.app.data.ColorThemeConfig

enum class ResetArchiveScope {
    ALL,
    MOVIES,
    SERIES
}

@Composable
fun ResetArchivesDialog(
    moviesCount: Int,
    seriesCount: Int,
    colorTheme: ColorThemeConfig,
    onExportBackup: () -> Unit,
    onConfirmReset: (ResetArchiveScope) -> Unit,
    onDismiss: () -> Unit
) {
    var step by remember { mutableIntStateOf(1) }
    var scope by remember { mutableStateOf(ResetArchiveScope.ALL) }
    var acknowledged by remember { mutableStateOf(false) }

    val dangerRed = Color(0xFFDC2626)
    val targetCount = when (scope) {
        ResetArchiveScope.ALL -> moviesCount + seriesCount
        ResetArchiveScope.MOVIES -> moviesCount
        ResetArchiveScope.SERIES -> seriesCount
    }
    val scopeTitle = when (scope) {
        ResetArchiveScope.ALL -> "tutti gli archivi (Film e Serie TV)"
        ResetArchiveScope.MOVIES -> "solo l'archivio Film"
        ResetArchiveScope.SERIES -> "solo l'archivio Serie TV"
    }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(22.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, dangerRed.copy(alpha = 0.35f))
        ) {
            Column(
                modifier = Modifier.padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                // Header
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(38.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .background(dangerRed.copy(alpha = 0.14f)),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = if (step == 1) Icons.Default.DeleteForever else Icons.Default.Warning,
                                contentDescription = null,
                                tint = dangerRed,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                        Column {
                            Text(
                                text = "DOPPIA CONFERMA · PASSAGGIO $step DI 2",
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Black,
                                color = dangerRed
                            )
                            Text(
                                text = if (step == 1) "Pulisci Archivi e Dati di Test" else "Conferma Definitiva Reset",
                                fontSize = 16.sp,
                                fontWeight = FontWeight.ExtraBold
                            )
                        }
                    }
                    IconButton(onClick = onDismiss, modifier = Modifier.size(32.dp)) {
                        Icon(Icons.Default.Close, contentDescription = "Chiudi", modifier = Modifier.size(18.dp))
                    }
                }

                HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.6f))

                if (step == 1) {
                    Text(
                        text = "Questa funzione svuota gli archivi locali (inclusi i dati di esempio o di test) per lasciarti iniziare l'inserimento reale da zero.",
                        fontSize = 12.sp,
                        lineHeight = 17.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )

                    Text(
                        text = "COSA VUOI PULIRE?",
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )

                    // Scope options
                    ScopeOptionCard(
                        selected = scope == ResetArchiveScope.ALL,
                        title = "Tutti gli archivi (Film + Serie TV)",
                        subtitle = "Azzera completamente l'app per iniziare da zero",
                        countLabel = "${moviesCount + seriesCount} elem.",
                        dangerColor = dangerRed,
                        onClick = { scope = ResetArchiveScope.ALL }
                    )

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        ScopeOptionCard(
                            selected = scope == ResetArchiveScope.MOVIES,
                            title = "Solo Film",
                            subtitle = "$moviesCount salvati",
                            countLabel = null,
                            dangerColor = dangerRed,
                            modifier = Modifier.weight(1f),
                            onClick = { scope = ResetArchiveScope.MOVIES }
                        )
                        ScopeOptionCard(
                            selected = scope == ResetArchiveScope.SERIES,
                            title = "Solo Serie TV",
                            subtitle = "$seriesCount salvate",
                            countLabel = null,
                            dangerColor = dangerRed,
                            modifier = Modifier.weight(1f),
                            onClick = { scope = ResetArchiveScope.SERIES }
                        )
                    }

                    if (targetCount > 0) {
                        OutlinedButton(
                            onClick = onExportBackup,
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(12.dp)
                        ) {
                            Icon(
                                Icons.Default.Download,
                                contentDescription = null,
                                tint = colorTheme.primaryColor,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(Modifier.width(6.dp))
                            Text("Condividi prima Backup JSON", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.End
                    ) {
                        TextButton(onClick = onDismiss) {
                            Text("Annulla")
                        }
                        Spacer(Modifier.width(8.dp))
                        Button(
                            onClick = {
                                acknowledged = false
                                step = 2
                            },
                            enabled = targetCount > 0,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = dangerRed,
                                contentColor = Color.White
                            ),
                            shape = RoundedCornerShape(12.dp)
                        ) {
                            Text(
                                text = if (targetCount == 0) "Archivio già vuoto" else "Prosegui (1/2)",
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                } else {
                    // Step 2: Final confirmation
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = dangerRed.copy(alpha = 0.1f),
                        border = BorderStroke(1.dp, dangerRed.copy(alpha = 0.35f))
                    ) {
                        Column(
                            modifier = Modifier.padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Text(
                                text = "Attenzione: operazione irreversibile",
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                color = dangerRed
                            )
                            Text(
                                text = "Stai per eliminare definitivamente $targetCount elementi da $scopeTitle. I titoli di esempio non verranno ricaricati automaticamente e potrai inserire subito i tuoi titoli reali.",
                                fontSize = 12.sp,
                                lineHeight = 17.sp,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                        }
                    }

                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.6f),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { acknowledged = !acknowledged }
                    ) {
                        Row(
                            modifier = Modifier.padding(10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Checkbox(
                                checked = acknowledged,
                                onCheckedChange = { acknowledged = it },
                                colors = CheckboxDefaults.colors(checkedColor = dangerRed)
                            )
                            Spacer(Modifier.width(4.dp))
                            Text(
                                text = "Confermo di voler svuotare definitivamente $scopeTitle e iniziare l'archivio reale.",
                                fontSize = 12.sp,
                                lineHeight = 16.sp,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        TextButton(
                            onClick = {
                                acknowledged = false
                                step = 1
                            }
                        ) {
                            Icon(Icons.Default.ArrowBack, null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Indietro")
                        }
                        Button(
                            onClick = {
                                onConfirmReset(scope)
                                onDismiss()
                            },
                            enabled = acknowledged,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = dangerRed,
                                contentColor = Color.White
                            ),
                            shape = RoundedCornerShape(12.dp)
                        ) {
                            Icon(Icons.Default.CheckCircle, null, modifier = Modifier.size(15.dp))
                            Spacer(Modifier.width(5.dp))
                            Text("Elimina (2/2)", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ScopeOptionCard(
    selected: Boolean,
    title: String,
    subtitle: String,
    countLabel: String?,
    dangerColor: Color,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    Surface(
        shape = RoundedCornerShape(14.dp),
        color = if (selected) dangerColor.copy(alpha = 0.1f) else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
        border = BorderStroke(
            width = if (selected) 1.5.dp else 1.dp,
            color = if (selected) dangerColor else MaterialTheme.colorScheme.outline
        ),
        modifier = modifier
            .fillMaxWidth()
            .clickable { onClick() }
    ) {
        Row(
            modifier = Modifier.padding(12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(title, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                Text(subtitle, fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            if (countLabel != null) {
                Text(
                    text = countLabel,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Black,
                    color = dangerColor,
                    modifier = Modifier.padding(start = 8.dp)
                )
            }
        }
    }
}
