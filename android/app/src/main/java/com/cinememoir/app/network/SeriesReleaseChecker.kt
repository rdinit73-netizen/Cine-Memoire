package com.cinememoir.app.network

import com.cinememoir.app.model.SeriesEpisode
import com.cinememoir.app.model.SeriesReleaseAlert
import com.cinememoir.app.model.SeriesStatus
import com.cinememoir.app.model.TVSeries
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.time.LocalDate
import kotlin.math.abs

object SeriesReleaseChecker {

    private fun stripHtml(html: String): String {
        return html
            .replace(Regex("<[^>]*>"), " ")
            .replace("&nbsp;", " ")
            .replace("&amp;", "&")
            .replace("&quot;", "\"")
            .replace("&#39;", "'")
            .replace(Regex("\\s+"), " ")
            .trim()
    }

    fun formatItalianDate(iso: String?): String? {
        if (iso.isNullOrBlank()) return null
        val parts = iso.trim().split("-")
        if (parts.size != 3) return iso
        val year = parts[0].toIntOrNull() ?: return iso
        val monthIdx = (parts[1].toIntOrNull() ?: return iso) - 1
        val day = parts[2].toIntOrNull() ?: return iso
        val months = listOf("gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic")
        if (monthIdx !in months.indices) return iso
        return "${day.toString().padStart(2, '0')} ${months[monthIdx]} $year"
    }

    private fun httpGetJsonString(urlStr: String, timeoutMs: Int = 6500): String? {
        return try {
            val conn = URL(urlStr).openConnection() as HttpURLConnection
            conn.requestMethod = "GET"
            conn.connectTimeout = timeoutMs
            conn.readTimeout = timeoutMs
            conn.setRequestProperty("User-Agent", "CineMemoir/1.0 (https://cinememoir.local)")
            if (conn.responseCode == 200) {
                conn.inputStream.bufferedReader().use { it.readText() }
            } else null
        } catch (_: Exception) {
            null
        }
    }

    private fun resolveTvMazeShowWithEpisodes(series: TVSeries): JSONObject? {
        var showId: Int? = null

        if (!series.imdbId.isNullOrBlank()) {
            val raw = httpGetJsonString(
                "https://api.tvmaze.com/lookup/shows?imdb=${URLEncoder.encode(series.imdbId, "UTF-8")}"
            )
            if (raw != null) {
                try {
                    val obj = JSONObject(raw)
                    if (obj.has("id")) showId = obj.optInt("id").takeIf { it > 0 }
                } catch (_: Exception) {
                }
            }
        }

        if (showId == null) {
            val variants = linkedSetOf<String>()
            listOfNotNull(series.originalTitle, series.title).forEach { t ->
                val raw = t.trim()
                val noParens = raw.replace(Regex("\\s*\\(.*?\\)\\s*"), " ").replace(Regex("\\s+"), " ").trim()
                val beforeDash = noParens.split(Regex("\\s+[-–:]\\s+")).firstOrNull()?.trim()
                val inParens = Regex("\\(([^)]+)\\)").find(raw)?.groupValues?.getOrNull(1)?.trim()
                listOfNotNull(noParens, beforeDash, inParens)
                    .filter { it.length >= 2 }
                    .forEach { variants.add(it) }
            }
            if (variants.isEmpty()) return null

            val normTargets = variants.map { MovieSearchService.normalizeItalian(it) }.toSet()
            val primaryQuery = variants.first()
            val rawSearch = httpGetJsonString(
                "https://api.tvmaze.com/search/shows?q=${URLEncoder.encode(primaryQuery, "UTF-8")}"
            )
            if (rawSearch != null) {
                try {
                    val arr = JSONArray(rawSearch)
                    var bestScore = -1
                    for (i in 0 until arr.length()) {
                        val cand = arr.optJSONObject(i)?.optJSONObject("show") ?: continue
                        val candId = cand.optInt("id", -1)
                        val candName = cand.optString("name", "")
                        if (candId <= 0 || candName.isBlank()) continue

                        val premieredStr = cand.optString("premiered", "")
                        val premieredYear = premieredStr.take(4).toIntOrNull()
                        if (series.yearStart > 0 && premieredYear != null && abs(premieredYear - series.yearStart) > 2) {
                            continue
                        }

                        val normCand = MovieSearchService.normalizeItalian(candName)
                        val exact = normTargets.contains(normCand)
                        val closePrefix = normTargets.any { nt ->
                            normCand == "$nt la serie" || normCand.startsWith("$nt: ")
                        }
                        if (!exact && !closePrefix) continue

                        var score = if (exact) 10 else 5
                        if (series.yearStart > 0 && premieredYear != null && abs(premieredYear - series.yearStart) <= 1) {
                            score += 10
                        }
                        if (score > bestScore) {
                            bestScore = score
                            showId = candId
                        }
                    }
                } catch (_: Exception) {
                }
            }
        }

        val resolvedId = showId ?: return null
        val rawShow = httpGetJsonString(
            "https://api.tvmaze.com/shows/$resolvedId?embed[]=seasons&embed[]=episodes"
        ) ?: return null
        return try {
            JSONObject(rawShow)
        } catch (_: Exception) {
            null
        }
    }

    private fun checkSingleSeriesRelease(
        series: TVSeries,
        todayStr: String,
        dismissedMap: Map<String, String>,
        respectDismissed: Boolean
    ): SeriesReleaseAlert? {
        val showData = resolveTvMazeShowWithEpisodes(series) ?: return null
        val embedded = showData.optJSONObject("_embedded") ?: return null
        val rawEpisodes = embedded.optJSONArray("episodes") ?: return null
        if (rawEpisodes.length() == 0) return null

        val airedEpisodes = mutableListOf<JSONObject>()
        for (i in 0 until rawEpisodes.length()) {
            val ep = rawEpisodes.optJSONObject(i) ?: continue
            val sNum = ep.optInt("season", 0)
            val eNum = ep.optInt("number", 0)
            if (sNum < 1 || eNum < 1) continue
            val airdate = ep.optString("airdate", "").trim()
            if (airdate.isEmpty() || airdate <= todayStr) {
                airedEpisodes.add(ep)
            }
        }
        if (airedEpisodes.isEmpty()) return null

        val airedCountBySeason = mutableMapOf<Int, Int>()
        var latestEp: JSONObject? = null

        for (ep in airedEpisodes) {
            val sNum = ep.optInt("season", 0)
            val eNum = ep.optInt("number", 0)
            val prevMax = airedCountBySeason[sNum] ?: 0
            if (eNum > prevMax) airedCountBySeason[sNum] = eNum
            if (latestEp == null ||
                sNum > latestEp.optInt("season", 0) ||
                (sNum == latestEp.optInt("season", 0) && eNum > latestEp.optInt("number", 0))
            ) {
                latestEp = ep
            }
        }

        val latestAiredSeason = airedCountBySeason.keys.maxOrNull() ?: return null
        if (latestAiredSeason < 1 || latestEp == null) return null

        val updatedPerSeason = (1..latestAiredSeason).map { sn -> airedCountBySeason[sn] ?: 0 }
        val updatedTotalEpisodes = updatedPerSeason.sum()

        val savedPerSeason = series.episodesPerSeason
        val savedSeasons = maxOf(
            series.totalSeasons ?: 0,
            savedPerSeason.size,
            series.currentSeason.coerceAtLeast(1)
        )
        val savedEpisodesCount = if (savedPerSeason.isNotEmpty()) {
            savedPerSeason.sum()
        } else {
            series.totalEpisodes ?: 0
        }

        val newSeasonsCount = (latestAiredSeason - savedSeasons).coerceAtLeast(0)
        var newEpisodesCount = 0
        if (savedPerSeason.isNotEmpty()) {
            for (i in 0 until latestAiredSeason) {
                val liveCnt = updatedPerSeason.getOrElse(i) { 0 }
                val savedCnt = savedPerSeason.getOrElse(i) { 0 }
                if (liveCnt > savedCnt) {
                    newEpisodesCount += (liveCnt - savedCnt)
                }
            }
        } else if (newSeasonsCount > 0) {
            newEpisodesCount = updatedPerSeason.drop(savedSeasons).sum()
        }

        if (newSeasonsCount == 0 && newEpisodesCount == 0) {
            return null
        }

        val signature = "$latestAiredSeason:${updatedPerSeason.joinToString(",")}"
        if (respectDismissed && dismissedMap[series.id] == signature) {
            return null
        }

        val newEpisodes = airedEpisodes.filter { ep ->
            val sNum = ep.optInt("season", 0)
            val eNum = ep.optInt("number", 0)
            if (sNum > savedSeasons) true
            else if (savedPerSeason.isNotEmpty()) {
                val prevCap = savedPerSeason.getOrElse(sNum - 1) { 0 }
                eNum > prevCap
            } else false
        }.map { ep ->
            val sNum = ep.optInt("season", 1)
            val eNum = ep.optInt("number", 1)
            val rawName = ep.optString("name", "").trim()
            val rawSummary = ep.optString("summary", "").trim()
            val rawAirdate = ep.optString("airdate", "").trim()
            val runtime = if (ep.has("runtime") && !ep.isNull("runtime")) ep.optInt("runtime") else null
            SeriesEpisode(
                season = sNum,
                episode = eNum,
                title = rawName.ifBlank { "Episodio $eNum" },
                synopsis = rawSummary.takeIf { it.isNotBlank() }?.let { stripHtml(it) },
                runtimeMinutes = runtime?.takeIf { it > 0 },
                airDate = rawAirdate.ifBlank { null }
            )
        }.toMutableList()

        var latestEpTitle: String? = latestEp.optString("name", "").trim().ifBlank { null }
        var latestEpSynopsis: String? = latestEp.optString("summary", "").trim()
            .takeIf { it.isNotBlank() }
            ?.let { stripHtml(it) }

        val textsToTranslate = mutableListOf<String>()
        val targets = mutableListOf<Pair<String, Int>>()

        if (!latestEpTitle.isNullOrBlank() &&
            !Regex("^episodio\\s+\\d+$", RegexOption.IGNORE_CASE).matches(latestEpTitle) &&
            !WikipediaAndTranslator.isProbablyItalian(latestEpTitle) &&
            latestEpTitle.trim().split(Regex("\\s+")).size >= 2
        ) {
            textsToTranslate.add(latestEpTitle)
            targets.add("latestTitle" to -1)
        }
        if (!latestEpSynopsis.isNullOrBlank() && !WikipediaAndTranslator.isProbablyItalian(latestEpSynopsis)) {
            textsToTranslate.add(latestEpSynopsis)
            targets.add("latestSyn" to -1)
        }

        newEpisodes.take(18).forEachIndexed { idx, ep ->
            val syn = ep.synopsis
            if (!syn.isNullOrBlank() && !WikipediaAndTranslator.isProbablyItalian(syn)) {
                textsToTranslate.add(syn)
                targets.add("epSyn" to idx)
            }
            if (ep.title.isNotBlank() &&
                !Regex("^episodio\\s+\\d+$", RegexOption.IGNORE_CASE).matches(ep.title) &&
                !WikipediaAndTranslator.isProbablyItalian(ep.title) &&
                ep.title.trim().split(Regex("\\s+")).size >= 2
            ) {
                textsToTranslate.add(ep.title)
                targets.add("epTitle" to idx)
            }
        }

        if (textsToTranslate.isNotEmpty()) {
            val translated = WikipediaAndTranslator.translateManyToItalian(textsToTranslate)
            targets.forEachIndexed { i, (kind, idx) ->
                val value = translated.getOrNull(i)?.takeIf { it.isNotBlank() } ?: return@forEachIndexed
                when (kind) {
                    "latestTitle" -> latestEpTitle = value
                    "latestSyn" -> latestEpSynopsis = value
                    "epSyn" -> if (idx in newEpisodes.indices) {
                        newEpisodes[idx] = newEpisodes[idx].copy(synopsis = value)
                    }
                    "epTitle" -> if (idx in newEpisodes.indices) {
                        newEpisodes[idx] = newEpisodes[idx].copy(title = value)
                    }
                }
            }
        }

        val latestAirDate = latestEp.optString("airdate", "").trim().ifBlank { null }

        return SeriesReleaseAlert(
            seriesId = series.id,
            seriesTitle = series.title,
            posterUrl = series.posterUrl,
            platform = series.platform,
            currentStatus = series.status,
            currentSeason = series.currentSeason.coerceAtLeast(1),
            currentEpisode = series.currentEpisode.coerceAtLeast(1),
            savedSeasons = savedSeasons,
            savedEpisodesCount = savedEpisodesCount,
            latestAiredSeason = latestAiredSeason,
            updatedPerSeason = updatedPerSeason,
            updatedTotalSeasons = latestAiredSeason,
            updatedTotalEpisodes = updatedTotalEpisodes,
            newSeasonsCount = newSeasonsCount,
            newEpisodesCount = newEpisodesCount,
            latestEpisodeSeason = latestEp.optInt("season", 1),
            latestEpisodeNumber = latestEp.optInt("number", 1),
            latestEpisodeTitle = latestEpTitle,
            latestEpisodeSynopsis = latestEpSynopsis,
            latestEpisodeAirDate = latestAirDate,
            newEpisodes = newEpisodes,
            signature = signature
        )
    }

    suspend fun checkSeriesUpdatesOnStartup(
        seriesList: List<TVSeries>,
        dismissedMap: Map<String, String> = emptyMap(),
        respectDismissed: Boolean = true
    ): List<SeriesReleaseAlert> = withContext(Dispatchers.IO) {
        val candidates = seriesList.filter { it.status != SeriesStatus.DROPPED.id }
        if (candidates.isEmpty()) return@withContext emptyList()

        val todayStr = LocalDate.now().toString()
        val alerts = mutableListOf<SeriesReleaseAlert>()

        for (chunk in candidates.chunked(3)) {
            val chunkResults = coroutineScope {
                chunk.map { s ->
                    async {
                        try {
                            checkSingleSeriesRelease(s, todayStr, dismissedMap, respectDismissed)
                        } catch (_: Exception) {
                            null
                        }
                    }
                }.awaitAll()
            }
            chunkResults.forEach { res ->
                if (res != null) alerts.add(res)
            }
        }

        alerts.sortedWith(
            compareByDescending<SeriesReleaseAlert> { it.newSeasonsCount }
                .thenByDescending { it.newEpisodesCount }
        )
    }
}
