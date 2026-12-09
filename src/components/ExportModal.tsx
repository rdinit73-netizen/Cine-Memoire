import React, { useState } from 'react';
import {
  X,
  Download,
  Upload,
  Share2,
  Printer,
  CheckCircle2,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import { MovieStorage } from '../services/storage';
import { ColorThemeId, Movie } from '../types/movie';
import { getColorTheme } from '../data/colorThemes';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  movies: Movie[];
  seriesCount: number;
  themeId?: ColorThemeId;
  onMoviesUpdated: () => void;
  onOpenResetModal: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  movies,
  seriesCount,
  themeId = 'amber',
  onMoviesUpdated,
  onOpenResetModal,
}) => {
  const currentThemeConfig = getColorTheme(themeId);
  const [importStatus, setImportStatus] = useState<{
    success?: boolean;
    message?: string;
  } | null>(null);
  const [rawJsonInput, setRawJsonInput] = useState('');
  const [showJsonInput, setShowJsonInput] = useState(false);

  if (!isOpen) return null;

  const applyImportedJson = (content: string) => {
    const result = MovieStorage.importDatabaseJSON(content);
    if (result.success) {
      const parts: string[] = [];
      if (result.count > 0) parts.push(`${result.count} film`);
      if (result.seriesCount && result.seriesCount > 0) parts.push(`${result.seriesCount} serie TV`);
      setImportStatus({
        success: true,
        message: `Ripristino completato: ${parts.join(' e ') || '0 elementi'} caricati.`,
      });
      setRawJsonInput('');
      setShowJsonInput(false);
      onMoviesUpdated();
    } else {
      setImportStatus({
        success: false,
        message: `Errore ripristino: ${result.error || 'formato non valido'}`,
      });
    }
  };

  const handleExportJSON = () => {
    const jsonString = MovieStorage.exportDatabaseJSON();
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `CineMemoir_Backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setImportStatus({
      success: true,
      message: 'File di backup JSON salvato sul dispositivo.',
    });
  };

  const handleShareJSON = async () => {
    const jsonString = MovieStorage.exportDatabaseJSON();
    try {
      if (navigator.share) {
        const file = new File(
          [jsonString],
          `CineMemoir_Backup_${new Date().toISOString().split('T')[0]}.json`,
          { type: 'application/json' }
        );
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'CineMemoir Backup',
            files: [file],
          });
          return;
        }
        await navigator.share({
          title: 'CineMemoir Backup',
          text: jsonString,
        });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(jsonString);
        setImportStatus({
          success: true,
          message: 'Testo JSON di backup copiato negli appunti.',
        });
        return;
      }
      handleExportJSON();
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        handleExportJSON();
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const content = event.target?.result as string;
          applyImportedJson(content);
        } catch (err) {
          setImportStatus({
            success: false,
            message: `Errore lettura file: ${(err as Error).message}`,
          });
        }
      };
      reader.readAsText(file);
    }
    input.value = '';
  };

  const handleImportRawJson = () => {
    if (!rawJsonInput.trim()) return;
    applyImportedJson(rawJsonInput);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-neutral-200 bg-white p-5 sm:p-6 text-neutral-900 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 space-y-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-neutral-900 dark:text-white">
              Archivio Locale (JSON)
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              {movies.length} film e {seriesCount} serie TV salvati sul dispositivo
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700 transition-colors shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Status Banner */}
        {importStatus && (
          <div
            className={`flex items-center gap-2 rounded-xl p-3 text-xs font-semibold ${
              importStatus.success
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                : 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300 border border-red-200 dark:border-red-800'
            }`}
          >
            {importStatus.success ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
            )}
            <span>{importStatus.message}</span>
          </div>
        )}

        {/* 1. Export / Save / Share / Print */}
        <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-3.5 dark:border-neutral-800 dark:bg-neutral-800/40 space-y-2.5">
          <div>
            <span className="text-xs font-bold text-neutral-900 dark:text-white block">
              Esporta Backup
            </span>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              Salva un file JSON sul dispositivo o condividilo per mettere al sicuro film e serie TV.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExportJSON}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${currentThemeConfig.buttonClass}`}
            >
              <Download className="h-4 w-4" />
              <span>Salva File</span>
            </button>
            <button
              type="button"
              onClick={() => void handleShareJSON()}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold text-neutral-800 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700 transition-colors"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Condividi</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handlePrint}
            className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-white/80 px-3 py-1.5 text-[11px] font-semibold text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900/50 dark:text-neutral-300 dark:hover:bg-neutral-800 transition-colors"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Stampa / Salva Riepilogo in PDF</span>
          </button>
        </div>

        {/* 2. Restore from Backup File or JSON Text */}
        <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-3.5 dark:border-neutral-800 dark:bg-neutral-800/40 space-y-2.5">
          <div>
            <span className="text-xs font-bold text-neutral-900 dark:text-white block">
              Ripristina da File Backup
            </span>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              Seleziona un file .json esportato da CineMemoir (Android o Web) oppure incolla il testo JSON.
            </p>
          </div>

          <label className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-blue-500 cursor-pointer transition-colors">
            <Upload className="h-4 w-4" />
            <span>Seleziona File JSON da Ripristinare</span>
            <input
              type="file"
              accept=".json,application/json,text/plain"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={() => setShowJsonInput(!showJsonInput)}
            className="text-[11px] font-semibold hover:underline"
            style={{ color: currentThemeConfig.primaryHex }}
          >
            {showJsonInput ? 'Nascondi editor JSON manuale' : 'Incolla manualmente il testo JSON'}
          </button>

          {showJsonInput && (
            <div className="space-y-2 pt-1">
              <textarea
                rows={4}
                value={rawJsonInput}
                onChange={(e) => setRawJsonInput(e.target.value)}
                placeholder="Incolla qui il JSON di backup..."
                className="w-full rounded-xl border border-neutral-200 bg-white p-3 font-mono text-xs dark:border-neutral-700 dark:bg-neutral-900 focus:outline-none"
              />
              <button
                type="button"
                disabled={!rawJsonInput.trim()}
                onClick={handleImportRawJson}
                className="w-full rounded-xl bg-neutral-900 px-4 py-2 text-xs font-bold text-white hover:bg-neutral-800 disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-950 transition-colors"
              >
                Applica JSON
              </button>
            </div>
          )}
        </div>

        {/* 3. Footer row: Reset Dati & Chiudi */}
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenResetModal();
            }}
            className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-500/10 dark:text-red-400 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
            <span>Reset Dati</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-3 py-1.5 text-xs font-semibold text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800 transition-colors"
          >
            Chiudi
          </button>
        </div>
      </div>
    </div>
  );
};
