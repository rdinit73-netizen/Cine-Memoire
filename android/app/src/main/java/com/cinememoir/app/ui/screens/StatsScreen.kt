package com.cinememoir.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cinememoir.app.data.ColorThemeConfig
import com.cinememoir.app.model.Movie
import com.cinememoir.app.model.MovieStatus

@Composable
fun StatsScreen(
    movies: List<Movie>,
    colorTheme: ColorThemeConfig
) {
    val watched = remember(movies) { movies.filter { it.status == MovieStatus.WATCHED.id } }
    val totalMinutes = remember(watched) { watched.sumOf { it.durationMinutes } }
    val avgRating = remember(watched) {
        val rated = watched.filter { it.rating > 0 }
        if (rated.isEmpty()) 0.0 else rated.sumOf { it.rating } / rated.size
    }

    val topGenres = remember(watched) {
        watched.flatMap { it.genres }
            .groupingBy { it }
            .eachCount()
            .entries
            .sortedByDescending { it.value }
            .take(6)
    }

    val topDirectors = remember(watched) {
        watched.groupingBy { it.director }
            .eachCount()
            .entries
            .sortedByDescending { it.value }
            .take(5)
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Text("Statistiche Cinematografiche", fontSize = 22.sp, fontWeight = FontWeight.Black)
        }

        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                StatTile("Film Visti", watched.size.toString(), colorTheme, Modifier.weight(1f))
                StatTile("Ore Totali", "${totalMinutes / 60}h", colorTheme, Modifier.weight(1f))
                StatTile("Media Voti", String.format("%.1f★", avgRating), colorTheme, Modifier.weight(1f))
            }
        }

        item {
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = MaterialTheme.colorScheme.surface,
                border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Generi più visti", fontSize = 15.sp, fontWeight = FontWeight.Bold)
                    val maxCount = (topGenres.firstOrNull()?.value ?: 1).coerceAtLeast(1)
                    topGenres.forEach { (genre, count) ->
                        Column {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(genre, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                                Text("$count film", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            Spacer(Modifier.height(4.dp))
                            LinearProgressIndicator(
                                progress = { count.toFloat() / maxCount.toFloat() },
                                color = colorTheme.primaryColor,
                                trackColor = MaterialTheme.colorScheme.surfaceVariant,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(7.dp)
                                    .clip(RoundedCornerShape(4.dp))
                            )
                        }
                    }
                }
            }
        }

        item {
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = MaterialTheme.colorScheme.surface,
                border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Registi preferiti", fontSize = 15.sp, fontWeight = FontWeight.Bold)
                    topDirectors.forEach { (director, count) ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(director, fontSize = 13.sp, fontWeight = FontWeight.Medium)
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(8.dp))
                                    .background(colorTheme.primaryColor.copy(alpha = 0.15f))
                                    .padding(horizontal = 8.dp, vertical = 3.dp)
                            ) {
                                Text("$count film", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = colorTheme.primaryColor)
                            }
                        }
                    }
                }
            }
        }

        item { Spacer(Modifier.height(72.dp)) }
    }
}

@Composable
private fun StatTile(label: String, value: String, colorTheme: ColorThemeConfig, modifier: Modifier = Modifier) {
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(18.dp),
        color = MaterialTheme.colorScheme.surface,
        border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Text(label, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(4.dp))
            Text(value, fontSize = 22.sp, fontWeight = FontWeight.Black, color = colorTheme.primaryColor)
        }
    }
}
