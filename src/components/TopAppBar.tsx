import React, { useState } from 'react';
import { Search, Sun, Moon, Download, Palette, Plus, Bell } from 'lucide-react';
import { ActiveTab, ColorThemeId } from '../types/movie';
import { getColorTheme } from '../data/colorThemes';

interface TopAppBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onOpenAddModal: () => void;
  onOpenExportModal: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  themeId?: ColorThemeId;
  totalWatchedCount: number;
  totalHours: number;
  seriesUpdatesCount?: number;
  onOpenSeriesUpdates?: () => void;
}

export const TopAppBar: React.FC<TopAppBarProps> = ({
  activeTab,
  onTabChange,
  onOpenAddModal,
  onOpenExportModal,
  searchQuery,
  onSearchChange,
  theme,
  onToggleTheme,
  themeId = 'amber',
  totalWatchedCount,
  totalHours,
  seriesUpdatesCount = 0,
  onOpenSeriesUpdates,
}) => {
  const currentTheme = getColorTheme(themeId);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-950/95 transition-colors">
      <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6">
        {/* Brand Zone */}
        <div
          onClick={() => onTabChange('diary')}
          role="button"
          tabIndex={0}
          className="flex items-center gap-2.5 shrink-0 cursor-pointer"
        >
          <div
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl ring-1 shrink-0"
            style={{
              backgroundColor: `${currentTheme.primaryHex}15`,
              color: currentTheme.primaryHex,
              borderColor: `${currentTheme.primaryHex}30`,
            }}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5 sm:h-[22px] sm:w-[22px]"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="2.5"
                y="4.5"
                width="19"
                height="12.5"
                rx="2.6"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M10.2 8.2L14.8 10.75L10.2 13.3V8.2Z"
                fill="currentColor"
              />
              <path
                d="M12 17V19.5M8 19.5H16"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base sm:text-lg font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                CineMemoir
              </span>
              <span
                className="hidden md:inline-block text-[11px] font-bold tracking-wide"
                style={{ color: currentTheme.primaryHex }}
              >
                Diario dei Film
              </span>
            </div>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 font-medium leading-none mt-0.5">
              <span className="font-tabular font-bold text-neutral-800 dark:text-neutral-200">
                {totalWatchedCount}
              </span>{' '}
              visti
              <span className="mx-1 text-neutral-300 dark:text-neutral-700">·</span>
              <span className="font-tabular font-bold text-neutral-800 dark:text-neutral-200">
                {totalHours.toFixed(1)}h
              </span>
            </p>
          </div>
        </div>

        {/* Search input in header for desktop / tablet */}
        <div className="hidden md:flex flex-1 max-w-md items-center">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cerca film in italiano, regista, citazione..."
              className="w-full rounded-xl border border-neutral-200 bg-neutral-100/70 py-2 pl-9 pr-4 text-xs font-medium text-neutral-900 placeholder-neutral-400 transition-colors focus:bg-white focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder-neutral-500"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Action Controls (Responsive & Mobile-first) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mobile search trigger button */}
          <button
            onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
            className="md:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-900 transition-colors"
            title="Cerca film"
            aria-label="Cerca"
          >
            <Search className="h-4 w-4" />
          </button>

          {/* Settings Tab Button */}
          <button
            onClick={() => onTabChange('settings')}
            className={`flex items-center gap-1.5 rounded-xl border px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-semibold transition-all ${
              activeTab === 'settings'
                ? 'border-neutral-900 dark:border-white text-neutral-950 dark:text-white bg-neutral-100 dark:bg-neutral-800'
                : 'border-neutral-200 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900'
            }`}
            title="Personalizza colori e impostazioni"
          >
            <Palette className="h-4 w-4" style={{ color: currentTheme.primaryHex }} />
            <span className="hidden sm:inline">Set Colori</span>
          </button>

          {/* Series Release Alerts Bell */}
          {onOpenSeriesUpdates && (
            <button
              onClick={onOpenSeriesUpdates}
              className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:border-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-200 transition-colors"
              title={
                seriesUpdatesCount > 0
                  ? `${seriesUpdatesCount} ${seriesUpdatesCount === 1 ? 'serie con nuove uscite' : 'serie con nuove uscite'}`
                  : 'Controlla nuove puntate e stagioni'
              }
              aria-label="Avvisi nuove puntate serie TV"
            >
              <Bell
                className="h-4 w-4"
                style={seriesUpdatesCount > 0 ? { color: currentTheme.primaryHex } : undefined}
              />
              {seriesUpdatesCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 flex min-w-[18px] h-[18px] items-center justify-center rounded-full px-1 text-[10px] font-black text-neutral-950 shadow-sm ring-2 ring-white dark:ring-neutral-950"
                  style={{ backgroundColor: currentTheme.primaryHex }}
                >
                  {seriesUpdatesCount}
                </span>
              )}
            </button>
          )}

          {/* Backup & Import/Export */}
          <button
            onClick={onOpenExportModal}
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:border-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-200 transition-colors"
            title="Archivio locale: Backup JSON, Ripristino o Stampa"
            aria-label="Gestione Archivio Locale"
          >
            <Download className="h-4 w-4" />
          </button>

          {/* Theme Switch */}
          <button
            onClick={onToggleTheme}
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:border-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-200 transition-colors"
            title={theme === 'dark' ? 'Passa alla modalità Giorno' : 'Passa alla modalità Cinema Dark'}
            aria-label="Cambia tema chiaro/scuro"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" style={{ color: currentTheme.primaryHex }} />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {/* Primary Action Button (+ Film) */}
          <button
            onClick={onOpenAddModal}
            className="flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs font-bold text-neutral-950 active:scale-95 transition-all shadow-md shrink-0"
            style={{
              backgroundColor: currentTheme.primaryHex,
            }}
          >
            <Plus className="h-4 w-4 stroke-[3]" />
            <span className="hidden sm:inline whitespace-nowrap">Aggiungi Film</span>
          </button>
        </div>
      </div>

      {/* Expandable Mobile Search Row */}
      {mobileSearchOpen && (
        <div className="md:hidden border-t border-neutral-200 dark:border-neutral-800 px-3 py-2 bg-neutral-50 dark:bg-neutral-900 animate-in slide-in-from-top-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cerca film, regista, citazione in italiano..."
              className="w-full rounded-xl border border-neutral-300 bg-white py-2 pl-9 pr-8 text-xs text-neutral-900 placeholder-neutral-400 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-neutral-400"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
