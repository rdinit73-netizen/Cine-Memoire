import React from 'react';
import { Film, Clapperboard, BarChart3, BookmarkCheck, Palette, Tv } from 'lucide-react';
import { ActiveTab, ColorThemeId } from '../types/movie';
import { getColorTheme } from '../data/colorThemes';

interface BottomNavBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  watchlistCount: number;
  themeId?: ColorThemeId;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab,
  onTabChange,
  watchlistCount,
  themeId = 'amber',
}) => {
  const currentTheme = getColorTheme(themeId);

  const tabs = [
    {
      id: 'diary' as ActiveTab,
      label: 'Film',
      icon: Clapperboard,
      badge: null,
    },
    {
      id: 'series' as ActiveTab,
      label: 'Serie TV',
      icon: Tv,
      badge: null,
    },
    {
      id: 'library' as ActiveTab,
      label: 'Libreria',
      icon: Film,
      badge: null,
    },
    {
      id: 'stats' as ActiveTab,
      label: 'Statistiche',
      icon: BarChart3,
      badge: null,
    },
    {
      id: 'settings' as ActiveTab,
      label: 'Impostazioni',
      icon: Palette,
      badge: null,
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-neutral-200 bg-white/95 backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-950/95 pb-safe transition-colors shadow-lg shadow-black/10">
      <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className="group relative flex flex-col items-center justify-center py-1 transition-all min-h-[48px] focus:outline-none"
              style={{
                color: isActive ? currentTheme.primaryHex : undefined,
              }}
            >
              {/* Material 3 active pill background behind icon */}
              <div
                className={`relative flex h-8 w-12 items-center justify-center rounded-full transition-all ${
                  isActive
                    ? ''
                    : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200 group-hover:bg-neutral-100 dark:group-hover:bg-neutral-900'
                }`}
                style={
                  isActive
                    ? {
                        backgroundColor: `${currentTheme.primaryHex}25`,
                        color: currentTheme.primaryHex,
                      }
                    : undefined
                }
              >
                <Icon
                  className={`h-5 w-5 transition-transform ${
                    isActive ? 'scale-110 stroke-[2.2]' : 'stroke-[1.8]'
                  }`}
                />
                {tab.badge !== null && (
                  <span
                    className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-neutral-950"
                    style={{ backgroundColor: currentTheme.primaryHex }}
                  >
                    {tab.badge}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] tracking-tight mt-0.5 whitespace-nowrap ${
                  isActive
                    ? 'font-bold'
                    : 'text-neutral-500 dark:text-neutral-400 font-medium'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
