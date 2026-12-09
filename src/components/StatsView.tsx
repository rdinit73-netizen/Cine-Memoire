import React from 'react';
import { BarChart3, Clock, Star, Film, Award, MapPin, Quote, Repeat, Sparkles } from 'lucide-react';
import { Movie } from '../types/movie';

interface StatsViewProps {
  movies: Movie[];
  onSelectMovie: (movie: Movie) => void;
}

export const StatsView: React.FC<StatsViewProps> = ({ movies, onSelectMovie }) => {
  const watchedMovies = movies.filter((m) => m.status === 'watched');

  if (watchedMovies.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center px-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500 mb-4">
          <BarChart3 className="h-8 w-8" />
        </div>
        <h3 className="text-lg font-bold text-neutral-900 dark:text-neutral-100">
          Nessuna statistica ancora disponibile
        </h3>
        <p className="mt-1 max-w-sm text-xs text-neutral-500 dark:text-neutral-400">
          Registra i tuoi primi film visti nel diario per sbloccare le statistiche cinematografiche, i registi preferiti e il computo delle ore di cinema.
        </p>
      </div>
    );
  }

  // Calculations
  const totalMinutes = watchedMovies.reduce((acc, m) => acc + (m.durationMinutes || 0), 0);
  const totalHours = totalMinutes / 60;
  const totalDays = totalHours / 24;

  const validRatings = watchedMovies.filter((m) => m.rating > 0);
  const avgRating =
    validRatings.length > 0
      ? validRatings.reduce((acc, m) => acc + m.rating, 0) / validRatings.length
      : 0;

  // Directors ranking
  const directorMap: Record<string, { count: number; totalRating: number; ratedCount: number; movies: Movie[] }> = {};
  watchedMovies.forEach((m) => {
    if (!directorMap[m.director]) {
      directorMap[m.director] = { count: 0, totalRating: 0, ratedCount: 0, movies: [] };
    }
    directorMap[m.director].count += 1;
    directorMap[m.director].movies.push(m);
    if (m.rating > 0) {
      directorMap[m.director].totalRating += m.rating;
      directorMap[m.director].ratedCount += 1;
    }
  });

  const sortedDirectors = Object.entries(directorMap)
    .map(([director, data]) => ({
      director,
      count: data.count,
      avg: data.ratedCount > 0 ? data.totalRating / data.ratedCount : 0,
      movies: data.movies,
    }))
    .sort((a, b) => b.count - a.count || b.avg - a.avg)
    .slice(0, 6);

  // Genre distribution
  const genreCount: Record<string, number> = {};
  watchedMovies.forEach((m) => {
    m.genres.forEach((g) => {
      genreCount[g] = (genreCount[g] || 0) + 1;
    });
  });

  const sortedGenres = Object.entries(genreCount)
    .map(([genre, count]) => ({ genre, count }))
    .sort((a, b) => b.count - a.count);

  const maxGenreCount = Math.max(...sortedGenres.map((g) => g.count), 1);

  // Locations breakdown
  const locationCount: Record<string, number> = {};
  watchedMovies.forEach((m) => {
    locationCount[m.location] = (locationCount[m.location] || 0) + 1;
  });

  const sortedLocations = Object.entries(locationCount)
    .map(([location, count]) => ({ location, count }))
    .sort((a, b) => b.count - a.count);

  // Rewatches
  const rewatchedMovies = watchedMovies.filter((m) => m.rewatchCount > 1);
  const totalRewatchCount = watchedMovies.reduce((acc, m) => acc + (m.rewatchCount > 1 ? m.rewatchCount - 1 : 0), 0);

  // Quotes collected
  const moviesWithQuotes = watchedMovies.filter((m) => Boolean(m.favoriteQuote));

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-neutral-200/80 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/90 shadow-xs">
          <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
            <span className="text-xs font-semibold">Film Visti</span>
            <Film className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-white font-tabular">
            {watchedMovies.length}
          </div>
          <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
            {totalRewatchCount > 0 ? `+ ${totalRewatchCount} visioni ripetute` : 'Tutte prime visioni'}
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200/80 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/90 shadow-xs">
          <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
            <span className="text-xs font-semibold">Tempo al Cinema</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-white font-tabular">
            {totalHours.toFixed(1)} <span className="text-xs font-normal text-neutral-500">ore</span>
          </div>
          <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 font-tabular">
            ~ {totalDays.toFixed(1)} giorni di pellicola
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200/80 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/90 shadow-xs">
          <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
            <span className="text-xs font-semibold">Voto Medio</span>
            <Star className="h-4 w-4 text-amber-500 fill-current" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-amber-500 dark:text-amber-400 font-tabular">
            {avgRating.toFixed(2)} <span className="text-xs font-normal text-neutral-500">/ 5.0</span>
          </div>
          <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
            su {validRatings.length} film valutati
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200/80 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/90 shadow-xs">
          <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
            <span className="text-xs font-semibold">Tasso di Rewatch</span>
            <Repeat className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-white font-tabular">
            {((rewatchedMovies.length / watchedMovies.length) * 100).toFixed(0)}%
          </div>
          <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
            {rewatchedMovies.length} film rivisti più volte
          </p>
        </div>
      </div>

      {/* Directors Ranking & Genre Bars Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Directors */}
        <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900/90 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <Award className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
              Registi Più Visti
            </h3>
          </div>

          <div className="space-y-3">
            {sortedDirectors.map((d, index) => (
              <div
                key={d.director}
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs font-bold text-neutral-700 dark:text-neutral-300 font-tabular">
                    {index + 1}
                  </span>
                  <div>
                    <span className="text-xs font-bold text-neutral-900 dark:text-white block">
                      {d.director}
                    </span>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      {d.movies.map((m) => m.title).slice(0, 2).join(', ')}
                      {d.movies.length > 2 ? ` (+${d.movies.length - 2})` : ''}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 font-tabular block">
                    {d.count} {d.count === 1 ? 'film' : 'film'}
                  </span>
                  {d.avg > 0 && (
                    <span className="text-[11px] text-amber-500 dark:text-amber-400 font-semibold font-tabular">
                      ★ {d.avg.toFixed(1)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Genre Distribution Bars */}
        <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900/90 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <Film className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
              Distribuzione per Genere
            </h3>
          </div>

          <div className="space-y-2.5">
            {sortedGenres.slice(0, 7).map(({ genre, count }) => {
              const percentage = Math.round((count / maxGenreCount) * 100);
              return (
                <div key={genre} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                      {genre}
                    </span>
                    <span className="font-tabular font-bold text-neutral-500 dark:text-neutral-400">
                      {count} film
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                    <div
                      className="h-full rounded-full bg-amber-500 dark:bg-amber-400 transition-all duration-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Locations breakdown */}
      <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900/90 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <MapPin className="h-4 w-4 text-amber-500" />
          <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
            Luoghi & Piattaforme di Visione
          </h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {sortedLocations.map(({ location, count }) => (
            <div
              key={location}
              className="rounded-xl border border-neutral-100 bg-neutral-50/70 p-3 dark:border-neutral-800 dark:bg-neutral-800/40"
            >
              <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 block">
                {location}
              </span>
              <span className="mt-1 text-lg font-bold text-neutral-900 dark:text-white font-tabular block">
                {count}
              </span>
              <span className="text-[10px] text-neutral-400 font-tabular">
                {((count / watchedMovies.length) * 100).toFixed(0)}% del totale
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Wall of Iconic Quotes */}
      {moviesWithQuotes.length > 0 && (
        <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900/90 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <Quote className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
              Bacheca delle Citazioni Memorabili
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {moviesWithQuotes.map((m) => (
              <div
                key={m.id}
                onClick={() => onSelectMovie(m)}
                role="button"
                tabIndex={0}
                className="group relative rounded-2xl border border-neutral-200/80 bg-neutral-50/60 p-4 dark:border-neutral-800 dark:bg-neutral-800/30 hover:border-amber-500/40 transition-all cursor-pointer text-left"
              >
                <p className="text-sm italic leading-relaxed text-neutral-800 dark:text-neutral-200 font-serif-quote">
                  “{m.favoriteQuote}”
                </p>
                <div className="mt-3 flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 pt-2 border-t border-neutral-200/60 dark:border-neutral-700/60">
                  <span className="font-bold text-neutral-800 dark:text-neutral-200 group-hover:text-amber-500 transition-colors">
                    {m.title} ({m.year})
                  </span>
                  <span>{m.director}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
