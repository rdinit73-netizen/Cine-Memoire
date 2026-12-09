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
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cinememoir.app.data.ColorThemeConfig
import com.cinememoir.app.data.GENRE_LIST
import com.cinememoir.app.data.LOCATION_OPTIONS
import com.cinememoir.app.model.CardLayoutMode
import com.cinememoir.app.model.Movie
import com.cinememoir.app.model.MovieStatus
import com.cinememoir.app.model.SortOption
import com.cinememoir.app.network.MovieSearchService
import com.cinememoir.app.ui.components.MovieCard
import com.cinememoir.app.ui.modals.PosterPreviewData
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

@Composable
fun DiaryScreen(
    movies: List<Movie>,
    searchQuery: String,
    layout: CardLayoutMode,
    onLayoutChange: (CardLayoutMode) -> Unit,
    colorTheme: ColorThemeConfig,
    onSelectMovie: (Movie) -> Unit,
    onPlayScene: (Movie) -> Unit,
    onPlaySoundtrack: (Movie) -> Unit = {},
    onAddNewMovie: () -> Unit,
    onPreviewPoster: (PosterPreviewData) -> Unit = {}
) {
    var selectedGenre by remember { mutableStateOf("Tutti") }
    var selectedLocation by remember { mutableStateOf("Tutti") }
    var minRating by remember { mutableDoubleStateOf(0.0) }
    var sortBy by remember { mutableStateOf(SortOption.DATE_DESC) }
    var showFilters by remember { mutableStateOf(false) }

    val watchedMovies = remember(movies) { movies.filter { it.status == MovieStatus.WATCHED.id } }
    val totalMinutes = remember(watchedMovies) { watchedMovies.sumOf { it.durationMinutes } }
    val avgRating = remember(watchedMovies) {
        val rated = watchedMovies.filter { it.rating > 0 }
        if (rated.isEmpty()) 0.0 else rated.sumOf { it.rating } / rated.size
    }

    val filteredMovies = remember(movies, searchQuery, selectedGenre, selectedLocation, minRating, sortBy) {
        watchedMovies.filter { m ->
            if (selectedGenre != "Tutti" && !m.genres.contains(selectedGenre)) return@filter false
            if (selectedLocation != "Tutti" && m.location != selectedLocation) return@filter false
            if (minRating > 0 && m.rating < minRating) return@filter false
            if (searchQuery.isNotBlank()) {
                val q = MovieSearchService.normalizeItalian(searchQuery)
                val match = MovieSearchService.normalizeItalian(m.title).contains(q) ||
                    MovieSearchService.normalizeItalian(m.director).contains(q) ||
                    MovieSearchService.normalizeItalian(m.favoriteQuote ?: "").contains(q)
                if (!match) return@filter false
            }
            true
        }.sortedWith { a, b ->
            when (sortBy) {
                SortOption.DATE_DESC -> b.watchDate.compareTo(a.watchDate)
                SortOption.DATE_ASC -> a.watchDate.compareTo(b.watchDate)
                SortOption.RATING_DESC -> b.rating.compareTo(a.rating)
                SortOption.RATING_ASC -> a.rating.compareTo(b.rating)
                SortOption.YEAR_DESC -> b.year.compareTo(a.year)
                SortOption.TITLE_ASC -> a.title.compareTo(b.title)
                SortOption.DURATION_DESC -> b.durationMinutes.compareTo(a.durationMinutes)
            }
        }
    }

    val groupedByMonth = remember(filteredMovies) {
        filteredMovies.groupBy { m ->
            if (m.watchDate.length >= 7) {
                try {
                    val date = LocalDate.parse(m.watchDate)
                    date.format(DateTimeFormatter.ofPattern("MMMM yyyy", Locale.ITALIAN))
                        .replaceFirstChar { it.uppercase() }
                } catch (e: Exception) {
                    "Altre Visioni"
                }
            } else "Altre Visioni"
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Diary Summary Header
        item {
            Surface(
                shape = RoundedCornerShape(24.dp),
                color = Color(0xFF141414),
                border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF262626))
            ) {
                Column(modifier = Modifier.padding(18.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            modifier = Modifier
                                .size(28.dp)
                                .clip(RoundedCornerShape(8.dp))
                                .background(colorTheme.primaryColor),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Default.MovieFilter, null, tint = colorTheme.onPrimaryColor, modifier = Modifier.size(16.dp))
                        }
                        Spacer(Modifier.width(8.dp))
                        Text(
                            text = "RIEPILOGO DIARIO CINEMA",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Black,
                            color = colorTheme.primaryColor
                        )
                    }
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = "Le tue visioni",
                        fontSize = 22.sp,
                        fontWeight = FontWeight.ExtraBold,
                        color = Color.White
                    )
                    Spacer(Modifier.height(14.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        SummaryStatBox("Film Visti", watchedMovies.size.toString(), colorTheme.primaryColor, Modifier.weight(1f))
                        SummaryStatBox("Ore Totali", "${totalMinutes / 60}h", Color(0xFF38BDF8), Modifier.weight(1f))
                        SummaryStatBox("Media Voti", String.format("%.1f★", avgRating), Color(0xFF34D399), Modifier.weight(1f))
                    }
                }
            }
        }

        // Toolbar: Filters, Sort, Layout
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    OutlinedButton(
                        onClick = { showFilters = !showFilters },
                        shape = RoundedCornerShape(12.dp),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                        modifier = Modifier.height(36.dp)
                    ) {
                        Icon(Icons.Default.FilterList, null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Filtri", fontSize = 12.sp)
                    }

                    // Sort cycle button
                    OutlinedButton(
                        onClick = {
                            val values = SortOption.entries
                            sortBy = values[(values.indexOf(sortBy) + 1) % values.size]
                        },
                        shape = RoundedCornerShape(12.dp),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                        modifier = Modifier.height(36.dp)
                    ) {
                        Icon(Icons.Default.Sort, null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text(sortBy.label, fontSize = 11.sp, maxLines = 1)
                    }
                }

                // Layout Switcher
                Row(
                    modifier = Modifier
                        .clip(RoundedCornerShape(12.dp))
                        .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp))
                        .padding(2.dp)
                ) {
                    listOf(
                        CardLayoutMode.FULL to Icons.Default.ViewAgenda,
                        CardLayoutMode.GRID to Icons.Default.GridView,
                        CardLayoutMode.LIST to Icons.Default.ViewList
                    ).forEach { (mode, icon) ->
                        IconButton(
                            onClick = { onLayoutChange(mode) },
                            modifier = Modifier
                                .size(30.dp)
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (layout == mode) colorTheme.primaryColor.copy(alpha = 0.2f) else Color.Transparent)
                        ) {
                            Icon(
                                icon,
                                contentDescription = mode.label,
                                tint = if (layout == mode) colorTheme.primaryColor else MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.size(16.dp)
                            )
                        }
                    }
                }
            }
        }

        // Collapsible Filter Drawer
        if (showFilters) {
            item {
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = MaterialTheme.colorScheme.surface,
                    border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
                ) {
                    Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("Genere", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            GENRE_LIST.forEach { genre ->
                                val active = selectedGenre == genre
                                FilterChip(
                                    selected = active,
                                    onClick = { selectedGenre = genre },
                                    label = { Text(genre, fontSize = 11.sp) }
                                )
                            }
                        }

                        Text("Luogo / Piattaforma", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            LOCATION_OPTIONS.forEach { loc ->
                                val active = selectedLocation == loc
                                FilterChip(
                                    selected = active,
                                    onClick = { selectedLocation = loc },
                                    label = { Text(loc, fontSize = 11.sp) }
                                )
                            }
                        }

                        Text("Voto Minimo", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            listOf(0.0, 3.0, 4.0, 4.5, 5.0).forEach { r ->
                                FilterChip(
                                    selected = minRating == r,
                                    onClick = { minRating = r },
                                    label = { Text(if (r == 0.0) "Tutti" else "≥ ${r}★", fontSize = 11.sp) }
                                )
                            }
                        }
                    }
                }
            }
        }

        if (filteredMovies.isEmpty()) {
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
                        Icon(Icons.Default.Movie, null, modifier = Modifier.size(44.dp), tint = MaterialTheme.colorScheme.onSurfaceVariant)
                        Spacer(Modifier.height(8.dp))
                        Text("Nessun film trovato", fontWeight = FontWeight.Bold, fontSize = 16.sp)
                        Spacer(Modifier.height(12.dp))
                        Button(
                            onClick = onAddNewMovie,
                            colors = ButtonDefaults.buttonColors(containerColor = colorTheme.primaryColor, contentColor = colorTheme.onPrimaryColor)
                        ) {
                            Icon(Icons.Default.Add, null)
                            Spacer(Modifier.width(6.dp))
                            Text("Aggiungi Nuovo Film", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        } else {
            groupedByMonth.forEach { (monthLabel, monthMovies) ->
                item {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.padding(top = 6.dp)
                    ) {
                        Icon(Icons.Default.CalendarToday, null, tint = colorTheme.primaryColor, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(8.dp))
                        Text(monthLabel, fontSize = 16.sp, fontWeight = FontWeight.Bold)
                        Spacer(Modifier.width(8.dp))
                        Text("(${monthMovies.size})", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
                items(monthMovies, key = { it.id }) { movie ->
                    MovieCard(
                        movie = movie,
                        layout = layout,
                        colorTheme = colorTheme,
                        onClick = { onSelectMovie(movie) },
                        onPlayScene = onPlayScene,
                        onPlaySoundtrack = onPlaySoundtrack,
                        onPreviewPoster = onPreviewPoster
                    )
                }
            }
        }

        item { Spacer(Modifier.height(72.dp)) }
    }
}

@Composable
private fun SummaryStatBox(label: String, value: String, accentColor: Color, modifier: Modifier = Modifier) {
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
