import React from 'react';
import {
  BellRing,
  Check,
  CheckCircle2,
  EyeOff,
  ExternalLink,
  Play,
  RefreshCw,
  Sparkles,
  Tv,
  X,
} from 'lucide-react';
import { SeriesReleaseAlert, SeriesStatus } from '../types/series';
import { ColorThemeId } from '../types/movie';
import { getColorTheme } from '../data/colorThemes';
import { formatItalianDate } from '../services/seriesReleaseChecker';

interface SeriesUpdatesModalProps {
  isOpen: boolean;
  alerts: SeriesReleaseAlert[];
  isChecking: boolean;
  onClose: () => void;
  onApplyAlert: (alert: SeriesReleaseAlert) => void;
  onApplyAll: () => void;
  onDismissAlert: (alert: SeriesReleaseAlert) => void;
  onOpenSeries: (seriesId: string) => void;
  onRecheck: () => void;
  themeId?: ColorThemeId;
}

const STATUS_LABELS: Record<SeriesStatus, string> = {
  watching: 'In Visione',
  completed: 'Completata',
  on_hold: 'In Pausa',
  dropped: 'Abbandonata',
  watchlist: 'Da Iniziare',
};

export const SeriesUpdatesModal: React.FC<SeriesUpdatesModalProps> = ({
  isOpen,
  alerts,
  isChecking,
  onClose,
  onApplyAlert,
  onApplyAll,
  onDismissAlert,
  onOpenSeries,
  onRecheck,
  themeId = 'amber',
}) => {
  if (!isOpen) return null;

  const currentTheme = getColorTheme(themeId);
  const totalNewEpisodes = alerts.reduce((sum, a) => sum + a.newEpisodesCount, 0);
  const totalNewSeasons = alerts.reduce((sum, a) => sum + a.newSeasonsCount, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 bg-gradient-to-r from-neutral-900 to-neutral-950 text-white shrink-0">
          <div
            className="absolute -right-12 -top-12 h-40 w-40 rounded-full blur-3xl opacity-25 pointer-events-none"
            style={{ backgroundColor: currentTheme.primaryHex }}
          />
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-2xl text-neutral-950 shadow-lg shrink-0"
                style={{ backgroundColor: currentTheme.primaryHex }}
              >
                <BellRing className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-neutral-950"
                    style={{ backgroundColor: currentTheme.primaryHex }}
                  >
                    <Sparkles className="h-3 w-3" />
                    Nuove Puntate & Stagioni!
                  </span>
                </div>
                <h2 className="mt-1 text-lg sm:text-xl font-extrabold tracking-tight">
                  {alerts.length > 0
                    ? `${alerts.length} ${alerts.length === 1 ? 'serie aggiornata' : 'serie con nuove uscite'}`
                    : 'Controllo Nuove Uscite Serie TV'}
                </h2>
                <p className="text-xs text-neutral-400 mt-0.5">
                  {alerts.length > 0
                    ? `${totalNewSeasons > 0 ? `+${totalNewSeasons} ${totalNewSeasons === 1 ? 'nuova stagione' : 'nuove stagioni'} · ` : ''}+${totalNewEpisodes} ${totalNewEpisodes === 1 ? 'nuovo episodio trasmesso' : 'nuovi episodi trasmessi'}`
                    : 'Verifica automatica sulle serie in visione, completate o in lista'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={onRecheck}
                disabled={isChecking}
                className="flex items-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-800/80 px-2.5 py-1.5 text-xs font-semibold text-neutral-200 hover:bg-neutral-700 disabled:opacity-50 transition-colors"
                title="Ricontrolla ora tutte le serie"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isChecking ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Ricontrolla</span>
              </button>
              <button
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-neutral-700 bg-neutral-800/80 text-neutral-300 hover:text-white hover:bg-neutral-700 transition-colors"
                aria-label="Chiudi avviso"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
          {isChecking && alerts.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <RefreshCw
                className="h-8 w-8 animate-spin mb-3"
                style={{ color: currentTheme.primaryHex }}
              />
              <p className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                Controllo nuove puntate e stagioni in corso...
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                Verifica degli episodi già trasmessi per le tue serie salvate.
              </p>
            </div>
          ) : alerts.length === 0 ? (
            <div className="py-10 flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-neutral-200 dark:border-neutral-800 px-6">
              <CheckCircle2 className="h-10 w-10 text-emerald-500 mb-3" />
              <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                Tutte le tue serie sono aggiornate
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-md">
                Nessuna nuova puntata o nuova stagione trasmessa rispetto a quelle già salvate nel tuo diario.
              </p>
            </div>
          ) : (
            alerts.map((alert) => {
              const formattedDate = formatItalianDate(alert.latestEpisodeAirDate);
              const isCompletedResuming =
                alert.currentStatus === 'completed' && alert.newSeasonsCount > 0;
              const hasPoster = Boolean(alert.posterUrl && alert.posterUrl.trim());

              return (
                <div
                  key={alert.seriesId}
                  className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/70 p-3.5 sm:p-4 shadow-sm space-y-3"
                >
                  <div className="flex gap-3.5">
                    {/* Poster Thumbnail */}
                    <div className="w-16 h-24 sm:w-20 sm:h-28 rounded-xl overflow-hidden bg-neutral-200 dark:bg-neutral-800 shrink-0 border border-neutral-200 dark:border-neutral-700 flex items-center justify-center">
                      {hasPoster ? (
                        <img
                          src={alert.posterUrl}
                          alt={alert.seriesTitle}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Tv className="h-6 w-6 text-neutral-400" />
                      )}
                    </div>

                    {/* Info Column */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="rounded-md bg-neutral-200/80 dark:bg-neutral-800 px-2 py-0.5 text-[10px] font-bold text-neutral-700 dark:text-neutral-300">
                          {STATUS_LABELS[alert.currentStatus]}
                        </span>
                        <span className="rounded-md bg-neutral-200/60 dark:bg-neutral-800/60 px-2 py-0.5 text-[10px] font-medium text-neutral-600 dark:text-neutral-400">
                          {alert.platform}
                        </span>
                      </div>

                      <h3 className="text-base font-extrabold text-neutral-900 dark:text-white leading-snug">
                        {alert.seriesTitle}
                      </h3>

                      {/* Highlight Change Badges */}
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {alert.newSeasonsCount > 0 && (
                          <span
                            className="inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-black text-neutral-950 shadow-xs"
                            style={{ backgroundColor: currentTheme.primaryHex }}
                          >
                            +{alert.newSeasonsCount}{' '}
                            {alert.newSeasonsCount === 1 ? 'Nuova Stagione' : 'Nuove Stagioni'}
                          </span>
                        )}
                        {alert.newEpisodesCount > 0 && (
                          <span className="inline-flex items-center rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-bold">
                            +{alert.newEpisodesCount}{' '}
                            {alert.newEpisodesCount === 1 ? 'Nuovo Episodio' : 'Nuovi Episodi'}
                          </span>
                        )}
                      </div>

                      {/* Old -> New Counter Summary */}
                      <p className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-400 font-medium">
                        Da{' '}
                        <span className="font-bold text-neutral-800 dark:text-neutral-200">
                          {alert.savedSeasons} {alert.savedSeasons === 1 ? 'st.' : 'st.'} ({alert.savedEpisodesCount} ep.)
                        </span>{' '}
                        →{' '}
                        <span
                          className="font-extrabold"
                          style={{ color: currentTheme.primaryHex }}
                        >
                          {alert.updatedTotalSeasons} st. ({alert.updatedTotalEpisodes} ep.)
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Latest Aired Episode Preview */}
                  <div className="rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 p-2.5 sm:p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 font-bold text-neutral-900 dark:text-neutral-100 min-w-0">
                        <span
                          className="rounded-md px-1.5 py-0.5 text-[10px] font-black text-neutral-950 shrink-0"
                          style={{ backgroundColor: currentTheme.primaryHex }}
                        >
                          S{alert.latestEpisodeSeason}·E
                          {String(alert.latestEpisodeNumber).padStart(2, '0')}
                        </span>
                        <span className="truncate">
                          {alert.latestEpisodeTitle || `Episodio ${alert.latestEpisodeNumber}`}
                        </span>
                      </div>
                      {formattedDate && (
                        <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 shrink-0">
                          {formattedDate}
                        </span>
                      )}
                    </div>
                    {alert.latestEpisodeSynopsis && (
                      <p className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2 leading-relaxed">
                        {alert.latestEpisodeSynopsis}
                      </p>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-0.5">
                    <button
                      onClick={() => onDismissAlert(alert)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>Ignora</span>
                    </button>

                    <button
                      onClick={() => onOpenSeries(alert.seriesId)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Apri Scheda</span>
                    </button>

                    <button
                      onClick={() => onApplyAlert(alert)}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold text-neutral-950 shadow-sm active:scale-95 transition-all"
                      style={{ backgroundColor: currentTheme.primaryHex }}
                    >
                      {isCompletedResuming ? (
                        <>
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>Aggiorna & Riprendi</span>
                        </>
                      ) : (
                        <>
                          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                          <span>Aggiorna Scheda</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/90 flex items-center justify-between gap-3 shrink-0">
          <button
            onClick={onClose}
            className="rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-4 py-2 text-xs font-bold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
          >
            {alerts.length > 0 ? 'Più tardi' : 'Chiudi'}
          </button>

          {alerts.length > 0 && (
            <button
              onClick={onApplyAll}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold text-neutral-950 shadow-md active:scale-95 transition-all"
              style={{ backgroundColor: currentTheme.primaryHex }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {alerts.length > 1 ? `Aggiorna Tutte (${alerts.length})` : 'Aggiorna Ora'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
