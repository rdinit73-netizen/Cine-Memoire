import React, { useState, useMemo } from 'react';
import {
  Film,
  Search,
  Star,
  Play,
  ArrowUpDown,
  Filter,
  CheckCircle2,
  Clock,
  Calendar,
  ChevronRight,
  List,
  ZoomIn
} from 'lucide-react';
import { Movie, ColorThemeId } from '../types/movie';
import { getColorTheme } from '../data/colorThemes';
import { normalizeItalian } from '../services/movieSearch';
import { GENRE_LIST } from '../data/defaultMovies';
import { PosterPreviewItem } from './PosterLightboxModal';

interface LibraryListViewProps {
  movies: Movie[];
  themeId?: ColorThemeId;
  onSelectMovie: (movie: Movie) => void;
  onPlayScene?: (movie: Movie) => void;
  onPreviewPoster?: (poster: PosterPreviewItem) => void;
}

const ALPHABET = ['Tutti', '#', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'I', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'Z'];

export const LibraryListView: React.FC<LibraryListViewProps> = ({
  movies,
  themeId = 'amber',
  onSelectMovie,
  onPlayScene,
  onPreviewPoster,
}) => {
  const currentTheme = getColorTheme(themeId);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLetter, setSelectedLetter] = useState('Tutti');
  const [statusFilter, setStatusFilter] = useState<'all' | 'watched' | 'watchlist'>('all');
  const [genreFilter, setGenreFilter] = useState('Tutti');
  const [sortBy, setSortBy] = useState<'title' | 'year-desc' | 'year-asc' | 'rating-desc' | 'director'>('title');

  const filteredMovies = useMemo(() => {
    return movies
      .filter((m) => {
        // Status filter
        if (statusFilter === 'watched' && m.status !== 'watched') return false;
        if (statusFilter === 'watchlist' && m.status !== 'watchlist' && m.status !== 'watching') return false;

        // Genre filter
        if (genreFilter !== 'Tutti' && !m.genres.includes(genreFilter)) return false;

        // Alphabet letter filter
        if (selectedLetter !== 'Tutti') {
          const firstChar = normalizeItalian(m.title).charAt(0).toUpperCase();
          if (selectedLetter === '#') {
            if (/[A-Z]/.test(firstChar)) return false;
          } else if (firstChar !== selectedLetter) {
            return false;
          }
        }

        // Search text filter
        if (searchQuery.trim()) {
          const q = normalizeItalian(searchQuery);
          const matchTitle = normalizeItalian(m.title).includes(q);
          const matchOriginal = normalizeItalian(m.originalTitle || '').includes(q);
          const matchDirector = normalizeItalian(m.director).includes(q);
          const matchGenres = m.genres.some((g) => normalizeItalian(g).includes(q));
          if (!matchTitle && !matchOriginal && !matchDirector && !matchGenres) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'title':
            return a.title.localeCompare(b.title);
          case 'year-desc':
            return b.year - a.year;
          case 'year-asc':
            return a.year - b.year;
          case 'rating-desc':
            return b.rating - a.rating;
          case 'director':
            return a.director.localeCompare(b.director);
          default:
            return 0;
        }
      });
  }, [movies, statusFilter, genreFilter, selectedLetter, searchQuery, sortBy]);

  const formatDuration = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Libreria Header Notice */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/90 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <List className="h-5 w-5" style={{ color: currentTheme.primaryHex }} />
              <h2 className="text-lg font-black tracking-tight text-neutral-900 dark:text-white">
                Elenco Completo Film & Catalogo
              </h2>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Tutti i {movies.length} titoli registrati in ordine alfabetico e consultabili rapidamente
            </p>
          </div>

          {/* Quick status tabs: Tutti / Solo Visti / Watchlist */}
          <div className="flex items-center rounded-xl bg-neutral-100 p-1 dark:bg-neutral-800 shrink-0 self-start sm:self-center">
            <button
              onClick={() => setStatusFilter('all')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                statusFilter === 'all'
                  ? 'bg-white text-neutral-900 shadow-xs dark:bg-neutral-700 dark:text-white'
                  : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
              }`}
            >
              Tutti ({movies.length})
            </button>
            <button
              onClick={() => setStatusFilter('watched')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                statusFilter === 'watched'
                  ? 'bg-white text-neutral-900 shadow-xs dark:bg-neutral-700 dark:text-white'
                  : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
              }`}
            >
              Visti ({movies.filter((m) => m.status === 'watched').length})
            </button>
            <button
              onClick={() => setStatusFilter('watchlist')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                statusFilter === 'watchlist'
                  ? 'bg-white text-neutral-900 shadow-xs dark:bg-neutral-700 dark:text-white'
                  : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
              }`}
            >
              Watchlist ({movies.filter((m) => m.status === 'watchlist' || m.status === 'watching').length})
            </button>
          </div>
        </div>

        {/* Search, Sort and Genre row */}
        <div className="mt-3.5 pt-3 border-t border-neutral-100 dark:border-neutral-800/80 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {/* Search bar inside list */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cerca nell'elenco (titolo, regista, genere)..."
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2 pl-9 pr-8 text-xs text-neutral-900 placeholder-neutral-400 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-neutral-400 hover:text-neutral-600"
              >
                ✕
              </button>
            )}
          </div>

          {/* Genre select */}
          <select
            value={genreFilter}
            onChange={(e) => setGenreFilter(e.target.value)}
            className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-medium text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 focus:outline-none"
          >
            <option value="Tutti">Tutti i Generi</option>
            {GENRE_LIST.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-medium text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 focus:outline-none"
          >
            <option value="title">Titolo (A - Z)</option>
            <option value="year-desc">Anno (Più recenti)</option>
            <option value="year-asc">Anno (Più vecchi)</option>
            <option value="rating-desc">Voto più alto (★)</option>
            <option value="director">Regista (A - Z)</option>
          </select>
        </div>

        {/* Alphabet Scrubber Bar for instant indexing */}
        <div className="mt-3 pt-2.5 border-t border-neutral-100 dark:border-neutral-800/80 flex items-center gap-1 overflow-x-auto pb-1 text-xs scrollbar-none">
          <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider shrink-0 mr-1">
            Lettera:
          </span>
          {ALPHABET.map((letter) => (
            <button
              key={letter}
              onClick={() => setSelectedLetter(letter)}
              className={`h-6 min-w-6 px-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
                selectedLetter === letter
                  ? 'text-neutral-950 font-black shadow-xs'
                  : 'text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800'
              }`}
              style={
                selectedLetter === letter
                  ? { backgroundColor: currentTheme.primaryHex }
                  : undefined
              }
            >
              {letter}
            </button>
          ))}
        </div>
      </div>

      {/* Film List Table / Directory Rows */}
      {filteredMovies.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-800 p-10 text-center text-neutral-500">
          <Film className="h-10 w-10 mx-auto text-neutral-400 mb-2" />
          <p className="text-sm font-bold text-neutral-800 dark:text-neutral-200">
            Nessun film trovato nell'elenco
          </p>
          <p className="text-xs text-neutral-400 mt-1">
            Prova a reimpostare i filtri o la lettera selezionata.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900 overflow-hidden shadow-xs divide-y divide-neutral-100 dark:divide-neutral-800/80">
          {filteredMovies.map((movie, index) => {
            const hasScene = Boolean(movie.sceneClipUrl || movie.favoriteScene || movie.sceneTitle);

            return (
              <div
                key={movie.id}
                onClick={() => onSelectMovie(movie)}
                className="group flex items-center gap-3 p-3 sm:p-4 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer"
              >
                {/* Index number */}
                <span className="w-6 text-center text-xs font-bold font-tabular text-neutral-400 group-hover:text-neutral-600 dark:group-hover:text-neutral-300 shrink-0">
                  {index + 1}
                </span>

                {/* Poster Thumbnail (click to enlarge) */}
                <div
                  onClick={(e) => {
                    if (onPreviewPoster && movie.posterUrl) {
                      e.stopPropagation();
                      onPreviewPoster({
                        url: movie.posterUrl,
                        title: movie.title,
                        subtitle: `${movie.year} · ${movie.director}`,
                      });
                    }
                  }}
                  title={movie.posterUrl ? 'Clicca per ingrandire la locandina' : undefined}
                  className="relative aspect-[3/4] h-14 sm:h-16 rounded-lg overflow-hidden bg-neutral-950 shrink-0 shadow-xs ring-1 ring-black/5 dark:ring-white/10 group/poster cursor-zoom-in"
                >
                  {movie.posterUrl?.trim() ? (
                    <>
                      <img
                        src={movie.posterUrl.trim()}
                        alt={movie.title}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute bottom-0.5 right-0.5 rounded bg-black/70 p-0.5 text-white opacity-0 group-hover/poster:opacity-100 transition-opacity pointer-events-none">
                        <ZoomIn className="h-2.5 w-2.5" />
                      </div>
                    </>
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-neutral-900 text-neutral-500">
                      <Film className="h-4 w-4" />
                    </div>
                  )}
                </div>

                {/* Main Film Info (Title, Director, Year, Genres) */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    <h3 className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white truncate group-hover:underline">
                      {movie.title}
                    </h3>
                    {movie.originalTitle && movie.originalTitle !== movie.title && (
                      <span className="text-[11px] italic text-neutral-400 hidden sm:inline truncate">
                        ({movie.originalTitle})
                      </span>
                    )}
                    <span className="text-xs font-bold font-tabular text-neutral-500 dark:text-neutral-400 shrink-0">
                      · {movie.year}
                    </span>
                  </div>

                  {/* Clean unboxed metadata: Director · Duration · Genres */}
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                    <span className="font-medium text-neutral-700 dark:text-neutral-300">
                      {movie.director}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-tabular">{formatDuration(movie.durationMinutes)}</span>
                    <span aria-hidden="true" className="hidden sm:inline">·</span>
                    <span className="hidden sm:inline">{movie.genres.slice(0, 2).join(', ')}</span>
                    {movie.location && (
                      <>
                        <span aria-hidden="true" className="hidden md:inline">·</span>
                        <span className="hidden md:inline text-neutral-600 dark:text-neutral-300">
                          {movie.location}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Optional short scene preview note on mobile */}
                  {movie.sceneTitle && (
                    <p className="mt-0.5 text-[10px] text-neutral-400 truncate hidden sm:block italic">
                      Scena: {movie.sceneTitle}
                    </p>
                  )}
                </div>

                {/* Rating or Watchlist status */}
                <div className="flex items-center gap-2 shrink-0">
                  {movie.status === 'watched' ? (
                    movie.rating > 0 ? (
                      <div className="flex items-center gap-1 font-bold font-tabular text-xs text-amber-500 dark:text-amber-400">
                        <Star className="h-3.5 w-3.5 fill-current" />
                        <span>{movie.rating.toFixed(1)}</span>
                      </div>
                    ) : (
                      <span className="text-[11px] font-semibold text-neutral-400">Visto</span>
                    )
                  ) : (
                    <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md">
                      Da Vedere
                    </span>
                  )}

                  {/* Watch Scene Button */}
                  {hasScene && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayScene && onPlayScene(movie);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 transition-colors"
                      title="Guarda la scena iconica di questo film"
                      aria-label="Guarda scena film"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                    </button>
                  )}

                  <ChevronRight className="h-4 w-4 text-neutral-400 group-hover:text-neutral-600 dark:group-hover:text-neutral-200 transition-colors" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* List count summary footer */}
      <div className="text-center text-xs font-medium text-neutral-400 pt-2">
        Visualizzati {filteredMovies.length} di {movies.length} film totali
      </div>
    </div>
  );
};
