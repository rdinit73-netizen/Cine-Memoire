package com.cinememoir.app.network

import com.cinememoir.app.data.DEFAULT_MOVIES
import com.cinememoir.app.data.DEFAULT_SERIES
import com.cinememoir.app.model.MovieSearchResult
import com.cinememoir.app.model.PosterOption
import com.cinememoir.app.model.SeriesEpisode
import com.cinememoir.app.model.SeriesSearchResult
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.text.Normalizer
import java.util.Calendar

object MovieSearchService {

    fun normalizeItalian(text: String): String {
        val nfd = Normalizer.normalize(text.lowercase(), Normalizer.Form.NFD)
        return nfd
            .replace(Regex("[\\u0300-\\u036f]"), "")
            .replace(Regex("['’`\\-]"), " ")
            .replace(Regex("\\s+"), " ")
            .trim()
    }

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

    private fun mapGenreToItalian(raw: String): String {
        val g = raw.lowercase()
        return when {
            g.contains("sci-fi") || g.contains("science") || g.contains("fantascienza") -> "Fantascienza"
            g.contains("drama") || g.contains("dramm") -> "Drammatico"
            g.contains("comedy") || g.contains("commed") -> "Commedia"
            g.contains("thriller") || g.contains("suspense") -> "Thriller"
            g.contains("crime") || g.contains("poliz") || g.contains("giallo") -> "Crime"
            g.contains("action") || g.contains("azion") -> "Azione"
            g.contains("adventure") || g.contains("avventur") -> "Avventura"
            g.contains("animat") || g.contains("anime") || g.contains("animaz") -> "Animazione"
            g.contains("horror") -> "Horror"
            g.contains("romanc") || g.contains("romantic") -> "Romantico"
            g.contains("biograph") || g.contains("biograf") -> "Biografico"
            g.contains("histor") || g.contains("storic") -> "Storico"
            g.contains("music") -> "Musicale"
            g.contains("doc") -> "Documentario"
            g.contains("western") -> "Western"
            g.contains("mystery") || g.contains("mistero") -> "Mistero"
            g.contains("fantasy") || g.contains("fantast") -> "Fantasy"
            g.contains("war") || g.contains("guerra") -> "Guerra"
            else -> raw.trim().ifBlank { "Drammatico" }
        }
    }

    private fun mapNetworkToLocation(networkName: String?): String {
        val n = (networkName ?: "").lowercase()
        return when {
            n.contains("netflix") -> "Netflix"
            n.contains("disney") -> "Disney+"
            n.contains("amazon") || n.contains("prime") -> "Prime Video"
            n.contains("apple") -> "Apple TV+"
            n.contains("mubi") -> "MUBI"
            n.isNotBlank() -> "TV"
            else -> "Netflix"
        }
    }

    private fun mapCountryToItalian(country: String?): String? {
        val c = country?.trim()?.ifBlank { null } ?: return null
        val map = mapOf(
            "united states" to "USA",
            "united states of america" to "USA",
            "usa" to "USA",
            "us" to "USA",
            "united kingdom" to "Regno Unito",
            "uk" to "Regno Unito",
            "great britain" to "Regno Unito",
            "italy" to "Italia",
            "italia" to "Italia",
            "ita" to "Italia",
            "france" to "Francia",
            "germany" to "Germania",
            "spain" to "Spagna",
            "japan" to "Giappone",
            "south korea" to "Corea del Sud",
            "korea, republic of" to "Corea del Sud",
            "canada" to "Canada",
            "australia" to "Australia",
            "ireland" to "Irlanda",
            "sweden" to "Svezia",
            "denmark" to "Danimarca",
            "norway" to "Norvegia",
            "belgium" to "Belgio",
            "netherlands" to "Paesi Bassi",
            "mexico" to "Messico",
            "brazil" to "Brasile",
            "argentina" to "Argentina",
            "india" to "India",
            "china" to "Cina",
            "new zealand" to "Nuova Zelanda"
        )
        return map[c.lowercase()] ?: c
    }

    fun isSyntheticCastNote(text: String?): Boolean {
        if (text.isNullOrBlank()) return false
        val t = text.trim().lowercase()
        return t.startsWith("cast imdb:") ||
            t.startsWith("cast principale imdb:") ||
            t.startsWith("scheda, trailer e scene recuperati da imdb") ||
            t.startsWith("serie tv recuperata da imdb")
    }

    private fun detectCountryFromItalianText(text: String): String? {
        val lower = text.lowercase()
        val countries = listOf(
            "statunitense" to "USA",
            "italiano" to "Italia",
            "italiana" to "Italia",
            "britannico" to "Regno Unito",
            "inglese" to "Regno Unito",
            "francese" to "Francia",
            "tedesco" to "Germania",
            "tedesca" to "Germania",
            "giapponese" to "Giappone",
            "sudcoreano" to "Corea del Sud",
            "spagnolo" to "Spagna",
            "canadese" to "Canada",
            "australiano" to "Australia"
        )
        for ((kw, label) in countries) {
            if (lower.contains(kw)) return label
        }
        return null
    }

    private fun httpGet(urlStr: String, timeoutMs: Int = 5500): String? {
        return try {
            val conn = URL(urlStr).openConnection() as HttpURLConnection
            conn.requestMethod = "GET"
            conn.connectTimeout = timeoutMs
            conn.readTimeout = timeoutMs
            conn.setRequestProperty("User-Agent", "CineMemoir/1.0")
            if (conn.responseCode == 200) {
                conn.inputStream.bufferedReader().use { it.readText() }
            } else null
        } catch (e: Exception) {
            null
        }
    }

    suspend fun searchMoviesUnified(query: String): List<MovieSearchResult> = withContext(Dispatchers.IO) {
        val clean = query.trim()
        if (clean.length < 2) return@withContext emptyList()

        val normQuery = normalizeItalian(clean)
        val localMatches = DEFAULT_MOVIES.filter {
            normalizeItalian(it.title).contains(normQuery) ||
                normalizeItalian(it.originalTitle ?: "").contains(normQuery) ||
                normalizeItalian(it.director).contains(normQuery) ||
                normalizeItalian(it.cast ?: "").contains(normQuery)
        }.map {
            MovieSearchResult(
                title = it.title,
                originalTitle = it.originalTitle,
                director = it.director,
                cast = it.cast,
                country = it.country,
                year = it.year,
                durationMinutes = it.durationMinutes,
                genres = it.genres,
                posterUrl = it.posterUrl,
                plotSummary = it.synopsis ?: it.review,
                synopsis = it.synopsis,
                imdbRating = it.imdbRating,
                favoriteQuote = it.favoriteQuote,
                favoriteScene = it.favoriteScene,
                sceneClipUrl = it.sceneClipUrl,
                sceneTitle = it.sceneTitle,
                imdbId = it.imdbId,
                imdbUrl = it.imdbUrl,
                source = "catalogo"
            )
        }

        coroutineScope {
            val itunesDef = async { searchItunesMoviesIT(clean) }
            val wikiDef = async { searchWikipediaMovieIT(clean) }
            val imdbDef = async { searchImdbMovies(clean) }

            val combined = localMatches.toMutableList()

            fun mergeOrAdd(incoming: MovieSearchResult) {
                val idx = combined.indexOfFirst {
                    if (!it.imdbId.isNullOrBlank() && it.imdbId == incoming.imdbId) return@indexOfFirst true
                    val yearsCompatible = it.year == 0 || incoming.year == 0 || kotlin.math.abs(it.year - incoming.year) <= 2
                    if (!yearsCompatible) return@indexOfFirst false
                    normalizeItalian(it.title) == normalizeItalian(incoming.title) ||
                        normalizeItalian(it.originalTitle ?: "") == normalizeItalian(incoming.title) ||
                        (!incoming.originalTitle.isNullOrBlank() && normalizeItalian(it.title) == normalizeItalian(incoming.originalTitle))
                }
                if (idx != -1) {
                    val existing = combined[idx]
                    combined[idx] = existing.copy(
                        director = if (existing.director.contains("Wikipedia") || existing.director.contains("IMDb")) incoming.director else existing.director,
                        cast = existing.cast ?: incoming.cast,
                        country = existing.country ?: incoming.country,
                        synopsis = existing.synopsis ?: incoming.synopsis,
                        plotSummary = existing.plotSummary ?: incoming.plotSummary,
                        durationMinutes = if (existing.durationMinutes <= 0) incoming.durationMinutes else existing.durationMinutes,
                        posterUrl = existing.posterUrl.ifBlank { incoming.posterUrl },
                        imdbId = existing.imdbId ?: incoming.imdbId,
                        imdbUrl = existing.imdbUrl ?: incoming.imdbUrl,
                        imdbRating = existing.imdbRating ?: incoming.imdbRating,
                        sceneClipUrl = existing.sceneClipUrl ?: incoming.sceneClipUrl,
                        sceneTitle = existing.sceneTitle ?: incoming.sceneTitle
                    )
                } else {
                    combined.add(incoming)
                }
            }

            itunesDef.await().forEach { mergeOrAdd(it) }
            wikiDef.await().forEach { mergeOrAdd(it) }
            imdbDef.await().forEach { mergeOrAdd(it) }

            val toTranslateIdx = mutableListOf<Int>()
            val textsToTranslate = mutableListOf<String>()
            combined.forEachIndexed { idx, item ->
                val candidate = item.synopsis?.takeUnless { isSyntheticCastNote(it) }
                    ?: item.plotSummary?.takeUnless { isSyntheticCastNote(it) }
                if (!candidate.isNullOrBlank() && !WikipediaAndTranslator.isProbablyItalian(candidate)) {
                    toTranslateIdx.add(idx)
                    textsToTranslate.add(candidate)
                }
            }
            if (textsToTranslate.isNotEmpty()) {
                val translated = WikipediaAndTranslator.translateManyToItalian(textsToTranslate)
                toTranslateIdx.forEachIndexed { i, origIdx ->
                    val itText = translated.getOrNull(i)
                    if (!itText.isNullOrBlank()) {
                        combined[origIdx] = combined[origIdx].copy(
                            synopsis = itText,
                            plotSummary = if (itText.length > 260) itText.take(260) + "..." else itText
                        )
                    }
                }
            }

            combined
        }
    }

    data class MoviePreviewEnrichment(
        val synopsis: String? = null,
        val director: String? = null,
        val cast: String? = null,
        val country: String? = null,
        val posterUrl: String? = null,
        val durationMinutes: Int? = null
    )

    suspend fun enrichMoviePreviewIT(
        title: String,
        originalTitle: String? = null,
        year: Int? = null,
        existingSynopsis: String? = null
    ): MoviePreviewEnrichment = withContext(Dispatchers.IO) {
        try {
            var bestSynopsis = existingSynopsis?.takeUnless { isSyntheticCastNote(it) }?.trim()?.ifBlank { null }
            var director: String? = null
            var cast: String? = null
            var country: String? = null
            var posterUrl: String? = null
            var durationMinutes: Int? = null

            if (!bestSynopsis.isNullOrBlank()) {
                if (!WikipediaAndTranslator.isProbablyItalian(bestSynopsis)) {
                    bestSynopsis = WikipediaAndTranslator.translateToItalian(bestSynopsis)
                }
                return@withContext MoviePreviewEnrichment(synopsis = bestSynopsis)
            }

            val queries = listOfNotNull(title.trim().ifBlank { null }, originalTitle?.trim()?.ifBlank { null }).distinct()
            for (q in queries) {
                val wikiList = searchWikipediaMovieIT(q)
                val matched = wikiList.firstOrNull { year == null || kotlin.math.abs(it.year - year) <= 2 }
                    ?: wikiList.firstOrNull()
                if (!matched?.synopsis.isNullOrBlank() && !isSyntheticCastNote(matched?.synopsis)) {
                    bestSynopsis = matched!!.synopsis
                    if (matched.director.isNotBlank() && matched.director != "Wikipedia Italia" && matched.director != "Regista Sconosciuto") {
                        director = matched.director
                    }
                    if (!matched.cast.isNullOrBlank()) cast = matched.cast
                    if (!matched.country.isNullOrBlank()) country = matched.country
                    if (matched.posterUrl.isNotBlank()) posterUrl = matched.posterUrl
                    if (matched.durationMinutes > 0) durationMinutes = matched.durationMinutes
                    break
                }
            }

            if (bestSynopsis.isNullOrBlank() && queries.isNotEmpty()) {
                val lookupQ = originalTitle?.trim()?.ifBlank { null } ?: title.trim()
                val srQuery = if (year != null) "$lookupQ $year film" else "$lookupQ film"
                val enEnc = URLEncoder.encode(srQuery, "UTF-8")
                val enBody = httpGet("https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=$enEnc&format=json&origin=*&utf8=1&srlimit=3")
                val enPageTitle = enBody?.let {
                    JSONObject(it).optJSONObject("query")?.optJSONArray("search")?.optJSONObject(0)?.optString("title", "")?.ifBlank { null }
                }
                if (enPageTitle != null) {
                    val pageEnc = URLEncoder.encode(enPageTitle, "UTF-8")
                    val llBody = httpGet("https://en.wikipedia.org/w/api.php?action=query&titles=$pageEnc&prop=langlinks&lllang=it&format=json&origin=*")
                    val itPageTitle = llBody?.let { body ->
                        val pages = JSONObject(body).optJSONObject("query")?.optJSONObject("pages")
                        val keys = pages?.keys()
                        if (keys != null && keys.hasNext()) {
                            pages.optJSONObject(keys.next())?.optJSONArray("langlinks")?.optJSONObject(0)?.optString("*", "")?.ifBlank { null }
                        } else null
                    }
                    if (itPageTitle != null) {
                        val itTitleEnc = URLEncoder.encode(itPageTitle, "UTF-8").replace("+", "%20")
                        val itSumBody = httpGet("https://it.wikipedia.org/api/rest_v1/page/summary/$itTitleEnc")
                        if (itSumBody != null) {
                            val itSum = JSONObject(itSumBody)
                            val extract = itSum.optString("extract", "").trim()
                            if (extract.isNotBlank()) {
                                bestSynopsis = extract
                                country = country ?: detectCountryFromItalianText("$extract ${itSum.optString("description", "")}")
                            }
                        }
                    } else {
                        val enSumEnc = URLEncoder.encode(enPageTitle, "UTF-8").replace("+", "%20")
                        val enSumBody = httpGet("https://en.wikipedia.org/api/rest_v1/page/summary/$enSumEnc")
                        if (enSumBody != null) {
                            val extract = JSONObject(enSumBody).optString("extract", "").trim()
                            if (extract.isNotBlank()) {
                                bestSynopsis = if (WikipediaAndTranslator.isProbablyItalian(extract)) {
                                    extract
                                } else {
                                    WikipediaAndTranslator.translateToItalian(extract)
                                }
                            }
                        }
                    }
                }
            }

            if (!bestSynopsis.isNullOrBlank() && !WikipediaAndTranslator.isProbablyItalian(bestSynopsis)) {
                bestSynopsis = WikipediaAndTranslator.translateToItalian(bestSynopsis)
            }

            MoviePreviewEnrichment(
                synopsis = bestSynopsis,
                director = director,
                cast = cast,
                country = mapCountryToItalian(country),
                posterUrl = posterUrl,
                durationMinutes = durationMinutes
            )
        } catch (e: Exception) {
            MoviePreviewEnrichment()
        }
    }

    suspend fun searchSeriesUnified(query: String): List<SeriesSearchResult> = withContext(Dispatchers.IO) {
        val clean = query.trim()
        if (clean.length < 2) return@withContext emptyList()

        val normQuery = normalizeItalian(clean)
        val localMatches = DEFAULT_SERIES.filter {
            normalizeItalian(it.title).contains(normQuery) ||
                normalizeItalian(it.originalTitle ?: "").contains(normQuery) ||
                normalizeItalian(it.creator).contains(normQuery) ||
                normalizeItalian(it.cast ?: "").contains(normQuery)
        }.map {
            SeriesSearchResult(
                title = it.title,
                originalTitle = it.originalTitle,
                creator = it.creator,
                cast = it.cast,
                country = it.country,
                yearStart = it.yearStart,
                yearEnd = it.yearEnd,
                totalSeasons = it.totalSeasons,
                totalEpisodes = it.totalEpisodes,
                episodesInCurrentSeason = it.episodesPerSeason.firstOrNull() ?: it.episodesInCurrentSeason,
                episodesPerSeason = it.episodesPerSeason,
                episodes = it.episodes,
                runtimeMinutes = it.runtimeMinutes,
                genres = it.genres,
                posterUrl = it.posterUrl,
                platform = it.platform,
                plotSummary = it.synopsis ?: it.review,
                synopsis = it.synopsis,
                imdbRating = it.imdbRating,
                favoriteQuote = it.favoriteQuote,
                favoriteScene = it.favoriteScene,
                sceneClipUrl = it.sceneClipUrl,
                sceneTitle = it.sceneTitle,
                imdbId = it.imdbId,
                imdbUrl = it.imdbUrl,
                source = "catalogo"
            )
        }

        coroutineScope {
            val tvMazeDef = async { searchTvMazeSeries(clean) }
            val wikiDef = async { searchWikipediaSeriesIT(clean) }
            val imdbDef = async { searchImdbSeries(clean) }

            val combined = localMatches.toMutableList()

            fun mergeOrAdd(incoming: SeriesSearchResult) {
                val idx = combined.indexOfFirst {
                    if (!it.imdbId.isNullOrBlank() && it.imdbId == incoming.imdbId) return@indexOfFirst true
                    val yearsCompatible = it.yearStart == 0 || incoming.yearStart == 0 || kotlin.math.abs(it.yearStart - incoming.yearStart) <= 2
                    if (!yearsCompatible) return@indexOfFirst false
                    normalizeItalian(it.title) == normalizeItalian(incoming.title) ||
                        normalizeItalian(it.originalTitle ?: "") == normalizeItalian(incoming.title) ||
                        (!incoming.originalTitle.isNullOrBlank() && normalizeItalian(it.title) == normalizeItalian(incoming.originalTitle))
                }
                if (idx != -1) {
                    val existing = combined[idx]
                    val mergedEps = if (existing.episodesPerSeason.isEmpty()) incoming.episodesPerSeason else existing.episodesPerSeason
                    val mergedEpPlots = if (existing.episodes.isEmpty()) incoming.episodes else existing.episodes
                    combined[idx] = existing.copy(
                        episodesPerSeason = mergedEps,
                        episodes = mergedEpPlots,
                        episodesInCurrentSeason = existing.episodesInCurrentSeason ?: mergedEps.firstOrNull(),
                        totalSeasons = existing.totalSeasons ?: incoming.totalSeasons,
                        totalEpisodes = existing.totalEpisodes ?: incoming.totalEpisodes,
                        cast = existing.cast ?: incoming.cast,
                        country = existing.country ?: incoming.country,
                        synopsis = existing.synopsis ?: incoming.synopsis,
                        plotSummary = existing.plotSummary ?: incoming.plotSummary,
                        runtimeMinutes = existing.runtimeMinutes ?: incoming.runtimeMinutes,
                        imdbRating = existing.imdbRating ?: incoming.imdbRating,
                        imdbId = existing.imdbId ?: incoming.imdbId,
                        imdbUrl = existing.imdbUrl ?: incoming.imdbUrl,
                        sceneClipUrl = existing.sceneClipUrl ?: incoming.sceneClipUrl,
                        sceneTitle = existing.sceneTitle ?: incoming.sceneTitle,
                        posterUrl = existing.posterUrl.ifBlank { incoming.posterUrl }
                    )
                } else {
                    combined.add(incoming)
                }
            }

            tvMazeDef.await().forEach { mergeOrAdd(it) }
            wikiDef.await().forEach { mergeOrAdd(it) }
            imdbDef.await().forEach { mergeOrAdd(it) }

            val toTranslateIdx = mutableListOf<Int>()
            val textsToTranslate = mutableListOf<String>()
            combined.forEachIndexed { idx, item ->
                val candidate = item.synopsis?.takeUnless { isSyntheticCastNote(it) }
                    ?: item.plotSummary?.takeUnless { isSyntheticCastNote(it) }
                if (!candidate.isNullOrBlank() && !WikipediaAndTranslator.isProbablyItalian(candidate)) {
                    toTranslateIdx.add(idx)
                    textsToTranslate.add(candidate)
                }
            }
            if (textsToTranslate.isNotEmpty()) {
                val translated = WikipediaAndTranslator.translateManyToItalian(textsToTranslate)
                toTranslateIdx.forEachIndexed { i, origIdx ->
                    val itText = translated.getOrNull(i)
                    if (!itText.isNullOrBlank()) {
                        combined[origIdx] = combined[origIdx].copy(
                            synopsis = itText,
                            plotSummary = if (itText.length > 260) itText.take(260) + "..." else itText
                        )
                    }
                }
            }

            combined
        }
    }

    suspend fun searchItalianPosters(query: String): List<PosterOption> = withContext(Dispatchers.IO) {
        val clean = query.trim()
        if (clean.length < 2) return@withContext emptyList()

        val posters = mutableListOf<PosterOption>()
        val normQuery = normalizeItalian(clean)

        DEFAULT_MOVIES.filter { normalizeItalian(it.title).contains(normQuery) }.forEach {
            if (it.posterUrl.isNotBlank()) {
                posters.add(PosterOption(it.posterUrl, "movie.it", "Locandina Movie.it / Catalogo (${it.title})"))
            }
        }

        searchItunesMoviesIT(clean).forEach {
            if (it.posterUrl.isNotBlank() && posters.none { p -> p.url == it.posterUrl }) {
                posters.add(PosterOption(it.posterUrl, "itunes", "Locandina Italiana HD (${it.title})"))
            }
        }

        searchImdb(clean, isSeries = false).forEach {
            if (it.posterUrl.isNotBlank() && posters.none { p -> p.url == it.posterUrl }) {
                posters.add(PosterOption(it.posterUrl, "imdb", "Locandina Ufficiale IMDb (${it.year})"))
            }
        }

        posters
    }

    private fun searchItunesMoviesIT(query: String): List<MovieSearchResult> {
        return try {
            val encoded = URLEncoder.encode(query, "UTF-8")
            val body = httpGet("https://itunes.apple.com/search?term=$encoded&country=it&entity=movie&limit=5") ?: return emptyList()
            val arr = JSONObject(body).optJSONArray("results") ?: return emptyList()
            val results = mutableListOf<MovieSearchResult>()
            val currentYear = Calendar.getInstance().get(Calendar.YEAR)

            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                val trackName = obj.optString("trackName", "")
                if (trackName.isBlank()) continue

                val artistName = obj.optString("artistName", "Regista Sconosciuto").ifBlank { "Regista Sconosciuto" }
                val releaseDate = obj.optString("releaseDate", "")
                val year = releaseDate.take(4).toIntOrNull() ?: currentYear
                val durationMs = obj.optLong("trackTimeMillis", 0L)
                val durationMin = if (durationMs > 0) (durationMs / 60000L).toInt().coerceAtLeast(1) else 115
                val rawPoster = obj.optString("artworkUrl100", "")
                val poster = if (rawPoster.isNotBlank()) rawPoster.replace("100x100bb", "600x600bb") else ""
                val genre = mapGenreToItalian(obj.optString("primaryGenreName", "Drammatico"))
                val longDesc = obj.optString("longDescription", obj.optString("shortDescription", "")).ifBlank { null }
                val country = obj.optString("country", "").let { if (it == "ITA") "Italia" else it.ifBlank { null } }

                results.add(
                    MovieSearchResult(
                        title = trackName,
                        originalTitle = trackName,
                        director = artistName,
                        country = country,
                        year = year,
                        durationMinutes = durationMin,
                        genres = listOf(genre),
                        posterUrl = poster,
                        plotSummary = longDesc?.take(260),
                        synopsis = longDesc,
                        source = "itunes"
                    )
                )
            }
            results
        } catch (e: Exception) {
            emptyList()
        }
    }

    private fun searchWikipediaMovieIT(query: String): List<MovieSearchResult> {
        return try {
            val encoded = URLEncoder.encode("$query film", "UTF-8")
            val body = httpGet("https://it.wikipedia.org/w/api.php?action=query&list=search&srsearch=$encoded&format=json&origin=*&utf8=1&srlimit=3")
                ?: return emptyList()
            val arr = JSONObject(body).optJSONObject("query")?.optJSONArray("search") ?: return emptyList()
            val results = mutableListOf<MovieSearchResult>()
            val currentYear = Calendar.getInstance().get(Calendar.YEAR)

            for (i in 0 until arr.length().coerceAtMost(2)) {
                val item = arr.getJSONObject(i)
                val rawTitle = item.optString("title", "")
                if (rawTitle.isBlank()) continue
                val titleEnc = URLEncoder.encode(rawTitle, "UTF-8").replace("+", "%20")
                val sumBody = httpGet("https://it.wikipedia.org/api/rest_v1/page/summary/$titleEnc") ?: continue
                val sumJson = JSONObject(sumBody)
                val extract = sumJson.optString("extract", "")
                val desc = sumJson.optString("description", "").lowercase()
                if (!desc.contains("film") && !extract.lowercase().contains("è un film")) continue

                val year = Regex("\\b(19\\d{2}|20\\d{2})\\b").find(extract)?.groupValues?.get(1)?.toIntOrNull() ?: currentYear
                val directorMatch = Regex("(?:diretto da|regia di)\\s+([A-ZÀ-Ö][a-zà-ö']+(?:\\s+[A-ZÀ-Ö][a-zà-ö'\\-]+){1,3})")
                    .find(extract)?.groupValues?.get(1)?.trim() ?: "Wikipedia Italia"
                val cleanTitle = rawTitle.replace(Regex("\\s*\\(film.*?\\)\\s*", RegexOption.IGNORE_CASE), "").trim()
                val poster = sumJson.optJSONObject("originalimage")?.optString("source", "")
                    ?: sumJson.optJSONObject("thumbnail")?.optString("source", "") ?: ""

                results.add(
                    MovieSearchResult(
                        title = cleanTitle,
                        originalTitle = cleanTitle,
                        director = directorMatch,
                        country = detectCountryFromItalianText("$extract $desc"),
                        year = year,
                        durationMinutes = 115,
                        genres = listOf("Drammatico"),
                        posterUrl = poster,
                        plotSummary = extract.take(260),
                        synopsis = extract,
                        source = "wikipedia"
                    )
                )
            }
            results
        } catch (e: Exception) {
            emptyList()
        }
    }

    private fun parseTvMazeEpisodes(episodesArr: JSONArray?): List<SeriesEpisode> {
        if (episodesArr == null) return emptyList()
        val parsed = mutableListOf<SeriesEpisode>()
        for (i in 0 until episodesArr.length()) {
            val ep = episodesArr.optJSONObject(i) ?: continue
            val season = ep.optInt("season", 0)
            val number = ep.optInt("number", 0)
            if (season <= 0 || number <= 0) continue
            val epTitle = ep.optString("name", "").ifBlank { "Episodio $number" }
            val rawSummary = ep.optString("summary", "")
            val cleanSummary = if (rawSummary.isNotBlank()) stripHtml(rawSummary) else null
            val runtime = ep.optInt("runtime", 0).takeIf { it > 0 }
            val airDate = ep.optString("airdate", "").ifBlank { null }
            parsed.add(
                SeriesEpisode(
                    season = season,
                    episode = number,
                    title = epTitle,
                    synopsis = cleanSummary,
                    runtimeMinutes = runtime,
                    airDate = airDate
                )
            )
        }
        return parsed.sortedWith(compareBy<SeriesEpisode> { it.season }.thenBy { it.episode })
    }

    data class EpisodeFetchResult(
        val synopsis: String? = null,
        val episodes: List<SeriesEpisode> = emptyList(),
        val episodesPerSeason: List<Int> = emptyList(),
        val wikiCount: Int = 0,
        val translatedCount: Int = 0
    )

    suspend fun fetchSeriesEpisodePlots(
        title: String,
        imdbId: String? = null,
        originalTitle: String? = null,
        existingEpisodes: List<SeriesEpisode> = emptyList(),
        existingSynopsis: String? = null,
        yearStart: Int? = null,
        forceRefresh: Boolean = false
    ): EpisodeFetchResult = withContext(Dispatchers.IO) {
        try {
            val cleanVariants = linkedSetOf<String>().apply {
                listOfNotNull(originalTitle, title).forEach { raw ->
                    val trimmed = raw.trim()
                    val noParens = trimmed.replace(Regex("\\s*\\(.*?\\)\\s*"), " ").replace(Regex("\\s+"), " ").trim()
                    val beforeDash = noParens.split(Regex("\\s+[-–:]\\s+")).firstOrNull()?.trim()
                    val inParens = Regex("\\(([^)]+)\\)").find(trimmed)?.groupValues?.get(1)?.trim()
                    listOfNotNull(noParens, beforeDash, inParens).filter { it.length >= 2 }.forEach { add(it) }
                }
            }.toList()
            val normTargets = cleanVariants.map { normalizeItalian(it) }.toSet()

            coroutineScope {
                val wikiDef = async { WikipediaAndTranslator.fetchWikipediaSeriesEpisodesIT(title, originalTitle, yearStart) }
                val tvMazeDef = async {
                    var showJson: JSONObject? = null
                    if (!imdbId.isNullOrBlank()) {
                        val lookupBody = httpGet("https://api.tvmaze.com/lookup/shows?imdb=${URLEncoder.encode(imdbId, "UTF-8")}")
                        if (lookupBody != null) {
                            val lookupObj = JSONObject(lookupBody)
                            val id = lookupObj.optInt("id", -1)
                            if (id > 0) {
                                val fullBody = httpGet("https://api.tvmaze.com/shows/$id?embed[]=seasons&embed[]=episodes")
                                if (fullBody != null) showJson = JSONObject(fullBody)
                            }
                        }
                    }
                    val searchCandidate = cleanVariants.firstOrNull() ?: title.trim()
                    if (showJson == null && searchCandidate.isNotBlank()) {
                        val encodedTitle = URLEncoder.encode(searchCandidate, "UTF-8")
                        val listBody = httpGet("https://api.tvmaze.com/search/shows?q=$encodedTitle")
                        if (listBody != null) {
                            val arr = JSONArray(listBody)
                            var bestShowId: Int? = null
                            var bestScore = -1
                            for (i in 0 until arr.length()) {
                                val cand = arr.optJSONObject(i)?.optJSONObject("show") ?: continue
                                val cId = cand.optInt("id", -1)
                                val cName = cand.optString("name", "")
                                if (cId <= 0 || cName.isBlank()) continue
                                val normCand = normalizeItalian(cName)
                                val premieredYear = cand.optString("premiered", "").take(4).toIntOrNull()
                                if (yearStart != null && premieredYear != null && kotlin.math.abs(premieredYear - yearStart) > 2) continue

                                val exactNameMatch = normTargets.contains(normCand)
                                val closePrefix = normTargets.any { nt -> normCand == "$nt la serie" || normCand.startsWith("$nt: ") }
                                if (!exactNameMatch && !closePrefix) continue

                                var score = if (exactNameMatch) 10 else 5
                                if (yearStart != null && premieredYear != null && kotlin.math.abs(premieredYear - yearStart) <= 1) score += 10
                                if (score > bestScore) {
                                    bestScore = score
                                    bestShowId = cId
                                }
                            }
                            if (bestShowId != null) {
                                val fullBody = httpGet("https://api.tvmaze.com/shows/$bestShowId?embed[]=seasons&embed[]=episodes")
                                if (fullBody != null) showJson = JSONObject(fullBody)
                            }
                        }
                    }
                    showJson
                }

                val wikiData = wikiDef.await()
                val showJson = tvMazeDef.await()

                val embedded = showJson?.optJSONObject("_embedded")
                val tvMazeEpisodes = parseTvMazeEpisodes(embedded?.optJSONArray("episodes"))
                val tvMazePerSeason = mutableListOf<Int>()
                val seasonsArr = embedded?.optJSONArray("seasons")
                if (seasonsArr != null) {
                    for (sIdx in 0 until seasonsArr.length()) {
                        val epOrder = seasonsArr.getJSONObject(sIdx).optInt("episodeOrder", 0)
                        if (epOrder > 0) tvMazePerSeason.add(epOrder)
                    }
                }

                val mergedMap = linkedMapOf<String, SeriesEpisode>()
                fun makeKey(s: Int, e: Int) = "$s-$e"

                val maxVerifiedSeasons = maxOf(tvMazePerSeason.size, wikiData.episodesPerSeason.size)
                if (!forceRefresh) {
                    for (ep in existingEpisodes) {
                        if (maxVerifiedSeasons > 0 && ep.season > maxVerifiedSeasons) continue
                        mergedMap[makeKey(ep.season, ep.episode)] = ep
                    }
                }

                // 2. Layer TVMaze metadata (runtimeMinutes, airDate, fallback title & summary)
                for (tmEp in tvMazeEpisodes) {
                    val k = makeKey(tmEp.season, tmEp.episode)
                    val prev = mergedMap[k]
                    mergedMap[k] = if (prev == null) {
                        tmEp
                    } else {
                        prev.copy(
                            title = prev.title.ifBlank { tmEp.title },
                            synopsis = prev.synopsis ?: tmEp.synopsis,
                            runtimeMinutes = prev.runtimeMinutes ?: tmEp.runtimeMinutes,
                            airDate = prev.airDate ?: tmEp.airDate
                        )
                    }
                }

                // 3. Layer Italian Wikipedia episodes ON TOP (Italian titles & plots win)
                var wikiCount = 0
                for (wEp in wikiData.episodes) {
                    val k = makeKey(wEp.season, wEp.episode)
                    val prev = mergedMap[k]
                    if (!wEp.synopsis.isNullOrBlank()) wikiCount += 1
                    mergedMap[k] = SeriesEpisode(
                        season = wEp.season,
                        episode = wEp.episode,
                        title = wEp.title.ifBlank { prev?.title ?: "Episodio ${wEp.episode}" },
                        synopsis = wEp.synopsis ?: prev?.synopsis,
                        runtimeMinutes = prev?.runtimeMinutes ?: wEp.runtimeMinutes,
                        airDate = prev?.airDate ?: wEp.airDate
                    )
                }

                val mergedEpisodes = mergedMap.values
                    .sortedWith(compareBy<SeriesEpisode> { it.season }.thenBy { it.episode })
                    .toMutableList()

                // 4. Translate any remaining foreign-language episode synopses & titles cleanly into Italian
                val synopsisToTranslateIdx = mutableListOf<Int>()
                val synopsisTexts = mutableListOf<String>()
                val titleToTranslateIdx = mutableListOf<Int>()
                val titleTexts = mutableListOf<String>()

                mergedEpisodes.forEachIndexed { idx, ep ->
                    val syn = ep.synopsis
                    if (!syn.isNullOrBlank() && !WikipediaAndTranslator.isProbablyItalian(syn)) {
                        synopsisToTranslateIdx.add(idx)
                        synopsisTexts.add(syn)
                    }
                    if (
                        ep.title.isNotBlank() &&
                        !Regex("^episodio\\s+\\d+$", RegexOption.IGNORE_CASE).matches(ep.title.trim()) &&
                        !WikipediaAndTranslator.isProbablyItalian(ep.title) &&
                        ep.title.trim().split(Regex("\\s+")).size >= 2
                    ) {
                        titleToTranslateIdx.add(idx)
                        titleTexts.add(ep.title)
                    }
                }

                var translatedCount = 0
                if (synopsisTexts.isNotEmpty()) {
                    val translatedSynopses = WikipediaAndTranslator.translateManyToItalian(synopsisTexts)
                    synopsisToTranslateIdx.forEachIndexed { i, epIdx ->
                        val itPlot = translatedSynopses.getOrNull(i)
                        if (!itPlot.isNullOrBlank() && itPlot != mergedEpisodes[epIdx].synopsis) {
                            mergedEpisodes[epIdx] = mergedEpisodes[epIdx].copy(synopsis = itPlot)
                            translatedCount += 1
                        }
                    }
                }

                if (titleTexts.isNotEmpty()) {
                    val translatedTitles = WikipediaAndTranslator.translateManyToItalian(titleTexts)
                    titleToTranslateIdx.forEachIndexed { i, epIdx ->
                        val itTitle = translatedTitles.getOrNull(i)
                        if (!itTitle.isNullOrBlank()) {
                            mergedEpisodes[epIdx] = mergedEpisodes[epIdx].copy(title = itTitle)
                        }
                    }
                }

                // 5. Ensure main series synopsis is complete and in Italian
                val rawTvMazeSummary = showJson?.optString("summary", "") ?: ""
                val tvMazeSynopsis = if (rawTvMazeSummary.isNotBlank()) stripHtml(rawTvMazeSummary) else null
                var finalSynopsis = wikiData.synopsis
                    ?: tvMazeSynopsis
                    ?: existingSynopsis?.takeIf { it.isNotBlank() && WikipediaAndTranslator.isProbablyItalian(it) }
                    ?: existingSynopsis

                if (wikiData.synopsis == null && tvMazeSynopsis == null && finalSynopsis.isNullOrBlank() && title.isNotBlank()) {
                    finalSynopsis = searchWikipediaSeriesIT(title, yearStart).firstOrNull()?.synopsis
                }
                if (!finalSynopsis.isNullOrBlank() && !WikipediaAndTranslator.isProbablyItalian(finalSynopsis)) {
                    finalSynopsis = WikipediaAndTranslator.translateToItalian(finalSynopsis)
                }

                val episodesPerSeason = if (tvMazePerSeason.isNotEmpty()) tvMazePerSeason else wikiData.episodesPerSeason

                EpisodeFetchResult(
                    synopsis = finalSynopsis,
                    episodes = mergedEpisodes,
                    episodesPerSeason = episodesPerSeason,
                    wikiCount = wikiCount,
                    translatedCount = translatedCount
                )
            }
        } catch (e: Exception) {
            EpisodeFetchResult(episodes = existingEpisodes)
        }
    }

    private fun searchTvMazeSeries(query: String): List<SeriesSearchResult> {
        return try {
            val encoded = URLEncoder.encode(query, "UTF-8")
            val body = httpGet("https://api.tvmaze.com/search/shows?q=$encoded") ?: return emptyList()
            val arr = JSONArray(body)
            val results = mutableListOf<SeriesSearchResult>()
            val currentYear = Calendar.getInstance().get(Calendar.YEAR)

            for (i in 0 until arr.length().coerceAtMost(4)) {
                val show = arr.getJSONObject(i).optJSONObject("show") ?: continue
                val showId = show.optInt("id", -1)
                val name = show.optString("name", "")
                if (showId <= 0 || name.isBlank()) continue

                val episodesPerSeason = mutableListOf<Int>()
                val castNames = mutableListOf<String>()
                var episodePlots: List<SeriesEpisode> = emptyList()
                val detailBody = httpGet("https://api.tvmaze.com/shows/$showId?embed[]=seasons&embed[]=cast&embed[]=episodes")
                if (detailBody != null) {
                    val detailJson = JSONObject(detailBody)
                    val embedded = detailJson.optJSONObject("_embedded")
                    val seasonsArr = embedded?.optJSONArray("seasons")
                    if (seasonsArr != null) {
                        for (sIdx in 0 until seasonsArr.length()) {
                            val epOrder = seasonsArr.getJSONObject(sIdx).optInt("episodeOrder", 0)
                            if (epOrder > 0) episodesPerSeason.add(epOrder)
                        }
                    }
                    val castArr = embedded?.optJSONArray("cast")
                    if (castArr != null) {
                        for (cIdx in 0 until castArr.length().coerceAtMost(5)) {
                            val pName = castArr.getJSONObject(cIdx).optJSONObject("person")?.optString("name", "")
                            if (!pName.isNullOrBlank()) castNames.add(pName)
                        }
                    }
                    episodePlots = parseTvMazeEpisodes(embedded?.optJSONArray("episodes"))
                }

                val networkObj = show.optJSONObject("webChannel") ?: show.optJSONObject("network")
                val networkName = networkObj?.optString("name", "")?.ifBlank { null }
                val rawCountry = (show.optJSONObject("network") ?: show.optJSONObject("webChannel"))
                    ?.optJSONObject("country")?.optString("name", "")?.ifBlank { null }
                val country = mapCountryToItalian(rawCountry)
                val platform = mapNetworkToLocation(networkName)

                val genresArr = show.optJSONArray("genres")
                val genres = mutableListOf<String>()
                if (genresArr != null) {
                    for (gIdx in 0 until genresArr.length()) {
                        genres.add(mapGenreToItalian(genresArr.optString(gIdx, "")))
                    }
                }
                if (genres.isEmpty()) genres.add("Drammatico")

                val premiered = show.optString("premiered", "")
                val ended = show.optString("ended", "")
                val yearStart = premiered.take(4).toIntOrNull() ?: currentYear
                val yearEnd = ended.take(4).toIntOrNull()
                val imdbId = show.optJSONObject("externals")?.optString("imdb", "")?.ifBlank { null }
                val summaryRaw = show.optString("summary", "")
                val rawSynopsis = if (summaryRaw.isNotBlank()) stripHtml(summaryRaw) else null
                val synopsis = rawSynopsis?.let {
                    if (WikipediaAndTranslator.isProbablyItalian(it)) it else WikipediaAndTranslator.translateToItalian(it)
                }
                val imgObj = show.optJSONObject("image")
                val posterUrl = imgObj?.optString("original", "")?.ifBlank { imgObj.optString("medium", "") } ?: ""
                val runtime = show.optInt("averageRuntime", show.optInt("runtime", 0)).takeIf { it > 0 }
                val ratingAvg = show.optJSONObject("rating")?.optDouble("average", Double.NaN)?.takeIf { !it.isNaN() }

                val totalSeasons = if (episodesPerSeason.isNotEmpty()) episodesPerSeason.size else null
                val totalEpisodes = if (episodesPerSeason.isNotEmpty()) episodesPerSeason.sum() else null

                results.add(
                    SeriesSearchResult(
                        title = name,
                        originalTitle = name,
                        creator = if (networkName != null) {
                            if (country != null) "$networkName ($country)" else networkName
                        } else "Showrunner / Produzione",
                        cast = castNames.takeIf { it.isNotEmpty() }?.joinToString(", "),
                        country = country,
                        yearStart = yearStart,
                        yearEnd = yearEnd,
                        totalSeasons = totalSeasons,
                        totalEpisodes = totalEpisodes,
                        episodesInCurrentSeason = episodesPerSeason.firstOrNull(),
                        episodesPerSeason = episodesPerSeason,
                        episodes = episodePlots,
                        runtimeMinutes = runtime,
                        genres = genres,
                        posterUrl = posterUrl,
                        platform = platform,
                        plotSummary = synopsis?.take(260),
                        synopsis = synopsis,
                        imdbRating = ratingAvg,
                        imdbId = imdbId,
                        imdbUrl = imdbId?.let { "https://www.imdb.com/title/$it/" },
                        sceneClipUrl = imdbId?.let { "https://www.imdb.com/title/$it/videogallery/" },
                        sceneTitle = imdbId?.let { "Trailer & Clip Ufficiali su IMDb ($name)" },
                        source = "tvmaze"
                    )
                )
            }
            results
        } catch (e: Exception) {
            emptyList()
        }
    }

    private fun searchWikipediaSeriesIT(query: String, expectedYear: Int? = null): List<SeriesSearchResult> {
        return try {
            val clean = query.replace(Regex("\\s*\\(.*?\\)\\s*"), " ").replace(Regex("\\s+"), " ").trim()
            if (clean.length < 2) return emptyList()
            val normQuery = normalizeItalian(clean)
            val encoded = URLEncoder.encode("$clean serie televisiva", "UTF-8")
            val body = httpGet("https://it.wikipedia.org/w/api.php?action=query&list=search&srsearch=$encoded&format=json&origin=*&utf8=1&srlimit=5")
                ?: return emptyList()
            val arr = JSONObject(body).optJSONObject("query")?.optJSONArray("search") ?: return emptyList()
            val results = mutableListOf<SeriesSearchResult>()
            val currentYear = Calendar.getInstance().get(Calendar.YEAR)

            for (i in 0 until arr.length().coerceAtMost(4)) {
                val rawTitle = arr.getJSONObject(i).optString("title", "")
                if (rawTitle.isBlank()) continue
                if (Regex("^(?:Episodi d|Personaggi d|Lista d)", RegexOption.IGNORE_CASE).containsMatchIn(rawTitle)) continue

                val cleanTitle = rawTitle
                    .replace(Regex("\\s*\\((?:serie televisiva|miniserie televisiva|sitcom|serie animata|anime).*?\\)\\s*", RegexOption.IGNORE_CASE), "")
                    .replace(Regex("\\s*\\(\\d{4}\\)\\s*"), "")
                    .trim()
                val normTitle = normalizeItalian(cleanTitle)
                if (normTitle != normQuery && normTitle != "$normQuery la serie" && !normTitle.contains(normQuery) && !normQuery.contains(normTitle)) {
                    continue
                }

                val titleEnc = URLEncoder.encode(rawTitle, "UTF-8").replace("+", "%20")
                val sumBody = httpGet("https://it.wikipedia.org/api/rest_v1/page/summary/$titleEnc") ?: continue
                val sumJson = JSONObject(sumBody)
                val extract = sumJson.optString("extract", "")
                val desc = sumJson.optString("description", "").lowercase()
                if (!desc.contains("serie") && !desc.contains("miniserie") && !extract.lowercase().contains("serie televisiva")) continue

                val detectedYear = Regex("\\b(19\\d{2}|20\\d{2})\\b").find(extract)?.groupValues?.get(1)?.toIntOrNull()
                if (expectedYear != null && detectedYear != null && kotlin.math.abs(detectedYear - expectedYear) > 2) continue

                val creatorMatch = Regex("(?:ideata da|creata da|diretta da)\\s+([A-ZÀ-Ö][a-zà-ö']+(?:\\s+[A-ZÀ-Ö][a-zà-ö'\\-]+){1,3})")
                    .find(extract)?.groupValues?.get(1)?.trim() ?: "Wikipedia Italia"
                val poster = sumJson.optJSONObject("originalimage")?.optString("source", "")
                    ?: sumJson.optJSONObject("thumbnail")?.optString("source", "") ?: ""

                results.add(
                    SeriesSearchResult(
                        title = cleanTitle,
                        originalTitle = cleanTitle,
                        creator = creatorMatch,
                        country = detectCountryFromItalianText("$extract $desc"),
                        yearStart = detectedYear ?: currentYear,
                        genres = listOf("Drammatico"),
                        posterUrl = poster,
                        plotSummary = extract.take(260),
                        synopsis = extract,
                        source = "wikipedia"
                    )
                )
            }
            results
        } catch (e: Exception) {
            emptyList()
        }
    }

    private fun searchImdbMovies(query: String): List<MovieSearchResult> {
        return searchImdb(query, isSeries = false).map {
            MovieSearchResult(
                title = it.title,
                originalTitle = it.title,
                director = it.castOrCreator,
                cast = it.castOrCreator,
                year = it.year,
                durationMinutes = 120,
                genres = listOf("Cinema"),
                posterUrl = it.posterUrl,
                imdbId = it.imdbId,
                imdbUrl = "https://www.imdb.com/title/${it.imdbId}/",
                sceneClipUrl = "https://www.imdb.com/title/${it.imdbId}/videogallery/",
                sceneTitle = "Trailer & Clip Ufficiali su IMDb (${it.title})",
                plotSummary = "Scheda, trailer e scene recuperati da IMDb.com (ID: ${it.imdbId}). Cast: ${it.castOrCreator}.",
                source = "imdb"
            )
        }
    }

    private fun searchImdbSeries(query: String): List<SeriesSearchResult> {
        return searchImdb(query, isSeries = true).map {
            SeriesSearchResult(
                title = it.title,
                originalTitle = it.title,
                creator = it.castOrCreator,
                cast = it.castOrCreator,
                yearStart = it.year,
                genres = listOf("Serie TV"),
                posterUrl = it.posterUrl,
                imdbId = it.imdbId,
                imdbUrl = "https://www.imdb.com/title/${it.imdbId}/",
                sceneClipUrl = "https://www.imdb.com/title/${it.imdbId}/videogallery/",
                sceneTitle = "Trailer & Clip Ufficiali su IMDb (${it.title})",
                plotSummary = "Serie TV recuperata da IMDb.com (ID: ${it.imdbId}). Cast: ${it.castOrCreator}.",
                source = "imdb"
            )
        }
    }

    private data class ImdbRawItem(
        val imdbId: String,
        val title: String,
        val year: Int,
        val castOrCreator: String,
        val posterUrl: String
    )

    private fun searchImdb(query: String, isSeries: Boolean): List<ImdbRawItem> {
        return try {
            val encoded = URLEncoder.encode(query.lowercase(), "UTF-8")
            val body = httpGet("https://v3.sg.media-imdb.com/suggestion/x/$encoded.json") ?: return emptyList()
            val json = JSONObject(body)
            val arr = json.optJSONArray("d") ?: return emptyList()
            val results = mutableListOf<ImdbRawItem>()
            val currentYear = Calendar.getInstance().get(Calendar.YEAR)

            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                val qid = obj.optString("qid", "")
                val q = obj.optString("q", "")
                val matchesType = if (isSeries) {
                    qid == "tvSeries" || qid == "tvMiniSeries" || q == "TV series"
                } else {
                    qid == "movie" || q == "feature" || q == "TV movie"
                }
                if (!matchesType) continue

                val id = obj.optString("id", "")
                val title = obj.optString("l", "")
                val year = obj.optInt("y", currentYear)
                val cast = obj.optString("s", "Cast IMDb")
                val imgObj = obj.optJSONObject("i")
                val poster = imgObj?.optString("imageUrl", "") ?: ""

                if (id.isNotBlank() && title.isNotBlank()) {
                    results.add(ImdbRawItem(id, title, year, cast, poster))
                }
                if (results.size >= 5) break
            }
            results
        } catch (e: Exception) {
            emptyList()
        }
    }

    fun getImdbTitleUrl(imdbId: String?, title: String?): String {
        if (!imdbId.isNullOrBlank()) return "https://www.imdb.com/title/$imdbId/"
        if (!title.isNullOrBlank()) return "https://www.imdb.com/find/?q=${URLEncoder.encode(title, "UTF-8")}&s=tt"
        return "https://www.imdb.com"
    }

    fun getImdbTrailerGalleryUrl(imdbId: String?, title: String?): String {
        if (!imdbId.isNullOrBlank()) return "https://www.imdb.com/title/$imdbId/videogallery/"
        if (!title.isNullOrBlank()) return "https://www.imdb.com/find/?q=${URLEncoder.encode(title, "UTF-8")}&s=tt"
        return "https://www.imdb.com"
    }
}
