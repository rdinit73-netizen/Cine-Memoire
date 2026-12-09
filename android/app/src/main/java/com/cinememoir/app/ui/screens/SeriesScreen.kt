package com.cinememoir.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cinememoir.app.data.ColorThemeConfig
import com.cinememoir.app.model.SeriesReleaseAlert
import com.cinememoir.app.model.SeriesStatus
import com.cinememoir.app.model.TVSeries
import com.cinememoir.app.network.MovieSearchService
import com.cinememoir.app.ui.components.SeriesCard
import com.cinememoir.app.ui.modals.PosterPreviewData

@Composable
fun SeriesScreen(
    series: List<TVSeries>,
    searchQuery: String,
    colorTheme: ColorThemeConfig,
    onSelectSeries: (TVSeries) -> Unit,
    onAddNewSeries: () -> Unit,
    onIncrementEpisode: (String) -> Unit,
    onPlayTrailer: (TVSeries) -> Unit,
    onPlaySoundtrack: (TVSeries) -> Unit = {},
    onPreviewPoster: (PosterPreviewData) -> Unit = {},
    releaseAlerts: List<SeriesReleaseAlert> = emptyList(),
    isCheckingReleases: Boolean = false,
    onOpenReleaseUpdates: () -> Unit = {},
    onRecheckReleases: () -> Unit = {}
) {
    var statusFilter by remember { mutableStateOf("all") }

    val watchingCount = remember(series) { series.count { it.status == SeriesStatus.WATCHING.id } }
    val completedCount = remember(series) { series.count { it.status == SeriesStatus.COMPLETED.id } }
    val episodesWatched = remember(series) { series.sumOf { it.currentEpisode } }

    val filteredSeries = remember(series, statusFilter, searchQuery) {
        series.filter { s ->
            if (statusFilter != "all" && s.status != statusFilter) return@filter false
            if (searchQuery.isNotBlank()) {
                val q = MovieSearchService.normalizeItalian(searchQuery)
                val match = MovieSearchService.normalizeItalian(s.title).contains(q) ||
                    MovieSearchService.normalizeItalian(s.creator).contains(q)
                if (!match) return@filter false
            }
            true
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // TV Series Summary Header
        item {
            Surface(
                shape = RoundedCornerShape(24.dp),
                color = Color(0xFF141414),
                border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF262626))
            ) {
                Column(modifier = Modifier.padding(18.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Box(
                                    modifier = Modifier
                                        .size(28.dp)
                                        .clip(RoundedCornerShape(8.dp))
                                        .background(colorTheme.primaryColor),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(Icons.Default.Tv, null, tint = colorTheme.onPrimaryColor, modifier = Modifier.size(16.dp))
                                }
                                Spacer(Modifier.width(8.dp))
                                Text(
                                    text = "SEZIONE SERIE TV",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Black,
                                    color = colorTheme.primaryColor
                                )
                            }
                            Spacer(Modifier.height(6.dp))
                            Text(
                                text = "Diario delle Serie TV",
                                fontSize = 22.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = Color.White
                            )
                        }

                        Row(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            IconButton(
                                onClick = onRecheckReleases,
                                enabled = !isCheckingReleases,
                                modifier = Modifier
                                    .size(38.dp)
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(Color(0xFF1F1F1F))
                                    .border(1.dp, Color(0xFF333333), RoundedCornerShape(12.dp))
                            ) {
                                Icon(
                                    Icons.Default.Refresh,
                                    contentDescription = "Verifica nuove uscite",
                                    tint = Color.White,
                                    modifier = Modifier.size(18.dp)
                                )
                            }

                            Button(
                                onClick = onAddNewSeries,
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = colorTheme.primaryColor,
                                    contentColor = colorTheme.onPrimaryColor
                                ),
                                shape = RoundedCornerShape(14.dp)
                            ) {
                                Icon(Icons.Default.Add, null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Nuova", fontWeight = FontWeight.Bold, fontSize = 12.sp)
                            }
                        }
                    }

                    Spacer(Modifier.height(14.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        SeriesStatBox("In Visione", watchingCount.toString(), colorTheme.primaryColor, Modifier.weight(1f))
                        SeriesStatBox("Puntate", episodesWatched.toString(), Color.White, Modifier.weight(1f))
                        SeriesStatBox("Completate", completedCount.toString(), Color(0xFF34D399), Modifier.weight(1f))
                    }
                }
            }
        }

        // Release Updates Spotlight Banner
        if (releaseAlerts.isNotEmpty()) {
            item {
                val totalNewEps = releaseAlerts.sumOf { it.newEpisodesCount }
                Surface(
                    shape = RoundedCornerShape(18.dp),
                    color = MaterialTheme.colorScheme.surface,
                    border = androidx.compose.foundation.BorderStroke(1.5.dp, colorTheme.primaryColor.copy(alpha = 0.55f)),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onOpenReleaseUpdates() }
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(38.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .background(colorTheme.primaryColor),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                Icons.Default.NotificationsActive,
                                contentDescription = null,
                                tint = colorTheme.onPrimaryColor,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = if (releaseAlerts.size == 1) {
                                    "Nuove puntate per 1 serie! (+$totalNewEps ep.)"
                                } else {
                                    "Nuove puntate per ${releaseAlerts.size} serie! (+$totalNewEps ep.)"
                                },
                                fontSize = 13.sp,
                                fontWeight = FontWeight.ExtraBold
                            )
                            Text(
                                text = releaseAlerts.joinToString(" · ") { it.seriesTitle },
                                fontSize = 11.sp,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        Button(
                            onClick = onOpenReleaseUpdates,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = colorTheme.primaryColor,
                                contentColor = colorTheme.onPrimaryColor
                            ),
                            shape = RoundedCornerShape(10.dp),
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp)
                        ) {
                            Text("Vedi", fontWeight = FontWeight.Bold, fontSize = 11.sp)
                        }
                    }
                }
            }
        }

        // Status Filter Chips
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                val chips = listOf(
                    "all" to "Tutte (${series.size})",
                    SeriesStatus.WATCHING.id to "In Visione ($watchingCount)",
                    SeriesStatus.COMPLETED.id to "Completate ($completedCount)",
                    SeriesStatus.ON_HOLD.id to "In Pausa",
                    SeriesStatus.WATCHLIST.id to "Da Iniziare"
                )
                chips.forEach { (id, label) ->
                    FilterChip(
                        selected = statusFilter == id,
                        onClick = { statusFilter = id },
                        label = { Text(label, fontSize = 12.sp, fontWeight = FontWeight.SemiBold) }
                    )
                }
            }
        }

        if (filteredSeries.isEmpty()) {
            item {
                Surface(
                    shape = RoundedCornerShape(22.dp),
                    color = MaterialTheme.colorScheme.surface,
                    border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        modifier = Modifier.padding(32.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Icon(Icons.Default.Tv, null, modifier = Modifier.size(44.dp), tint = MaterialTheme.colorScheme.onSurfaceVariant)
                        Spacer(Modifier.height(8.dp))
                        Text("Nessuna serie trovata", fontWeight = FontWeight.Bold, fontSize = 16.sp)
                        Spacer(Modifier.height(12.dp))
                        Button(
                            onClick = onAddNewSeries,
                            colors = ButtonDefaults.buttonColors(containerColor = colorTheme.primaryColor, contentColor = colorTheme.onPrimaryColor)
                        ) {
                            Icon(Icons.Default.Add, null)
                            Spacer(Modifier.width(6.dp))
                            Text("Aggiungi Serie TV", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        } else {
            items(filteredSeries, key = { it.id }) { s ->
                SeriesCard(
                    series = s,
                    colorTheme = colorTheme,
                    onClick = { onSelectSeries(s) },
                    onIncrementEpisode = onIncrementEpisode,
                    onPlayTrailer = onPlayTrailer,
                    onPlaySoundtrack = onPlaySoundtrack,
                    onPreviewPoster = onPreviewPoster
                )
            }
        }

        item { Spacer(Modifier.height(72.dp)) }
    }
}

@Composable
private fun SeriesStatBox(label: String, value: String, accentColor: Color, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(14.dp))
            .background(Color(0xFF1F1F1F))
            .border(1.dp, Color(0xFF2D2D2D), RoundedCornerShape(14.dp))
            .padding(10.dp)
    ) {
        Text(label.uppercase(), fontSize = 9.sp, fontWeight = FontWeight.Bold, color = Color(0xFFA3A3A3))
        Spacer(Modifier.height(4.dp))
        Text(value, fontSize = 20.sp, fontWeight = FontWeight.Black, color = accentColor)
    }
}
