package com.cinememoir.app.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.cinememoir.app.data.ColorThemeConfig
import com.cinememoir.app.data.getEpisodesForSeason
import com.cinememoir.app.model.SeriesStatus
import com.cinememoir.app.model.TVSeries
import com.cinememoir.app.ui.modals.PosterPreviewData

@Composable
fun SeriesCard(
    series: TVSeries,
    colorTheme: ColorThemeConfig,
    onClick: () -> Unit,
    onIncrementEpisode: (String) -> Unit,
    onPlayTrailer: (TVSeries) -> Unit,
    onPlaySoundtrack: (TVSeries) -> Unit = {},
    onPreviewPoster: (PosterPreviewData) -> Unit = {}
) {
    val seasonMaxEp = getEpisodesForSeason(series, series.currentSeason)
    val totalEp = seasonMaxEp ?: series.totalEpisodes ?: 10
    val isAtSeasonEnd = seasonMaxEp != null && series.currentEpisode >= seasonMaxEp
    val isAtSeriesEnd = isAtSeasonEnd && series.totalSeasons != null && series.currentSeason >= series.totalSeasons
    val isFinished = isAtSeriesEnd && series.status == SeriesStatus.COMPLETED.id
    val progress = (series.currentEpisode.toFloat() / totalEp.coerceAtLeast(1).toFloat()).coerceIn(0f, 1f)

    val statusLabel = SeriesStatus.entries.find { it.id == series.status }?.label ?: "In Visione"
    val currentEpisodeData = series.episodes.find {
        it.season == series.currentSeason && it.episode == series.currentEpisode
    }

    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(22.dp),
        color = MaterialTheme.colorScheme.surface,
        border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                // Poster with Sxx · Exx badge & zoom
                Box(
                    modifier = Modifier
                        .width(92.dp)
                        .aspectRatio(3f / 4f)
                        .clip(RoundedCornerShape(14.dp))
                        .background(Color(0xFF171717))
                        .clickable {
                            if (series.posterUrl.isNotBlank()) {
                                onPreviewPoster(
                                    PosterPreviewData(
                                        series.posterUrl,
                                        series.title,
                                        "Stagione ${series.currentSeason} · ${series.creator}"
                                    )
                                )
                            }
                        }
                ) {
                    AsyncImage(
                        model = series.posterUrl,
                        contentDescription = series.title,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize()
                    )

                    Box(
                        modifier = Modifier
                            .align(Alignment.TopEnd)
                            .padding(6.dp)
                            .clip(RoundedCornerShape(6.dp))
                            .background(Color.Black.copy(alpha = 0.72f))
                            .padding(3.dp)
                    ) {
                        Icon(Icons.Default.ZoomIn, contentDescription = "Ingrandisci", tint = Color.White, modifier = Modifier.size(11.dp))
                    }

                    // Sxx · Exx Badge
                    Box(
                        modifier = Modifier
                            .align(Alignment.TopStart)
                            .padding(6.dp)
                            .clip(RoundedCornerShape(7.dp))
                            .background(colorTheme.primaryColor)
                            .padding(horizontal = 6.dp, vertical = 3.dp)
                    ) {
                        Text(
                            text = "S${series.currentSeason} · E${series.currentEpisode.toString().padStart(2, '0')}",
                            color = colorTheme.onPrimaryColor,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Black
                        )
                    }

                    // Platform badge
                    Box(
                        modifier = Modifier
                            .align(Alignment.BottomCenter)
                            .fillMaxWidth()
                            .padding(6.dp)
                            .clip(RoundedCornerShape(6.dp))
                            .background(Color.Black.copy(alpha = 0.8f))
                            .padding(vertical = 2.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(series.platform, color = Color.White, fontSize = 9.sp, fontWeight = FontWeight.SemiBold)
                    }
                }

                // Series Info
                Column(modifier = Modifier.weight(1f)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Top
                    ) {
                        Text(
                            text = series.title,
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.weight(1f)
                        )
                        Text(
                            text = "${series.yearStart}${series.yearEnd?.let { "–$it" } ?: "–in corso"}",
                            fontSize = 11.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }

                    Text(
                        text = series.creator,
                        fontSize = 12.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.padding(top = 2.dp)
                    )

                    Spacer(Modifier.height(6.dp))

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(6.dp))
                                .background(colorTheme.primaryColor.copy(alpha = 0.15f))
                                .padding(horizontal = 7.dp, vertical = 3.dp)
                        ) {
                            Text(statusLabel, fontSize = 10.sp, fontWeight = FontWeight.Bold, color = colorTheme.primaryColor)
                        }
                        if (series.rating > 0) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Default.Star, null, tint = Color(0xFFF59E0B), modifier = Modifier.size(13.dp))
                                Spacer(Modifier.width(2.dp))
                                Text(String.format("%.1f", series.rating), fontSize = 11.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }

                    Spacer(Modifier.height(8.dp))

                    // Quick +1 Puntata button (with rollover / completion state)
                    Button(
                        onClick = { onIncrementEpisode(series.id) },
                        enabled = !isFinished,
                        colors = ButtonDefaults.buttonColors(
                            containerColor = colorTheme.primaryColor,
                            contentColor = colorTheme.onPrimaryColor
                        ),
                        shape = RoundedCornerShape(10.dp),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                        modifier = Modifier.height(34.dp)
                    ) {
                        Icon(
                            if (isFinished) Icons.Default.Check else Icons.Default.Add,
                            contentDescription = null,
                            modifier = Modifier.size(15.dp)
                        )
                        Spacer(Modifier.width(4.dp))
                        Text(
                            text = when {
                                isAtSeriesEnd -> "Serie Finita ✓"
                                isAtSeasonEnd -> "+1 → S${series.currentSeason + 1} E01"
                                else -> "+1 Puntata"
                            },
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }

            // Progress bar
            Spacer(Modifier.height(12.dp))
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.6f))
                    .padding(10.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(
                        text = "Stagione ${series.currentSeason}, Episodio ${series.currentEpisode}",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold
                    )
                    seasonMaxEp?.let {
                        Text(
                            text = "di $it ep.",
                            fontSize = 11.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
                Spacer(Modifier.height(6.dp))
                LinearProgressIndicator(
                    progress = { progress },
                    color = colorTheme.primaryColor,
                    trackColor = MaterialTheme.colorScheme.outline,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(6.dp)
                        .clip(RoundedCornerShape(4.dp))
                )
            }

            // Trama Totale (evidenziata per Serie Non Iniziata / Watchlist) oppure Trama Puntata Corrente + Totale
            if (series.status == SeriesStatus.WATCHLIST.id) {
                Spacer(Modifier.height(10.dp))
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(Color(0xFFA855F7).copy(alpha = 0.12f))
                        .border(1.dp, Color(0xFFA855F7).copy(alpha = 0.35f), RoundedCornerShape(12.dp))
                        .padding(10.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            Icon(Icons.Default.MenuBook, null, tint = Color(0xFFA855F7), modifier = Modifier.size(13.dp))
                            Text(
                                text = "SERIE NON INIZIATA · TRAMA TOTALE",
                                fontSize = 9.sp,
                                fontWeight = FontWeight.Black,
                                color = Color(0xFFA855F7)
                            )
                        }
                        series.totalSeasons?.let {
                            Text("$it stag.", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = Color(0xFFA855F7))
                        }
                    }
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = series.synopsis?.takeIf { it.isNotBlank() }
                            ?: "Nessuna trama totale ancora inserita. Apri la scheda per scaricarla o aggiungerla.",
                        fontSize = 12.sp,
                        lineHeight = 17.sp,
                        color = MaterialTheme.colorScheme.onSurface,
                        maxLines = 4,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            } else {
                if (currentEpisodeData != null && (!currentEpisodeData.synopsis.isNullOrBlank() || currentEpisodeData.title.isNotBlank())) {
                    Spacer(Modifier.height(10.dp))
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.55f))
                            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp))
                            .padding(10.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "TRAMA PUNTATA S${series.currentSeason} · E${series.currentEpisode.toString().padStart(2, '0')}",
                                fontSize = 9.sp,
                                fontWeight = FontWeight.Black,
                                color = colorTheme.primaryColor
                            )
                            currentEpisodeData.runtimeMinutes?.let {
                                Text("${it} min", fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                        if (currentEpisodeData.title.isNotBlank()) {
                            Text(
                                text = currentEpisodeData.title,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.padding(top = 2.dp)
                            )
                        }
                        if (!currentEpisodeData.synopsis.isNullOrBlank()) {
                            Text(
                                text = currentEpisodeData.synopsis,
                                fontSize = 11.sp,
                                lineHeight = 16.sp,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.padding(top = 3.dp)
                            )
                        }
                    }
                }

                if (!series.synopsis.isNullOrBlank()) {
                    Spacer(Modifier.height(8.dp))
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.35f))
                            .border(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.6f), RoundedCornerShape(10.dp))
                            .padding(8.dp)
                    ) {
                        Text(
                            text = "TRAMA TOTALE",
                            fontSize = 9.sp,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Text(
                            text = series.synopsis,
                            fontSize = 11.sp,
                            lineHeight = 16.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.padding(top = 2.dp)
                        )
                    }
                }
            }

            if (!series.favoriteQuote.isNullOrBlank()) {
                Spacer(Modifier.height(10.dp))
                Text(
                    text = "“${series.favoriteQuote}”",
                    fontSize = 12.sp,
                    fontStyle = FontStyle.Italic,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
            }

            // Hashtags horizontally above action buttons
            if (series.tags.isNotEmpty()) {
                Spacer(Modifier.height(10.dp))
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    series.tags.take(3).forEach { tag ->
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(6.dp))
                                .background(MaterialTheme.colorScheme.surfaceVariant)
                                .padding(horizontal = 8.dp, vertical = 3.dp)
                        ) {
                            Text("#$tag", fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1)
                        }
                    }
                }
            }

            // Footer
            Spacer(Modifier.height(10.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically) {
                    TextButton(
                        onClick = { onPlaySoundtrack(series) },
                        contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                    ) {
                        Icon(Icons.Default.MusicNote, null, tint = colorTheme.primaryColor, modifier = Modifier.size(15.dp))
                        Spacer(Modifier.width(3.dp))
                        Text("Sigla / Sound Track", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = colorTheme.primaryColor)
                    }
                    if (!series.sceneClipUrl.isNullOrBlank()) {
                        TextButton(
                            onClick = { onPlayTrailer(series) },
                            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                        ) {
                            Icon(Icons.Default.PlayArrow, null, tint = colorTheme.primaryColor, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(3.dp))
                            Text("Trailer", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = colorTheme.primaryColor)
                        }
                    }
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Scheda", fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Icon(Icons.Default.ChevronRight, null, tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(16.dp))
                }
            }
        }
    }
}
