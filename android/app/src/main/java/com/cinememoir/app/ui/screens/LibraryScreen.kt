package com.cinememoir.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cinememoir.app.data.ColorThemeConfig
import com.cinememoir.app.model.CardLayoutMode
import com.cinememoir.app.model.Movie
import com.cinememoir.app.network.MovieSearchService
import com.cinememoir.app.ui.components.MovieCard
import com.cinememoir.app.ui.modals.PosterPreviewData

@Composable
fun LibraryScreen(
    movies: List<Movie>,
    searchQuery: String,
    colorTheme: ColorThemeConfig,
    onSelectMovie: (Movie) -> Unit,
    onPlayScene: (Movie) -> Unit,
    onPlaySoundtrack: (Movie) -> Unit = {},
    onPreviewPoster: (PosterPreviewData) -> Unit = {}
) {
    val sortedMovies = remember(movies, searchQuery) {
        movies.filter { m ->
            if (searchQuery.isBlank()) true
            else {
                val q = MovieSearchService.normalizeItalian(searchQuery)
                MovieSearchService.normalizeItalian(m.title).contains(q) ||
                    MovieSearchService.normalizeItalian(m.director).contains(q)
            }
        }.sortedBy { it.title }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(14.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            Column(modifier = Modifier.padding(bottom = 6.dp)) {
                Text("Libreria Completa", fontSize = 22.sp, fontWeight = FontWeight.Black)
                Text(
                    "${sortedMovies.size} film totali in archivio (ordinati A-Z)",
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        items(sortedMovies, key = { it.id }) { movie ->
            MovieCard(
                movie = movie,
                layout = CardLayoutMode.LIST,
                colorTheme = colorTheme,
                onClick = { onSelectMovie(movie) },
                onPlayScene = onPlayScene,
                onPlaySoundtrack = onPlaySoundtrack,
                onPreviewPoster = onPreviewPoster
            )
        }

        item { Spacer(Modifier.height(72.dp)) }
    }
}
