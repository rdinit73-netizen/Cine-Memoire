/**
 * Helper utility to normalize, verify, and embed scene clips & trailers
 * while preventing YouTube Error 153 (missing Referer/origin, deprecated search embeds, blocked IDs).
 */

export function extractYouTubeId(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?(?:[^&]*&)*v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
    /youtube(?:-nocookie)?\.com\/embed\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m && m[1]) return m[1];
  }
  return null;
}

export function getYouTubeWatchUrl(videoIdOrUrl?: string | null, fallbackTitle?: string): string {
  const id = extractYouTubeId(videoIdOrUrl);
  if (id) {
    return `https://www.youtube.com/watch?v=${id}`;
  }
  if (videoIdOrUrl && /^https?:\/\//i.test(videoIdOrUrl.trim()) && videoIdOrUrl.includes('youtube')) {
    return videoIdOrUrl.trim();
  }
  const q = fallbackTitle ? `${fallbackTitle} trailer ufficiale` : 'cinema trailer';
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}

export function buildYouTubeEmbedUrl(
  videoId: string,
  options?: { useNocookie?: boolean; autoplay?: boolean }
): string {
  const host = options?.useNocookie ? 'https://www.youtube-nocookie.com' : 'https://www.youtube.com';
  const params = new URLSearchParams({
    rel: '0',
    playsinline: '1',
    modestbranding: '1',
    enablejsapi: '1',
  });
  if (options?.autoplay) {
    params.set('autoplay', '1');
  }
  if (typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null') {
    params.set('origin', window.location.origin);
  }
  return `${host}/embed/${videoId}?${params.toString()}`;
}

export function isImdbHtmlPageUrl(url?: string | null): boolean {
  if (!url) return false;
  const lower = url.toLowerCase();
  return lower.includes('imdb.com/') && !lower.includes('imdb.com/videoembed/');
}

export function getEmbeddableSceneUrl(
  url?: string,
  _movieTitle?: string,
  _sceneDesc?: string,
  options?: { useNocookie?: boolean; autoplay?: boolean }
): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  // 1. IMDb Video Embed ONLY if vi... ID exists (never embed plain videogallery HTML pages)
  const imdbViMatch = trimmed.match(/(?:imdb\.com\/video\/(?:embed\/|imdb\/)?|imdb\.com\/videoembed\/|^)(vi\d+)/i);
  if (imdbViMatch && imdbViMatch[1]) {
    return `https://www.imdb.com/videoembed/${imdbViMatch[1]}`;
  }
  if (isImdbHtmlPageUrl(trimmed)) {
    return null;
  }

  // 2. YouTube (watch, shorts, youtu.be, embed, nocookie) -> normalized config preventing Error 153
  const ytId = extractYouTubeId(trimmed);
  if (ytId) {
    return buildYouTubeEmbedUrl(ytId, options);
  }

  // 3. Vimeo URL
  const vimeoMatch = trimmed.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch && vimeoMatch[1]) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}${options?.autoplay ? '?autoplay=1' : ''}`;
  }

  // 4. Direct MP4 or WebM video
  if (isDirectVideoUrl(trimmed)) {
    return trimmed;
  }

  return null;
}

export function isDirectVideoUrl(url?: string): boolean {
  if (!url) return false;
  const lower = url.toLowerCase().split('?')[0];
  return (
    lower.endsWith('.mp4') ||
    lower.endsWith('.webm') ||
    lower.endsWith('.mov') ||
    lower.endsWith('.ogg') ||
    lower.endsWith('.m4v')
  );
}

/**
 * Verifies via YouTube oEmbed whether a video ID exists and allows embedding.
 * Returns ok=true with title/thumbnail, or ok=false if 404/401/403 (broken or embed blocked).
 */
export async function checkYouTubeEmbeddable(
  videoId: string
): Promise<{ ok: boolean; title?: string; authorName?: string; thumbnailUrl?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`,
      { mode: 'cors', signal: controller.signal }
    );
    if (!res.ok) {
      return { ok: false };
    }
    const data = await res.json();
    return {
      ok: true,
      title: data?.title,
      authorName: data?.author_name,
      thumbnailUrl: data?.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    };
  } catch {
    // If oEmbed fails only due to transient network error, assume embeddable to avoid blocking valid links offline
    return { ok: true, thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Heals legacy broken or mismatched YouTube clip URLs saved in localStorage from earlier app versions.
 */
export const LEGACY_CLIP_URL_REPAIRS: Record<string, string> = {
  uG3_4wE4hA4: 'https://www.youtube.com/watch?v=uYPbbksJxIg', // Oppenheimer
  g93nzqF2p2k: 'https://www.youtube.com/watch?v=JMyVSD6OvO8', // Nuovo Cinema Paradiso
  dZOaI_Rko24: 'https://www.youtube.com/watch?v=gCcx85zbxz4', // Blade Runner 2049
  '5xH0hh1x49w': 'https://www.youtube.com/watch?v=5xH0HfJHsaY', // Parasite
  cwlhA9o6YHg: 'https://www.youtube.com/watch?v=0pdqf4P9MB8', // La La Land
  zH0jW06_p6k: 'https://www.youtube.com/watch?v=ByXuk9QqQkk',
  'zH0jW06-p6k': 'https://www.youtube.com/watch?v=ByXuk9QqQkk', // Spirited Away
  qtrHH1BDlzk: 'https://www.youtube.com/watch?v=oR_e9y-bka0', // 2001 A Space Odyssey
  sY1S34973zA: 'https://www.youtube.com/watch?v=UaVTIH8mujA', // Il Padrino
  '5-mZfZjPjBw': 'https://www.youtube.com/watch?v=cJ8O-Y2CXk8', // La grande bellezza
  '11eBZd7zdbs': 'https://www.youtube.com/watch?v=qtRKdVHc-cE', // Fight Club
  n9u_e7E2_pY: 'https://www.youtube.com/watch?v=YoHD9XEInc0', // Inception
  NoAzpa1x7jU: 'https://www.youtube.com/watch?v=qoEyZoOTtss', // Blade Runner
  aJCSNIIKEWQ: 'https://www.youtube.com/watch?v=IFNUGzCOQoI', // Il buono il brutto il cattivo
  'B_mS7lP1-4k': 'https://www.youtube.com/watch?v=8CTjcVr9Iao', // La vita è bella
  '4e9CkhBb18E': 'https://www.youtube.com/watch?v=T5IligQP7Fo', // Taxi Driver
  t8i_pW_v85U: 'https://www.youtube.com/watch?v=yruJBocWfn4', // 8½
  k42Z395Q0_A: 'https://www.youtube.com/watch?v=6nsC9hZAFwo', // Boris
  'i5U-w1yL4r0': 'https://www.youtube.com/watch?v=gBmkI4jlaIo', // The Bear
  Jm3U3R9rF8I: 'https://www.youtube.com/watch?v=FsMnW43n3AI', // Gomorra
  d_2e7XGkM1c: 'https://www.youtube.com/watch?v=HN4oydykJFc', // Better Call Saul
};

export function repairLegacyClipUrl(url?: string): string | undefined {
  if (!url) return url;
  const id = extractYouTubeId(url);
  if (id && LEGACY_CLIP_URL_REPAIRS[id]) {
    return LEGACY_CLIP_URL_REPAIRS[id];
  }
  return url;
}

/**
 * Returns direct link to IMDb title page
 */
export function getImdbTitleUrl(imdbId?: string, movieTitle?: string): string {
  if (imdbId) {
    return `https://www.imdb.com/title/${imdbId}/`;
  }
  if (movieTitle) {
    return `https://www.imdb.com/find/?q=${encodeURIComponent(movieTitle)}&s=tt`;
  }
  return 'https://www.imdb.com';
}

/**
 * Returns direct link to IMDb video gallery (trailers & scenes)
 */
export function getImdbTrailerGalleryUrl(imdbId?: string, movieTitle?: string): string {
  if (imdbId) {
    return `https://www.imdb.com/title/${imdbId}/videogallery/`;
  }
  if (movieTitle) {
    return `https://www.imdb.com/find/?q=${encodeURIComponent(movieTitle)}&s=tt`;
  }
  return 'https://www.imdb.com';
}
