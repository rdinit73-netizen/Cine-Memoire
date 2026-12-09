import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Search,
  Star,
  Tv,
  Sparkles,
  Check,
  Plus,
  Loader2,
  ExternalLink,
  ArrowRight,
  Upload,
  Layers
} from 'lucide-react';
import { TVSeries, SeriesStatus, SeriesEpisode } from '../types/series';
import { WatchLocation, ColorThemeId } from '../types/movie';
import { getColorTheme } from '../data/colorThemes';
import {
  searchSeriesUnified,
  fetchSeriesEpisodePlots,
  SeriesSearchResult,
} from '../services/movieSearch';
import {
  isProbablyItalian,
  translateManyToItalian,
  translateToItalian,
} from '../services/translation';
import { LOCATION_OPTIONS } from '../data/defaultMovies';
import { getImdbTrailerGalleryUrl } from '../utils/sceneHelper';

interface SeriesFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (seriesData: Omit<TVSeries, 'id' | 'createdAt' | 'updatedAt'>) => void;
  initialSeries?: TVSeries | null;
  themeId?: ColorThemeId;
}

export const SeriesFormModal: React.FC<SeriesFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialSeries,
  themeId = 'amber',
}) => {
  const currentTheme = getColorTheme(themeId);

  const [title, setTitle] = useState('');
  const [originalTitle, setOriginalTitle] = useState('');
  const [creator, setCreator] = useState('');
  const [cast, setCast] = useState('');
  const [country, setCountry] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [runtimeMinutes, setRuntimeMinutes] = useState<string>('');
  const [imdbRating, setImdbRating] = useState<string>('');
  const [yearStart, setYearStart] = useState<number>(new Date().getFullYear());
  const [yearEnd, setYearEnd] = useState<string>('');
  const [currentSeason, setCurrentSeason] = useState<number>(1);
  const [currentEpisode, setCurrentEpisode] = useState<number>(1);
  const [totalSeasons, setTotalSeasons] = useState<number>(1);
  const [totalEpisodes, setTotalEpisodes] = useState<number>(10);
  const [episodesInCurrentSeason, setEpisodesInCurrentSeason] = useState<number>(10);
  const [episodesPerSeasonText, setEpisodesPerSeasonText] = useState<string>('');
  const [episodes, setEpisodes] = useState<SeriesEpisode[]>([]);
  const [currentEpTitle, setCurrentEpTitle] = useState<string>('');
  const [currentEpSynopsis, setCurrentEpSynopsis] = useState<string>('');
  const [selectedGenres, setSelectedGenres] = useState<string[]>(['Drammatico']);
  const [posterUrl, setPosterUrl] = useState('');
  const [status, setStatus] = useState<SeriesStatus>('watching');
  const [rating, setRating] = useState<number>(4.5);
  const [platform, setPlatform] = useState<WatchLocation>('Netflix');
  const [review, setReview] = useState('');
  const [favoriteQuote, setFavoriteQuote] = useState('');
  const [sceneTitle, setSceneTitle] = useState('');
  const [sceneClipUrl, setSceneClipUrl] = useState('');
  const [imdbId, setImdbId] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState('');

  // Search & preview translation state
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SeriesSearchResult[]>([]);
  const [autoFilledSource, setAutoFilledSource] = useState<string | null>(null);
  const [isTranslatingPreview, setIsTranslatingPreview] = useState(false);
  const applySeqRef = useRef(0);
  const epSyncSeqRef = useRef(0);
  const currentSeasonRef = useRef(currentSeason);
  const currentEpisodeRef = useRef(currentEpisode);
  currentSeasonRef.current = currentSeason;
  currentEpisodeRef.current = currentEpisode;

  const isSyntheticNote = (text?: string | null) => {
    if (!text) return false;
    const lower = text.trim().toLowerCase();
    return (
      lower.startsWith('cast imdb:') ||
      lower.startsWith('cast principale imdb:') ||
      lower.startsWith('serie tv recuperata da imdb')
    );
  };

  const parseEpisodesPerSeason = (raw: string): number[] | undefined => {
    const nums = raw
      .split(/[,;\s]+/)
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !isNaN(n) && n > 0);
    return nums.length > 0 ? nums : undefined;
  };

  useEffect(() => {
    if (initialSeries) {
      setTitle(initialSeries.title);
      setOriginalTitle(initialSeries.originalTitle || '');
      setCreator(initialSeries.creator);
      setCast(initialSeries.cast || '');
      setCountry(initialSeries.country || '');
      setSynopsis(initialSeries.synopsis || '');
      setRuntimeMinutes(initialSeries.runtimeMinutes ? String(initialSeries.runtimeMinutes) : '');
      setImdbRating(initialSeries.imdbRating ? String(initialSeries.imdbRating) : '');
      setYearStart(initialSeries.yearStart);
      setYearEnd(initialSeries.yearEnd ? String(initialSeries.yearEnd) : '');
      setCurrentSeason(initialSeries.currentSeason || 1);
      setCurrentEpisode(initialSeries.currentEpisode || 1);
      setTotalSeasons(initialSeries.totalSeasons || 1);
      setTotalEpisodes(initialSeries.totalEpisodes || 10);
      setEpisodesInCurrentSeason(
        initialSeries.episodesPerSeason?.[(initialSeries.currentSeason || 1) - 1] ||
          initialSeries.episodesInCurrentSeason ||
          10
      );
      setEpisodesPerSeasonText(
        initialSeries.episodesPerSeason?.length ? initialSeries.episodesPerSeason.join(', ') : ''
      );
      const initEpisodes = initialSeries.episodes || [];
      setEpisodes(initEpisodes);
      const initCurEp = initEpisodes.find(
        (ep) =>
          ep.season === (initialSeries.currentSeason || 1) &&
          ep.episode === (initialSeries.currentEpisode || 1)
      );
      setCurrentEpTitle(initCurEp?.title || '');
      setCurrentEpSynopsis(initCurEp?.synopsis || '');
      setSelectedGenres(initialSeries.genres || ['Drammatico']);
      setPosterUrl(initialSeries.posterUrl || '');
      setStatus(initialSeries.status);
      setRating(initialSeries.rating || 0);
      setPlatform(initialSeries.platform || 'Netflix');
      setReview(initialSeries.review || '');
      setFavoriteQuote(initialSeries.favoriteQuote || '');
      setSceneTitle(initialSeries.sceneTitle || '');
      setSceneClipUrl(initialSeries.sceneClipUrl || '');
      setImdbId(initialSeries.imdbId || '');
      setTags(initialSeries.tags || []);
      setAutoFilledSource(null);

      // Translate non-Italian preview fields if editing an un-translated item
      const reqSeq = ++applySeqRef.current;
      const needsSyn = Boolean(initialSeries.synopsis && !isProbablyItalian(initialSeries.synopsis));
      const needsEpSyn = Boolean(initCurEp?.synopsis && !isProbablyItalian(initCurEp.synopsis));
      const needsEpTitle = Boolean(
        initCurEp?.title &&
        !/^episodio\s+\d+$/i.test(initCurEp.title) &&
        !isProbablyItalian(initCurEp.title) &&
        initCurEp.title.trim().split(/\s+/).length >= 2
      );
      if (needsSyn || needsEpSyn || needsEpTitle) {
        setIsTranslatingPreview(true);
        const batch: string[] = [
          needsSyn ? initialSeries.synopsis! : '',
          needsEpTitle ? initCurEp!.title : '',
          needsEpSyn ? initCurEp!.synopsis! : '',
        ];
        translateManyToItalian(batch)
          .then(([itSyn, itTitle, itEpSyn]) => {
            if (applySeqRef.current !== reqSeq) return;
            if (needsSyn && itSyn) setSynopsis(itSyn);
            if (needsEpTitle && itTitle) setCurrentEpTitle(itTitle);
            if (needsEpSyn && itEpSyn) setCurrentEpSynopsis(itEpSyn);
          })
          .finally(() => {
            if (applySeqRef.current === reqSeq) setIsTranslatingPreview(false);
          });
      } else {
        setIsTranslatingPreview(false);
      }
    } else {
      // Reset form
      setTitle('');
      setOriginalTitle('');
      setCreator('');
      setCast('');
      setCountry('');
      setSynopsis('');
      setRuntimeMinutes('');
      setImdbRating('');
      setYearStart(new Date().getFullYear());
      setYearEnd('');
      setCurrentSeason(1);
      setCurrentEpisode(1);
      setTotalSeasons(1);
      setTotalEpisodes(10);
      setEpisodesInCurrentSeason(10);
      setEpisodesPerSeasonText('');
      setEpisodes([]);
      setCurrentEpTitle('');
      setCurrentEpSynopsis('');
      setSelectedGenres(['Drammatico']);
      setPosterUrl('');
      setStatus('watching');
      setRating(4.5);
      setPlatform('Netflix');
      setReview('');
      setFavoriteQuote('');
      setSceneTitle('');
      setSceneClipUrl('');
      setImdbId('');
      setTags(['In Corso']);
      setSearchQuery('');
      setSearchResults([]);
      setAutoFilledSource(null);
      setIsTranslatingPreview(false);
      applySeqRef.current += 1;
      epSyncSeqRef.current += 1;
    }
  }, [initialSeries, isOpen]);

  // Debounced search for TV series
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchSeriesUnified(searchQuery);
        setSearchResults(results);
      } catch (e) {
        console.warn('Series search failed:', e);
      } finally {
        setIsSearching(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleApplySearchResult = (res: SeriesSearchResult) => {
    const reqSeq = ++applySeqRef.current;

    setTitle(res.title);
    setOriginalTitle(res.originalTitle || '');
    setCreator(res.creator);
    setCast(res.cast || '');
    setCountry(res.country || '');

    const rawSyn =
      res.synopsis && !isSyntheticNote(res.synopsis)
        ? res.synopsis
        : res.plotSummary && !isSyntheticNote(res.plotSummary)
        ? res.plotSummary
        : '';
    const synIsForeign = Boolean(rawSyn && !isProbablyItalian(rawSyn));
    setSynopsis(synIsForeign ? '' : rawSyn);

    setRuntimeMinutes(res.runtimeMinutes ? String(res.runtimeMinutes) : '');
    setImdbRating(res.imdbRating ? String(res.imdbRating) : '');
    setYearStart(res.yearStart);
    setYearEnd(res.yearEnd ? String(res.yearEnd) : '');
    if (res.totalSeasons) setTotalSeasons(res.totalSeasons);
    if (res.totalEpisodes) setTotalEpisodes(res.totalEpisodes);

    let nextCurSeason = currentSeason;
    let nextCurEp = currentEpisode;
    if (res.totalSeasons && nextCurSeason > res.totalSeasons) {
      nextCurSeason = 1;
      setCurrentSeason(1);
      currentSeasonRef.current = 1;
    }
    if (res.episodesPerSeason && res.episodesPerSeason.length > 0) {
      setEpisodesPerSeasonText(res.episodesPerSeason.join(', '));
      const epForCurrent = res.episodesPerSeason[Math.max(0, nextCurSeason - 1)] || res.episodesPerSeason[0];
      setEpisodesInCurrentSeason(epForCurrent);
      nextCurEp = Math.min(nextCurEp, epForCurrent);
      setCurrentEpisode(nextCurEp);
      currentEpisodeRef.current = nextCurEp;
    } else if (res.episodesInCurrentSeason) {
      setEpisodesPerSeasonText('');
      setEpisodesInCurrentSeason(res.episodesInCurrentSeason);
      nextCurEp = Math.min(nextCurEp, res.episodesInCurrentSeason);
      setCurrentEpisode(nextCurEp);
      currentEpisodeRef.current = nextCurEp;
    } else {
      setEpisodesPerSeasonText('');
    }

    const nextEps = res.episodes || [];
    setEpisodes(nextEps);
    const foundCur = nextEps.find(
      (ep) => ep.season === nextCurSeason && ep.episode === nextCurEp
    );
    const curEpSynForeign = Boolean(foundCur?.synopsis && !isProbablyItalian(foundCur.synopsis));
    const curEpTitleForeign = Boolean(
      foundCur?.title &&
      !/^episodio\s+\d+$/i.test(foundCur.title) &&
      !isProbablyItalian(foundCur.title) &&
      foundCur.title.trim().split(/\s+/).length >= 2
    );
    setCurrentEpTitle(curEpTitleForeign ? '' : foundCur?.title || '');
    setCurrentEpSynopsis(curEpSynForeign ? '' : foundCur?.synopsis || '');

    if (res.genres && res.genres.length > 0) setSelectedGenres(res.genres);
    setPosterUrl(res.posterUrl || '');
    if (res.platform) setPlatform(res.platform);
    setFavoriteQuote(res.favoriteQuote || '');
    setSceneTitle(res.sceneTitle || res.favoriteScene || '');
    setSceneClipUrl(res.sceneClipUrl || '');
    setImdbId(res.imdbId || '');
    setAutoFilledSource(
      res.source === 'tvmaze'
        ? 'TVMaze (traduzione & Wikipedia IT in corso...)'
        : res.source === 'imdb'
        ? 'IMDb.com (recupero trame IT in corso...)'
        : res.source === 'wikipedia'
        ? 'Wikipedia Italia (ricerca episodi in corso...)'
        : 'Catalogo Serie TV'
    );
    setSearchResults([]);
    setSearchQuery('');

    if (res.source !== 'catalogo') {
      setIsTranslatingPreview(true);

      // Fast-path (~300ms): immediately translate visible synopsis + active episode so preview NEVER shows English
      if (synIsForeign || curEpSynForeign || curEpTitleForeign) {
        translateManyToItalian([
          synIsForeign ? rawSyn : '',
          curEpTitleForeign ? foundCur!.title : '',
          curEpSynForeign ? foundCur!.synopsis! : '',
        ]).then(([itSyn, itTitle, itEpSyn]) => {
          if (applySeqRef.current !== reqSeq) return;
          if (synIsForeign && itSyn) setSynopsis(itSyn);
          if (
            currentSeasonRef.current === nextCurSeason &&
            currentEpisodeRef.current === nextCurEp
          ) {
            if (curEpTitleForeign && itTitle) setCurrentEpTitle(itTitle);
            if (curEpSynForeign && itEpSyn) setCurrentEpSynopsis(itEpSyn);
          }
        });
      }

      fetchSeriesEpisodePlots(
        res.title,
        res.imdbId,
        res.originalTitle,
        res.episodes || [],
        rawSyn || undefined,
        res.yearStart,
        true
      )
        .then(async (enriched) => {
          if (applySeqRef.current !== reqSeq) return;
          if (enriched.synopsis) {
            const finalSyn = isProbablyItalian(enriched.synopsis)
              ? enriched.synopsis
              : await translateToItalian(enriched.synopsis);
            if (applySeqRef.current !== reqSeq) return;
            setSynopsis(finalSyn);
          }
          if (enriched.episodes && enriched.episodes.length > 0) {
            setEpisodes(enriched.episodes);
            const activeS = currentSeasonRef.current;
            const activeE = currentEpisodeRef.current;
            const updatedCur = enriched.episodes.find(
              (ep) => ep.season === activeS && ep.episode === activeE
            );
            if (updatedCur) {
              const needEpSyn = Boolean(updatedCur.synopsis && !isProbablyItalian(updatedCur.synopsis));
              const needEpTit = Boolean(
                updatedCur.title &&
                !/^episodio\s+\d+$/i.test(updatedCur.title) &&
                !isProbablyItalian(updatedCur.title) &&
                updatedCur.title.trim().split(/\s+/).length >= 2
              );
              if (needEpSyn || needEpTit) {
                const [itT, itS] = await translateManyToItalian([
                  needEpTit ? updatedCur.title : '',
                  needEpSyn ? updatedCur.synopsis! : '',
                ]);
                if (applySeqRef.current !== reqSeq) return;
                setCurrentEpTitle(needEpTit && itT ? itT : updatedCur.title || '');
                setCurrentEpSynopsis(needEpSyn && itS ? itS : updatedCur.synopsis || '');
              } else {
                setCurrentEpTitle(updatedCur.title || '');
                setCurrentEpSynopsis(updatedCur.synopsis || '');
              }
            } else {
              setCurrentEpTitle('');
              setCurrentEpSynopsis('');
            }
          }
          if (enriched.episodesPerSeason && enriched.episodesPerSeason.length > 0 && !res.episodesPerSeason?.length) {
            setEpisodesPerSeasonText(enriched.episodesPerSeason.join(', '));
            const activeS = currentSeasonRef.current;
            const epForActive =
              enriched.episodesPerSeason[Math.max(0, activeS - 1)] ||
              enriched.episodesPerSeason[0];
            if (epForActive) setEpisodesInCurrentSeason(epForActive);
            setTotalSeasons(enriched.episodesPerSeason.length);
          }
          const parts: string[] = [];
          if (enriched.wikiCount > 0) parts.push(`${enriched.wikiCount} da Wikipedia IT`);
          if (enriched.translatedCount > 0) parts.push(`${enriched.translatedCount} tradotte in italiano`);
          setAutoFilledSource(
            parts.length > 0
              ? `Wikipedia IT & Traduzione (${parts.join(', ')})`
              : 'Wikipedia Italia & TVMaze (Italiano)'
          );
          setIsTranslatingPreview(false);
        })
        .catch(() => {
          if (applySeqRef.current !== reqSeq) return;
          setIsTranslatingPreview(false);
          setAutoFilledSource(res.source === 'imdb' ? 'IMDb.com' : 'TVMaze / Wikipedia IT');
        });
    } else {
      setIsTranslatingPreview(false);
    }
  };

  if (!isOpen) return null;

  const syncEpisodeEditorFields = (seasonVal: number, epVal: number, list: SeriesEpisode[]) => {
    const syncSeq = ++epSyncSeqRef.current;
    const match = list.find((ep) => ep.season === seasonVal && ep.episode === epVal);
    if (!match) {
      setCurrentEpTitle('');
      setCurrentEpSynopsis('');
      return;
    }

    const needEpSyn = Boolean(match.synopsis && !isProbablyItalian(match.synopsis));
    const needEpTitle = Boolean(
      match.title &&
      !/^episodio\s+\d+$/i.test(match.title) &&
      !isProbablyItalian(match.title) &&
      match.title.trim().split(/\s+/).length >= 2
    );

    if (!needEpSyn && !needEpTitle) {
      setCurrentEpTitle(match.title || '');
      setCurrentEpSynopsis(match.synopsis || '');
      return;
    }

    setCurrentEpTitle(needEpTitle ? '' : match.title || '');
    setCurrentEpSynopsis(needEpSyn ? '' : match.synopsis || '');
    setIsTranslatingPreview(true);

    translateManyToItalian([
      needEpTitle ? match.title : '',
      needEpSyn ? match.synopsis! : '',
    ])
      .then(([itTitle, itSyn]) => {
        if (epSyncSeqRef.current !== syncSeq) return;
        const resolvedTitle = needEpTitle && itTitle ? itTitle : match.title;
        const resolvedSyn = needEpSyn && itSyn ? itSyn : match.synopsis;
        if (
          currentSeasonRef.current === seasonVal &&
          currentEpisodeRef.current === epVal
        ) {
          setCurrentEpTitle(resolvedTitle || '');
          setCurrentEpSynopsis(resolvedSyn || '');
        }
        setEpisodes((prev) =>
          prev.map((item) =>
            item.season === seasonVal && item.episode === epVal
              ? { ...item, title: resolvedTitle, synopsis: resolvedSyn }
              : item
          )
        );
      })
      .finally(() => {
        if (epSyncSeqRef.current === syncSeq) setIsTranslatingPreview(false);
      });
  };

  const handleSeasonInputChange = (rawVal: number) => {
    const safeSeason = Math.max(1, totalSeasons > 0 ? Math.min(rawVal || 1, totalSeasons) : rawVal || 1);
    setCurrentSeason(safeSeason);
    currentSeasonRef.current = safeSeason;
    const epList = parseEpisodesPerSeason(episodesPerSeasonText);
    const maxForSeason = epList?.[safeSeason - 1] || episodesInCurrentSeason;
    if (epList?.[safeSeason - 1]) {
      setEpisodesInCurrentSeason(epList[safeSeason - 1]);
    }
    const nextEp = maxForSeason > 0 && currentEpisode > maxForSeason ? maxForSeason : currentEpisode;
    if (nextEp !== currentEpisode) {
      setCurrentEpisode(nextEp);
      currentEpisodeRef.current = nextEp;
    }
    syncEpisodeEditorFields(safeSeason, nextEp, episodes);
  };

  const handleEpisodeInputChange = (rawVal: number) => {
    const epList = parseEpisodesPerSeason(episodesPerSeasonText);
    const maxForSeason = epList?.[currentSeason - 1] || episodesInCurrentSeason;
    const bounded = maxForSeason > 0 ? Math.min(Math.max(1, rawVal || 1), maxForSeason) : Math.max(1, rawVal || 1);
    setCurrentEpisode(bounded);
    currentEpisodeRef.current = bounded;
    syncEpisodeEditorFields(currentSeason, bounded, episodes);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !creator.trim()) return;

    const epList = parseEpisodesPerSeason(episodesPerSeasonText);
    const safeTotalSeasons = totalSeasons ? Math.max(1, Number(totalSeasons)) : epList?.length;
    const safeSeason = safeTotalSeasons
      ? Math.min(Math.max(1, Number(currentSeason) || 1), safeTotalSeasons)
      : Math.max(1, Number(currentSeason) || 1);
    const maxEpInSeason = epList?.[safeSeason - 1] || (episodesInCurrentSeason ? Number(episodesInCurrentSeason) : undefined);
    const safeEp = maxEpInSeason
      ? Math.min(Math.max(1, Number(currentEpisode) || 1), maxEpInSeason)
      : Math.max(1, Number(currentEpisode) || 1);

    const mergedEpisodes = [...episodes];
    if (currentEpTitle.trim() || currentEpSynopsis.trim()) {
      const idx = mergedEpisodes.findIndex((ep) => ep.season === safeSeason && ep.episode === safeEp);
      const entry: SeriesEpisode = {
        ...(idx >= 0 ? mergedEpisodes[idx] : { season: safeSeason, episode: safeEp }),
        season: safeSeason,
        episode: safeEp,
        title: currentEpTitle.trim() || `Episodio ${safeEp}`,
        synopsis: currentEpSynopsis.trim() || undefined,
      };
      if (idx >= 0) mergedEpisodes[idx] = entry;
      else mergedEpisodes.push(entry);
      mergedEpisodes.sort((a, b) => a.season - b.season || a.episode - b.episode);
    }

    onSave({
      title: title.trim(),
      originalTitle: originalTitle.trim() || undefined,
      creator: creator.trim(),
      cast: cast.trim() || undefined,
      country: country.trim() || undefined,
      synopsis: synopsis.trim() || undefined,
      runtimeMinutes: runtimeMinutes ? parseInt(runtimeMinutes, 10) || undefined : undefined,
      imdbRating: imdbRating ? parseFloat(imdbRating) || undefined : undefined,
      yearStart: Number(yearStart) || new Date().getFullYear(),
      yearEnd: yearEnd ? Number(yearEnd) : undefined,
      currentSeason: safeSeason,
      currentEpisode: safeEp,
      totalSeasons: safeTotalSeasons,
      totalEpisodes: epList ? epList.reduce((a, b) => a + b, 0) : totalEpisodes ? Number(totalEpisodes) : undefined,
      episodesInCurrentSeason: maxEpInSeason,
      episodesPerSeason: epList,
      episodes: mergedEpisodes.length > 0 ? mergedEpisodes : undefined,
      genres: selectedGenres,
      posterUrl: posterUrl.trim(),
      status,
      rating: Number(rating) || 0,
      platform,
      review: review.trim() || undefined,
      favoriteQuote: favoriteQuote.trim() || undefined,
      favoriteScene: sceneTitle.trim() || undefined,
      sceneTitle: sceneTitle.trim() || undefined,
      sceneClipUrl: sceneClipUrl.trim() || undefined,
      imdbId: imdbId.trim() || undefined,
      imdbUrl: imdbId.trim() ? `https://www.imdb.com/title/${imdbId.trim()}/` : undefined,
      tags,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-neutral-200 bg-white text-neutral-900 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 transition-all flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Smartphone drag handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
          <div className="h-1 w-12 rounded-full bg-neutral-300 dark:bg-neutral-700" />
        </div>

        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 pb-3 border-b border-neutral-200 dark:border-neutral-800 shrink-0">
          <div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
              {initialSeries ? 'Modifica Scheda Serie TV' : 'Aggiungi Serie TV al Diario'}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Registra stagione e puntata a cui sei arrivato
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 space-y-6 flex-1 overflow-y-auto">
          {/* RICERCA AUTOMATICA SERIE TV */}
          {!initialSeries && (
            <div
              className="rounded-2xl border p-4 transition-all"
              style={{
                borderColor: `${currentTheme.primaryHex}40`,
                backgroundColor: `${currentTheme.primaryHex}08`,
              }}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Sparkles
                    className="h-4 w-4 shrink-0"
                    style={{ color: currentTheme.primaryHex }}
                  />
                  <span className="text-xs font-bold text-neutral-900 dark:text-white">
                    Ricerca Automatica Dati Serie TV (Italiano & Online)
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-neutral-400 hidden sm:inline">
                  Movie.it & IMDb & Wikipedia
                </span>
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Scrivi il titolo (es. Breaking Bad, Boris, Stranger Things, The Bear, Dark...)"
                  className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 pl-9 pr-10 text-xs text-neutral-900 placeholder-neutral-400 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none focus:ring-2"
                />
                {isSearching ? (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <Loader2 className="h-4 w-4 animate-spin text-neutral-400" />
                  </div>
                ) : searchQuery ? (
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSearchResults([]);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-neutral-400 hover:text-neutral-600"
                  >
                    ✕
                  </button>
                ) : null}
              </div>

              {/* Search dropdown results */}
              {searchResults.length > 0 && (
                <div className="mt-3 space-y-1.5 max-h-72 overflow-y-auto p-1.5 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 shadow-xl">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 px-2.5 pt-1 block">
                    Trovati {searchResults.length} risultati · Clicca per compilare:
                  </span>
                  {searchResults.map((res, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleApplySearchResult(res)}
                      className="flex items-start gap-3 w-full p-2.5 rounded-xl text-left hover:bg-neutral-100 dark:hover:bg-neutral-700/60 transition-colors group"
                    >
                      {res.posterUrl?.trim() ? (
                        <img
                          src={res.posterUrl.trim()}
                          alt=""
                          className="h-14 w-10 rounded-md object-cover bg-neutral-900 shrink-0 mt-0.5"
                        />
                      ) : (
                        <div className="flex h-14 w-10 rounded-md bg-neutral-900 text-neutral-500 items-center justify-center shrink-0 mt-0.5">
                          <Tv className="h-4 w-4" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="text-[13px] sm:text-sm font-bold leading-snug text-neutral-900 dark:text-white break-words group-hover:text-amber-500">
                          {res.title}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                          {res.source === 'tvmaze' ? (
                            <span className="bg-emerald-500/20 text-emerald-500 font-bold px-1.5 py-0.5 rounded text-[9px] shrink-0">
                              TVMaze
                            </span>
                          ) : res.source === 'imdb' ? (
                            <span className="bg-[#F5C518] text-neutral-950 font-black px-1.5 py-0.5 rounded text-[9px] shrink-0">
                              IMDb
                            </span>
                          ) : res.source === 'wikipedia' ? (
                            <span className="bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 font-semibold px-1.5 py-0.5 rounded text-[9px] shrink-0">
                              Wiki IT
                            </span>
                          ) : (
                            <span className="bg-amber-500/20 text-amber-500 font-semibold px-1.5 py-0.5 rounded text-[9px] shrink-0">
                              Catalogo
                            </span>
                          )}
                          <span className="font-tabular font-semibold text-neutral-600 dark:text-neutral-300">
                            {res.yearStart}{res.totalSeasons ? ` · ${res.totalSeasons} st.` : ''}
                          </span>
                          {res.creator && (
                            <span className="line-clamp-1">
                              · {res.creator}
                            </span>
                          )}
                        </div>
                        {res.episodesPerSeason && res.episodesPerSeason.length > 0 && (
                          <p className="mt-0.5 text-[10px] text-neutral-400 line-clamp-1">
                            Ep/stag: {res.episodesPerSeason.join('/')}
                          </p>
                        )}
                        {res.plotSummary && !isSyntheticNote(res.plotSummary) && (
                          <p className="mt-0.5 text-[10px] text-neutral-400 line-clamp-1 italic">
                            {res.plotSummary}
                          </p>
                        )}
                      </div>
                      <div
                        className="rounded-lg p-1.5 shrink-0 self-center"
                        style={{
                          backgroundColor: `${currentTheme.primaryHex}20`,
                          color: currentTheme.primaryHex,
                        }}
                      >
                        <ArrowRight className="h-4 w-4" />
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {autoFilledSource && (
                <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                  <Check className="h-4 w-4" />
                  <span>Dati compilati automaticamente da {autoFilledSource}!</span>
                </div>
              )}
            </div>
          )}

          <form id="series-form" onSubmit={handleSubmit} className="space-y-5">
            {/* STAGIONE E PUNTATA ATTUALE (CARATTERISTICA CHIESTA DALL'UTENTE) */}
            <div
              className="rounded-2xl border-2 p-4 transition-all"
              style={{
                borderColor: currentTheme.primaryHex,
                backgroundColor: `${currentTheme.primaryHex}0c`,
              }}
            >
              <div className="flex items-center gap-2 mb-3">
                <Layers className="h-4 w-4" style={{ color: currentTheme.primaryHex }} />
                <span className="text-xs font-black uppercase tracking-wider text-neutral-900 dark:text-white">
                  Punto a cui sei arrivato nella visione *
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                    Stagione Attuale *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={totalSeasons > 0 ? totalSeasons : undefined}
                    required
                    value={currentSeason}
                    onChange={(e) => handleSeasonInputChange(parseInt(e.target.value, 10) || 1)}
                    className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-base font-bold text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white focus:outline-none"
                  />
                  <span className="text-[10px] text-neutral-500 mt-0.5 block">
                    Max {totalSeasons || '—'} stagioni
                  </span>
                </div>

                <div>
                  <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                    Puntata / Episodio Attuale *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={episodesInCurrentSeason > 0 ? episodesInCurrentSeason : undefined}
                    required
                    value={currentEpisode}
                    onChange={(e) => handleEpisodeInputChange(parseInt(e.target.value, 10) || 1)}
                    className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-base font-bold text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white focus:outline-none"
                  />
                  <span className="text-[10px] text-neutral-500 mt-0.5 block">
                    Max {episodesInCurrentSeason || '—'} episodi
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-neutral-200/60 dark:border-neutral-700/60">
                <div>
                  <label className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 block mb-1">
                    Totale Stagioni
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={totalSeasons}
                    onChange={(e) => setTotalSeasons(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    placeholder="es. 5"
                    className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 block mb-1">
                    Episodi in questa stagione
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={episodesInCurrentSeason}
                    onChange={(e) => {
                      const val = Math.max(1, parseInt(e.target.value, 10) || 10);
                      setEpisodesInCurrentSeason(val);
                      if (currentEpisode > val) setCurrentEpisode(val);
                    }}
                    placeholder="es. 10"
                    className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 block mb-1">
                    Episodi x Stagione (es. 7, 13, 13)
                  </label>
                  <input
                    type="text"
                    value={episodesPerSeasonText}
                    onChange={(e) => setEpisodesPerSeasonText(e.target.value)}
                    placeholder="7, 13, 13, 13, 16"
                    className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
              </div>

              {/* Trama Singola Puntata Corrente */}
              <div className="mt-3 pt-3 border-t border-neutral-200/60 dark:border-neutral-700/60 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-neutral-800 dark:text-neutral-200">
                    Trama Singola Puntata (S{currentSeason} · E{String(currentEpisode).padStart(2, '0')})
                  </span>
                  {isTranslatingPreview ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-500">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Traduzione in italiano...
                    </span>
                  ) : episodes.length > 0 ? (
                    <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      {episodes.length} trame puntate importate
                    </span>
                  ) : null}
                </div>
                <input
                  type="text"
                  value={currentEpTitle}
                  onChange={(e) => setCurrentEpTitle(e.target.value)}
                  placeholder={
                    isTranslatingPreview
                      ? 'Traduzione titolo episodio in corso...'
                      : `Titolo episodio S${currentSeason}E${String(currentEpisode).padStart(2, '0')} (opzionale)`
                  }
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
                <textarea
                  rows={2}
                  value={currentEpSynopsis}
                  onChange={(e) => setCurrentEpSynopsis(e.target.value)}
                  placeholder={
                    isTranslatingPreview
                      ? 'Traduzione trama puntata in italiano in corso...'
                      : `Trama della singola puntata S${currentSeason}E${String(currentEpisode).padStart(2, '0')}...`
                  }
                  className="w-full rounded-xl border border-neutral-200 bg-white p-2.5 text-xs leading-relaxed text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
              </div>
            </div>

            {/* Status Segmented Control */}
            <div>
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1.5">
                Stato Serie
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {[
                  { id: 'watching', label: 'In Visione' },
                  { id: 'completed', label: 'Completata' },
                  { id: 'on_hold', label: 'In Pausa' },
                  { id: 'watchlist', label: 'Da Iniziare' },
                  { id: 'dropped', label: 'Abbandonata' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStatus(s.id as SeriesStatus)}
                    className={`rounded-xl py-2 px-1 text-xs font-semibold transition-all ${
                      status === s.id
                        ? 'text-neutral-950 font-bold shadow-sm'
                        : 'border border-neutral-200 bg-neutral-50 text-neutral-600 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-400'
                    }`}
                    style={
                      status === s.id
                        ? { backgroundColor: currentTheme.primaryHex }
                        : undefined
                    }
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Title & Creator */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                  Titolo Serie TV (Italiano) *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="es. Breaking Bad"
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                  Showrunner / Ideatore / Regia *
                </label>
                <input
                  type="text"
                  required
                  value={creator}
                  onChange={(e) => setCreator(e.target.value)}
                  placeholder="es. Vince Gilligan"
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none"
                />
              </div>
            </div>

            {/* Platform & Years */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                  Piattaforma Streaming
                </label>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value as WatchLocation)}
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2.5 text-xs text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none"
                >
                  {LOCATION_OPTIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                  Anno di Inizio
                </label>
                <input
                  type="number"
                  value={yearStart}
                  onChange={(e) => setYearStart(parseInt(e.target.value, 10) || 2020)}
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2.5 text-xs text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                  Voto Personale (0 - 5.0)
                </label>
                <input
                  type="number"
                  min="0"
                  max="5"
                  step="0.5"
                  value={rating}
                  onChange={(e) => setRating(parseFloat(e.target.value) || 0)}
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2.5 text-xs text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100"
                />
              </div>
            </div>

            {/* Cast, Country, Runtime, IMDb Rating & Synopsis */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                  Cast Principale
                </label>
                <input
                  type="text"
                  value={cast}
                  onChange={(e) => setCast(e.target.value)}
                  placeholder="es. Bryan Cranston, Aaron Paul"
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                  Paese
                </label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="USA / Italia"
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                    Min/Ep
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={runtimeMinutes}
                    onChange={(e) => setRuntimeMinutes(e.target.value)}
                    placeholder="48"
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 py-2 text-xs text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                    IMDb
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    step="0.1"
                    value={imdbRating}
                    onChange={(e) => setImdbRating(e.target.value)}
                    placeholder="9.2"
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 py-2 text-xs text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100"
                  />
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                  Trama Totale della Serie
                </label>
                {isTranslatingPreview && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-500">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Traduzione in italiano...
                  </span>
                )}
              </div>
              <textarea
                rows={2}
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                placeholder={
                  isTranslatingPreview
                    ? 'Recupero e traduzione trama complessiva in corso...'
                    : 'Trama complessiva della serie TV...'
                }
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs leading-relaxed text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100"
              />
            </div>

            {/* Poster URL */}
            <div>
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                URL Locandina da Movie.it o Online
              </label>
              <input
                type="url"
                value={posterUrl}
                onChange={(e) => setPosterUrl(e.target.value)}
                placeholder="https://... o compila automaticamente dalla ricerca"
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2 text-xs text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100"
              />
            </div>

            {/* Trailer & Scene Video Link */}
            <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-3.5 dark:border-neutral-800 dark:bg-neutral-800/40 space-y-3">
              <div>
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                  🎬 Trailer o Scena Cult (Link YouTube o IMDb)
                </label>
                <input
                  type="url"
                  value={sceneClipUrl}
                  onChange={(e) => setSceneClipUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... o link video IMDb"
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                  Titolo della Scena o Trailer
                </label>
                <input
                  type="text"
                  value={sceneTitle}
                  onChange={(e) => setSceneTitle(e.target.value)}
                  placeholder="es. Trailer Ufficiale / Say My Name"
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
                />
              </div>

              {imdbId && (
                <div className="flex items-center justify-between pt-1 text-xs">
                  <span className="text-neutral-500">ID IMDb collegato: <strong>{imdbId}</strong></span>
                  <a
                    href={getImdbTrailerGalleryUrl(imdbId, title)}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1 text-amber-500 hover:underline font-semibold"
                  >
                    <span>Cerca trailer su IMDb</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </div>

            {/* Favorite Quote */}
            <div>
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                Citazione Cult (Opzionale)
              </label>
              <input
                type="text"
                value={favoriteQuote}
                onChange={(e) => setFavoriteQuote(e.target.value)}
                placeholder="es. Io non sono in pericolo, io sono il pericolo!"
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2 text-xs italic font-serif-quote text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100"
              />
            </div>

            {/* Review */}
            <div>
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                Recensione & Impressioni
              </label>
              <textarea
                rows={3}
                value={review}
                onChange={(e) => setReview(e.target.value)}
                placeholder="Scrivi le tue impressioni sulle stagioni viste..."
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs leading-relaxed text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100"
              />
            </div>

            {/* Submit buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-neutral-300 px-4 py-2.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
              >
                Annulla
              </button>
              <button
                type="submit"
                className="rounded-xl px-5 py-2.5 text-xs font-bold text-neutral-950 shadow-md transition-all active:scale-95"
                style={{ backgroundColor: currentTheme.primaryHex }}
              >
                {initialSeries ? 'Salva Modifiche' : 'Registra Serie TV'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
