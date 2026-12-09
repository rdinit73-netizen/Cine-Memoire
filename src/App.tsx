import React, { useState, useEffect, useMemo } from 'react';
import { fireConfetti } from './utils/confetti';
import {
  Film,
  Clapperboard,
  Filter,
  SlidersHorizontal,
  LayoutGrid,
  List,
  Maximize2,
  Plus,
  Star,
  Calendar,
  Sparkles,
  ArrowUpDown,
  BookmarkCheck,
  CheckCircle2,
  Trash2,
  Download,
  Palette
} from 'lucide-react';
import { Movie, ActiveTab, FilterOptions, CardLayoutMode, ColorThemeId } from './types/movie';
import { MovieStorage } from './services/storage';
import { isProbablyItalian, translateManyToItalian, translateToItalian } from './services/translation';
import { GENRE_LIST, LOCATION_OPTIONS } from './data/defaultMovies';
import { getColorTheme } from './data/colorThemes';
import { normalizeItalian } from './services/movieSearch';
import { TopAppBar } from './components/TopAppBar';
import { BottomNavBar } from './components/BottomNavBar';
import { MovieCard } from './components/MovieCard';
import { MovieDetailModal } from './components/MovieDetailModal';
import { MovieFormModal } from './components/MovieFormModal';
import { StatsView } from './components/StatsView';
import { SettingsView } from './components/SettingsView';
import { ExportModal } from './components/ExportModal';
import { DiarySummaryHeader } from './components/DiarySummaryHeader';
import { LibraryListView } from './components/LibraryListView';
import { SceneClipModal, PlayableItem, ScenePlayerTab } from './components/SceneClipModal';
import { TVSeries, SeriesStatus, SeriesEpisode, SeriesReleaseAlert } from './types/series';
import { SeriesView } from './components/SeriesView';
import { SeriesDetailModal } from './components/SeriesDetailModal';
import { SeriesFormModal } from './components/SeriesFormModal';
import { SeriesUpdatesModal } from './components/SeriesUpdatesModal';
import { PosterLightboxModal, PosterPreviewItem } from './components/PosterLightboxModal';
import { ResetArchivesModal, ResetScope } from './components/ResetArchivesModal';
import { checkSeriesUpdatesOnStartup } from './services/seriesReleaseChecker';

export default function App() {
  const [movies, setMovies] = useState<Movie[]>(() => MovieStorage.getMovies());
  const [series, setSeries] = useState<TVSeries[]>(() => MovieStorage.getSeries());
  const [activeTab, setActiveTab] = useState<ActiveTab>('diary');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => MovieStorage.getTheme());
  const [colorTheme, setColorTheme] = useState<ColorThemeId>(() => MovieStorage.getColorTheme());
  const [layout, setLayout] = useState<CardLayoutMode>(() => MovieStorage.getCardLayout());

  // Modal states - Movies
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingMovie, setEditingMovie] = useState<Movie | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [resetSuccessMessage, setResetSuccessMessage] = useState<string | null>(null);

  // Modal states - TV Series
  const [selectedSeries, setSelectedSeries] = useState<TVSeries | null>(null);
  const [editingSeries, setEditingSeries] = useState<TVSeries | null>(null);
  const [isSeriesFormOpen, setIsSeriesFormOpen] = useState(false);

  // Series startup release alerts
  const [releaseAlerts, setReleaseAlerts] = useState<SeriesReleaseAlert[]>([]);
  const [isUpdatesModalOpen, setIsUpdatesModalOpen] = useState(false);
  const [isCheckingReleases, setIsCheckingReleases] = useState(false);

  // Scene & Trailer Player (Movies and TV Series)
  const [scenePlayingItem, setScenePlayingItem] = useState<PlayableItem | null>(null);
  const [sceneInitialTab, setSceneInitialTab] = useState<ScenePlayerTab>('video');
  const [posterPreview, setPosterPreview] = useState<PosterPreviewItem | null>(null);

  const openMediaPlayer = (item: PlayableItem, tab: ScenePlayerTab = 'video') => {
    setSceneInitialTab(tab);
    setScenePlayingItem(item);
  };

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('Tutti');
  const [selectedLocation, setSelectedLocation] = useState('Tutti');
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<FilterOptions['sortBy']>('date-desc');
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);

  const currentThemeConfig = getColorTheme(colorTheme);

  // Apply initial theme on mount
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Listen to storage sync events for both Movies and TV Series
  useEffect(() => {
    const handleStorageUpdate = () => {
      setMovies(MovieStorage.getMovies());
    };
    const handleSeriesUpdate = () => {
      setSeries(MovieStorage.getSeries());
    };
    window.addEventListener('cinememoir_storage_updated', handleStorageUpdate);
    window.addEventListener('cinememoir_series_updated', handleSeriesUpdate);
    return () => {
      window.removeEventListener('cinememoir_storage_updated', handleStorageUpdate);
      window.removeEventListener('cinememoir_series_updated', handleSeriesUpdate);
    };
  }, []);

  // Silent non-AI Italian translation pass for any previously saved foreign synopses/episodes
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const storedMovies = MovieStorage.getMovies();
        const moviesNeedingTranslation = storedMovies.filter(
          (m) => m.synopsis && !isProbablyItalian(m.synopsis)
        );
        if (moviesNeedingTranslation.length > 0) {
          const translated = await translateManyToItalian(
            moviesNeedingTranslation.map((m) => m.synopsis || '')
          );
          if (!cancelled) {
            moviesNeedingTranslation.forEach((m, idx) => {
              const itText = translated[idx];
              if (itText && itText !== m.synopsis) {
                MovieStorage.updateMovie(m.id, { synopsis: itText });
              }
            });
            setMovies(MovieStorage.getMovies());
          }
        }

        const storedSeries = MovieStorage.getSeries();
        for (const s of storedSeries) {
          if (cancelled) break;
          const foreignSyn = Boolean(s.synopsis && !isProbablyItalian(s.synopsis));
          const foreignEpIndices: number[] = [];
          const foreignEpTexts: string[] = [];
          (s.episodes || []).forEach((ep, i) => {
            if (ep.synopsis && !isProbablyItalian(ep.synopsis)) {
              foreignEpIndices.push(i);
              foreignEpTexts.push(ep.synopsis);
            }
          });
          if (!foreignSyn && foreignEpIndices.length === 0) continue;

          const updates: Partial<TVSeries> = {};
          if (foreignSyn && s.synopsis) {
            const itSyn = await translateToItalian(s.synopsis);
            if (itSyn && itSyn !== s.synopsis) updates.synopsis = itSyn;
          }
          if (foreignEpTexts.length > 0 && s.episodes) {
            const translatedEps = await translateManyToItalian(foreignEpTexts);
            const nextEps = s.episodes.map((ep) => ({ ...ep }));
            foreignEpIndices.forEach((epIdx, i) => {
              const itEp = translatedEps[i];
              if (itEp && itEp !== nextEps[epIdx].synopsis) {
                nextEps[epIdx].synopsis = itEp;
              }
            });
            updates.episodes = nextEps;
          }
          if (!cancelled && (updates.synopsis || updates.episodes)) {
            MovieStorage.updateSeries(s.id, updates);
          }
        }
        if (!cancelled) {
          setSeries(MovieStorage.getSeries());
        }
      } catch {
        // ignore silent background translation errors
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Check on startup if any followed/completed/watchlist TV series have newly aired episodes or seasons
  const runReleaseCheck = async (respectDismissed: boolean, autoOpenAlways: boolean) => {
    setIsCheckingReleases(true);
    try {
      const currentSeries = MovieStorage.getSeries();
      const dismissedMap = MovieStorage.getDismissedSeriesAlerts();
      const alerts = await checkSeriesUpdatesOnStartup(
        currentSeries,
        dismissedMap,
        respectDismissed
      );
      setReleaseAlerts(alerts);
      if (autoOpenAlways || alerts.length > 0) {
        setIsUpdatesModalOpen(true);
      }
    } catch {
      // ignore offline or transient errors silently on startup
    } finally {
      setIsCheckingReleases(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    const timer = setTimeout(() => {
      if (mounted) {
        void runReleaseCheck(true, false);
      }
    }, 500);
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    MovieStorage.setTheme(nextTheme);
  };

  const handleColorThemeChange = (newColorTheme: ColorThemeId) => {
    setColorTheme(newColorTheme);
    MovieStorage.setColorTheme(newColorTheme);
  };

  const handleLayoutChange = (newLayout: CardLayoutMode) => {
    setLayout(newLayout);
    MovieStorage.setCardLayout(newLayout);
  };

  const handleRefreshMovies = () => {
    setMovies(MovieStorage.getMovies());
    setSeries(MovieStorage.getSeries());
  };

  const handleQuickBackupDownload = () => {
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
  };

  const handleResetDefaults = () => {
    const defaultMovies = MovieStorage.resetDefaults();
    const defaultSeries = MovieStorage.resetSeriesDefaults();
    setMovies(defaultMovies);
    setSeries(defaultSeries);
    setReleaseAlerts([]);
    setResetSuccessMessage('Titoli di esempio ripristinati.');
  };

  const handleClearArchives = (scope: ResetScope) => {
    if (scope === 'all') {
      MovieStorage.clearAllArchives();
      setMovies([]);
      setSeries([]);
      setReleaseAlerts([]);
      setSelectedMovie(null);
      setSelectedSeries(null);
      setResetSuccessMessage('Tutti gli archivi (Film e Serie TV) sono stati svuotati. Ora puoi iniziare l’inserimento reale!');
    } else if (scope === 'movies') {
      MovieStorage.clearMovies();
      setMovies([]);
      setSelectedMovie(null);
      setResetSuccessMessage('Archivio Film svuotato. Ora puoi iniziare a registrare i tuoi film reali!');
    } else {
      MovieStorage.clearSeries();
      setSeries([]);
      setReleaseAlerts([]);
      setSelectedSeries(null);
      setResetSuccessMessage('Archivio Serie TV svuotato. Ora puoi iniziare a registrare le tue serie reali!');
    }
  };

  const handleSaveMovie = (movieData: Omit<Movie, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (editingMovie) {
      const updated = MovieStorage.updateMovie(editingMovie.id, movieData);
      if (updated && selectedMovie?.id === editingMovie.id) {
        setSelectedMovie(updated);
      }
    } else {
      const created = MovieStorage.addMovie(movieData);
      if (movieData.rating === 5) {
        fireConfetti();
      }
    }
    handleRefreshMovies();
    setIsFormOpen(false);
    setEditingMovie(null);
  };

  const handleDeleteMovie = (id: string) => {
    MovieStorage.deleteMovie(id);
    handleRefreshMovies();
    setSelectedMovie(null);
  };

  const handleIncrementRewatch = (id: string) => {
    const movie = movies.find((m) => m.id === id);
    if (movie) {
      const updated = MovieStorage.updateMovie(id, {
        rewatchCount: (movie.rewatchCount || 1) + 1,
        watchDate: new Date().toISOString().split('T')[0],
      });
      if (updated) {
        handleRefreshMovies();
        if (selectedMovie?.id === id) {
          setSelectedMovie(updated);
        }
      }
    }
  };

  const handleToggleStatus = (movie: Movie) => {
    const nextStatus = movie.status === 'watched' ? 'watchlist' : 'watched';
    const updates: Partial<Movie> = {
      status: nextStatus,
      watchDate: nextStatus === 'watched' ? new Date().toISOString().split('T')[0] : '',
      rating: nextStatus === 'watched' && movie.rating === 0 ? 4 : movie.rating,
    };
    const updated = MovieStorage.updateMovie(movie.id, updates);
    if (updated) {
      handleRefreshMovies();
      if (selectedMovie?.id === movie.id) {
        setSelectedMovie(updated);
      }
    }
  };

  const handleMoveToWatched = (movie: Movie) => {
    const updated = MovieStorage.updateMovie(movie.id, {
      status: 'watched',
      watchDate: new Date().toISOString().split('T')[0],
      rating: movie.rating > 0 ? movie.rating : 4,
    });
    if (updated) {
      handleRefreshMovies();
      fireConfetti();
    }
  };

  // =================== TV SERIES HANDLERS ===================
  const handleRefreshSeries = () => {
    setSeries(MovieStorage.getSeries());
  };

  const handleSaveSeries = (seriesData: Omit<TVSeries, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (editingSeries) {
      const updated = MovieStorage.updateSeries(editingSeries.id, seriesData);
      if (updated && selectedSeries?.id === editingSeries.id) {
        setSelectedSeries(updated);
      }
    } else {
      MovieStorage.addSeries(seriesData);
      if (seriesData.rating === 5 || seriesData.status === 'completed') {
        fireConfetti();
      }
    }
    handleRefreshSeries();
    setIsSeriesFormOpen(false);
    setEditingSeries(null);
  };

  const handleDeleteSeries = (id: string) => {
    MovieStorage.deleteSeries(id);
    handleRefreshSeries();
    setSelectedSeries(null);
  };

  const handleIncrementSeriesEpisode = (id: string) => {
    const updated = MovieStorage.incrementEpisode(id);
    if (updated) {
      handleRefreshSeries();
      if (selectedSeries?.id === id) {
        setSelectedSeries(updated);
      }
      if (updated.status === 'completed' || updated.currentEpisode === 1) {
        fireConfetti();
      }
    }
  };

  const handleUpdateSeriesProgress = (id: string, season: number, episode: number, status?: SeriesStatus) => {
    const updates: Partial<TVSeries> = {
      currentSeason: season,
      currentEpisode: episode,
      lastWatchedDate: new Date().toISOString().split('T')[0],
    };
    if (status) {
      updates.status = status;
    }
    const updated = MovieStorage.updateSeries(id, updates);
    if (updated) {
      handleRefreshSeries();
      if (selectedSeries?.id === id) {
        setSelectedSeries(updated);
      }
      if (status === 'completed') {
        fireConfetti();
      }
    }
  };

  const handleSaveSeriesEpisodes = (
    id: string,
    episodes: SeriesEpisode[],
    synopsis?: string,
    episodesPerSeason?: number[]
  ) => {
    const updates: Partial<TVSeries> = { episodes };
    if (synopsis && synopsis.trim()) {
      updates.synopsis = synopsis.trim();
    }
    if (episodesPerSeason && episodesPerSeason.length > 0) {
      updates.episodesPerSeason = episodesPerSeason;
      updates.totalSeasons = episodesPerSeason.length;
      updates.totalEpisodes = episodesPerSeason.reduce((a, b) => a + b, 0);
    }
    const updated = MovieStorage.updateSeries(id, updates);
    if (updated) {
      handleRefreshSeries();
      if (selectedSeries?.id === id) {
        setSelectedSeries(updated);
      }
    }
  };

  const applyAlertToSeries = (alert: SeriesReleaseAlert): TVSeries | null => {
    const current = MovieStorage.getSeries().find((s) => s.id === alert.seriesId);
    if (!current) return null;

    const epMap = new Map<string, SeriesEpisode>();
    (current.episodes || []).forEach((ep) => {
      epMap.set(`${ep.season}:${ep.episode}`, { ...ep });
    });
    alert.newEpisodes.forEach((newEp) => {
      const key = `${newEp.season}:${newEp.episode}`;
      const existing = epMap.get(key);
      if (!existing) {
        epMap.set(key, { ...newEp });
      } else {
        epMap.set(key, {
          ...existing,
          title:
            existing.title && !/^episodio\s+\d+$/i.test(existing.title)
              ? existing.title
              : newEp.title,
          synopsis: existing.synopsis || newEp.synopsis,
          airDate: existing.airDate || newEp.airDate,
          runtimeMinutes: existing.runtimeMinutes ?? newEp.runtimeMinutes,
        });
      }
    });

    const mergedEpisodes = Array.from(epMap.values()).sort((a, b) =>
      a.season !== b.season ? a.season - b.season : a.episode - b.episode
    );

    const updates: Partial<TVSeries> = {
      episodesPerSeason: alert.updatedPerSeason,
      totalSeasons: alert.updatedTotalSeasons,
      totalEpisodes: alert.updatedTotalEpisodes,
      episodes: mergedEpisodes,
    };

    if (current.status === 'completed' && alert.newSeasonsCount > 0) {
      const resumeSeason = Math.min(alert.savedSeasons + 1, alert.updatedTotalSeasons);
      updates.status = 'watching';
      updates.currentSeason = resumeSeason;
      updates.currentEpisode = 1;
      updates.episodesInCurrentSeason =
        alert.updatedPerSeason[resumeSeason - 1] ?? current.episodesInCurrentSeason;
    } else {
      const curSeason = current.currentSeason || 1;
      updates.episodesInCurrentSeason =
        alert.updatedPerSeason[curSeason - 1] ?? current.episodesInCurrentSeason;
    }

    MovieStorage.clearDismissedSeriesAlert(alert.seriesId);
    return MovieStorage.updateSeries(alert.seriesId, updates);
  };

  const handleApplyReleaseAlert = (alert: SeriesReleaseAlert) => {
    const updated = applyAlertToSeries(alert);
    if (updated) {
      handleRefreshSeries();
      if (selectedSeries?.id === alert.seriesId) {
        setSelectedSeries(updated);
      }
      if (alert.currentStatus === 'completed' && alert.newSeasonsCount > 0) {
        fireConfetti();
      }
    }
    setReleaseAlerts((prev) => {
      const next = prev.filter((a) => a.seriesId !== alert.seriesId);
      if (next.length === 0) {
        setIsUpdatesModalOpen(false);
      }
      return next;
    });
  };

  const handleApplyAllReleaseAlerts = () => {
    releaseAlerts.forEach((alert) => {
      applyAlertToSeries(alert);
    });
    handleRefreshSeries();
    if (selectedSeries) {
      const refreshedSelected = MovieStorage.getSeries().find((s) => s.id === selectedSeries.id);
      if (refreshedSelected) setSelectedSeries(refreshedSelected);
    }
    setReleaseAlerts([]);
    setIsUpdatesModalOpen(false);
    fireConfetti();
  };

  const handleDismissReleaseAlert = (alert: SeriesReleaseAlert) => {
    MovieStorage.dismissSeriesAlert(alert.seriesId, alert.signature);
    setReleaseAlerts((prev) => {
      const next = prev.filter((a) => a.seriesId !== alert.seriesId);
      if (next.length === 0) {
        setIsUpdatesModalOpen(false);
      }
      return next;
    });
  };

  const handleOpenSeriesFromAlert = (seriesId: string) => {
    setIsUpdatesModalOpen(false);
    setActiveTab('series');
    const target = MovieStorage.getSeries().find((s) => s.id === seriesId);
    if (target) {
      setSelectedSeries(target);
    }
  };

  // Filtered & Sorted Movies
  const filteredMovies = useMemo(() => {
    return movies
      .filter((m) => {
        // Tab filter
        if (activeTab === 'diary') {
          if (m.status !== 'watched') return false;
        } else if (activeTab === 'watchlist') {
          if (m.status !== 'watchlist' && m.status !== 'watching') return false;
        }

        // Search query with Italian accent and punctuation normalization
        if (searchQuery.trim()) {
          const q = normalizeItalian(searchQuery);
          const matchTitle = normalizeItalian(m.title).includes(q);
          const matchOriginal = normalizeItalian(m.originalTitle || '').includes(q);
          const matchDirector = normalizeItalian(m.director).includes(q);
          const matchQuote = normalizeItalian(m.favoriteQuote || '').includes(q);
          const matchReview = normalizeItalian(m.review || '').includes(q);
          const matchTags = m.tags?.some((t) => normalizeItalian(t).includes(q));
          if (
            !matchTitle &&
            !matchOriginal &&
            !matchDirector &&
            !matchQuote &&
            !matchReview &&
            !matchTags
          ) {
            return false;
          }
        }

        // Genre filter
        if (selectedGenre !== 'Tutti') {
          if (!m.genres.includes(selectedGenre)) return false;
        }

        // Location filter
        if (selectedLocation !== 'Tutti') {
          if (m.location !== selectedLocation) return false;
        }

        // Minimum rating
        if (minRating > 0) {
          if (m.rating < minRating) return false;
        }

        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'date-desc':
            return (b.watchDate || '').localeCompare(a.watchDate || '');
          case 'date-asc':
            return (a.watchDate || '').localeCompare(b.watchDate || '');
          case 'rating-desc':
            return b.rating - a.rating;
          case 'rating-asc':
            return a.rating - b.rating;
          case 'year-desc':
            return b.year - a.year;
          case 'title-asc':
            return a.title.localeCompare(b.title);
          case 'duration-desc':
            return b.durationMinutes - a.durationMinutes;
          default:
            return 0;
        }
      });
  }, [movies, activeTab, searchQuery, selectedGenre, selectedLocation, minRating, sortBy]);

  // Timeline Groups for Diario Tab
  const timelineGroups = useMemo(() => {
    if (activeTab !== 'diary') return [];

    const groups: { label: string; movies: Movie[] }[] = [];
    const map = new Map<string, Movie[]>();

    filteredMovies.forEach((m) => {
      let groupKey = 'Senza data';
      if (m.watchDate) {
        const d = new Date(m.watchDate);
        if (!isNaN(d.getTime())) {
          const month = d.toLocaleDateString('it-IT', { month: 'long' });
          const year = d.getFullYear();
          groupKey = `${month.charAt(0).toUpperCase() + month.slice(1)} ${year}`;
        }
      }

      if (!map.has(groupKey)) {
        map.set(groupKey, []);
      }
      map.get(groupKey)!.push(m);
    });

    map.forEach((movs, label) => {
      groups.push({ label, movies: movs });
    });

    return groups;
  }, [filteredMovies, activeTab]);

  // Overall Stats counts
  const totalWatched = movies.filter((m) => m.status === 'watched');
  const totalWatchedMinutes = totalWatched.reduce((acc, m) => acc + (m.durationMinutes || 0), 0);
  const totalWatchedHours = totalWatchedMinutes / 60;
  const watchlistCount = movies.filter(
    (m) => m.status === 'watchlist' || m.status === 'watching'
  ).length;

  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100 transition-colors flex flex-col overflow-x-hidden">
      {/* Top App Bar */}
      <TopAppBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenAddModal={() => {
          if (activeTab === 'series') {
            setEditingSeries(null);
            setIsSeriesFormOpen(true);
          } else {
            setEditingMovie(null);
            setIsFormOpen(true);
          }
        }}
        onOpenExportModal={() => setIsExportOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        theme={theme}
        onToggleTheme={toggleTheme}
        themeId={colorTheme}
        totalWatchedCount={totalWatched.length}
        totalHours={totalWatchedHours}
        seriesUpdatesCount={releaseAlerts.length}
        onOpenSeriesUpdates={() => {
          if (releaseAlerts.length > 0) {
            setIsUpdatesModalOpen(true);
          } else {
            setIsUpdatesModalOpen(true);
            void runReleaseCheck(false, true);
          }
        }}
      />

      {/* Main Viewport Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-6 pb-24 overflow-x-hidden">
        {resetSuccessMessage && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{resetSuccessMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setResetSuccessMessage(null)}
              className="text-xs font-bold opacity-75 hover:opacity-100"
            >
              ✕
            </button>
          </div>
        )}

        {/* If Active Tab is 'settings', render SettingsView */}
        {activeTab === 'settings' ? (
          <SettingsView
            colorTheme={colorTheme}
            onColorThemeChange={handleColorThemeChange}
            theme={theme}
            onToggleTheme={toggleTheme}
            cardLayout={layout}
            onCardLayoutChange={handleLayoutChange}
            movies={movies}
            seriesCount={series.length}
            onOpenExportModal={() => setIsExportOpen(true)}
            onOpenResetModal={() => setIsResetOpen(true)}
            onResetDefaults={handleResetDefaults}
          />
        ) : activeTab === 'stats' ? (
          /* Stats View */
          <StatsView movies={movies} onSelectMovie={setSelectedMovie} />
        ) : activeTab === 'series' ? (
          /* SEZIONE A PARTE: SERIE TV CON STAGIONE E PUNTATA */
          <SeriesView
            series={series}
            onSelectSeries={setSelectedSeries}
            onAddNewSeries={() => {
              setEditingSeries(null);
              setIsSeriesFormOpen(true);
            }}
            onIncrementEpisode={handleIncrementSeriesEpisode}
            onPlayTrailer={(s) => openMediaPlayer(s, 'video')}
            onPlaySoundtrack={(s) => openMediaPlayer(s, 'soundtrack')}
            onPreviewPoster={setPosterPreview}
            themeId={colorTheme}
            releaseAlerts={releaseAlerts}
            isCheckingReleases={isCheckingReleases}
            onOpenReleaseUpdates={() => setIsUpdatesModalOpen(true)}
            onRecheckReleases={() => {
              setIsUpdatesModalOpen(true);
              void runReleaseCheck(false, true);
            }}
          />
        ) : activeTab === 'library' ? (
          /* Libreria: Solo Elenco Completo */
          <LibraryListView
            movies={movies}
            themeId={colorTheme}
            onSelectMovie={setSelectedMovie}
            onPlayScene={(movie) => openMediaPlayer(movie, 'video')}
            onPreviewPoster={setPosterPreview}
          />
        ) : (
          /* Diary and Watchlist Views */
          <div className="space-y-6">
            {/* Riepilogo Sintetico del Diario (Richiesta Utente) */}
            {activeTab === 'diary' && (
              <DiarySummaryHeader
                movies={movies}
                themeId={colorTheme}
                onPlayScene={(movie) => openMediaPlayer(movie, 'video')}
                onSelectMovie={setSelectedMovie}
                onPreviewPoster={setPosterPreview}
              />
            )}

            {/* View Sub-Header & Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-black tracking-tight text-neutral-900 dark:text-white">
                  {activeTab === 'diary'
                    ? 'Cronologia Visioni (Timeline)'
                    : 'Film da Vedere (Watchlist)'}
                </h1>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  {activeTab === 'diary'
                    ? 'Le tue schede di visione ordinate per data con citazioni e scene'
                    : 'I film salvati per le tue prossime serate cinema'}
                </p>
              </div>

              {/* View toolbar */}
              <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 w-full sm:w-auto">
                {/* Left: Filter button + Sort dropdown */}
                <div className="flex items-center gap-1.5 flex-1 sm:flex-initial min-w-0">
                  {/* Filter toggle button */}
                  <button
                    onClick={() => setShowFilterDrawer(!showFilterDrawer)}
                    className={`flex items-center gap-1.5 rounded-xl border px-2.5 sm:px-3 py-1.5 text-xs font-semibold shrink-0 transition-colors ${
                      showFilterDrawer ||
                      selectedGenre !== 'Tutti' ||
                      selectedLocation !== 'Tutti' ||
                      minRating > 0
                        ? 'border-neutral-900 dark:border-white text-neutral-950 dark:text-white bg-neutral-200/80 dark:bg-neutral-800'
                        : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300'
                    }`}
                  >
                    <Filter className="h-3.5 w-3.5 shrink-0" />
                    <span>Filtri</span>
                    {(selectedGenre !== 'Tutti' ||
                      selectedLocation !== 'Tutti' ||
                      minRating > 0) && (
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: currentThemeConfig.primaryHex }}
                      />
                    )}
                  </button>

                  {/* Sort dropdown */}
                  <div className="relative flex-1 sm:flex-initial min-w-0 max-w-[160px] sm:max-w-none">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as FilterOptions['sortBy'])}
                      className="w-full rounded-xl border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 focus:outline-none truncate"
                    >
                      <option value="date-desc">Recenti (Data)</option>
                      <option value="date-asc">Meno recenti</option>
                      <option value="rating-desc">Voto più alto (★)</option>
                      <option value="rating-asc">Voto più basso</option>
                      <option value="year-desc">Anno uscita</option>
                      <option value="title-asc">Alfabetico (A-Z)</option>
                      <option value="duration-desc">Durata maggiore</option>
                    </select>
                  </div>
                </div>

                {/* Right: Layout switch: Full-width vs Grid vs List */}
                <div className="flex items-center rounded-xl border border-neutral-200 bg-white p-0.5 sm:p-1 dark:border-neutral-800 dark:bg-neutral-900 shrink-0 self-center">
                  <button
                    onClick={() => handleLayoutChange('full')}
                    className={`p-1.5 rounded-lg transition-colors ${
                      layout === 'full'
                        ? 'bg-neutral-100 text-neutral-900 dark:bg-neutral-800 dark:text-white font-bold'
                        : 'text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200'
                    }`}
                    title="Schede a Tutta Larghezza (Full Width)"
                    aria-label="Schede a Tutta Larghezza"
                  >
                    <Maximize2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleLayoutChange('grid')}
                    className={`p-1.5 rounded-lg transition-colors ${
                      layout === 'grid'
                        ? 'bg-neutral-100 text-neutral-900 dark:bg-neutral-800 dark:text-white font-bold'
                        : 'text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200'
                    }`}
                    title="Visualizzazione Griglia Poster"
                    aria-label="Visualizzazione Griglia"
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleLayoutChange('list')}
                    className={`p-1.5 rounded-lg transition-colors ${
                      layout === 'list'
                        ? 'bg-neutral-100 text-neutral-900 dark:bg-neutral-800 dark:text-white font-bold'
                        : 'text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200'
                    }`}
                    title="Visualizzazione Lista Compatta"
                    aria-label="Visualizzazione Lista"
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Collapsible Filter Bar */}
            {showFilterDrawer && (
              <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/90 shadow-sm space-y-4 animate-in slide-in-from-top-2 duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  {/* Genre Pills */}
                  <div className="flex-1">
                    <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider block mb-2">
                      Filtra per Genere
                    </span>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                      {GENRE_LIST.map((genre) => (
                        <button
                          key={genre}
                          onClick={() => setSelectedGenre(genre)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                            selectedGenre === genre
                              ? 'text-neutral-950 font-bold shadow-xs'
                              : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-700'
                          }`}
                          style={
                            selectedGenre === genre
                              ? { backgroundColor: currentThemeConfig.primaryHex }
                              : undefined
                          }
                        >
                          {genre}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Location & Min Rating */}
                  <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                    <div>
                      <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider block mb-1">
                        Luogo / Canale
                      </span>
                      <select
                        value={selectedLocation}
                        onChange={(e) => setSelectedLocation(e.target.value)}
                        className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
                      >
                        {LOCATION_OPTIONS.map((loc) => (
                          <option key={loc} value={loc}>
                            {loc}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider block mb-1">
                        Voto Minimo
                      </span>
                      <div className="flex items-center gap-1">
                        {[0, 3, 4, 4.5, 5].map((val) => (
                          <button
                            key={val}
                            onClick={() => setMinRating(val)}
                            className={`rounded-lg px-2 py-1 text-xs font-semibold transition-colors ${
                              minRating === val
                                ? 'text-neutral-950 font-bold'
                                : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400'
                            }`}
                            style={
                              minRating === val
                                ? { backgroundColor: currentThemeConfig.primaryHex }
                                : undefined
                            }
                          >
                            {val === 0 ? 'Tutti' : `≥ ${val}★`}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Reset Filters */}
                    {(selectedGenre !== 'Tutti' ||
                      selectedLocation !== 'Tutti' ||
                      minRating > 0 ||
                      searchQuery) && (
                      <button
                        onClick={() => {
                          setSelectedGenre('Tutti');
                          setSelectedLocation('Tutti');
                          setMinRating(0);
                          setSearchQuery('');
                        }}
                        className="text-xs font-medium hover:underline self-end pb-1.5"
                        style={{ color: currentThemeConfig.primaryHex }}
                      >
                        Azzera filtri
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Active search tag feedback */}
            {searchQuery && (
              <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                <span>
                  Risultati per:{' '}
                  <strong className="text-neutral-800 dark:text-neutral-200">
                    "{searchQuery}"
                  </strong>{' '}
                  ({filteredMovies.length} film)
                </span>
                <button
                  onClick={() => setSearchQuery('')}
                  className="hover:underline font-semibold"
                  style={{ color: currentThemeConfig.primaryHex }}
                >
                  Cancella ricerca
                </button>
              </div>
            )}

            {/* Content Display: Empty State vs Timeline vs Grid */}
            {filteredMovies.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center rounded-3xl border border-dashed border-neutral-300 dark:border-neutral-800 p-8">
                <Film className="h-12 w-12 text-neutral-400 mb-3" />
                <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                  Nessun film trovato
                </h3>
                <p className="mt-1 max-w-sm text-xs text-neutral-500 dark:text-neutral-400">
                  {searchQuery || selectedGenre !== 'Tutti' || minRating > 0
                    ? 'Prova a modificare i filtri o il termine di ricerca.'
                    : activeTab === 'watchlist'
                    ? 'La tua watchlist è vuota! Aggiungi film che desideri vedere presto.'
                    : 'Il tuo diario è ancora intonso. Inizia registrando il tuo primo film visto.'}
                </p>
                <button
                  onClick={() => {
                    setEditingMovie(null);
                    setIsFormOpen(true);
                  }}
                  className="mt-4 flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-neutral-950 shadow-md"
                  style={{ backgroundColor: currentThemeConfig.primaryHex }}
                >
                  <Plus className="h-4 w-4 stroke-[3]" />
                  <span>Aggiungi Nuovo Film</span>
                </button>
              </div>
            ) : activeTab === 'diary' ? (
              /* Timeline View (grouped by month/year) */
              <div className="space-y-10 w-full">
                {timelineGroups.map((group) => (
                  <section key={group.label} className="space-y-4 w-full">
                    {/* Month Header Banner */}
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-7 w-7 items-center justify-center rounded-lg"
                        style={{
                          backgroundColor: `${currentThemeConfig.primaryHex}20`,
                          color: currentThemeConfig.primaryHex,
                        }}
                      >
                        <Calendar className="h-4 w-4" />
                      </div>
                      <h2 className="text-lg font-bold text-neutral-900 dark:text-white">
                        {group.label}
                      </h2>
                      <span className="text-xs text-neutral-400">
                        ({group.movies.length}{' '}
                        {group.movies.length === 1 ? 'film visto' : 'film visti'})
                      </span>
                      <div className="flex-1 h-px bg-neutral-200 dark:bg-neutral-800 ml-2" />
                    </div>

                    {/* Movie Cards Container */}
                    <div
                      className={
                        layout === 'full'
                          ? 'flex flex-col space-y-4 w-full'
                          : layout === 'grid'
                          ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 w-full'
                          : 'flex flex-col space-y-2.5 w-full'
                      }
                    >
                      {group.movies.map((movie) => (
                        <MovieCard
                          key={movie.id}
                          movie={movie}
                          layout={layout}
                          themeId={colorTheme}
                          onClick={() => setSelectedMovie(movie)}
                          onPlayScene={(movie) => openMediaPlayer(movie, 'video')}
                          onPlaySoundtrack={(movie) => openMediaPlayer(movie, 'soundtrack')}
                          onPreviewPoster={setPosterPreview}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            ) : (
              /* Watchlist View */
              <div
                className={
                  layout === 'full'
                    ? 'flex flex-col space-y-4 w-full'
                    : layout === 'grid'
                    ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 w-full'
                    : 'flex flex-col space-y-2.5 w-full'
                }
              >
                {filteredMovies.map((movie) => (
                  <div key={movie.id} className="relative group w-full">
                    <MovieCard
                      movie={movie}
                      layout={layout}
                      themeId={colorTheme}
                      onClick={() => setSelectedMovie(movie)}
                      onPlayScene={(movie) => openMediaPlayer(movie, 'video')}
                      onPlaySoundtrack={(movie) => openMediaPlayer(movie, 'soundtrack')}
                      onPreviewPoster={setPosterPreview}
                    />

                    {/* Quick Move to Watched button on Watchlist items */}
                    {activeTab === 'watchlist' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveToWatched(movie);
                        }}
                        className="absolute bottom-4 right-4 z-10 flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-md hover:bg-emerald-500 transition-all opacity-95 group-hover:opacity-100"
                        title="Segna come visto oggi"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Segna Visto</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Floating Action Button (+ Film o + Serie TV) */}
      <button
        onClick={() => {
          if (activeTab === 'series') {
            setEditingSeries(null);
            setIsSeriesFormOpen(true);
          } else {
            setEditingMovie(null);
            setIsFormOpen(true);
          }
        }}
        className="fixed bottom-20 right-5 z-20 flex h-14 w-14 items-center justify-center rounded-2xl text-neutral-950 shadow-xl active:scale-90 transition-all"
        style={{
          backgroundColor: currentThemeConfig.primaryHex,
          boxShadow: `0 10px 25px -5px ${currentThemeConfig.primaryHex}60`,
        }}
        title={activeTab === 'series' ? 'Aggiungi una Serie TV' : 'Registra un nuovo film visto'}
        aria-label={activeTab === 'series' ? 'Aggiungi serie tv' : 'Aggiungi film'}
      >
        <Plus className="h-6 w-6 stroke-[3]" />
      </button>

      {/* Bottom Navigation Bar */}
      <BottomNavBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        watchlistCount={watchlistCount}
        themeId={colorTheme}
      />

      {/* Movie Detail Modal / Bottom Sheet */}
      <MovieDetailModal
        movie={selectedMovie}
        onClose={() => setSelectedMovie(null)}
        onEdit={(movie) => {
          setSelectedMovie(null);
          setEditingMovie(movie);
          setIsFormOpen(true);
        }}
        onDelete={handleDeleteMovie}
        onIncrementRewatch={handleIncrementRewatch}
        onToggleStatus={handleToggleStatus}
        onPlayScene={(movie) => openMediaPlayer(movie, 'video')}
        onPlaySoundtrack={(movie) => openMediaPlayer(movie, 'soundtrack')}
        onPreviewPoster={setPosterPreview}
      />

      {/* TV Series Detail Modal */}
      <SeriesDetailModal
        series={selectedSeries}
        isOpen={Boolean(selectedSeries)}
        onClose={() => setSelectedSeries(null)}
        onEdit={(s) => {
          setSelectedSeries(null);
          setEditingSeries(s);
          setIsSeriesFormOpen(true);
        }}
        onDelete={handleDeleteSeries}
        onUpdateProgress={handleUpdateSeriesProgress}
        onIncrementEpisode={handleIncrementSeriesEpisode}
        onSaveEpisodes={handleSaveSeriesEpisodes}
        onPlayTrailer={(s) => openMediaPlayer(s, 'video')}
        onPlaySoundtrack={(s) => openMediaPlayer(s, 'soundtrack')}
        onPreviewPoster={setPosterPreview}
        themeId={colorTheme}
      />

      {/* Fullscreen Poster Lightbox Modal */}
      <PosterLightboxModal
        poster={posterPreview}
        onClose={() => setPosterPreview(null)}
      />

      {/* Iconic Scene, Trailer & Soundtrack Player Modal (Movies & TV Series) */}
      <SceneClipModal
        isOpen={Boolean(scenePlayingItem)}
        movie={scenePlayingItem}
        initialTab={sceneInitialTab}
        onClose={() => setScenePlayingItem(null)}
        themeId={colorTheme}
      />

      {/* Add / Edit Movie Form Modal */}
      <MovieFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingMovie(null);
        }}
        onSave={handleSaveMovie}
        initialMovie={editingMovie}
      />

      {/* Add / Edit TV Series Form Modal */}
      <SeriesFormModal
        isOpen={isSeriesFormOpen}
        onClose={() => {
          setIsSeriesFormOpen(false);
          setEditingSeries(null);
        }}
        onSave={handleSaveSeries}
        initialSeries={editingSeries}
        themeId={colorTheme}
      />

      {/* Export / Backup / Restore Modal */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        movies={movies}
        seriesCount={series.length}
        themeId={colorTheme}
        onMoviesUpdated={() => {
          handleRefreshMovies();
          setReleaseAlerts([]);
        }}
        onOpenResetModal={() => setIsResetOpen(true)}
      />

      {/* Double Confirmation Reset Archives Modal */}
      <ResetArchivesModal
        isOpen={isResetOpen}
        onClose={() => setIsResetOpen(false)}
        moviesCount={movies.length}
        seriesCount={series.length}
        onExportBackup={handleQuickBackupDownload}
        onConfirmReset={handleClearArchives}
      />

      {/* TV Series New Episodes & Seasons Startup Notification Modal */}
      <SeriesUpdatesModal
        isOpen={isUpdatesModalOpen}
        alerts={releaseAlerts}
        isChecking={isCheckingReleases}
        onClose={() => setIsUpdatesModalOpen(false)}
        onApplyAlert={handleApplyReleaseAlert}
        onApplyAll={handleApplyAllReleaseAlerts}
        onDismissAlert={handleDismissReleaseAlert}
        onOpenSeries={handleOpenSeriesFromAlert}
        onRecheck={() => void runReleaseCheck(false, true)}
        themeId={colorTheme}
      />
    </div>
  );
}
