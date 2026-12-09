package com.cinememoir.app.ui.modals

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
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
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import coil.compose.AsyncImage
import com.cinememoir.app.data.ColorThemeConfig
import com.cinememoir.app.data.LOCATION_OPTIONS
import com.cinememoir.app.model.SeriesEpisode
import com.cinememoir.app.model.SeriesSearchResult
import com.cinememoir.app.model.SeriesStatus
import com.cinememoir.app.model.TVSeries
import com.cinememoir.app.network.MovieSearchService
import com.cinememoir.app.network.WikipediaAndTranslator
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

@Composable
fun SeriesFormDialog(
    initialSeries: TVSeries?,
    colorTheme: ColorThemeConfig,
    onDismiss: () -> Unit,
    onSave: (TVSeries) -> Unit
) {
    val scope = rememberCoroutineScope()

    var title by remember { mutableStateOf(initialSeries?.title ?: "") }
    var creator by remember { mutableStateOf(initialSeries?.creator ?: "") }
    var yearStartText by remember { mutableStateOf((initialSeries?.yearStart ?: LocalDate.now().year).toString()) }
    var currentSeasonText by remember { mutableStateOf((initialSeries?.currentSeason ?: 1).toString()) }
    var currentEpisodeText by remember { mutableStateOf((initialSeries?.currentEpisode ?: 1).toString()) }
    var totalSeasonsText by remember { mutableStateOf((initialSeries?.totalSeasons ?: 1).toString()) }
    var episodesInSeasonText by remember { mutableStateOf((initialSeries?.episodesInCurrentSeason ?: 10).toString()) }
    var episodesPerSeasonText by remember { mutableStateOf(initialSeries?.episodesPerSeason?.joinToString(", ") ?: "") }
    var status by remember { mutableStateOf(initialSeries?.status ?: SeriesStatus.WATCHING.id) }
    var platform by remember { mutableStateOf(initialSeries?.platform ?: "Netflix") }
    var ratingText by remember { mutableStateOf((initialSeries?.rating ?: 4.5).toString()) }
    var imdbRatingText by remember { mutableStateOf(initialSeries?.imdbRating?.toString() ?: "") }
    var runtimeText by remember { mutableStateOf(initialSeries?.runtimeMinutes?.toString() ?: "") }
    var cast by remember { mutableStateOf(initialSeries?.cast ?: "") }
    var country by remember { mutableStateOf(initialSeries?.country ?: "") }
    var synopsis by remember { mutableStateOf(initialSeries?.synopsis ?: "") }
    var genres by remember { mutableStateOf(initialSeries?.genres ?: listOf("Serie TV")) }
    var posterUrl by remember { mutableStateOf(initialSeries?.posterUrl ?: "") }
    var favoriteQuote by remember { mutableStateOf(initialSeries?.favoriteQuote ?: "") }
    var sceneTitle by remember { mutableStateOf(initialSeries?.sceneTitle ?: "") }
    var sceneClipUrl by remember { mutableStateOf(initialSeries?.sceneClipUrl ?: "") }
    var imdbId by remember { mutableStateOf(initialSeries?.imdbId ?: "") }
    var review by remember { mutableStateOf(initialSeries?.review ?: "") }
    var episodes by remember { mutableStateOf(initialSeries?.episodes ?: emptyList()) }
    val initEpEntry = remember(initialSeries) {
        val s = initialSeries?.currentSeason ?: 1
        val e = initialSeries?.currentEpisode ?: 1
        initialSeries?.episodes?.find { it.season == s && it.episode == e }
    }
    var currentEpTitle by remember { mutableStateOf(initEpEntry?.title ?: "") }
    var currentEpSynopsis by remember { mutableStateOf(initEpEntry?.synopsis ?: "") }

    var searchQuery by remember { mutableStateOf("") }
    var searchResults by remember { mutableStateOf<List<SeriesSearchResult>>(emptyList()) }
    var isSearching by remember { mutableStateOf(false) }
    var isTranslatingPreview by remember { mutableStateOf(false) }
    var autoFillStatus by remember { mutableStateOf<String?>(null) }
    var applyJob by remember { mutableStateOf<Job?>(null) }
    var applySeq by remember { mutableStateOf(0) }
    var epSyncJob by remember { mutableStateOf<Job?>(null) }
    var epSyncSeq by remember { mutableStateOf(0) }

    fun needsTitleTranslation(epTitle: String?): Boolean {
        if (epTitle.isNullOrBlank()) return false
        val t = epTitle.trim()
        return !Regex("^episodio\\s+\\d+$", RegexOption.IGNORE_CASE).matches(t) &&
            !WikipediaAndTranslator.isProbablyItalian(t) &&
            t.split(Regex("\\s+")).size >= 2
    }

    LaunchedEffect(initialSeries?.id) {
        if (initialSeries != null) {
            val needSyn = !initialSeries.synopsis.isNullOrBlank() && !WikipediaAndTranslator.isProbablyItalian(initialSeries.synopsis)
            val needEpSyn = !initEpEntry?.synopsis.isNullOrBlank() && !WikipediaAndTranslator.isProbablyItalian(initEpEntry?.synopsis)
            val needEpTit = needsTitleTranslation(initEpEntry?.title)
            if (needSyn || needEpSyn || needEpTit) {
                isTranslatingPreview = true
                val mySeq = ++applySeq
                val translated = withContext(Dispatchers.IO) {
                    WikipediaAndTranslator.translateManyToItalian(
                        listOf(
                            if (needSyn) initialSeries.synopsis!! else "",
                            if (needEpTit) initEpEntry!!.title else "",
                            if (needEpSyn) initEpEntry!!.synopsis!! else ""
                        )
                    )
                }
                if (mySeq == applySeq) {
                    if (needSyn && translated[0].isNotBlank()) synopsis = translated[0]
                    if (needEpTit && translated[1].isNotBlank()) currentEpTitle = translated[1]
                    if (needEpSyn && translated[2].isNotBlank()) currentEpSynopsis = translated[2]
                    isTranslatingPreview = false
                }
            }
        }
    }

    fun syncEpisodeFields(sNum: Int, eNum: Int, list: List<SeriesEpisode> = episodes) {
        epSyncSeq += 1
        val myEpSeq = epSyncSeq
        epSyncJob?.cancel()

        val found = list.find { it.season == sNum && it.episode == eNum }
        if (found == null) {
            currentEpTitle = ""
            currentEpSynopsis = ""
            return
        }

        val needEpSyn = !found.synopsis.isNullOrBlank() && !WikipediaAndTranslator.isProbablyItalian(found.synopsis)
        val needEpTitle = needsTitleTranslation(found.title)
        if (!needEpSyn && !needEpTitle) {
            currentEpTitle = found.title
            currentEpSynopsis = found.synopsis ?: ""
            return
        }

        currentEpTitle = if (needEpTitle) "" else found.title
        currentEpSynopsis = if (needEpSyn) "" else found.synopsis ?: ""
        isTranslatingPreview = true
        epSyncJob = scope.launch {
            val translated = withContext(Dispatchers.IO) {
                WikipediaAndTranslator.translateManyToItalian(
                    listOf(
                        if (needEpTitle) found.title else "",
                        if (needEpSyn) found.synopsis!! else ""
                    )
                )
            }
            if (myEpSeq != epSyncSeq) return@launch
            val resolvedTitle = if (needEpTitle && translated[0].isNotBlank()) translated[0] else found.title
            val resolvedSyn = if (needEpSyn && translated[1].isNotBlank()) translated[1] else found.synopsis
            val liveS = (currentSeasonText.toIntOrNull() ?: 1).coerceAtLeast(1)
            val liveE = (currentEpisodeText.toIntOrNull() ?: 1).coerceAtLeast(1)
            if (liveS == sNum && liveE == eNum) {
                currentEpTitle = resolvedTitle
                currentEpSynopsis = resolvedSyn ?: ""
            }
            episodes = episodes.map { item ->
                if (item.season == sNum && item.episode == eNum) {
                    item.copy(title = resolvedTitle, synopsis = resolvedSyn)
                } else item
            }
            isTranslatingPreview = false
        }
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            modifier = Modifier
                .fillMaxWidth(0.95f)
                .fillMaxHeight(0.92f),
            shape = RoundedCornerShape(24.dp),
            color = MaterialTheme.colorScheme.surface
        ) {
            Column(modifier = Modifier.fillMaxSize()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = if (initialSeries != null) "Modifica Serie TV" else "Aggiungi Serie TV",
                        fontSize = 17.sp,
                        fontWeight = FontWeight.Bold
                    )
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Default.Close, contentDescription = "Chiudi")
                    }
                }
                HorizontalDivider()

                Column(
                    modifier = Modifier
                        .weight(1f)
                        .verticalScroll(rememberScrollState())
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    if (initialSeries == null) {
                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = colorTheme.primaryColor.copy(alpha = 0.08f),
                            border = androidx.compose.foundation.BorderStroke(1.dp, colorTheme.primaryColor.copy(alpha = 0.3f))
                        ) {
                            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Ricerca Serie TV (TVMaze, Wikipedia & IMDb)", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = colorTheme.primaryColor)
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                    OutlinedTextField(
                                        value = searchQuery,
                                        onValueChange = { searchQuery = it },
                                        placeholder = { Text("Titolo serie...", fontSize = 12.sp) },
                                        singleLine = true,
                                        modifier = Modifier.weight(1f)
                                    )
                                    Button(
                                        onClick = {
                                            scope.launch {
                                                isSearching = true
                                                searchResults = MovieSearchService.searchSeriesUnified(searchQuery)
                                                isSearching = false
                                            }
                                        },
                                        colors = ButtonDefaults.buttonColors(containerColor = colorTheme.primaryColor, contentColor = colorTheme.onPrimaryColor)
                                    ) {
                                        Text(if (isSearching) "..." else "Cerca", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                    }
                                }

                                searchResults.forEach { res ->
                                    Row(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clip(RoundedCornerShape(10.dp))
                                            .background(MaterialTheme.colorScheme.surface)
                                            .clickable {
                                                applySeq += 1
                                                val mySeq = applySeq
                                                applyJob?.cancel()
                                                epSyncJob?.cancel()

                                                title = res.title
                                                creator = res.creator
                                                yearStartText = res.yearStart.toString()
                                                totalSeasonsText = (res.totalSeasons ?: res.episodesPerSeason.size.takeIf { it > 0 } ?: 1).toString()
                                                episodesPerSeasonText = res.episodesPerSeason.joinToString(", ")

                                                var sNum = (currentSeasonText.toIntOrNull() ?: 1).coerceAtLeast(1)
                                                if (res.totalSeasons != null && sNum > res.totalSeasons) {
                                                    sNum = 1
                                                    currentSeasonText = "1"
                                                }
                                                val epCount = res.episodesPerSeason.getOrNull(sNum - 1)
                                                    ?: res.episodesPerSeason.firstOrNull()
                                                    ?: res.episodesInCurrentSeason
                                                    ?: 10
                                                episodesInSeasonText = epCount.toString()
                                                var eNum = (currentEpisodeText.toIntOrNull() ?: 1).coerceAtLeast(1)
                                                if (epCount > 0 && eNum > epCount) {
                                                    eNum = epCount
                                                    currentEpisodeText = epCount.toString()
                                                }

                                                platform = res.platform?.takeIf { it.isNotBlank() } ?: "Netflix"
                                                genres = if (res.genres.isNotEmpty()) res.genres else listOf("Serie TV")
                                                cast = res.cast ?: ""
                                                country = res.country ?: ""
                                                runtimeText = res.runtimeMinutes?.toString() ?: ""
                                                imdbRatingText = res.imdbRating?.toString() ?: ""

                                                val rawSyn = res.synopsis?.takeUnless { MovieSearchService.isSyntheticCastNote(it) }
                                                    ?: res.plotSummary?.takeUnless { MovieSearchService.isSyntheticCastNote(it) }
                                                    ?: ""
                                                val synIsForeign = rawSyn.isNotBlank() && !WikipediaAndTranslator.isProbablyItalian(rawSyn)
                                                synopsis = if (synIsForeign) "" else rawSyn

                                                posterUrl = res.posterUrl
                                                sceneClipUrl = res.sceneClipUrl ?: ""
                                                sceneTitle = res.sceneTitle ?: ""
                                                imdbId = res.imdbId ?: ""
                                                favoriteQuote = res.favoriteQuote ?: ""
                                                episodes = res.episodes

                                                val foundCur = res.episodes.find { it.season == sNum && it.episode == eNum }
                                                val curEpSynForeign = !foundCur?.synopsis.isNullOrBlank() && !WikipediaAndTranslator.isProbablyItalian(foundCur?.synopsis)
                                                val curEpTitleForeign = needsTitleTranslation(foundCur?.title)
                                                currentEpTitle = if (curEpTitleForeign) "" else (foundCur?.title ?: "")
                                                currentEpSynopsis = if (curEpSynForeign) "" else (foundCur?.synopsis ?: "")

                                                searchResults = emptyList()
                                                if (res.source != "catalogo") {
                                                    isTranslatingPreview = true
                                                    autoFillStatus = "Recupero Wikipedia IT & traduzione trame..."

                                                    // Fast priority translation (~300ms) for active preview fields so English is NEVER flashed
                                                    if (synIsForeign || curEpSynForeign || curEpTitleForeign) {
                                                        scope.launch {
                                                            val fast = withContext(Dispatchers.IO) {
                                                                WikipediaAndTranslator.translateManyToItalian(
                                                                    listOf(
                                                                        if (synIsForeign) rawSyn else "",
                                                                        if (curEpTitleForeign) foundCur!!.title else "",
                                                                        if (curEpSynForeign) foundCur!!.synopsis!! else ""
                                                                    )
                                                                )
                                                            }
                                                            if (mySeq != applySeq) return@launch
                                                            if (synIsForeign && fast[0].isNotBlank()) synopsis = fast[0]
                                                            val liveS = (currentSeasonText.toIntOrNull() ?: 1).coerceAtLeast(1)
                                                            val liveE = (currentEpisodeText.toIntOrNull() ?: 1).coerceAtLeast(1)
                                                            if (liveS == sNum && liveE == eNum) {
                                                                if (curEpTitleForeign && fast[1].isNotBlank()) currentEpTitle = fast[1]
                                                                if (curEpSynForeign && fast[2].isNotBlank()) currentEpSynopsis = fast[2]
                                                            }
                                                        }
                                                    }

                                                    applyJob = scope.launch {
                                                        val enriched = MovieSearchService.fetchSeriesEpisodePlots(
                                                            title = res.title,
                                                            imdbId = res.imdbId,
                                                            originalTitle = res.originalTitle,
                                                            existingEpisodes = res.episodes,
                                                            existingSynopsis = rawSyn.ifBlank { null },
                                                            yearStart = res.yearStart,
                                                            forceRefresh = true
                                                        )
                                                        if (mySeq != applySeq) return@launch
                                                        if (!enriched.synopsis.isNullOrBlank()) {
                                                            val finalSyn = if (WikipediaAndTranslator.isProbablyItalian(enriched.synopsis)) {
                                                                enriched.synopsis
                                                            } else {
                                                                withContext(Dispatchers.IO) { WikipediaAndTranslator.translateToItalian(enriched.synopsis) }
                                                            }
                                                            if (mySeq != applySeq) return@launch
                                                            synopsis = finalSyn
                                                        }
                                                        if (enriched.episodes.isNotEmpty()) {
                                                            episodes = enriched.episodes
                                                            val curS = (currentSeasonText.toIntOrNull() ?: 1).coerceAtLeast(1)
                                                            val curE = (currentEpisodeText.toIntOrNull() ?: 1).coerceAtLeast(1)
                                                            val activeEp = enriched.episodes.find { it.season == curS && it.episode == curE }
                                                            if (activeEp != null) {
                                                                val needSyn = !activeEp.synopsis.isNullOrBlank() && !WikipediaAndTranslator.isProbablyItalian(activeEp.synopsis)
                                                                val needTit = needsTitleTranslation(activeEp.title)
                                                                if (needSyn || needTit) {
                                                                    val tr = withContext(Dispatchers.IO) {
                                                                        WikipediaAndTranslator.translateManyToItalian(
                                                                            listOf(
                                                                                if (needTit) activeEp.title else "",
                                                                                if (needSyn) activeEp.synopsis!! else ""
                                                                            )
                                                                        )
                                                                    }
                                                                    if (mySeq != applySeq) return@launch
                                                                    currentEpTitle = if (needTit && tr[0].isNotBlank()) tr[0] else activeEp.title
                                                                    currentEpSynopsis = if (needSyn && tr[1].isNotBlank()) tr[1] else (activeEp.synopsis ?: "")
                                                                } else {
                                                                    currentEpTitle = activeEp.title
                                                                    currentEpSynopsis = activeEp.synopsis ?: ""
                                                                }
                                                            } else {
                                                                currentEpTitle = ""
                                                                currentEpSynopsis = ""
                                                            }
                                                        }
                                                        if (enriched.episodesPerSeason.isNotEmpty() && res.episodesPerSeason.isEmpty()) {
                                                            episodesPerSeasonText = enriched.episodesPerSeason.joinToString(", ")
                                                            val curS = (currentSeasonText.toIntOrNull() ?: 1).coerceAtLeast(1)
                                                            val nextCount = enriched.episodesPerSeason.getOrNull(curS - 1) ?: enriched.episodesPerSeason.first()
                                                            episodesInSeasonText = nextCount.toString()
                                                            totalSeasonsText = enriched.episodesPerSeason.size.toString()
                                                        }
                                                        val notes = mutableListOf<String>()
                                                        if (enriched.wikiCount > 0) notes.add("${enriched.wikiCount} da Wikipedia IT")
                                                        if (enriched.translatedCount > 0) notes.add("${enriched.translatedCount} tradotte in IT")
                                                        autoFillStatus = if (notes.isNotEmpty()) {
                                                            "Trame aggiornate (${notes.joinToString(", ")})"
                                                        } else {
                                                            "Trame compilate in italiano"
                                                        }
                                                        isTranslatingPreview = false
                                                    }
                                                } else {
                                                    isTranslatingPreview = false
                                                    autoFillStatus = "Dati compilati dal Catalogo"
                                                }
                                            }
                                            .padding(10.dp),
                                        verticalAlignment = Alignment.Top,
                                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        AsyncImage(
                                            model = res.posterUrl.ifBlank { null },
                                            contentDescription = null,
                                            contentScale = ContentScale.Crop,
                                            modifier = Modifier.size(40.dp, 54.dp).clip(RoundedCornerShape(6.dp)).background(Color(0xFF171717))
                                        )
                                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                            Text(
                                                text = res.title,
                                                fontSize = 13.sp,
                                                lineHeight = 17.sp,
                                                fontWeight = FontWeight.Bold
                                            )
                                            val metaLine = buildString {
                                                append(res.source.uppercase())
                                                append(" · ${res.yearStart}")
                                                if (res.totalSeasons != null) append(" · ${res.totalSeasons} stag.")
                                                if (res.creator.isNotBlank()) append(" · ${res.creator}")
                                            }
                                            Text(metaLine, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                            if (res.episodesPerSeason.isNotEmpty()) {
                                                Text(
                                                    text = "Ep/stag: ${res.episodesPerSeason.joinToString("/")}",
                                                    fontSize = 10.sp,
                                                    color = colorTheme.primaryColor
                                                )
                                            }
                                            val previewLine = res.plotSummary?.takeUnless { MovieSearchService.isSyntheticCastNote(it) }
                                            if (!previewLine.isNullOrBlank()) {
                                                Text(
                                                    text = previewLine,
                                                    fontSize = 10.sp,
                                                    fontStyle = FontStyle.Italic,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis,
                                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                                )
                                            }
                                        }
                                    }
                                }
                                autoFillStatus?.let { st ->
                                    Text(st, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = colorTheme.primaryColor)
                                }
                            }
                        }
                    }

                    // Season & Episode highlight box
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = colorTheme.primaryColor.copy(alpha = 0.08f),
                        border = androidx.compose.foundation.BorderStroke(2.dp, colorTheme.primaryColor)
                    ) {
                        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text("PUNTO A CUI SEI ARRIVATO *", fontSize = 11.sp, fontWeight = FontWeight.Black, color = colorTheme.primaryColor)
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedTextField(
                                    value = currentSeasonText,
                                    onValueChange = { input ->
                                        currentSeasonText = input
                                        val sNum = input.toIntOrNull()
                                        if (sNum != null && sNum >= 1) {
                                            parsedEpisodesPerSeason.getOrNull(sNum - 1)?.let { epCount ->
                                                episodesInSeasonText = epCount.toString()
                                                val curEp = currentEpisodeText.toIntOrNull()
                                                if (curEp != null && curEp > epCount) {
                                                    currentEpisodeText = epCount.toString()
                                                }
                                            }
                                            val eNum = (currentEpisodeText.toIntOrNull() ?: 1).coerceAtLeast(1)
                                            syncEpisodeFields(sNum, eNum)
                                        }
                                    },
                                    label = { Text("Stagione *") },
                                    singleLine = true,
                                    modifier = Modifier.weight(1f)
                                )
                                OutlinedTextField(
                                    value = currentEpisodeText,
                                    onValueChange = { input ->
                                        val num = input.toIntOrNull()
                                        val sNum = (currentSeasonText.toIntOrNull() ?: 1).coerceAtLeast(1)
                                        val maxEp = parsedEpisodesPerSeason.getOrNull(sNum - 1) ?: episodesInSeasonText.toIntOrNull()
                                        currentEpisodeText = if (num != null && maxEp != null && maxEp > 0 && num > maxEp) {
                                            maxEp.toString()
                                        } else {
                                            input
                                        }
                                        val eNum = currentEpisodeText.toIntOrNull()
                                        if (eNum != null && eNum >= 1) {
                                            syncEpisodeFields(sNum, eNum)
                                        }
                                    },
                                    label = { Text("Puntata *") },
                                    singleLine = true,
                                    modifier = Modifier.weight(1f)
                                )
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedTextField(
                                    value = totalSeasonsText,
                                    onValueChange = { totalSeasonsText = it },
                                    label = { Text("Stagioni Totali") },
                                    singleLine = true,
                                    modifier = Modifier.weight(1f)
                                )
                                OutlinedTextField(
                                    value = episodesInSeasonText,
                                    onValueChange = { episodesInSeasonText = it },
                                    label = { Text("Ep. nella Stagione") },
                                    singleLine = true,
                                    modifier = Modifier.weight(1f)
                                )
                            }
                            OutlinedTextField(
                                value = episodesPerSeasonText,
                                onValueChange = { episodesPerSeasonText = it },
                                label = { Text("Episodi per Stagione (es. 7, 13, 13)") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth()
                            )
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = "Trama Singola Puntata S${currentSeasonText.ifBlank { "1" }}E${currentEpisodeText.ifBlank { "1" }.padStart(2, '0')}",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = colorTheme.primaryColor
                                )
                                if (isTranslatingPreview) {
                                    Text(
                                        text = "Traduzione in italiano...",
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        color = colorTheme.primaryColor
                                    )
                                }
                            }
                            OutlinedTextField(
                                value = currentEpTitle,
                                onValueChange = { currentEpTitle = it },
                                label = { Text(if (isTranslatingPreview) "Traduzione titolo in corso..." else "Titolo episodio") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth()
                            )
                            OutlinedTextField(
                                value = currentEpSynopsis,
                                onValueChange = { currentEpSynopsis = it },
                                label = { Text(if (isTranslatingPreview) "Traduzione trama puntata..." else "Trama singola puntata") },
                                minLines = 2,
                                modifier = Modifier.fillMaxWidth()
                            )
                        }
                    }

                    // Status chips
                    Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        SeriesStatus.entries.forEach { st ->
                            FilterChip(
                                selected = status == st.id,
                                onClick = { status = st.id },
                                label = { Text(st.label, fontSize = 11.sp) }
                            )
                        }
                    }

                    OutlinedTextField(
                        value = title,
                        onValueChange = { title = it },
                        label = { Text("Titolo Serie TV *") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = creator,
                        onValueChange = { creator = it },
                        label = { Text("Ideatore / Showrunner *") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = yearStartText,
                            onValueChange = { yearStartText = it },
                            label = { Text("Anno Inizio") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = ratingText,
                            onValueChange = { ratingText = it },
                            label = { Text("Voto (0-5)") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = imdbRatingText,
                            onValueChange = { imdbRatingText = it },
                            label = { Text("IMDb") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                    }

                    OutlinedTextField(
                        value = cast,
                        onValueChange = { cast = it },
                        label = { Text("Cast Principale") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = country,
                            onValueChange = { country = it },
                            label = { Text("Paese") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = runtimeText,
                            onValueChange = { runtimeText = it },
                            label = { Text("Min/Ep") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                    }

                    Text("Piattaforma", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        LOCATION_OPTIONS.drop(1).forEach { loc ->
                            FilterChip(
                                selected = platform == loc,
                                onClick = { platform = loc },
                                label = { Text(loc, fontSize = 11.sp) }
                            )
                        }
                    }

                    OutlinedTextField(
                        value = posterUrl,
                        onValueChange = { posterUrl = it },
                        label = { Text("URL Locandina") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = sceneClipUrl,
                        onValueChange = { sceneClipUrl = it },
                        label = { Text("Link Trailer / Scena (YouTube / IMDb)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = favoriteQuote,
                        onValueChange = { favoriteQuote = it },
                        label = { Text("Citazione Cult") },
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = synopsis,
                        onValueChange = { synopsis = it },
                        label = {
                            Text(if (isTranslatingPreview) "Trama Totale della Serie (traduzione...)" else "Trama Totale della Serie")
                        },
                        minLines = 3,
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = review,
                        onValueChange = { review = it },
                        label = { Text("Recensione & Impressioni") },
                        minLines = 3,
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                HorizontalDivider()
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.End
                ) {
                    TextButton(onClick = onDismiss) { Text("Annulla") }
                    Spacer(Modifier.width(8.dp))
                    Button(
                        onClick = {
                            if (title.isBlank() || creator.isBlank()) return@Button
                            val now = Instant.now().toString()
                            val totalS = totalSeasonsText.toIntOrNull()?.takeIf { it > 0 }
                                ?: parsedEpisodesPerSeason.size.takeIf { it > 0 }
                            val cSeason = (currentSeasonText.toIntOrNull() ?: 1).coerceAtLeast(1)
                                .let { s -> if (totalS != null) s.coerceAtMost(totalS) else s }
                            val maxEp = parsedEpisodesPerSeason.getOrNull(cSeason - 1)
                                ?: episodesInSeasonText.toIntOrNull()?.takeIf { it > 0 }
                            val cEp = (currentEpisodeText.toIntOrNull() ?: 1).coerceAtLeast(1)
                                .let { ep -> if (maxEp != null) ep.coerceAtMost(maxEp) else ep }
                            val mergedEpisodes = episodes.toMutableList()
                            if (currentEpTitle.isNotBlank() || currentEpSynopsis.isNotBlank()) {
                                val epIdx = mergedEpisodes.indexOfFirst { it.season == cSeason && it.episode == cEp }
                                val existingEp = if (epIdx >= 0) mergedEpisodes[epIdx] else null
                                val entry = SeriesEpisode(
                                    season = cSeason,
                                    episode = cEp,
                                    title = currentEpTitle.trim().ifBlank { "Episodio $cEp" },
                                    synopsis = currentEpSynopsis.trim().ifBlank { null },
                                    runtimeMinutes = existingEp?.runtimeMinutes,
                                    airDate = existingEp?.airDate
                                )
                                if (epIdx >= 0) mergedEpisodes[epIdx] = entry else mergedEpisodes.add(entry)
                                mergedEpisodes.sortWith(compareBy<SeriesEpisode> { it.season }.thenBy { it.episode })
                            }
                            onSave(
                                TVSeries(
                                    id = initialSeries?.id ?: "series-${UUID.randomUUID()}",
                                    title = title.trim(),
                                    creator = creator.trim(),
                                    cast = cast.trim().ifBlank { null },
                                    country = country.trim().ifBlank { null },
                                    yearStart = yearStartText.toIntOrNull() ?: LocalDate.now().year,
                                    currentSeason = cSeason,
                                    currentEpisode = cEp,
                                    totalSeasons = totalS,
                                    episodesInCurrentSeason = maxEp,
                                    episodesPerSeason = parsedEpisodesPerSeason,
                                    episodes = mergedEpisodes,
                                    runtimeMinutes = runtimeText.toIntOrNull(),
                                    genres = genres,
                                    posterUrl = posterUrl.trim(),
                                    status = status,
                                    rating = ratingText.toDoubleOrNull() ?: 0.0,
                                    imdbRating = imdbRatingText.toDoubleOrNull(),
                                    platform = platform,
                                    synopsis = synopsis.trim().ifBlank { null },
                                    favoriteQuote = favoriteQuote.trim().ifBlank { null },
                                    sceneTitle = sceneTitle.trim().ifBlank { null },
                                    sceneClipUrl = sceneClipUrl.trim().ifBlank { null },
                                    imdbId = imdbId.trim().ifBlank { null },
                                    imdbUrl = imdbId.trim().ifBlank { null }?.let { "https://www.imdb.com/title/$it/" },
                                    review = review.trim().ifBlank { null },
                                    tags = initialSeries?.tags ?: listOf("In Corso"),
                                    createdAt = initialSeries?.createdAt ?: now,
                                    updatedAt = now
                                )
                            )
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = colorTheme.primaryColor, contentColor = colorTheme.onPrimaryColor)
                    ) {
                        Text(if (initialSeries != null) "Salva Modifiche" else "Registra Serie TV", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}
