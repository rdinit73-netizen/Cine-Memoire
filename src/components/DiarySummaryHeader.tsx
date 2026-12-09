import React from 'react';
import {
  Film,
  Clock,
  Star,
  Award,
  Play,
  Calendar,
  Sparkles,
  TrendingUp,
  MapPin,
  Quote
} from 'lucide-react';
import { Movie, ColorThemeId } from '../types/movie';
import { getColorTheme } from '../data/colorThemes';
import { PosterPreviewItem } from './PosterLightboxModal';

interface DiarySummaryHeaderProps {
  movies: Movie[];
  themeId?: ColorThemeId;
  onPlayScene?: (movie: Movie) => void;
  onSelectMovie?: (movie: Movie) => void;
  onPreviewPoster?: (poster: PosterPreviewItem) => void;
}

export const DiarySummaryHeader: React.FC<DiarySummaryHeaderProps> = ({
  movies,
  themeId = 'amber',
  onPlayScene,
  onSelectMovie,
  onPreviewPoster,
}) => {
  const currentTheme = getColorTheme(themeId);
  const watchedMovies = movies.filter((m) => m.status === 'watched');

  if (watchedMovies.length === 0) return null;

  // Total watch duration
  const totalMinutes = watchedMovies.reduce((acc, m) => acc + (m.durationMinutes || 0), 0);
  const totalHours = Math.round((totalMinutes / 60) * 10) / 10;

  // Average rating
  const ratedMovies = watchedMovies.filter((m) => m.rating > 0);
  const avgRating = ratedMovies.length > 0
    ? (ratedMovies.reduce((acc, m) => acc + m.rating, 0) / ratedMovies.length).toFixed(1)
    : '—';

  // Top Director
  const directorCounts: Record<string, number> = {};
  watchedMovies.forEach((m) => {
    if (m.director) {
      directorCounts[m.director] = (directorCounts[m.director] || 0) + 1;
    }
  });
  const topDirectorEntry = Object.entries(directorCounts).sort((a, b) => b[1] - a[1])[0];
  const topDirector = topDirectorEntry ? `${topDirectorEntry[0]} (${topDirectorEntry[1]} film)` : '—';

  // Most recent watched movie with a scene or quote
  const sortedRecent = [...watchedMovies].sort((a, b) =>
    (b.watchDate || '').localeCompare(a.watchDate || '')
  );
  const latestMovie = sortedRecent[0];

  // Genre breakdown
  const genreCounts: Record<string, number> = {};
  watchedMovies.forEach((m) => {
    m.genres?.forEach((g) => {
      genreCounts[g] = (genreCounts[g] || 0) + 1;
    });
  });
  const topGenres = Object.entries(genreCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  return (
    <div className="rounded-3xl border border-neutral-200/90 bg-gradient-to-br from-white to-neutral-50/80 p-4 sm:p-6 shadow-sm dark:border-neutral-800/90 dark:from-neutral-900/90 dark:to-neutral-950/90 transition-all space-y-4 sm:space-y-5">
      {/* Header title & badge */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-xl shrink-0"
            style={{
              backgroundColor: `${currentTheme.primaryHex}20`,
              color: currentTheme.primaryHex,
            }}
          >
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black tracking-tight text-neutral-900 dark:text-white">
              Riepilogo del Tuo Diario di Visione
            </h2>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Panoramica sintetica della tua cinefilia e delle visioni registrate
            </p>
          </div>
        </div>

        <span
          className="text-xs font-bold px-3 py-1 rounded-xl"
          style={{
            backgroundColor: `${currentTheme.primaryHex}15`,
            color: currentTheme.primaryHex,
          }}
        >
          {watchedMovies.length} film a diario
        </span>
      </div>

      {/* 4 Stat KPIs in compact row for smartphone & desktop */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        {/* KPI 1: Film visti */}
        <div className="rounded-2xl border border-neutral-200/70 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900/70">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
            <Film className="h-3.5 w-3.5 text-neutral-400" />
            <span>Visioni Totali</span>
          </div>
          <p className="mt-1 text-xl sm:text-2xl font-black font-tabular text-neutral-900 dark:text-white">
            {watchedMovies.length}
          </p>
          <span className="text-[10px] text-neutral-400 font-medium">film registrati</span>
        </div>

        {/* KPI 2: Ore di cinema */}
        <div className="rounded-2xl border border-neutral-200/70 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900/70">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
            <Clock className="h-3.5 w-3.5 text-neutral-400" />
            <span>Tempo Speso</span>
          </div>
          <p className="mt-1 text-xl sm:text-2xl font-black font-tabular text-neutral-900 dark:text-white">
            {totalHours}h
          </p>
          <span className="text-[10px] text-neutral-400 font-medium">in sala e streaming</span>
        </div>

        {/* KPI 3: Voto medio */}
        <div className="rounded-2xl border border-neutral-200/70 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900/70">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
            <Star className="h-3.5 w-3.5 fill-current text-amber-500" />
            <span>Voto Medio</span>
          </div>
          <p className="mt-1 text-xl sm:text-2xl font-black font-tabular text-amber-500 dark:text-amber-400">
            {avgRating}★
          </p>
          <span className="text-[10px] text-neutral-400 font-medium">su 5.0 stelle</span>
        </div>

        {/* KPI 4: Regista preferito */}
        <div className="rounded-2xl border border-neutral-200/70 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900/70">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
            <Award className="h-3.5 w-3.5 text-neutral-400" />
            <span>Regista Più Visto</span>
          </div>
          <p className="mt-1 text-xs sm:text-sm font-bold text-neutral-900 dark:text-white truncate">
            {topDirector}
          </p>
          <span className="text-[10px] text-neutral-400 font-medium">nel tuo diario</span>
        </div>
      </div>

      {/* Latest Highlight Banner with Scene & Quote preview */}
      {latestMovie && (
        <div className="rounded-2xl border border-neutral-200 bg-white p-3.5 sm:p-4 dark:border-neutral-800 dark:bg-neutral-900/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {latestMovie.posterUrl?.trim() ? (
              <img
                src={latestMovie.posterUrl.trim()}
                alt={latestMovie.title}
                onClick={() => {
                  if (onPreviewPoster && latestMovie.posterUrl?.trim()) {
                    onPreviewPoster({
                      url: latestMovie.posterUrl.trim(),
                      title: latestMovie.title,
                      subtitle: `${latestMovie.year} · ${latestMovie.director}`,
                    });
                  }
                }}
                title="Clicca per ingrandire la locandina"
                className="h-14 w-10 sm:h-16 sm:w-12 rounded-xl object-cover bg-neutral-950 shrink-0 shadow-sm cursor-zoom-in hover:scale-105 transition-transform"
              />
            ) : (
              <div className="flex h-14 w-10 sm:h-16 sm:w-12 rounded-xl bg-neutral-900 text-amber-400 items-center justify-center shrink-0 shadow-sm">
                <Film className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                Ultimo film visto nel diario ({latestMovie.watchDate ? new Date(latestMovie.watchDate).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }) : 'Recente'})
              </span>
              <h4
                onClick={() => onSelectMovie && onSelectMovie(latestMovie)}
                className="text-sm sm:text-base font-bold text-neutral-900 dark:text-white truncate hover:underline cursor-pointer"
              >
                {latestMovie.title}{' '}
                <span className="text-xs font-normal text-neutral-500">
                  ({latestMovie.year}) · Regia di {latestMovie.director}
                </span>
              </h4>
              {latestMovie.favoriteQuote ? (
                <p className="text-xs italic text-neutral-600 dark:text-neutral-300 truncate font-serif-quote mt-0.5">
                  “{latestMovie.favoriteQuote}”
                </p>
              ) : (
                <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                  {latestMovie.review || latestMovie.genres.join(', ')}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            {/* Play Scene Button */}
            <button
              onClick={() => onPlayScene && onPlayScene(latestMovie)}
              className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-neutral-950 shadow-sm transition-all active:scale-95"
              style={{ backgroundColor: currentTheme.primaryHex }}
              title="Guarda la scena iconica di questo film"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Guarda Scena</span>
            </button>

            <button
              onClick={() => onSelectMovie && onSelectMovie(latestMovie)}
              className="rounded-xl border border-neutral-300 dark:border-neutral-700 px-3 py-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              Apri Scheda
            </button>
          </div>
        </div>
      )}

      {/* Top genres distribution bar */}
      {topGenres.length > 0 && (
        <div className="pt-1 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider mr-1">
            Generi più visti:
          </span>
          {topGenres.map(([genre, count]) => (
            <span
              key={genre}
              className="rounded-lg bg-neutral-100 px-2.5 py-1 text-[11px] font-semibold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
            >
              {genre} ({count})
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
