package com.cinememoir.app.network

import android.text.Html
import com.cinememoir.app.model.SeriesEpisode
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.text.Normalizer
import java.util.concurrent.CompletableFuture
import java.util.concurrent.ConcurrentHashMap

object WikipediaAndTranslator {
    private val translationCache = ConcurrentHashMap<String, String>()

    private val ITALIAN_MARKERS = listOf(
        " il ", " lo ", " la ", " gli ", " le ", " un ", " una ", " uno ", " è ", " ed ",
        " che ", " con ", " per ", " della ", " delle ", " degli ", " dello ", " dei ",
        " nella ", " nelle ", " negli ", " nello ", " nel ", " alla ", " alle ", " agli ", " al ",
        " dalla ", " dalle ", " dagli ", " dallo ", " dal ", " sulla ", " sulle ", " sugli ", " sul ",
        " questo ", " questa ", " questi ", " queste ", " sono ", " viene ", " vengono ", " essere ", " avere ",
        " mentre ", " dopo ", " prima ", " quando ", " durante ", " attraverso ", " insieme ", " intanto ",
        " stagione ", " episodio ", " puntata ", " serie ", " famiglia ", " scopre ", " scoprono ",
        " decide ", " decidono ", " cerca ", " cercano ", " trova ", " rivela ", " inizia ", " comincia ",
        " tra ", " fra ", " verso ", " contro ", " sotto ", " sopra ", " tuttavia ", " infatti ", " perché ", " poiché ",
        " ma ", " più ", " anche ", " così ", " tutto ", " tutti ", " tutte ", " suo ", " sua ", " suoi ", " sue ",
        " loro ", " stato ", " stata ", " storia ", " vita ", " uomo ", " donna ", " casa ", " città ", " mondo ",
        " tempo ", " lavoro ", " polizia ", " morte ", " guerra ", " amore ", " nuovo ", " nuova ", " grande ",
        " quindi ", " allora ", " adesso ", " ancora ", " sempre ", " nulla ", " niente ", " diventa ", " riesce "
    )

    private val FOREIGN_MARKERS = listOf(
        " the ", " and ", " with ", " from ", " that ", " this ", " when ", " while ",
        " is ", " are ", " was ", " were ", " to ", " of ", " on ", " for ", " as ", " by ",
        " he ", " she ", " it ", " at ", " an ", " out ", " up ", " off ", " over ", " back ",
        " after ", " before ", " into ", " onto ", " his ", " her ", " their ", " they ", " them ", " him ",
        " your ", " my ", " our ", " we ", " you ", " who ", " whom ", " which ", " where ", " what ", " why ", " how ",
        " have ", " has ", " had ", " will ", " would ", " could ", " should ", " can ", " may ", " not ", " but ",
        " episode ", " season ", " series ", " discovers ", " decides ", " tries ", " learns ", " gets ", " takes ",
        " makes ", " goes ", " comes ", " tells ", " asks ", " helps ", " shows ", " reveals ", " begins ", " starts ",
        " meanwhile ", " however ", " finds ", " must ", " about ", " against ", " between ", " through ", " during ",
        " und ", " der ", " die ", " das ", " mit ", " für ", " auf ", " eine ", " einen ", " wird ", " sich ",
        " les ", " des ", " dans ", " pour ", " avec ", " une ", " est ", " sont ", " mais ", " chez ",
        " las ", " los ", " para ", " sobre ", " entre ", " cuando ", " mientras ", " pero ", " también ", " después "
    )

    private val ITALIAN_ORDINALS = mapOf(
        "prima" to 1,
        "seconda" to 2,
        "terza" to 3,
        "quarta" to 4,
        "quinta" to 5,
        "sesta" to 6,
        "settima" to 7,
        "ottava" to 8,
        "nona" to 9,
        "decima" to 10,
        "undicesima" to 11,
        "dodicesima" to 12,
        "tredicesima" to 13,
        "quattordicesima" to 14,
        "quindicesima" to 15
    )

    fun isProbablyItalian(text: String?): Boolean {
        if (text.isNullOrBlank()) return true
        val trimmed = text.trim()
        if (trimmed.length < 4) return true

        val padded = " ${trimmed.lowercase().replace(Regex("[.,;:!?()\"'«»\\[\\]]"), " ")} "
        var itScore = 0
        var foreignScore = 0

        for (m in ITALIAN_MARKERS) if (padded.contains(m)) itScore++
        for (m in FOREIGN_MARKERS) if (padded.contains(m)) foreignScore++

        if (Regex("[àèéìòù]", RegexOption.IGNORE_CASE).containsMatchIn(trimmed) && foreignScore == 0) {
            itScore += 2
        }
        if (Regex("\\b(?:dell|all|nell|sull|dall|quest|quell|l|c|un)['’]", RegexOption.IGNORE_CASE).containsMatchIn(trimmed)) {
            itScore += 2
        }

        if (foreignScore == 0 && itScore > 0) return true
        if (foreignScore >= 2 && itScore < foreignScore) return false
        if (foreignScore >= 1 && itScore == 0) return false
        if (itScore == 0 && trimmed.length > 10) return false
        return itScore >= foreignScore
    }

    private fun detectSourceLanguage(text: String): String {
        val padded = " ${text.lowercase()} "
        return when {
            Regex("( und | der | die | das | mit | für | auf | über | ein | eine | sich )").containsMatchIn(padded) ||
                Regex("[äöüß]").containsMatchIn(padded) -> "de"
            Regex("( les | des | dans | pour | avec | une | est | sont | qui | mais | chez )").containsMatchIn(padded) ||
                Regex("[êîôûç]").containsMatchIn(padded) -> "fr"
            Regex("( los | las | para | sobre | entre | cuando | mientras | pero | también | después )").containsMatchIn(padded) ||
                Regex("[ñ¿¡]").containsMatchIn(padded) -> "es"
            else -> "en"
        }
    }

    private fun httpGet(urlStr: String, timeoutMs: Int = 7000): String? {
        return try {
            val conn = URL(urlStr).openConnection() as HttpURLConnection
            conn.requestMethod = "GET"
            conn.connectTimeout = timeoutMs
            conn.readTimeout = timeoutMs
            conn.setRequestProperty("User-Agent", "CineMemoir/1.0 (https://cinememoir.local)")
            if (conn.responseCode == 200) {
                conn.inputStream.bufferedReader().use { it.readText() }
            } else null
        } catch (e: Exception) {
            null
        }
    }

    private fun httpPostJson(urlStr: String, jsonBody: String, timeoutMs: Int = 9000): String? {
        return try {
            val conn = URL(urlStr).openConnection() as HttpURLConnection
            conn.requestMethod = "POST"
            conn.connectTimeout = timeoutMs
            conn.readTimeout = timeoutMs
            conn.doOutput = true
            conn.setRequestProperty("User-Agent", "CineMemoir/1.0 (https://cinememoir.local)")
            conn.setRequestProperty("Content-Type", "application/json; charset=UTF-8")
            conn.outputStream.use { os ->
                os.write(jsonBody.toByteArray(Charsets.UTF_8))
            }
            if (conn.responseCode == 200) {
                conn.inputStream.bufferedReader().use { it.readText() }
            } else null
        } catch (e: Exception) {
            null
        }
    }

    private fun cleanHtmlText(html: String): String {
        val decoded = try {
            Html.fromHtml(html, Html.FROM_HTML_MODE_LEGACY).toString()
        } catch (e: Exception) {
            html.replace(Regex("<[^>]*>"), " ")
        }
        return decoded
            .replace(Regex("\\[\\d+\\]"), "")
            .replace(Regex("\\[(?:senza fonte|chiarire|modifica(?: wikitesto)?)\\]", RegexOption.IGNORE_CASE), "")
            .replace(Regex("\\s+"), " ")
            .trim()
    }

    private fun escapeHtml(text: String): String {
        return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    }

    private fun translateBatchViaWikimedia(texts: List<String>, sourceLang: String): List<String>? {
        if (texts.isEmpty()) return emptyList()
        return try {
            val htmlPayload = "<div>" + texts.mapIndexed { idx, t -> "<p data-i=\"$idx\">${escapeHtml(t)}</p>" }.joinToString("") + "</div>"
            val payload = JSONObject().put("html", htmlPayload).toString()
            val body = httpPostJson("https://cxserver.wikimedia.org/v2/translate/$sourceLang/it/MinT", payload)
                ?: return null
            val contents = JSONObject(body).optString("contents", "")
            if (contents.isBlank()) return null

            val indexedRegex = Regex("<p[^>]*data-i=\"(\\d+)\"[^>]*>([\\s\\S]*?)</p>", RegexOption.IGNORE_CASE)
            val byIdx = mutableMapOf<Int, String>()
            indexedRegex.findAll(contents).forEach { m ->
                val idx = m.groupValues[1].toIntOrNull()
                val textOut = cleanHtmlText(m.groupValues[2])
                if (idx != null && textOut.isNotBlank()) byIdx[idx] = textOut
            }
            if (byIdx.size == texts.size) {
                return texts.mapIndexed { idx, orig -> byIdx[idx] ?: orig }
            }

            val pRegex = Regex("<p[^>]*>([\\s\\S]*?)</p>", RegexOption.IGNORE_CASE)
            val parsed = pRegex.findAll(contents).map { cleanHtmlText(it.groupValues[1]) }.toList()
            if (byIdx.isEmpty() && parsed.size == texts.size) {
                return parsed.mapIndexed { idx, s -> s.ifBlank { texts[idx] } }
            }
            null
        } catch (e: Exception) {
            null
        }
    }

    private fun translateSingleViaGtx(text: String): String? {
        return try {
            val encoded = URLEncoder.encode(text, "UTF-8")
            val body = httpGet("https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=it&dt=t&q=$encoded")
                ?: return null
            val root = JSONArray(body)
            val segs = root.optJSONArray(0) ?: return null
            val sb = StringBuilder()
            for (i in 0 until segs.length()) {
                sb.append(segs.optJSONArray(i)?.optString(0, "") ?: "")
            }
            sb.toString().trim().ifBlank { null }
        } catch (e: Exception) {
            null
        }
    }

    fun translateToItalian(text: String): String {
        val clean = text.trim()
        if (clean.isBlank() || isProbablyItalian(clean)) return text
        translationCache[clean]?.let { return it }

        val lang = detectSourceLanguage(clean)
        val wikiOut = translateBatchViaWikimedia(listOf(clean), lang)?.firstOrNull()
        if (!wikiOut.isNullOrBlank() && wikiOut != clean) {
            translationCache[clean] = wikiOut
            return wikiOut
        }
        val gtxOut = translateSingleViaGtx(clean)
        if (!gtxOut.isNullOrBlank()) {
            translationCache[clean] = gtxOut
            return gtxOut
        }
        return clean
    }

    fun translateManyToItalian(texts: List<String>): List<String> {
        if (texts.isEmpty()) return emptyList()
        val results = texts.toMutableList()
        val pendingByLang = mutableMapOf<String, MutableList<Int>>()

        texts.forEachIndexed { idx, raw ->
            val clean = raw.trim()
            if (clean.isBlank() || isProbablyItalian(clean)) {
                results[idx] = clean
            } else {
                val cached = translationCache[clean]
                if (cached != null) {
                    results[idx] = cached
                } else {
                    val lang = detectSourceLanguage(clean)
                    pendingByLang.getOrPut(lang) { mutableListOf() }.add(idx)
                }
            }
        }

        for ((lang, indices) in pendingByLang) {
            val chunks = mutableListOf<List<Int>>()
            var cursor = 0
            while (cursor < indices.size) {
                val chunkIndices = mutableListOf<Int>()
                var charSum = 0
                while (cursor < indices.size && chunkIndices.size < 12) {
                    val tIdx = indices[cursor]
                    val len = texts[tIdx].length
                    if (chunkIndices.isNotEmpty() && charSum + len > 3200) break
                    chunkIndices.add(tIdx)
                    charSum += len
                    cursor++
                }
                if (chunkIndices.isNotEmpty()) chunks.add(chunkIndices)
            }

            for (cIdx in chunks.indices step 2) {
                val pair = chunks.subList(cIdx, minOf(cIdx + 2, chunks.size))
                val futures = pair.map { chunkIndices ->
                    CompletableFuture.supplyAsync {
                        val chunkTexts = chunkIndices.map { texts[it].trim() }
                        val translatedChunk = translateBatchViaWikimedia(chunkTexts, lang)
                        if (translatedChunk != null && translatedChunk.size == chunkIndices.size) {
                            chunkIndices.forEachIndexed { localIdx, origIdx ->
                                val out = translatedChunk[localIdx].ifBlank { chunkTexts[localIdx] }
                                translationCache[chunkTexts[localIdx]] = out
                                results[origIdx] = out
                            }
                        } else {
                            for (origIdx in chunkIndices) {
                                results[origIdx] = translateToItalian(texts[origIdx])
                            }
                        }
                    }
                }
                futures.forEach { it.join() }
            }
        }
        return results
    }

    // ==================== WIKIPEDIA IT EPISODES ====================

    data class WikiEpisodesResult(
        val episodes: List<SeriesEpisode> = emptyList(),
        val episodesPerSeason: List<Int> = emptyList(),
        val synopsis: String? = null
    )

    private fun normalizeKey(raw: String): String {
        val nfd = Normalizer.normalize(raw.lowercase(), Normalizer.Form.NFD)
        return nfd
            .replace(Regex("[\\u0300-\\u036f]"), "")
            .replace(Regex("[^a-z0-9]+"), " ")
            .trim()
    }

    private fun parseSeasonNumberFromPageTitle(pageTitle: String): Int? {
        val lower = pageTitle.lowercase()
        for ((word, num) in ITALIAN_ORDINALS) {
            if (lower.contains("$word stagione")) return num
        }
        Regex("(\\d+)[ª°]?\\s*stagione").find(lower)?.groupValues?.get(1)?.toIntOrNull()?.let { return it }
        Regex("stagione\\s*(\\d+)").find(lower)?.groupValues?.get(1)?.toIntOrNull()?.let { return it }
        return null
    }

    private fun extractYearFromWikiTitle(pageTitle: String): Int? {
        return Regex("\\((?:[^)]*?\\b)(19\\d{2}|20\\d{2})\\b[^)]*\\)")
            .find(pageTitle)?.groupValues?.get(1)?.toIntOrNull()
    }

    private data class ParsedEpisodePageTitle(
        val baseTitle: String,
        val seasonNum: Int?,
        val pageYear: Int?,
        val hasDisambiguator: Boolean
    )

    private fun parseEpisodePageTitle(pageTitle: String): ParsedEpisodePageTitle? {
        val prefixMatch = Regex(
            "^Episodi\\s+(?:d(?:i|e)|dell['’]|dello|della|degli|delle)\\s+(.+)$",
            RegexOption.IGNORE_CASE
        ).find(pageTitle) ?: return null

        var rest = prefixMatch.groupValues[1].trim()
        val seasonNum = parseSeasonNumberFromPageTitle(rest)
        rest = rest.replace(
            Regex(
                "\\s*\\((?:(?:prima|seconda|terza|quarta|quinta|sesta|settima|ottava|nona|decima|undicesima|dodicesima|tredicesima|quattordicesima|quindicesima|\\d+[ª°]?)\\s+stagione|stagione\\s+\\d+)\\)\\s*$",
                RegexOption.IGNORE_CASE
            ),
            ""
        ).trim()

        val pageYear = extractYearFromWikiTitle(rest)
        val hadDisamb = Regex("\\((?:serie|miniserie|sitcom|programma|anime|film)", RegexOption.IGNORE_CASE)
            .containsMatchIn(rest)
        val baseTitle = rest
            .replace(
                Regex("\\s*\\((?:serie televisiva|miniserie televisiva|sitcom|programma televisivo|anime|serie animata)[^)]*\\)\\s*", RegexOption.IGNORE_CASE),
                " "
            )
            .replace(Regex("\\s*\\(\\d{4}\\)\\s*"), " ")
            .replace(Regex("\\s+"), " ")
            .trim()

        if (baseTitle.isBlank()) return null
        return ParsedEpisodePageTitle(
            baseTitle = baseTitle,
            seasonNum = seasonNum,
            pageYear = pageYear,
            hasDisambiguator = hadDisamb
        )
    }

    private fun isYearCompatible(pageYear: Int?, expectedYear: Int?): Boolean {
        if (pageYear == null || expectedYear == null) return true
        return kotlin.math.abs(pageYear - expectedYear) <= 2
    }

    private fun buildTitleVariants(title: String, originalTitle: String?): List<String> {
        val variants = linkedSetOf<String>()
        fun push(raw: String?) {
            if (raw.isNullOrBlank()) return
            val t = raw.trim()
            variants.add(t)
            val noParens = t.replace(Regex("\\s*\\(.*?\\)\\s*"), " ").replace(Regex("\\s+"), " ").trim()
            if (noParens.isNotBlank()) variants.add(noParens)
            val beforeDash = noParens.split(Regex("\\s+[-–:]\\s+")).firstOrNull()?.trim()
            if (!beforeDash.isNullOrBlank() && beforeDash.length >= 2) variants.add(beforeDash)
            Regex("\\(([^)]+)\\)").find(t)?.groupValues?.get(1)?.trim()
                ?.takeIf { it.length >= 2 && !Regex("^\\d{4}$").matches(it) }
                ?.let { variants.add(it) }
        }
        push(title)
        push(originalTitle)
        return variants.toList()
    }

    private fun resolveItalianTitleFromEnglishWiki(title: String, yearStart: Int? = null): String? {
        return try {
            val cleanTarget = title.replace(Regex("\\s*\\(.*?\\)\\s*"), "").trim()
            val normTarget = normalizeKey(cleanTarget)
            if (normTarget.isBlank()) return null

            val encoded = URLEncoder.encode("$cleanTarget TV series", "UTF-8")
            val searchBody = httpGet("https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=$encoded&format=json&utf8=1&srlimit=6")
                ?: return null
            val searchArr = JSONObject(searchBody).optJSONObject("query")?.optJSONArray("search") ?: return null

            var matchedPage: String? = null
            for (i in 0 until searchArr.length()) {
                val candidate = searchArr.optJSONObject(i)?.optString("title", "")?.trim().orEmpty()
                if (candidate.isBlank()) continue
                if (Regex("^(List of |Category:|Template:)", RegexOption.IGNORE_CASE).containsMatchIn(candidate)) continue
                if (Regex("\\b(?:episodes|season\\s+\\d+|characters|discography|soundtrack|franchise)\\b", RegexOption.IGNORE_CASE).containsMatchIn(candidate)) continue
                if (Regex("\\((?:[^)]*\\bfilm\\b[^)]*)\\)", RegexOption.IGNORE_CASE).containsMatchIn(candidate)) continue

                val pageYear = extractYearFromWikiTitle(candidate)
                if (!isYearCompatible(pageYear, yearStart)) continue

                val stripped = candidate.replace(Regex("\\s*\\(.*?\\)\\s*"), "").trim()
                val normStripped = normalizeKey(stripped)
                if (normStripped == normTarget) {
                    matchedPage = candidate
                    break
                }
                if (matchedPage == null && normStripped.startsWith("$normTarget ") &&
                    Regex("tv series|miniseries", RegexOption.IGNORE_CASE).containsMatchIn(candidate)
                ) {
                    matchedPage = candidate
                }
            }

            val pageToResolve = matchedPage ?: return null
            val titleEnc = URLEncoder.encode(pageToResolve, "UTF-8")
            val llBody = httpGet("https://en.wikipedia.org/w/api.php?action=query&titles=$titleEnc&prop=langlinks&lllang=it&format=json")
                ?: return null
            val pages = JSONObject(llBody).optJSONObject("query")?.optJSONObject("pages") ?: return null
            val keys = pages.keys()
            if (!keys.hasNext()) return null
            val pageObj = pages.optJSONObject(keys.next()) ?: return null
            val itTitle = pageObj.optJSONArray("langlinks")?.optJSONObject(0)?.optString("*", "")?.ifBlank { null }
                ?: return null
            itTitle.replace(Regex("\\s*\\(.*?\\)\\s*"), "").trim()
        } catch (e: Exception) {
            null
        }
    }

    private fun expandHeaderLabels(headerRowHtml: String): List<String> {
        val labels = mutableListOf<String>()
        val cellWithAttrsRegex = Regex("<t[dh]([^>]*)>([\\s\\S]*?)</t[dh]>", RegexOption.IGNORE_CASE)
        val colspanRegex = Regex("colspan\\s*=\\s*[\"']?(\\d+)", RegexOption.IGNORE_CASE)
        for (m in cellWithAttrsRegex.findAll(headerRowHtml)) {
            val attrs = m.groupValues[1]
            val text = cleanHtmlText(m.groupValues[2]).lowercase()
            val colspan = colspanRegex.find(attrs)?.groupValues?.get(1)?.toIntOrNull()?.coerceAtLeast(1) ?: 1
            repeat(colspan) { labels.add(text) }
        }
        return labels
    }

    private fun looksLikeDateOrNumberCell(text: String): Boolean {
        val t = text.trim().lowercase()
        if (t.isBlank()) return true
        if (Regex("^\\d+$").matches(t)) return true
        return Regex("\\b(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|january|february|march|april|may|june|july|august|september|october|november|december)\\b", RegexOption.IGNORE_CASE)
            .containsMatchIn(t) || Regex("\\b\\d{4}\\b").containsMatchIn(t)
    }

    private data class RawWikiEpEntry(
        val rawEpNum: Int,
        val altEpNum: Int?,
        val title: String,
        val origTitle: String,
        val anchorId: String,
        val inlineSynopsis: String?
    )

    private fun parseItalianWikipediaSeasonHtml(html: String, seasonNum: Int): Pair<List<SeriesEpisode>, Int> {
        val plotsById = mutableMapOf<String, String>()
        val plotsByTitle = mutableMapOf<String, String>()

        val h2Regex = Regex("<div[^>]*class=\"[^\"]*mw-heading2[^\"]*\"[^>]*>\\s*<h2[^>]*id=\"([^\"]*)\"[^>]*>([\\s\\S]*?)</h2>[\\s\\S]*?</div>|<h2[^>]*id=\"([^\"]*)\"[^>]*>([\\s\\S]*?)</h2>", RegexOption.IGNORE_CASE)
        val h2Matches = h2Regex.findAll(html).toList()

        for (i in h2Matches.indices) {
            val m = h2Matches[i]
            val id = m.groupValues[1].ifBlank { m.groupValues[3] }
            val rawHeading = cleanHtmlText(m.groupValues[2].ifBlank { m.groupValues[4] })
            if (rawHeading.isBlank() || Regex("^(note|collegamenti esterni|voci correlate|altri progetti|bibliografia|premi|riconoscimenti|distribuzione)$", RegexOption.IGNORE_CASE).matches(rawHeading)) {
                continue
            }

            val startIdx = m.range.last + 1
            val endIdx = if (i + 1 < h2Matches.size) h2Matches[i + 1].range.first else html.length
            var bodySlice = html.substring(startIdx, endIdx)

            val tramaH3 = Regex("<h3[^>]*id=\"(?:Trama|Sinossi)[^\"]*\"[^>]*>[\\s\\S]*?</h3>", RegexOption.IGNORE_CASE).find(bodySlice)
            if (tramaH3 != null) {
                val afterTrama = bodySlice.substring(tramaH3.range.last + 1)
                val nextH3 = Regex("<h3[^>]*>", RegexOption.IGNORE_CASE).find(afterTrama)
                bodySlice = if (nextH3 != null) afterTrama.substring(0, nextH3.range.first) else afterTrama
            }

            val pRegex = Regex("<p[^>]*>([\\s\\S]*?)</p>", RegexOption.IGNORE_CASE)
            val paragraphs = pRegex.findAll(bodySlice)
                .map { cleanHtmlText(it.groupValues[1]) }
                .filter { it.length > 25 && !it.startsWith("questo episodio", ignoreCase = true) }
                .toList()

            if (paragraphs.isNotEmpty()) {
                val fullPlot = paragraphs.joinToString(" ")
                if (id.isNotBlank()) {
                    plotsById[id] = fullPlot
                    plotsById[id.replace("_", " ")] = fullPlot
                }
                val normTitle = normalizeKey(rawHeading)
                if (normTitle.isNotBlank()) plotsByTitle[normTitle] = fullPlot
            }
        }

        val episodesMap = linkedMapOf<Int, SeriesEpisode>()
        var maxEp = 0
        val tableRegex = Regex("<table[^>]*class=\"[^\"]*wikitable[^\"]*\"[^>]*>([\\s\\S]*?)</table>", RegexOption.IGNORE_CASE)
        val rowRegex = Regex("<tr([^>]*)>([\\s\\S]*?)</tr>", RegexOption.IGNORE_CASE)
        val cellRegex = Regex("<t[dh][^>]*>([\\s\\S]*?)</t[dh]>", RegexOption.IGNORE_CASE)
        val hrefAnchorRegex = Regex("href=\"#([^\"]+)\"")

        for (tMatch in tableRegex.findAll(html)) {
            val tableHtml = tMatch.groupValues[1]
            val rows = rowRegex.findAll(tableHtml).toList()
            val headerRow = rows.firstOrNull { r ->
                r.groupValues[2].contains("<th", ignoreCase = true) && !r.groupValues[2].contains("<td", ignoreCase = true)
            }
            val headerCells = headerRow?.let { expandHeaderLabels(it.groupValues[2]) } ?: emptyList()
            val looksLikeEpisodeTable =
                headerCells.any { it.contains("nº") || it.contains("n°") || it.contains("n.") || it == "#" || it.contains("ep") } ||
                    headerCells.any { it.contains("titolo") }
            if (!looksLikeEpisodeTable) continue

            val numColIndices = headerCells.mapIndexedNotNull { idx, h ->
                if (h == "nº" || h == "n°" || h == "n." || h == "#" || h.contains("stag") || h.contains("ep")) idx else null
            }
            val primaryNumColIdx = if (numColIndices.size >= 2) numColIndices[1] else (numColIndices.firstOrNull() ?: 0)
            val itTitleIdx = headerCells.indexOfFirst { it.contains("titolo italiano") || it == "titolo" }
            val origTitleIdx = headerCells.indexOfFirst { it.contains("titolo originale") }

            val rawEntries = mutableListOf<RawWikiEpEntry>()

            for (rIdx in rows.indices) {
                val rowAttrs = rows[rIdx].groupValues[1]
                val rowHtml = rows[rIdx].groupValues[2]
                if (!rowHtml.contains("<td", ignoreCase = true)) continue
                if (rowAttrs.contains("expand-child", ignoreCase = true)) continue

                val cells = cellRegex.findAll(rowHtml).map { it.groupValues[1] }.toList()
                if (cells.size < 2) continue

                val numCellHtml = cells.getOrNull(primaryNumColIdx) ?: cells[0]
                val rawEpNum = Regex("^(\\d+)").find(cleanHtmlText(numCellHtml))?.groupValues?.get(1)?.toIntOrNull() ?: continue
                if (rawEpNum <= 0 || rawEpNum > 500) continue

                var altEpNum: Int? = null
                if (primaryNumColIdx == 0 && cells.size >= 2) {
                    val secondText = cleanHtmlText(cells[1]).trim()
                    if (Regex("^\\d{1,2}$").matches(secondText)) {
                        altEpNum = secondText.toIntOrNull()
                    }
                }

                var titleCellHtml: String? = if (itTitleIdx in cells.indices) cells[itTitleIdx] else null
                if (titleCellHtml == null && origTitleIdx >= 0) {
                    val nextCell = cells.getOrNull(origTitleIdx + 1)
                    val nextHeader = headerCells.getOrNull(origTitleIdx + 1) ?: ""
                    val nextText = nextCell?.let { cleanHtmlText(it) } ?: ""
                    if (
                        nextCell != null &&
                        !nextHeader.contains("prima tv") &&
                        !nextHeader.contains("pubblicazione") &&
                        !nextHeader.contains("data") &&
                        !looksLikeDateOrNumberCell(nextText)
                    ) {
                        titleCellHtml = nextCell
                    } else if (origTitleIdx in cells.indices) {
                        titleCellHtml = cells[origTitleIdx]
                    }
                }
                if (titleCellHtml == null) {
                    val fallbackIdx = if (altEpNum != null) 2 else 1
                    val cCand = cells.getOrNull(fallbackIdx)
                    val cNext = cells.getOrNull(fallbackIdx + 1)
                    val cNextText = cNext?.let { cleanHtmlText(it) } ?: ""
                    titleCellHtml = if (
                        cNext != null &&
                        !looksLikeDateOrNumberCell(cNextText) &&
                        (cCand == null || !hrefAnchorRegex.containsMatchIn(cCand))
                    ) cNext else cCand
                }

                val cleanTitle = cleanHtmlText(titleCellHtml ?: "").trim('"', '«', '»', ' ')
                val origTitle = if (origTitleIdx in cells.indices) {
                    cleanHtmlText(cells[origTitleIdx]).trim('"', '«', '»', ' ')
                } else ""

                val anchorRaw = (titleCellHtml?.let { hrefAnchorRegex.find(it)?.groupValues?.get(1) })
                    ?: (cells.getOrNull(origTitleIdx)?.let { hrefAnchorRegex.find(it)?.groupValues?.get(1) })
                val anchorId = anchorRaw?.let { raw ->
                    try {
                        java.net.URLDecoder.decode(raw, "UTF-8")
                    } catch (e: Exception) {
                        raw
                    }
                } ?: ""

                var inlineSynopsis: String? = null
                val nextRow = rows.getOrNull(rIdx + 1)
                if (nextRow != null && nextRow.groupValues[1].contains("expand-child", ignoreCase = true)) {
                    val desc = cleanHtmlText(nextRow.groupValues[2])
                    if (desc.length > 20) inlineSynopsis = desc
                }

                rawEntries.add(
                    RawWikiEpEntry(
                        rawEpNum = rawEpNum,
                        altEpNum = altEpNum,
                        title = cleanTitle,
                        origTitle = origTitle,
                        anchorId = anchorId,
                        inlineSynopsis = inlineSynopsis
                    )
                )
            }

            if (rawEntries.isEmpty()) continue

            val firstIsOverallOffset = seasonNum > 1 &&
                rawEntries.first().rawEpNum > 1 &&
                rawEntries.indices.all { i -> i == 0 || rawEntries[i].rawEpNum >= rawEntries[i - 1].rawEpNum }
            val useAltCol = firstIsOverallOffset &&
                rawEntries.all { it.altEpNum != null && it.altEpNum in 1..40 } &&
                rawEntries.first().altEpNum == 1

            rawEntries.forEachIndexed { idx, entry ->
                val epNum = when {
                    useAltCol -> entry.altEpNum!!
                    firstIsOverallOffset -> idx + 1
                    else -> entry.rawEpNum
                }
                if (epNum <= 0 || epNum > 100) return@forEachIndexed

                val epTitle = entry.title.ifBlank { entry.origTitle }.ifBlank { "Episodio $epNum" }
                val synopsis = (entry.anchorId.takeIf { it.isNotBlank() }?.let { plotsById[it] ?: plotsById[it.replace("_", " ")] })
                    ?: plotsByTitle[normalizeKey(epTitle)]
                    ?: entry.origTitle.takeIf { it.isNotBlank() }?.let { plotsByTitle[normalizeKey(it)] }
                    ?: entry.inlineSynopsis

                maxEp = maxOf(maxEp, epNum)
                if (!episodesMap.containsKey(epNum) || synopsis != null) {
                    episodesMap[epNum] = SeriesEpisode(
                        season = seasonNum,
                        episode = epNum,
                        title = epTitle,
                        synopsis = synopsis
                    )
                }
            }
            if (episodesMap.isNotEmpty()) break
        }

        return Pair(episodesMap.values.sortedBy { it.episode }, if (maxEp > 0) maxEp else episodesMap.size)
    }

    fun fetchWikipediaSeriesEpisodesIT(
        title: String,
        originalTitle: String? = null,
        yearStart: Int? = null
    ): WikiEpisodesResult {
        return try {
            val candidates = buildTitleVariants(title, originalTitle)
            var episodePages = emptyList<String>()
            var resolvedItBaseTitle: String? = null

            fun searchExactPrefix(prefixPhrase: String, base: String): List<String> {
                val normTarget = normalizeKey(base)
                if (normTarget.isBlank()) return emptyList()

                val enc = URLEncoder.encode(prefixPhrase, "UTF-8")
                val body = httpGet("https://it.wikipedia.org/w/api.php?action=query&list=prefixsearch&pssearch=$enc&pslimit=18&format=json")
                    ?: return emptyList()
                val arr = JSONObject(body).optJSONObject("query")?.optJSONArray("prefixsearch") ?: return emptyList()

                val scored = mutableListOf<Pair<String, Int>>()
                for (i in 0 until arr.length()) {
                    val pageTitle = arr.optJSONObject(i)?.optString("title", "")?.trim().orEmpty()
                    if (pageTitle.isBlank()) continue
                    val parsed = parseEpisodePageTitle(pageTitle) ?: continue
                    val normPageBase = normalizeKey(parsed.baseTitle)
                    val exactMatch = normPageBase == normTarget || normPageBase == "$normTarget la serie"
                    if (!exactMatch) continue
                    if (!isYearCompatible(parsed.pageYear, yearStart)) continue

                    var score = 0
                    if (parsed.pageYear != null && yearStart != null && kotlin.math.abs(parsed.pageYear - yearStart) <= 1) score += 10
                    if (normPageBase == normTarget) score += 5
                    if (!parsed.hasDisambiguator) score += 2
                    scored.add(pageTitle to score)
                }
                return scored.sortedByDescending { it.second }.map { it.first }
            }

            fun tryPrefixSearch(base: String): List<String> {
                val diPages = searchExactPrefix("Episodi di $base", base)
                if (diPages.isNotEmpty()) return diPages
                return searchExactPrefix("Episodi de $base", base)
            }

            for (c in candidates) {
                episodePages = tryPrefixSearch(c)
                if (episodePages.isNotEmpty()) {
                    resolvedItBaseTitle = c
                    break
                }
            }

            if (episodePages.isEmpty()) {
                val lookupTarget = originalTitle ?: candidates.firstOrNull() ?: title
                val enResolved = resolveItalianTitleFromEnglishWiki(lookupTarget, yearStart)
                if (!enResolved.isNullOrBlank()) {
                    resolvedItBaseTitle = enResolved
                    episodePages = tryPrefixSearch(enResolved)
                }
            }

            // Deduplicate season pages: keep ONLY the highest-ranked match per season number
            val bySeason = linkedMapOf<Int, String>()
            for (p in episodePages) {
                val sNum = parseSeasonNumberFromPageTitle(p)
                if (sNum != null && !bySeason.containsKey(sNum)) {
                    bySeason[sNum] = p
                }
            }

            val pagesToFetch = if (bySeason.isNotEmpty()) {
                bySeason.entries.sortedBy { it.key }.map { Pair(it.value, it.key) }
            } else {
                episodePages.take(1).map { Pair(it, 1) }
            }

            val allEpisodes = mutableListOf<SeriesEpisode>()
            val seasonCounts = mutableMapOf<Int, Int>()

            for ((pageTitle, sNum) in pagesToFetch) {
                val encPage = URLEncoder.encode(pageTitle, "UTF-8")
                val body = httpGet("https://it.wikipedia.org/w/api.php?action=parse&page=$encPage&prop=text&redirects=1&format=json")
                    ?: continue
                val html = JSONObject(body).optJSONObject("parse")?.optJSONObject("text")?.optString("*", "") ?: continue
                if (html.isBlank()) continue
                val (parsedEps, count) = parseItalianWikipediaSeasonHtml(html, sNum)
                allEpisodes.addAll(parsedEps)
                if (count > 0) seasonCounts[sNum] = count
            }

            var italianSynopsis: String? = null
            val mainBase = resolvedItBaseTitle ?: candidates.firstOrNull()
            val allowedNormTargets = (candidates + listOfNotNull(resolvedItBaseTitle))
                .map { normalizeKey(it) }
                .filter { it.isNotBlank() }
                .toSet()

            if (!mainBase.isNullOrBlank()) {
                val searchEnc = URLEncoder.encode("$mainBase serie televisiva", "UTF-8")
                val sBody = httpGet("https://it.wikipedia.org/w/api.php?action=query&list=search&srsearch=$searchEnc&format=json&utf8=1&srlimit=5")
                val searchHits = sBody?.let { JSONObject(it).optJSONObject("query")?.optJSONArray("search") }
                if (searchHits != null) {
                    for (i in 0 until searchHits.length()) {
                        val candidateTitle = searchHits.optJSONObject(i)?.optString("title", "")?.trim().orEmpty()
                        if (candidateTitle.isBlank()) continue
                        if (Regex("^(?:Episodi d|Personaggi d|Lista d)", RegexOption.IGNORE_CASE).containsMatchIn(candidateTitle)) continue

                        val pYear = extractYearFromWikiTitle(candidateTitle)
                        if (!isYearCompatible(pYear, yearStart)) continue

                        val stripped = candidateTitle
                            .replace(Regex("\\s*\\((?:serie televisiva|miniserie televisiva|sitcom|serie animata|anime)[^)]*\\)\\s*", RegexOption.IGNORE_CASE), "")
                            .replace(Regex("\\s*\\(\\d{4}\\)\\s*"), "")
                            .trim()
                        if (!allowedNormTargets.contains(normalizeKey(stripped))) continue

                        val titleEnc = URLEncoder.encode(candidateTitle, "UTF-8").replace("+", "%20")
                        val sumBody = httpGet("https://it.wikipedia.org/api/rest_v1/page/summary/$titleEnc") ?: continue
                        val sumJson = JSONObject(sumBody)
                        val desc = sumJson.optString("description", "").lowercase()
                        val extract = sumJson.optString("extract", "")
                        if (extract.isNotBlank() && (desc.contains("serie") || desc.contains("miniserie") ||
                                extract.lowercase().contains("serie televisiva") || extract.lowercase().contains("miniserie"))
                        ) {
                            italianSynopsis = cleanHtmlText(extract)
                            break
                        }
                    }
                }
            }

            val maxSeasonNum = seasonCounts.keys.maxOrNull() ?: 0
            val perSeason = if (maxSeasonNum > 0) {
                (1..maxSeasonNum).mapNotNull { seasonCounts[it] }.filter { it > 0 }
            } else emptyList()

            WikiEpisodesResult(
                episodes = allEpisodes.sortedWith(compareBy<SeriesEpisode> { it.season }.thenBy { it.episode }),
                episodesPerSeason = perSeason,
                synopsis = italianSynopsis
            )
        } catch (e: Exception) {
            WikiEpisodesResult()
        }
    }
}
