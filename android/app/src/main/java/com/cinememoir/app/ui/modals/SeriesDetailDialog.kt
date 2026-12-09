package com.cinememoir.app.ui.modals

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import coil.compose.AsyncImage
import com.cinememoir.app.data.ColorThemeConfig
import com.cinememoir.app.data.getEpisodesForSeason
import com.cinememoir.app.model.SeriesEpisode
import com.cinememoir.app.model.SeriesStatus
import com.cinememoir.app.model.TVSeries
import com.cinememoir.app.network.MovieSearchService
import com.cinememoir.app.network.WikipediaAndTranslator
import kotlinx.coroutines.launch

private data class EpisodeDraft(
    val season: Int,
    val episode: Int,
    val title: String,
    val synopsis: String
)

@Composable
fun SeriesDetailDialog(
    series: TVSeries,
    colorTheme: ColorThemeConfig,
    onDismiss: () -> Unit,
    onEdit: (TVSeries) -> Unit,
    onDelete: (String) -> Unit,
    onUpdateProgress: (String, Int, Int, String?) -> Unit,
    onIncrementEpisode: (String) -> Unit = {},
    onSaveEpisodes: (String, List<SeriesEpisode>, String?, List<Int>?) -> Unit = { _, _, _, _ -> },
    onPlayTrailer: (TVSeries) -> Unit,
    onPlaySoundtrack: (TVSeries) -> Unit = {},
    onPreviewPoster: (PosterPreviewData) -> Unit = {}
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var showDeleteConfirm by remember { mutableStateOf(false) }
    var guideSeason by remember(series.id) { mutableStateOf(series.currentSeason.coerceAtLeast(1)) }
    var isFetchingPlots by remember(series.id) { mutableStateOf(false) }
    var fetchStatusMsg by remember(series.id) { mutableStateOf<String?>(null) }
    var editingEp by remember(series.id) { mutableStateOf<EpisodeDraft?>(null) }
    var autoTriggered by remember(series.id) { mutableStateOf(false) }

    val seasonMaxEp = getEpisodesForSeason(series, series.currentSeason)
    val isAtSeasonEnd = seasonMaxEp != null && series.currentEpisode >= seasonMaxEp
    val isAtMaxSeason = series.totalSeasons != null && series.currentSeason >= series.totalSeasons
    val isAtSeriesEnd = isAtSeasonEnd && isAtMaxSeason
    val isFinished = isAtSeriesEnd && series.status == SeriesStatus.COMPLETED.id
    val currentEpisodeData = series.episodes.find {
        it.season == series.currentSeason && it.episode == series.currentEpisode
    }

    val latestSeries by rememberUpdatedState(series)

    fun fetchEpisodePlots(forceRefresh: Boolean = false) {
        if (isFetchingPlots) return
        val targetSeries = latestSeries
        val targetId = targetSeries.id
        scope.launch {
            isFetchingPlots = true
            fetchStatusMsg = null
            val res = MovieSearchService.fetchSeriesEpisodePlots(
                title = targetSeries.title,
                imdbId = targetSeries.imdbId,
                originalTitle = targetSeries.originalTitle,
                existingEpisodes = targetSeries.episodes,
                existingSynopsis = targetSeries.synopsis,
                yearStart = targetSeries.yearStart,
                forceRefresh = forceRefresh
            )
            if (latestSeries.id != targetId) return@launch
            if (res.episodes.isNotEmpty() || !res.synopsis.isNullOrBlank()) {
                onSaveEpisodes(
                    targetId,
                    res.episodes,
                    res.synopsis?.takeIf { it.isNotBlank() },
                    if (targetSeries.episodesPerSeason.isEmpty() || forceRefresh) res.episodesPerSeason else null
                )
                val withPlotCount = res.episodes.count { !it.synopsis.isNullOrBlank() }
                val notes = mutableListOf<String>()
                if (res.wikiCount > 0) notes.add("${res.wikiCount} da Wikipedia IT")
                if (res.translatedCount > 0) notes.add("${res.translatedCount} tradotte in IT")
                val suffix = if (notes.isNotEmpty()) " (${notes.joinToString(", ")})" else ""
                fetchStatusMsg = "Aggiornate $withPlotCount puntate in italiano$suffix!"
            } else {
                fetchStatusMsg = "Nessuna nuova trama puntata trovata online."
            }
            isFetchingPlots = false
        }
    }

    LaunchedEffect(series.id) {
        val hasForeignSyn = !series.synopsis.isNullOrBlank() && !WikipediaAndTranslator.isProbablyItalian(series.synopsis)
        val hasForeignEps = series.episodes.any { !it.synopsis.isNullOrBlank() && !WikipediaAndTranslator.isProbablyItalian(it.synopsis) }
        if (!autoTriggered && (hasForeignSyn || hasForeignEps)) {
            autoTriggered = true
            fetchEpisodePlots(forceRefresh = false)
        }
    }

    fun saveEditedEpisode() {
        val draft = editingEp ?: return
        val updated = series.episodes.toMutableList()
        val idx = updated.indexOfFirst { it.season == draft.season && it.episode == draft.episode }
        val existing = if (idx >= 0) updated[idx] else null
        val entry = SeriesEpisode(
            season = draft.season,
            episode = draft.episode,
            title = draft.title.trim().ifBlank { "Episodio ${draft.episode}" },
            synopsis = draft.synopsis.trim().ifBlank { null },
            runtimeMinutes = existing?.runtimeMinutes,
            airDate = existing?.airDate
        )
        if (idx >= 0) updated[idx] = entry else updated.add(entry)
        updated.sortWith(compareBy<SeriesEpisode> { it.season }.thenBy { it.episode })
        onSaveEpisodes(series.id, updated, null, null)
        editingEp = null
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            modifier = Modifier
                .fillMaxWidth(0.95f)
                .fillMaxHeight(0.90f),
            shape = RoundedCornerShape(24.dp),
            color = MaterialTheme.colorScheme.surface
        ) {
            Column(modifier = Modifier.fillMaxSize()) {
                // Header
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Scheda Serie TV", fontWeight = FontWeight.Black, fontSize = 14.sp, color = colorTheme.primaryColor)
                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        IconButton(onClick = { onEdit(series) }) {
                            Icon(Icons.Default.Edit, contentDescription = "Modifica")
                        }
                        IconButton(onClick = onDismiss) {
                            Icon(Icons.Default.Close, contentDescription = "Chiudi")
                        }
                    }
                }

                HorizontalDivider()

                Column(
                    modifier = Modifier
                        .weight(1f)
                        .verticalScroll(rememberScrollState())
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    // Hero
                    Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                        Box(
                            modifier = Modifier
                                .width(110.dp)
                                .aspectRatio(3f / 4f)
                                .clip(RoundedCornerShape(14.dp))
                                .background(Color(0xFF171717))
                                .clickable {
                                    if (series.posterUrl.isNotBlank()) {
                                        onPreviewPoster(PosterPreviewData(series.posterUrl, series.title, "Stagione ${series.currentSeason} · ${series.creator}"))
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
                                    .align(Alignment.BottomEnd)
                                    .padding(6.dp)
                                    .clip(RoundedCornerShape(6.dp))
                                    .background(Color.Black.copy(alpha = 0.72f))
                                    .padding(4.dp)
                            ) {
                                Icon(Icons.Default.ZoomIn, contentDescription = "Ingrandisci locandina", tint = Color.White, modifier = Modifier.size(14.dp))
                            }
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(series.title, fontSize = 20.sp, fontWeight = FontWeight.ExtraBold)
                            Text("Ideata da ${series.creator}", fontSize = 12.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.padding(top = 4.dp))
                            val metaText = buildString {
                                append("${series.yearStart}${series.yearEnd?.let { "–$it" } ?: "–in corso"} · ${series.platform}")
                                if (series.runtimeMinutes != null && series.runtimeMinutes > 0) append(" · ~${series.runtimeMinutes}m/ep")
                                if (!series.country.isNullOrBlank()) append(" · ${series.country}")
                            }
                            Text(metaText, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            if (series.genres.isNotEmpty()) {
                                Text(series.genres.joinToString(", "), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                modifier = Modifier.padding(top = 6.dp)
                            ) {
                                if (series.rating > 0) {
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Icon(Icons.Default.Star, null, tint = Color(0xFFF59E0B), modifier = Modifier.size(18.dp))
                                        Spacer(Modifier.width(4.dp))
                                        Text("${series.rating} / 5.0", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                    }
                                }
                                if (series.imdbRating != null && series.imdbRating > 0) {
                                    Box(
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(6.dp))
                                            .background(Color(0xFFF5C518))
                                            .padding(horizontal = 6.dp, vertical = 2.dp)
                                    ) {
                                        Text(
                                            text = "IMDb ${String.format("%.1f", series.imdbRating)}",
                                            color = Color.Black,
                                            fontSize = 10.sp,
                                            fontWeight = FontWeight.Black
                                        )
                                    }
                                }
                            }
                            Spacer(Modifier.height(8.dp))
                            Row(
                                modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                if (!series.sceneClipUrl.isNullOrBlank()) {
                                    Button(
                                        onClick = { onPlayTrailer(series) },
                                        colors = ButtonDefaults.buttonColors(containerColor = colorTheme.primaryColor, contentColor = colorTheme.onPrimaryColor),
                                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                        modifier = Modifier.height(34.dp)
                                    ) {
                                        Icon(Icons.Default.PlayArrow, null, modifier = Modifier.size(16.dp))
                                        Spacer(Modifier.width(4.dp))
                                        Text("Trailer / Scena", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                    }
                                }
                                OutlinedButton(
                                    onClick = { onPlaySoundtrack(series) },
                                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                    modifier = Modifier.height(34.dp)
                                ) {
                                    Icon(Icons.Default.MusicNote, null, tint = colorTheme.primaryColor, modifier = Modifier.size(15.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("Sigla / Sound Track", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }

                    // Season & Episode Steppers
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.6f),
                        border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("PUNTO A CUI SEI ARRIVATO", fontSize = 11.sp, fontWeight = FontWeight.Black, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                Text(
                                    "S${series.currentSeason} · E${series.currentEpisode.toString().padStart(2, '0')}",
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Black,
                                    color = colorTheme.primaryColor
                                )
                            }

                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                // Season stepper
                                Surface(
                                    modifier = Modifier.weight(1f),
                                    shape = RoundedCornerShape(12.dp),
                                    color = MaterialTheme.colorScheme.surface
                                ) {
                                    Column(modifier = Modifier.padding(10.dp)) {
                                        Text("STAGIONE", fontSize = 9.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        Text("Stagione ${series.currentSeason}", fontSize = 15.sp, fontWeight = FontWeight.Black)
                                        series.totalSeasons?.let {
                                            Text("su $it stag.", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        }
                                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.padding(top = 6.dp)) {
                                            OutlinedIconButton(
                                                onClick = { onUpdateProgress(series.id, (series.currentSeason - 1).coerceAtLeast(1), 1, null) },
                                                enabled = series.currentSeason > 1,
                                                modifier = Modifier.size(32.dp)
                                            ) {
                                                Icon(Icons.Default.Remove, null, modifier = Modifier.size(16.dp))
                                            }
                                            OutlinedIconButton(
                                                onClick = { onUpdateProgress(series.id, series.currentSeason + 1, 1, null) },
                                                enabled = !isAtMaxSeason,
                                                modifier = Modifier.size(32.dp)
                                            ) {
                                                Icon(Icons.Default.Add, null, modifier = Modifier.size(16.dp))
                                            }
                                        }
                                    }
                                }

                                // Episode stepper
                                Surface(
                                    modifier = Modifier.weight(1f),
                                    shape = RoundedCornerShape(12.dp),
                                    color = MaterialTheme.colorScheme.surface
                                ) {
                                    Column(modifier = Modifier.padding(10.dp)) {
                                        Text("PUNTATA", fontSize = 9.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        Text("Episodio ${series.currentEpisode}", fontSize = 15.sp, fontWeight = FontWeight.Black)
                                        seasonMaxEp?.let {
                                            Text("su $it ep.", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        }
                                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.padding(top = 6.dp)) {
                                            OutlinedIconButton(
                                                onClick = { onUpdateProgress(series.id, series.currentSeason, (series.currentEpisode - 1).coerceAtLeast(1), null) },
                                                enabled = series.currentEpisode > 1,
                                                modifier = Modifier.size(32.dp)
                                            ) {
                                                Icon(Icons.Default.Remove, null, modifier = Modifier.size(16.dp))
                                            }
                                            FilledIconButton(
                                                onClick = { onIncrementEpisode(series.id) },
                                                enabled = !isFinished,
                                                colors = IconButtonDefaults.filledIconButtonColors(containerColor = colorTheme.primaryColor, contentColor = colorTheme.onPrimaryColor),
                                                modifier = Modifier.size(32.dp)
                                            ) {
                                                Icon(if (isFinished) Icons.Default.Check else Icons.Default.Add, null, modifier = Modifier.size(16.dp))
                                            }
                                        }
                                        if (isAtSeasonEnd && !isAtMaxSeason) {
                                            Text(
                                                text = "+1 → S${series.currentSeason + 1} E01",
                                                fontSize = 10.sp,
                                                fontWeight = FontWeight.Bold,
                                                color = colorTheme.primaryColor,
                                                modifier = Modifier.padding(top = 4.dp)
                                            )
                                        }
                                    }
                                }
                            }

                            if (series.episodesPerSeason.isNotEmpty()) {
                                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Text("PUNTATE PER STAGIONE", fontSize = 9.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    Row(
                                        modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        series.episodesPerSeason.forEachIndexed { idx, epCount ->
                                            val seasonNum = idx + 1
                                            val isSelected = series.currentSeason == seasonNum
                                            Box(
                                                modifier = Modifier
                                                    .clip(RoundedCornerShape(8.dp))
                                                    .background(
                                                        if (isSelected) colorTheme.primaryColor
                                                        else MaterialTheme.colorScheme.surface
                                                    )
                                                    .border(
                                                        1.dp,
                                                        if (isSelected) colorTheme.primaryColor else MaterialTheme.colorScheme.outline,
                                                        RoundedCornerShape(8.dp)
                                                    )
                                                    .clickable { onUpdateProgress(series.id, seasonNum, 1, null) }
                                                    .padding(horizontal = 9.dp, vertical = 5.dp)
                                            ) {
                                                Text(
                                                    text = "S$seasonNum: $epCount ep.",
                                                    fontSize = 11.sp,
                                                    fontWeight = FontWeight.Bold,
                                                    color = if (isSelected) colorTheme.onPrimaryColor else MaterialTheme.colorScheme.onSurface
                                                )
                                            }
                                        }
                                    }
                                }
                            }

                            // Trama Puntata Corrente
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = MaterialTheme.colorScheme.surface,
                                border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
                            ) {
                                Column(modifier = Modifier.fillMaxWidth().padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(
                                            text = "TRAMA PUNTATA CORRENTE · S${series.currentSeason}E${series.currentEpisode.toString().padStart(2, '0')}",
                                            fontSize = 10.sp,
                                            fontWeight = FontWeight.Black,
                                            color = colorTheme.primaryColor
                                        )
                                        Text(
                                            text = if (!currentEpisodeData?.synopsis.isNullOrBlank()) "Modifica trama" else "+ Aggiungi trama",
                                            fontSize = 11.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = colorTheme.primaryColor,
                                            modifier = Modifier.clickable {
                                                guideSeason = series.currentSeason
                                                editingEp = EpisodeDraft(
                                                    season = series.currentSeason,
                                                    episode = series.currentEpisode,
                                                    title = currentEpisodeData?.title ?: "Episodio ${series.currentEpisode}",
                                                    synopsis = currentEpisodeData?.synopsis ?: ""
                                                )
                                            }
                                        )
                                    }
                                    if (currentEpisodeData != null) {
                                        Text(
                                            text = buildString {
                                                append(currentEpisodeData.title)
                                                currentEpisodeData.runtimeMinutes?.let { append(" (${it} min)") }
                                            },
                                            fontSize = 12.sp,
                                            fontWeight = FontWeight.Bold
                                        )
                                        Text(
                                            text = currentEpisodeData.synopsis ?: "Nessuna trama inserita per questo episodio.",
                                            fontSize = 12.sp,
                                            lineHeight = 17.sp,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    } else {
                                        Text(
                                            text = "Nessuna trama salvata per S${series.currentSeason}·E${series.currentEpisode.toString().padStart(2, '0')}. Scarica le trame qui sotto o aggiungila manualmente.",
                                            fontSize = 11.sp,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                }
                            }

                            OutlinedButton(
                                onClick = {
                                    val finalSeason = series.totalSeasons
                                        ?: series.episodesPerSeason.size.takeIf { it > 0 }
                                        ?: series.currentSeason
                                    val finalEp = getEpisodesForSeason(series, finalSeason) ?: series.currentEpisode
                                    onUpdateProgress(
                                        series.id,
                                        finalSeason,
                                        finalEp,
                                        SeriesStatus.COMPLETED.id
                                    )
                                },
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Icon(Icons.Default.CheckCircle, null, tint = Color(0xFF10B981), modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Segna Tutta la Serie Completata", fontSize = 12.sp)
                            }
                        }
                    }

                    // Trama Totale della Serie (sempre visibile, evidenziata in viola per Da Iniziare / Watchlist)
                    val isWatchlistSeries = series.status == SeriesStatus.WATCHLIST.id
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = if (isWatchlistSeries) Color(0xFFA855F7).copy(alpha = 0.12f) else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
                        border = androidx.compose.foundation.BorderStroke(
                            1.dp,
                            if (isWatchlistSeries) Color(0xFFA855F7).copy(alpha = 0.4f) else MaterialTheme.colorScheme.outline
                        )
                    ) {
                        Column(modifier = Modifier.fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Column {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                                    Icon(
                                        Icons.Default.MenuBook,
                                        null,
                                        tint = if (isWatchlistSeries) Color(0xFFA855F7) else MaterialTheme.colorScheme.onSurfaceVariant,
                                        modifier = Modifier.size(14.dp)
                                    )
                                    Text(
                                        text = if (isWatchlistSeries) "SERIE NON INIZIATA · TRAMA TOTALE DELLA SERIE" else "TRAMA TOTALE DELLA SERIE",
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.Black,
                                        color = if (isWatchlistSeries) Color(0xFFA855F7) else MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                                Spacer(Modifier.height(4.dp))
                                Text(
                                    text = series.synopsis?.takeIf { it.isNotBlank() }
                                        ?: "Trama totale non ancora inserita. Premi \"Scarica / Traduci Trame\" qui sotto o modifica la scheda.",
                                    fontSize = 12.sp,
                                    lineHeight = 18.sp,
                                    color = MaterialTheme.colorScheme.onSurface
                                )
                            }
                            if (!series.cast.isNullOrBlank()) {
                                HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                                Column {
                                    Text("CAST PRINCIPALE", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    Spacer(Modifier.height(2.dp))
                                    Text(series.cast, fontSize = 12.sp, fontWeight = FontWeight.Medium)
                                }
                            }
                        }
                    }

                    // Guida Episodi: Trame Singole Puntate per Stagione
                    val seasonTabs = remember(series.totalSeasons, series.episodesPerSeason, series.currentSeason, series.episodes) {
                        val set = sortedSetOf<Int>()
                        val declared = maxOf(series.totalSeasons ?: 1, series.episodesPerSeason.size, series.currentSeason, 1)
                        for (s in 1..declared) set.add(s)
                        series.episodes.forEach { if (it.season > 0) set.add(it.season) }
                        set.toList()
                    }
                    val activeGuideSeason = if (seasonTabs.contains(guideSeason)) guideSeason else (seasonTabs.firstOrNull() ?: 1)
                    val storedInSeason = series.episodes.filter { it.season == activeGuideSeason }
                    val maxEpInSeason = maxOf(
                        getEpisodesForSeason(series, activeGuideSeason) ?: 0,
                        storedInSeason.maxOfOrNull { it.episode } ?: 0
                    )
                    val episodesToRender = if (maxEpInSeason > 0) {
                        (1..maxEpInSeason).map { epNum ->
                            storedInSeason.find { it.episode == epNum } ?: SeriesEpisode(
                                season = activeGuideSeason,
                                episode = epNum,
                                title = "Episodio $epNum"
                            )
                        }
                    } else {
                        storedInSeason.sortedBy { it.episode }
                    }

                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
                        border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
                    ) {
                        Column(modifier = Modifier.fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("TRAME SINGOLE PUNTATE", fontSize = 11.sp, fontWeight = FontWeight.Black)
                                    val savedPlotsCount = series.episodes.count { !it.synopsis.isNullOrBlank() }
                                    Text("$savedPlotsCount puntate con trama salvata", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                                OutlinedButton(
                                    onClick = { fetchEpisodePlots(forceRefresh = true) },
                                    enabled = !isFetchingPlots,
                                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp)
                                ) {
                                    if (isFetchingPlots) {
                                        CircularProgressIndicator(modifier = Modifier.size(14.dp), strokeWidth = 2.dp)
                                    } else {
                                        Icon(Icons.Default.Download, null, modifier = Modifier.size(15.dp))
                                    }
                                    Spacer(Modifier.width(5.dp))
                                    Text(if (isFetchingPlots) "Scarico & Traduco..." else "Scarica / Traduci Trame", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                }
                            }

                            fetchStatusMsg?.let { msg ->
                                Text(msg, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = Color(0xFF10B981))
                            }

                            Row(
                                modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                seasonTabs.forEach { sNum ->
                                    val isSel = sNum == activeGuideSeason
                                    Box(
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(10.dp))
                                            .background(if (isSel) colorTheme.primaryColor else MaterialTheme.colorScheme.surface)
                                            .border(1.dp, if (isSel) colorTheme.primaryColor else MaterialTheme.colorScheme.outline, RoundedCornerShape(10.dp))
                                            .clickable { guideSeason = sNum }
                                            .padding(horizontal = 11.dp, vertical = 6.dp)
                                    ) {
                                        Text(
                                            text = "Stagione $sNum",
                                            fontSize = 11.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = if (isSel) colorTheme.onPrimaryColor else MaterialTheme.colorScheme.onSurface
                                        )
                                    }
                                }
                            }

                            val activeDraft = editingEp
                            if (activeDraft != null && activeDraft.season == activeGuideSeason) {
                                Surface(
                                    shape = RoundedCornerShape(12.dp),
                                    color = MaterialTheme.colorScheme.surface,
                                    border = androidx.compose.foundation.BorderStroke(2.dp, colorTheme.primaryColor)
                                ) {
                                    Column(modifier = Modifier.fillMaxWidth().padding(10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Text(
                                                text = "Modifica Trama · S${activeDraft.season}E${activeDraft.episode.toString().padStart(2, '0')}",
                                                fontSize = 11.sp,
                                                fontWeight = FontWeight.Black,
                                                color = colorTheme.primaryColor
                                            )
                                            Text(
                                                text = "Annulla",
                                                fontSize = 11.sp,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                                modifier = Modifier.clickable { editingEp = null }
                                            )
                                        }
                                        OutlinedTextField(
                                            value = activeDraft.title,
                                            onValueChange = { editingEp = activeDraft.copy(title = it) },
                                            label = { Text("Titolo episodio") },
                                            singleLine = true,
                                            modifier = Modifier.fillMaxWidth()
                                        )
                                        OutlinedTextField(
                                            value = activeDraft.synopsis,
                                            onValueChange = { editingEp = activeDraft.copy(synopsis = it) },
                                            label = { Text("Trama singola puntata") },
                                            minLines = 3,
                                            modifier = Modifier.fillMaxWidth()
                                        )
                                        Button(
                                            onClick = { saveEditedEpisode() },
                                            colors = ButtonDefaults.buttonColors(containerColor = colorTheme.primaryColor, contentColor = colorTheme.onPrimaryColor),
                                            modifier = Modifier.align(Alignment.End)
                                        ) {
                                            Icon(Icons.Default.Check, null, modifier = Modifier.size(15.dp))
                                            Spacer(Modifier.width(4.dp))
                                            Text("Salva Trama Puntata", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                        }
                                    }
                                }
                            }

                            if (episodesToRender.isEmpty()) {
                                Text(
                                    text = "Nessuna puntata configurata per la Stagione $activeGuideSeason.",
                                    fontSize = 12.sp,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            } else {
                                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    episodesToRender.forEach { ep ->
                                        val isCur = ep.season == series.currentSeason && ep.episode == series.currentEpisode
                                        Surface(
                                            shape = RoundedCornerShape(12.dp),
                                            color = if (isCur) colorTheme.primaryColor.copy(alpha = 0.08f) else MaterialTheme.colorScheme.surface,
                                            border = androidx.compose.foundation.BorderStroke(
                                                1.dp,
                                                if (isCur) colorTheme.primaryColor else MaterialTheme.colorScheme.outline
                                            )
                                        ) {
                                            Column(modifier = Modifier.fillMaxWidth().padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                                Row(
                                                    modifier = Modifier.fillMaxWidth(),
                                                    horizontalArrangement = Arrangement.SpaceBetween,
                                                    verticalAlignment = Alignment.CenterVertically
                                                ) {
                                                    Row(
                                                        modifier = Modifier.weight(1f),
                                                        verticalAlignment = Alignment.CenterVertically,
                                                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                                                    ) {
                                                        Box(
                                                            modifier = Modifier
                                                                .clip(RoundedCornerShape(6.dp))
                                                                .background(if (isCur) colorTheme.primaryColor else MaterialTheme.colorScheme.surfaceVariant)
                                                                .padding(horizontal = 6.dp, vertical = 2.dp)
                                                        ) {
                                                            Text(
                                                                text = "E${ep.episode.toString().padStart(2, '0')}",
                                                                fontSize = 10.sp,
                                                                fontWeight = FontWeight.Black,
                                                                color = if (isCur) colorTheme.onPrimaryColor else MaterialTheme.colorScheme.onSurface
                                                            )
                                                        }
                                                        Text(
                                                            text = ep.title,
                                                            fontSize = 12.sp,
                                                            fontWeight = FontWeight.Bold,
                                                            modifier = Modifier.weight(1f, fill = false)
                                                        )
                                                        ep.runtimeMinutes?.let {
                                                            Text("· ${it}m", fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                                        }
                                                    }
                                                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically) {
                                                        IconButton(
                                                            onClick = {
                                                                editingEp = EpisodeDraft(
                                                                    season = ep.season,
                                                                    episode = ep.episode,
                                                                    title = ep.title,
                                                                    synopsis = ep.synopsis ?: ""
                                                                )
                                                            },
                                                            modifier = Modifier.size(28.dp)
                                                        ) {
                                                            Icon(Icons.Default.Edit, contentDescription = "Modifica trama puntata", modifier = Modifier.size(15.dp))
                                                        }
                                                        OutlinedButton(
                                                            onClick = { onUpdateProgress(series.id, ep.season, ep.episode, null) },
                                                            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp),
                                                            modifier = Modifier.height(28.dp)
                                                        ) {
                                                            Text(if (isCur) "Attuale ✓" else "Segna qui", fontSize = 10.sp, fontWeight = FontWeight.Bold)
                                                        }
                                                    }
                                                }
                                                Text(
                                                    text = ep.synopsis?.takeIf { it.isNotBlank() } ?: "Trama puntata non ancora disponibile.",
                                                    fontSize = 11.sp,
                                                    lineHeight = 16.sp,
                                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    if (!series.favoriteQuote.isNullOrBlank()) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(14.dp))
                                .background(colorTheme.primaryColor.copy(alpha = 0.08f))
                                .border(1.dp, colorTheme.primaryColor.copy(alpha = 0.3f), RoundedCornerShape(14.dp))
                                .padding(12.dp)
                        ) {
                            Text("“${series.favoriteQuote}”", fontSize = 13.sp, fontStyle = FontStyle.Italic)
                        }
                    }

                    if (!series.review.isNullOrBlank()) {
                        Column {
                            Text("RECENSIONE & IMPRESSIONI", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Spacer(Modifier.height(4.dp))
                            Text(series.review, fontSize = 13.sp, lineHeight = 19.sp)
                        }
                    }

                    if (!series.imdbId.isNullOrBlank()) {
                        TextButton(
                            onClick = {
                                val url = MovieSearchService.getImdbTrailerGalleryUrl(series.imdbId, series.title)
                                context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                            }
                        ) {
                            Text("Guarda Trailer & Video su IMDb.com", color = colorTheme.primaryColor, fontWeight = FontWeight.Bold)
                            Spacer(Modifier.width(4.dp))
                            Icon(Icons.Default.OpenInNew, null, tint = colorTheme.primaryColor, modifier = Modifier.size(15.dp))
                        }
                    }

                    // Delete
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                        if (!showDeleteConfirm) {
                            TextButton(onClick = { showDeleteConfirm = true }) {
                                Icon(Icons.Default.Delete, null, tint = Color.Red, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Elimina serie", color = Color.Red, fontSize = 12.sp)
                            }
                        } else {
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Button(
                                    onClick = { onDelete(series.id) },
                                    colors = ButtonDefaults.buttonColors(containerColor = Color.Red)
                                ) {
                                    Text("Conferma", fontSize = 11.sp)
                                }
                                TextButton(onClick = { showDeleteConfirm = false }) {
                                    Text("Annulla", fontSize = 11.sp)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
