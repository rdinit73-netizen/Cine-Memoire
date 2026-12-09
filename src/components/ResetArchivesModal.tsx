import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Film,
  ShieldAlert,
  Trash2,
  Tv,
  X,
  ArrowLeft,
} from 'lucide-react';

export type ResetScope = 'all' | 'movies' | 'series';

interface ResetArchivesModalProps {
  isOpen: boolean;
  onClose: () => void;
  moviesCount: number;
  seriesCount: number;
  onExportBackup: () => void;
  onConfirmReset: (scope: ResetScope) => void;
}

export const ResetArchivesModal: React.FC<ResetArchivesModalProps> = ({
  isOpen,
  onClose,
  moviesCount,
  seriesCount,
  onExportBackup,
  onConfirmReset,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [scope, setScope] = useState<ResetScope>('all');
  const [acknowledged, setAcknowledged] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setScope('all');
      setAcknowledged(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const targetCount =
    scope === 'all'
      ? moviesCount + seriesCount
      : scope === 'movies'
      ? moviesCount
      : seriesCount;

  const scopeTitle =
    scope === 'all'
      ? 'tutti gli archivi (Film e Serie TV)'
      : scope === 'movies'
      ? 'solo l’archivio Film'
      : 'solo l’archivio Serie TV';

  const handleFinalConfirm = () => {
    if (!acknowledged) return;
    onConfirmReset(scope);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-3xl border border-red-500/30 bg-white p-6 text-neutral-900 shadow-2xl dark:border-red-500/25 dark:bg-neutral-900 dark:text-neutral-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/15 text-red-600 dark:text-red-400 shrink-0">
              {step === 1 ? <Trash2 className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
            </div>
            <div>
              <span className="inline-block text-[10px] font-black uppercase tracking-wider text-red-600 dark:text-red-400">
                Doppia Conferma · Passaggio {step} di 2
              </span>
              <h3 className="text-base font-extrabold text-neutral-900 dark:text-white leading-tight">
                {step === 1 ? 'Pulisci Archivi e Dati di Test' : 'Conferma Definitiva Reset'}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-100 text-neutral-500 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-700 transition-colors"
            aria-label="Chiudi finestra reset"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === 1 ? (
          <div className="mt-4 space-y-4">
            <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
              Questa funzione svuota gli archivi locali (inclusi eventuali film e serie TV di esempio o di test) per lasciarti iniziare l&apos;inserimento reale da zero.
            </p>

            {/* Scope Selector */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
                Cosa vuoi pulire?
              </span>

              <button
                type="button"
                onClick={() => setScope('all')}
                className={`w-full flex items-center justify-between rounded-2xl border p-3 text-left transition-all ${
                  scope === 'all'
                    ? 'border-red-500 bg-red-500/10 dark:bg-red-500/15'
                    : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                }`}
              >
                <div>
                  <span className="text-xs font-bold text-neutral-900 dark:text-white block">
                    Tutti gli archivi (Film + Serie TV)
                  </span>
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Azzera completamente l&apos;app per iniziare da zero
                  </span>
                </div>
                <span className="text-xs font-black font-tabular text-red-600 dark:text-red-400 shrink-0 ml-2">
                  {moviesCount + seriesCount} elem.
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setScope('movies')}
                  className={`flex items-center gap-2 rounded-2xl border p-3 text-left transition-all ${
                    scope === 'movies'
                      ? 'border-red-500 bg-red-500/10 dark:bg-red-500/15'
                      : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                  }`}
                >
                  <Film className="h-4 w-4 text-amber-500 shrink-0" />
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-neutral-900 dark:text-white block truncate">
                      Solo Film
                    </span>
                    <span className="text-[11px] text-neutral-500 font-tabular">
                      {moviesCount} salvati
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setScope('series')}
                  className={`flex items-center gap-2 rounded-2xl border p-3 text-left transition-all ${
                    scope === 'series'
                      ? 'border-red-500 bg-red-500/10 dark:bg-red-500/15'
                      : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                  }`}
                >
                  <Tv className="h-4 w-4 text-purple-500 shrink-0" />
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-neutral-900 dark:text-white block truncate">
                      Solo Serie TV
                    </span>
                    <span className="text-[11px] text-neutral-500 font-tabular">
                      {seriesCount} salvate
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {/* Optional pre-reset backup */}
            {targetCount > 0 && (
              <button
                type="button"
                onClick={onExportBackup}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/70 px-3 py-2 text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                <Download className="h-3.5 w-3.5 text-amber-500" />
                <span>Scarica prima un Backup JSON di sicurezza</span>
              </button>
            )}

            {/* Step 1 Actions */}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-neutral-200 dark:border-neutral-700 px-4 py-2 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                Annulla
              </button>
              <button
                type="button"
                disabled={targetCount === 0}
                onClick={() => {
                  setAcknowledged(false);
                  setStep(2);
                }}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {targetCount === 0 ? 'Archivio già vuoto' : 'Prosegui (1/2)'}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-bold text-red-700 dark:text-red-300">
                  Attenzione: operazione irreversibile
                </p>
                <p className="text-neutral-700 dark:text-neutral-300 leading-relaxed">
                  Stai per eliminare definitivamente <strong>{targetCount}</strong> elementi da{' '}
                  <strong>{scopeTitle}</strong>. I dati di esempio non verranno ricaricati automaticamente e potrai inserire subito i tuoi titoli reali.
                </p>
              </div>
            </div>

            <label className="flex items-start gap-2.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50 p-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(e) => setAcknowledged(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-red-600 shrink-0"
              />
              <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 leading-snug">
                Confermo di voler svuotare definitivamente {scopeTitle} e iniziare l&apos;archivio reale.
              </span>
            </label>

            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setAcknowledged(false);
                  setStep(1);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 px-3.5 py-2 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Indietro</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl px-3 py-2 text-xs font-semibold text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors"
                >
                  Annulla
                </button>
                <button
                  type="button"
                  disabled={!acknowledged}
                  onClick={handleFinalConfirm}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Elimina Definitivamente (2/2)</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
