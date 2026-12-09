import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Search,
  Star,
  Upload,
  Film,
  Sparkles,
  Check,
  Plus,
  Loader2,
  Globe,
  BookOpen,
  ArrowRight,
  ExternalLink
} from 'lucide-react';
import { Movie, WatchLocation, MovieCompanion, MovieStatus, ColorThemeId } from '../types/movie';
import { GENRE_LIST, LOCATION_OPTIONS } from '../data/defaultMovies';
import { getColorTheme } from '../data/colorThemes';
import {
  searchMoviesUnified,
  enrichMoviePreviewIT,
  MovieSearchResult,
  searchItalianPosters,
  PosterOption,
} from '../services/movieSearch';
import { isProbablyItalian, translateToItalian } from '../services/translation';
import { getImdbTrailerGalleryUrl, getImdbTitleUrl } from '../utils/sceneHelper';

interface MovieFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (movieData: Omit<Movie, 'id' | 'createdAt' | 'updatedAt'>) => void;
  initialMovie?: Movie | null;
  themeId?: ColorThemeId;
}

const COMMON_TAGS = [
  'Capolavoro',
  'Cult',
  'Premio Oscar',
  'Palma d\'Oro',
  'Fotografia Stellare',
  'Colonna Sonora',
  'Colpo di Scena',
  'Da Rivedere',
  'Lacrime Garantite',
  'Cinema Italiano',
  'Blockbuster',
  'Cinema d\'Autore',
];

export const MovieFormModal: React.FC<MovieFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialMovie,
  themeId = 'amber',
}) => {
  const currentTheme = getColorTheme(themeId);

  const [title, setTitle] = useState('');
  const [originalTitle, setOriginalTitle] = useState('');
  const [director, setDirector] = useState('');
  const [cast, setCast] = useState('');
  const [country, setCountry] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [imdbRating, setImdbRating] = useState<string>('');
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [durationMinutes, setDurationMinutes] = useState<number>(120);
  const [selectedGenres, setSelectedGenres] = useState<string[]>(['Drammatico']);
  const [posterUrl, setPosterUrl] = useState('');
  const [status, setStatus] = useState<MovieStatus>('watched');
  const [watchDate, setWatchDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [rewatchCount, setRewatchCount] = useState<number>(1);
  const [rating, setRating] = useState<number>(4.5);
  const [location, setLocation] = useState<WatchLocation>('Cinema');
  const [companions, setCompanions] = useState<MovieCompanion>('Solo');
  const [review, setReview] = useState('');
  const [favoriteQuote, setFavoriteQuote] = useState('');
  const [favoriteScene, setFavoriteScene] = useState('');
  const [sceneTitle, setSceneTitle] = useState('');
  const [sceneClipUrl, setSceneClipUrl] = useState('');
  const [imdbId, setImdbId] = useState('');
  const [imdbUrl, setImdbUrl] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState('');

  // Automatic Movie Data Search & Preview Translation
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<MovieSearchResult[]>([]);
  const [autoFilledSource, setAutoFilledSource] = useState<string | null>(null);
  const [isTranslatingPreview, setIsTranslatingPreview] = useState(false);
  const [posterOptions, setPosterOptions] = useState<PosterOption[]>([]);
  const [isLoadingPosters, setIsLoadingPosters] = useState(false);
  const applySeqRef = useRef(0);

  const isSyntheticNote = (text?: string | null) => {
    if (!text) return false;
    const t = text.trim().toLowerCase();
    return (
      t.startsWith('cast imdb:') ||
      t.startsWith('cast principale imdb:') ||
      t.startsWith('scheda, trailer e scene recuperati da imdb')
    );
  };

  const handleFetchPosters = async () => {
    const q = title.trim() || searchQuery.trim();
    if (!q) return;
    setIsLoadingPosters(true);
    try {
      const options = await searchItalianPosters(q);
      setPosterOptions(options);
    } catch (e) {
      console.warn('Failed to fetch posters:', e);
    } finally {
      setIsLoadingPosters(false);
    }
  };

  useEffect(() => {
    if (initialMovie) {
      setTitle(initialMovie.title);
      setOriginalTitle(initialMovie.originalTitle || '');
      setDirector(initialMovie.director);
      setCast(initialMovie.cast || '');
      setCountry(initialMovie.country || '');
      setSynopsis(initialMovie.synopsis || '');
      setImdbRating(initialMovie.imdbRating ? String(initialMovie.imdbRating) : '');
      setYear(initialMovie.year);
      setDurationMinutes(initialMovie.durationMinutes);
      setSelectedGenres(initialMovie.genres || []);
      setPosterUrl(initialMovie.posterUrl || '');
      setStatus(initialMovie.status);
      setWatchDate(initialMovie.watchDate || new Date().toISOString().split('T')[0]);
      setRewatchCount(initialMovie.rewatchCount || 1);
      setRating(initialMovie.rating || 0);
      setLocation(initialMovie.location || 'Cinema');
      setCompanions(initialMovie.companions || 'Solo');
      setReview(initialMovie.review || '');
      setFavoriteQuote(initialMovie.favoriteQuote || '');
      setFavoriteScene(initialMovie.favoriteScene || '');
      setSceneTitle(initialMovie.sceneTitle || '');
      setSceneClipUrl(initialMovie.sceneClipUrl || '');
      setImdbId(initialMovie.imdbId || '');
      setImdbUrl(initialMovie.imdbUrl || '');
      setTags(initialMovie.tags || []);
      setAutoFilledSource(null);

      const reqSeq = ++applySeqRef.current;
      if (initialMovie.synopsis && !isProbablyItalian(initialMovie.synopsis)) {
        setIsTranslatingPreview(true);
        translateToItalian(initialMovie.synopsis)
          .then((itSyn) => {
            if (applySeqRef.current === reqSeq && itSyn) setSynopsis(itSyn);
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
      setDirector('');
      setCast('');
      setCountry('');
      setSynopsis('');
      setImdbRating('');
      setYear(new Date().getFullYear());
      setDurationMinutes(120);
      setSelectedGenres(['Drammatico']);
      setPosterUrl('');
      setStatus('watched');
      setWatchDate(new Date().toISOString().split('T')[0]);
      setRewatchCount(1);
      setRating(4.0);
      setLocation('Cinema');
      setCompanions('Solo');
      setReview('');
      setFavoriteQuote('');
      setFavoriteScene('');
      setSceneTitle('');
      setSceneClipUrl('');
      setImdbId('');
      setImdbUrl('');
      setTags(['Da Rivedere']);
      setSearchQuery('');
      setSearchResults([]);
      setAutoFilledSource(null);
      setIsTranslatingPreview(false);
      applySeqRef.current += 1;
    }
  }, [initialMovie, isOpen]);

  // Execute unified search in Italian (local catalog + Wikipedia API)
  const handlePerformSearch = async (queryToSearch: string) => {
    const q = queryToSearch.trim();
    if (!q || q.length < 2) return;

    setIsSearching(true);
    try {
      const results = await searchMoviesUnified(q);
      setSearchResults(results);
    } catch (e) {
      console.warn('Search failed:', e);
    } finally {
      setIsSearching(false);
    }
  };

  // Debounced search when user types in search query box
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      handlePerformSearch(searchQuery);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Apply chosen search result to automatically fill all fields
  const handleApplySearchResult = (res: MovieSearchResult) => {
    const reqSeq = ++applySeqRef.current;

    setTitle(res.title);
    setOriginalTitle(res.originalTitle || '');
    setDirector(res.director);
    setCast(res.cast || '');
    setCountry(res.country || '');

    const rawSyn =
      res.synopsis && !isSyntheticNote(res.synopsis)
        ? res.synopsis
        : res.plotSummary && !isSyntheticNote(res.plotSummary)
        ? res.plotSummary
        : '';
    const synNeedsWork = !rawSyn || !isProbablyItalian(rawSyn);
    setSynopsis(synNeedsWork ? '' : rawSyn);

    setImdbRating(res.imdbRating ? String(res.imdbRating) : '');
    setYear(res.year);
    setDurationMinutes(res.durationMinutes || 115);
    if (res.genres && res.genres.length > 0) setSelectedGenres(res.genres);
    setPosterUrl(res.posterUrl || '');
    setFavoriteQuote(res.favoriteQuote || '');
    setFavoriteScene(res.favoriteScene || '');
    setSceneTitle(res.sceneTitle || '');
    setSceneClipUrl(res.sceneClipUrl || '');
    setImdbId(res.imdbId || '');
    if (res.imdbUrl) {
      setImdbUrl(res.imdbUrl);
    } else if (res.imdbId) {
      setImdbUrl(`https://www.imdb.com/title/${res.imdbId}/`);
    } else {
      setImdbUrl('');
    }
    setAutoFilledSource(
      res.source === 'imdb'
        ? synNeedsWork
          ? 'IMDb.com (recupero trama IT in corso...)'
          : 'IMDb.com'
        : res.source === 'itunes'
        ? 'Apple iTunes IT'
        : res.source === 'wikipedia'
        ? 'Wikipedia Italia'
        : 'Catalogo CineMemoir & IMDb'
    );
    setSearchResults([]);
    setSearchQuery('');

    if (res.source !== 'catalogo' && synNeedsWork) {
      setIsTranslatingPreview(true);
      enrichMoviePreviewIT(res.title, res.originalTitle, res.year, rawSyn || undefined)
        .then((enriched) => {
          if (applySeqRef.current !== reqSeq) return;
          if (enriched.synopsis) setSynopsis(enriched.synopsis);
          if (enriched.director && (!res.director || res.director === 'Regista Sconosciuto' || res.director === res.cast)) {
            setDirector(enriched.director);
          }
          if (enriched.cast && !res.cast) setCast(enriched.cast);
          if (enriched.country && !res.country) setCountry(enriched.country);
          if (enriched.posterUrl && !res.posterUrl) setPosterUrl(enriched.posterUrl);
          if (enriched.durationMinutes && (!res.durationMinutes || res.durationMinutes === 120)) {
            setDurationMinutes(enriched.durationMinutes);
          }
          setAutoFilledSource(
            enriched.synopsis
              ? `${res.source === 'imdb' ? 'IMDb.com + ' : ''}Wikipedia IT & Traduzione`
              : res.source === 'imdb'
              ? 'IMDb.com'
              : 'Wikipedia Italia'
          );
        })
        .catch(() => {
          if (applySeqRef.current !== reqSeq) return;
        })
        .finally(() => {
          if (applySeqRef.current === reqSeq) setIsTranslatingPreview(false);
        });
    } else {
      setIsTranslatingPreview(false);
    }
  };

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        if (uploadEvent.target?.result) {
          setPosterUrl(uploadEvent.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleGenre = (genre: string) => {
    if (selectedGenres.includes(genre)) {
      if (selectedGenres.length > 1) {
        setSelectedGenres(selectedGenres.filter((g) => g !== genre));
      }
    } else {
      setSelectedGenres([...selectedGenres, genre]);
    }
  };

  const toggleTag = (tag: string) => {
    if (tags.includes(tag)) {
      setTags(tags.filter((t) => t !== tag));
    } else {
      setTags([...tags, tag]);
    }
  };

  const handleAddCustomTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTagInput.trim() && !tags.includes(newTagInput.trim())) {
      setTags([...tags, newTagInput.trim()]);
      setNewTagInput('');
    }
  };

  const handleImdbIdChange = (val: string) => {
    const trimmed = val.trim();
    // Extract tt ID if full URL pasted
    const match = trimmed.match(/(tt\d+)/i);
    if (match) {
      setImdbId(match[1]);
      setImdbUrl(`https://www.imdb.com/title/${match[1]}/`);
    } else {
      setImdbId(trimmed);
      setImdbUrl(trimmed ? `https://www.imdb.com/title/${trimmed}/` : '');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !director.trim()) return;

    onSave({
      title: title.trim(),
      originalTitle: originalTitle.trim() || undefined,
      director: director.trim(),
      cast: cast.trim() || undefined,
      country: country.trim() || undefined,
      synopsis: synopsis.trim() || undefined,
      imdbRating: imdbRating ? parseFloat(imdbRating) || undefined : undefined,
      year: Number(year) || new Date().getFullYear(),
      durationMinutes: Number(durationMinutes) || 90,
      genres: selectedGenres,
      posterUrl: posterUrl.trim(),
      status,
      watchDate: status === 'watched' ? watchDate : '',
      rewatchCount: Number(rewatchCount) || 1,
      rating: status === 'watched' ? Number(rating) : 0,
      location,
      companions,
      review: review.trim() || undefined,
      favoriteQuote: favoriteQuote.trim() || undefined,
      favoriteScene: favoriteScene.trim() || undefined,
      sceneTitle: sceneTitle.trim() || undefined,
      sceneClipUrl: sceneClipUrl.trim() || undefined,
      imdbId: imdbId.trim() || undefined,
      imdbUrl: imdbUrl.trim() || (imdbId.trim() ? `https://www.imdb.com/title/${imdbId.trim()}/` : undefined),
      tags,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-neutral-200 bg-white text-neutral-900 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 transition-all flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle for smartphone */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
          <div className="h-1 w-12 rounded-full bg-neutral-300 dark:bg-neutral-700" />
        </div>

        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 pb-3 sm:pb-4 border-b border-neutral-200 dark:border-neutral-800 shrink-0">
          <div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
              {initialMovie ? 'Modifica Scheda Film' : 'Registra Film Visto'}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Salvataggio locale istantaneo nella memoria del tuo smartphone
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="p-4 sm:p-6 space-y-6 flex-1 overflow-y-auto">
          {/* RICERCA AUTOMATICA DATI FILM IN ITALIANO */}
          {!initialMovie && (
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
                    Ricerca Automatica Dati Film (Italiano & Online)
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-neutral-400 hidden sm:inline">
                  IMDb.com · Wikipedia IT · Catalogo
                </span>
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Scrivi il titolo in italiano (es. Il gladiatore, La vita è bella, Matrix, Dune...)"
                  className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 pl-9 pr-10 text-xs text-neutral-900 placeholder-neutral-400 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none focus:ring-2"
                  style={{
                    outlineColor: currentTheme.primaryHex,
                  }}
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
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                  >
                    ✕
                  </button>
                ) : null}
              </div>

              {/* Live Search Results Dropdown Cards */}
              {searchResults.length > 0 && (
                <div className="mt-3 space-y-1.5 max-h-72 overflow-y-auto p-1.5 rounded-xl bg-white/90 dark:bg-neutral-800/90 border border-neutral-200 dark:border-neutral-700 shadow-xl">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 px-2.5 pt-1 block">
                    Trovati {searchResults.length} risultati · Clicca per compilare con trailer e dati:
                  </span>
                  {searchResults.map((res, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleApplySearchResult(res)}
                      className="flex items-start gap-3 w-full p-2.5 rounded-xl text-left hover:bg-neutral-100 dark:hover:bg-neutral-700/60 transition-colors group"
                    >
                      {/* Mini poster */}
                      {res.posterUrl?.trim() ? (
                        <img
                          src={res.posterUrl.trim()}
                          alt=""
                          className="h-14 w-10 rounded-md object-cover bg-neutral-900 shrink-0 mt-0.5"
                        />
                      ) : (
                        <div className="flex h-14 w-10 rounded-md bg-neutral-900 text-neutral-500 items-center justify-center shrink-0 mt-0.5">
                          <Film className="h-4 w-4" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="text-[13px] sm:text-sm font-bold leading-snug text-neutral-900 dark:text-white break-words group-hover:text-amber-500">
                          {res.title}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                          {res.source === 'imdb' || res.imdbId ? (
                            <span className="bg-[#F5C518] text-neutral-950 font-black px-1.5 py-0.5 rounded text-[9px] tracking-tight shrink-0">
                              IMDb
                            </span>
                          ) : res.source === 'itunes' ? (
                            <span className="bg-sky-500/20 text-sky-500 font-bold px-1.5 py-0.5 rounded text-[9px] shrink-0">
                              iTunes IT
                            </span>
                          ) : res.source === 'wikipedia' ? (
                            <span className="bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 font-semibold px-1.5 py-0.5 rounded text-[9px] shrink-0">
                              Wiki
                            </span>
                          ) : (
                            <span className="bg-amber-500/20 text-amber-500 font-semibold px-1.5 py-0.5 rounded text-[9px] shrink-0">
                              Catalogo
                            </span>
                          )}
                          <span className="font-tabular font-semibold text-neutral-600 dark:text-neutral-300">
                            {res.year}
                          </span>
                          <span className="line-clamp-1">
                            · Regia di {res.director}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-1">
                          {res.genres.join(', ')}{res.durationMinutes ? ` · ${res.durationMinutes}m` : ''}{res.country ? ` · ${res.country}` : ''}
                        </p>
                        {(res.cast || res.plotSummary) && (
                          <p className="text-[10px] text-neutral-400 line-clamp-1 italic">
                            {res.cast ? `Cast: ${res.cast}` : res.plotSummary}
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

              {/* Feedback when data was auto-filled */}
              {autoFilledSource && (
                <div className="mt-2.5 flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-semibold animate-in fade-in">
                  <Check className="h-4 w-4" />
                  <span>Dati e locandina compilati automaticamente da {autoFilledSource}!</span>
                </div>
              )}
            </div>
          )}

          <form id="movie-form" onSubmit={handleSubmit} className="space-y-5">
            {/* Status Segmented Control */}
            <div>
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1.5">
                Stato nel Diario
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'watched', label: 'Film Visto' },
                  { id: 'watchlist', label: 'Watchlist (Da vedere)' },
                  { id: 'watching', label: 'In Visione' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStatus(s.id as MovieStatus)}
                    className={`rounded-xl py-2.5 px-2 text-xs font-semibold transition-all ${
                      status === s.id
                        ? 'text-neutral-950 font-bold shadow-sm'
                        : 'border border-neutral-200 bg-neutral-50 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-400'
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

            {/* Titles & Director */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                  Titolo Film (Italiano) *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="es. Nuovo Cinema Paradiso"
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none focus:ring-2"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                  Regista *
                </label>
                <input
                  type="text"
                  required
                  value={director}
                  onChange={(e) => setDirector(e.target.value)}
                  placeholder="es. Giuseppe Tornatore"
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none focus:ring-2"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                  Titolo Originale
                </label>
                <input
                  type="text"
                  value={originalTitle}
                  onChange={(e) => setOriginalTitle(e.target.value)}
                  placeholder="es. Cinema Paradiso"
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2 text-xs text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                  Anno di Uscita
                </label>
                <input
                  type="number"
                  min={1895}
                  max={2035}
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2 text-xs font-tabular text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                  Durata (Minuti)
                </label>
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2 text-xs font-tabular text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none"
                />
              </div>
            </div>

            {/* Cast, Country & IMDb Rating */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                  Cast Principale (Attori)
                </label>
                <input
                  type="text"
                  value={cast}
                  onChange={(e) => setCast(e.target.value)}
                  placeholder="es. Philippe Noiret, Salvatore Cascio, Marco Leonardi"
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2 text-xs text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                    Paese
                  </label>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="es. Italia"
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 py-2 text-xs text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                    Voto IMDb
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    step="0.1"
                    value={imdbRating}
                    onChange={(e) => setImdbRating(e.target.value)}
                    placeholder="8.5"
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 py-2 text-xs font-tabular text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Trama / Sinossi */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                  Trama / Sinossi Ufficiale (Importata Automaticamente)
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
                    ? 'Recupero e traduzione trama in italiano in corso...'
                    : 'Breve sinossi del film...'
                }
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs leading-relaxed text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none"
              />
            </div>

            {/* Genres multi-select */}
            <div>
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1.5">
                Generi Cinematografici
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1">
                {GENRE_LIST.filter((g) => g !== 'Tutti').map((genre) => {
                  const isSelected = selectedGenres.includes(genre);
                  return (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => toggleGenre(genre)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                        isSelected
                          ? 'text-neutral-950 font-bold shadow-xs'
                          : 'border border-neutral-200 bg-neutral-50 text-neutral-600 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-400'
                      }`}
                      style={
                        isSelected
                          ? { backgroundColor: currentTheme.primaryHex }
                          : undefined
                      }
                    >
                      {genre}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Rating & Vision details (if watched) */}
            {status === 'watched' && (
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-800/40 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  {/* Rating Slider / Stars */}
                  <div>
                    <span className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Valutazione:{' '}
                      <span
                        className="font-tabular text-sm font-black"
                        style={{ color: currentTheme.primaryHex }}
                      >
                        {rating.toFixed(1)} / 5.0
                      </span>
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className="p-1 focus:outline-none hover:scale-110 transition-transform"
                        >
                          <Star
                            className={`h-6 w-6 ${
                              rating >= star
                                ? 'fill-current'
                                : rating >= star - 0.5
                                ? 'fill-current opacity-70'
                                : 'text-neutral-300 dark:text-neutral-700'
                            }`}
                            style={{
                              color:
                                rating >= star - 0.5
                                  ? currentTheme.primaryHex
                                  : undefined,
                            }}
                          />
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setRating(Math.max(0.5, rating - 0.5))}
                        className="ml-2 rounded bg-neutral-200 px-1.5 py-0.5 text-[10px] font-bold text-neutral-700 dark:bg-neutral-700 dark:text-neutral-300"
                      >
                        -0.5
                      </button>
                      <button
                        type="button"
                        onClick={() => setRating(Math.min(5, rating + 0.5))}
                        className="rounded bg-neutral-200 px-1.5 py-0.5 text-[10px] font-bold text-neutral-700 dark:bg-neutral-700 dark:text-neutral-300"
                      >
                        +0.5
                      </button>
                    </div>
                  </div>

                  {/* Watch Date */}
                  <div>
                    <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Data di Visione
                    </label>
                    <input
                      type="date"
                      value={watchDate}
                      onChange={(e) => setWatchDate(e.target.value)}
                      className="rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs font-tabular text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
                    />
                  </div>
                </div>

                {/* Location, Companions, Rewatch count */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-neutral-200 dark:border-neutral-700">
                  <div>
                    <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Luogo / Piattaforma
                    </label>
                    <select
                      value={location}
                      onChange={(e) => setLocation(e.target.value as WatchLocation)}
                      className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
                    >
                      {LOCATION_OPTIONS.filter((l) => l !== 'Tutti').map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      In Compagnia Di
                    </label>
                    <select
                      value={companions}
                      onChange={(e) => setCompanions(e.target.value as MovieCompanion)}
                      className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
                    >
                      <option value="Solo">Solo</option>
                      <option value="In coppia">In coppia</option>
                      <option value="Con amici">Con amici</option>
                      <option value="In famiglia">In famiglia</option>
                      <option value="Cineforum">Cineforum / Club</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Numero Visioni (Rewatch)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={rewatchCount}
                      onChange={(e) => setRewatchCount(Number(e.target.value))}
                      className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-tabular text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Poster: URL, Movie.it Search or Local File Upload */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                  Locandina (Movie.it / IMDb / File Locale)
                </label>
                <button
                  type="button"
                  onClick={handleFetchPosters}
                  disabled={isLoadingPosters || (!title.trim() && !searchQuery.trim())}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-500 hover:text-amber-400 disabled:opacity-40 transition-colors"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>{isLoadingPosters ? 'Cercando...' : 'Recupera da Movie.it / IMDb'}</span>
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="url"
                  value={posterUrl}
                  onChange={(e) => setPosterUrl(e.target.value)}
                  placeholder="https://... oppure clicca 'Recupera da Movie.it'"
                  className="flex-1 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none"
                />
                <label className="flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-100 px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-200 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-300 cursor-pointer shrink-0">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Carica</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Poster options gallery from Movie.it / IMDb */}
              {posterOptions.length > 0 && (
                <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/60 p-2.5 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
                    Scegli la locandina da applicare (Movie.it / IMDb / Wikipedia):
                  </span>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                    {posterOptions
                      .filter((opt) => Boolean(opt.url?.trim()))
                      .map((opt, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setPosterUrl(opt.url)}
                        className={`relative h-20 w-14 shrink-0 rounded-lg overflow-hidden border-2 transition-all ${
                          posterUrl === opt.url
                            ? 'border-amber-500 ring-2 ring-amber-500/30 scale-105'
                            : 'border-neutral-300 dark:border-neutral-700 hover:border-neutral-400 opacity-80 hover:opacity-100'
                        }`}
                        title={opt.label}
                      >
                        <img src={opt.url.trim()} alt="" className="h-full w-full object-cover" />
                        <span className="absolute bottom-0 inset-x-0 bg-black/75 text-[8px] text-white text-center font-bold truncate px-0.5">
                          {opt.source}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {posterUrl.trim() && (
                <div className="mt-2 flex items-center gap-2">
                  <img
                    src={posterUrl.trim()}
                    alt="Anteprima"
                    className="h-14 w-10 object-cover rounded-md ring-1 ring-neutral-300 dark:ring-neutral-700"
                  />
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                    Locandina attiva e collegata
                  </span>
                </div>
              )}
            </div>

            {/* Favorite Quote */}
            <div>
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                Citazione Memorabile (Opzionale)
              </label>
              <input
                type="text"
                value={favoriteQuote}
                onChange={(e) => setFavoriteQuote(e.target.value)}
                placeholder="es. Ora sono diventato Morte, il distruttore di mondi."
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2 text-xs italic font-serif-quote text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none"
              />
            </div>

            {/* Favorite Scene & Scene Video Link */}
            <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-3.5 dark:border-neutral-800 dark:bg-neutral-800/40 space-y-3">
              <div>
                <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                  🎬 Titolo della Scena Iconica o Trailer
                </label>
                <input
                  type="text"
                  value={sceneTitle || favoriteScene}
                  onChange={(e) => {
                    setSceneTitle(e.target.value);
                    setFavoriteScene(e.target.value);
                  }}
                  placeholder="es. La gara di twist al Jack Rabbit Slim's / Il test Trinity"
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                    Link Video Scena o Trailer (YouTube / IMDb / Video Clip)
                  </label>
                  <a
                    href={getImdbTrailerGalleryUrl(imdbId, title)}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-500 hover:underline"
                  >
                    <span>Cerca Trailer su IMDb</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <input
                  type="url"
                  value={sceneClipUrl}
                  onChange={(e) => setSceneClipUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... o video da IMDb"
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none"
                />
                <span className="text-[10px] text-neutral-400 mt-1 block">
                  Puoi inserire link da YouTube o da IMDb per riprodurre trailer e scene direttamente nella scheda del diario!
                </span>
              </div>
            </div>

            {/* Personal Review */}
            <div>
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                Recensione & Impressioni Personali / Trama
              </label>
              <textarea
                rows={3}
                value={review}
                onChange={(e) => setReview(e.target.value)}
                placeholder="Scrivi le tue impressioni a caldo, analisi della regia o trama del film..."
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs leading-relaxed text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none"
              />
            </div>

            {/* Tags */}
            <div>
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block mb-1.5">
                Tag Personalizzati
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {COMMON_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`rounded-lg px-2 py-0.5 text-[11px] transition-colors ${
                      tags.includes(tag)
                        ? 'text-neutral-950 font-bold'
                        : 'border border-neutral-200 bg-neutral-100 text-neutral-600 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-400'
                    }`}
                    style={
                      tags.includes(tag)
                        ? { backgroundColor: currentTheme.primaryHex }
                        : undefined
                    }
                  >
                    +{tag}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  placeholder="Aggiungi tag personalizzato..."
                  className="flex-1 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs text-neutral-900 dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-100"
                />
                <button
                  type="button"
                  onClick={handleAddCustomTag}
                  className="rounded-xl bg-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-300 dark:bg-neutral-700 dark:text-neutral-200"
                >
                  Aggiungi
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Sticky Bottom Actions Bar (optimized for mobile thumb zone) */}
        <div className="sticky bottom-0 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md px-4 sm:px-6 py-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-neutral-300 px-4 py-2.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800 transition-colors"
          >
            Annulla
          </button>
          <button
            form="movie-form"
            type="submit"
            className="rounded-xl px-6 py-2.5 text-xs font-bold text-neutral-950 active:scale-95 transition-all shadow-md"
            style={{ backgroundColor: currentTheme.primaryHex }}
          >
            {initialMovie ? 'Salva Modifiche' : 'Salva nel Diario'}
          </button>
        </div>
      </div>
    </div>
  );
};
