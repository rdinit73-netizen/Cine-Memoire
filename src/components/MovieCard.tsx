import React, { useState } from 'react';
import {
  Star,
  Clock,
  Calendar,
  MapPin,
  Repeat,
  Quote,
  Film,
  ChevronRight,
  Play,
  Sparkles,
  Users,
  BookOpen,
  Music
} from 'lucide-react';
import { ZoomIn } from 'lucide-react';
import { Movie, CardLayoutMode, ColorThemeId } from '../types/movie';
import { getColorTheme } from '../data/colorThemes';
import { PosterPreviewItem } from './PosterLightboxModal';

interface MovieCardProps {
  movie: Movie;
  onClick: () => void;
  onPlayScene?: (movie: Movie) => void;
  onPlaySoundtrack?: (movie: Movie) => void;
  onPreviewPoster?: (poster: PosterPreviewItem) => void;
  layout?: CardLayoutMode;
  themeId?: ColorThemeId;
}

export const MovieCard: React.FC<MovieCardProps> = ({
  movie,
  onClick,
  onPlayScene,
  onPlaySoundtrack,
  onPreviewPoster,
  layout = 'full',
  themeId = 'amber',
}) => {
  const [imageError, setImageError] = useState(false);
  const theme = getColorTheme(themeId);

  const formatDuration = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center gap-0.5 text-amber-500 dark:text-amber-400">
        {[1, 2, 3, 4, 5].map((starIndex) => {
          const isFull = rating >= starIndex;
          const isHalf = rating >= starIndex - 0.5 && rating < starIndex;

          return (
            <span key={starIndex} className="relative inline-block">
              {isFull ? (
                <Star className="h-3.5 w-3.5 fill-current" />
              ) : isHalf ? (
                <span className="relative inline-block h-3.5 w-3.5">
                  <Star className="absolute inset-0 h-3.5 w-3.5 text-neutral-300 dark:text-neutral-700" />
                  <span className="absolute inset-0 overflow-hidden w-1/2">
                    <Star className="h-3.5 w-3.5 fill-current text-amber-500 dark:text-amber-400" />
                  </span>
                </span>
              ) : (
                <Star className="h-3.5 w-3.5 text-neutral-300 dark:text-neutral-700" />
              )}
            </span>
          );
        })}
        {rating > 0 && (
          <span className="ml-1 text-xs font-bold font-tabular text-neutral-800 dark:text-neutral-200">
            {rating.toFixed(1)}
          </span>
        )}
      </div>
    );
  };

  const sceneTitle = movie.sceneTitle || movie.favoriteScene;
  const hasScene = Boolean(movie.sceneClipUrl || sceneTitle);

  // FULL WIDTH CARD LAYOUT (OTTIMIZZATO PER SMARTPHONE & DESKTOP)
  if (layout === 'full') {
    return (
      <div
        onClick={onClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick();
          }
        }}
        className="group relative flex flex-col sm:flex-row gap-3.5 sm:gap-6 w-full max-w-full overflow-hidden rounded-2xl sm:rounded-3xl border border-neutral-200/90 bg-white p-3.5 sm:p-5 text-left transition-all hover:border-neutral-400 hover:shadow-xl dark:border-neutral-800/90 dark:bg-neutral-900/90 dark:hover:border-neutral-700 cursor-pointer"
      >
        {/* Top/Left Section on Mobile: Poster with Title & Badges */}
        <div className="flex sm:flex-col items-start gap-3 sm:gap-0 w-full sm:w-auto">
          {/* Poster Container (click to enlarge) */}
          <div
            onClick={(e) => {
              if (onPreviewPoster && movie.posterUrl) {
                e.stopPropagation();
                onPreviewPoster({
                  url: movie.posterUrl,
                  title: movie.title,
                  subtitle: `${movie.year} · Regia di ${movie.director}`,
                });
              }
            }}
            title={movie.posterUrl ? 'Clicca per ingrandire la locandina' : undefined}
            className="relative aspect-[3/4] w-20 sm:w-40 md:w-44 shrink-0 overflow-hidden rounded-xl sm:rounded-2xl bg-neutral-950 shadow-md ring-1 ring-black/5 dark:ring-white/10 group/poster cursor-zoom-in"
          >
            {!imageError && movie.posterUrl?.trim() ? (
              <>
                <img
                  src={movie.posterUrl.trim()}
                  alt={`Locandina di ${movie.title}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImageError(true)}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute bottom-2 left-2 rounded-md bg-black/70 p-1 text-white opacity-0 group-hover/poster:opacity-100 transition-opacity pointer-events-none">
                  <ZoomIn className="h-3.5 w-3.5" />
                </div>
              </>
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center bg-gradient-to-br from-neutral-800 to-neutral-950 text-neutral-400">
                <Film className="h-8 w-8 text-amber-400 mb-1" />
                <span className="text-[10px] font-bold text-neutral-200 line-clamp-2">{movie.title}</span>
              </div>
            )}

            {/* Rating floating badge on poster */}
            {movie.rating > 0 && (
              <div className="absolute top-2 left-2 flex items-center gap-1 rounded-md sm:rounded-lg bg-black/80 backdrop-blur-md px-1.5 sm:px-2 py-0.5 sm:py-1 text-[11px] sm:text-xs font-bold text-amber-400 shadow-sm font-tabular">
                <Star className="h-3 w-3 fill-current text-amber-400" />
                <span>{movie.rating.toFixed(1)}</span>
              </div>
            )}

            {/* Rewatch tag on poster */}
            {movie.rewatchCount > 1 && (
              <div className="absolute top-2 right-2 flex items-center gap-1 rounded-md sm:rounded-lg bg-black/80 backdrop-blur-md px-1.5 sm:px-2 py-0.5 sm:py-1 text-[10px] font-semibold text-neutral-200">
                <Repeat className="h-3 w-3 text-amber-400" />
                <span>{movie.rewatchCount}x</span>
              </div>
            )}

            {/* Duration overlay */}
            <div className="absolute bottom-2 right-2 rounded bg-black/75 backdrop-blur-xs px-1.5 py-0.5 text-[10px] font-tabular font-medium text-neutral-300">
              {formatDuration(movie.durationMinutes)}
            </div>
          </div>

          {/* On Smartphone: Quick title & rating beside poster */}
          <div className="sm:hidden flex-1 min-w-0">
            <div className="flex items-baseline justify-between gap-1">
              <h3 className="text-base font-bold tracking-tight text-neutral-900 group-hover:text-amber-500 dark:text-white dark:group-hover:text-amber-400 transition-colors truncate">
                {movie.title}
              </h3>
              <span className="text-xs font-bold font-tabular text-neutral-500 shrink-0">
                {movie.year}
              </span>
            </div>
            {movie.originalTitle && movie.originalTitle !== movie.title && (
              <p className="text-[11px] italic text-neutral-400 truncate">
                {movie.originalTitle}
              </p>
            )}
            <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 truncate mt-0.5">
              Regia di {movie.director}
            </p>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              {movie.genres.join(', ')}
            </p>
            <div className="mt-2 flex items-center gap-2">
              {movie.rating > 0 && renderStars(movie.rating)}
            </div>
            <div className="mt-1 flex items-center gap-2 text-[11px] text-neutral-500">
              <span className="flex items-center gap-1 text-neutral-600 dark:text-neutral-300 font-medium">
                <MapPin className="h-3 w-3 text-neutral-400" />
                <span>{movie.location}</span>
              </span>
              {movie.watchDate && (
                <>
                  <span>·</span>
                  <span>{new Date(movie.watchDate).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right Content Area (Full details) */}
        <div className="flex flex-1 flex-col justify-between min-w-0">
          <div>
            {/* Desktop top row: Title, Year, Original Title */}
            <div className="hidden sm:flex flex-wrap items-baseline justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-lg sm:text-xl font-bold tracking-tight text-neutral-900 group-hover:text-amber-500 dark:text-white dark:group-hover:text-amber-400 transition-colors">
                  {movie.title}
                </h3>
                {movie.originalTitle && movie.originalTitle !== movie.title && (
                  <p className="text-xs italic text-neutral-500 dark:text-neutral-400">
                    {movie.originalTitle}
                  </p>
                )}
              </div>
              <span className="text-sm font-bold font-tabular text-neutral-500 dark:text-neutral-400 shrink-0">
                {movie.year}
              </span>
            </div>

            {/* Desktop Director & Genres */}
            <div className="hidden sm:flex mt-1 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-600 dark:text-neutral-300">
              <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                Regia di {movie.director}
              </span>
              <span className="text-neutral-300 dark:text-neutral-700">·</span>
              <span>{movie.genres.join(', ')}</span>
            </div>

            {/* Desktop Viewing details: Stars, Location, Date, Companions */}
            <div className="hidden sm:flex mt-3 flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
              {movie.rating > 0 && renderStars(movie.rating)}
              <div className="flex items-center gap-1 text-neutral-700 dark:text-neutral-300 font-medium">
                <MapPin className="h-3.5 w-3.5 text-neutral-400" />
                <span>{movie.location}</span>
              </div>
              {movie.companions && (
                <span className="text-neutral-500 dark:text-neutral-400">
                  con {movie.companions}
                </span>
              )}
              {movie.watchDate && (
                <div className="flex items-center gap-1 text-neutral-500 dark:text-neutral-400">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>
                    {new Date(movie.watchDate).toLocaleDateString('it-IT', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              )}
            </div>

            {/* TRAMA DEL FILM */}
            {movie.synopsis && (
              <div className="mt-2.5 rounded-xl border border-neutral-200/70 bg-neutral-50/80 px-3 py-2 dark:border-neutral-800 dark:bg-neutral-800/40">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  <BookOpen className="h-3 w-3" />
                  <span>Trama</span>
                </span>
                <p className="mt-0.5 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300 line-clamp-3">
                  {movie.synopsis}
                </p>
              </div>
            )}

            {/* SCENA ICONICA PREVIEW STRIP (Richiesta utente) */}
            {hasScene && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  onPlayScene && onPlayScene(movie);
                }}
                className="mt-3 rounded-xl border border-neutral-200/80 bg-neutral-100/70 p-2.5 sm:p-3 dark:border-neutral-800 dark:bg-neutral-800/60 hover:border-amber-500/50 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all flex items-center justify-between gap-3 group/scene cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg text-neutral-950 shrink-0 shadow-sm group-hover/scene:scale-105 transition-transform"
                    style={{ backgroundColor: theme.primaryHex }}
                  >
                    <Play className="h-4 w-4 fill-current ml-0.5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                      Scena del Film
                    </span>
                    <p className="text-xs font-bold text-neutral-800 dark:text-neutral-200 truncate">
                      {sceneTitle || 'Guarda la scena iconica'}
                    </p>
                  </div>
                </div>

                <span
                  className="text-[11px] font-bold px-2.5 py-1 rounded-lg shrink-0 flex items-center gap-1"
                  style={{
                    backgroundColor: `${theme.primaryHex}20`,
                    color: theme.primaryHex,
                  }}
                >
                  <span>Riproduci</span>
                  <Play className="h-3 w-3 fill-current" />
                </span>
              </div>
            )}

            {/* Memorable Quote Callout */}
            {movie.favoriteQuote && (
              <div className="mt-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-2.5 sm:p-3 dark:border-amber-400/15 dark:bg-amber-400/5">
                <p className="text-xs sm:text-sm italic leading-relaxed text-neutral-800 dark:text-neutral-200 font-serif-quote line-clamp-2">
                  “{movie.favoriteQuote}”
                </p>
              </div>
            )}

            {/* Review excerpt */}
            {movie.review && (
              <p className="mt-2.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300 line-clamp-2">
                {movie.review}
              </p>
            )}
          </div>

          {/* Bottom row: Hashtags horizontally above action buttons on mobile */}
          <div className="mt-3.5 pt-3 border-t border-neutral-100 dark:border-neutral-800/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            {movie.tags && movie.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {movie.tags.slice(0, 3).map((t) => (
                  <span
                    key={t}
                    className="rounded-md bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300 whitespace-nowrap"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between sm:justify-end gap-1.5 shrink-0 sm:ml-auto">
              <div className="flex items-center gap-1.5">
                {onPlaySoundtrack && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPlaySoundtrack(movie);
                    }}
                    className="flex items-center gap-1 text-[11px] font-bold text-neutral-700 dark:text-neutral-200 py-1 px-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                    title="Ascolta la Sound Track"
                  >
                    <Music className="h-3 w-3 text-amber-500" />
                    <span>Sound Track</span>
                  </button>
                )}

                {hasScene && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPlayScene && onPlayScene(movie);
                    }}
                    className="sm:hidden flex items-center gap-1 text-[11px] font-bold text-amber-500 dark:text-amber-400 py-1 px-2 rounded-lg bg-amber-500/10"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>Scena</span>
                  </button>
                )}
              </div>

              <span className="text-xs font-semibold text-neutral-400 group-hover:text-amber-500 dark:group-hover:text-amber-400 flex items-center gap-1 transition-colors">
                <span>Scheda</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // LIST LAYOUT
  if (layout === 'list') {
    return (
      <div
        onClick={onClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick();
          }
        }}
        className="group flex items-center gap-3.5 w-full rounded-2xl border border-neutral-200/80 bg-white p-3 sm:p-3.5 text-left transition-all hover:border-amber-500/40 hover:shadow-md dark:border-neutral-800/80 dark:bg-neutral-900/90 dark:hover:border-amber-400/40 cursor-pointer"
      >
        {/* Thumbnail poster (click to enlarge) */}
        <div
          onClick={(e) => {
            if (onPreviewPoster && movie.posterUrl) {
              e.stopPropagation();
              onPreviewPoster({
                url: movie.posterUrl,
                title: movie.title,
                subtitle: `${movie.year} · Regia di ${movie.director}`,
              });
            }
          }}
          title={movie.posterUrl ? 'Clicca per ingrandire la locandina' : undefined}
          className="relative h-18 sm:h-20 w-13 sm:w-14 shrink-0 overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-800 ring-1 ring-black/5 dark:ring-white/5 cursor-zoom-in"
        >
          {!imageError && movie.posterUrl?.trim() ? (
            <img
              src={movie.posterUrl.trim()}
              alt={`Locandina di ${movie.title}`}
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-1 text-center bg-gradient-to-br from-neutral-800 to-neutral-950 text-neutral-400">
              <Film className="h-5 w-5 text-amber-400 mb-1" />
              <span className="text-[9px] font-semibold leading-tight line-clamp-2 text-neutral-200">
                {movie.title}
              </span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-neutral-900 group-hover:text-amber-600 dark:text-neutral-100 dark:group-hover:text-amber-400 truncate">
              {movie.title}
            </h3>
            {movie.rating > 0 && renderStars(movie.rating)}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-500 dark:text-neutral-400">
            <span className="font-medium text-neutral-700 dark:text-neutral-300">{movie.director}</span>
            <span aria-hidden="true">·</span>
            <span>{movie.year}</span>
            <span aria-hidden="true">·</span>
            <span className="font-tabular">{formatDuration(movie.durationMinutes)}</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-600 dark:text-amber-400 font-medium">{movie.location}</span>
          </div>

          {movie.synopsis ? (
            <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400 line-clamp-1">
              <span className="font-semibold text-neutral-700 dark:text-neutral-300">Trama: </span>
              {movie.synopsis}
            </p>
          ) : movie.favoriteQuote ? (
            <p className="mt-1 text-xs italic text-neutral-600 dark:text-neutral-300 line-clamp-1 font-serif-quote">
              “{movie.favoriteQuote}”
            </p>
          ) : movie.review ? (
            <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400 line-clamp-1">
              {movie.review}
            </p>
          ) : null}
        </div>

        {/* Soundtrack & Scene buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          {onPlaySoundtrack && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPlaySoundtrack(movie);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-amber-500 shrink-0 transition-colors"
              title="Ascolta la colonna sonora"
              aria-label="Ascolta colonna sonora"
            >
              <Music className="h-3.5 w-3.5" />
            </button>
          )}
          {hasScene && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPlayScene && onPlayScene(movie);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 shrink-0 transition-colors"
              title="Guarda la scena iconica"
              aria-label="Guarda scena film"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
            </button>
          )}
        </div>
      </div>
    );
  }

  // GRID LAYOUT
  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white text-left transition-all hover:-translate-y-1 hover:border-amber-500/50 hover:shadow-xl dark:border-neutral-800/80 dark:bg-neutral-900/90 dark:hover:border-amber-400/50 cursor-pointer w-full"
    >
      {/* Poster area with 3:4 aspect ratio (click to enlarge) */}
      <div
        onClick={(e) => {
          if (onPreviewPoster && movie.posterUrl) {
            e.stopPropagation();
            onPreviewPoster({
              url: movie.posterUrl,
              title: movie.title,
              subtitle: `${movie.year} · Regia di ${movie.director}`,
            });
          }
        }}
        title={movie.posterUrl ? 'Clicca per ingrandire la locandina' : undefined}
        className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-900 group/poster cursor-zoom-in"
      >
        {!imageError && movie.posterUrl?.trim() ? (
          <img
            src={movie.posterUrl.trim()}
            alt={`Locandina di ${movie.title}`}
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-neutral-800 to-neutral-950 text-neutral-400">
            <Film className="h-10 w-10 text-amber-500/80 mb-2" />
            <span className="text-sm font-bold text-neutral-200 line-clamp-2">{movie.title}</span>
            <span className="text-xs text-neutral-400 mt-1">{movie.director} ({movie.year})</span>
          </div>
        )}

        {/* Subtle gradient scrim at bottom of poster */}
        <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/80 via-neutral-950/20 to-transparent pointer-events-none" />

        {/* Top Floating Info: Rating & Rewatch */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
          {movie.rating > 0 ? (
            <div className="flex items-center gap-1 rounded-lg bg-neutral-950/80 px-2 py-1 text-xs font-bold text-amber-400 backdrop-blur-md ring-1 ring-white/10 shadow-sm font-tabular">
              <Star className="h-3 w-3 fill-current text-amber-400" />
              <span>{movie.rating.toFixed(1)}</span>
            </div>
          ) : (
            <div />
          )}

          {movie.rewatchCount > 1 && (
            <div className="flex items-center gap-1 rounded-lg bg-neutral-950/80 px-2 py-1 text-[10px] font-semibold text-neutral-200 backdrop-blur-md ring-1 ring-white/10">
              <Repeat className="h-2.5 w-2.5 text-amber-400" />
              <span>{movie.rewatchCount}x</span>
            </div>
          )}
        </div>

        {/* Bottom Poster Overlay Info: Location & Duration */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-[11px] text-neutral-300 pointer-events-none">
          <span className="font-semibold text-white drop-shadow-md">
            {movie.location}
          </span>
          <span className="font-tabular bg-black/40 px-1.5 py-0.5 rounded backdrop-blur-xs text-[10px]">
            {formatDuration(movie.durationMinutes)}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex items-start justify-between gap-1">
          <h3 className="text-sm font-bold text-neutral-900 group-hover:text-amber-600 dark:text-neutral-100 dark:group-hover:text-amber-400 line-clamp-1 transition-colors">
            {movie.title}
          </h3>
          <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 shrink-0">
            {movie.year}
          </span>
        </div>

        <p className="text-xs font-medium text-neutral-600 dark:text-neutral-400 line-clamp-1 mt-0.5">
          {movie.director}
        </p>

        {/* Clean unboxed metadata */}
        <div className="mt-2 flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-1">
          <span>{movie.genres.slice(0, 2).join(', ')}</span>
          {movie.watchDate && (
            <>
              <span aria-hidden="true">·</span>
              <span>{new Date(movie.watchDate).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}</span>
            </>
          )}
        </div>

        {/* Scene & Soundtrack play buttons */}
        {(hasScene || onPlaySoundtrack) && (
          <div className="mt-2.5 flex items-center gap-1.5">
            {hasScene && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPlayScene && onPlayScene(movie);
                }}
                className="flex-1 min-w-0 flex items-center justify-center gap-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/80 py-1.5 px-2 text-[11px] font-bold text-neutral-800 dark:text-neutral-200 hover:border-amber-500/50 transition-colors"
              >
                <Play className="h-3 w-3 fill-current text-amber-500 shrink-0" />
                <span className="truncate">{sceneTitle ? `Scena` : 'Video'}</span>
              </button>
            )}
            {onPlaySoundtrack && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPlaySoundtrack(movie);
                }}
                className="flex items-center justify-center gap-1 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/80 py-1.5 px-2.5 text-[11px] font-bold text-neutral-800 dark:text-neutral-200 hover:border-amber-500/50 transition-colors shrink-0"
                title="Ascolta la Sound Track"
              >
                <Music className="h-3 w-3 text-amber-500" />
                <span>Sound Track</span>
              </button>
            )}
          </div>
        )}

        {/* Trama preview */}
        {movie.synopsis && (
          <p className="mt-2 border-t border-neutral-100 dark:border-neutral-800/80 pt-2 text-xs text-neutral-600 dark:text-neutral-300 line-clamp-2">
            <span className="font-bold text-neutral-700 dark:text-neutral-200">Trama: </span>
            {movie.synopsis}
          </p>
        )}

        {/* Quote preview or review preview */}
        {movie.favoriteQuote ? (
          <div className="mt-2 flex items-start gap-1.5 border-t border-neutral-100 dark:border-neutral-800/80 pt-2 text-xs italic text-neutral-600 dark:text-neutral-300 font-serif-quote line-clamp-2">
            <Quote className="h-3 w-3 shrink-0 text-amber-500/70 mt-0.5" />
            <span>“{movie.favoriteQuote}”</span>
          </div>
        ) : !movie.synopsis && movie.review ? (
          <p className="mt-2 border-t border-neutral-100 dark:border-neutral-800/80 pt-2 text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2">
            {movie.review}
          </p>
        ) : null}
      </div>
    </div>
  );
};
