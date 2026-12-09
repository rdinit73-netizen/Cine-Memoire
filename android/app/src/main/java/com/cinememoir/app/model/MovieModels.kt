package com.cinememoir.app.model

enum class MovieStatus(val id: String, val label: String) {
    WATCHED("watched", "Film Visto"),
    WATCHLIST("watchlist", "Watchlist (Da vedere)"),
    WATCHING("watching", "In Visione")
}

enum class SeriesStatus(val id: String, val label: String) {
    WATCHING("watching", "In Visione"),
    COMPLETED("completed", "Completata"),
    ON_HOLD("on_hold", "In Pausa"),
    WATCHLIST("watchlist", "Da Iniziare"),
    DROPPED("dropped", "Abbandonata")
}

enum class ActiveTab(val id: String, val label: String) {
    DIARY("diary", "Film"),
    SERIES("series", "Serie TV"),
    LIBRARY("library", "Libreria"),
    STATS("stats", "Statistiche"),
    SETTINGS("settings", "Impostazioni")
}

enum class CardLayoutMode(val id: String, val label: String) {
    FULL("full", "Schede Complete"),
    GRID("grid", "Griglia Poster"),
    LIST("list", "Lista Compatta")
}

enum class ColorThemeId(val id: String) {
    AMBER("amber"),
    CRIMSON("crimson"),
    SAPPHIRE("sapphire"),
    EMERALD("emerald"),
    VIOLET("violet"),
    NOIR("noir"),
    ROSE("rose")
}

enum class SortOption(val id: String, val label: String) {
    DATE_DESC("date-desc", "Recenti (Data)"),
    DATE_ASC("date-asc", "Meno recenti"),
    RATING_DESC("rating-desc", "Voto più alto (★)"),
    RATING_ASC("rating-asc", "Voto più basso"),
    YEAR_DESC("year-desc", "Anno uscita"),
    TITLE_ASC("title-asc", "Alfabetico (A-Z)"),
    DURATION_DESC("duration-desc", "Durata maggiore")
}

data class Movie(
    val id: String,
    val title: String,
    val originalTitle: String? = null,
    val director: String,
    val cast: String? = null,
    val country: String? = null,
    val year: Int,
    val durationMinutes: Int,
    val genres: List<String>,
    val posterUrl: String,
    val backdropUrl: String? = null,
    val status: String = MovieStatus.WATCHED.id,
    val watchDate: String = "",
    val rewatchCount: Int = 1,
    val rating: Double = 0.0,
    val imdbRating: Double? = null,
    val location: String = "Cinema",
    val companions: String? = "Solo",
    val synopsis: String? = null,
    val review: String? = null,
    val favoriteQuote: String? = null,
    val favoriteScene: String? = null,
    val sceneClipUrl: String? = null,
    val sceneTitle: String? = null,
    val imdbId: String? = null,
    val imdbUrl: String? = null,
    val tags: List<String> = emptyList(),
    val createdAt: String = "",
    val updatedAt: String = ""
)

data class SeriesEpisode(
    val season: Int,
    val episode: Int,
    val title: String,
    val synopsis: String? = null,
    val runtimeMinutes: Int? = null,
    val airDate: String? = null
)

data class TVSeries(
    val id: String,
    val title: String,
    val originalTitle: String? = null,
    val creator: String,
    val cast: String? = null,
    val country: String? = null,
    val yearStart: Int,
    val yearEnd: Int? = null,
    val currentSeason: Int = 1,
    val currentEpisode: Int = 1,
    val totalSeasons: Int? = null,
    val totalEpisodes: Int? = null,
    val episodesInCurrentSeason: Int? = null,
    val episodesPerSeason: List<Int> = emptyList(),
    val episodes: List<SeriesEpisode> = emptyList(),
    val runtimeMinutes: Int? = null,
    val genres: List<String> = emptyList(),
    val posterUrl: String = "",
    val backdropUrl: String? = null,
    val status: String = SeriesStatus.WATCHING.id,
    val rating: Double = 0.0,
    val imdbRating: Double? = null,
    val platform: String = "Netflix",
    val companions: String? = "Solo",
    val lastWatchedDate: String? = null,
    val synopsis: String? = null,
    val review: String? = null,
    val favoriteQuote: String? = null,
    val favoriteScene: String? = null,
    val sceneClipUrl: String? = null,
    val sceneTitle: String? = null,
    val imdbId: String? = null,
    val imdbUrl: String? = null,
    val tags: List<String> = emptyList(),
    val createdAt: String = "",
    val updatedAt: String = ""
)

data class MovieSearchResult(
    val title: String,
    val originalTitle: String? = null,
    val director: String,
    val cast: String? = null,
    val country: String? = null,
    val year: Int,
    val durationMinutes: Int = 120,
    val genres: List<String> = listOf("Drammatico"),
    val posterUrl: String = "",
    val plotSummary: String? = null,
    val synopsis: String? = null,
    val imdbRating: Double? = null,
    val favoriteQuote: String? = null,
    val favoriteScene: String? = null,
    val sceneClipUrl: String? = null,
    val sceneTitle: String? = null,
    val imdbId: String? = null,
    val imdbUrl: String? = null,
    val source: String = "catalogo"
)

data class SeriesSearchResult(
    val title: String,
    val originalTitle: String? = null,
    val creator: String,
    val cast: String? = null,
    val country: String? = null,
    val yearStart: Int,
    val yearEnd: Int? = null,
    val totalSeasons: Int? = null,
    val totalEpisodes: Int? = null,
    val episodesInCurrentSeason: Int? = null,
    val episodesPerSeason: List<Int> = emptyList(),
    val episodes: List<SeriesEpisode> = emptyList(),
    val runtimeMinutes: Int? = null,
    val genres: List<String> = listOf("Serie TV"),
    val posterUrl: String = "",
    val platform: String? = "Netflix",
    val plotSummary: String? = null,
    val synopsis: String? = null,
    val imdbRating: Double? = null,
    val favoriteQuote: String? = null,
    val favoriteScene: String? = null,
    val sceneClipUrl: String? = null,
    val sceneTitle: String? = null,
    val imdbId: String? = null,
    val imdbUrl: String? = null,
    val source: String = "catalogo"
)

data class PosterOption(
    val url: String,
    val source: String,
    val label: String
)

data class SeriesReleaseAlert(
    val seriesId: String,
    val seriesTitle: String,
    val posterUrl: String,
    val platform: String,
    val currentStatus: String,
    val currentSeason: Int,
    val currentEpisode: Int,
    val savedSeasons: Int,
    val savedEpisodesCount: Int,
    val latestAiredSeason: Int,
    val updatedPerSeason: List<Int>,
    val updatedTotalSeasons: Int,
    val updatedTotalEpisodes: Int,
    val newSeasonsCount: Int,
    val newEpisodesCount: Int,
    val latestEpisodeSeason: Int,
    val latestEpisodeNumber: Int,
    val latestEpisodeTitle: String? = null,
    val latestEpisodeSynopsis: String? = null,
    val latestEpisodeAirDate: String? = null,
    val newEpisodes: List<SeriesEpisode> = emptyList(),
    val signature: String
)
