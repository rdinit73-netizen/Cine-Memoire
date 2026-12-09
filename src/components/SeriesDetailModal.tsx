import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Star,
  Tv,
  Play,
  Calendar,
  Plus,
  Minus,
  CheckCircle2,
  Edit3,
  Trash2,
  ExternalLink,
  Quote,
  Flame,
  Layers,
  ZoomIn,
  Globe,
  Clock,
  BookOpen,
  Download,
  Loader2,
  Check,
  Music
} from 'lucide-react';
import { TVSeries, SeriesStatus, SeriesEpisode } from '../types/series';
import { ColorThemeId } from '../types/movie';
import { getColorTheme } from '../data/colorThemes';
import { getImdbTitleUrl, getImdbTrailerGalleryUrl } from '../utils/sceneHelper';
import { getEpisodesForSeason } from '../services/storage';
import { fetchSeriesEpisodePlots } from '../services/movieSearch';
import { isProbablyItalian } from '../services/translation';
import { PosterPreviewItem } from './PosterLightboxModal';

interface SeriesDetailModalProps {
  series: TVSeries | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (series: TVSeries) => void;
  onDelete: (id: string) => void;
  onUpdateProgress: (id: string, season: number, episode: number, status?: SeriesStatus) => void;
  onIncrementEpisode?: (id: string) => void;
  onSaveEpisodes?: (
    id: string,
    episodes: SeriesEpisode[],
    synopsis?: string,
    episodesPerSeason?: number[]
  ) => void;
  onPlayTrailer?: (series: TVSeries) => void;
  onPlaySoundtrack?: (series: TVSeries) => void;
  onPreviewPoster?: (poster: PosterPreviewItem) => void;
  themeId?: ColorThemeId;
}

export const SeriesDetailModal: React.FC<SeriesDetailModalProps> = ({
  series,
  isOpen,
  onClose,
  onEdit,
  onDelete,
  onUpdateProgress,
  onIncrementEpisode,
  onSaveEpisodes,
  onPlayTrailer,
  onPlaySoundtrack,
  onPreviewPoster,
  themeId = 'amber',
}) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [guideSeason, setGuideSeason] = useState<number>(1);
  const [isFetchingPlots, setIsFetchingPlots] = useState(false);
  const [fetchStatusMsg, setFetchStatusMsg] = useState<string | null>(null);
  const [editingEp, setEditingEp] = useState<{
    season: number;
    episode: number;
    title: string;
    synopsis: string;
  } | null>(null);
  const autoTranslatedIdsRef = useRef<Set<string>>(new Set());
  const activeSeriesIdRef = useRef<string | null>(null);
  const theme = getColorTheme(themeId);

  useEffect(() => {
    activeSeriesIdRef.current = isOpen && series ? series.id : null;
    if (series) {
      setGuideSeason(series.currentSeason || 1);
      setFetchStatusMsg(null);
      setEditingEp(null);
      setShowDeleteConfirm(false);
      setIsFetchingPlots(false);

      const hasForeignSynopsis = Boolean(series.synopsis && !isProbablyItalian(series.synopsis));
      const hasForeignEpisodes = Boolean(
        series.episodes?.some((ep) => ep.synopsis && !isProbablyItalian(ep.synopsis))
      );
      if (
        isOpen &&
        onSaveEpisodes &&
        (hasForeignSynopsis || hasForeignEpisodes) &&
        !autoTranslatedIdsRef.current.has(series.id)
      ) {
        const targetId = series.id;
        autoTranslatedIdsRef.current.add(targetId);
        setIsFetchingPlots(true);
        fetchSeriesEpisodePlots(
          series.title,
          series.imdbId,
          series.originalTitle,
          series.episodes || [],
          series.synopsis,
          series.yearStart,
          false
        )
          .then((res) => {
            if (res.episodes.length > 0 || res.synopsis) {
              onSaveEpisodes(
                targetId,
                res.episodes,
                res.synopsis || undefined,
                !series.episodesPerSeason || series.episodesPerSeason.length === 0
                  ? res.episodesPerSeason
                  : undefined
              );
              if (activeSeriesIdRef.current === targetId) {
                const withPlotCount = res.episodes.filter((e) => Boolean(e.synopsis)).length;
                setFetchStatusMsg(`Tradotte automaticamente ${withPlotCount} puntate in italiano!`);
              }
            }
          })
          .catch(() => {})
          .finally(() => {
            if (activeSeriesIdRef.current === targetId) {
              setIsFetchingPlots(false);
            }
          });
      }
    }
  }, [series?.id, isOpen]);

  if (!isOpen || !series) return null;

  const currentEpisodeData = series.episodes?.find(
    (ep) => ep.season === series.currentSeason && ep.episode === series.currentEpisode
  );

  const handleFetchEpisodePlots = async () => {
    if (isFetchingPlots) return;
    const targetId = series.id;
    setIsFetchingPlots(true);
    setFetchStatusMsg(null);
    try {
      const res = await fetchSeriesEpisodePlots(
        series.title,
        series.imdbId,
        series.originalTitle,
        series.episodes || [],
        series.synopsis,
        series.yearStart,
        true
      );
      if (res.episodes.length > 0 || res.synopsis) {
        onSaveEpisodes?.(
          targetId,
          res.episodes,
          res.synopsis || undefined,
          res.episodesPerSeason && res.episodesPerSeason.length > 0
            ? res.episodesPerSeason
            : undefined
        );
        if (activeSeriesIdRef.current === targetId) {
          const withPlotCount = res.episodes.filter((e) => Boolean(e.synopsis)).length;
          const notes: string[] = [];
          if (res.wikiCount > 0) notes.push(`${res.wikiCount} da Wikipedia IT`);
          if (res.translatedCount > 0) notes.push(`${res.translatedCount} tradotte in IT`);
          const suffix = notes.length > 0 ? ` (${notes.join(', ')})` : '';
          setFetchStatusMsg(`Aggiornate ${withPlotCount} puntate in italiano${suffix}!`);
        }
      } else if (activeSeriesIdRef.current === targetId) {
        setFetchStatusMsg('Nessuna nuova trama puntata trovata online.');
      }
    } catch {
      if (activeSeriesIdRef.current === targetId) {
        setFetchStatusMsg('Errore di rete durante il recupero trame.');
      }
    } finally {
      if (activeSeriesIdRef.current === targetId) {
        setIsFetchingPlots(false);
      }
    }
  };

  const handleSaveSingleEpisode = () => {
    if (!editingEp) return;
    const updatedList = [...(series.episodes || [])];
    const idx = updatedList.findIndex(
      (ep) => ep.season === editingEp.season && ep.episode === editingEp.episode
    );
    const nextEntry: SeriesEpisode = {
      ...(idx >= 0 ? updatedList[idx] : { season: editingEp.season, episode: editingEp.episode }),
      season: editingEp.season,
      episode: editingEp.episode,
      title: editingEp.title.trim() || `Episodio ${editingEp.episode}`,
      synopsis: editingEp.synopsis.trim() || undefined,
    };
    if (idx >= 0) {
      updatedList[idx] = nextEntry;
    } else {
      updatedList.push(nextEntry);
    }
    updatedList.sort((a, b) => a.season - b.season || a.episode - b.episode);
    onSaveEpisodes?.(series.id, updatedList);
    setEditingEp(null);
  };

  const seasonMaxEp = getEpisodesForSeason(series, series.currentSeason);
  const isAtSeasonEnd = Boolean(seasonMaxEp && series.currentEpisode >= seasonMaxEp);
  const isAtMaxSeason = Boolean(series.totalSeasons && series.currentSeason >= series.totalSeasons);
  const isAtSeriesEnd = isAtSeasonEnd && isAtMaxSeason;

  const handleSeasonChange = (delta: number) => {
    let nextSeason = Math.max(1, series.currentSeason + delta);
    if (series.totalSeasons && series.totalSeasons > 0) {
      nextSeason = Math.min(nextSeason, series.totalSeasons);
    }
    if (nextSeason !== series.currentSeason) {
      onUpdateProgress(series.id, nextSeason, 1);
    }
  };

  const handleEpisodeChange = (delta: number) => {
    if (delta > 0) {
      if (onIncrementEpisode) {
        onIncrementEpisode(series.id);
        return;
      }
      const nextEp = series.currentEpisode + delta;
      if (seasonMaxEp && nextEp > seasonMaxEp) {
        if (isAtMaxSeason) {
          onUpdateProgress(series.id, series.currentSeason, seasonMaxEp, 'completed');
        } else {
          onUpdateProgress(series.id, series.currentSeason + 1, 1);
        }
      } else {
        onUpdateProgress(series.id, series.currentSeason, nextEp);
      }
    } else {
      const nextEp = Math.max(1, series.currentEpisode + delta);
      onUpdateProgress(series.id, series.currentSeason, nextEp);
    }
  };

  const handleMarkSeasonCompleted = () => {
    if (isAtMaxSeason) {
      handleMarkAllCompleted();
      return;
    }
    const nextSeason = series.currentSeason + 1;
    onUpdateProgress(series.id, nextSeason, 1);
  };

  const handleMarkAllCompleted = () => {
    const finalSeason = series.totalSeasons || series.currentSeason;
    const finalMaxEp = getEpisodesForSeason(series, finalSeason) || series.currentEpisode;
    onUpdateProgress(series.id, finalSeason, finalMaxEp, 'completed');
  };

  const imdbPageUrl = getImdbTitleUrl(series.imdbId, series.title);
  const imdbTrailersUrl = getImdbTrailerGalleryUrl(series.imdbId, series.title);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-neutral-200 bg-white text-neutral-900 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 transition-all flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Smartphone top drag handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
          <div className="h-1 w-12 rounded-full bg-neutral-300 dark:bg-neutral-700" />
        </div>

        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 pb-3 border-b border-neutral-200 dark:border-neutral-800 shrink-0">
          <div className="flex items-center gap-2">
            <span
              className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md"
              style={{
                backgroundColor: `${theme.primaryHex}20`,
                color: theme.primaryHex,
              }}
            >
              Scheda Serie TV
            </span>
            {series.imdbId && (
              <a
                href={imdbPageUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-[#F5C518] text-black hover:opacity-90"
              >
                <span>IMDb {series.imdbId}</span>
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => onEdit(series)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700 transition-colors"
              title="Modifica Serie"
            >
              <Edit3 className="h-4 w-4" />
            </button>
            <button
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Hero Section: Poster, Title, Showrunner */}
        <div className="p-4 sm:p-6 flex flex-col sm:flex-row gap-4 sm:gap-6 border-b border-neutral-100 dark:border-neutral-800/80">
          <div
            onClick={() => {
              if (onPreviewPoster && series.posterUrl) {
                onPreviewPoster({
                  url: series.posterUrl,
                  title: series.title,
                  subtitle: `Stagione ${series.currentSeason} · ${series.creator}`,
                });
              }
            }}
            title={series.posterUrl ? 'Clicca per ingrandire la locandina' : undefined}
            className="relative aspect-[3/4] w-28 sm:w-44 shrink-0 overflow-hidden rounded-2xl bg-neutral-950 shadow-lg mx-auto sm:mx-0 group/poster cursor-zoom-in"
          >
            {series.posterUrl?.trim() ? (
              <>
                <img
                  src={series.posterUrl.trim()}
                  alt={series.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover/poster:scale-105"
                />
                <div className="absolute bottom-2 right-2 rounded-lg bg-black/75 p-1.5 text-white opacity-80 sm:opacity-0 sm:group-hover/poster:opacity-100 transition-opacity pointer-events-none">
                  <ZoomIn className="h-3.5 w-3.5" />
                </div>
              </>
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center p-3 text-center bg-neutral-900 text-neutral-400">
                <Tv className="h-10 w-10 text-amber-500 mb-2" />
                <span className="text-xs font-bold">{series.title}</span>
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 text-center sm:text-left">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
              {series.title}
            </h2>
            {series.originalTitle && series.originalTitle !== series.title && (
              <p className="text-xs italic text-neutral-500 dark:text-neutral-400 mt-0.5">
                {series.originalTitle}
              </p>
            )}

            <p className="mt-1.5 text-xs sm:text-sm font-semibold text-neutral-700 dark:text-neutral-300">
              Ideata da <span className="font-bold text-neutral-900 dark:text-white">{series.creator}</span>
            </p>

            <div className="mt-2 flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs text-neutral-500 dark:text-neutral-400">
              <span>{series.yearStart}{series.yearEnd ? `–${series.yearEnd}` : '–in corso'}</span>
              <span>·</span>
              <span>{series.platform || 'Streaming'}</span>
              {series.runtimeMinutes && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 font-tabular">
                    <Clock className="h-3 w-3" />
                    {series.runtimeMinutes}m/ep
                  </span>
                </>
              )}
              {series.country && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Globe className="h-3 w-3" />
                    {series.country}
                  </span>
                </>
              )}
              <span>·</span>
              <span>{series.genres.join(', ')}</span>
            </div>

            {/* Rating & IMDb Rating */}
            {(series.rating > 0 || series.imdbRating) && (
              <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2 text-amber-500">
                {series.rating > 0 && (
                  <>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`h-4 w-4 ${series.rating >= s ? 'fill-current' : 'text-neutral-300 dark:text-neutral-700'}`}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100 font-tabular ml-1">
                      {series.rating.toFixed(1)} / 5.0
                    </span>
                  </>
                )}
                {series.imdbRating && (
                  <span className="inline-flex items-center rounded-md bg-[#F5C518] px-2 py-0.5 text-[11px] font-black text-black">
                    IMDb {series.imdbRating.toFixed(1)}
                  </span>
                )}
              </div>
            )}

            {/* Trailer & Sigla / Colonna Sonora buttons */}
            <div className="mt-4 flex flex-wrap justify-center sm:justify-start gap-2">
              {series.sceneClipUrl && (
                <button
                  type="button"
                  onClick={() => onPlayTrailer && onPlayTrailer(series)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-neutral-950 font-bold text-xs shadow-md transition-all active:scale-95"
                  style={{ backgroundColor: theme.primaryHex }}
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Trailer / Scena Cult</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => (onPlaySoundtrack ? onPlaySoundtrack(series) : onPlayTrailer && onPlayTrailer(series))}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 font-bold text-xs hover:bg-amber-500/20 transition-all active:scale-95"
              >
                <Music className="h-3.5 w-3.5" />
                <span>Ascolta Sigla / Sound Track</span>
              </button>
            </div>
          </div>
        </div>

        {/* PROGRESSO VISIONE: STAGIONE E PUNTATA (Richiesta specifica utente) */}
        <div className="p-4 sm:p-6 space-y-5">
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/80 dark:bg-neutral-800/40 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-black uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Punto a cui sei arrivato
              </span>
              <span
                className="text-xs font-black px-2.5 py-1 rounded-lg"
                style={{
                  backgroundColor: `${theme.primaryHex}20`,
                  color: theme.primaryHex,
                }}
              >
                S{series.currentSeason} · E{String(series.currentEpisode).padStart(2, '0')}
              </span>
            </div>

            {/* Interactive Steppers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Season Stepper */}
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-3 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                    Stagione
                  </span>
                  <span className="text-lg font-black text-neutral-900 dark:text-white font-tabular">
                    Stagione {series.currentSeason}
                  </span>
                  {series.totalSeasons && (
                    <span className="text-[11px] text-neutral-400 block">
                      su {series.totalSeasons} totali
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleSeasonChange(-1)}
                    disabled={series.currentSeason <= 1}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 disabled:opacity-30 hover:bg-neutral-200"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleSeasonChange(1)}
                    disabled={isAtMaxSeason}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 disabled:opacity-30 hover:bg-neutral-200"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Episode Stepper */}
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-3 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                    Puntata / Episodio
                  </span>
                  <span className="text-lg font-black text-neutral-900 dark:text-white font-tabular">
                    Episodio {series.currentEpisode}
                  </span>
                  {seasonMaxEp && (
                    <span className="text-[11px] text-neutral-400 block">
                      su {seasonMaxEp} in questa stagione
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleEpisodeChange(-1)}
                    disabled={series.currentEpisode <= 1}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 disabled:opacity-30 hover:bg-neutral-200"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleEpisodeChange(1)}
                    disabled={isAtSeriesEnd && series.status === 'completed'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-950 font-bold hover:opacity-90 disabled:opacity-40"
                    style={{ backgroundColor: theme.primaryHex }}
                    title={
                      isAtSeasonEnd && !isAtMaxSeason
                        ? `Avanza alla Stagione ${series.currentSeason + 1}, Episodio 1`
                        : 'Aggiungi 1 puntata'
                    }
                  >
                    <Plus className="h-4 w-4 stroke-[2.5]" />
                  </button>
                </div>
              </div>
            </div>

            {/* Per-Season Episode Map */}
            {series.episodesPerSeason && series.episodesPerSeason.length > 0 && (
              <div className="mt-3 pt-3 border-t border-neutral-200/70 dark:border-neutral-700/60">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5">
                  Puntate per Stagione (clicca per saltare):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {series.episodesPerSeason.map((epCount, idx) => {
                    const sNum = idx + 1;
                    const isCurrent = sNum === series.currentSeason;
                    return (
                      <button
                        key={sNum}
                        type="button"
                        onClick={() => onUpdateProgress(series.id, sNum, 1)}
                        className={`rounded-lg px-2 py-1 text-[11px] font-bold transition-all font-tabular ${
                          isCurrent
                            ? 'text-neutral-950 shadow-xs'
                            : 'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:border-neutral-400'
                        }`}
                        style={isCurrent ? { backgroundColor: theme.primaryHex } : undefined}
                      >
                        S{sNum}: {epCount} ep.
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TRAMA PUNTATA CORRENTE */}
            <div className="mt-3.5 rounded-xl border border-neutral-200/80 bg-white dark:border-neutral-700/80 dark:bg-neutral-900/90 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  Trama Puntata Corrente · S{series.currentSeason}E{String(series.currentEpisode).padStart(2, '0')}
                </span>
                {onSaveEpisodes && (
                  <button
                    type="button"
                    onClick={() => {
                      setGuideSeason(series.currentSeason);
                      setEditingEp({
                        season: series.currentSeason,
                        episode: series.currentEpisode,
                        title: currentEpisodeData?.title || `Episodio ${series.currentEpisode}`,
                        synopsis: currentEpisodeData?.synopsis || '',
                      });
                    }}
                    className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline"
                  >
                    {currentEpisodeData?.synopsis ? 'Modifica trama' : '+ Aggiungi trama'}
                  </button>
                )}
              </div>
              {currentEpisodeData ? (
                <>
                  <p className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white mt-0.5">
                    {currentEpisodeData.title}
                    {currentEpisodeData.runtimeMinutes ? (
                      <span className="ml-2 text-[11px] font-normal text-neutral-400">
                        ({currentEpisodeData.runtimeMinutes} min)
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                    {currentEpisodeData.synopsis || 'Nessuna trama inserita per questo episodio.'}
                  </p>
                </>
              ) : (
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  Nessuna trama salvata per S{series.currentSeason}·E{String(series.currentEpisode).padStart(2, '0')}. Puoi scaricarle qui sotto da TVMaze o aggiungerla manualmente.
                </p>
              )}
            </div>

            {/* Quick action buttons */}
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <button
                onClick={() => handleEpisodeChange(1)}
                disabled={isAtSeriesEnd && series.status === 'completed'}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-neutral-950 shadow-sm disabled:opacity-50"
                style={{ backgroundColor: theme.primaryHex }}
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                <span>
                  {isAtSeriesEnd
                    ? 'Serie Completata ✓'
                    : isAtSeasonEnd
                    ? `+1 → Passa a Stagione ${series.currentSeason + 1}, Ep. 1`
                    : '+1 Puntata Vista'}
                </span>
              </button>

              {!isAtMaxSeason && (
                <button
                  onClick={handleMarkSeasonCompleted}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Completa Stagione e vai alla successiva</span>
                </button>
              )}

              <button
                onClick={handleMarkAllCompleted}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <Layers className="h-3.5 w-3.5 text-amber-500" />
                <span>Segna Tutta la Serie come Completata</span>
              </button>
            </div>
          </div>

          {/* TRAMA TOTALE DELLA SERIE (Sempre visibile, evidenziata per Da Iniziare / Watchlist) */}
          <div
            className={`rounded-2xl border p-4 space-y-3 ${
              series.status === 'watchlist'
                ? 'border-purple-500/35 bg-purple-500/10 dark:border-purple-400/30 dark:bg-purple-500/10'
                : 'border-neutral-200/80 bg-neutral-50/70 dark:border-neutral-800 dark:bg-neutral-800/40'
            }`}
          >
            <div>
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider ${
                  series.status === 'watchlist'
                    ? 'text-purple-600 dark:text-purple-300'
                    : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>
                  {series.status === 'watchlist'
                    ? 'Serie Non Iniziata · Trama Totale della Serie'
                    : 'Trama Totale della Serie'}
                </span>
              </span>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-neutral-800 dark:text-neutral-200">
                {series.synopsis || 'Trama totale non ancora inserita. Premi "Scarica Trame" qui sotto o modifica la scheda.'}
              </p>
            </div>

            {series.cast && (
              <div className="pt-2.5 border-t border-neutral-200/60 dark:border-neutral-700/50">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block">
                  Cast Principale
                </span>
                <p className="mt-1 text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                  {series.cast}
                </p>
              </div>
            )}
          </div>

          {/* TRAME SINGOLE PUNTATE PER STAGIONE */}
          {(() => {
            const seasonNumbersSet = new Set<number>();
            const declaredSeasons = Math.max(
              series.totalSeasons || 1,
              series.episodesPerSeason?.length || 1,
              series.currentSeason || 1
            );
            for (let s = 1; s <= declaredSeasons; s++) seasonNumbersSet.add(s);
            (series.episodes || []).forEach((ep) => {
              if (ep.season > 0) seasonNumbersSet.add(ep.season);
            });
            const seasonTabs = Array.from(seasonNumbersSet).sort((a, b) => a - b);
            const activeSeason = seasonTabs.includes(guideSeason) ? guideSeason : (seasonTabs[0] || 1);

            const epMaxInSeason = getEpisodesForSeason(series, activeSeason) || 0;
            const storedInSeason = (series.episodes || []).filter((ep) => ep.season === activeSeason);
            const maxStoredNum = storedInSeason.reduce((max, ep) => Math.max(max, ep.episode), 0);
            const countToRender = Math.max(epMaxInSeason, maxStoredNum);

            const episodesToRender: SeriesEpisode[] = [];
            if (countToRender > 0) {
              for (let epNum = 1; epNum <= countToRender; epNum++) {
                const found = storedInSeason.find((ep) => ep.episode === epNum);
                episodesToRender.push(
                  found || {
                    season: activeSeason,
                    episode: epNum,
                    title: `Episodio ${epNum}`,
                  }
                );
              }
            } else {
              episodesToRender.push(...storedInSeason.sort((a, b) => a.episode - b.episode));
            }

            return (
              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/35 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-black uppercase tracking-wider text-neutral-900 dark:text-white flex items-center gap-1.5">
                      <Tv className="h-3.5 w-3.5 text-amber-500" />
                      <span>Trame Singole Puntate</span>
                    </span>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      {(series.episodes?.filter((e) => e.synopsis).length || 0)} puntate con trama salvata
                    </span>
                  </div>

                  {onSaveEpisodes && (
                    <button
                      type="button"
                      onClick={handleFetchEpisodePlots}
                      disabled={isFetchingPlots}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-1.5 text-[11px] font-bold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-60"
                    >
                      {isFetchingPlots ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      <span>{isFetchingPlots ? 'Scarico & Traduco...' : 'Scarica / Traduci Trame'}</span>
                    </button>
                  )}
                </div>

                {fetchStatusMsg && (
                  <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {fetchStatusMsg}
                  </p>
                )}

                {/* Season Tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  {seasonTabs.map((sNum) => {
                    const isSelected = sNum === activeSeason;
                    return (
                      <button
                        key={sNum}
                        type="button"
                        onClick={() => setGuideSeason(sNum)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-all ${
                          isSelected
                            ? 'text-neutral-950 shadow-xs'
                            : 'border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300'
                        }`}
                        style={isSelected ? { backgroundColor: theme.primaryHex } : undefined}
                      >
                        Stagione {sNum}
                      </button>
                    );
                  })}
                </div>

                {/* Inline Editor if editing a specific episode */}
                {editingEp && editingEp.season === activeSeason && (
                  <div className="rounded-xl border-2 border-amber-500/40 bg-white dark:bg-neutral-900 p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-amber-600 dark:text-amber-400">
                        Modifica Trama · S{editingEp.season}E{String(editingEp.episode).padStart(2, '0')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingEp(null)}
                        className="text-xs text-neutral-400 hover:text-neutral-600"
                      >
                        Annulla
                      </button>
                    </div>
                    <input
                      type="text"
                      value={editingEp.title}
                      onChange={(e) => setEditingEp({ ...editingEp, title: e.target.value })}
                      placeholder="Titolo episodio"
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-3 py-1.5 text-xs font-semibold text-neutral-900 dark:text-white"
                    />
                    <textarea
                      rows={3}
                      value={editingEp.synopsis}
                      onChange={(e) => setEditingEp({ ...editingEp, synopsis: e.target.value })}
                      placeholder="Scrivi la trama di questa puntata..."
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 p-2.5 text-xs leading-relaxed text-neutral-900 dark:text-white"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleSaveSingleEpisode}
                        className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold text-neutral-950"
                        style={{ backgroundColor: theme.primaryHex }}
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Salva Trama Puntata</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Episodes list for active season */}
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {episodesToRender.map((ep) => {
                    const isCurrentEp =
                      ep.season === series.currentSeason && ep.episode === series.currentEpisode;
                    return (
                      <div
                        key={`${ep.season}-${ep.episode}`}
                        className={`rounded-xl border p-3 transition-all ${
                          isCurrentEp
                            ? 'border-amber-500/60 bg-amber-500/5 dark:bg-amber-400/5'
                            : 'border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900/70'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-md px-1.5 py-0.5 text-[10px] font-black font-tabular ${
                                  isCurrentEp
                                    ? 'text-neutral-950'
                                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                                }`}
                                style={isCurrentEp ? { backgroundColor: theme.primaryHex } : undefined}
                              >
                                E{String(ep.episode).padStart(2, '0')}
                              </span>
                              <span className="text-xs font-bold text-neutral-900 dark:text-white">
                                {ep.title}
                              </span>
                              {ep.runtimeMinutes && (
                                <span className="text-[10px] text-neutral-400 font-tabular">
                                  · {ep.runtimeMinutes}m
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                              {ep.synopsis || 'Trama puntata non ancora disponibile.'}
                            </p>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {onSaveEpisodes && (
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingEp({
                                    season: ep.season,
                                    episode: ep.episode,
                                    title: ep.title,
                                    synopsis: ep.synopsis || '',
                                  })
                                }
                                title="Modifica trama puntata"
                                className="flex h-7 w-7 items-center justify-center rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200"
                              >
                                <Edit3 className="h-3 w-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onUpdateProgress(series.id, ep.season, ep.episode)}
                              className="rounded-lg border border-neutral-200 dark:border-neutral-700 px-2 py-1 text-[10px] font-bold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                            >
                              {isCurrentEp ? 'Attuale ✓' : 'Segna qui'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Memorable Quote */}
          {series.favoriteQuote && (
            <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 dark:border-amber-400/15 dark:bg-amber-400/5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 block mb-1">
                Battuta / Citazione Iconica
              </span>
              <p className="text-sm italic font-serif-quote text-neutral-800 dark:text-neutral-200">
                “{series.favoriteQuote}”
              </p>
            </div>
          )}

          {/* Review / Personal Notes */}
          {series.review && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5">
                Recensione & Impressioni
              </h4>
              <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300 whitespace-pre-line">
                {series.review}
              </p>
            </div>
          )}

          {/* Links to IMDb */}
          {series.imdbId && (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={imdbTrailersUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-500 hover:underline"
              >
                <span>Guarda Trailer & Video su IMDb.com</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}

          {/* Delete action */}
          <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
            {!showDeleteConfirm ? (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="flex items-center gap-1.5 text-xs font-medium text-red-600 hover:text-red-700 dark:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Elimina serie dal diario</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-red-600 font-medium">Confermi l'eliminazione?</span>
                <button
                  onClick={() => onDelete(series.id)}
                  className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                >
                  Sì, elimina
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="rounded-lg border border-neutral-300 px-2.5 py-1.5 text-xs font-medium"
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
