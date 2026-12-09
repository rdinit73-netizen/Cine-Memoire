package com.cinememoir.app

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.cinememoir.app.data.LocalStorage
import com.cinememoir.app.data.getColorTheme
import com.cinememoir.app.model.*
import com.cinememoir.app.network.SeriesReleaseChecker
import com.cinememoir.app.network.WikipediaAndTranslator
import com.cinememoir.app.ui.components.CineBottomNavBar
import com.cinememoir.app.ui.components.CineTopAppBar
import com.cinememoir.app.ui.modals.*
import com.cinememoir.app.ui.screens.*
import com.cinememoir.app.ui.theme.CineMemoirTheme
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.time.LocalDate

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val storage = LocalStorage(applicationContext)

        setContent {
            CineMemoirApp(storage = storage)
        }
    }
}

private data class PlayableMedia(
    val title: String,
    val originalTitle: String?,
    val isSeries: Boolean,
    val initialTab: String,
    val sceneTitle: String?,
    val clipUrl: String?,
    val imdbId: String?
)

@Composable
fun CineMemoirApp(storage: LocalStorage) {
    val context = LocalContext.current

    var movies by remember { mutableStateOf(storage.getMovies()) }
    var series by remember { mutableStateOf(storage.getSeries()) }
    var activeTab by remember { mutableStateOf(ActiveTab.DIARY) }
    var isDarkTheme by remember { mutableStateOf(storage.isDarkTheme()) }
    var colorThemeId by remember { mutableStateOf(storage.getColorTheme()) }
    var cardLayout by remember { mutableStateOf(storage.getCardLayout()) }
    var searchQuery by remember { mutableStateOf("") }

    // Modal states
    var selectedMovie by remember { mutableStateOf<Movie?>(null) }
    var editingMovie by remember { mutableStateOf<Movie?>(null) }
    var isMovieFormOpen by remember { mutableStateOf(false) }

    var selectedSeries by remember { mutableStateOf<TVSeries?>(null) }
    var editingSeries by remember { mutableStateOf<TVSeries?>(null) }
    var isSeriesFormOpen by remember { mutableStateOf(false) }

    var playingMedia by remember { mutableStateOf<PlayableMedia?>(null) }
    var posterPreview by remember { mutableStateOf<PosterPreviewData?>(null) }
    var isExportOpen by remember { mutableStateOf(false) }
    var isResetDialogOpen by remember { mutableStateOf(false) }

    // Startup release alerts state
    var releaseAlerts by remember { mutableStateOf<List<SeriesReleaseAlert>>(emptyList()) }
    var isUpdatesModalOpen by remember { mutableStateOf(false) }
    var isCheckingReleases by remember { mutableStateOf(false) }
    val coroutineScope = rememberCoroutineScope()
    val snackbarHostState = remember { SnackbarHostState() }

    fun shareBackupJson(jsonBackup: String) {
        val shareIntent = Intent(Intent.ACTION_SEND).apply {
            type = "application/json"
            putExtra(Intent.EXTRA_SUBJECT, "CineMemoir Backup")
            putExtra(Intent.EXTRA_TEXT, jsonBackup)
        }
        context.startActivity(Intent.createChooser(shareIntent, "Condividi Backup CineMemoir"))
    }

    val colorTheme = getColorTheme(colorThemeId)
    val watchedMovies = remember(movies) { movies.filter { it.status == MovieStatus.WATCHED.id } }
    val totalHours = remember(watchedMovies) { watchedMovies.sumOf { it.durationMinutes } / 60.0 }

    fun triggerReleaseCheck(respectDismissed: Boolean, openModalAlways: Boolean) {
        if (openModalAlways) {
            isUpdatesModalOpen = true
        }
        coroutineScope.launch {
            isCheckingReleases = true
            try {
                val found = SeriesReleaseChecker.checkSeriesUpdatesOnStartup(
                    seriesList = storage.getSeries(),
                    dismissedMap = storage.getDismissedSeriesAlerts(),
                    respectDismissed = respectDismissed
                )
                releaseAlerts = found
                if (openModalAlways || found.isNotEmpty()) {
                    isUpdatesModalOpen = true
                }
            } catch (_: Exception) {
            } finally {
                isCheckingReleases = false
            }
        }
    }

    LaunchedEffect(Unit) {
        withContext(Dispatchers.IO) {
            try {
                val curMovies = storage.getMovies().toMutableList()
                val foreignMovieIdx = mutableListOf<Int>()
                val foreignMovieTexts = mutableListOf<String>()
                curMovies.forEachIndexed { idx, m ->
                    val syn = m.synopsis
                    if (!syn.isNullOrBlank() && !WikipediaAndTranslator.isProbablyItalian(syn)) {
                        foreignMovieIdx.add(idx)
                        foreignMovieTexts.add(syn)
                    }
                }
                if (foreignMovieTexts.isNotEmpty()) {
                    val translated = WikipediaAndTranslator.translateManyToItalian(foreignMovieTexts)
                    var changed = false
                    foreignMovieIdx.forEachIndexed { i, mIdx ->
                        val itSyn = translated.getOrNull(i)
                        if (!itSyn.isNullOrBlank() && itSyn != curMovies[mIdx].synopsis) {
                            curMovies[mIdx] = curMovies[mIdx].copy(synopsis = itSyn)
                            changed = true
                        }
                    }
                    if (changed) {
                        storage.saveMovies(curMovies)
                        withContext(Dispatchers.Main) { movies = storage.getMovies() }
                    }
                }

                val curSeries = storage.getSeries()
                var seriesChanged = false
                for (s in curSeries) {
                    val foreignSyn = !s.synopsis.isNullOrBlank() && !WikipediaAndTranslator.isProbablyItalian(s.synopsis)
                    val foreignEpIdx = mutableListOf<Int>()
                    val foreignEpTexts = mutableListOf<String>()
                    s.episodes.forEachIndexed { i, ep ->
                        val epSyn = ep.synopsis
                        if (!epSyn.isNullOrBlank() && !WikipediaAndTranslator.isProbablyItalian(epSyn)) {
                            foreignEpIdx.add(i)
                            foreignEpTexts.add(epSyn)
                        }
                    }
                    if (!foreignSyn && foreignEpIdx.isEmpty()) continue

                    val nextSyn = if (foreignSyn && s.synopsis != null) WikipediaAndTranslator.translateToItalian(s.synopsis) else null
                    val nextEps = s.episodes.toMutableList()
                    if (foreignEpTexts.isNotEmpty()) {
                        val trEps = WikipediaAndTranslator.translateManyToItalian(foreignEpTexts)
                        foreignEpIdx.forEachIndexed { i, epIdx ->
                            val itEp = trEps.getOrNull(i)
                            if (!itEp.isNullOrBlank()) nextEps[epIdx] = nextEps[epIdx].copy(synopsis = itEp)
                        }
                    }
                    storage.updateSeriesEpisodes(s.id, nextEps, nextSyn, null)
                    seriesChanged = true
                }
                if (seriesChanged) {
                    withContext(Dispatchers.Main) { series = storage.getSeries() }
                }
            } catch (_: Exception) {
            }
        }
        triggerReleaseCheck(respectDismissed = true, openModalAlways = false)
    }

    CineMemoirTheme(darkTheme = isDarkTheme, colorTheme = colorTheme) {
        Scaffold(
            topBar = {
                CineTopAppBar(
                    activeTab = activeTab,
                    onTabChange = { activeTab = it },
                    onOpenAddModal = {
                        if (activeTab == ActiveTab.SERIES) {
                            editingSeries = null
                            isSeriesFormOpen = true
                        } else {
                            editingMovie = null
                            isMovieFormOpen = true
                        }
                    },
                    onOpenExportModal = { isExportOpen = true },
                    searchQuery = searchQuery,
                    onSearchChange = { searchQuery = it },
                    isDarkTheme = isDarkTheme,
                    onToggleTheme = {
                        isDarkTheme = !isDarkTheme
                        storage.setDarkTheme(isDarkTheme)
                    },
                    colorTheme = colorTheme,
                    totalWatchedCount = watchedMovies.size,
                    totalHours = totalHours,
                    seriesUpdatesCount = releaseAlerts.size,
                    onOpenSeriesUpdates = {
                        if (releaseAlerts.isNotEmpty()) {
                            isUpdatesModalOpen = true
                        } else {
                            triggerReleaseCheck(respectDismissed = false, openModalAlways = true)
                        }
                    }
                )
            },
            bottomBar = {
                CineBottomNavBar(
                    activeTab = activeTab,
                    onTabChange = { activeTab = it },
                    colorTheme = colorTheme
                )
            },
            snackbarHost = {
                SnackbarHost(hostState = snackbarHostState)
            },
            floatingActionButton = {
                if (activeTab == ActiveTab.DIARY || activeTab == ActiveTab.SERIES || activeTab == ActiveTab.LIBRARY) {
                    FloatingActionButton(
                        onClick = {
                            if (activeTab == ActiveTab.SERIES) {
                                editingSeries = null
                                isSeriesFormOpen = true
                            } else {
                                editingMovie = null
                                isMovieFormOpen = true
                            }
                        },
                        containerColor = colorTheme.primaryColor,
                        contentColor = colorTheme.onPrimaryColor,
                        shape = RoundedCornerShape(16.dp)
                    ) {
                        Icon(Icons.Default.Add, contentDescription = "Aggiungi")
                    }
                }
            }
        ) { innerPadding ->
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
            ) {
                when (activeTab) {
                    ActiveTab.DIARY -> DiaryScreen(
                        movies = movies,
                        searchQuery = searchQuery,
                        layout = cardLayout,
                        onLayoutChange = {
                            cardLayout = it
                            storage.setCardLayout(it)
                        },
                        colorTheme = colorTheme,
                        onSelectMovie = { selectedMovie = it },
                        onPlayScene = { m ->
                            playingMedia = PlayableMedia(m.title, m.originalTitle, false, "video", m.sceneTitle ?: m.favoriteScene, m.sceneClipUrl, m.imdbId)
                        },
                        onPlaySoundtrack = { m ->
                            playingMedia = PlayableMedia(m.title, m.originalTitle, false, "soundtrack", m.sceneTitle ?: m.favoriteScene, m.sceneClipUrl, m.imdbId)
                        },
                        onAddNewMovie = {
                            editingMovie = null
                            isMovieFormOpen = true
                        },
                        onPreviewPoster = { posterPreview = it }
                    )

                    ActiveTab.SERIES -> SeriesScreen(
                        series = series,
                        searchQuery = searchQuery,
                        colorTheme = colorTheme,
                        onSelectSeries = { selectedSeries = it },
                        onAddNewSeries = {
                            editingSeries = null
                            isSeriesFormOpen = true
                        },
                        onIncrementEpisode = { id ->
                            series = storage.incrementSeriesEpisode(id)
                        },
                        onPlayTrailer = { s ->
                            playingMedia = PlayableMedia(s.title, s.originalTitle, true, "video", s.sceneTitle ?: s.favoriteScene, s.sceneClipUrl, s.imdbId)
                        },
                        onPlaySoundtrack = { s ->
                            playingMedia = PlayableMedia(s.title, s.originalTitle, true, "soundtrack", s.sceneTitle ?: s.favoriteScene, s.sceneClipUrl, s.imdbId)
                        },
                        onPreviewPoster = { posterPreview = it },
                        releaseAlerts = releaseAlerts,
                        isCheckingReleases = isCheckingReleases,
                        onOpenReleaseUpdates = { isUpdatesModalOpen = true },
                        onRecheckReleases = { triggerReleaseCheck(respectDismissed = false, openModalAlways = true) }
                    )

                    ActiveTab.LIBRARY -> LibraryScreen(
                        movies = movies,
                        searchQuery = searchQuery,
                        colorTheme = colorTheme,
                        onSelectMovie = { selectedMovie = it },
                        onPlayScene = { m ->
                            playingMedia = PlayableMedia(m.title, m.originalTitle, false, "video", m.sceneTitle ?: m.favoriteScene, m.sceneClipUrl, m.imdbId)
                        },
                        onPlaySoundtrack = { m ->
                            playingMedia = PlayableMedia(m.title, m.originalTitle, false, "soundtrack", m.sceneTitle ?: m.favoriteScene, m.sceneClipUrl, m.imdbId)
                        },
                        onPreviewPoster = { posterPreview = it }
                    )

                    ActiveTab.STATS -> StatsScreen(
                        movies = movies,
                        colorTheme = colorTheme
                    )

                    ActiveTab.SETTINGS -> SettingsScreen(
                        isDarkTheme = isDarkTheme,
                        onToggleTheme = {
                            isDarkTheme = !isDarkTheme
                            storage.setDarkTheme(isDarkTheme)
                        },
                        currentColorThemeId = colorThemeId,
                        onColorThemeChange = {
                            colorThemeId = it
                            storage.setColorTheme(it)
                        },
                        currentLayout = cardLayout,
                        onLayoutChange = {
                            cardLayout = it
                            storage.setCardLayout(it)
                        },
                        colorTheme = colorTheme,
                        moviesCount = movies.size,
                        seriesCount = series.size,
                        onExportJson = { isExportOpen = true },
                        onOpenResetDialog = { isResetDialogOpen = true },
                        onResetDefaults = {
                            movies = storage.resetMoviesToDefault()
                            series = storage.resetSeriesToDefault()
                            coroutineScope.launch {
                                snackbarHostState.showSnackbar("Titoli di esempio ripristinati.")
                            }
                        }
                    )
                }
            }
        }

        // Movie Detail Dialog
        selectedMovie?.let { movie ->
            MovieDetailDialog(
                movie = movie,
                colorTheme = colorTheme,
                onDismiss = { selectedMovie = null },
                onEdit = { m ->
                    selectedMovie = null
                    editingMovie = m
                    isMovieFormOpen = true
                },
                onDelete = { id ->
                    movies = movies.filterNot { it.id == id }.also { storage.saveMovies(it) }
                    selectedMovie = null
                },
                onIncrementRewatch = { id ->
                    movies = movies.map {
                        if (it.id == id) it.copy(rewatchCount = it.rewatchCount + 1, watchDate = LocalDate.now().toString())
                        else it
                    }.also { storage.saveMovies(it) }
                    selectedMovie = movies.find { it.id == id }
                },
                onToggleStatus = { m ->
                    val nextStatus = if (m.status == MovieStatus.WATCHED.id) MovieStatus.WATCHLIST.id else MovieStatus.WATCHED.id
                    movies = movies.map {
                        if (it.id == m.id) it.copy(status = nextStatus, watchDate = if (nextStatus == MovieStatus.WATCHED.id) LocalDate.now().toString() else "")
                        else it
                    }.also { storage.saveMovies(it) }
                    selectedMovie = movies.find { it.id == m.id }
                },
                onPlayScene = { m ->
                    playingMedia = PlayableMedia(m.title, m.originalTitle, false, "video", m.sceneTitle ?: m.favoriteScene, m.sceneClipUrl, m.imdbId)
                },
                onPlaySoundtrack = { m ->
                    playingMedia = PlayableMedia(m.title, m.originalTitle, false, "soundtrack", m.sceneTitle ?: m.favoriteScene, m.sceneClipUrl, m.imdbId)
                },
                onPreviewPoster = { posterPreview = it }
            )
        }

        // Series Detail Dialog
        selectedSeries?.let { s ->
            SeriesDetailDialog(
                series = s,
                colorTheme = colorTheme,
                onDismiss = { selectedSeries = null },
                onEdit = { item ->
                    selectedSeries = null
                    editingSeries = item
                    isSeriesFormOpen = true
                },
                onDelete = { id ->
                    series = series.filterNot { it.id == id }.also { storage.saveSeries(it) }
                    selectedSeries = null
                },
                onUpdateProgress = { id, season, episode, status ->
                    series = storage.updateSeriesProgress(id, season, episode, status)
                    selectedSeries = series.find { it.id == id }
                },
                onIncrementEpisode = { id ->
                    series = storage.incrementSeriesEpisode(id)
                    selectedSeries = series.find { it.id == id }
                },
                onSaveEpisodes = { id, episodesList, synopsisText, epsPerSeason ->
                    series = storage.updateSeriesEpisodes(id, episodesList, synopsisText, epsPerSeason, overwriteSynopsis = true)
                    selectedSeries = series.find { it.id == id }
                },
                onPlayTrailer = { item ->
                    playingMedia = PlayableMedia(item.title, item.originalTitle, true, "video", item.sceneTitle ?: item.favoriteScene, item.sceneClipUrl, item.imdbId)
                },
                onPlaySoundtrack = { item ->
                    playingMedia = PlayableMedia(item.title, item.originalTitle, true, "soundtrack", item.sceneTitle ?: item.favoriteScene, item.sceneClipUrl, item.imdbId)
                },
                onPreviewPoster = { posterPreview = it }
            )
        }

        // Movie Form Dialog
        if (isMovieFormOpen) {
            MovieFormDialog(
                initialMovie = editingMovie,
                colorTheme = colorTheme,
                onDismiss = {
                    isMovieFormOpen = false
                    editingMovie = null
                },
                onSave = { saved ->
                    movies = if (editingMovie != null) {
                        movies.map { if (it.id == saved.id) saved else it }
                    } else {
                        listOf(saved) + movies
                    }
                    storage.saveMovies(movies)
                    isMovieFormOpen = false
                    editingMovie = null
                }
            )
        }

        // Series Form Dialog
        if (isSeriesFormOpen) {
            SeriesFormDialog(
                initialSeries = editingSeries,
                colorTheme = colorTheme,
                onDismiss = {
                    isSeriesFormOpen = false
                    editingSeries = null
                },
                onSave = { saved ->
                    series = if (editingSeries != null) {
                        series.map { if (it.id == saved.id) saved else it }
                    } else {
                        listOf(saved) + series
                    }
                    storage.saveSeries(series)
                    isSeriesFormOpen = false
                    editingSeries = null
                }
            )
        }

        // Scene, Trailer & Soundtrack Player Dialog
        playingMedia?.let { media ->
            ScenePlayerDialog(
                title = media.title,
                originalTitle = media.originalTitle,
                isSeries = media.isSeries,
                initialTab = media.initialTab,
                sceneTitle = media.sceneTitle,
                clipUrl = media.clipUrl,
                imdbId = media.imdbId,
                colorTheme = colorTheme,
                onDismiss = { playingMedia = null }
            )
        }

        // Poster Zoom Dialog
        posterPreview?.let { poster ->
            PosterZoomDialog(
                poster = poster,
                onDismiss = { posterPreview = null }
            )
        }

        // Export / Restore Backup Dialog
        if (isExportOpen) {
            val jsonBackup = remember(movies, series) { storage.exportDatabaseJson() }
            ExportBackupDialog(
                jsonPreview = jsonBackup,
                moviesCount = movies.size,
                seriesCount = series.size,
                colorTheme = colorTheme,
                onShareJson = { shareBackupJson(jsonBackup) },
                onImportJson = { rawJson ->
                    val res = storage.importDatabaseJson(rawJson)
                    if (res.success) {
                        movies = storage.getMovies()
                        series = storage.getSeries()
                        releaseAlerts = emptyList()
                    }
                    res
                },
                onOpenResetDialog = { isResetDialogOpen = true },
                onDismiss = { isExportOpen = false }
            )
        }

        // Double Confirmation Reset Archives Dialog
        if (isResetDialogOpen) {
            ResetArchivesDialog(
                moviesCount = movies.size,
                seriesCount = series.size,
                colorTheme = colorTheme,
                onExportBackup = {
                    val jsonBackup = storage.exportDatabaseJson()
                    shareBackupJson(jsonBackup)
                },
                onConfirmReset = { scope ->
                    val message = when (scope) {
                        ResetArchiveScope.ALL -> {
                            storage.clearAllArchives()
                            movies = emptyList()
                            series = emptyList()
                            releaseAlerts = emptyList()
                            selectedMovie = null
                            selectedSeries = null
                            "Tutti gli archivi svuotati. Ora puoi iniziare l'inserimento reale!"
                        }
                        ResetArchiveScope.MOVIES -> {
                            movies = storage.clearMovies()
                            selectedMovie = null
                            "Archivio Film svuotato. Ora puoi registrare i tuoi film reali!"
                        }
                        ResetArchiveScope.SERIES -> {
                            series = storage.clearSeries()
                            releaseAlerts = emptyList()
                            selectedSeries = null
                            "Archivio Serie TV svuotato. Ora puoi registrare le tue serie reali!"
                        }
                    }
                    coroutineScope.launch {
                        snackbarHostState.showSnackbar(message)
                    }
                },
                onDismiss = { isResetDialogOpen = false }
            )
        }

        // TV Series New Episodes & Seasons Startup Notification Dialog
        if (isUpdatesModalOpen) {
            SeriesUpdatesDialog(
                alerts = releaseAlerts,
                isChecking = isCheckingReleases,
                colorTheme = colorTheme,
                onDismiss = { isUpdatesModalOpen = false },
                onApplyAlert = { alert ->
                    series = storage.applySeriesReleaseAlert(alert)
                    if (selectedSeries?.id == alert.seriesId) {
                        selectedSeries = series.find { it.id == alert.seriesId }
                    }
                    val remaining = releaseAlerts.filterNot { it.seriesId == alert.seriesId }
                    releaseAlerts = remaining
                    if (remaining.isEmpty()) isUpdatesModalOpen = false
                },
                onApplyAll = {
                    releaseAlerts.forEach { alert ->
                        series = storage.applySeriesReleaseAlert(alert)
                    }
                    selectedSeries?.let { sel ->
                        selectedSeries = series.find { it.id == sel.id }
                    }
                    releaseAlerts = emptyList()
                    isUpdatesModalOpen = false
                },
                onDismissAlert = { alert ->
                    storage.dismissSeriesAlert(alert.seriesId, alert.signature)
                    val remaining = releaseAlerts.filterNot { it.seriesId == alert.seriesId }
                    releaseAlerts = remaining
                    if (remaining.isEmpty()) isUpdatesModalOpen = false
                },
                onOpenSeries = { seriesId ->
                    isUpdatesModalOpen = false
                    activeTab = ActiveTab.SERIES
                    selectedSeries = series.find { it.id == seriesId }
                },
                onRecheck = {
                    triggerReleaseCheck(respectDismissed = false, openModalAlways = true)
                }
            )
        }
    }
}
