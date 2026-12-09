package com.cinememoir.app.data

import android.content.Context
import com.cinememoir.app.model.CardLayoutMode
import com.cinememoir.app.model.ColorThemeId
import com.cinememoir.app.model.Movie
import com.cinememoir.app.model.MovieStatus
import com.cinememoir.app.model.SeriesEpisode
import com.cinememoir.app.model.SeriesReleaseAlert
import com.cinememoir.app.model.SeriesStatus
import com.cinememoir.app.model.TVSeries
import com.cinememoir.app.network.SoundtrackService
import com.cinememoir.app.network.WikipediaAndTranslator
import com.google.gson.Gson
import com.google.gson.JsonParser
import com.google.gson.reflect.TypeToken
import java.time.LocalDate
import java.time.Instant

fun getEpisodesForSeason(series: TVSeries, season: Int): Int? {
    val idx = season - 1
    val fromArray = series.episodesPerSeason.getOrNull(idx)
    if (fromArray != null && fromArray > 0) return fromArray
    val current = series.episodesInCurrentSeason
    if (current != null && current > 0) return current
    return null
}

fun clampSeriesProgress(
    series: TVSeries,
    targetSeason: Int,
    targetEpisode: Int
): Triple<Int, Int, Int?> {
    var season = targetSeason.coerceAtLeast(1)
    val totalS = series.totalSeasons
    if (totalS != null && totalS > 0) {
        season = season.coerceAtMost(totalS)
    }
    val maxEp = getEpisodesForSeason(series, season)
    var ep = targetEpisode.coerceAtLeast(1)
    if (maxEp != null && maxEp > 0) {
        ep = ep.coerceAtMost(maxEp)
    }
    return Triple(season, ep, maxEp)
}

class LocalStorage(context: Context) {
    private val prefs = context.getSharedPreferences("cinememoir_prefs", Context.MODE_PRIVATE)
    private val gson = Gson()

    companion object {
        private const val KEY_MOVIES = "cinememoir_movies_v1"
        private const val KEY_SERIES = "cinememoir_series_v1"
        private const val KEY_IS_DARK = "cinememoir_theme_dark_v1"
        private const val KEY_COLOR_THEME = "cinememoir_color_theme_v1"
        private const val KEY_CARD_LAYOUT = "cinememoir_card_layout_v1"
        private const val KEY_DISMISSED_SERIES_ALERTS = "cinememoir_dismissed_series_alerts_v1"

        private val LEGACY_CLIP_URL_REPAIRS = mapOf(
            "uG3_4wE4hA4" to "https://www.youtube.com/watch?v=uYPbbksJxIg",
            "g93nzqF2p2k" to "https://www.youtube.com/watch?v=JMyVSD6OvO8",
            "C2-GX0Tltgw" to "https://www.youtube.com/watch?v=JMyVSD6OvO8",
            "dZOaI_Rko24" to "https://www.youtube.com/watch?v=gCcx85zbxz4",
            "5xH0hh1x49w" to "https://www.youtube.com/watch?v=5xH0HfJHsaY",
            "cwlhA9o6YHg" to "https://www.youtube.com/watch?v=0pdqf4P9MB8",
            "zH0jW06_p6k" to "https://www.youtube.com/watch?v=ByXuk9QqQkk",
            "zH0jW06-p6k" to "https://www.youtube.com/watch?v=ByXuk9QqQkk",
            "qtrHH1BDlzk" to "https://www.youtube.com/watch?v=oR_e9y-bka0",
            "sY1S34973zA" to "https://www.youtube.com/watch?v=UaVTIH8mujA",
            "5-mZfZjPjBw" to "https://www.youtube.com/watch?v=cJ8O-Y2CXk8",
            "11eBZd7zdbs" to "https://www.youtube.com/watch?v=qtRKdVHc-cE",
            "n9u_e7E2_pY" to "https://www.youtube.com/watch?v=YoHD9XEInc0",
            "NoAzpa1x7jU" to "https://www.youtube.com/watch?v=qoEyZoOTtss",
            "aJCSNIIKEWQ" to "https://www.youtube.com/watch?v=IFNUGzCOQoI",
            "B_mS7lP1-4k" to "https://www.youtube.com/watch?v=8CTjcVr9Iao",
            "4e9CkhBb18E" to "https://www.youtube.com/watch?v=T5IligQP7Fo",
            "t8i_pW_v85U" to "https://www.youtube.com/watch?v=yruJBocWfn4",
            "k42Z395Q0_A" to "https://www.youtube.com/watch?v=6nsC9hZAFwo",
            "i5U-w1yL4r0" to "https://www.youtube.com/watch?v=gBmkI4jlaIo",
            "Jm3U3R9rF8I" to "https://www.youtube.com/watch?v=FsMnW43n3AI",
            "d_2e7XGkM1c" to "https://www.youtube.com/watch?v=HN4oydykJFc"
        )

        fun repairLegacyClipUrl(url: String?): String? {
            if (url.isNullOrBlank()) return url
            val id = SoundtrackService.extractYouTubeId(url)
            if (id != null && LEGACY_CLIP_URL_REPAIRS.containsKey(id)) {
                return LEGACY_CLIP_URL_REPAIRS[id]
            }
            return url
        }
    }

    // ================= MOVIES =================
    fun getMovies(): List<Movie> {
        val json = prefs.getString(KEY_MOVIES, null) ?: return DEFAULT_MOVIES.also { saveMovies(it) }
        return try {
            val type = object : TypeToken<List<Movie>>() {}.type
            val list: List<Movie> = gson.fromJson(json, type) ?: return DEFAULT_MOVIES
            if (list.isEmpty()) emptyList() else list.map { m ->
                val def = DEFAULT_MOVIES.find { it.id == m.id || it.title.equals(m.title, ignoreCase = true) }
                if (def == null) {
                    m.copy(sceneClipUrl = repairLegacyClipUrl(m.sceneClipUrl))
                } else {
                    m.copy(
                        cast = m.cast ?: def.cast,
                        country = m.country ?: def.country,
                        synopsis = m.synopsis ?: def.synopsis,
                        imdbRating = m.imdbRating ?: def.imdbRating,
                        sceneClipUrl = repairLegacyClipUrl(m.sceneClipUrl ?: def.sceneClipUrl),
                        sceneTitle = m.sceneTitle ?: def.sceneTitle,
                        imdbId = m.imdbId ?: def.imdbId,
                        imdbUrl = m.imdbUrl ?: def.imdbUrl
                    )
                }
            }
        } catch (e: Exception) {
            DEFAULT_MOVIES
        }
    }

    fun saveMovies(movies: List<Movie>) {
        prefs.edit().putString(KEY_MOVIES, gson.toJson(movies)).apply()
    }

    fun clearMovies(): List<Movie> {
        saveMovies(emptyList())
        return emptyList()
    }

    fun resetMoviesToDefault(): List<Movie> {
        saveMovies(DEFAULT_MOVIES)
        return DEFAULT_MOVIES
    }

    // ================= TV SERIES =================
    fun getSeries(): List<TVSeries> {
        val json = prefs.getString(KEY_SERIES, null) ?: return DEFAULT_SERIES.also { saveSeries(it) }
        return try {
            val type = object : TypeToken<List<TVSeries>>() {}.type
            val list: List<TVSeries> = gson.fromJson(json, type) ?: return DEFAULT_SERIES
            if (list.isEmpty()) emptyList() else list.map { s ->
                val def = DEFAULT_SERIES.find { it.id == s.id || it.title.equals(s.title, ignoreCase = true) }
                val rawPerSeason: List<Int>? = s.episodesPerSeason
                val rawEpisodes: List<SeriesEpisode>? = s.episodes
                val safePerSeason = if (rawPerSeason.isNullOrEmpty()) (def?.episodesPerSeason ?: emptyList()) else rawPerSeason
                val safeEpisodes = if (rawEpisodes.isNullOrEmpty()) (def?.episodes ?: emptyList()) else rawEpisodes

                val healedImdbId = if (s.id == "series-boris" && s.imdbId == "tt1036329") "tt1020116" else s.imdbId
                val healedImdbUrl = if (s.id == "series-boris" && s.imdbId == "tt1036329") "https://www.imdb.com/title/tt1020116/" else s.imdbUrl
                val healedClip = if (
                    s.id == "series-severance" &&
                    (s.sceneClipUrl.isNullOrBlank() || s.sceneClipUrl.contains("videogallery", ignoreCase = true))
                ) {
                    def?.sceneClipUrl ?: "https://www.youtube.com/watch?v=xEQP4VVuyrY"
                } else {
                    repairLegacyClipUrl(s.sceneClipUrl ?: def?.sceneClipUrl)
                }
                val merged = if (def == null) {
                    s.copy(
                        episodesPerSeason = safePerSeason,
                        episodes = safeEpisodes,
                        sceneClipUrl = healedClip,
                        imdbId = healedImdbId,
                        imdbUrl = healedImdbUrl
                    )
                } else {
                    s.copy(
                        episodesPerSeason = safePerSeason,
                        episodes = safeEpisodes,
                        cast = s.cast ?: def.cast,
                        country = s.country ?: def.country,
                        synopsis = s.synopsis ?: def.synopsis,
                        runtimeMinutes = s.runtimeMinutes ?: def.runtimeMinutes,
                        imdbRating = s.imdbRating ?: def.imdbRating,
                        sceneClipUrl = healedClip,
                        sceneTitle = s.sceneTitle ?: def.sceneTitle,
                        imdbId = healedImdbId ?: def.imdbId,
                        imdbUrl = healedImdbUrl ?: def.imdbUrl
                    )
                }
                val (cSeason, cEp, cMax) = clampSeriesProgress(merged, merged.currentSeason, merged.currentEpisode)
                merged.copy(
                    currentSeason = cSeason,
                    currentEpisode = cEp,
                    episodesInCurrentSeason = cMax ?: merged.episodesInCurrentSeason
                )
            }
        } catch (e: Exception) {
            DEFAULT_SERIES
        }
    }

    fun saveSeries(series: List<TVSeries>) {
        val normalized = series.map { s ->
            val rawPerSeason: List<Int>? = s.episodesPerSeason
            val rawEpisodes: List<SeriesEpisode>? = s.episodes
            val safeSeries = s.copy(
                episodesPerSeason = rawPerSeason ?: emptyList(),
                episodes = rawEpisodes ?: emptyList()
            )
            val (cSeason, cEp, cMax) = clampSeriesProgress(safeSeries, safeSeries.currentSeason, safeSeries.currentEpisode)
            safeSeries.copy(
                currentSeason = cSeason,
                currentEpisode = cEp,
                episodesInCurrentSeason = cMax ?: safeSeries.episodesInCurrentSeason
            )
        }
        prefs.edit().putString(KEY_SERIES, gson.toJson(normalized)).apply()
    }

    fun incrementSeriesEpisode(id: String): List<TVSeries> {
        val current = getSeries().toMutableList()
        val index = current.indexOfFirst { it.id == id }
        if (index != -1) {
            val item = current[index]
            val curSeason = item.currentSeason.coerceAtLeast(1)
            val maxEpInSeason = getEpisodesForSeason(item, curSeason)
            var nextEp = item.currentEpisode.coerceAtLeast(1) + 1
            var nextSeason = curSeason
            var nextStatus = if (item.status == SeriesStatus.WATCHLIST.id) SeriesStatus.WATCHING.id else item.status
            var nextEpisodesInSeason = maxEpInSeason

            if (maxEpInSeason != null && maxEpInSeason > 0 && nextEp > maxEpInSeason) {
                val totalS = item.totalSeasons
                if (totalS != null && totalS > 0 && curSeason >= totalS) {
                    nextSeason = totalS
                    nextEp = maxEpInSeason
                    nextStatus = SeriesStatus.COMPLETED.id
                } else {
                    nextSeason = curSeason + 1
                    nextEp = 1
                    nextEpisodesInSeason = getEpisodesForSeason(item, nextSeason) ?: maxEpInSeason
                }
            }

            current[index] = item.copy(
                currentSeason = nextSeason,
                currentEpisode = nextEp,
                episodesInCurrentSeason = nextEpisodesInSeason ?: item.episodesInCurrentSeason,
                status = nextStatus,
                lastWatchedDate = LocalDate.now().toString(),
                updatedAt = Instant.now().toString()
            )
            saveSeries(current)
        }
        return current
    }

    fun updateSeriesProgress(id: String, season: Int, episode: Int, status: String? = null): List<TVSeries> {
        val current = getSeries().toMutableList()
        val index = current.indexOfFirst { it.id == id }
        if (index != -1) {
            val item = current[index]
            val (cSeason, cEp, cMax) = clampSeriesProgress(item, season, episode)
            current[index] = item.copy(
                currentSeason = cSeason,
                currentEpisode = cEp,
                episodesInCurrentSeason = cMax ?: item.episodesInCurrentSeason,
                status = status ?: item.status,
                lastWatchedDate = LocalDate.now().toString(),
                updatedAt = Instant.now().toString()
            )
            saveSeries(current)
        }
        return current
    }

    fun updateSeriesEpisodes(
        id: String,
        episodes: List<SeriesEpisode>,
        synopsis: String? = null,
        episodesPerSeason: List<Int>? = null,
        overwriteSynopsis: Boolean = false
    ): List<TVSeries> {
        val current = getSeries().toMutableList()
        val index = current.indexOfFirst { it.id == id }
        if (index != -1) {
            val item = current[index]
            val mergedPerSeason = if (!episodesPerSeason.isNullOrEmpty() && item.episodesPerSeason.isEmpty()) {
                episodesPerSeason
            } else {
                item.episodesPerSeason
            }
            val nextTotalSeasons = item.totalSeasons ?: mergedPerSeason.size.takeIf { it > 0 }
            val nextTotalEpisodes = item.totalEpisodes ?: mergedPerSeason.sum().takeIf { it > 0 }
            val nextSynopsis = if (
                !synopsis.isNullOrBlank() &&
                (overwriteSynopsis || item.synopsis.isNullOrBlank() || !WikipediaAndTranslator.isProbablyItalian(item.synopsis))
            ) {
                synopsis.trim()
            } else {
                item.synopsis
            }
            current[index] = item.copy(
                episodes = episodes,
                synopsis = nextSynopsis,
                episodesPerSeason = mergedPerSeason,
                totalSeasons = nextTotalSeasons,
                totalEpisodes = nextTotalEpisodes,
                updatedAt = Instant.now().toString()
            )
            saveSeries(current)
        }
        return current
    }

    fun clearSeries(): List<TVSeries> {
        saveSeries(emptyList())
        prefs.edit().remove(KEY_DISMISSED_SERIES_ALERTS).apply()
        return emptyList()
    }

    fun clearAllArchives() {
        clearMovies()
        clearSeries()
    }

    fun resetSeriesToDefault(): List<TVSeries> {
        saveSeries(DEFAULT_SERIES)
        return DEFAULT_SERIES
    }

    // ================= SETTINGS =================
    fun isDarkTheme(): Boolean = prefs.getBoolean(KEY_IS_DARK, true)

    fun setDarkTheme(isDark: Boolean) {
        prefs.edit().putBoolean(KEY_IS_DARK, isDark).apply()
    }

    fun getColorTheme(): ColorThemeId {
        val id = prefs.getString(KEY_COLOR_THEME, ColorThemeId.AMBER.id) ?: ColorThemeId.AMBER.id
        return ColorThemeId.entries.find { it.id == id } ?: ColorThemeId.AMBER
    }

    fun setColorTheme(themeId: ColorThemeId) {
        prefs.edit().putString(KEY_COLOR_THEME, themeId.id).apply()
    }

    fun getCardLayout(): CardLayoutMode {
        val id = prefs.getString(KEY_CARD_LAYOUT, CardLayoutMode.FULL.id) ?: CardLayoutMode.FULL.id
        return CardLayoutMode.entries.find { it.id == id } ?: CardLayoutMode.FULL
    }

    fun setCardLayout(layout: CardLayoutMode) {
        prefs.edit().putString(KEY_CARD_LAYOUT, layout.id).apply()
    }

    // ================= DISMISSED SERIES RELEASE ALERTS =================
    fun getDismissedSeriesAlerts(): Map<String, String> {
        val raw = prefs.getString(KEY_DISMISSED_SERIES_ALERTS, null) ?: return emptyMap()
        return try {
            val type = object : TypeToken<Map<String, String>>() {}.type
            gson.fromJson<Map<String, String>>(raw, type) ?: emptyMap()
        } catch (_: Exception) {
            emptyMap()
        }
    }

    fun dismissSeriesAlert(seriesId: String, signature: String) {
        val cur = getDismissedSeriesAlerts().toMutableMap()
        cur[seriesId] = signature
        prefs.edit().putString(KEY_DISMISSED_SERIES_ALERTS, gson.toJson(cur)).apply()
    }

    fun clearDismissedSeriesAlert(seriesId: String) {
        val cur = getDismissedSeriesAlerts().toMutableMap()
        if (cur.remove(seriesId) != null) {
            prefs.edit().putString(KEY_DISMISSED_SERIES_ALERTS, gson.toJson(cur)).apply()
        }
    }

    fun applySeriesReleaseAlert(alert: SeriesReleaseAlert): List<TVSeries> {
        val current = getSeries().toMutableList()
        val index = current.indexOfFirst { it.id == alert.seriesId }
        if (index != -1) {
            val item = current[index]
            val epMap = linkedMapOf<String, SeriesEpisode>()
            item.episodes.forEach { ep ->
                epMap["${ep.season}:${ep.episode}"] = ep
            }
            alert.newEpisodes.forEach { newEp ->
                val key = "${newEp.season}:${newEp.episode}"
                val existing = epMap[key]
                if (existing == null) {
                    epMap[key] = newEp
                } else {
                    val hasRealTitle = existing.title.isNotBlank() &&
                        !Regex("^episodio\\s+\\d+$", RegexOption.IGNORE_CASE).matches(existing.title.trim())
                    epMap[key] = existing.copy(
                        title = if (hasRealTitle) existing.title else newEp.title,
                        synopsis = existing.synopsis ?: newEp.synopsis,
                        airDate = existing.airDate ?: newEp.airDate,
                        runtimeMinutes = existing.runtimeMinutes ?: newEp.runtimeMinutes
                    )
                }
            }
            val mergedEpisodes = epMap.values.sortedWith(compareBy({ it.season }, { it.episode }))

            val resumeCompleted = item.status == SeriesStatus.COMPLETED.id && alert.newSeasonsCount > 0
            val nextSeason = if (resumeCompleted) {
                (alert.savedSeasons + 1).coerceAtMost(alert.updatedTotalSeasons.coerceAtLeast(1))
            } else {
                item.currentSeason
            }
            val nextEpisode = if (resumeCompleted) 1 else item.currentEpisode
            val nextStatus = if (resumeCompleted) SeriesStatus.WATCHING.id else item.status
            val nextEpisodesInCurrentSeason = alert.updatedPerSeason.getOrNull(nextSeason - 1)
                ?: item.episodesInCurrentSeason

            current[index] = item.copy(
                episodesPerSeason = alert.updatedPerSeason,
                totalSeasons = alert.updatedTotalSeasons,
                totalEpisodes = alert.updatedTotalEpisodes,
                episodes = mergedEpisodes,
                status = nextStatus,
                currentSeason = nextSeason,
                currentEpisode = nextEpisode,
                episodesInCurrentSeason = nextEpisodesInCurrentSeason,
                updatedAt = Instant.now().toString()
            )
            clearDismissedSeriesAlert(alert.seriesId)
            saveSeries(current)
        }
        return getSeries()
    }

    data class ImportBackupResult(
        val success: Boolean,
        val moviesCount: Int = 0,
        val seriesCount: Int = 0,
        val error: String? = null
    )

    private fun optString(raw: Any?): String? = raw as? String

    private fun optTrimmedString(raw: Any?): String? = (raw as? String)?.trim()

    // ================= EXPORT / IMPORT JSON =================
    fun exportDatabaseJson(): String {
        val currentMovies = getMovies()
        val currentSeries = getSeries()
        val backup = mapOf(
            "app" to "CineMemoir",
            "version" to "1.0.0",
            "exportedAt" to Instant.now().toString(),
            "recordCount" to currentMovies.size,
            "seriesCount" to currentSeries.size,
            "movies" to currentMovies,
            "series" to currentSeries
        )
        return gson.toJson(backup)
    }

    fun importDatabaseJson(jsonString: String): ImportBackupResult {
        return try {
            val trimmed = jsonString.trim()
            if (trimmed.isBlank()) {
                return ImportBackupResult(false, error = "File o testo JSON vuoto")
            }

            val root = JsonParser.parseString(trimmed)
            val moviesJsonElement = when {
                root.isJsonArray -> root.asJsonArray
                root.isJsonObject && root.asJsonObject.has("movies") && root.asJsonObject.get("movies").isJsonArray ->
                    root.asJsonObject.getAsJsonArray("movies")
                else -> null
            }
            val seriesJsonElement = if (
                root.isJsonObject && root.asJsonObject.has("series") && root.asJsonObject.get("series").isJsonArray
            ) {
                root.asJsonObject.getAsJsonArray("series")
            } else {
                null
            }

            if (moviesJsonElement == null && seriesJsonElement == null) {
                return ImportBackupResult(false, error = "Formato JSON non valido: nessun archivio film o serie trovato")
            }

            val nowIso = Instant.now().toString()

            val parsedMovies: List<Movie>? = moviesJsonElement?.let { arr ->
                val type = object : TypeToken<List<Movie>>() {}.type
                val rawList: List<Movie> = gson.fromJson(arr, type) ?: emptyList()
                rawList.mapIndexedNotNull { idx, m ->
                    val safeTitle = optTrimmedString(m.title)
                    if (safeTitle.isNullOrBlank()) return@mapIndexedNotNull null
                    val rawGenres: List<String>? = m.genres
                    val rawTags: List<String>? = m.tags
                    val safeDirector = optTrimmedString(m.director).takeUnless { it.isNullOrBlank() } ?: "Regia non specificata"
                    val safeId = optTrimmedString(m.id).takeUnless { it.isNullOrBlank() } ?: "movie-${System.currentTimeMillis()}-$idx"
                    val safeStatus = optTrimmedString(m.status).takeUnless { it.isNullOrBlank() } ?: MovieStatus.WATCHED.id
                    val safePoster = optString(m.posterUrl) ?: ""
                    val safeWatchDate = optString(m.watchDate) ?: ""
                    val safeLocation = optTrimmedString(m.location).takeUnless { it.isNullOrBlank() } ?: "Cinema"
                    val safeCreated = optString(m.createdAt)?.takeIf { it.isNotBlank() } ?: nowIso
                    val safeUpdated = optString(m.updatedAt)?.takeIf { it.isNotBlank() } ?: nowIso
                    m.copy(
                        id = safeId,
                        title = safeTitle,
                        director = safeDirector,
                        genres = (rawGenres ?: emptyList()).filter { optString(it)?.isNotBlank() == true },
                        posterUrl = safePoster,
                        status = safeStatus,
                        watchDate = safeWatchDate,
                        location = safeLocation,
                        tags = (rawTags ?: emptyList()).filter { optString(it)?.isNotBlank() == true },
                        createdAt = safeCreated,
                        updatedAt = safeUpdated
                    )
                }
            }

            val parsedSeries: List<TVSeries>? = seriesJsonElement?.let { arr ->
                val type = object : TypeToken<List<TVSeries>>() {}.type
                val rawList: List<TVSeries> = gson.fromJson(arr, type) ?: emptyList()
                rawList.mapIndexedNotNull { idx, s ->
                    val safeTitle = optTrimmedString(s.title)
                    if (safeTitle.isNullOrBlank()) return@mapIndexedNotNull null
                    val rawPerSeason: List<Int>? = s.episodesPerSeason
                    val rawEpisodes: List<SeriesEpisode>? = s.episodes
                    val rawGenres: List<String>? = s.genres
                    val rawTags: List<String>? = s.tags
                    val safeCreator = optTrimmedString(s.creator).takeUnless { it.isNullOrBlank() } ?: "Autore non specificato"
                    val safeId = optTrimmedString(s.id).takeUnless { it.isNullOrBlank() } ?: "series-${System.currentTimeMillis()}-$idx"
                    val safeStatus = optTrimmedString(s.status).takeUnless { it.isNullOrBlank() } ?: SeriesStatus.WATCHING.id
                    val safePlatform = optTrimmedString(s.platform).takeUnless { it.isNullOrBlank() } ?: "Netflix"
                    val safePoster = optString(s.posterUrl) ?: ""
                    val safeCreated = optString(s.createdAt)?.takeIf { it.isNotBlank() } ?: nowIso
                    val safeUpdated = optString(s.updatedAt)?.takeIf { it.isNotBlank() } ?: nowIso
                    val sanitizedEpisodes = (rawEpisodes ?: emptyList()).map { ep ->
                        val safeEpTitle = optTrimmedString(ep.title).takeUnless { it.isNullOrBlank() } ?: "Episodio ${ep.episode.coerceAtLeast(1)}"
                        ep.copy(
                            season = ep.season.coerceAtLeast(1),
                            episode = ep.episode.coerceAtLeast(1),
                            title = safeEpTitle
                        )
                    }
                    s.copy(
                        id = safeId,
                        title = safeTitle,
                        creator = safeCreator,
                        episodesPerSeason = rawPerSeason ?: emptyList(),
                        episodes = sanitizedEpisodes,
                        genres = (rawGenres ?: emptyList()).filter { optString(it)?.isNotBlank() == true },
                        posterUrl = safePoster,
                        status = safeStatus,
                        platform = safePlatform,
                        tags = (rawTags ?: emptyList()).filter { optString(it)?.isNotBlank() == true },
                        createdAt = safeCreated,
                        updatedAt = safeUpdated
                    )
                }
            }

            val totalInputCount = (moviesJsonElement?.size() ?: 0) + (seriesJsonElement?.size() ?: 0)
            val totalValidCount = (parsedMovies?.size ?: 0) + (parsedSeries?.size ?: 0)
            if (totalInputCount > 0 && totalValidCount == 0) {
                return ImportBackupResult(false, error = "Nessun elemento valido trovato nel backup")
            }

            if (parsedMovies != null) {
                saveMovies(parsedMovies)
            }
            if (parsedSeries != null) {
                saveSeries(parsedSeries)
                prefs.edit().remove(KEY_DISMISSED_SERIES_ALERTS).apply()
            }

            ImportBackupResult(
                success = true,
                moviesCount = parsedMovies?.size ?: 0,
                seriesCount = parsedSeries?.size ?: 0
            )
        } catch (e: Exception) {
            ImportBackupResult(false, error = e.localizedMessage ?: "Errore durante la lettura del JSON")
        }
    }
}
