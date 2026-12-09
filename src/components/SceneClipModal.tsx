import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Film,
  ExternalLink,
  Tv,
  Music,
  Play,
  Pause,
  Search,
  Loader2,
  AlertTriangle,
  RefreshCw,
  Disc3,
  Volume2,
} from 'lucide-react';
import { Movie } from '../types/movie';
import { TVSeries } from '../types/series';
import {
  extractYouTubeId,
  getEmbeddableSceneUrl,
  getYouTubeWatchUrl,
  isDirectVideoUrl,
  checkYouTubeEmbeddable,
  getImdbTrailerGalleryUrl,
} from '../utils/sceneHelper';
import {
  SoundtrackTrack,
  searchSoundtracks,
  getSpotifySearchUrl,
  getYouTubeMusicSearchUrl,
} from '../services/soundtrackService';
import { getColorTheme } from '../data/colorThemes';

export type PlayableItem =
  | Movie
  | TVSeries
  | {
      title: string;
      originalTitle?: string;
      year?: number;
      yearStart?: number;
      director?: string;
      creator?: string;
      sceneClipUrl?: string;
      sceneTitle?: string;
      favoriteScene?: string;
      favoriteQuote?: string;
      genres?: string[];
      imdbId?: string;
    };

export type ScenePlayerTab = 'video' | 'soundtrack';

interface SceneClipModalProps {
  movie: PlayableItem | null;
  isOpen: boolean;
  onClose: () => void;
  themeId?: string;
  initialTab?: ScenePlayerTab;
}

function formatSeconds(sec: number): string {
  if (!isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const SceneClipModal: React.FC<SceneClipModalProps> = ({
  movie,
  isOpen,
  onClose,
  themeId = 'amber',
  initialTab = 'video',
}) => {
  const [activeTab, setActiveTab] = useState<ScenePlayerTab>(initialTab);
  const [useNocookie, setUseNocookie] = useState(false);
  const [isCheckingVideo, setIsCheckingVideo] = useState(false);
  const [videoCheck, setVideoCheck] = useState<{
    ok: boolean;
    title?: string;
    authorName?: string;
    thumbnailUrl?: string;
  } | null>(null);

  // Soundtrack states
  const [tracks, setTracks] = useState<SoundtrackTrack[]>([]);
  const [isLoadingTracks, setIsLoadingTracks] = useState(false);
  const [tracksLoadedForKey, setTracksLoadedForKey] = useState<string | null>(null);
  const [activeTrackIndex, setActiveTrackIndex] = useState(0);
  const [customQuery, setCustomQuery] = useState('');
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(30);
  const [shouldAutoPlayNext, setShouldAutoPlayNext] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const isSeries = Boolean(movie && 'creator' in movie);
  const itemKey = movie ? `${isSeries ? 'tv' : 'mv'}:${movie.title}:${movie.sceneClipUrl || ''}` : null;

  // Reset modal state on open / item change
  useEffect(() => {
    if (!isOpen || !movie) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setIsPlayingAudio(false);
      return;
    }

    setActiveTab(initialTab);
    setUseNocookie(false);
    setVideoCheck(null);
    setCustomQuery('');
    setActiveTrackIndex(0);
    setAudioCurrentTime(0);
    setIsPlayingAudio(false);
    setShouldAutoPlayNext(false);
  }, [isOpen, itemKey, initialTab]);

  // Verify YouTube video embeddability via oEmbed to avoid showing Error 153 broken embeds
  useEffect(() => {
    if (!isOpen || !movie) return;
    const ytId = extractYouTubeId(movie.sceneClipUrl);
    if (!ytId) {
      setVideoCheck(null);
      setIsCheckingVideo(false);
      return;
    }

    let cancelled = false;
    setIsCheckingVideo(true);
    checkYouTubeEmbeddable(ytId)
      .then((res) => {
        if (!cancelled) {
          setVideoCheck(res);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsCheckingVideo(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, movie?.sceneClipUrl]);

  // Load soundtracks when entering soundtrack tab
  useEffect(() => {
    if (!isOpen || !movie || activeTab !== 'soundtrack') return;
    if (tracksLoadedForKey === itemKey && tracks.length > 0) return;

    let cancelled = false;
    setIsLoadingTracks(true);
    setTracks([]);
    setActiveTrackIndex(0);

    searchSoundtracks({
      title: movie.title,
      originalTitle: movie.originalTitle,
      isSeries,
    })
      .then((found) => {
        if (!cancelled) {
          setTracks(found);
          setTracksLoadedForKey(itemKey);
          setActiveTrackIndex(0);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTracks([]);
          setTracksLoadedForKey(itemKey);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingTracks(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, activeTab, itemKey]);

  // Pause audio when leaving soundtrack tab
  useEffect(() => {
    if (activeTab !== 'soundtrack' && audioRef.current) {
      audioRef.current.pause();
      setIsPlayingAudio(false);
    }
  }, [activeTab]);

  // Auto-play newly selected track when triggered by click
  useEffect(() => {
    if (!shouldAutoPlayNext || !audioRef.current) return;
    setShouldAutoPlayNext(false);
    const playPromise = audioRef.current.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => setIsPlayingAudio(false));
    }
  }, [activeTrackIndex, tracks, shouldAutoPlayNext]);

  if (!isOpen || !movie) return null;

  const currentTheme = getColorTheme(themeId as any);
  const ytId = extractYouTubeId(movie.sceneClipUrl);
  const embedUrl = getEmbeddableSceneUrl(
    movie.sceneClipUrl,
    movie.title,
    movie.sceneTitle || movie.favoriteScene,
    { useNocookie, autoplay: false }
  );
  const isDirect = isDirectVideoUrl(movie.sceneClipUrl);
  const youtubeWatchUrl = getYouTubeWatchUrl(movie.sceneClipUrl, movie.title);
  const imdbTrailersUrl = getImdbTrailerGalleryUrl(movie.imdbId, movie.title);

  const displayTitle =
    movie.sceneTitle || movie.favoriteScene || `Scena memorabile / Trailer di ${movie.title}`;
  const yearText = 'year' in movie ? movie.year : 'yearStart' in movie ? movie.yearStart : '';
  const authorText =
    'director' in movie
      ? `Regia di ${movie.director}`
      : 'creator' in movie
      ? `Ideata da ${movie.creator}`
      : '';

  const activeTrack = tracks[activeTrackIndex] || null;
  const spotifyUrl = getSpotifySearchUrl(movie.originalTitle || movie.title, isSeries);
  const ytMusicUrl = getYouTubeMusicSearchUrl(movie.title, isSeries);

  const handleTogglePlayAudio = () => {
    const el = audioRef.current;
    if (!el || !activeTrack?.previewUrl) return;
    if (isPlayingAudio) {
      el.pause();
    } else {
      el.play().catch(() => setIsPlayingAudio(false));
    }
  };

  const handleSelectTrack = (idx: number) => {
    if (idx === activeTrackIndex) {
      handleTogglePlayAudio();
      return;
    }
    setAudioCurrentTime(0);
    setActiveTrackIndex(idx);
    setShouldAutoPlayNext(true);
  };

  const handleCustomSoundtrackSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = customQuery.trim();
    if (!q || isLoadingTracks) return;
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlayingAudio(false);
    setIsLoadingTracks(true);
    try {
      const found = await searchSoundtracks({
        title: movie.title,
        originalTitle: movie.originalTitle,
        isSeries,
        customQuery: q,
      });
      setTracks(found);
      setActiveTrackIndex(0);
      setAudioCurrentTime(0);
    } finally {
      setIsLoadingTracks(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[92vh] overflow-hidden rounded-2xl sm:rounded-3xl border border-neutral-800 bg-neutral-950 text-white shadow-2xl transition-all flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header bar */}
        <div className="flex items-center justify-between p-4 border-b border-neutral-800/80 bg-neutral-900/60 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0 pr-3">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-lg shrink-0"
              style={{
                backgroundColor: `${currentTheme.primaryHex}25`,
                color: currentTheme.primaryHex,
              }}
            >
              {activeTab === 'soundtrack' ? (
                <Music className="h-4 w-4" />
              ) : isSeries ? (
                <Tv className="h-4 w-4" />
              ) : (
                <Film className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block truncate">
                {activeTab === 'soundtrack'
                  ? isSeries
                    ? 'Sigla & Sound Track'
                    : 'Sound Track Originale'
                  : isSeries
                  ? 'Trailer & Clip Serie TV'
                  : 'Scena Iconica'}{' '}
                · {movie.title} {yearText ? `(${yearText})` : ''}
              </span>
              <h3 className="text-sm sm:text-base font-bold text-white truncate">
                {activeTab === 'soundtrack'
                  ? activeTrack?.trackName || `Musiche di ${movie.title}`
                  : displayTitle}
              </h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-800 text-neutral-300 hover:bg-neutral-700 hover:text-white transition-colors shrink-0"
            aria-label="Chiudi player"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher Tabs: Video vs Soundtrack */}
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-neutral-800/80 bg-neutral-900/40 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('video')}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
              activeTab === 'video'
                ? 'text-neutral-950 shadow-sm'
                : 'bg-neutral-800/80 text-neutral-300 hover:bg-neutral-800'
            }`}
            style={activeTab === 'video' ? { backgroundColor: currentTheme.primaryHex } : undefined}
          >
            {isSeries ? <Tv className="h-3.5 w-3.5" /> : <Film className="h-3.5 w-3.5" />}
            <span>Video / Scena</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('soundtrack')}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
              activeTab === 'soundtrack'
                ? 'text-neutral-950 shadow-sm'
                : 'bg-neutral-800/80 text-neutral-300 hover:bg-neutral-800'
            }`}
            style={
              activeTab === 'soundtrack' ? { backgroundColor: currentTheme.primaryHex } : undefined
            }
          >
            <Music className="h-3.5 w-3.5" />
            <span>{isSeries ? 'Sigla & Sound Track' : 'Sound Track'}</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="overflow-y-auto flex-1">
          {activeTab === 'video' ? (
            <>
              {/* Video Player Area */}
              <div className="relative aspect-video w-full bg-black">
                {embedUrl?.trim() ? (
                  isDirect ? (
                    <video
                      src={embedUrl.trim()}
                      controls
                      autoPlay
                      className="h-full w-full object-contain"
                    />
                  ) : ytId && isCheckingVideo ? (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-neutral-400">
                      <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
                      <span className="text-xs font-medium">Verifica compatibilità player YouTube...</span>
                    </div>
                  ) : ytId && videoCheck && !videoCheck.ok ? (
                    <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center bg-neutral-950">
                      <AlertTriangle className="h-10 w-10 text-amber-500 mb-2" />
                      <p className="text-sm font-bold text-white">
                        Riproduzione incorporata limitata dal proprietario del video
                      </p>
                      <p className="text-xs text-neutral-400 mt-1 max-w-md">
                        Per evitare l'errore YouTube 153, puoi aprire direttamente questo video su YouTube oppure guardare i trailer ufficiali su IMDb.
                      </p>
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                        <a
                          href={youtubeWatchUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-md transition-colors"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>Apri su YouTube</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                        <a
                          href={imdbTrailersUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5C518] text-black font-extrabold text-xs shadow-md"
                        >
                          <span>IMDb Trailer</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  ) : (
                    <iframe
                      key={`${embedUrl}-${useNocookie}`}
                      src={embedUrl.trim()}
                      title={`Scena o Trailer di ${movie.title}`}
                      referrerPolicy="strict-origin-when-cross-origin"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                  )
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-neutral-400">
                    <Film className="h-12 w-12 text-neutral-600 mb-2" />
                    <p className="text-sm font-semibold text-neutral-300">
                      Nessun video incorporabile configurato
                    </p>
                    <p className="text-xs text-neutral-500 mt-1 max-w-sm">
                      Puoi guardare i trailer ufficiali su IMDb o cercarlo direttamente su YouTube.
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                      <a
                        href={youtubeWatchUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-md"
                      >
                        <span>Cerca su YouTube</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <a
                        href={imdbTrailersUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5C518] text-black font-extrabold text-xs shadow-md"
                      >
                        <span>Apri Trailer su IMDb.com</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* YouTube Error 153 Quick Escape Bar */}
              {ytId && (
                <div className="px-4 py-2.5 bg-neutral-900/95 border-t border-neutral-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-neutral-400 font-medium">
                    Errore 153 o video bloccato nel riquadro?
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setUseNocookie((prev) => !prev)}
                      className="inline-flex items-center gap-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 px-2.5 py-1 text-neutral-200 font-semibold transition-colors"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>{useNocookie ? 'Usa YouTube Standard' : 'Modalità Nocookie'}</span>
                    </button>
                    <a
                      href={youtubeWatchUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1 rounded-lg bg-red-600/90 hover:bg-red-600 px-2.5 py-1 text-white font-bold transition-colors"
                    >
                      <span>Apri su YouTube</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* SOUNDTRACK & TV THEME PLAYER TAB */
            <div className="p-4 sm:p-5 space-y-4">
              {activeTrack?.previewUrl?.trim() && (
                <audio
                  ref={audioRef}
                  src={activeTrack.previewUrl.trim()}
                  onPlay={() => setIsPlayingAudio(true)}
                  onPause={() => setIsPlayingAudio(false)}
                  onEnded={() => {
                    setIsPlayingAudio(false);
                    setAudioCurrentTime(0);
                  }}
                  onLoadedMetadata={(e) => {
                    const dur = e.currentTarget.duration;
                    if (isFinite(dur) && dur > 0) setAudioDuration(dur);
                  }}
                  onTimeUpdate={(e) => {
                    setAudioCurrentTime(e.currentTarget.currentTime);
                  }}
                />
              )}

              {/* Custom Search Bar */}
              <form onSubmit={handleCustomSoundtrackSearch} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-500" />
                  <input
                    type="text"
                    value={customQuery}
                    onChange={(e) => setCustomQuery(e.target.value)}
                    placeholder="Cerca altro brano, sigla o compositore..."
                    className="w-full rounded-xl border border-neutral-800 bg-neutral-900 py-2 pl-9 pr-3 text-xs text-white placeholder-neutral-500 focus:border-amber-500/60 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLoadingTracks || !customQuery.trim()}
                  className="rounded-xl px-3.5 py-2 text-xs font-bold text-neutral-950 disabled:opacity-50 shrink-0"
                  style={{ backgroundColor: currentTheme.primaryHex }}
                >
                  Cerca
                </button>
              </form>

              {isLoadingTracks ? (
                <div className="flex flex-col items-center justify-center py-12 text-neutral-400 gap-2">
                  <Loader2 className="h-7 w-7 animate-spin text-amber-500" />
                  <p className="text-xs font-medium">
                    Ricerca {isSeries ? 'sigla e colonna sonora' : 'colonna sonora'} in corso...
                  </p>
                </div>
              ) : activeTrack ? (
                <>
                  {/* Main Audio Player Card */}
                  <div className="rounded-2xl border border-neutral-800 bg-gradient-to-br from-neutral-900 to-neutral-950 p-4 flex flex-col sm:flex-row items-center gap-4">
                    {/* Album Artwork */}
                    <div className="relative h-24 w-24 sm:h-28 sm:w-28 rounded-xl overflow-hidden bg-neutral-800 shrink-0 shadow-lg ring-1 ring-white/10">
                      {activeTrack.artworkUrl?.trim() ? (
                        <img
                          src={activeTrack.artworkUrl.trim()}
                          alt={activeTrack.collectionName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-neutral-500">
                          <Disc3 className="h-10 w-10" />
                        </div>
                      )}
                    </div>

                    {/* Track Meta & Scrubbing Controls */}
                    <div className="flex-1 min-w-0 w-full text-center sm:text-left">
                      <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-amber-400">
                        <Volume2 className="h-3 w-3" />
                        <span>Anteprima Audio Ufficiale (30s)</span>
                      </span>
                      <h4 className="text-base sm:text-lg font-extrabold text-white truncate mt-0.5">
                        {activeTrack.trackName}
                      </h4>
                      <p className="text-xs font-semibold text-neutral-300 truncate">
                        {activeTrack.artistName}
                      </p>
                      <p className="text-[11px] text-neutral-500 truncate">
                        {activeTrack.collectionName}
                      </p>

                      {/* Play Button + Progress Range */}
                      <div className="mt-3 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={handleTogglePlayAudio}
                          className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-950 shadow-md shrink-0 active:scale-95 transition-transform"
                          style={{ backgroundColor: currentTheme.primaryHex }}
                          aria-label={isPlayingAudio ? 'Metti in pausa' : 'Riproduci brano'}
                        >
                          {isPlayingAudio ? (
                            <Pause className="h-4 w-4 fill-current" />
                          ) : (
                            <Play className="h-4 w-4 fill-current ml-0.5" />
                          )}
                        </button>

                        <div className="flex-1 flex flex-col gap-1">
                          <input
                            type="range"
                            min={0}
                            max={audioDuration || 30}
                            step={0.1}
                            value={audioCurrentTime}
                            onChange={(e) => {
                              const next = Number(e.target.value);
                              setAudioCurrentTime(next);
                              if (audioRef.current) {
                                audioRef.current.currentTime = next;
                              }
                            }}
                            className="w-full accent-amber-500 cursor-pointer h-1.5"
                          />
                          <div className="flex justify-between text-[10px] font-tabular text-neutral-400">
                            <span>{formatSeconds(audioCurrentTime)}</span>
                            <span>{formatSeconds(audioDuration)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Track List */}
                  {tracks.length > 1 && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
                        Altre tracce disponibili ({tracks.length})
                      </span>
                      <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                        {tracks.map((track, idx) => {
                          const isSelected = idx === activeTrackIndex;
                          return (
                            <button
                              key={track.trackId}
                              type="button"
                              onClick={() => handleSelectTrack(idx)}
                              className={`w-full flex items-center gap-3 rounded-xl border p-2 text-left transition-colors ${
                                isSelected
                                  ? 'border-amber-500/50 bg-amber-500/10'
                                  : 'border-neutral-800/80 bg-neutral-900/60 hover:bg-neutral-900'
                              }`}
                            >
                              {track.artworkUrl?.trim() ? (
                                <img
                                  src={track.artworkUrl.trim()}
                                  alt=""
                                  className="h-9 w-9 rounded-lg object-cover shrink-0 bg-neutral-800"
                                />
                              ) : (
                                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-neutral-800 text-neutral-500 shrink-0">
                                  <Music className="h-4 w-4" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold text-white truncate">
                                  {track.trackName}
                                </p>
                                <p className="text-[11px] text-neutral-400 truncate">
                                  {track.artistName} · {track.collectionName}
                                </p>
                              </div>
                              <div
                                className="flex h-7 w-7 items-center justify-center rounded-lg shrink-0"
                                style={{
                                  backgroundColor: isSelected
                                    ? currentTheme.primaryHex
                                    : 'rgba(255,255,255,0.08)',
                                  color: isSelected ? '#000' : '#fff',
                                }}
                              >
                                {isSelected && isPlayingAudio ? (
                                  <Pause className="h-3 w-3 fill-current" />
                                ) : (
                                  <Play className="h-3 w-3 fill-current ml-0.5" />
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-2xl border border-neutral-800 bg-neutral-900/50 p-6 text-center">
                  <Music className="h-9 w-9 text-neutral-500 mx-auto mb-2" />
                  <p className="text-sm font-bold text-neutral-200">
                    Nessuna anteprima audio trovata automaticamente
                  </p>
                  <p className="text-xs text-neutral-400 mt-1">
                    Prova a cercare con il nome del compositore qui sopra oppure apri il brano completo su Spotify o YouTube Music.
                  </p>
                </div>
              )}

              {/* External Streaming Platforms */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-800/80">
                <span className="text-[11px] text-neutral-500">
                  Ascolta la colonna sonora completa su:
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={spotifyUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1DB954] px-3 py-1.5 text-xs font-extrabold text-black hover:opacity-90 transition-opacity"
                  >
                    <span>Spotify</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={ytMusicUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-500 transition-colors"
                  >
                    <span>YouTube Music</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer info & scene notes */}
        <div className="p-4 bg-neutral-900/90 border-t border-neutral-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shrink-0">
          <div className="text-neutral-300 min-w-0">
            {movie.favoriteQuote && (
              <p className="italic text-neutral-300 font-serif-quote line-clamp-2">
                “{movie.favoriteQuote}”
              </p>
            )}
            <span className="text-[11px] text-neutral-500 mt-1 block">
              {authorText} {movie.genres ? `· ${movie.genres.join(', ')}` : ''}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
            <a
              href={imdbTrailersUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5C518] text-black hover:opacity-90 font-extrabold text-xs shrink-0 transition-opacity shadow-sm"
              title="Guarda tutti i trailer e clip ufficiali su IMDb"
            >
              <span>IMDb Trailer</span>
              <ExternalLink className="h-3 w-3" />
            </a>

            {movie.sceneClipUrl && (
              <a
                href={movie.sceneClipUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold shrink-0 transition-colors"
              >
                <span>Sorgente</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
