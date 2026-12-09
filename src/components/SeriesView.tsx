import React, { useState, useMemo } from 'react';
import {
  Tv,
  Plus,
  Search,
  Filter,
  SlidersHorizontal,
  Flame,
  CheckCircle2,
  Clock,
  Layers,
  Sparkles,
  BellRing,
  RefreshCw,
} from 'lucide-react';
import { TVSeries, SeriesStatus, SeriesReleaseAlert } from '../types/series';
import { ColorThemeId } from '../types/movie';
import { getColorTheme } from '../data/colorThemes';
import { SeriesCard } from './SeriesCard';
import { normalizeItalian } from '../services/movieSearch';
import { PosterPreviewItem } from './PosterLightboxModal';

interface SeriesViewProps {
  series: TVSeries[];
  onSelectSeries: (series: TVSeries) => void;
  onAddNewSeries: () => void;
  onIncrementEpisode: (id: string, e: React.MouseEvent) => void;
  onPlayTrailer: (series: TVSeries) => void;
  onPlaySoundtrack?: (series: TVSeries) => void;
  onPreviewPoster?: (poster: PosterPreviewItem) => void;
  themeId?: ColorThemeId;
  releaseAlerts?: SeriesReleaseAlert[];
  isCheckingReleases?: boolean;
  onOpenReleaseUpdates?: () => void;
  onRecheckReleases?: () => void;
}

export const SeriesView: React.FC<SeriesViewProps> = ({
  series,
  onSelectSeries,
  onAddNewSeries,
  onIncrementEpisode,
  onPlayTrailer,
  onPlaySoundtrack,
  onPreviewPoster,
  themeId = 'amber',
  releaseAlerts = [],
  isCheckingReleases = false,
  onOpenReleaseUpdates,
  onRecheckReleases,
}) => {
  const currentTheme = getColorTheme(themeId);

  const [statusFilter, setStatusFilter] = useState<'all' | SeriesStatus>('all');
  const [platformFilter, setPlatformFilter] = useState<string>('Tutti');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'rating' | 'title' | 'season'>('updated');

  // Stats calculation
  const stats = useMemo(() => {
    const watchingCount = series.filter((s) => s.status === 'watching').length;
    const completedCount = series.filter((s) => s.status === 'completed').length;
    const totalEpisodesWatched = series.reduce((sum, s) => sum + (s.currentEpisode || 1), 0);
    const estimatedHours = Math.round((totalEpisodesWatched * 50) / 60);

    return {
      total: series.length,
      watching: watchingCount,
      completed: completedCount,
      episodesWatched: totalEpisodesWatched,
      hours: estimatedHours,
    };
  }, [series]);

  // Unique platforms for filter
  const platforms = useMemo(() => {
    const set = new Set<string>();
    series.forEach((s) => {
      if (s.platform) set.add(s.platform);
    });
    return Array.from(set);
  }, [series]);

  // Filtered series
  const filteredSeries = useMemo(() => {
    return series.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (platformFilter !== 'Tutti' && s.platform !== platformFilter) return false;
      if (searchQuery.trim()) {
        const normQ = normalizeItalian(searchQuery);
        const normTitle = normalizeItalian(s.title);
        const normOrig = normalizeItalian(s.originalTitle || '');
        const normCreator = normalizeItalian(s.creator);
        if (
          !normTitle.includes(normQ) &&
          !normOrig.includes(normQ) &&
          !normCreator.includes(normQ)
        ) {
          return false;
        }
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'season') return (b.currentSeason || 1) - (a.currentSeason || 1);
      // default: updated date desc
      return new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime();
    });
  }, [series, statusFilter, platformFilter, searchQuery, sortBy]);

  return (
    <div className="space-y-6 pb-20">
      {/* SEZIONE RIEPILOGATIVA SERIE TV (Smartphones & Desktop) */}
      <div className="rounded-3xl border border-neutral-200/90 bg-gradient-to-br from-neutral-900 to-neutral-950 text-white p-5 sm:p-6 shadow-xl relative overflow-hidden">
        {/* Subtle decorative glow */}
        <div
          className="absolute -right-16 -top-16 h-56 w-56 rounded-full blur-3xl opacity-20 pointer-events-none"
          style={{ backgroundColor: currentTheme.primaryHex }}
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2">
              <div
                className="flex h-7 w-7 items-center justify-center rounded-lg font-bold text-neutral-950"
                style={{ backgroundColor: currentTheme.primaryHex }}
              >
                <Tv className="h-4 w-4" />
              </div>
              <span className="text-xs font-black uppercase tracking-wider text-amber-400">
                Sezione Serie TV & Streaming
              </span>
            </div>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight">
              Diario delle Serie TV
            </h2>
            <p className="mt-1 text-xs text-neutral-400 max-w-md">
              Tieni traccia di stagione e puntata a cui sei arrivato, con avanzamento rapido con 1 tocco!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onRecheckReleases && (
              <button
                onClick={onRecheckReleases}
                disabled={isCheckingReleases}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-3 text-xs font-bold text-neutral-200 hover:bg-neutral-700 disabled:opacity-60 transition-all shrink-0"
                title="Controlla ora nuove puntate o stagioni"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isCheckingReleases ? 'animate-spin' : ''}`} />
                <span>{isCheckingReleases ? 'Controllo...' : 'Verifica uscite'}</span>
              </button>
            )}

            <button
              onClick={onAddNewSeries}
              className="flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold text-neutral-950 shadow-lg transition-all active:scale-95 shrink-0"
              style={{ backgroundColor: currentTheme.primaryHex }}
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Nuova Serie TV</span>
            </button>
          </div>
        </div>

        {/* Quick statistics row */}
        <div className="mt-6 pt-5 border-t border-neutral-800/80 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 relative z-10">
          <div className="rounded-2xl bg-neutral-800/50 p-3 border border-neutral-700/50">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
              In Visione
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-black font-tabular text-amber-400">
                {stats.watching}
              </span>
              <span className="text-xs text-neutral-400">serie attive</span>
            </div>
          </div>

          <div className="rounded-2xl bg-neutral-800/50 p-3 border border-neutral-700/50">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
              Puntate Viste
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-black font-tabular text-white">
                {stats.episodesWatched}
              </span>
              <span className="text-xs text-neutral-400">episodi</span>
            </div>
          </div>

          <div className="rounded-2xl bg-neutral-800/50 p-3 border border-neutral-700/50">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
              Completate
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-black font-tabular text-emerald-400">
                {stats.completed}
              </span>
              <span className="text-xs text-neutral-400">serie intere</span>
            </div>
          </div>

          <div className="rounded-2xl bg-neutral-800/50 p-3 border border-neutral-700/50">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
              Tempo di Visione
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-black font-tabular text-sky-400">
                ~{stats.hours}h
              </span>
              <span className="text-xs text-neutral-400">totali</span>
            </div>
          </div>
        </div>
      </div>

      {/* SPOTLIGHT NUOVE USCITE SERIE TV */}
      {releaseAlerts.length > 0 && onOpenReleaseUpdates && (
        <div
          onClick={onOpenReleaseUpdates}
          role="button"
          tabIndex={0}
          className="cursor-pointer rounded-2xl border p-4 shadow-md transition-all hover:shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-neutral-900/95"
          style={{
            borderColor: `${currentTheme.primaryHex}60`,
            boxShadow: `0 6px 24px -8px ${currentTheme.primaryHex}40`,
          }}
        >
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl text-neutral-950 shrink-0 shadow-sm"
              style={{ backgroundColor: currentTheme.primaryHex }}
            >
              <BellRing className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-extrabold text-neutral-900 dark:text-white">
                  {releaseAlerts.length === 1
                    ? 'Nuove puntate disponibili per 1 serie!'
                    : `Nuove puntate disponibili per ${releaseAlerts.length} serie!`}
                </span>
                <span
                  className="rounded-lg px-2 py-0.5 text-[11px] font-black text-neutral-950"
                  style={{ backgroundColor: currentTheme.primaryHex }}
                >
                  +{releaseAlerts.reduce((acc, a) => acc + a.newEpisodesCount, 0)} ep.
                </span>
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 truncate mt-0.5">
                {releaseAlerts
                  .map((a) =>
                    a.newSeasonsCount > 0
                      ? `${a.seriesTitle} (+${a.newSeasonsCount} st., +${a.newEpisodesCount} ep.)`
                      : `${a.seriesTitle} (+${a.newEpisodesCount} ep.)`
                  )
                  .join(' · ')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenReleaseUpdates();
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-neutral-950 shadow-sm shrink-0 active:scale-95 transition-all"
            style={{ backgroundColor: currentTheme.primaryHex }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Vedi avvisi</span>
          </button>
        </div>
      )}

      {/* FILTRI E RICERCA RAPIDA */}
      <div className="space-y-3">
        {/* Search input */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cerca tra le tue serie (titolo, showrunner, genere...)"
            className="w-full rounded-2xl border border-neutral-200 bg-white py-3 pl-10 pr-10 text-xs text-neutral-900 placeholder-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 shadow-sm focus:outline-none"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-neutral-400 hover:text-neutral-600"
            >
              ✕
            </button>
          )}
        </div>

        {/* Status Filter Chips (Scrollable on smartphone) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
          {[
            { id: 'all', label: `Tutte (${series.length})` },
            { id: 'watching', label: `In Visione (${stats.watching})` },
            { id: 'completed', label: `Completate (${stats.completed})` },
            { id: 'on_hold', label: 'In Pausa' },
            { id: 'watchlist', label: 'Da Iniziare' },
          ].map((chip) => (
            <button
              key={chip.id}
              onClick={() => setStatusFilter(chip.id as any)}
              className={`rounded-xl px-3.5 py-2 font-semibold whitespace-nowrap transition-all ${
                statusFilter === chip.id
                  ? 'text-neutral-950 font-bold shadow-sm'
                  : 'border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400'
              }`}
              style={
                statusFilter === chip.id
                  ? { backgroundColor: currentTheme.primaryHex }
                  : undefined
              }
            >
              {chip.label}
            </button>
          ))}

          {/* Sort dropdown */}
          <div className="ml-auto pl-2 shrink-0">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="rounded-xl border border-neutral-200 bg-white px-2.5 py-1.5 text-xs text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 font-medium"
            >
              <option value="updated">Più recenti</option>
              <option value="rating">Voto più alto</option>
              <option value="season">Stagione più avanzata</option>
              <option value="title">Titolo A-Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* LISTA SCHEDE SERIE TV */}
      {filteredSeries.length > 0 ? (
        <div className="space-y-4">
          {filteredSeries.map((s) => (
            <SeriesCard
              key={s.id}
              series={s}
              onClick={() => onSelectSeries(s)}
              onIncrementEpisode={onIncrementEpisode}
              onPlayTrailer={onPlayTrailer}
              onPlaySoundtrack={onPlaySoundtrack}
              onPreviewPoster={onPreviewPoster}
              themeId={themeId}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-neutral-300 dark:border-neutral-800 p-8 sm:p-12 text-center">
          <Tv className="h-12 w-12 text-neutral-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-neutral-900 dark:text-white">
            Nessuna serie trovata
          </h3>
          <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
            {searchQuery
              ? `Nessuna serie corrisponde a "${searchQuery}". Prova con un altro titolo.`
              : 'Non hai ancora registrato nessuna serie tv in questo stato.'}
          </p>
          <button
            onClick={onAddNewSeries}
            className="mt-4 inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold text-neutral-950 shadow-md"
            style={{ backgroundColor: currentTheme.primaryHex }}
          >
            <Plus className="h-4 w-4" />
            <span>Aggiungi la tua prima Serie TV</span>
          </button>
        </div>
      )}
    </div>
  );
};
