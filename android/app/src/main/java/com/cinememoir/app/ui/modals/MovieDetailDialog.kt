package com.cinememoir.app.ui.modals

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import coil.compose.AsyncImage
import com.cinememoir.app.data.ColorThemeConfig
import com.cinememoir.app.model.Movie
import com.cinememoir.app.model.MovieStatus
import com.cinememoir.app.network.MovieSearchService
import com.cinememoir.app.ui.components.formatDuration

@Composable
fun MovieDetailDialog(
    movie: Movie,
    colorTheme: ColorThemeConfig,
    onDismiss: () -> Unit,
    onEdit: (Movie) -> Unit,
    onDelete: (String) -> Unit,
    onIncrementRewatch: (String) -> Unit,
    onToggleStatus: (Movie) -> Unit,
    onPlayScene: (Movie) -> Unit,
    onPlaySoundtrack: (Movie) -> Unit = {},
    onPreviewPoster: (PosterPreviewData) -> Unit = {}
) {
    val context = LocalContext.current
    var showDeleteConfirm by remember { mutableStateOf(false) }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            modifier = Modifier
                .fillMaxWidth(0.95f)
                .fillMaxHeight(0.90f),
            shape = RoundedCornerShape(24.dp),
            color = MaterialTheme.colorScheme.surface
        ) {
            Column(modifier = Modifier.fillMaxSize()) {
                // Header
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Scheda Film", fontWeight = FontWeight.Black, fontSize = 14.sp, color = colorTheme.primaryColor)
                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        IconButton(onClick = { onEdit(movie) }) {
                            Icon(Icons.Default.Edit, contentDescription = "Modifica")
                        }
                        IconButton(onClick = onDismiss) {
                            Icon(Icons.Default.Close, contentDescription = "Chiudi")
                        }
                    }
                }

                HorizontalDivider()

                Column(
                    modifier = Modifier
                        .weight(1f)
                        .verticalScroll(rememberScrollState())
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    // Poster + Metadata
                    Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                        Box(
                            modifier = Modifier
                                .width(110.dp)
                                .aspectRatio(3f / 4f)
                                .clip(RoundedCornerShape(14.dp))
                                .background(Color(0xFF171717))
                                .clickable {
                                    if (movie.posterUrl.isNotBlank()) {
                                        onPreviewPoster(PosterPreviewData(movie.posterUrl, movie.title, "${movie.year} · ${movie.director}"))
                                    }
                                }
                        ) {
                            AsyncImage(
                                model = movie.posterUrl,
                                contentDescription = movie.title,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxSize()
                            )
                            Box(
                                modifier = Modifier
                                    .align(Alignment.BottomEnd)
                                    .padding(6.dp)
                                    .clip(RoundedCornerShape(6.dp))
                                    .background(Color.Black.copy(alpha = 0.72f))
                                    .padding(4.dp)
                            ) {
                                Icon(Icons.Default.ZoomIn, contentDescription = "Ingrandisci locandina", tint = Color.White, modifier = Modifier.size(14.dp))
                            }
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(movie.title, fontSize = 20.sp, fontWeight = FontWeight.ExtraBold)
                            if (!movie.originalTitle.isNullOrBlank() && movie.originalTitle != movie.title) {
                                Text(movie.originalTitle, fontSize = 12.sp, fontStyle = FontStyle.Italic, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            Text("Regia di ${movie.director}", fontSize = 13.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.padding(top = 4.dp))
                            val metaLine = buildString {
                                append("${movie.year} · ${formatDuration(movie.durationMinutes)}")
                                if (!movie.country.isNullOrBlank()) append(" · ${movie.country}")
                            }
                            Text(metaLine, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(movie.genres.joinToString(", "), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)

                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                modifier = Modifier.padding(top = 6.dp)
                            ) {
                                if (movie.rating > 0) {
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Icon(Icons.Default.Star, null, tint = Color(0xFFF59E0B), modifier = Modifier.size(18.dp))
                                        Spacer(Modifier.width(4.dp))
                                        Text("${movie.rating} / 5.0", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                    }
                                }
                                if (movie.imdbRating != null && movie.imdbRating > 0) {
                                    Box(
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(6.dp))
                                            .background(Color(0xFFF5C518))
                                            .padding(horizontal = 6.dp, vertical = 2.dp)
                                    ) {
                                        Text(
                                            text = "IMDb ${String.format("%.1f", movie.imdbRating)}",
                                            color = Color.Black,
                                            fontSize = 10.sp,
                                            fontWeight = FontWeight.Black
                                        )
                                    }
                                }
                            }
                        }
                    }

                    // Viewing Info Strip
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.6f)
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(12.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column {
                                Text("Luogo: ${movie.location}", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                                if (movie.watchDate.isNotBlank()) {
                                    Text("Data: ${movie.watchDate}", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                                Text("Visioni: ${movie.rewatchCount}x", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            OutlinedButton(onClick = { onIncrementRewatch(movie.id) }) {
                                Text("+1 Visione", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }

                    // Quote
                    if (!movie.favoriteQuote.isNullOrBlank()) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(14.dp))
                                .background(colorTheme.primaryColor.copy(alpha = 0.08f))
                                .border(1.dp, colorTheme.primaryColor.copy(alpha = 0.3f), RoundedCornerShape(14.dp))
                                .padding(12.dp)
                        ) {
                            Text("“${movie.favoriteQuote}”", fontSize = 14.sp, fontStyle = FontStyle.Italic)
                        }
                    }

                    // Cast & Synopsis
                    if (!movie.cast.isNullOrBlank() || !movie.synopsis.isNullOrBlank()) {
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
                            border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
                        ) {
                            Column(modifier = Modifier.fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                if (!movie.cast.isNullOrBlank()) {
                                    Column {
                                        Text("CAST PRINCIPALE", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        Spacer(Modifier.height(2.dp))
                                        Text(movie.cast, fontSize = 12.sp, fontWeight = FontWeight.Medium)
                                    }
                                }
                                if (!movie.synopsis.isNullOrBlank()) {
                                    Column {
                                        Text("TRAMA DEL FILM", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        Spacer(Modifier.height(2.dp))
                                        Text(movie.synopsis, fontSize = 12.sp, lineHeight = 18.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    }
                                }
                            }
                        }
                    }

                    // Review
                    if (!movie.review.isNullOrBlank()) {
                        Column {
                            Text("RECENSIONE & IMPRESSIONI", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Spacer(Modifier.height(4.dp))
                            Text(movie.review, fontSize = 13.sp, lineHeight = 19.sp)
                        }
                    }

                    // Trailer, Scene & Soundtrack Player
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.6f),
                        border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
                    ) {
                        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text("SCENA ICONICA & COLONNA SONORA", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(movie.sceneTitle ?: movie.favoriteScene ?: "Trailer, scene e colonna sonora di ${movie.title}", fontSize = 13.sp, fontWeight = FontWeight.Bold)
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                if (!movie.sceneClipUrl.isNullOrBlank() || !movie.sceneTitle.isNullOrBlank() || !movie.favoriteScene.isNullOrBlank()) {
                                    Button(
                                        onClick = { onPlayScene(movie) },
                                        colors = ButtonDefaults.buttonColors(containerColor = colorTheme.primaryColor, contentColor = colorTheme.onPrimaryColor)
                                    ) {
                                        Icon(Icons.Default.PlayArrow, null, modifier = Modifier.size(16.dp))
                                        Spacer(Modifier.width(4.dp))
                                        Text("Video", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                    }
                                }
                                OutlinedButton(onClick = { onPlaySoundtrack(movie) }) {
                                    Icon(Icons.Default.MusicNote, null, tint = colorTheme.primaryColor, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("Sound Track", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                }
                                if (!movie.imdbId.isNullOrBlank()) {
                                    OutlinedButton(
                                        onClick = {
                                            val url = MovieSearchService.getImdbTrailerGalleryUrl(movie.imdbId, movie.title)
                                            context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                                        }
                                    ) {
                                        Text("IMDb", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                    }
                                }
                            }
                        }
                    }

                    // Status & Delete
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        OutlinedButton(onClick = { onToggleStatus(movie) }) {
                            Text(
                                if (movie.status == MovieStatus.WATCHED.id) "Sposta in Watchlist" else "Segna come Visto",
                                fontSize = 12.sp
                            )
                        }

                        if (!showDeleteConfirm) {
                            TextButton(onClick = { showDeleteConfirm = true }) {
                                Icon(Icons.Default.Delete, null, tint = Color.Red, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Elimina", color = Color.Red, fontSize = 12.sp)
                            }
                        } else {
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Button(
                                    onClick = { onDelete(movie.id) },
                                    colors = ButtonDefaults.buttonColors(containerColor = Color.Red)
                                ) {
                                    Text("Conferma", fontSize = 11.sp)
                                }
                                TextButton(onClick = { showDeleteConfirm = false }) {
                                    Text("Annulla", fontSize = 11.sp)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
