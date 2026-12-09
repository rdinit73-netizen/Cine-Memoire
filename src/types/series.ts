import { WatchLocation, MovieCompanion } from './movie';

export type SeriesStatus = 'watching' | 'completed' | 'on_hold' | 'dropped' | 'watchlist';

export interface SeriesEpisode {
  season: number;
  episode: number;
  title: string;
  synopsis?: string;
  runtimeMinutes?: number;
  airDate?: string;
}

export interface TVSeries {
  id: string;
  title: string;
  originalTitle?: string;
  creator: string; // Creatore o showrunner
  cast?: string;
  country?: string;
  yearStart: number;
  yearEnd?: number; // undefined se ancora in corso
  currentSeason: number; // es. 2
  currentEpisode: number; // es. 5
  totalSeasons?: number; // es. 5
  totalEpisodes?: number; // es. 62
  episodesInCurrentSeason?: number; // es. 10
  episodesPerSeason?: number[]; // Numero puntate esatto per ogni stagione (indice 0 = Stagione 1)
  episodes?: SeriesEpisode[]; // Trame singole puntate
  runtimeMinutes?: number; // Durata media puntata
  synopsis?: string; // Trama totale della serie
  imdbRating?: number;
  genres: string[];
  posterUrl: string;
  backdropUrl?: string;
  status: SeriesStatus;
  rating: number; // 0 to 5
  platform: WatchLocation; // Netflix, Disney+, Prime Video, Sky, etc.
  companions?: MovieCompanion;
  lastWatchedDate?: string; // YYYY-MM-DD
  review?: string;
  favoriteQuote?: string;
  favoriteScene?: string;
  sceneClipUrl?: string; // Clip/Trailer da IMDb o YouTube
  sceneTitle?: string;
  imdbId?: string; // es. tt0903747
  imdbUrl?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface QuickSeriesCatalogItem {
  title: string;
  originalTitle: string;
  creator: string;
  cast?: string;
  country?: string;
  yearStart: number;
  yearEnd?: number;
  currentSeason: number;
  currentEpisode: number;
  totalSeasons: number;
  totalEpisodes: number;
  episodesInCurrentSeason?: number;
  episodesPerSeason?: number[];
  episodes?: SeriesEpisode[];
  runtimeMinutes?: number;
  synopsis?: string;
  imdbRating?: number;
  genres: string[];
  posterUrl: string;
  platform: WatchLocation;
  status: SeriesStatus;
  rating: number;
  favoriteQuote?: string;
  favoriteScene?: string;
  sceneClipUrl?: string;
  sceneTitle?: string;
  imdbId?: string;
  imdbUrl?: string;
  review?: string;
  tags: string[];
}

export interface SeriesReleaseAlert {
  seriesId: string;
  seriesTitle: string;
  posterUrl: string;
  platform: WatchLocation;
  currentStatus: SeriesStatus;
  currentSeason: number;
  currentEpisode: number;
  savedSeasons: number;
  savedEpisodesCount: number;
  latestAiredSeason: number;
  updatedPerSeason: number[];
  updatedTotalSeasons: number;
  updatedTotalEpisodes: number;
  newSeasonsCount: number;
  newEpisodesCount: number;
  latestEpisodeSeason: number;
  latestEpisodeNumber: number;
  latestEpisodeTitle?: string;
  latestEpisodeSynopsis?: string;
  latestEpisodeAirDate?: string;
  newEpisodes: SeriesEpisode[];
  signature: string;
}

