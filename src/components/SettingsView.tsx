import React, { useState } from 'react';
import {
  Palette,
  Sun,
  Moon,
  LayoutGrid,
  List,
  Maximize2,
  Download,
  RefreshCw,
  Check,
  HardDrive,
  Trash2,
} from 'lucide-react';
import { ColorThemeId, CardLayoutMode, Movie } from '../types/movie';
import { COLOR_THEMES, getColorTheme } from '../data/colorThemes';

interface SettingsViewProps {
  colorTheme: ColorThemeId;
  onColorThemeChange: (theme: ColorThemeId) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  cardLayout: CardLayoutMode;
  onCardLayoutChange: (layout: CardLayoutMode) => void;
  movies: Movie[];
  seriesCount: number;
  onOpenExportModal: () => void;
  onOpenResetModal: () => void;
  onResetDefaults: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  colorTheme,
  onColorThemeChange,
  theme,
  onToggleTheme,
  cardLayout,
  onCardLayoutChange,
  movies,
  seriesCount,
  onOpenExportModal,
  onOpenResetModal,
  onResetDefaults,
}) => {
  const currentThemeConfig = getColorTheme(colorTheme);
  const [confirmRestoreDefaults, setConfirmRestoreDefaults] = useState(false);

  return (
    <div className="max-w-4xl mx-auto space-y-5 animate-in fade-in duration-300">
      {/* Settings Header */}
      <div>
        <h1 className="text-2xl font-black tracking-tight text-neutral-900 dark:text-white">
          Impostazioni & Set Colori
        </h1>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
          Personalizza l&apos;aspetto del tuo diario cinematografico e gestisci l&apos;archivio locale.
        </p>
      </div>

      {/* 1. MODALITÀ CINEMA DARK */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900/90 shadow-xs">
        <div
          role="button"
          tabIndex={0}
          onClick={onToggleTheme}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onToggleTheme();
            }
          }}
          className="flex items-center justify-between gap-4 cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl shrink-0"
              style={{
                backgroundColor: `${currentThemeConfig.primaryHex}18`,
                color: currentThemeConfig.primaryHex,
              }}
            >
              {theme === 'dark' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-900 dark:text-white">
                Modalità Cinema Dark
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {theme === 'dark' ? 'Tema scuro attivo' : 'Tema chiaro attivo'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={theme === 'dark'}
            aria-label="Attiva o disattiva Modalità Cinema Dark"
            onClick={(e) => {
              e.stopPropagation();
              onToggleTheme();
            }}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
              theme === 'dark' ? '' : 'bg-neutral-300 dark:bg-neutral-700'
            }`}
            style={
              theme === 'dark'
                ? { backgroundColor: currentThemeConfig.primaryHex }
                : undefined
            }
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                theme === 'dark' ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </section>

      {/* 2. SET COLORI DISPONIBILI (7 TEMI CINEMA) */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900/90 shadow-xs space-y-4">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl shrink-0"
            style={{
              backgroundColor: `${currentThemeConfig.primaryHex}18`,
              color: currentThemeConfig.primaryHex,
            }}
          >
            <Palette className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-neutral-900 dark:text-white">
              Set Colori Disponibili
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Seleziona il tema cromatico dell&apos;applicazione ispirato al mondo del cinema.
            </p>
          </div>
        </div>

        {/* Color Palette Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
          {COLOR_THEMES.map((themeConfig) => {
            const isSelected = colorTheme === themeConfig.id;
            return (
              <button
                key={themeConfig.id}
                type="button"
                onClick={() => onColorThemeChange(themeConfig.id)}
                className={`relative flex items-center gap-3.5 p-3.5 rounded-2xl border text-left transition-all ${
                  isSelected
                    ? 'bg-neutral-50 dark:bg-neutral-800/80 shadow-sm'
                    : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50 hover:bg-neutral-50 dark:hover:bg-neutral-800/40'
                }`}
                style={
                  isSelected
                    ? {
                        borderColor: themeConfig.primaryHex,
                        boxShadow: `0 0 0 1px ${themeConfig.primaryHex}`,
                      }
                    : undefined
                }
              >
                <div
                  className="h-8 w-8 rounded-full shrink-0 flex items-center justify-center shadow-sm"
                  style={{ backgroundColor: themeConfig.primaryHex }}
                >
                  {isSelected && <Check className="h-4 w-4 text-white stroke-[3]" />}
                </div>

                <div className="flex-1 min-w-0">
                  <span className="text-xs font-bold text-neutral-900 dark:text-white block truncate">
                    {themeConfig.name}
                  </span>
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block line-clamp-1">
                    {themeConfig.subtitle}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Live Preview Box */}
        <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-950/60">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-2">
            Anteprima Tema Attivo: {currentThemeConfig.name}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <span
              className="px-4 py-1.5 rounded-xl text-xs font-bold text-neutral-950 shadow-sm"
              style={{ backgroundColor: currentThemeConfig.primaryHex }}
            >
              Pulsante Principale
            </span>
            <span
              className="px-3 py-1 rounded-lg text-xs font-semibold"
              style={{
                backgroundColor: `${currentThemeConfig.primaryHex}20`,
                color: currentThemeConfig.primaryHex,
              }}
            >
              ★ 5.0 Capolavoro
            </span>
            <span
              className="text-xs font-bold"
              style={{ color: currentThemeConfig.primaryHex }}
            >
              Testo in Evidenza
            </span>
          </div>
        </div>
      </section>

      {/* 3. LAYOUT SCHEDE FILM */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900/90 shadow-xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500 dark:bg-blue-400/10 dark:text-blue-400 shrink-0">
            <Maximize2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-neutral-900 dark:text-white">
              Layout Schede Film
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Imposta come devono apparire le schede nel diario e nella libreria.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onCardLayoutChange('full')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              cardLayout === 'full'
                ? 'border-neutral-900 dark:border-white bg-neutral-50 dark:bg-neutral-800/80 ring-2 ring-neutral-900/20 dark:ring-white/20'
                : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/40'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <Maximize2 className="h-5 w-5 text-neutral-800 dark:text-neutral-200" />
              {cardLayout === 'full' && <Check className="h-4 w-4 text-emerald-500" />}
            </div>
            <span className="text-xs font-bold text-neutral-900 dark:text-white block">
              Schede Complete
            </span>
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block mt-1">
              Ogni scheda occupa l&apos;intera larghezza: locandina grande, citazioni e recensione leggibili subito.
            </span>
          </button>

          <button
            type="button"
            onClick={() => onCardLayoutChange('grid')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              cardLayout === 'grid'
                ? 'border-neutral-900 dark:border-white bg-neutral-50 dark:bg-neutral-800/80 ring-2 ring-neutral-900/20 dark:ring-white/20'
                : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/40'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <LayoutGrid className="h-5 w-5 text-neutral-800 dark:text-neutral-200" />
              {cardLayout === 'grid' && <Check className="h-4 w-4 text-emerald-500" />}
            </div>
            <span className="text-xs font-bold text-neutral-900 dark:text-white block">
              Griglia Poster
            </span>
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block mt-1">
              Locandine affiancate in colonne (ottimale per collezioni numerose).
            </span>
          </button>

          <button
            type="button"
            onClick={() => onCardLayoutChange('list')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              cardLayout === 'list'
                ? 'border-neutral-900 dark:border-white bg-neutral-50 dark:bg-neutral-800/80 ring-2 ring-neutral-900/20 dark:ring-white/20'
                : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/40'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <List className="h-5 w-5 text-neutral-800 dark:text-neutral-200" />
              {cardLayout === 'list' && <Check className="h-4 w-4 text-emerald-500" />}
            </div>
            <span className="text-xs font-bold text-neutral-900 dark:text-white block">
              Lista Compatta
            </span>
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block mt-1">
              Righe compatte ad alta densità informativa con miniatura locandina.
            </span>
          </button>
        </div>
      </section>

      {/* 4. ARCHIVIO LOCALE (ALLINEATO AD ANDROID) */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900/90 shadow-xs space-y-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500 dark:bg-emerald-400/10 dark:text-emerald-400 shrink-0">
            <HardDrive className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-neutral-900 dark:text-white">
              Archivio Locale
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {movies.length} film e {seriesCount} serie TV salvati sul dispositivo.
            </p>
          </div>
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={onOpenExportModal}
            className={`w-full flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors shadow-sm ${currentThemeConfig.buttonClass}`}
          >
            <Download className="h-4 w-4" />
            <span>Backup e Ripristino JSON</span>
          </button>

          <button
            type="button"
            onClick={onOpenResetModal}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-red-500/50 bg-transparent text-red-600 dark:text-red-400 px-4 py-2.5 text-xs font-bold hover:bg-red-500/10 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
            <span>Svuota Archivi / Reset Dati</span>
          </button>

          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Pulisce i dati di test o l&apos;intero archivio (con doppia conferma) per iniziare l&apos;inserimento reale.
          </p>

          <div className="border-t border-neutral-200 dark:border-neutral-800 pt-3">
            {confirmRestoreDefaults ? (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmRestoreDefaults(false)}
                  className="rounded-xl border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  Annulla
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmRestoreDefaults(false);
                    onResetDefaults();
                  }}
                  className={`rounded-xl px-3 py-2 text-xs font-bold transition-colors ${currentThemeConfig.buttonClass}`}
                >
                  Conferma
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmRestoreDefaults(true)}
                className="w-full flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-800/60 transition-colors"
                style={{ color: currentThemeConfig.primaryHex }}
              >
                <RefreshCw className="h-4 w-4" />
                <span>Ripristina Titoli di Esempio</span>
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
