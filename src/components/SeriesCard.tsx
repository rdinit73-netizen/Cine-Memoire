import React, { useState } from 'react';
import {
  Star,
  Tv,
  Play,
  Plus,
  CheckCircle2,
  Calendar,
  ChevronRight,
  ExternalLink,
  Flame,
  BookmarkCheck,
  BookOpen,
  Music
} from 'lucide-react';
import { ZoomIn } from 'lucide-react';
import { TVSeries, SeriesStatus } from '../types/series';
import { ColorThemeId } from '../types/movie';
import { getColorTheme } from '../data/colorThemes';
import { getEpisodesForSeason } from '../services/storage';
import { PosterPreviewItem } from './PosterLightboxModal';

interface SeriesCardProps {
  series: TVSeries;
  onClick: () => void;
  onIncrementEpisode?: (id: string, e: React.MouseEvent) => void;
  onPlayTrailer?: (series: TVSeries) => void;
  onPlaySoundtrack?: (series: TVSeries) => void;
  onPreviewPoster?: (poster: PosterPreviewItem) => void;
  themeId?: ColorThemeId;
}

export const SeriesCard: React.FC<SeriesCardProps> = ({
  series,
  onClick,
  onIncrementEpisode,
  onPlayTrailer,
  onPlaySoundtrack,
  onPreviewPoster,
  themeId = 'amber',
}) => {
  const [imageError, setImageError] = useState(false);
  const [justIncremented, setJustIncremented] = useState(false);
  const theme = getColorTheme(themeId);

  const seasonMaxEp = getEpisodesForSeason(series, series.currentSeason);
  const isAtSeasonEnd = Boolean(seasonMaxEp && series.currentEpisode >= seasonMaxEp);
  const isAtSeriesEnd = Boolean(
    isAtSeasonEnd && series.totalSeasons && series.currentSeason >= series.totalSeasons
  );

  const handleIncrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onIncrementEpisode) {
      onIncrementEpisode(series.id, e);
      setJustIncremented(true);
      setTimeout(() => setJustIncremented(false), 1200);
    }
  };

  const getStatusBadge = (status: SeriesStatus) => {
    switch (status) {
      case 'watching':
        return { label: 'In Visione', color: 'text-amber-500 bg-amber-500/10 border-amber-500/20' };
      case 'completed':
        return { label: 'Completata', color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' };
      case 'on_hold':
        return { label: 'In Pausa', color: 'text-sky-500 bg-sky-500/10 border-sky-500/20' };
      case 'dropped':
        return { label: 'Abbandonata', color: 'text-rose-500 bg-rose-500/10 border-rose-500/20' };
      case 'watchlist':
        return { label: 'Da Iniziare', color: 'text-purple-500 bg-purple-500/10 border-purple-500/20' };
    }
  };

  const statusBadge = getStatusBadge(series.status);

  // Calculate episode progress percentage using exact current season count
  const totalEp = seasonMaxEp || series.totalEpisodes || 10;
  const progressPercent = Math.min(100, Math.round((series.currentEpisode / totalEp) * 100));
  const currentEpisodeData = series.episodes?.find(
    (ep) => ep.season === series.currentSeason && ep.episode === series.currentEpisode
  );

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
      className="group relative flex flex-col sm:flex-row gap-3.5 sm:gap-5 w-full overflow-hidden rounded-2xl sm:rounded-3xl border border-neutral-200/90 bg-white p-3.5 sm:p-5 text-left transition-all hover:border-neutral-400 hover:shadow-xl dark:border-neutral-800/90 dark:bg-neutral-900/90 dark:hover:border-neutral-700 cursor-pointer"
    >
      {/* Poster area (click to enlarge) */}
      <div className="flex sm:flex-col items-start gap-3 sm:gap-0 w-full sm:w-auto shrink-0">
        <div
          onClick={(e) => {
            if (onPreviewPoster && series.posterUrl) {
              e.stopPropagation();
              onPreviewPoster({
                url: series.posterUrl,
                title: series.title,
                subtitle: `Stagione ${series.currentSeason} · ${series.creator}`,
              });
            }
          }}
          title={series.posterUrl ? 'Clicca per ingrandire la locandina' : undefined}
          className="relative aspect-[3/4] w-22 sm:w-36 md:w-40 shrink-0 overflow-hidden rounded-xl sm:rounded-2xl bg-neutral-950 shadow-md ring-1 ring-black/5 dark:ring-white/10 group/poster cursor-zoom-in"
        >
          {!imageError && series.posterUrl?.trim() ? (
            <>
              <img
                src={series.posterUrl.trim()}
                alt={`Locandina di ${series.title}`}
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="hidden sm:block absolute bottom-8 right-2 rounded-md bg-black/70 p-1 text-white opacity-0 group-hover/poster:opacity-100 transition-opacity pointer-events-none">
                <ZoomIn className="h-3.5 w-3.5" />
              </div>
            </>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center bg-gradient-to-br from-neutral-800 to-neutral-950 text-neutral-400">
              <Tv className="h-8 w-8 text-amber-400 mb-1" />
              <span className="text-[10px] font-bold text-neutral-200 line-clamp-2">{series.title}</span>
            </div>
          )}

          {/* SxxExx Floating Badge on poster */}
          <div
            className="absolute top-2 left-2 flex items-center gap-1 rounded-md sm:rounded-lg px-2 py-1 text-xs font-black shadow-md tracking-wider font-tabular"
            style={{
              backgroundColor: theme.primaryHex,
              color: '#000',
            }}
          >
            <span>S{series.currentSeason} · E{String(series.currentEpisode).padStart(2, '0')}</span>
          </div>

          {/* Rating tag on poster */}
          {series.rating > 0 && (
            <div className="absolute top-2 right-2 flex items-center gap-1 rounded-md sm:rounded-lg bg-black/80 backdrop-blur-md px-1.5 py-0.5 text-[10px] font-bold text-amber-400">
              <Star className="h-3 w-3 fill-current" />
              <span>{series.rating.toFixed(1)}</span>
            </div>
          )}

          {/* Platform banner at bottom of poster */}
          {series.platform && (
            <div className="absolute bottom-2 left-2 right-2 rounded bg-black/80 backdrop-blur-xs px-1.5 py-0.5 text-[10px] font-semibold text-neutral-200 text-center truncate">
              {series.platform}
            </div>
          )}
        </div>

        {/* Smartphone top details */}
        <div className="sm:hidden flex-1 min-w-0">
          <div className="flex items-start justify-between gap-1">
            <h3 className="text-base font-bold tracking-tight text-neutral-900 group-hover:text-amber-500 dark:text-white dark:group-hover:text-amber-400 transition-colors truncate">
              {series.title}
            </h3>
            <span className="text-[11px] font-semibold text-neutral-500 shrink-0">
              {series.yearStart}{series.yearEnd ? `-${series.yearEnd}` : ''}
            </span>
          </div>

          <p className="text-xs font-medium text-neutral-600 dark:text-neutral-400 truncate mt-0.5">
            {series.creator}
          </p>

          {/* Status & Current Season badge */}
          <div className="mt-2 flex items-center gap-2">
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${statusBadge.color}`}>
              {statusBadge.label}
            </span>
            <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
              Stagione {series.currentSeason}, Ep. {series.currentEpisode}
            </span>
          </div>

          {/* Smartphone quick +1 episode button */}
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={handleIncrement}
              disabled={isAtSeriesEnd && series.status === 'completed'}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition-all shadow-sm active:scale-95 disabled:opacity-50 ${
                justIncremented
                  ? 'bg-emerald-500 text-white scale-105'
                  : 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90'
              }`}
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>
                {justIncremented
                  ? 'Visto! ✓'
                  : isAtSeriesEnd
                  ? 'Serie Completata'
                  : isAtSeasonEnd
                  ? `Passa a S${series.currentSeason + 1} E01`
                  : '+1 Puntata'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Details */}
      <div className="flex flex-1 flex-col justify-between min-w-0">
        <div>
          {/* Desktop Title & Years */}
          <div className="hidden sm:flex items-baseline justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-lg sm:text-xl font-bold tracking-tight text-neutral-900 group-hover:text-amber-500 dark:text-white dark:group-hover:text-amber-400 transition-colors">
                {series.title}
              </h3>
              {series.originalTitle && series.originalTitle !== series.title && (
                <p className="text-xs italic text-neutral-500 dark:text-neutral-400">
                  {series.originalTitle}
                </p>
              )}
            </div>
            <span className="text-sm font-bold font-tabular text-neutral-500 dark:text-neutral-400 shrink-0">
              {series.yearStart}{series.yearEnd ? `–${series.yearEnd}` : '–in corso'}
            </span>
          </div>

          {/* Creator & Genres */}
          <div className="hidden sm:flex mt-1 items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300">
            <span className="font-semibold text-neutral-900 dark:text-neutral-100">
              Showrunner / Ideatore: {series.creator}
            </span>
            <span className="text-neutral-400">·</span>
            <span>{series.genres.join(', ')}</span>
          </div>

          {/* Season & Episode Tracker Block */}
          <div className="mt-3.5 rounded-2xl border border-neutral-200/80 bg-neutral-50/80 dark:border-neutral-800 dark:bg-neutral-800/50 p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="text-xs font-bold text-neutral-900 dark:text-white">
                  Progresso: Stagione {series.currentSeason}, Episodio {series.currentEpisode}
                </span>
                {seasonMaxEp && (
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400 font-tabular">
                    (di {seasonMaxEp} ep.)
                  </span>
                )}
                {series.totalSeasons && (
                  <span className="text-[10px] font-semibold text-neutral-400">
                    · {series.totalSeasons} stagioni totali
                  </span>
                )}
              </div>

              {/* Progress bar */}
              <div className="mt-2 h-1.5 w-full sm:w-64 rounded-full bg-neutral-200 dark:bg-neutral-700 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${progressPercent}%`,
                    backgroundColor: theme.primaryHex,
                  }}
                />
              </div>
            </div>

            {/* Quick Action Button: +1 Episode */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleIncrement}
                disabled={isAtSeriesEnd && series.status === 'completed'}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95 disabled:opacity-50 ${
                  justIncremented
                    ? 'bg-emerald-500 text-white scale-105'
                    : 'text-neutral-950 font-bold hover:opacity-90'
                }`}
                style={
                  justIncremented
                    ? undefined
                    : { backgroundColor: theme.primaryHex }
                }
                title={
                  isAtSeriesEnd
                    ? 'Hai raggiunto l’ultima puntata della serie'
                    : isAtSeasonEnd
                    ? `Passa alla Stagione ${series.currentSeason + 1}, Episodio 1`
                    : 'Avanza di una puntata'
                }
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                <span>
                  {justIncremented
                    ? 'Puntata Registrata!'
                    : isAtSeriesEnd
                    ? 'Serie Finita ✓'
                    : isAtSeasonEnd
                    ? `+1 → S${series.currentSeason + 1} E01`
                    : '+1 Puntata'}
                </span>
              </button>
            </div>
          </div>

          {/* TRAMA TOTALE (Evidenziata per Serie Non Iniziata / Watchlist) */}
          {series.status === 'watchlist' ? (
            <div className="mt-3.5 rounded-2xl border border-purple-500/30 bg-purple-500/10 p-3.5 dark:border-purple-400/25 dark:bg-purple-500/10">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-purple-600 dark:text-purple-300">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Serie Non Iniziata · Trama Totale</span>
                </span>
                {series.totalSeasons && (
                  <span className="text-[10px] font-bold text-purple-500 dark:text-purple-300">
                    {series.totalSeasons} {series.totalSeasons === 1 ? 'stagione' : 'stagioni'}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-neutral-800 dark:text-neutral-200 line-clamp-4">
                {series.synopsis || 'Nessuna trama totale ancora inserita. Apri la scheda per scaricarla o aggiungerla.'}
              </p>
            </div>
          ) : (
            <>
              {/* TRAMA PUNTATA CORRENTE */}
              {currentEpisodeData && (currentEpisodeData.synopsis || currentEpisodeData.title) && (
                <div className="mt-3 rounded-xl border border-neutral-200/80 bg-neutral-50/80 p-3 dark:border-neutral-800 dark:bg-neutral-800/40">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
                      Trama Puntata S{series.currentSeason} · E{String(series.currentEpisode).padStart(2, '0')}
                    </span>
                    {currentEpisodeData.runtimeMinutes && (
                      <span className="text-[10px] font-tabular text-neutral-400">
                        {currentEpisodeData.runtimeMinutes} min
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-neutral-900 dark:text-white mt-0.5">
                    {currentEpisodeData.title}
                  </p>
                  {currentEpisodeData.synopsis && (
                    <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300 line-clamp-2">
                      {currentEpisodeData.synopsis}
                    </p>
                  )}
                </div>
              )}

              {/* TRAMA TOTALE COMPATTA */}
              {series.synopsis && (
                <div className="mt-2.5 rounded-xl border border-neutral-200/60 bg-neutral-50/50 px-3 py-2 dark:border-neutral-800/80 dark:bg-neutral-800/25">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    <BookOpen className="h-3 w-3" />
                    <span>Trama Totale</span>
                  </span>
                  <p className="mt-0.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400 line-clamp-2">
                    {series.synopsis}
                  </p>
                </div>
              )}
            </>
          )}

          {/* Memorable Quote */}
          {series.favoriteQuote && (
            <div className="mt-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-2.5 sm:p-3 dark:border-amber-400/15 dark:bg-amber-400/5">
              <p className="text-xs sm:text-sm italic leading-relaxed text-neutral-800 dark:text-neutral-200 font-serif-quote line-clamp-2">
                “{series.favoriteQuote}”
              </p>
            </div>
          )}

          {/* Review excerpt */}
          {series.review && (
            <p className="mt-2.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300 line-clamp-2">
              {series.review}
            </p>
          )}
        </div>

        {/* Footer info & tags */}
        <div className="mt-3.5 pt-3 border-t border-neutral-100 dark:border-neutral-800/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          {series.tags && series.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {series.tags.slice(0, 3).map((t) => (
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
            <div className="flex flex-wrap items-center gap-1.5">
              {onPlaySoundtrack && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPlaySoundtrack(series);
                  }}
                  className="flex items-center gap-1 text-[11px] font-bold text-neutral-700 dark:text-neutral-200 py-1 px-2.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                  title="Ascolta sigla e Sound Track"
                >
                  <Music className="h-3 w-3 text-amber-500" />
                  <span>Sigla / Sound Track</span>
                </button>
              )}

              {series.sceneClipUrl && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPlayTrailer && onPlayTrailer(series);
                  }}
                  className="flex items-center gap-1 text-[11px] font-bold text-amber-500 dark:text-amber-400 py-1 px-2.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 transition-colors"
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>Trailer / Scena</span>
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
};
