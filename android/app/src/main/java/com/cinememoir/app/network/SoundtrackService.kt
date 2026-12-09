package com.cinememoir.app.network

import com.google.gson.JsonParser
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.util.concurrent.ConcurrentHashMap

data class SoundtrackTrack(
    val trackId: String,
    val trackName: String,
    val artistName: String,
    val collectionName: String,
    val previewUrl: String,
    val artworkUrl: String,
    val trackViewUrl: String? = null,
    val durationMillis: Long? = null
)

data class YouTubeEmbedCheck(
    val ok: Boolean,
    val title: String? = null,
    val authorName: String? = null,
    val thumbnailUrl: String? = null
)

object SoundtrackService {
    private val soundtrackCache = ConcurrentHashMap<String, List<SoundtrackTrack>>()

    private val SOUNDTRACK_HINTS = mapOf(
        // Movies
        "oppenheimer" to "Oppenheimer Ludwig Goransson",
        "nuovo cinema paradiso" to "Nuovo Cinema Paradiso Ennio Morricone",
        "blade runner 2049" to "Blade Runner 2049 Hans Zimmer",
        "parasite" to "Parasite Jung Jaeil",
        "gisaengchung" to "Parasite Jung Jaeil",
        "la la land" to "La La Land Justin Hurwitz",
        "la citta incantata" to "Spirited Away Joe Hisaishi",
        "spirited away" to "Spirited Away Joe Hisaishi",
        "dune parte due" to "Dune Part Two Hans Zimmer",
        "dune part two" to "Dune Part Two Hans Zimmer",
        "il padrino" to "The Godfather Love Theme Nino Rota",
        "the godfather" to "The Godfather Love Theme Nino Rota",
        "pulp fiction" to "Pulp Fiction Misirlou Dick Dale",
        "2001 odissea nello spazio" to "Also Sprach Zarathustra 2001",
        "2001 a space odyssey" to "Also Sprach Zarathustra 2001",
        "interstellar" to "Interstellar Cornfield Chase Hans Zimmer",
        "la grande bellezza" to "La Grande Bellezza soundtrack",
        "fight club" to "Where Is My Mind Pixies",
        "c era una volta il west" to "Once Upon a Time in the West Ennio Morricone",
        "once upon a time in the west" to "Once Upon a Time in the West Ennio Morricone",
        "inception" to "Inception Time Hans Zimmer",
        "blade runner" to "Blade Runner Vangelis",
        "il buono il brutto il cattivo" to "The Good the Bad and the Ugly Ennio Morricone",
        "la vita e bella" to "La Vita e Bella Nicola Piovani",
        "taxi driver" to "Taxi Driver Bernard Herrmann",
        "8 1 2" to "8 1/2 Nino Rota",
        "8 e mezzo" to "8 1/2 Nino Rota",
        "whiplash" to "Whiplash Caravan Justin Hurwitz",
        "il cavaliere oscuro" to "The Dark Knight Hans Zimmer",
        "the dark knight" to "The Dark Knight Hans Zimmer",
        "apocalypse now" to "The End The Doors",
        "il gladiatore" to "Gladiator Now We Are Free Hans Zimmer",
        "gladiator" to "Gladiator Now We Are Free Hans Zimmer",
        "titanic" to "My Heart Will Go On James Horner",
        "matrix" to "The Matrix Don Davis Clubbed to Death",
        "c era una volta in america" to "Once Upon a Time in America Ennio Morricone",
        "ladri di biciclette" to "Ladri di biciclette Alessandro Cicognini",
        "amarcord" to "Amarcord Nino Rota",
        "shining" to "The Shining Wendy Carlos",
        "forrest gump" to "Forrest Gump Alan Silvestri",
        "bastardi senza gloria" to "Inglourious Basterds Ennio Morricone",
        "django unchained" to "Django Unchained Luis Bacalov",
        "il favoloso mondo di amelie" to "Amelie Yann Tiersen",
        "the truman show" to "Truman Sleeps Philip Glass",
        "suspiria" to "Suspiria Goblin",
        "profondo rosso" to "Profondo Rosso Goblin",
        "challengers" to "Challengers Trent Reznor Atticus Ross",
        "povere creature" to "Poor Things Jerskin Fendrix",

        // TV Series (Sigle & Colonne Sonore)
        "breaking bad reazioni collaterali" to "Breaking Bad Main Title Theme Dave Porter",
        "breaking bad" to "Breaking Bad Main Title Theme Dave Porter",
        "scissione severance" to "Severance Theodore Shapiro",
        "severance" to "Severance Theodore Shapiro",
        "boris" to "Gli occhi del cuore Elio e le Storie Tese",
        "the bear" to "Strange Currencies R.E.M.",
        "stranger things" to "Stranger Things Kyle Dixon Michael Stein",
        "succession" to "Succession Main Title Theme Nicholas Britell",
        "gomorra la serie" to "Doomed To Live Mokadelic",
        "gomorra" to "Doomed To Live Mokadelic",
        "better call saul" to "Better Call Saul Little Barrie",
        "dark" to "Goodbye Apparat Dark",
        "peaky blinders" to "Red Right Hand Nick Cave",
        "il trono di spade game of thrones" to "Game of Thrones Ramin Djawadi",
        "game of thrones" to "Game of Thrones Ramin Djawadi",
        "twin peaks" to "Twin Peaks Theme Angelo Badalamenti",
        "the last of us" to "The Last of Us Gustavo Santaolalla",
        "house of the dragon" to "House of the Dragon Ramin Djawadi",
        "the white lotus" to "The White Lotus Cristobal Tapia de Veer",
        "chernobyl" to "Chernobyl Hildur Gudnadottir",
        "true detective" to "Far From Any Road The Handsome Family",
        "narcos" to "Tuyo Rodrigo Amarante",
        "mad" to "Mad Men A Beautiful Mine",
        "mr robot" to "Mr Robot Mac Quayle"
    )

    private val YT_PATTERNS = listOf(
        Regex("(?:youtube\\.com/watch\\?(?:[^&]*&)*v=|youtu\\.be/|youtube\\.com/shorts/|youtube\\.com/live/)([a-zA-Z0-9_-]{11})"),
        Regex("youtube(?:-nocookie)?\\.com/embed/([a-zA-Z0-9_-]{11})")
    )

    fun extractYouTubeId(url: String?): String? {
        if (url.isNullOrBlank()) return null
        val trimmed = url.trim()
        for (regex in YT_PATTERNS) {
            val m = regex.find(trimmed)
            if (m != null && m.groupValues.size > 1) {
                return m.groupValues[1]
            }
        }
        return null
    }

    fun getYouTubeWatchUrl(urlOrId: String?, fallbackTitle: String? = null): String {
        val id = extractYouTubeId(urlOrId)
        if (!id.isNullOrBlank()) {
            return "https://www.youtube.com/watch?v=$id"
        }
        if (!urlOrId.isNullOrBlank() && urlOrId.contains("youtube", ignoreCase = true)) {
            return urlOrId.trim()
        }
        val q = if (!fallbackTitle.isNullOrBlank()) "$fallbackTitle trailer ufficiale" else "cinema trailer"
        return "https://www.youtube.com/results?search_query=${URLEncoder.encode(q, "UTF-8")}"
    }

    fun isDirectVideoUrl(url: String?): Boolean {
        if (url.isNullOrBlank()) return false
        val lower = url.lowercase().substringBefore('?')
        return lower.endsWith(".mp4") ||
            lower.endsWith(".webm") ||
            lower.endsWith(".mov") ||
            lower.endsWith(".ogg") ||
            lower.endsWith(".m4v")
    }

    fun isImdbHtmlPageUrl(url: String?): Boolean {
        if (url.isNullOrBlank()) return false
        val lower = url.lowercase()
        return lower.contains("imdb.com/") && !lower.contains("imdb.com/videoembed/")
    }

    suspend fun checkYouTubeEmbeddable(videoId: String): YouTubeEmbedCheck = withContext(Dispatchers.IO) {
        try {
            val watchUrl = URLEncoder.encode("https://www.youtube.com/watch?v=$videoId", "UTF-8")
            val conn = (URL("https://www.youtube.com/oembed?url=$watchUrl&format=json").openConnection() as HttpURLConnection).apply {
                connectTimeout = 5000
                readTimeout = 5000
                setRequestProperty("User-Agent", "CineMemoir/1.0")
            }
            val code = conn.responseCode
            if (code !in 200..299) {
                conn.disconnect()
                return@withContext YouTubeEmbedCheck(ok = false)
            }
            val body = conn.inputStream.bufferedReader().use { it.readText() }
            conn.disconnect()
            val obj = JsonParser.parseString(body).asJsonObject
            YouTubeEmbedCheck(
                ok = true,
                title = obj.get("title")?.asString,
                authorName = obj.get("author_name")?.asString,
                thumbnailUrl = obj.get("thumbnail_url")?.asString ?: "https://i.ytimg.com/vi/$videoId/hqdefault.jpg"
            )
        } catch (_: Exception) {
            YouTubeEmbedCheck(
                ok = true,
                thumbnailUrl = "https://i.ytimg.com/vi/$videoId/hqdefault.jpg"
            )
        }
    }

    suspend fun searchSoundtracks(
        title: String,
        originalTitle: String? = null,
        isSeries: Boolean = false,
        customQuery: String? = null
    ): List<SoundtrackTrack> = withContext(Dispatchers.IO) {
        val cleanTitle = title.trim()
        val cleanOrig = originalTitle?.trim()?.takeIf { it.isNotEmpty() }
        val baseTitle = cleanOrig ?: cleanTitle

        if (!customQuery.isNullOrBlank()) {
            val raw = queryItunesSongs(customQuery.trim(), 12)
            return@withContext raw.take(8)
        }

        val cacheKey = "${if (isSeries) "tv" else "mv"}:${MovieSearchService.normalizeItalian(baseTitle)}"
        soundtrackCache[cacheKey]?.let { return@withContext it }

        val normLoc = MovieSearchService.normalizeItalian(cleanTitle)
            .replace(Regex("\\(.*?\\)"), " ")
            .replace(Regex("\\s+"), " ")
            .trim()
        val normOrig = if (cleanOrig != null) {
            MovieSearchService.normalizeItalian(cleanOrig)
                .replace(Regex("\\(.*?\\)"), " ")
                .replace(Regex("\\s+"), " ")
                .trim()
        } else ""

        val hintQuery = SOUNDTRACK_HINTS[normOrig]
            ?: SOUNDTRACK_HINTS[normLoc]
            ?: normOrig.split(" ").firstOrNull()?.let { SOUNDTRACK_HINTS[it] }

        val searchTerms = if (hintQuery != null) {
            listOf(hintQuery)
        } else if (isSeries) {
            listOf("$baseTitle main title theme", "$baseTitle television soundtrack")
        } else {
            listOf("$baseTitle original motion picture soundtrack", "$baseTitle soundtrack theme")
        }

        val allRaw = mutableListOf<SoundtrackTrack>()
        for (term in searchTerms) {
            val found = queryItunesSongs(term, 10)
            allRaw.addAll(found)
            if (hintQuery != null && found.size >= 3) break
        }

        val targetTokens = "$normLoc $normOrig".split(" ")
            .filter { it.length >= 3 && it !in setOf("the", "and", "una", "del", "della", "serie") }
            .distinct()

        val seenIds = mutableSetOf<String>()
        val scored = mutableListOf<Pair<SoundtrackTrack, Int>>()

        for (track in allRaw) {
            if (!seenIds.add(track.trackId)) continue
            val hay = MovieSearchService.normalizeItalian("${track.trackName} ${track.artistName} ${track.collectionName}")
            var score = 0
            if (hintQuery != null) {
                score += 5
                for (ht in MovieSearchService.normalizeItalian(hintQuery).split(" ")) {
                    if (ht.length >= 3 && hay.contains(ht)) score += 4
                }
            } else {
                var matchedTokens = 0
                for (tok in targetTokens) {
                    if (hay.contains(tok)) matchedTokens++
                }
                if (targetTokens.isNotEmpty() && matchedTokens == 0) continue
                score += matchedTokens * 8
                if (hay.contains("soundtrack") || hay.contains("motion picture") || hay.contains("score")) score += 6
                if (hay.contains("main title") || hay.contains("theme")) score += 6
                if (!normOrig.contains("masha") && hay.contains("masha")) score -= 30
            }
            if (score >= 0) {
                scored.add(track to score)
            }
        }

        val results = scored.sortedByDescending { it.second }.take(8).map { it.first }
        if (results.isNotEmpty()) {
            soundtrackCache[cacheKey] = results
        }
        results
    }

    private fun queryItunesSongs(term: String, limit: Int): List<SoundtrackTrack> {
        return try {
            val encodedTerm = URLEncoder.encode(term, "UTF-8")
            val url = "https://itunes.apple.com/search?term=$encodedTerm&media=music&entity=song&limit=$limit&country=it"
            val conn = (URL(url).openConnection() as HttpURLConnection).apply {
                connectTimeout = 7000
                readTimeout = 7000
                setRequestProperty("User-Agent", "CineMemoir/1.0")
            }
            if (conn.responseCode !in 200..299) {
                conn.disconnect()
                return emptyList()
            }
            val body = conn.inputStream.bufferedReader().use { it.readText() }
            conn.disconnect()
            val root = JsonParser.parseString(body).asJsonObject
            val arr = root.getAsJsonArray("results") ?: return emptyList()
            val out = mutableListOf<SoundtrackTrack>()
            for (el in arr) {
                if (!el.isJsonObject) continue
                val obj = el.asJsonObject
                val previewUrl = obj.get("previewUrl")?.takeIf { !it.isJsonNull }?.asString?.trim()
                val trackName = obj.get("trackName")?.takeIf { !it.isJsonNull }?.asString?.trim()
                if (previewUrl.isNullOrBlank() || trackName.isNullOrBlank()) continue
                val artistName = obj.get("artistName")?.takeIf { !it.isJsonNull }?.asString ?: "Artista sconosciuto"
                val collectionName = obj.get("collectionName")?.takeIf { !it.isJsonNull }?.asString ?: "Colonna Sonora"
                val trackId = obj.get("trackId")?.takeIf { !it.isJsonNull }?.asString ?: "$trackName-$artistName"
                val rawArt = obj.get("artworkUrl100")?.takeIf { !it.isJsonNull }?.asString
                    ?: obj.get("artworkUrl60")?.takeIf { !it.isJsonNull }?.asString
                    ?: ""
                val highResArt = rawArt.replace("100x100bb", "300x300bb").replace("60x60bb", "300x300bb")
                val trackViewUrl = obj.get("trackViewUrl")?.takeIf { !it.isJsonNull }?.asString
                val durationMillis = obj.get("trackTimeMillis")?.takeIf { !it.isJsonNull }?.asLong
                out.add(
                    SoundtrackTrack(
                        trackId = trackId,
                        trackName = trackName,
                        artistName = artistName,
                        collectionName = collectionName,
                        previewUrl = previewUrl,
                        artworkUrl = highResArt,
                        trackViewUrl = trackViewUrl,
                        durationMillis = durationMillis
                    )
                )
            }
            out
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun getSpotifySearchUrl(title: String, isSeries: Boolean = false): String {
        val q = if (isSeries) "$title soundtrack theme" else "$title soundtrack"
        return "https://open.spotify.com/search/${URLEncoder.encode(q, "UTF-8")}"
    }

    fun getYouTubeMusicSearchUrl(title: String, isSeries: Boolean = false): String {
        val q = if (isSeries) "$title sigla colonna sonora" else "$title colonna sonora soundtrack"
        return "https://music.youtube.com/search?q=${URLEncoder.encode(q, "UTF-8")}"
    }
}
