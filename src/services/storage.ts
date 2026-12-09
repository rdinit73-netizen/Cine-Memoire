import { Movie } from '../types/movie';
import { TVSeries } from '../types/series';
import { DEFAULT_MOVIES } from '../data/defaultMovies';
import { DEFAULT_SERIES } from '../data/defaultSeries';
import { repairLegacyClipUrl } from '../utils/sceneHelper';

const STORAGE_KEY = 'cinememoir_movies_v1';
const SERIES_STORAGE_KEY = 'cinememoir_series_v1';
const THEME_KEY = 'cinememoir_theme_v1';
const SERIES_ALERTS_DISMISSED_KEY = 'cinememoir_dismissed_series_alerts_v1';

export function getEpisodesForSeason(
  series: Pick<TVSeries, 'episodesPerSeason' | 'episodesInCurrentSeason' | 'currentSeason'>,
  season: number
): number | undefined {
  const idx = season - 1;
  if (series.episodesPerSeason && idx >= 0 && series.episodesPerSeason[idx] && series.episodesPerSeason[idx] > 0) {
    return series.episodesPerSeason[idx];
  }
  if (series.episodesInCurrentSeason && series.episodesInCurrentSeason > 0) {
    return series.episodesInCurrentSeason;
  }
  return undefined;
}

export function clampSeriesProgress(
  series: Pick<TVSeries, 'totalSeasons' | 'episodesPerSeason' | 'episodesInCurrentSeason' | 'currentSeason'>,
  targetSeason: number,
  targetEpisode: number
): { season: number; episode: number; episodesInSeason?: number } {
  let season = Math.max(1, targetSeason || 1);
  if (series.totalSeasons && series.totalSeasons > 0) {
    season = Math.min(season, series.totalSeasons);
  }
  const episodesInSeason = getEpisodesForSeason(series, season);
  let episode = Math.max(1, targetEpisode || 1);
  if (episodesInSeason && episodesInSeason > 0) {
    episode = Math.min(episode, episodesInSeason);
  }
  return { season, episode, episodesInSeason };
}

export const MovieStorage = {
  getMovies(): Movie[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data === null) {
        // Initialize with default rich sample dataset on first launch only
        this.saveMovies(DEFAULT_MOVIES);
        return DEFAULT_MOVIES;
      }
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        if (parsed.length === 0) {
          return [];
        }
        // Backfill richer fields and sceneClipUrl from DEFAULT_MOVIES if absent
        const enriched = parsed.map((m: Movie) => {
          const def = DEFAULT_MOVIES.find(
            (d) => d.id === m.id || d.title.toLowerCase() === m.title.toLowerCase()
          );
          if (!def) return m;
          return {
            ...m,
            sceneClipUrl: repairLegacyClipUrl(m.sceneClipUrl) || def.sceneClipUrl,
            sceneTitle: m.sceneTitle || def.sceneTitle,
            cast: m.cast || def.cast,
            country: m.country || def.country,
            synopsis: m.synopsis || def.synopsis,
            imdbRating: m.imdbRating ?? def.imdbRating,
            imdbId: m.imdbId || def.imdbId,
            imdbUrl: m.imdbUrl || def.imdbUrl,
          };
        });
        return enriched;
      }
      return DEFAULT_MOVIES;
    } catch (e) {
      console.warn('Failed to read from localStorage, using in-memory defaults:', e);
      return DEFAULT_MOVIES;
    }
  },

  saveMovies(movies: Movie[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(movies));
      // Dispatch custom event for cross-component sync
      window.dispatchEvent(new Event('cinememoir_storage_updated'));
    } catch (e) {
      console.error('Failed to save movies to localStorage:', e);
    }
  },

  addMovie(movie: Omit<Movie, 'id' | 'createdAt' | 'updatedAt'>): Movie {
    const movies = this.getMovies();
    const now = new Date().toISOString();
    const newMovie: Movie = {
      ...movie,
      id: `movie-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      createdAt: now,
      updatedAt: now,
    };
    const updated = [newMovie, ...movies];
    this.saveMovies(updated);
    return newMovie;
  },

  updateMovie(id: string, updates: Partial<Movie>): Movie | null {
    const movies = this.getMovies();
    const index = movies.findIndex((m) => m.id === id);
    if (index === -1) return null;

    const updatedMovie: Movie = {
      ...movies[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    movies[index] = updatedMovie;
    this.saveMovies(movies);
    return updatedMovie;
  },

  deleteMovie(id: string): boolean {
    const movies = this.getMovies();
    const filtered = movies.filter((m) => m.id !== id);
    if (filtered.length !== movies.length) {
      this.saveMovies(filtered);
      return true;
    }
    return false;
  },

  resetDefaults(): Movie[] {
    this.saveMovies(DEFAULT_MOVIES);
    return DEFAULT_MOVIES;
  },

  // =================== TV SERIES PERSISTENCE ===================
  getSeries(): TVSeries[] {
    try {
      const data = localStorage.getItem(SERIES_STORAGE_KEY);
      if (data === null) {
        this.saveSeries(DEFAULT_SERIES);
        return DEFAULT_SERIES;
      }
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        if (parsed.length === 0) {
          return [];
        }
        return parsed.map((s: TVSeries) => {
          const def = DEFAULT_SERIES.find(
            (d) => d.id === s.id || d.title.toLowerCase() === s.title.toLowerCase()
          );
          const healedBase =
            s.id === 'series-boris' && s.imdbId === 'tt1036329'
              ? { ...s, imdbId: 'tt1020116', imdbUrl: 'https://www.imdb.com/title/tt1020116/' }
              : s;
          const merged = def
            ? {
                ...healedBase,
                sceneClipUrl:
                  healedBase.sceneClipUrl && !healedBase.sceneClipUrl.includes('videogallery')
                    ? repairLegacyClipUrl(healedBase.sceneClipUrl)
                    : def.sceneClipUrl,
                sceneTitle: healedBase.sceneTitle || def.sceneTitle,
                episodesPerSeason: healedBase.episodesPerSeason || def.episodesPerSeason,
                episodes:
                  healedBase.episodes && healedBase.episodes.length > 0
                    ? healedBase.episodes
                    : def.episodes,
                cast: healedBase.cast || def.cast,
                country: healedBase.country || def.country,
                synopsis: healedBase.synopsis || def.synopsis,
                runtimeMinutes: healedBase.runtimeMinutes ?? def.runtimeMinutes,
                imdbRating: healedBase.imdbRating ?? def.imdbRating,
              }
            : {
                ...healedBase,
                sceneClipUrl: repairLegacyClipUrl(healedBase.sceneClipUrl),
              };
          const clamped = clampSeriesProgress(merged, merged.currentSeason, merged.currentEpisode);
          return {
            ...merged,
            currentSeason: clamped.season,
            currentEpisode: clamped.episode,
            episodesInCurrentSeason: clamped.episodesInSeason ?? merged.episodesInCurrentSeason,
          };
        });
      }
      return DEFAULT_SERIES;
    } catch (e) {
      console.warn('Failed to read series from localStorage:', e);
      return DEFAULT_SERIES;
    }
  },

  saveSeries(series: TVSeries[]): void {
    try {
      localStorage.setItem(SERIES_STORAGE_KEY, JSON.stringify(series));
      window.dispatchEvent(new Event('cinememoir_series_updated'));
    } catch (e) {
      console.error('Failed to save series to localStorage:', e);
    }
  },

  addSeries(seriesData: Omit<TVSeries, 'id' | 'createdAt' | 'updatedAt'>): TVSeries {
    const list = this.getSeries();
    const now = new Date().toISOString();
    const clamped = clampSeriesProgress(seriesData, seriesData.currentSeason, seriesData.currentEpisode);
    const newSeries: TVSeries = {
      ...seriesData,
      currentSeason: clamped.season,
      currentEpisode: clamped.episode,
      episodesInCurrentSeason: clamped.episodesInSeason ?? seriesData.episodesInCurrentSeason,
      id: `series-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      createdAt: now,
      updatedAt: now,
    };
    const updated = [newSeries, ...list];
    this.saveSeries(updated);
    return newSeries;
  },

  updateSeries(id: string, updates: Partial<TVSeries>): TVSeries | null {
    const list = this.getSeries();
    const index = list.findIndex((s) => s.id === id);
    if (index === -1) return null;

    const merged = {
      ...list[index],
      ...updates,
    };
    const clamped = clampSeriesProgress(merged, merged.currentSeason, merged.currentEpisode);

    const updatedSeries: TVSeries = {
      ...merged,
      currentSeason: clamped.season,
      currentEpisode: clamped.episode,
      episodesInCurrentSeason: clamped.episodesInSeason ?? merged.episodesInCurrentSeason,
      updatedAt: new Date().toISOString(),
    };

    list[index] = updatedSeries;
    this.saveSeries(list);
    return updatedSeries;
  },

  deleteSeries(id: string): boolean {
    const list = this.getSeries();
    const filtered = list.filter((s) => s.id !== id);
    if (filtered.length !== list.length) {
      this.saveSeries(filtered);
      return true;
    }
    return false;
  },

  /**
   * One-tap increment episode (+1 puntata)
   * Strictly respects episodes per season: never exceeds season max.
   * At the last episode of a season, pressing +1 advances to next season E01.
   * At the final episode of the final season, stays clamped and marks completed.
   */
  incrementEpisode(id: string): TVSeries | null {
    const list = this.getSeries();
    const index = list.findIndex((s) => s.id === id);
    if (index === -1) return null;

    const item = list[index];
    const currentSeason = Math.max(1, item.currentSeason || 1);
    const maxEpInSeason = getEpisodesForSeason(item, currentSeason);
    const currentEp = Math.max(1, item.currentEpisode || 1);

    let nextEp = currentEp + 1;
    let nextSeason = currentSeason;
    let nextStatus = item.status === 'watchlist' ? 'watching' : item.status;
    let nextEpisodesInSeason = maxEpInSeason;

    if (maxEpInSeason && maxEpInSeason > 0 && nextEp > maxEpInSeason) {
      if (item.totalSeasons && item.totalSeasons > 0 && currentSeason >= item.totalSeasons) {
        // Last episode of final season: clamp to season max and mark completed
        nextSeason = item.totalSeasons;
        nextEp = maxEpInSeason;
        nextStatus = 'completed';
      } else {
        // Advance to next season, Episode 1
        nextSeason = currentSeason + 1;
        nextEp = 1;
        nextEpisodesInSeason = getEpisodesForSeason(item, nextSeason) ?? maxEpInSeason;
      }
    }

    const updated: TVSeries = {
      ...item,
      currentSeason: nextSeason,
      currentEpisode: nextEp,
      episodesInCurrentSeason: nextEpisodesInSeason ?? item.episodesInCurrentSeason,
      status: nextStatus,
      lastWatchedDate: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString(),
    };

    list[index] = updated;
    this.saveSeries(list);
    return updated;
  },

  resetSeriesDefaults(): TVSeries[] {
    this.saveSeries(DEFAULT_SERIES);
    return DEFAULT_SERIES;
  },

  clearMovies(): Movie[] {
    this.saveMovies([]);
    return [];
  },

  clearSeries(): TVSeries[] {
    this.saveSeries([]);
    try {
      localStorage.removeItem(SERIES_ALERTS_DISMISSED_KEY);
    } catch {
      // ignore
    }
    return [];
  },

  clearAllArchives(): void {
    this.clearMovies();
    this.clearSeries();
  },

  exportDatabaseJSON(): string {
    const movies = this.getMovies();
    const series = this.getSeries();
    const backup = {
      app: 'CineMemoir',
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      recordCount: movies.length,
      seriesCount: series.length,
      movies,
      series,
    };
    return JSON.stringify(backup, null, 2);
  },

  importDatabaseJSON(jsonString: string): { success: boolean; count: number; seriesCount?: number; error?: string } {
    try {
      const parsed = JSON.parse(jsonString);
      const rawMovies: unknown = Array.isArray(parsed) ? parsed : parsed?.movies;
      const rawSeries: unknown = !Array.isArray(parsed) ? parsed?.series : undefined;

      const hasMoviesArray = Array.isArray(rawMovies);
      const hasSeriesArray = Array.isArray(rawSeries);

      if (!hasMoviesArray && !hasSeriesArray) {
        return { success: false, count: 0, error: 'Formato JSON non valido: array mancante' };
      }

      const validMovies = hasMoviesArray
        ? (rawMovies as Movie[]).filter(
            (m) => m && typeof m.title === 'string' && typeof m.director === 'string'
          )
        : [];
      const validSeries = hasSeriesArray
        ? (rawSeries as TVSeries[]).filter(
            (s) => s && typeof s.title === 'string' && typeof s.creator === 'string'
          )
        : [];

      if (hasMoviesArray && validMovies.length === 0 && (rawMovies as unknown[]).length > 0 && !hasSeriesArray) {
        return { success: false, count: 0, error: 'Nessun film valido trovato nel file' };
      }

      if (hasMoviesArray) {
        this.saveMovies(validMovies);
      }
      if (hasSeriesArray) {
        this.saveSeries(validSeries);
        try {
          localStorage.removeItem(SERIES_ALERTS_DISMISSED_KEY);
        } catch {
          // ignore
        }
      }

      return { success: true, count: validMovies.length, seriesCount: validSeries.length };
    } catch (e) {
      return { success: false, count: 0, error: (e as Error).message };
    }
  },

  getTheme(): 'dark' | 'light' {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
      return 'dark'; // Dark cinema mode default
    } catch {
      return 'dark';
    }
  },

  setTheme(theme: 'dark' | 'light'): void {
    try {
      localStorage.setItem(THEME_KEY, theme);
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } catch {
      // ignore
    }
  },

  getColorTheme(): import('../types/movie').ColorThemeId {
    try {
      const saved = localStorage.getItem('cinememoir_color_theme');
      if (saved) return saved as import('../types/movie').ColorThemeId;
      return 'amber';
    } catch {
      return 'amber';
    }
  },

  setColorTheme(theme: import('../types/movie').ColorThemeId): void {
    try {
      localStorage.setItem('cinememoir_color_theme', theme);
      window.dispatchEvent(new Event('cinememoir_theme_updated'));
    } catch {
      // ignore
    }
  },

  getCardLayout(): import('../types/movie').CardLayoutMode {
    try {
      const saved = localStorage.getItem('cinememoir_card_layout');
      if (saved === 'full' || saved === 'grid' || saved === 'list') {
        return saved as import('../types/movie').CardLayoutMode;
      }
      return 'full'; // Default to Full Width (A tutta larghezza) to resolve user's complaint!
    } catch {
      return 'full';
    }
  },

  setCardLayout(layout: import('../types/movie').CardLayoutMode): void {
    try {
      localStorage.setItem('cinememoir_card_layout', layout);
    } catch {
      // ignore
    }
  },

  getDismissedSeriesAlerts(): Record<string, string> {
    try {
      const raw = localStorage.getItem(SERIES_ALERTS_DISMISSED_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  },

  dismissSeriesAlert(seriesId: string, signature: string): void {
    try {
      const cur = this.getDismissedSeriesAlerts();
      cur[seriesId] = signature;
      localStorage.setItem(SERIES_ALERTS_DISMISSED_KEY, JSON.stringify(cur));
    } catch {
      // ignore
    }
  },

  clearDismissedSeriesAlert(seriesId: string): void {
    try {
      const cur = this.getDismissedSeriesAlerts();
      if (seriesId in cur) {
        delete cur[seriesId];
        localStorage.setItem(SERIES_ALERTS_DISMISSED_KEY, JSON.stringify(cur));
      }
    } catch {
      // ignore
    }
  },
};
