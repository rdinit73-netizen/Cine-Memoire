package com.cinememoir.app.ui.modals

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material.icons.filled.OpenInNew
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Tv
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import coil.compose.AsyncImage
import com.cinememoir.app.data.ColorThemeConfig
import com.cinememoir.app.model.SeriesReleaseAlert
import com.cinememoir.app.model.SeriesStatus
import com.cinememoir.app.network.SeriesReleaseChecker

@Composable
fun SeriesUpdatesDialog(
    alerts: List<SeriesReleaseAlert>,
    isChecking: Boolean,
    colorTheme: ColorThemeConfig,
    onDismiss: () -> Unit,
    onApplyAlert: (SeriesReleaseAlert) -> Unit,
    onApplyAll: () -> Unit,
    onDismissAlert: (SeriesReleaseAlert) -> Unit,
    onOpenSeries: (String) -> Unit,
    onRecheck: () -> Unit
) {
    val totalNewEpisodes = alerts.sumOf { it.newEpisodesCount }
    val totalNewSeasons = alerts.sumOf { it.newSeasonsCount }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            modifier = Modifier
                .fillMaxWidth(0.95f)
                .fillMaxHeight(0.88f),
            shape = RoundedCornerShape(26.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
        ) {
            Column(modifier = Modifier.fillMaxSize()) {
                // Header
                Surface(
                    color = Color(0xFF141414),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 16.dp, vertical = 14.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Top
                    ) {
                        Row(
                            modifier = Modifier.weight(1f),
                            verticalAlignment = Alignment.Top
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(40.dp)
                                    .clip(RoundedCornerShape(14.dp))
                                    .background(colorTheme.primaryColor),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(
                                    imageVector = Icons.Default.NotificationsActive,
                                    contentDescription = null,
                                    tint = colorTheme.onPrimaryColor,
                                    modifier = Modifier.size(22.dp)
                                )
                            }
                            Spacer(Modifier.width(12.dp))
                            Column {
                                Surface(
                                    color = colorTheme.primaryColor,
                                    shape = RoundedCornerShape(6.dp)
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Icon(
                                            Icons.Default.AutoAwesome,
                                            contentDescription = null,
                                            tint = colorTheme.onPrimaryColor,
                                            modifier = Modifier.size(11.dp)
                                        )
                                        Spacer(Modifier.width(4.dp))
                                        Text(
                                            text = "NUOVE PUNTATE & STAGIONI!",
                                            fontSize = 9.sp,
                                            fontWeight = FontWeight.Black,
                                            color = colorTheme.onPrimaryColor
                                        )
                                    }
                                }
                                Spacer(Modifier.height(4.dp))
                                Text(
                                    text = if (alerts.isNotEmpty()) {
                                        "${alerts.size} ${if (alerts.size == 1) "serie aggiornata" else "serie con nuove uscite"}"
                                    } else {
                                        "Controllo Nuove Uscite"
                                    },
                                    fontSize = 18.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    color = Color.White
                                )
                                Text(
                                    text = if (alerts.isNotEmpty()) {
                                        buildString {
                                            if (totalNewSeasons > 0) {
                                                append("+$totalNewSeasons ${if (totalNewSeasons == 1) "nuova stagione" else "nuove stagioni"} · ")
                                            }
                                            append("+$totalNewEpisodes ${if (totalNewEpisodes == 1) "nuovo episodio trasmesso" else "nuovi episodi trasmessi"}")
                                        }
                                    } else {
                                        "Verifica su serie in visione, completate o in lista"
                                    },
                                    fontSize = 11.sp,
                                    color = Color(0xFFA3A3A3)
                                )
                            }
                        }

                        Row(verticalAlignment = Alignment.CenterVertically) {
                            IconButton(
                                onClick = onRecheck,
                                enabled = !isChecking
                            ) {
                                Icon(
                                    Icons.Default.Refresh,
                                    contentDescription = "Ricontrolla",
                                    tint = Color.White
                                )
                            }
                            IconButton(onClick = onDismiss) {
                                Icon(
                                    Icons.Default.Close,
                                    contentDescription = "Chiudi",
                                    tint = Color.White
                                )
                            }
                        }
                    }
                }

                // Body
                Box(modifier = Modifier.weight(1f).fillMaxWidth()) {
                    when {
                        isChecking && alerts.isEmpty() -> {
                            Column(
                                modifier = Modifier
                                    .fillMaxSize()
                                    .padding(24.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.Center
                            ) {
                                CircularProgressIndicator(color = colorTheme.primaryColor)
                                Spacer(Modifier.height(14.dp))
                                Text(
                                    text = "Controllo nuove puntate e stagioni in corso...",
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 14.sp
                                )
                                Spacer(Modifier.height(4.dp))
                                Text(
                                    text = "Verifica degli episodi già trasmessi per le tue serie salvate.",
                                    fontSize = 12.sp,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }

                        alerts.isEmpty() -> {
                            Column(
                                modifier = Modifier
                                    .fillMaxSize()
                                    .padding(28.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.Center
                            ) {
                                Icon(
                                    imageVector = Icons.Default.CheckCircle,
                                    contentDescription = null,
                                    tint = Color(0xFF10B981),
                                    modifier = Modifier.size(48.dp)
                                )
                                Spacer(Modifier.height(10.dp))
                                Text(
                                    text = "Tutte le tue serie sono aggiornate",
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 16.sp
                                )
                                Spacer(Modifier.height(4.dp))
                                Text(
                                    text = "Nessuna nuova puntata o stagione trasmessa rispetto a quelle salvate nel tuo diario.",
                                    fontSize = 12.sp,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }

                        else -> {
                            LazyColumn(
                                modifier = Modifier.fillMaxSize(),
                                contentPadding = PaddingValues(14.dp),
                                verticalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                items(alerts, key = { it.seriesId }) { alert ->
                                    SeriesAlertCard(
                                        alert = alert,
                                        colorTheme = colorTheme,
                                        onApply = { onApplyAlert(alert) },
                                        onDismiss = { onDismissAlert(alert) },
                                        onOpen = { onOpenSeries(alert.seriesId) }
                                    )
                                }
                            }
                        }
                    }
                }

                // Footer
                Surface(
                    color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 16.dp, vertical = 12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        OutlinedButton(
                            onClick = onDismiss,
                            shape = RoundedCornerShape(12.dp)
                        ) {
                            Text(
                                text = if (alerts.isNotEmpty()) "Più tardi" else "Chiudi",
                                fontWeight = FontWeight.Bold,
                                fontSize = 12.sp
                            )
                        }

                        if (alerts.isNotEmpty()) {
                            Button(
                                onClick = onApplyAll,
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = colorTheme.primaryColor,
                                    contentColor = colorTheme.onPrimaryColor
                                ),
                                shape = RoundedCornerShape(12.dp)
                            ) {
                                Icon(Icons.Default.AutoAwesome, null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(6.dp))
                                Text(
                                    text = if (alerts.size > 1) "Aggiorna Tutte (${alerts.size})" else "Aggiorna Ora",
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 12.sp
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun SeriesAlertCard(
    alert: SeriesReleaseAlert,
    colorTheme: ColorThemeConfig,
    onApply: () -> Unit,
    onDismiss: () -> Unit,
    onOpen: () -> Unit
) {
    val statusLabel = SeriesStatus.entries.find { it.id == alert.currentStatus }?.label ?: "In Visione"
    val isCompletedResuming = alert.currentStatus == SeriesStatus.COMPLETED.id && alert.newSeasonsCount > 0
    val formattedDate = SeriesReleaseChecker.formatItalianDate(alert.latestEpisodeAirDate)

    Surface(
        shape = RoundedCornerShape(18.dp),
        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.35f),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
    ) {
        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Box(
                    modifier = Modifier
                        .width(66.dp)
                        .height(98.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(MaterialTheme.colorScheme.surfaceVariant)
                        .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp)),
                    contentAlignment = Alignment.Center
                ) {
                    if (alert.posterUrl.isNotBlank()) {
                        AsyncImage(
                            model = alert.posterUrl,
                            contentDescription = alert.seriesTitle,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize()
                        )
                    } else {
                        Icon(Icons.Default.Tv, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }

                Column(modifier = Modifier.weight(1f)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Surface(
                            color = MaterialTheme.colorScheme.surfaceVariant,
                            shape = RoundedCornerShape(6.dp)
                        ) {
                            Text(
                                text = statusLabel,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                            )
                        }
                        Surface(
                            color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.7f),
                            shape = RoundedCornerShape(6.dp)
                        ) {
                            Text(
                                text = alert.platform,
                                fontSize = 10.sp,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                            )
                        }
                    }

                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = alert.seriesTitle,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.ExtraBold,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis
                    )

                    Spacer(Modifier.height(6.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        if (alert.newSeasonsCount > 0) {
                            Surface(
                                color = colorTheme.primaryColor,
                                shape = RoundedCornerShape(8.dp)
                            ) {
                                Text(
                                    text = "+${alert.newSeasonsCount} ${if (alert.newSeasonsCount == 1) "Nuova Stagione" else "Nuove Stagioni"}",
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.Black,
                                    color = colorTheme.onPrimaryColor,
                                    modifier = Modifier.padding(horizontal = 7.dp, vertical = 3.dp)
                                )
                            }
                        }
                        if (alert.newEpisodesCount > 0) {
                            Surface(
                                color = Color(0xFF10B981).copy(alpha = 0.16f),
                                shape = RoundedCornerShape(8.dp),
                                border = BorderStroke(1.dp, Color(0xFF10B981).copy(alpha = 0.35f))
                            ) {
                                Text(
                                    text = "+${alert.newEpisodesCount} ${if (alert.newEpisodesCount == 1) "Nuovo Episodio" else "Nuovi Episodi"}",
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = Color(0xFF10B981),
                                    modifier = Modifier.padding(horizontal = 7.dp, vertical = 3.dp)
                                )
                            }
                        }
                    }

                    Spacer(Modifier.height(5.dp))
                    Text(
                        text = "Da ${alert.savedSeasons} st. (${alert.savedEpisodesCount} ep.) → ${alert.updatedTotalSeasons} st. (${alert.updatedTotalEpisodes} ep.)",
                        fontSize = 11.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }

            // Latest aired episode preview
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
            ) {
                Column(modifier = Modifier.fillMaxWidth().padding(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            modifier = Modifier.weight(1f),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Surface(
                                color = colorTheme.primaryColor,
                                shape = RoundedCornerShape(6.dp)
                            ) {
                                Text(
                                    text = "S${alert.latestEpisodeSeason}·E${alert.latestEpisodeNumber.toString().padStart(2, '0')}",
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.Black,
                                    color = colorTheme.onPrimaryColor,
                                    modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                )
                            }
                            Spacer(Modifier.width(6.dp))
                            Text(
                                text = alert.latestEpisodeTitle ?: "Episodio ${alert.latestEpisodeNumber}",
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        if (formattedDate != null) {
                            Spacer(Modifier.width(6.dp))
                            Text(
                                text = formattedDate,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }

                    if (!alert.latestEpisodeSynopsis.isNullOrBlank()) {
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = alert.latestEpisodeSynopsis,
                            fontSize = 11.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis,
                            lineHeight = 15.sp
                        )
                    }
                }
            }

            // Actions
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End,
                verticalAlignment = Alignment.CenterVertically
            ) {
                TextButton(
                    onClick = onDismiss,
                    contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp)
                ) {
                    Icon(Icons.Default.VisibilityOff, null, modifier = Modifier.size(14.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Ignora", fontSize = 11.sp)
                }

                TextButton(
                    onClick = onOpen,
                    contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp)
                ) {
                    Icon(Icons.Default.OpenInNew, null, modifier = Modifier.size(14.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Apri", fontSize = 11.sp)
                }

                Spacer(Modifier.width(4.dp))
                Button(
                    onClick = onApply,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = colorTheme.primaryColor,
                        contentColor = colorTheme.onPrimaryColor
                    ),
                    shape = RoundedCornerShape(10.dp),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Icon(
                        imageVector = if (isCompletedResuming) Icons.Default.PlayArrow else Icons.Default.Check,
                        contentDescription = null,
                        modifier = Modifier.size(14.dp)
                    )
                    Spacer(Modifier.width(4.dp))
                    Text(
                        text = if (isCompletedResuming) "Aggiorna & Riprendi" else "Aggiorna",
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }
    }
}
