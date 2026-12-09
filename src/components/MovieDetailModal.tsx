import React, { useState } from 'react';
import { X, Star, Calendar, Clock, MapPin, Users, Repeat, Quote, Film, Edit3, Trash2, BookmarkCheck, CheckCircle2, Ticket, Play, ExternalLink, ZoomIn, Globe, BookOpen, Music } from 'lucide-react';
import { Movie } from '../types/movie';
import { getImdbTitleUrl, getImdbTrailerGalleryUrl } from '../utils/sceneHelper';
import { PosterPreviewItem } from './PosterLightboxModal';

interface MovieDetailModalProps {
  movie: Movie | null;
  onClose: () => void;
  onEdit: (movie: Movie) => void;
  onDelete: (id: string) => void;
  onIncrementRewatch: (id: string) => void;
  onToggleStatus: (movie: Movie) => void;
  onPlayScene?: (movie: Movie) => void;
  onPlaySoundtrack?: (movie: Movie) => void;
  onPreviewPoster?: (poster: PosterPreviewItem) => void;
}

export const MovieDetailModal: React.FC<MovieDetailModalProps> = ({
  movie,
  onClose,
  onEdit,
  onDelete,
  onIncrementRewatch,
  onToggleStatus,
  onPlayScene,
  onPlaySoundtrack,
  onPreviewPoster,
}) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [showTicketView, setShowTicketView] = useState(false);

  if (!movie) return null;

  const formatDuration = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h}h ${m}m (${minutes} min)`;
  };

  const formattedDate = movie.watchDate
    ? new Date(movie.watchDate).toLocaleDateString('it-IT', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Non ancora registrata';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-neutral-200 bg-white text-neutral-900 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="h-1 w-12 rounded-full bg-neutral-300 dark:bg-neutral-700" />
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-neutral-600 hover:bg-neutral-200 hover:text-neutral-900 dark:bg-neutral-800/80 dark:text-neutral-300 dark:hover:bg-neutral-700 dark:hover:text-white transition-colors"
          aria-label="Chiudi"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Hero Header with Backdrop / Poster split */}
        <div className="relative overflow-hidden bg-neutral-950 p-6 sm:p-8 text-white">
          {movie.backdropUrl?.trim() && (
            <img
              src={movie.backdropUrl.trim()}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-20 filter blur-xs"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/70 to-transparent" />

          <div className="relative z-10 flex flex-row items-start gap-4 sm:gap-6 text-left">
            {/* Poster (click to enlarge) */}
            <div
              onClick={() => {
                if (onPreviewPoster && movie.posterUrl) {
                  onPreviewPoster({
                    url: movie.posterUrl,
                    title: movie.title,
                    subtitle: `${movie.year} · ${movie.director}`,
                  });
                }
              }}
              title={movie.posterUrl ? 'Clicca per ingrandire la locandina' : undefined}
              className="relative aspect-[3/4] w-24 sm:w-36 shrink-0 overflow-hidden rounded-xl sm:rounded-2xl shadow-2xl ring-1 ring-white/15 bg-neutral-900 group/poster cursor-zoom-in"
            >
              {!imageError && movie.posterUrl?.trim() ? (
                <>
                  <img
                    src={movie.posterUrl.trim()}
                    alt={`Locandina di ${movie.title}`}
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover/poster:scale-105"
                  />
                  <div className="absolute bottom-1.5 right-1.5 rounded-lg bg-black/75 p-1.5 text-white opacity-80 sm:opacity-0 sm:group-hover/poster:opacity-100 transition-opacity pointer-events-none">
                    <ZoomIn className="h-3.5 w-3.5" />
                  </div>
                </>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center bg-neutral-900 text-neutral-400">
                  <Film className="h-8 w-8 text-amber-500 mb-1" />
                  <span className="text-[10px] font-bold leading-tight">{movie.title}</span>
                </div>
              )}
            </div>

            {/* Title & Core Metadata */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                  {movie.status === 'watched' ? 'Film Visto' : movie.status === 'watching' ? 'In Visione' : 'In Watchlist'}
                </span>
                <span className="text-neutral-500">·</span>
                <span className="text-xs text-neutral-400 font-semibold">{movie.year}</span>
                <span className="text-neutral-500">·</span>
                <span className="text-xs text-neutral-400 font-tabular">{formatDuration(movie.durationMinutes)}</span>
                {movie.country && (
                  <>
                    <span className="text-neutral-500">·</span>
                    <span className="inline-flex items-center gap-1 text-xs text-neutral-300">
                      <Globe className="h-3 w-3 text-neutral-400" />
                      {movie.country}
                    </span>
                  </>
                )}
              </div>

              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {movie.title}
              </h2>

              {movie.originalTitle && movie.originalTitle !== movie.title && (
                <p className="text-xs italic text-neutral-400 mt-0.5">
                  Titolo originale: {movie.originalTitle}
                </p>
              )}

              <p className="mt-2 text-sm font-semibold text-neutral-300">
                Regia di <span className="text-white underline decoration-amber-500/50 underline-offset-4">{movie.director}</span>
              </p>

              {/* Rating stars + IMDb score */}
              <div className="mt-3 flex flex-wrap items-center justify-start gap-2.5">
                <div className="flex items-center gap-1 text-amber-400">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`h-5 w-5 ${movie.rating >= s ? 'fill-current' : movie.rating >= s - 0.5 ? 'fill-current opacity-70' : 'text-neutral-700'}`}
                    />
                  ))}
                </div>
                {movie.rating > 0 && (
                  <span className="text-base font-bold font-tabular text-amber-400">
                    {movie.rating.toFixed(1)} <span className="text-xs text-neutral-400 font-normal">/ 5.0</span>
                  </span>
                )}
                {movie.imdbRating && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#F5C518] px-2 py-0.5 text-[11px] font-black text-black">
                    IMDb {movie.imdbRating.toFixed(1)}
                  </span>
                )}
              </div>

              {/* Genres as clean unboxed text */}
              <div className="mt-2.5 flex flex-wrap items-center justify-start gap-1.5 sm:gap-2 text-xs text-neutral-300">
                {movie.genres.map((g, idx) => (
                  <React.Fragment key={g}>
                    {idx > 0 && <span className="text-neutral-600">·</span>}
                    <span className="font-medium">{g}</span>
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Details Content */}
        <div className="p-6 space-y-6">
          {/* Watching Log Information Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl border border-neutral-100 bg-neutral-50/80 p-4 dark:border-neutral-800 dark:bg-neutral-800/40">
            <div>
              <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 block">Data Visione</span>
              <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                <Calendar className="h-3.5 w-3.5 text-amber-500" />
                <span className="capitalize">{movie.watchDate ? new Date(movie.watchDate).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</span>
              </div>
            </div>

            <div>
              <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 block">Dove visto</span>
              <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                <MapPin className="h-3.5 w-3.5 text-amber-500" />
                <span>{movie.location}</span>
              </div>
            </div>

            <div>
              <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 block">Compagnia</span>
              <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                <Users className="h-3.5 w-3.5 text-amber-500" />
                <span>{movie.companions || 'Solo'}</span>
              </div>
            </div>

            <div>
              <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 block">Visioni</span>
              <div className="mt-1 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                  <Repeat className="h-3.5 w-3.5 text-amber-500" />
                  <span>{movie.rewatchCount} {movie.rewatchCount === 1 ? 'volta' : 'volte'}</span>
                </div>
                <button
                  onClick={() => onIncrementRewatch(movie.id)}
                  className="rounded-lg bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-600 hover:bg-amber-500/20 dark:bg-amber-400/15 dark:text-amber-300 transition-colors"
                  title="Incrementa contatore di visione"
                >
                  +1
                </button>
              </div>
            </div>
          </div>

          {/* Favorite Quote Box */}
          {movie.favoriteQuote && (
            <div className="relative rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 dark:border-amber-400/20 dark:bg-amber-400/5">
              <Quote className="absolute top-4 left-4 h-6 w-6 text-amber-500/30 -scale-x-100" />
              <div className="pl-6">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  Citazione Memorabile
                </span>
                <p className="mt-2 text-base italic leading-relaxed text-neutral-800 dark:text-neutral-200 font-serif-quote">
                  “{movie.favoriteQuote}”
                </p>
              </div>
            </div>
          )}

          {/* Cast & Synopsis Info Block */}
          {(movie.cast || movie.synopsis) && (
            <div className="rounded-2xl border border-neutral-200/80 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-800/40 space-y-3">
              {movie.cast && (
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block">
                    Cast Principale
                  </span>
                  <p className="mt-1 text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                    {movie.cast}
                  </p>
                </div>
              )}
              {movie.synopsis && (
                <div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    <BookOpen className="h-3 w-3" />
                    <span>Trama del Film</span>
                  </span>
                  <p className="mt-1 text-xs sm:text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                    {movie.synopsis}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Review / Personal Thoughts */}
          {movie.review && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Recensione & Impressioni a Caldo
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300 whitespace-pre-line">
                {movie.review}
              </p>
            </div>
          )}

          {/* Favorite Scene, Trailer & Soundtrack Player */}
          <div className="rounded-2xl border border-neutral-200/90 dark:border-neutral-800 bg-neutral-50/80 dark:bg-neutral-800/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Scena Iconica & Sound Track
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {movie.imdbId && (
                  <a
                    href={getImdbTrailerGalleryUrl(movie.imdbId, movie.title)}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#F5C518] text-black font-extrabold text-xs shadow-sm hover:opacity-90"
                    title="Apri galleria video su IMDb"
                  >
                    <span>IMDb</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                <button
                  onClick={() => (onPlaySoundtrack ? onPlaySoundtrack(movie) : onPlayScene && onPlayScene(movie))}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 font-bold text-xs hover:bg-amber-500/20 active:scale-95 transition-all"
                >
                  <Music className="h-3.5 w-3.5" />
                  <span>Sound Track</span>
                </button>
                {(movie.sceneClipUrl || movie.sceneTitle || movie.favoriteScene) && (
                  <button
                    onClick={() => onPlayScene && onPlayScene(movie)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 text-neutral-950 font-bold text-xs shadow-sm hover:bg-amber-400 active:scale-95 transition-all"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Riproduci Video</span>
                  </button>
                )}
              </div>
            </div>
            <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
              {movie.sceneTitle || movie.favoriteScene || `Trailer, scene e colonna sonora di ${movie.title}`}
            </p>
            {movie.sceneTitle && movie.favoriteScene && movie.sceneTitle !== movie.favoriteScene && (
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                {movie.favoriteScene}
              </p>
            )}
          </div>

          {/* Tags */}
          {movie.tags && movie.tags.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-2">
                Tag Personalizzati
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {movie.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-lg bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Ticket Card Preview Toggle */}
          {showTicketView && (
            <div className="rounded-2xl border-2 border-dashed border-amber-500/40 bg-neutral-950 p-6 text-white relative overflow-hidden">
              <div className="flex items-center justify-between border-b border-neutral-800 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <Film className="h-5 w-5 text-amber-400" />
                  <span className="font-bold tracking-wider text-xs uppercase text-amber-400">CineMemoir Cinema Pass</span>
                </div>
                <span className="font-mono text-xs text-neutral-500">Nº {movie.id.slice(-6).toUpperCase()}</span>
              </div>
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-xl font-black">{movie.title}</h3>
                  <p className="text-xs text-neutral-400 mt-0.5">Regia: {movie.director} ({movie.year})</p>
                  <p className="text-xs text-amber-400 mt-2 font-medium">📍 {movie.location} · {movie.companions || 'Solo'}</p>
                  <p className="text-xs text-neutral-400 mt-0.5">Data: {formattedDate}</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-black text-amber-400 font-tabular">★ {movie.rating.toFixed(1)}</div>
                  <div className="text-[10px] text-neutral-500">{movie.durationMinutes} MIN</div>
                </div>
              </div>
              {movie.favoriteQuote && (
                <div className="mt-4 pt-3 border-t border-neutral-800 text-xs italic font-serif-quote text-neutral-300">
                  “{movie.favoriteQuote}”
                </div>
              )}
            </div>
          )}

          {/* Action Buttons Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center gap-2">
              <button
                onClick={() => onEdit(movie)}
                className="flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3.5 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800 transition-colors"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Modifica</span>
              </button>

              <button
                onClick={() => onToggleStatus(movie)}
                className="flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3.5 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800 transition-colors"
              >
                {movie.status === 'watched' ? (
                  <>
                    <BookmarkCheck className="h-3.5 w-3.5 text-blue-500" />
                    <span>Sposta in Watchlist</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    <span>Segna come Visto</span>
                  </>
                )}
              </button>

              <button
                onClick={() => setShowTicketView(!showTicketView)}
                className="flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-500/20 dark:text-amber-300 transition-colors"
                title="Genera biglietto da collezione"
              >
                <Ticket className="h-3.5 w-3.5" />
                <span>{showTicketView ? 'Chiudi Biglietto' : 'Biglietto Cinema'}</span>
              </button>
            </div>

            {/* Delete button with confirmation */}
            {!showDeleteConfirm ? (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 p-2"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Elimina</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-red-600 dark:text-red-400 font-medium">Confermi?</span>
                <button
                  onClick={() => onDelete(movie.id)}
                  className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700 transition-colors"
                >
                  Sì, elimina
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="rounded-lg border border-neutral-300 px-2.5 py-1.5 text-xs font-medium text-neutral-600 dark:border-neutral-700 dark:text-neutral-400"
                >
                  Annulla
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
