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
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import coil.compose.AsyncImage
import com.cinememoir.app.data.ColorThemeConfig
import com.cinememoir.app.data.GENRE_LIST
import com.cinememoir.app.data.LOCATION_OPTIONS
import com.cinememoir.app.model.Movie
import com.cinememoir.app.model.MovieSearchResult
import com.cinememoir.app.model.MovieStatus
import com.cinememoir.app.model.PosterOption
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
fun MovieFormDialog(
    initialMovie: Movie?,
    colorTheme: ColorThemeConfig,
    onDismiss: () -> Unit,
    onSave: (Movie) -> Unit
) {
    val scope = rememberCoroutineScope()

    var title by remember { mutableStateOf(initialMovie?.title ?: "") }
    var originalTitle by remember { mutableStateOf(initialMovie?.originalTitle ?: "") }
    var director by remember { mutableStateOf(initialMovie?.director ?: "") }
    var yearText by remember { mutableStateOf((initialMovie?.year ?: LocalDate.now().year).toString()) }
    var durationText by remember { mutableStateOf((initialMovie?.durationMinutes ?: 120).toString()) }
    var selectedGenre by remember { mutableStateOf(initialMovie?.genres?.firstOrNull() ?: "Drammatico") }
    var posterUrl by remember { mutableStateOf(initialMovie?.posterUrl ?: "") }
    var status by remember { mutableStateOf(initialMovie?.status ?: MovieStatus.WATCHED.id) }
    var watchDate by remember { mutableStateOf(initialMovie?.watchDate ?: LocalDate.now().toString()) }
    var ratingText by remember { mutableStateOf((initialMovie?.rating ?: 4.5).toString()) }
    var location by remember { mutableStateOf(initialMovie?.location ?: "Cinema") }
    var favoriteQuote by remember { mutableStateOf(initialMovie?.favoriteQuote ?: "") }
    var sceneTitle by remember { mutableStateOf(initialMovie?.sceneTitle ?: initialMovie?.favoriteScene ?: "") }
    var sceneClipUrl by remember { mutableStateOf(initialMovie?.sceneClipUrl ?: "") }
    var imdbId by remember { mutableStateOf(initialMovie?.imdbId ?: "") }
    var cast by remember { mutableStateOf(initialMovie?.cast ?: "") }
    var country by remember { mutableStateOf(initialMovie?.country ?: "") }
    var imdbRatingText by remember { mutableStateOf(initialMovie?.imdbRating?.toString() ?: "") }
    var synopsis by remember { mutableStateOf(initialMovie?.synopsis ?: "") }
    var review by remember { mutableStateOf(initialMovie?.review ?: "") }

    var searchQuery by remember { mutableStateOf("") }
    var searchResults by remember { mutableStateOf<List<MovieSearchResult>>(emptyList()) }
    var isSearching by remember { mutableStateOf(false) }
    var isTranslatingPreview by remember { mutableStateOf(false) }
    var autoFillStatus by remember { mutableStateOf<String?>(null) }
    var applyJob by remember { mutableStateOf<Job?>(null) }
    var applySeq by remember { mutableStateOf(0) }
    var posterOptions by remember { mutableStateOf<List<PosterOption>>(emptyList()) }

    LaunchedEffect(initialMovie?.id) {
        if (initialMovie != null && !initialMovie.synopsis.isNullOrBlank() &&
            !WikipediaAndTranslator.isProbablyItalian(initialMovie.synopsis)
        ) {
            isTranslatingPreview = true
            val mySeq = ++applySeq
            val translated = withContext(Dispatchers.IO) {
                WikipediaAndTranslator.translateToItalian(initialMovie.synopsis)
            }
            if (mySeq == applySeq) {
                if (translated.isNotBlank()) synopsis = translated
                isTranslatingPreview = false
            }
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
                        text = if (initialMovie != null) "Modifica Scheda Film" else "Registra Film Visto",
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
                    // Auto Search Box
                    if (initialMovie == null) {
                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = colorTheme.primaryColor.copy(alpha = 0.08f),
                            border = androidx.compose.foundation.BorderStroke(1.dp, colorTheme.primaryColor.copy(alpha = 0.3f))
                        ) {
                            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Ricerca Automatica (IMDb & Catalogo)", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = colorTheme.primaryColor)
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                    OutlinedTextField(
                                        value = searchQuery,
                                        onValueChange = { searchQuery = it },
                                        placeholder = { Text("Titolo film...", fontSize = 12.sp) },
                                        singleLine = true,
                                        modifier = Modifier.weight(1f)
                                    )
                                    Button(
                                        onClick = {
                                            scope.launch {
                                                isSearching = true
                                                searchResults = MovieSearchService.searchMoviesUnified(searchQuery)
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

                                                title = res.title
                                                originalTitle = res.originalTitle ?: ""
                                                director = res.director
                                                yearText = res.year.toString()
                                                durationText = res.durationMinutes.toString()
                                                selectedGenre = res.genres.firstOrNull()?.takeIf { GENRE_LIST.contains(it) } ?: "Drammatico"
                                                posterUrl = res.posterUrl
                                                sceneClipUrl = res.sceneClipUrl ?: ""
                                                sceneTitle = res.sceneTitle ?: ""
                                                imdbId = res.imdbId ?: ""
                                                favoriteQuote = res.favoriteQuote ?: ""
                                                cast = res.cast ?: ""
                                                country = res.country ?: ""
                                                imdbRatingText = res.imdbRating?.toString() ?: ""

                                                val rawSyn = res.synopsis?.takeUnless { MovieSearchService.isSyntheticCastNote(it) }
                                                    ?: res.plotSummary?.takeUnless { MovieSearchService.isSyntheticCastNote(it) }
                                                    ?: ""
                                                val synNeedsWork = rawSyn.isBlank() || !WikipediaAndTranslator.isProbablyItalian(rawSyn)
                                                synopsis = if (synNeedsWork) "" else rawSyn

                                                searchResults = emptyList()
                                                if (res.source != "catalogo" && synNeedsWork) {
                                                    isTranslatingPreview = true
                                                    autoFillStatus = "Recupero & traduzione trama in italiano..."
                                                    applyJob = scope.launch {
                                                        val enriched = MovieSearchService.enrichMoviePreviewIT(
                                                            title = res.title,
                                                            originalTitle = res.originalTitle,
                                                            year = res.year,
                                                            existingSynopsis = rawSyn.ifBlank { null }
                                                        )
                                                        if (mySeq != applySeq) return@launch
                                                        if (!enriched.synopsis.isNullOrBlank()) synopsis = enriched.synopsis
                                                        if (!enriched.director.isNullOrBlank() &&
                                                            (director.isBlank() || director == "Regista Sconosciuto" || director == res.cast)
                                                        ) {
                                                            director = enriched.director
                                                        }
                                                        if (!enriched.cast.isNullOrBlank() && cast.isBlank()) cast = enriched.cast
                                                        if (!enriched.country.isNullOrBlank() && country.isBlank()) country = enriched.country
                                                        if (!enriched.posterUrl.isNullOrBlank() && posterUrl.isBlank()) posterUrl = enriched.posterUrl
                                                        if (enriched.durationMinutes != null && (durationText.toIntOrNull() ?: 120) == 120) {
                                                            durationText = enriched.durationMinutes.toString()
                                                        }
                                                        autoFillStatus = if (!enriched.synopsis.isNullOrBlank()) {
                                                            "Trama e scheda compilate in italiano"
                                                        } else {
                                                            "Dati compilati da ${res.source.uppercase()}"
                                                        }
                                                        isTranslatingPreview = false
                                                    }
                                                } else {
                                                    isTranslatingPreview = false
                                                    autoFillStatus = "Dati compilati in italiano"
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
                                            val subInfo = listOfNotNull(
                                                res.source.uppercase(),
                                                res.year.toString(),
                                                res.director.takeIf { it.isNotBlank() },
                                                res.country?.takeIf { it.isNotBlank() },
                                                "${res.durationMinutes}m".takeIf { res.durationMinutes > 0 }
                                            ).joinToString(" · ")
                                            Text(subInfo, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        }
                                    }
                                }
                                autoFillStatus?.let { st ->
                                    Text(st, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = colorTheme.primaryColor)
                                }
                            }
                        }
                    }

                    // Status
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        MovieStatus.entries.forEach { st ->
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
                        label = { Text("Titolo Film *") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = director,
                        onValueChange = { director = it },
                        label = { Text("Regista *") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = yearText,
                            onValueChange = { yearText = it },
                            label = { Text("Anno") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = durationText,
                            onValueChange = { durationText = it },
                            label = { Text("Durata (min)") },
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
                            value = imdbRatingText,
                            onValueChange = { imdbRatingText = it },
                            label = { Text("Voto IMDb") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                    }

                    // Genre chips
                    Text("Genere", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        GENRE_LIST.drop(1).forEach { g ->
                            FilterChip(
                                selected = selectedGenre == g,
                                onClick = { selectedGenre = g },
                                label = { Text(g, fontSize = 11.sp) }
                            )
                        }
                    }

                    // Location chips
                    Text("Luogo / Piattaforma", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        LOCATION_OPTIONS.drop(1).forEach { loc ->
                            FilterChip(
                                selected = location == loc,
                                onClick = { location = loc },
                                label = { Text(loc, fontSize = 11.sp) }
                            )
                        }
                    }

                    // Poster URL + Movie.it / IMDb picker
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Locandina (Movie.it / IMDb)", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        TextButton(
                            onClick = {
                                scope.launch {
                                    posterOptions = MovieSearchService.searchItalianPosters(title.ifBlank { searchQuery })
                                }
                            }
                        ) {
                            Text("Recupera da Movie.it / IMDb", fontSize = 11.sp, color = colorTheme.primaryColor)
                        }
                    }

                    OutlinedTextField(
                        value = posterUrl,
                        onValueChange = { posterUrl = it },
                        label = { Text("URL Locandina") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    if (posterOptions.isNotEmpty()) {
                        Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            posterOptions.forEach { opt ->
                                AsyncImage(
                                    model = opt.url,
                                    contentDescription = opt.label,
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier
                                        .size(56.dp, 80.dp)
                                        .clip(RoundedCornerShape(8.dp))
                                        .border(
                                            width = if (posterUrl == opt.url) 2.dp else 1.dp,
                                            color = if (posterUrl == opt.url) colorTheme.primaryColor else MaterialTheme.colorScheme.outline,
                                            shape = RoundedCornerShape(8.dp)
                                        )
                                        .clickable { posterUrl = opt.url }
                                )
                            }
                        }
                    }

                    OutlinedTextField(
                        value = favoriteQuote,
                        onValueChange = { favoriteQuote = it },
                        label = { Text("Citazione Memorabile") },
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = sceneTitle,
                        onValueChange = { sceneTitle = it },
                        label = { Text("Titolo Scena Iconica / Trailer") },
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = sceneClipUrl,
                        onValueChange = { sceneClipUrl = it },
                        label = { Text("Link Video (YouTube / IMDb)") },
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = synopsis,
                        onValueChange = { synopsis = it },
                        label = {
                            Text(if (isTranslatingPreview) "Trama / Sinossi (traduzione in corso...)" else "Trama / Sinossi")
                        },
                        minLines = 2,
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
                    horizontalArrangement = Arrangement.End,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    TextButton(onClick = onDismiss) { Text("Annulla") }
                    Spacer(Modifier.width(8.dp))
                    Button(
                        onClick = {
                            if (title.isBlank() || director.isBlank()) return@Button
                            val now = Instant.now().toString()
                            onSave(
                                Movie(
                                    id = initialMovie?.id ?: "movie-${UUID.randomUUID()}",
                                    title = title.trim(),
                                    originalTitle = originalTitle.trim().ifBlank { null },
                                    director = director.trim(),
                                    cast = cast.trim().ifBlank { null },
                                    country = country.trim().ifBlank { null },
                                    year = yearText.toIntOrNull() ?: LocalDate.now().year,
                                    durationMinutes = durationText.toIntOrNull() ?: 120,
                                    genres = listOf(selectedGenre),
                                    posterUrl = posterUrl.trim(),
                                    status = status,
                                    watchDate = if (status == MovieStatus.WATCHED.id) watchDate else "",
                                    rewatchCount = initialMovie?.rewatchCount ?: 1,
                                    rating = if (status == MovieStatus.WATCHED.id) (ratingText.toDoubleOrNull() ?: 0.0) else 0.0,
                                    imdbRating = imdbRatingText.toDoubleOrNull(),
                                    location = location,
                                    synopsis = synopsis.trim().ifBlank { null },
                                    review = review.trim().ifBlank { null },
                                    favoriteQuote = favoriteQuote.trim().ifBlank { null },
                                    favoriteScene = sceneTitle.trim().ifBlank { null },
                                    sceneTitle = sceneTitle.trim().ifBlank { null },
                                    sceneClipUrl = sceneClipUrl.trim().ifBlank { null },
                                    imdbId = imdbId.trim().ifBlank { null },
                                    imdbUrl = imdbId.trim().ifBlank { null }?.let { "https://www.imdb.com/title/$it/" },
                                    tags = initialMovie?.tags ?: listOf("Da Rivedere"),
                                    createdAt = initialMovie?.createdAt ?: now,
                                    updatedAt = now
                                )
                            )
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = colorTheme.primaryColor, contentColor = colorTheme.onPrimaryColor)
                    ) {
                        Text(if (initialMovie != null) "Salva Modifiche" else "Salva Film", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}
