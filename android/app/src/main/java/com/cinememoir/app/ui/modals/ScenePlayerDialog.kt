package com.cinememoir.app.ui.modals

import android.content.Intent
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.net.Uri
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import coil.compose.AsyncImage
import com.cinememoir.app.data.ColorThemeConfig
import com.cinememoir.app.network.MovieSearchService
import com.cinememoir.app.network.SoundtrackService
import com.cinememoir.app.network.SoundtrackTrack
import com.cinememoir.app.network.YouTubeEmbedCheck
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun ScenePlayerDialog(
    title: String,
    originalTitle: String? = null,
    isSeries: Boolean = false,
    initialTab: String = "video",
    sceneTitle: String?,
    clipUrl: String?,
    imdbId: String?,
    colorTheme: ColorThemeConfig,
    onDismiss: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var activeTab by remember(title, clipUrl, initialTab) { mutableStateOf(initialTab) }
    var useNocookie by remember(clipUrl) { mutableStateOf(false) }

    val ytId = remember(clipUrl) { SoundtrackService.extractYouTubeId(clipUrl) }
    val isDirect = remember(clipUrl) { SoundtrackService.isDirectVideoUrl(clipUrl) }
    val imdbGalleryUrl = MovieSearchService.getImdbTrailerGalleryUrl(imdbId, title)
    val ytWatchUrl = SoundtrackService.getYouTubeWatchUrl(clipUrl, title)

    var isCheckingVideo by remember(ytId) { mutableStateOf(ytId != null) }
    var videoCheck by remember(ytId) { mutableStateOf<YouTubeEmbedCheck?>(null) }

    // Soundtrack state
    var tracks by remember(title, originalTitle, isSeries) { mutableStateOf<List<SoundtrackTrack>>(emptyList()) }
    var isLoadingTracks by remember(title, originalTitle, isSeries) { mutableStateOf(false) }
    var tracksLoaded by remember(title, originalTitle, isSeries) { mutableStateOf(false) }
    var activeTrackIndex by remember(title, originalTitle, isSeries) { mutableIntStateOf(0) }
    var customQuery by remember(title) { mutableStateOf("") }

    var mediaPlayer by remember { mutableStateOf<MediaPlayer?>(null) }
    var isPlayingAudio by remember { mutableStateOf(false) }
    var isPreparingAudio by remember { mutableStateOf(false) }
    var currentPosMs by remember { mutableIntStateOf(0) }
    var durationMs by remember { mutableIntStateOf(30_000) }
    var loadedPreviewUrl by remember { mutableStateOf<String?>(null) }

    fun stopAndReleaseAudio() {
        try {
            mediaPlayer?.stop()
        } catch (_: Exception) {
        }
        try {
            mediaPlayer?.release()
        } catch (_: Exception) {
        }
        mediaPlayer = null
        loadedPreviewUrl = null
        isPlayingAudio = false
        isPreparingAudio = false
        currentPosMs = 0
    }

    fun playPreviewUrl(previewUrl: String) {
        stopAndReleaseAudio()
        isPreparingAudio = true
        loadedPreviewUrl = previewUrl
        val mp = MediaPlayer()
        mediaPlayer = mp
        try {
            mp.setAudioAttributes(
                AudioAttributes.Builder()
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .build()
            )
            mp.setDataSource(previewUrl)
            mp.setOnPreparedListener { player ->
                isPreparingAudio = false
                durationMs = player.duration.coerceAtLeast(1000)
                player.start()
                isPlayingAudio = true
            }
            mp.setOnCompletionListener {
                isPlayingAudio = false
                currentPosMs = 0
            }
            mp.setOnErrorListener { _, _, _ ->
                isPreparingAudio = false
                isPlayingAudio = false
                true
            }
            mp.prepareAsync()
        } catch (_: Exception) {
            isPreparingAudio = false
            isPlayingAudio = false
        }
    }

    fun togglePlayCurrentTrack(track: SoundtrackTrack?) {
        if (track == null || track.previewUrl.isBlank()) return
        val mp = mediaPlayer
        if (mp != null && loadedPreviewUrl == track.previewUrl && !isPreparingAudio) {
            try {
                if (mp.isPlaying) {
                    mp.pause()
                    isPlayingAudio = false
                } else {
                    mp.start()
                    isPlayingAudio = true
                }
            } catch (_: Exception) {
                playPreviewUrl(track.previewUrl)
            }
        } else {
            playPreviewUrl(track.previewUrl)
        }
    }

    DisposableEffect(Unit) {
        onDispose {
            stopAndReleaseAudio()
        }
    }

    // Pause audio if switching away from soundtrack tab
    LaunchedEffect(activeTab) {
        if (activeTab != "soundtrack") {
            try {
                mediaPlayer?.takeIf { it.isPlaying }?.pause()
            } catch (_: Exception) {
            }
            isPlayingAudio = false
        }
    }

    // Progress ticker while audio plays
    LaunchedEffect(isPlayingAudio) {
        while (isPlayingAudio) {
            try {
                mediaPlayer?.let { mp ->
                    if (mp.isPlaying) {
                        currentPosMs = mp.currentPosition
                        val dur = mp.duration
                        if (dur > 0) durationMs = dur
                    }
                }
            } catch (_: Exception) {
            }
            delay(250L)
        }
    }

    // oEmbed check for YouTube embeddability
    LaunchedEffect(ytId) {
        if (ytId != null) {
            isCheckingVideo = true
            videoCheck = SoundtrackService.checkYouTubeEmbeddable(ytId)
            isCheckingVideo = false
        } else {
            isCheckingVideo = false
            videoCheck = null
        }
    }

    // Load soundtracks when entering soundtrack tab
    LaunchedEffect(activeTab, title, originalTitle, isSeries) {
        if (activeTab == "soundtrack" && !tracksLoaded) {
            isLoadingTracks = true
            val found = SoundtrackService.searchSoundtracks(
                title = title,
                originalTitle = originalTitle,
                isSeries = isSeries
            )
            tracks = found
            tracksLoaded = true
            activeTrackIndex = 0
            isLoadingTracks = false
        }
    }

    val activeTrack = tracks.getOrNull(activeTrackIndex)

    Dialog(
        onDismissRequest = {
            stopAndReleaseAudio()
            onDismiss()
        },
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            modifier = Modifier
                .fillMaxWidth(0.95f)
                .fillMaxHeight(0.88f),
            shape = RoundedCornerShape(22.dp),
            color = Color(0xFF0A0A0A)
        ) {
            Column(modifier = Modifier.fillMaxSize()) {
                // Header
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 14.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = if (activeTab == "soundtrack") {
                                if (isSeries) "Sigla & Sound Track · $title" else "Sound Track · $title"
                            } else {
                                title
                            },
                            fontSize = 11.sp,
                            color = Color.Gray,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            text = if (activeTab == "soundtrack") {
                                activeTrack?.trackName ?: "Musiche di $title"
                            } else {
                                sceneTitle ?: "Trailer & Scena Cult"
                            },
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                    IconButton(onClick = {
                        stopAndReleaseAudio()
                        onDismiss()
                    }) {
                        Icon(Icons.Default.Close, contentDescription = "Chiudi", tint = Color.White)
                    }
                }

                // Mode Switcher Tabs
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(Color(0xFF121212))
                        .padding(horizontal = 14.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    TabPill(
                        label = "Video / Scena",
                        selected = activeTab == "video",
                        colorTheme = colorTheme,
                        icon = if (isSeries) Icons.Default.Tv else Icons.Default.Movie,
                        onClick = { activeTab = "video" }
                    )
                    TabPill(
                        label = if (isSeries) "Sigla & Sound Track" else "Sound Track",
                        selected = activeTab == "soundtrack",
                        colorTheme = colorTheme,
                        icon = Icons.Default.MusicNote,
                        onClick = { activeTab = "soundtrack" }
                    )
                }

                HorizontalDivider(color = Color(0xFF222222))

                // Body
                Box(modifier = Modifier.weight(1f).fillMaxWidth()) {
                    if (activeTab == "video") {
                        Column(modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .aspectRatio(16f / 9f)
                                    .background(Color.Black),
                                contentAlignment = Alignment.Center
                            ) {
                                when {
                                    ytId != null && isCheckingVideo -> {
                                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                            CircularProgressIndicator(
                                                color = colorTheme.primaryColor,
                                                modifier = Modifier.size(32.dp)
                                            )
                                            Spacer(Modifier.height(8.dp))
                                            Text(
                                                "Verifica player YouTube...",
                                                color = Color.LightGray,
                                                fontSize = 12.sp
                                            )
                                        }
                                    }

                                    ytId != null && videoCheck?.ok == false -> {
                                        Column(
                                            modifier = Modifier.padding(20.dp),
                                            horizontalAlignment = Alignment.CenterHorizontally
                                        ) {
                                            Icon(
                                                Icons.Default.Warning,
                                                contentDescription = null,
                                                tint = colorTheme.primaryColor,
                                                modifier = Modifier.size(36.dp)
                                            )
                                            Spacer(Modifier.height(8.dp))
                                            Text(
                                                text = "Embed bloccato dal proprietario",
                                                color = Color.White,
                                                fontWeight = FontWeight.Bold,
                                                fontSize = 14.sp,
                                                textAlign = TextAlign.Center
                                            )
                                            Text(
                                                text = "Per evitare l'errore YouTube 153, apri il video direttamente su YouTube o guarda i trailer su IMDb.",
                                                color = Color.Gray,
                                                fontSize = 11.sp,
                                                textAlign = TextAlign.Center,
                                                modifier = Modifier.padding(top = 4.dp)
                                            )
                                            Spacer(Modifier.height(12.dp))
                                            Button(
                                                onClick = {
                                                    context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(ytWatchUrl)))
                                                },
                                                colors = ButtonDefaults.buttonColors(
                                                    containerColor = Color(0xFFDC2626),
                                                    contentColor = Color.White
                                                )
                                            ) {
                                                Icon(Icons.Default.PlayArrow, null, modifier = Modifier.size(16.dp))
                                                Spacer(Modifier.width(4.dp))
                                                Text("Apri su YouTube", fontWeight = FontWeight.Bold, fontSize = 12.sp)
                                            }
                                        }
                                    }

                                    ytId != null -> {
                                        val appReferer = remember(context) { "https://${context.packageName}/" }
                                        val loadKey = "$ytId|$useNocookie"
                                        val embedUrl = remember(ytId, useNocookie, appReferer) {
                                            buildYouTubeEmbedUrl(ytId, useNocookie, appReferer)
                                        }
                                        EmbeddedVideoWebView(
                                            loadKey = loadKey,
                                            embedUrl = embedUrl,
                                            refererUrl = appReferer,
                                            onOpenExternal = { uri ->
                                                try {
                                                    context.startActivity(Intent(Intent.ACTION_VIEW, uri))
                                                } catch (_: Exception) {
                                                }
                                            },
                                            modifier = Modifier.fillMaxSize()
                                        )
                                    }

                                    !clipUrl.isNullOrBlank() && !SoundtrackService.isImdbHtmlPageUrl(clipUrl) -> {
                                        val appReferer = remember(context) { "https://${context.packageName}/" }
                                        val nonYtEmbed = remember(clipUrl, isDirect) { normalizeOtherEmbedUrl(clipUrl) }
                                        EmbeddedVideoWebView(
                                            loadKey = nonYtEmbed,
                                            embedUrl = nonYtEmbed,
                                            refererUrl = appReferer,
                                            onOpenExternal = { uri ->
                                                try {
                                                    context.startActivity(Intent(Intent.ACTION_VIEW, uri))
                                                } catch (_: Exception) {
                                                }
                                            },
                                            modifier = Modifier.fillMaxSize()
                                        )
                                    }

                                    else -> {
                                        Column(
                                            modifier = Modifier.padding(20.dp),
                                            horizontalAlignment = Alignment.CenterHorizontally
                                        ) {
                                            Text("Nessun video incorporabile configurato", color = Color.Gray, fontSize = 13.sp)
                                            Spacer(Modifier.height(10.dp))
                                            Button(
                                                onClick = {
                                                    context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(ytWatchUrl)))
                                                },
                                                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFDC2626), contentColor = Color.White)
                                            ) {
                                                Text("Cerca su YouTube", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                            }
                                        }
                                    }
                                }
                            }

                            // Troubleshooting bar for Error 153
                            if (ytId != null) {
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .background(Color(0xFF141414))
                                        .padding(horizontal = 14.dp, vertical = 10.dp),
                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Text(
                                        text = "Errore 153 o video bloccato nel player?",
                                        fontSize = 11.sp,
                                        color = Color.Gray
                                    )
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        OutlinedButton(
                                            onClick = { useNocookie = !useNocookie },
                                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                            modifier = Modifier.height(32.dp)
                                        ) {
                                            Icon(Icons.Default.Refresh, null, tint = Color.White, modifier = Modifier.size(14.dp))
                                            Spacer(Modifier.width(4.dp))
                                            Text(
                                                text = if (useNocookie) "YouTube Standard" else "Prova Nocookie",
                                                color = Color.White,
                                                fontSize = 11.sp
                                            )
                                        }
                                        Button(
                                            onClick = {
                                                context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(ytWatchUrl)))
                                            },
                                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFDC2626), contentColor = Color.White),
                                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                            modifier = Modifier.height(32.dp)
                                        ) {
                                            Text("Apri su YouTube", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                            Spacer(Modifier.width(4.dp))
                                            Icon(Icons.Default.OpenInNew, null, modifier = Modifier.size(13.dp))
                                        }
                                    }
                                }
                            }
                        }
                    } else {
                        // SOUNDTRACK / SIGLA TAB
                        Column(
                            modifier = Modifier
                                .fillMaxSize()
                                .verticalScroll(rememberScrollState())
                                .padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            // Custom Search Input
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                OutlinedTextField(
                                    value = customQuery,
                                    onValueChange = { customQuery = it },
                                    placeholder = { Text("Cerca brano o compositore...", fontSize = 12.sp) },
                                    singleLine = true,
                                    leadingIcon = { Icon(Icons.Default.Search, null, modifier = Modifier.size(18.dp)) },
                                    colors = OutlinedTextFieldDefaults.colors(
                                        focusedTextColor = Color.White,
                                        unfocusedTextColor = Color.White,
                                        focusedBorderColor = colorTheme.primaryColor,
                                        unfocusedBorderColor = Color(0xFF333333)
                                    ),
                                    modifier = Modifier.weight(1f)
                                )
                                Button(
                                    onClick = {
                                        val q = customQuery.trim()
                                        if (q.isNotBlank() && !isLoadingTracks) {
                                            stopAndReleaseAudio()
                                            scope.launch {
                                                isLoadingTracks = true
                                                tracks = SoundtrackService.searchSoundtracks(
                                                    title = title,
                                                    originalTitle = originalTitle,
                                                    isSeries = isSeries,
                                                    customQuery = q
                                                )
                                                activeTrackIndex = 0
                                                isLoadingTracks = false
                                            }
                                        }
                                    },
                                    enabled = customQuery.isNotBlank() && !isLoadingTracks,
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = colorTheme.primaryColor,
                                        contentColor = colorTheme.onPrimaryColor
                                    )
                                ) {
                                    Text("Cerca", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                }
                            }

                            when {
                                isLoadingTracks -> {
                                    Box(
                                        modifier = Modifier.fillMaxWidth().padding(vertical = 32.dp),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                            CircularProgressIndicator(color = colorTheme.primaryColor)
                                            Spacer(Modifier.height(8.dp))
                                            Text(
                                                text = if (isSeries) "Ricerca sigla e colonna sonora..." else "Ricerca colonna sonora...",
                                                color = Color.LightGray,
                                                fontSize = 12.sp
                                            )
                                        }
                                    }
                                }

                                activeTrack != null -> {
                                    // Main Audio Card
                                    Surface(
                                        shape = RoundedCornerShape(16.dp),
                                        color = Color(0xFF151515),
                                        border = BorderStroke(1.dp, Color(0xFF2B2B2B))
                                    ) {
                                        Column(modifier = Modifier.fillMaxWidth().padding(14.dp)) {
                                            Row(
                                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                Box(
                                                    modifier = Modifier
                                                        .size(76.dp)
                                                        .clip(RoundedCornerShape(12.dp))
                                                        .background(Color(0xFF262626)),
                                                    contentAlignment = Alignment.Center
                                                ) {
                                                    if (activeTrack.artworkUrl.isNotBlank()) {
                                                        AsyncImage(
                                                            model = activeTrack.artworkUrl,
                                                            contentDescription = activeTrack.collectionName,
                                                            contentScale = ContentScale.Crop,
                                                            modifier = Modifier.fillMaxSize()
                                                        )
                                                    } else {
                                                        Icon(Icons.Default.MusicNote, null, tint = Color.Gray, modifier = Modifier.size(32.dp))
                                                    }
                                                }
                                                Column(modifier = Modifier.weight(1f)) {
                                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                                        Icon(Icons.Default.GraphicEq, null, tint = colorTheme.primaryColor, modifier = Modifier.size(13.dp))
                                                        Spacer(Modifier.width(4.dp))
                                                        Text(
                                                            "ANTEPRIMA AUDIO (30s)",
                                                            fontSize = 10.sp,
                                                            fontWeight = FontWeight.Black,
                                                            color = colorTheme.primaryColor
                                                        )
                                                    }
                                                    Spacer(Modifier.height(2.dp))
                                                    Text(
                                                        text = activeTrack.trackName,
                                                        fontSize = 15.sp,
                                                        fontWeight = FontWeight.ExtraBold,
                                                        color = Color.White,
                                                        maxLines = 2,
                                                        overflow = TextOverflow.Ellipsis
                                                    )
                                                    Text(
                                                        text = activeTrack.artistName,
                                                        fontSize = 12.sp,
                                                        fontWeight = FontWeight.SemiBold,
                                                        color = Color.LightGray,
                                                        maxLines = 1,
                                                        overflow = TextOverflow.Ellipsis
                                                    )
                                                    Text(
                                                        text = activeTrack.collectionName,
                                                        fontSize = 11.sp,
                                                        color = Color.Gray,
                                                        maxLines = 1,
                                                        overflow = TextOverflow.Ellipsis
                                                    )
                                                }
                                            }

                                            Spacer(Modifier.height(12.dp))

                                            Row(
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                                            ) {
                                                FilledIconButton(
                                                    onClick = { togglePlayCurrentTrack(activeTrack) },
                                                    colors = IconButtonDefaults.filledIconButtonColors(
                                                        containerColor = colorTheme.primaryColor,
                                                        contentColor = colorTheme.onPrimaryColor
                                                    ),
                                                    modifier = Modifier.size(42.dp).clip(CircleShape)
                                                ) {
                                                    if (isPreparingAudio) {
                                                        CircularProgressIndicator(
                                                            color = colorTheme.onPrimaryColor,
                                                            strokeWidth = 2.dp,
                                                            modifier = Modifier.size(18.dp)
                                                        )
                                                    } else {
                                                        Icon(
                                                            imageVector = if (isPlayingAudio) Icons.Default.Pause else Icons.Default.PlayArrow,
                                                            contentDescription = if (isPlayingAudio) "Pausa" else "Play"
                                                        )
                                                    }
                                                }

                                                Column(modifier = Modifier.weight(1f)) {
                                                    val safeDur = durationMs.coerceAtLeast(1000).toFloat()
                                                    Slider(
                                                        value = currentPosMs.toFloat().coerceIn(0f, safeDur),
                                                        onValueChange = { pos ->
                                                            currentPosMs = pos.toInt()
                                                            try {
                                                                mediaPlayer?.seekTo(pos.toInt())
                                                            } catch (_: Exception) {
                                                            }
                                                        },
                                                        valueRange = 0f..safeDur,
                                                        colors = SliderDefaults.colors(
                                                            thumbColor = colorTheme.primaryColor,
                                                            activeTrackColor = colorTheme.primaryColor
                                                        )
                                                    )
                                                    Row(
                                                        modifier = Modifier.fillMaxWidth(),
                                                        horizontalArrangement = Arrangement.SpaceBetween
                                                    ) {
                                                        Text(formatMs(currentPosMs), fontSize = 10.sp, color = Color.Gray)
                                                        Text(formatMs(durationMs), fontSize = 10.sp, color = Color.Gray)
                                                    }
                                                }
                                            }
                                        }
                                    }

                                    // Other tracks list
                                    if (tracks.size > 1) {
                                        Text(
                                            text = "ALTRE TRACCE (${tracks.size})",
                                            fontSize = 10.sp,
                                            fontWeight = FontWeight.Black,
                                            color = Color.Gray
                                        )
                                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                            tracks.forEachIndexed { idx, track ->
                                                val isSel = idx == activeTrackIndex
                                                Row(
                                                    modifier = Modifier
                                                        .fillMaxWidth()
                                                        .clip(RoundedCornerShape(12.dp))
                                                        .background(if (isSel) colorTheme.primaryColor.copy(alpha = 0.14f) else Color(0xFF141414))
                                                        .border(
                                                            1.dp,
                                                            if (isSel) colorTheme.primaryColor.copy(alpha = 0.55f) else Color(0xFF242424),
                                                            RoundedCornerShape(12.dp)
                                                        )
                                                        .clickable {
                                                            if (idx == activeTrackIndex) {
                                                                togglePlayCurrentTrack(track)
                                                            } else {
                                                                activeTrackIndex = idx
                                                                playPreviewUrl(track.previewUrl)
                                                            }
                                                        }
                                                        .padding(8.dp),
                                                    verticalAlignment = Alignment.CenterVertically,
                                                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                                                ) {
                                                    Box(
                                                        modifier = Modifier
                                                            .size(38.dp)
                                                            .clip(RoundedCornerShape(8.dp))
                                                            .background(Color(0xFF222222)),
                                                        contentAlignment = Alignment.Center
                                                    ) {
                                                        if (track.artworkUrl.isNotBlank()) {
                                                            AsyncImage(
                                                                model = track.artworkUrl,
                                                                contentDescription = null,
                                                                contentScale = ContentScale.Crop,
                                                                modifier = Modifier.fillMaxSize()
                                                            )
                                                        } else {
                                                            Icon(Icons.Default.MusicNote, null, tint = Color.Gray, modifier = Modifier.size(18.dp))
                                                        }
                                                    }
                                                    Column(modifier = Modifier.weight(1f)) {
                                                        Text(
                                                            text = track.trackName,
                                                            fontSize = 12.sp,
                                                            fontWeight = FontWeight.Bold,
                                                            color = Color.White,
                                                            maxLines = 1,
                                                            overflow = TextOverflow.Ellipsis
                                                        )
                                                        Text(
                                                            text = "${track.artistName} · ${track.collectionName}",
                                                            fontSize = 10.sp,
                                                            color = Color.Gray,
                                                            maxLines = 1,
                                                            overflow = TextOverflow.Ellipsis
                                                        )
                                                    }
                                                    Icon(
                                                        imageVector = if (isSel && isPlayingAudio) Icons.Default.Pause else Icons.Default.PlayArrow,
                                                        contentDescription = null,
                                                        tint = if (isSel) colorTheme.primaryColor else Color.White,
                                                        modifier = Modifier.size(20.dp)
                                                    )
                                                }
                                            }
                                        }
                                    }
                                }

                                else -> {
                                    Surface(
                                        shape = RoundedCornerShape(14.dp),
                                        color = Color(0xFF141414),
                                        border = BorderStroke(1.dp, Color(0xFF262626))
                                    ) {
                                        Column(
                                            modifier = Modifier.fillMaxWidth().padding(20.dp),
                                            horizontalAlignment = Alignment.CenterHorizontally
                                        ) {
                                            Icon(Icons.Default.MusicNote, null, tint = Color.Gray, modifier = Modifier.size(34.dp))
                                            Spacer(Modifier.height(8.dp))
                                            Text(
                                                "Nessuna anteprima trovata",
                                                color = Color.White,
                                                fontWeight = FontWeight.Bold,
                                                fontSize = 13.sp
                                            )
                                            Text(
                                                "Cerca per compositore qui sopra oppure ascolta l'album completo su Spotify o YouTube Music.",
                                                color = Color.Gray,
                                                fontSize = 11.sp,
                                                textAlign = TextAlign.Center,
                                                modifier = Modifier.padding(top = 4.dp)
                                            )
                                        }
                                    }
                                }
                            }

                            // Spotify & YouTube Music Links
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(top = 4.dp),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Button(
                                    onClick = {
                                        val url = SoundtrackService.getSpotifySearchUrl(originalTitle ?: title, isSeries)
                                        context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                                    },
                                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1DB954), contentColor = Color.Black),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Text("Spotify", fontWeight = FontWeight.ExtraBold, fontSize = 12.sp)
                                    Spacer(Modifier.width(4.dp))
                                    Icon(Icons.Default.OpenInNew, null, modifier = Modifier.size(13.dp))
                                }
                                Button(
                                    onClick = {
                                        val url = SoundtrackService.getYouTubeMusicSearchUrl(title, isSeries)
                                        context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                                    },
                                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFDC2626), contentColor = Color.White),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Text("YT Music", fontWeight = FontWeight.Bold, fontSize = 12.sp)
                                    Spacer(Modifier.width(4.dp))
                                    Icon(Icons.Default.OpenInNew, null, modifier = Modifier.size(13.dp))
                                }
                            }
                        }
                    }
                }

                HorizontalDivider(color = Color(0xFF222222))

                // Bottom Footer Actions
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Button(
                        onClick = {
                            context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(imdbGalleryUrl)))
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFF5C518), contentColor = Color.Black)
                    ) {
                        Text("IMDb Trailer", fontWeight = FontWeight.Black, fontSize = 12.sp)
                        Spacer(Modifier.width(4.dp))
                        Icon(Icons.Default.OpenInNew, null, modifier = Modifier.size(14.dp))
                    }

                    if (!clipUrl.isNullOrBlank()) {
                        OutlinedButton(
                            onClick = {
                                context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(clipUrl)))
                            }
                        ) {
                            Text("Apri Sorgente", color = Color.White, fontSize = 12.sp)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun TabPill(
    label: String,
    selected: Boolean,
    colorTheme: ColorThemeConfig,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .clip(RoundedCornerShape(10.dp))
            .background(if (selected) colorTheme.primaryColor else Color(0xFF1F1F1F))
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 7.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp)
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = if (selected) colorTheme.onPrimaryColor else Color.LightGray,
            modifier = Modifier.size(15.dp)
        )
        Text(
            text = label,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            color = if (selected) colorTheme.onPrimaryColor else Color.LightGray
        )
    }
}

private fun formatMs(ms: Int): String {
    val totalSec = (ms / 1000).coerceAtLeast(0)
    val m = totalSec / 60
    val s = totalSec % 60
    return "$m:${s.toString().padStart(2, '0')}"
}

@Composable
private fun EmbeddedVideoWebView(
    loadKey: String,
    embedUrl: String,
    refererUrl: String,
    onOpenExternal: (Uri) -> Unit,
    modifier: Modifier = Modifier
) {
    AndroidView(
        factory = { ctx ->
            WebView(ctx).apply {
                setBackgroundColor(android.graphics.Color.BLACK)
                settings.apply {
                    javaScriptEnabled = true
                    domStorageEnabled = true
                    mediaPlaybackRequiresUserGesture = false
                    useWideViewPort = true
                    loadWithOverviewMode = true
                    mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
                }
                CookieManager.getInstance().apply {
                    setAcceptCookie(true)
                    setAcceptThirdPartyCookies(this@apply, true)
                }
                webChromeClient = WebChromeClient()
                webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(
                        view: WebView?,
                        request: WebResourceRequest?
                    ): Boolean {
                        val targetUri = request?.url ?: return false
                        val targetStr = targetUri.toString()
                        val isInternalAuthOrEmbed =
                            targetStr.contains("/embed/", ignoreCase = true) ||
                                targetStr.contains("consent.youtube.", ignoreCase = true) ||
                                targetStr.contains("consent.google.", ignoreCase = true) ||
                                targetStr.contains("accounts.google.", ignoreCase = true)
                        if (request.isForMainFrame && request.hasGesture() && !isInternalAuthOrEmbed &&
                            (targetUri.scheme == "http" || targetUri.scheme == "https")
                        ) {
                            onOpenExternal(targetUri)
                            return true
                        }
                        return false
                    }
                }
                tag = loadKey
                loadUrl(embedUrl, mapOf("Referer" to refererUrl))
            }
        },
        update = { webView ->
            if (webView.tag != loadKey) {
                webView.tag = loadKey
                webView.loadUrl(embedUrl, mapOf("Referer" to refererUrl))
            }
        },
        onRelease = { webView ->
            webView.stopLoading()
            webView.loadUrl("about:blank")
            webView.destroy()
        },
        modifier = modifier
    )
}

private fun buildYouTubeEmbedUrl(
    videoId: String,
    useNocookie: Boolean,
    refererUrl: String
): String {
    val host = if (useNocookie) "https://www.youtube-nocookie.com" else "https://www.youtube.com"
    val encodedRef = Uri.encode(refererUrl)
    return "$host/embed/$videoId?rel=0&playsinline=1&modestbranding=1&fs=1&widget_referrer=$encodedRef"
}

private fun normalizeOtherEmbedUrl(url: String): String {
    val trimmed = url.trim()
    val imdbMatch = Regex("(vi\\d+)").find(trimmed)
    if (trimmed.contains("imdb.com", ignoreCase = true) && imdbMatch != null) {
        return "https://www.imdb.com/videoembed/${imdbMatch.groupValues[1]}"
    }
    val vimeoMatch = Regex("vimeo\\.com/(\\d+)").find(trimmed)
    if (vimeoMatch != null) {
        return "https://player.vimeo.com/video/${vimeoMatch.groupValues[1]}"
    }
    return trimmed
}
