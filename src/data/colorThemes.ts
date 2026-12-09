import { ColorThemeId } from '../types/movie';

export interface ColorThemeConfig {
  id: ColorThemeId;
  name: string;
  subtitle: string;
  primaryHex: string;
  previewBg: string;
  // Dynamic CSS color utility classes
  primaryBg: string;
  primaryText: string;
  primaryBorder: string;
  badgeBg: string;
  badgeText: string;
  buttonClass: string;
  glowClass: string;
}

export const COLOR_THEMES: ColorThemeConfig[] = [
  {
    id: 'amber',
    name: 'Oro & Ambra Cinema',
    subtitle: 'Il classico dorato delle sale cinematografiche d\'epoca',
    primaryHex: '#F59E0B',
    previewBg: 'bg-amber-500',
    primaryBg: 'bg-amber-500',
    primaryText: 'text-amber-500 dark:text-amber-400',
    primaryBorder: 'border-amber-500',
    badgeBg: 'bg-amber-500/10 dark:bg-amber-400/15',
    badgeText: 'text-amber-600 dark:text-amber-400',
    buttonClass: 'bg-amber-500 hover:bg-amber-400 text-neutral-950 shadow-amber-500/20',
    glowClass: 'ring-amber-500/30 shadow-amber-500/10',
  },
  {
    id: 'crimson',
    name: 'Rosso Velluto Sala',
    subtitle: 'Le iconiche poltrone rosse dei grandi cinema storici',
    primaryHex: '#EF4444',
    previewBg: 'bg-red-500',
    primaryBg: 'bg-red-500',
    primaryText: 'text-red-500 dark:text-red-400',
    primaryBorder: 'border-red-500',
    badgeBg: 'bg-red-500/10 dark:bg-red-400/15',
    badgeText: 'text-red-600 dark:text-red-400',
    buttonClass: 'bg-red-500 hover:bg-red-400 text-white shadow-red-500/20',
    glowClass: 'ring-red-500/30 shadow-red-500/10',
  },
  {
    id: 'sapphire',
    name: 'Blu Neon Blade Runner',
    subtitle: 'Atmosfere sci-fi notturne e cieli metropolitani',
    primaryHex: '#3B82F6',
    previewBg: 'bg-blue-500',
    primaryBg: 'bg-blue-500',
    primaryText: 'text-blue-500 dark:text-blue-400',
    primaryBorder: 'border-blue-500',
    badgeBg: 'bg-blue-500/10 dark:bg-blue-400/15',
    badgeText: 'text-blue-600 dark:text-blue-400',
    buttonClass: 'bg-blue-500 hover:bg-blue-400 text-white shadow-blue-500/20',
    glowClass: 'ring-blue-500/30 shadow-blue-500/10',
  },
  {
    id: 'emerald',
    name: 'Verde Festival d\'Autore',
    subtitle: 'Ispirato alle palme dei festival e al cinema d\'essai',
    primaryHex: '#10B981',
    previewBg: 'bg-emerald-500',
    primaryBg: 'bg-emerald-500',
    primaryText: 'text-emerald-500 dark:text-emerald-400',
    primaryBorder: 'border-emerald-500',
    badgeBg: 'bg-emerald-500/10 dark:bg-emerald-400/15',
    badgeText: 'text-emerald-600 dark:text-emerald-400',
    buttonClass: 'bg-emerald-500 hover:bg-emerald-400 text-neutral-950 shadow-emerald-500/20',
    glowClass: 'ring-emerald-500/30 shadow-emerald-500/10',
  },
  {
    id: 'violet',
    name: 'Viola Regia & Mistero',
    subtitle: 'Eleganza visionaria e cinema d\'avanguardia',
    primaryHex: '#8B5CF6',
    previewBg: 'bg-purple-500',
    primaryBg: 'bg-purple-500',
    primaryText: 'text-purple-500 dark:text-purple-400',
    primaryBorder: 'border-purple-500',
    badgeBg: 'bg-purple-500/10 dark:bg-purple-400/15',
    badgeText: 'text-purple-600 dark:text-purple-400',
    buttonClass: 'bg-purple-500 hover:bg-purple-400 text-white shadow-purple-500/20',
    glowClass: 'ring-purple-500/30 shadow-purple-500/10',
  },
  {
    id: 'noir',
    name: 'Monocromo Noir 35mm',
    subtitle: 'Il fascino intramontabile della pellicola in bianco e nero',
    primaryHex: '#94A3B8',
    previewBg: 'bg-slate-400',
    primaryBg: 'bg-slate-300 dark:bg-slate-200',
    primaryText: 'text-slate-800 dark:text-slate-200',
    primaryBorder: 'border-slate-400',
    badgeBg: 'bg-slate-500/10 dark:bg-slate-400/15',
    badgeText: 'text-slate-700 dark:text-slate-300',
    buttonClass: 'bg-slate-200 hover:bg-white text-neutral-950 dark:bg-slate-100 dark:hover:bg-white shadow-slate-500/20',
    glowClass: 'ring-slate-500/30 shadow-slate-500/10',
  },
  {
    id: 'rose',
    name: 'Rosa Sunset Boulevard',
    subtitle: 'Il glamour retrò della Hollywood classica',
    primaryHex: '#EC4899',
    previewBg: 'bg-pink-500',
    primaryBg: 'bg-pink-500',
    primaryText: 'text-pink-500 dark:text-pink-400',
    primaryBorder: 'border-pink-500',
    badgeBg: 'bg-pink-500/10 dark:bg-pink-400/15',
    badgeText: 'text-pink-600 dark:text-pink-400',
    buttonClass: 'bg-pink-500 hover:bg-pink-400 text-white shadow-pink-500/20',
    glowClass: 'ring-pink-500/30 shadow-pink-500/10',
  },
];

export function getColorTheme(id: ColorThemeId): ColorThemeConfig {
  return COLOR_THEMES.find((t) => t.id === id) || COLOR_THEMES[0];
}
