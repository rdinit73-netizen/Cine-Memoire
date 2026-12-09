import { QuickMovieCatalogItem, WatchLocation } from '../types/movie';
import { SeriesEpisode } from '../types/series';
import { POPULAR_CINEMA_CATALOG } from '../data/defaultMovies';
import {
  isProbablyItalian,
  translateManyToItalian,
  translateToItalian,
} from './translation';
import { fetchWikipediaSeriesEpisodesIT } from './wikipediaEpisodes';

export interface MovieSearchResult {
  title: string;
  originalTitle?: string;
  director: string;
  cast?: string;
  country?: string;
  year: number;
  durationMinutes: number;
  genres: string[];
  posterUrl: string;
  plotSummary?: string;
  synopsis?: string;
  imdbRating?: number;
  favoriteQuote?: string;
  favoriteScene?: string;
  sceneClipUrl?: string;
  sceneTitle?: string;
  imdbId?: string;
  imdbUrl?: string;
  source: 'catalogo' | 'wikipedia' | 'imdb' | 'itunes';
}

/**
 * Normalizes Italian strings by removing accents, apostrophes, and punctuation
 * for fuzzy search (e.g. "c'era una volta" -> "c era una volta", "citta" -> "città")
 */
export function normalizeItalian(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function mapGenreToItalian(rawGenre: string): string {
  const g = rawGenre.toLowerCase();
  if (g.includes('sci-fi') || g.includes('science') || g.includes('fantascienza')) return 'Fantascienza';
  if (g.includes('drama') || g.includes('dramm')) return 'Drammatico';
  if (g.includes('comedy') || g.includes('commed')) return 'Commedia';
  if (g.includes('thriller') || g.includes('suspense')) return 'Thriller';
  if (g.includes('crime') || g.includes('poliz') || g.includes('giallo')) return 'Crime';
  if (g.includes('action') || g.includes('azion')) return 'Azione';
  if (g.includes('adventure') || g.includes('avventur')) return 'Avventura';
  if (g.includes('animat') || g.includes('anime') || g.includes('animaz')) return 'Animazione';
  if (g.includes('horror')) return 'Horror';
  if (g.includes('romanc') || g.includes('romantic')) return 'Romantico';
  if (g.includes('biograph') || g.includes('biograf')) return 'Biografico';
  if (g.includes('histor') || g.includes('storic')) return 'Storico';
  if (g.includes('music') || g.includes('musical')) return 'Musicale';
  if (g.includes('doc')) return 'Documentario';
  if (g.includes('western')) return 'Western';
  if (g.includes('mystery') || g.includes('mistero')) return 'Mistero';
  if (g.includes('fantasy') || g.includes('fantast')) return 'Fantasy';
  if (g.includes('war') || g.includes('guerra')) return 'Guerra';
  return rawGenre.trim() || 'Drammatico';
}

function mapNetworkToLocation(networkName?: string): WatchLocation {
  const n = (networkName || '').toLowerCase();
  if (n.includes('netflix')) return 'Netflix';
  if (n.includes('disney')) return 'Disney+';
  if (n.includes('amazon') || n.includes('prime')) return 'Prime Video';
  if (n.includes('apple')) return 'Apple TV+';
  if (n.includes('mubi')) return 'MUBI';
  if (n.includes('hbo') || n.includes('sky') || n.includes('now')) return 'TV';
  if (n) return 'TV';
  return 'Netflix';
}

function mapCountryToItalian(country?: string): string | undefined {
  if (!country) return undefined;
  const c = country.trim();
  if (!c) return undefined;
  const lower = c.toLowerCase();
  const map: Record<string, string> = {
    'united states': 'USA',
    'united states of america': 'USA',
    'usa': 'USA',
    'us': 'USA',
    'united kingdom': 'Regno Unito',
    'uk': 'Regno Unito',
    'great britain': 'Regno Unito',
    'italy': 'Italia',
    'italia': 'Italia',
    'ita': 'Italia',
    'france': 'Francia',
    'germany': 'Germania',
    'spain': 'Spagna',
    'japan': 'Giappone',
    'south korea': 'Corea del Sud',
    'korea, republic of': 'Corea del Sud',
    'canada': 'Canada',
    'australia': 'Australia',
    'ireland': 'Irlanda',
    'sweden': 'Svezia',
    'denmark': 'Danimarca',
    'norway': 'Norvegia',
    'belgium': 'Belgio',
    'netherlands': 'Paesi Bassi',
    'mexico': 'Messico',
    'brazil': 'Brasile',
    'argentina': 'Argentina',
    'india': 'India',
    'china': 'Cina',
    'new zealand': 'Nuova Zelanda',
  };
  return map[lower] || c;
}

function isSyntheticCastNote(text?: string | null): boolean {
  if (!text) return false;
  const t = text.trim().toLowerCase();
  return (
    t.startsWith('cast imdb:') ||
    t.startsWith('cast principale imdb:') ||
    t.startsWith('scheda, trailer e scene recuperati da imdb') ||
    t.startsWith('serie tv recuperata da imdb')
  );
}

function detectCountryFromItalianText(text: string): string | undefined {
  const lower = text.toLowerCase();
  const countries: [string, string][] = [
    ['statunitense', 'USA'],
    ['italiano', 'Italia'],
    ['italiana', 'Italia'],
    ['britannico', 'Regno Unito'],
    ['inglese', 'Regno Unito'],
    ['francese', 'Francia'],
    ['tedesco', 'Germania'],
    ['tedesca', 'Germania'],
    ['giapponese', 'Giappone'],
    ['sudcoreano', 'Corea del Sud'],
    ['spagnolo', 'Spagna'],
    ['canadese', 'Canada'],
    ['australiano', 'Australia'],
  ];
  for (const [kw, label] of countries) {
    if (lower.includes(kw)) return label;
  }
  return undefined;
}

/**
 * Searches the local Italian cinema catalog with fuzzy matching
 */
export function searchLocalCatalog(query: string): MovieSearchResult[] {
  const normQuery = normalizeItalian(query);
  if (!normQuery) return [];

  return POPULAR_CINEMA_CATALOG.filter((item) => {
    const normTitle = normalizeItalian(item.title);
    const normOrig = normalizeItalian(item.originalTitle);
    const normDirector = normalizeItalian(item.director);
    const normCast = normalizeItalian(item.cast || '');
    return (
      normTitle.includes(normQuery) ||
      normOrig.includes(normQuery) ||
      normDirector.includes(normQuery) ||
      normCast.includes(normQuery)
    );
  }).map((item: QuickMovieCatalogItem) => ({
    title: item.title,
    originalTitle: item.originalTitle,
    director: item.director,
    cast: item.cast,
    country: item.country,
    year: item.year,
    durationMinutes: item.durationMinutes,
    genres: item.genres,
    posterUrl: item.posterUrl,
    synopsis: item.synopsis,
    plotSummary: item.synopsis,
    imdbRating: item.imdbRating,
    favoriteQuote: item.favoriteQuote,
    favoriteScene: item.favoriteScene,
    sceneClipUrl: item.sceneClipUrl,
    sceneTitle: item.sceneTitle,
    imdbId: item.imdbId,
    imdbUrl: item.imdbUrl || (item.imdbId ? `https://www.imdb.com/title/${item.imdbId}/` : undefined),
    source: 'catalogo' as const,
  }));
}

/**
 * Searches Apple iTunes Store IT (country=it) for rich Italian movie data:
 * Italian localized title, director, exact runtime, Italian plot synopsis, country & HD artwork.
 */
export async function searchItunesMoviesIT(query: string): Promise<MovieSearchResult[]> {
  try {
    const clean = query.trim();
    if (clean.length < 2) return [];
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(clean)}&country=it&entity=movie&limit=5`;
    const res = await fetch(url, { mode: 'cors', signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return [];

    const data = await res.json();
    const items = data?.results || [];
    return items
      .filter((item: any) => item.trackName && item.artistName)
      .map((item: any) => {
        const year = item.releaseDate ? parseInt(String(item.releaseDate).slice(0, 4), 10) : new Date().getFullYear();
        const duration = item.trackTimeMillis ? Math.max(40, Math.round(item.trackTimeMillis / 60000)) : 120;
        const poster = item.artworkUrl100
          ? String(item.artworkUrl100).replace('100x100bb', '800x800bb')
          : '';
        const genre = item.primaryGenreName ? mapGenreToItalian(item.primaryGenreName) : 'Drammatico';
        const synopsis = item.longDescription || item.shortDescription || '';

        return {
          title: item.trackName,
          originalTitle: item.trackCensoredName || item.trackName,
          director: item.artistName,
          country: item.country === 'ITA' ? 'Italia' : item.country || undefined,
          year: isNaN(year) ? new Date().getFullYear() : year,
          durationMinutes: duration,
          genres: [genre],
          posterUrl: poster,
          synopsis: synopsis || undefined,
          plotSummary: synopsis ? synopsis.slice(0, 260) + (synopsis.length > 260 ? '...' : '') : undefined,
          source: 'itunes' as const,
        };
      });
  } catch {
    return [];
  }
}

/**
 * Searches Wikipedia in Italian (it.wikipedia.org) to automatically fetch
 * film metadata (director, cast, country, year, duration, synopsis, poster image)
 */
export async function searchWikipediaFilm(query: string): Promise<MovieSearchResult[]> {
  try {
    const cleanQuery = query.trim();
    if (!cleanQuery) return [];

    const searchUrl = `https://it.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      cleanQuery + ' film'
    )}&format=json&origin=*&utf8=1&srlimit=5`;

    const searchRes = await fetch(searchUrl, { mode: 'cors' });
    if (!searchRes.ok) return [];

    const searchData = await searchRes.json();
    const searchResults = searchData?.query?.search || [];
    if (searchResults.length === 0) return [];

    const results: MovieSearchResult[] = [];

    for (const item of searchResults.slice(0, 3)) {
      const pageTitle = item.title;
      try {
        const summaryUrl = `https://it.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
          pageTitle
        )}`;
        const summaryRes = await fetch(summaryUrl, { mode: 'cors' });
        if (!summaryRes.ok) continue;

        const summary = await summaryRes.json();
        const extract = summary.extract || '';
        const description = summary.description || '';

        const isFilm =
          description.toLowerCase().includes('film') ||
          extract.toLowerCase().includes('film del') ||
          extract.toLowerCase().includes('diretto da') ||
          extract.toLowerCase().includes('regia di') ||
          pageTitle.includes('(film');

        if (!isFilm && results.length > 0) continue;

        const yearMatch =
          extract.match(/\b(19\d{2}|20\d{2})\b/) ||
          description.match(/\b(19\d{2}|20\d{2})\b/) ||
          pageTitle.match(/\b(19\d{2}|20\d{2})\b/);
        const year = yearMatch ? parseInt(yearMatch[1], 10) : new Date().getFullYear();

        let director = 'Regista Sconosciuto';
        const directorMatch = extract.match(
          /(?:diretto da|regia di|scritto e diretto da)\s+([A-ZÀ-ÖØ-ö][a-zà-öø-ÿ']+(?:\s+[A-ZÀ-ÖØ-ö][a-zà-öø-ÿ'\-]+){1,3})/
        );
        if (directorMatch && directorMatch[1]) {
          director = directorMatch[1].trim();
        }

        // Extract cast if mentioned in lead extract ("con Nome Cognome, Nome Cognome")
        let cast: string | undefined;
        const castMatch = extract.match(
          /(?:interpretato da|con protagonisti|con)\s+([A-ZÀ-ÖØ-ö][^.;()]{6,120})/
        );
        if (castMatch && castMatch[1]) {
          cast = castMatch[1]
            .replace(/\s+e\s+/g, ', ')
            .split(',')
            .map((s: string) => s.trim())
            .filter((s: string) => s.length > 2 && /^[A-ZÀ-Ö]/.test(s))
            .slice(0, 4)
            .join(', ');
          if (!cast) cast = undefined;
        }

        const country = detectCountryFromItalianText(extract + ' ' + description);

        const cleanTitle = pageTitle
          .replace(/\s*\(film.*?\)\s*/i, '')
          .replace(/\s*\(opera teatrale.*?\)\s*/i, '')
          .trim();

        const detectedGenres: string[] = [];
        const genresMap: [string, string][] = [
          ['fantascienza', 'Fantascienza'],
          ['drammatico', 'Drammatico'],
          ['commedia', 'Commedia'],
          ['thriller', 'Thriller'],
          ['noir', 'Noir'],
          ['animazione', 'Animazione'],
          ['azione', 'Azione'],
          ['avventura', 'Avventura'],
          ['western', 'Western'],
          ['horror', 'Horror'],
          ['biografico', 'Biografico'],
          ['storico', 'Storico'],
          ['musicale', 'Musicale'],
          ['documentario', 'Documentario'],
          ['poliziesco', 'Crime'],
          ['romantico', 'Romantico'],
        ];

        const textForGenres = (extract + ' ' + description).toLowerCase();
        for (const [kw, g] of genresMap) {
          if (textForGenres.includes(kw) && !detectedGenres.includes(g)) {
            detectedGenres.push(g);
          }
        }
        if (detectedGenres.length === 0) detectedGenres.push('Drammatico');

        const durationMatch = extract.match(/(\d{2,3})\s*(?:minuti|min)/i);
        const duration = durationMatch ? parseInt(durationMatch[1], 10) : 115;

        const posterUrl =
          summary.originalimage?.source ||
          summary.thumbnail?.source ||
          'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=80';

        results.push({
          title: cleanTitle,
          originalTitle: cleanTitle,
          director,
          cast,
          country,
          year,
          durationMinutes: duration,
          genres: detectedGenres,
          posterUrl,
          synopsis: extract,
          plotSummary: extract.slice(0, 320) + (extract.length > 320 ? '...' : ''),
          source: 'wikipedia' as const,
        });
      } catch (err) {
        console.warn('Error fetching Wikipedia page summary:', err);
      }
    }

    return results;
  } catch (e) {
    console.warn('Wikipedia search error:', e);
    return [];
  }
}

/**
 * Searches IMDb (imdb.com) directly via the official suggestion endpoint
 * to retrieve verified movie title, year, cast, IMDb ID (tt...), official poster,
 * and direct links to IMDb trailers and scenes.
 */
export async function searchImdbFilm(query: string): Promise<MovieSearchResult[]> {
  try {
    const cleanQuery = query.trim().toLowerCase();
    if (!cleanQuery || cleanQuery.length < 2) return [];

    const url = `https://v3.sg.media-imdb.com/suggestion/x/${encodeURIComponent(cleanQuery)}.json`;
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) return [];

    const data = await res.json();
    const items = data?.d || [];

    return items
      .filter((item: any) => item.qid === 'movie' || item.q === 'feature' || item.q === 'TV movie')
      .slice(0, 5)
      .map((item: any) => {
        const imdbId = item.id;
        const posterUrl = item.i?.imageUrl || '';
        const castOrDirector = item.s || 'Cast IMDb';
        const year = item.y || new Date().getFullYear();
        const title = item.l;

        return {
          title,
          originalTitle: title,
          director: castOrDirector,
          cast: castOrDirector,
          year,
          durationMinutes: 120,
          genres: ['Drammatico'],
          posterUrl,
          imdbId,
          imdbUrl: `https://www.imdb.com/title/${imdbId}/`,
          sceneClipUrl: `https://www.imdb.com/title/${imdbId}/videogallery/`,
          sceneTitle: `Trailer & Clip Ufficiali su IMDb (${title})`,
          plotSummary: `Cast principale IMDb: ${castOrDirector}.`,
          source: 'imdb' as const,
        };
      });
  } catch (err) {
    console.warn('IMDb search failed:', err);
    return [];
  }
}

/**
 * Unified movie search:
 * Combines instant local catalog matches + live iTunes IT + Wikipedia IT + IMDb.com
 * and cross-enriches missing fields across sources.
 */
export async function searchMoviesUnified(query: string): Promise<MovieSearchResult[]> {
  const localMatches = searchLocalCatalog(query);

  try {
    const [itunesMatches, wikiMatches, imdbMatches] = await Promise.all([
      searchItunesMoviesIT(query),
      searchWikipediaFilm(query),
      searchImdbFilm(query),
    ]);

    const combined: MovieSearchResult[] = localMatches.map((m) => ({ ...m }));

    const mergeOrPush = (incoming: MovieSearchResult) => {
      const existing = combined.find((c) => {
        if (c.imdbId && incoming.imdbId && c.imdbId === incoming.imdbId) return true;
        const yearsCompatible =
          !c.year || !incoming.year || Math.abs(c.year - incoming.year) <= 2;
        if (!yearsCompatible) return false;
        return (
          normalizeItalian(c.title) === normalizeItalian(incoming.title) ||
          (c.originalTitle && normalizeItalian(c.originalTitle) === normalizeItalian(incoming.title)) ||
          (incoming.originalTitle && normalizeItalian(c.title) === normalizeItalian(incoming.originalTitle))
        );
      });

      if (existing) {
        if (!existing.imdbId && incoming.imdbId) {
          existing.imdbId = incoming.imdbId;
          existing.imdbUrl = incoming.imdbUrl;
        }
        if (!existing.sceneClipUrl && incoming.sceneClipUrl) {
          existing.sceneClipUrl = incoming.sceneClipUrl;
          existing.sceneTitle = incoming.sceneTitle;
        }
        if (!existing.cast && incoming.cast) existing.cast = incoming.cast;
        if (!existing.country && incoming.country) existing.country = incoming.country;
        if (!existing.synopsis && incoming.synopsis) existing.synopsis = incoming.synopsis;
        if ((!existing.director || existing.director === 'Regista Sconosciuto') && incoming.director && incoming.director !== 'Regista Sconosciuto') {
          existing.director = incoming.director;
        }
        if (existing.durationMinutes === 115 || existing.durationMinutes === 120) {
          if (incoming.durationMinutes && incoming.durationMinutes !== 120 && incoming.durationMinutes !== 115) {
            existing.durationMinutes = incoming.durationMinutes;
          }
        }
        if (!existing.posterUrl && incoming.posterUrl) existing.posterUrl = incoming.posterUrl;
      } else {
        combined.push({ ...incoming });
      }
    };

    // Priority order for rich metadata: iTunes IT -> Wikipedia IT -> IMDb
    itunesMatches.forEach(mergeOrPush);
    wikiMatches.forEach(mergeOrPush);
    imdbMatches.forEach(mergeOrPush);

    // Ensure non-Italian real movie synopses are translated into Italian
    const toTranslateIdx: number[] = [];
    const textsToTranslate: string[] = [];
    combined.forEach((item, idx) => {
      const candidate =
        item.synopsis && !isSyntheticCastNote(item.synopsis)
          ? item.synopsis
          : item.plotSummary && !isSyntheticCastNote(item.plotSummary)
          ? item.plotSummary
          : undefined;
      if (candidate && !isProbablyItalian(candidate)) {
        toTranslateIdx.push(idx);
        textsToTranslate.push(candidate);
      }
    });
    if (textsToTranslate.length > 0) {
      const translated = await translateManyToItalian(textsToTranslate);
      toTranslateIdx.forEach((origIdx, i) => {
        const itText = translated[i];
        if (itText) {
          combined[origIdx].synopsis = itText;
          combined[origIdx].plotSummary = itText.slice(0, 260) + (itText.length > 260 ? '...' : '');
        }
      });
    }

    return combined;
  } catch {
    return localMatches;
  }
}

/**
 * Fetches & translates an Italian movie synopsis and missing metadata on-demand
 * when a search result is selected in the preview form before saving.
 */
export async function enrichMoviePreviewIT(
  title: string,
  originalTitle?: string,
  year?: number,
  existingSynopsis?: string
): Promise<{
  synopsis?: string;
  director?: string;
  cast?: string;
  country?: string;
  posterUrl?: string;
  durationMinutes?: number;
}> {
  try {
    let bestSynopsis =
      existingSynopsis && !isSyntheticCastNote(existingSynopsis)
        ? existingSynopsis.trim()
        : undefined;
    let director: string | undefined;
    let cast: string | undefined;
    let country: string | undefined;
    let posterUrl: string | undefined;
    let durationMinutes: number | undefined;

    if (bestSynopsis) {
      if (!isProbablyItalian(bestSynopsis)) {
        bestSynopsis = await translateToItalian(bestSynopsis);
      }
      return { synopsis: bestSynopsis };
    }

    // 1. Try Wikipedia IT directly by title / originalTitle
    const queries = Array.from(new Set([title.trim(), originalTitle?.trim()].filter(Boolean) as string[]));
    for (const q of queries) {
      const wikiList = await searchWikipediaFilm(q);
      const matched =
        wikiList.find((w) => !year || Math.abs(w.year - year) <= 2) ||
        wikiList[0];
      if (matched?.synopsis && !isSyntheticCastNote(matched.synopsis)) {
        bestSynopsis = matched.synopsis;
        if (matched.director && matched.director !== 'Regista Sconosciuto') director = matched.director;
        if (matched.cast) cast = matched.cast;
        if (matched.country) country = matched.country;
        if (matched.posterUrl) posterUrl = matched.posterUrl;
        if (matched.durationMinutes) durationMinutes = matched.durationMinutes;
        break;
      }
    }

    // 2. Fallback: English Wikipedia -> langlinks=it OR translate English summary
    if (!bestSynopsis && queries.length > 0) {
      const lookupQ = originalTitle?.trim() || title.trim();
      const enSearchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        lookupQ + (year ? ` ${year} film` : ' film')
      )}&format=json&origin=*&utf8=1&srlimit=3`;
      const enRes = await fetch(enSearchUrl, { mode: 'cors' });
      if (enRes.ok) {
        const enData = await enRes.json();
        const enPageTitle = enData?.query?.search?.[0]?.title;
        if (enPageTitle) {
          const llRes = await fetch(
            `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
              enPageTitle
            )}&prop=langlinks&lllang=it&format=json&origin=*`,
            { mode: 'cors' }
          );
          let resolvedIt = false;
          if (llRes.ok) {
            const llData = await llRes.json();
            const pages = llData?.query?.pages || {};
            const firstPage = Object.values(pages)[0] as any;
            const itPageTitle = firstPage?.langlinks?.[0]?.['*'];
            if (itPageTitle) {
              const itSumRes = await fetch(
                `https://it.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(itPageTitle)}`,
                { mode: 'cors' }
              );
              if (itSumRes.ok) {
                const itSum = await itSumRes.json();
                if (itSum?.extract) {
                  bestSynopsis = String(itSum.extract).trim();
                  country = country || detectCountryFromItalianText(bestSynopsis + ' ' + (itSum.description || ''));
                  resolvedIt = true;
                }
              }
            }
          }
          if (!resolvedIt) {
            const enSumRes = await fetch(
              `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(enPageTitle)}`,
              { mode: 'cors' }
            );
            if (enSumRes.ok) {
              const enSum = await enSumRes.json();
              if (enSum?.extract) {
                const rawEn = String(enSum.extract).trim();
                bestSynopsis = isProbablyItalian(rawEn) ? rawEn : await translateToItalian(rawEn);
              }
            }
          }
        }
      }
    }

    if (bestSynopsis && !isProbablyItalian(bestSynopsis)) {
      bestSynopsis = await translateToItalian(bestSynopsis);
    }

    return {
      synopsis: bestSynopsis,
      director,
      cast,
      country: mapCountryToItalian(country),
      posterUrl,
      durationMinutes,
    };
  } catch {
    return {};
  }
}

export interface PosterOption {
  url: string;
  source: 'movie.it' | 'imdb' | 'wikipedia' | 'itunes';
  label: string;
}

/**
 * Retrieves multiple poster options from Movie.it, iTunes IT, IMDb, and Wikipedia IT
 * allowing the user to select the best Italian theatrical locandina
 */
export async function searchItalianPosters(query: string): Promise<PosterOption[]> {
  const clean = query.trim();
  if (!clean || clean.length < 2) return [];

  const posters: PosterOption[] = [];

  try {
    const [itunesList, imdbList, wikiList] = await Promise.all([
      searchItunesMoviesIT(clean),
      searchImdbFilm(clean),
      searchWikipediaFilm(clean),
    ]);

    const local = searchLocalCatalog(clean);
    local.forEach((m) => {
      if (m.posterUrl && !posters.some((p) => p.url === m.posterUrl)) {
        posters.push({
          url: m.posterUrl,
          source: 'movie.it',
          label: `Locandina Movie.it / Catalogo IT (${m.title})`,
        });
      }
    });

    itunesList.forEach((m) => {
      if (m.posterUrl && !posters.some((p) => p.url === m.posterUrl)) {
        posters.push({
          url: m.posterUrl,
          source: 'itunes',
          label: `Locandina HD Italia (${m.title})`,
        });
      }
    });

    imdbList.forEach((m) => {
      if (m.posterUrl && !posters.some((p) => p.url === m.posterUrl)) {
        posters.push({
          url: m.posterUrl,
          source: 'imdb',
          label: `Locandina Ufficiale IMDb (${m.year})`,
        });
      }
    });

    wikiList.forEach((w) => {
      if (w.posterUrl && !posters.some((p) => p.url === w.posterUrl)) {
        posters.push({
          url: w.posterUrl,
          source: 'wikipedia',
          label: `Locandina Wikipedia Italia (${w.title})`,
        });
      }
    });
  } catch (e) {
    console.warn('Error fetching Italian posters:', e);
  }

  return posters;
}

export interface SeriesSearchResult {
  title: string;
  originalTitle?: string;
  creator: string;
  cast?: string;
  country?: string;
  yearStart: number;
  yearEnd?: number;
  totalSeasons?: number;
  totalEpisodes?: number;
  episodesInCurrentSeason?: number;
  episodesPerSeason?: number[];
  episodes?: SeriesEpisode[];
  runtimeMinutes?: number;
  genres: string[];
  posterUrl: string;
  platform?: WatchLocation;
  synopsis?: string;
  plotSummary?: string;
  imdbRating?: number;
  favoriteQuote?: string;
  favoriteScene?: string;
  sceneClipUrl?: string;
  sceneTitle?: string;
  imdbId?: string;
  imdbUrl?: string;
  source: 'catalogo' | 'tvmaze' | 'wikipedia' | 'imdb';
}

function mapTvMazeEpisodes(rawEpisodes: any[]): SeriesEpisode[] {
  if (!Array.isArray(rawEpisodes)) return [];
  return rawEpisodes
    .filter((ep: any) => typeof ep?.season === 'number' && typeof ep?.number === 'number' && ep.number > 0)
    .map((ep: any) => ({
      season: Number(ep.season),
      episode: Number(ep.number),
      title: ep.name || `Episodio ${ep.number}`,
      synopsis: ep.summary ? stripHtml(String(ep.summary)) : undefined,
      runtimeMinutes: typeof ep.runtime === 'number' ? ep.runtime : undefined,
      airDate: ep.airdate || undefined,
    }));
}

/**
 * Fetches rich season-by-season episode counts, episode synopses, cast, network, runtime, synopsis and IMDb ID
 * from TVMaze (free open API).
 */
async function searchTvMazeSeries(query: string): Promise<SeriesSearchResult[]> {
  try {
    const clean = query.trim();
    if (clean.length < 2) return [];

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const searchRes = await fetch(
      `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(clean)}`,
      { mode: 'cors', signal: controller.signal }
    );
    clearTimeout(timer);
    if (!searchRes.ok) return [];

    const searchItems = await searchRes.json();
    if (!Array.isArray(searchItems)) return [];

    const topShows = searchItems.slice(0, 4);
    const detailedResults = await Promise.all(
      topShows.map(async (entry: any): Promise<SeriesSearchResult | null> => {
        const show = entry?.show;
        if (!show?.id || !show?.name) return null;

        let seasons: any[] = [];
        let castList: any[] = [];
        let episodeList: any[] = [];
        try {
          const detailRes = await fetch(
            `https://api.tvmaze.com/shows/${show.id}?embed[]=seasons&embed[]=cast&embed[]=episodes`,
            { mode: 'cors' }
          );
          if (detailRes.ok) {
            const detail = await detailRes.json();
            seasons = detail?._embedded?.seasons || [];
            castList = detail?._embedded?.cast || [];
            episodeList = detail?._embedded?.episodes || [];
          }
        } catch {
          // fallback to basic show info
        }

        // Build per-season episode counts (exclude 0/unaired future shells if episodeOrder is null unless only season)
        const validSeasons = seasons.filter((sn: any) => typeof sn.episodeOrder === 'number' && sn.episodeOrder > 0);
        const episodesPerSeason = validSeasons.map((sn: any) => Number(sn.episodeOrder));
        const totalSeasons = episodesPerSeason.length > 0 ? episodesPerSeason.length : (seasons.length || undefined);
        const totalEpisodes = episodesPerSeason.length > 0
          ? episodesPerSeason.reduce((sum, n) => sum + n, 0)
          : undefined;
        const episodesInCurrentSeason = episodesPerSeason[0] || undefined;
        const episodes = mapTvMazeEpisodes(episodeList);

        const cast = castList
          .slice(0, 5)
          .map((c: any) => c?.person?.name)
          .filter(Boolean)
          .join(', ') || undefined;

        const networkName = show.webChannel?.name || show.network?.name;
        const rawCountry = show.network?.country?.name || show.webChannel?.country?.name || undefined;
        const country = mapCountryToItalian(rawCountry);
        const platform = mapNetworkToLocation(networkName);
        const genres = Array.isArray(show.genres) && show.genres.length > 0
          ? show.genres.map(mapGenreToItalian)
          : ['Drammatico'];

        const yearStart = show.premiered
          ? parseInt(String(show.premiered).slice(0, 4), 10)
          : new Date().getFullYear();
        const yearEnd = show.ended ? parseInt(String(show.ended).slice(0, 4), 10) : undefined;
        const imdbId = show.externals?.imdb || undefined;
        const rawSynopsis = show.summary ? stripHtml(show.summary) : undefined;
        const synopsis = rawSynopsis
          ? isProbablyItalian(rawSynopsis)
            ? rawSynopsis
            : await translateToItalian(rawSynopsis)
          : undefined;
        const posterUrl = show.image?.original || show.image?.medium || '';
        const runtimeMinutes = show.averageRuntime || show.runtime || undefined;
        const imdbRating = show.rating?.average ? Number(show.rating.average) : undefined;

        return {
          title: show.name,
          originalTitle: show.name,
          creator: networkName ? `${networkName}${country ? ` (${country})` : ''}` : 'Showrunner / Produzione',
          cast,
          country,
          yearStart: isNaN(yearStart) ? new Date().getFullYear() : yearStart,
          yearEnd: yearEnd && !isNaN(yearEnd) ? yearEnd : undefined,
          totalSeasons,
          totalEpisodes,
          episodesInCurrentSeason,
          episodesPerSeason: episodesPerSeason.length > 0 ? episodesPerSeason : undefined,
          episodes: episodes.length > 0 ? episodes : undefined,
          runtimeMinutes,
          genres,
          posterUrl,
          platform,
          synopsis,
          plotSummary: synopsis ? synopsis.slice(0, 260) + (synopsis.length > 260 ? '...' : '') : undefined,
          imdbRating,
          imdbId,
          imdbUrl: imdbId ? `https://www.imdb.com/title/${imdbId}/` : undefined,
          sceneClipUrl: imdbId ? `https://www.imdb.com/title/${imdbId}/videogallery/` : undefined,
          sceneTitle: imdbId ? `Trailer & Clip Ufficiali su IMDb (${show.name})` : undefined,
          source: 'tvmaze' as const,
        };
      })
    );

    return detailedResults.filter((r): r is SeriesSearchResult => r !== null);
  } catch {
    return [];
  }
}

/**
 * Fetches full episode plots & overall series synopsis on-demand from:
 * 1) Wikipedia Italia ("Episodi di <Serie>", full Italian titles & episode synopses)
 * 2) TVMaze (complete episode index, runtimes, air dates & fallback summaries)
 * 3) Non-AI Italian translation for any foreign-language series/episode synopsis or title.
 */
export async function fetchSeriesEpisodePlots(
  title: string,
  imdbId?: string,
  originalTitle?: string,
  existingEpisodes: SeriesEpisode[] = [],
  existingSynopsis?: string,
  yearStart?: number,
  forceRefresh: boolean = false
): Promise<{ synopsis?: string; episodes: SeriesEpisode[]; episodesPerSeason?: number[]; wikiCount: number; translatedCount: number }> {
  try {
    const cleanVariants = Array.from(
      new Set(
        [originalTitle, title]
          .filter(Boolean)
          .flatMap((t) => {
            const raw = t!.trim();
            const noParens = raw.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
            const beforeDash = noParens.split(/\s+[-–:]\s+/)[0]?.trim();
            const inParens = raw.match(/\(([^)]+)\)/)?.[1]?.trim();
            return [noParens, beforeDash, inParens].filter((v): v is string => Boolean(v && v.length >= 2));
          })
      )
    );
    const normTargets = new Set(cleanVariants.map((v) => normalizeItalian(v)));

    const tvMazePromise = (async () => {
      let showData: any = null;
      if (imdbId) {
        try {
          const lookupRes = await fetch(
            `https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(imdbId)}`,
            { mode: 'cors' }
          );
          if (lookupRes.ok) {
            const found = await lookupRes.json();
            if (found?.id) {
              const detRes = await fetch(
                `https://api.tvmaze.com/shows/${found.id}?embed[]=seasons&embed[]=episodes`,
                { mode: 'cors' }
              );
              if (detRes.ok) showData = await detRes.json();
            }
          }
        } catch {
          // continue to verified title search
        }
      }

      if (!showData && cleanVariants.length > 0) {
        const searchCandidate = cleanVariants[0];
        try {
          const searchRes = await fetch(
            `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(searchCandidate)}`,
            { mode: 'cors' }
          );
          if (searchRes.ok) {
            const list = await searchRes.json();
            if (Array.isArray(list)) {
              let bestShowId: number | null = null;
              let bestScore = -1;
              for (const entry of list) {
                const candidateShow = entry?.show;
                if (!candidateShow?.id || !candidateShow?.name) continue;
                const candName = String(candidateShow.name);
                const normCand = normalizeItalian(candName);
                const premieredYear = candidateShow.premiered
                  ? parseInt(String(candidateShow.premiered).slice(0, 4), 10)
                  : null;
                if (yearStart && premieredYear && Math.abs(premieredYear - yearStart) > 2) {
                  continue;
                }
                const exactNameMatch = normTargets.has(normCand);
                const closePrefix = Array.from(normTargets).some(
                  (nt) => normCand === `${nt} la serie` || normCand.startsWith(`${nt}: `)
                );
                if (!exactNameMatch && !closePrefix) continue;

                let score = exactNameMatch ? 10 : 5;
                if (yearStart && premieredYear && Math.abs(premieredYear - yearStart) <= 1) {
                  score += 10;
                }
                if (score > bestScore) {
                  bestScore = score;
                  bestShowId = Number(candidateShow.id);
                }
              }
              if (bestShowId) {
                const detRes = await fetch(
                  `https://api.tvmaze.com/shows/${bestShowId}?embed[]=seasons&embed[]=episodes`,
                  { mode: 'cors' }
                );
                if (detRes.ok) showData = await detRes.json();
              }
            }
          }
        } catch {
          // ignore
        }
      }
      return showData;
    })();

    const [wikiData, showData] = await Promise.all([
      fetchWikipediaSeriesEpisodesIT(title, originalTitle, yearStart),
      tvMazePromise,
    ]);

    const tvMazeEpisodes = mapTvMazeEpisodes(showData?._embedded?.episodes || []);
    const seasons = (showData?._embedded?.seasons || []).filter(
      (sn: any) => typeof sn.episodeOrder === 'number' && sn.episodeOrder > 0
    );
    const tvMazePerSeason: number[] | undefined =
      seasons.length > 0 ? seasons.map((sn: any) => Number(sn.episodeOrder)) : undefined;

    const mergedMap = new Map<string, SeriesEpisode>();
    const makeKey = (s: number, e: number) => `${s}-${e}`;

    // When forceRefresh is false, preserve existing episodes (filtering out unverified rogue higher seasons if TVMaze knows exact count)
    const maxVerifiedSeasons = Math.max(
      tvMazePerSeason?.length || 0,
      wikiData.episodesPerSeason?.length || 0
    );
    if (!forceRefresh) {
      for (const ep of existingEpisodes) {
        if (maxVerifiedSeasons > 0 && ep.season > maxVerifiedSeasons) continue;
        mergedMap.set(makeKey(ep.season, ep.episode), { ...ep });
      }
    }

    // 2. Layer TVMaze metadata (runtimes, airDates, fallback title & summary)
    for (const tmEp of tvMazeEpisodes) {
      const k = makeKey(tmEp.season, tmEp.episode);
      const prev = mergedMap.get(k);
      if (!prev) {
        mergedMap.set(k, { ...tmEp });
      } else {
        mergedMap.set(k, {
          ...prev,
          title: prev.title || tmEp.title,
          synopsis: prev.synopsis || tmEp.synopsis,
          runtimeMinutes: prev.runtimeMinutes ?? tmEp.runtimeMinutes,
          airDate: prev.airDate || tmEp.airDate,
        });
      }
    }

    // 3. Layer Italian Wikipedia episodes ON TOP (verified Italian titles & plots win)
    let wikiCount = 0;
    for (const wEp of wikiData.episodes) {
      const k = makeKey(wEp.season, wEp.episode);
      const prev = mergedMap.get(k);
      if (wEp.synopsis) wikiCount += 1;
      mergedMap.set(k, {
        ...(prev || { season: wEp.season, episode: wEp.episode }),
        season: wEp.season,
        episode: wEp.episode,
        title: wEp.title || prev?.title || `Episodio ${wEp.episode}`,
        synopsis: wEp.synopsis || prev?.synopsis,
        runtimeMinutes: prev?.runtimeMinutes ?? wEp.runtimeMinutes,
        airDate: prev?.airDate ?? wEp.airDate,
      });
    }

    const mergedEpisodes = Array.from(mergedMap.values()).sort(
      (a, b) => a.season - b.season || a.episode - b.episode
    );

    // 4. Translate any remaining foreign-language episode synopses & titles cleanly into Italian
    const synopsisToTranslateIdx: number[] = [];
    const synopsisTexts: string[] = [];
    const titleToTranslateIdx: number[] = [];
    const titleTexts: string[] = [];

    mergedEpisodes.forEach((ep, idx) => {
      if (ep.synopsis && !isProbablyItalian(ep.synopsis)) {
        synopsisToTranslateIdx.push(idx);
        synopsisTexts.push(ep.synopsis);
      }
      if (
        ep.title &&
        !/^episodio\s+\d+$/i.test(ep.title) &&
        !isProbablyItalian(ep.title) &&
        ep.title.trim().split(/\s+/).length >= 2
      ) {
        titleToTranslateIdx.push(idx);
        titleTexts.push(ep.title);
      }
    });

    let translatedCount = 0;
    if (synopsisTexts.length > 0) {
      const translatedSynopses = await translateManyToItalian(synopsisTexts);
      synopsisToTranslateIdx.forEach((epIdx, i) => {
        const itPlot = translatedSynopses[i];
        if (itPlot && itPlot !== mergedEpisodes[epIdx].synopsis) {
          mergedEpisodes[epIdx].synopsis = itPlot;
          translatedCount += 1;
        }
      });
    }

    if (titleTexts.length > 0) {
      const translatedTitles = await translateManyToItalian(titleTexts);
      titleToTranslateIdx.forEach((epIdx, i) => {
        const itTitle = translatedTitles[i];
        if (itTitle) mergedEpisodes[epIdx].title = itTitle;
      });
    }

    // 5. Ensure main series synopsis is complete and in Italian
    let finalSynopsis =
      wikiData.synopsis ||
      (showData?.summary ? stripHtml(String(showData.summary)) : undefined) ||
      (existingSynopsis && isProbablyItalian(existingSynopsis) ? existingSynopsis : undefined) ||
      existingSynopsis;

    if (!wikiData.synopsis && !showData?.summary && !finalSynopsis && title.trim()) {
      const wikiFallback = await searchWikipediaSeriesIT(title, yearStart);
      if (wikiFallback[0]?.synopsis) finalSynopsis = wikiFallback[0].synopsis;
    }

    if (finalSynopsis && !isProbablyItalian(finalSynopsis)) {
      finalSynopsis = await translateToItalian(finalSynopsis);
    }

    const episodesPerSeason =
      tvMazePerSeason && tvMazePerSeason.length > 0
        ? tvMazePerSeason
        : wikiData.episodesPerSeason;

    return {
      synopsis: finalSynopsis,
      episodes: mergedEpisodes,
      episodesPerSeason,
      wikiCount,
      translatedCount,
    };
  } catch {
    return { episodes: existingEpisodes, wikiCount: 0, translatedCount: 0 };
  }
}

/**
 * Searches Italian Wikipedia for TV Series synopses and localized Italian titles
 * with strict title and optional year matching.
 */
async function searchWikipediaSeriesIT(query: string, expectedYear?: number): Promise<SeriesSearchResult[]> {
  try {
    const clean = query.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
    if (clean.length < 2) return [];
    const normQuery = normalizeItalian(clean);
    const searchUrl = `https://it.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      clean + ' serie televisiva'
    )}&format=json&origin=*&utf8=1&srlimit=5`;
    const res = await fetch(searchUrl, { mode: 'cors' });
    if (!res.ok) return [];
    const data = await res.json();
    const items = data?.query?.search || [];
    const out: SeriesSearchResult[] = [];

    for (const item of items.slice(0, 4)) {
      try {
        const rawPageTitle = String(item.title || '');
        if (/^(?:Episodi d|Personaggi d|Lista d)/i.test(rawPageTitle)) continue;

        const cleanTitle = rawPageTitle
          .replace(/\s*\((?:serie televisiva|miniserie televisiva|sitcom|serie animata|anime).*?\)\s*/gi, '')
          .replace(/\s*\(\d{4}\)\s*/g, '')
          .trim();
        const normTitle = normalizeItalian(cleanTitle);
        if (
          normTitle !== normQuery &&
          normTitle !== `${normQuery} la serie` &&
          !normTitle.includes(normQuery) &&
          !normQuery.includes(normTitle)
        ) {
          continue;
        }

        const sRes = await fetch(
          `https://it.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(rawPageTitle)}`,
          { mode: 'cors' }
        );
        if (!sRes.ok) continue;
        const summary = await sRes.json();
        const extract = summary.extract || '';
        const desc = (summary.description || '').toLowerCase();
        if (!desc.includes('serie') && !desc.includes('miniserie') && !extract.toLowerCase().includes('serie televisiva')) {
          continue;
        }

        const yearMatch = extract.match(/\b(19\d{2}|20\d{2})\b/);
        const detectedYear = yearMatch ? parseInt(yearMatch[1], 10) : undefined;
        if (expectedYear && detectedYear && Math.abs(detectedYear - expectedYear) > 2) continue;

        const creatorMatch = extract.match(/(?:ideata da|creata da|diretta da)\s+([A-ZÀ-Ö][a-zà-ö']+(?:\s+[A-ZÀ-Ö][a-zà-ö'\-]+){1,3})/);

        out.push({
          title: cleanTitle,
          originalTitle: cleanTitle,
          creator: creatorMatch?.[1]?.trim() || 'Wikipedia Italia',
          country: detectCountryFromItalianText(extract + ' ' + desc),
          yearStart: detectedYear || new Date().getFullYear(),
          genres: ['Drammatico'],
          posterUrl: summary.originalimage?.source || summary.thumbnail?.source || '',
          synopsis: extract,
          plotSummary: extract.slice(0, 260) + (extract.length > 260 ? '...' : ''),
          source: 'wikipedia' as const,
        });
      } catch {
        // ignore single page error
      }
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Searches TV Series from local catalog, TVMaze (exact seasons & episodesPerSeason),
 * Wikipedia IT, and IMDb.
 */
export async function searchSeriesUnified(query: string): Promise<SeriesSearchResult[]> {
  const normQuery = normalizeItalian(query);
  if (!normQuery || normQuery.length < 2) return [];

  const { POPULAR_SERIES_CATALOG } = await import('../data/defaultSeries');

  const localMatches: SeriesSearchResult[] = POPULAR_SERIES_CATALOG.filter((s) => {
    return (
      normalizeItalian(s.title).includes(normQuery) ||
      normalizeItalian(s.originalTitle).includes(normQuery) ||
      normalizeItalian(s.creator).includes(normQuery) ||
      normalizeItalian(s.cast || '').includes(normQuery)
    );
  }).map((s) => ({
    title: s.title,
    originalTitle: s.originalTitle,
    creator: s.creator,
    cast: s.cast,
    country: s.country,
    yearStart: s.yearStart,
    yearEnd: s.yearEnd,
    totalSeasons: s.totalSeasons,
    totalEpisodes: s.totalEpisodes,
    episodesInCurrentSeason: s.episodesInCurrentSeason ?? s.episodesPerSeason?.[0],
    episodesPerSeason: s.episodesPerSeason,
    episodes: s.episodes,
    runtimeMinutes: s.runtimeMinutes,
    genres: s.genres,
    posterUrl: s.posterUrl,
    platform: s.platform,
    synopsis: s.synopsis,
    plotSummary: s.synopsis,
    imdbRating: s.imdbRating,
    favoriteQuote: s.favoriteQuote,
    favoriteScene: s.favoriteScene,
    sceneClipUrl: s.sceneClipUrl,
    sceneTitle: s.sceneTitle,
    imdbId: s.imdbId,
    imdbUrl: s.imdbUrl,
    source: 'catalogo' as const,
  }));

  try {
    const [tvMazeMatches, wikiMatches, imdbRes] = await Promise.all([
      searchTvMazeSeries(query.trim()),
      searchWikipediaSeriesIT(query.trim()),
      fetch(`https://v3.sg.media-imdb.com/suggestion/x/${encodeURIComponent(query.trim())}.json`, { mode: 'cors' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ]);

    const imdbSeries: SeriesSearchResult[] = (imdbRes?.d || [])
      .filter((item: any) => item.qid === 'tvSeries' || item.qid === 'tvMiniSeries' || item.q === 'TV series')
      .slice(0, 5)
      .map((item: any) => {
        const imdbId = item.id;
        const posterUrl = item.i?.imageUrl || '';
        const castOrCreator = item.s || 'Cast & Showrunner';
        const yearStart = item.y || new Date().getFullYear();
        const title = item.l;
        return {
          title,
          originalTitle: title,
          creator: castOrCreator,
          cast: castOrCreator,
          yearStart,
          genres: ['Drammatico'],
          posterUrl,
          imdbId,
          imdbUrl: `https://www.imdb.com/title/${imdbId}/`,
          sceneClipUrl: `https://www.imdb.com/title/${imdbId}/videogallery/`,
          sceneTitle: `Trailer & Clip Ufficiali su IMDb (${title})`,
          plotSummary: `Cast IMDb: ${castOrCreator}.`,
          source: 'imdb' as const,
        };
      });

    const combined: SeriesSearchResult[] = localMatches.map((m) => ({ ...m }));

    const mergeSeries = (incoming: SeriesSearchResult) => {
      const existing = combined.find((c) => {
        if (c.imdbId && incoming.imdbId && c.imdbId === incoming.imdbId) return true;
        const yearsCompatible =
          !c.yearStart || !incoming.yearStart || Math.abs(c.yearStart - incoming.yearStart) <= 2;
        if (!yearsCompatible) return false;
        return (
          normalizeItalian(c.title) === normalizeItalian(incoming.title) ||
          (c.originalTitle && normalizeItalian(c.originalTitle) === normalizeItalian(incoming.title)) ||
          (incoming.originalTitle && normalizeItalian(c.title) === normalizeItalian(incoming.originalTitle))
        );
      });
      if (existing) {
        if (!existing.episodesPerSeason && incoming.episodesPerSeason) {
          existing.episodesPerSeason = incoming.episodesPerSeason;
          existing.episodesInCurrentSeason = incoming.episodesPerSeason[0];
        }
        if ((!existing.episodes || existing.episodes.length === 0) && incoming.episodes?.length) {
          existing.episodes = incoming.episodes;
        }
        if (!existing.totalSeasons && incoming.totalSeasons) existing.totalSeasons = incoming.totalSeasons;
        if (!existing.totalEpisodes && incoming.totalEpisodes) existing.totalEpisodes = incoming.totalEpisodes;
        if (!existing.cast && incoming.cast) existing.cast = incoming.cast;
        if (!existing.country && incoming.country) existing.country = incoming.country;
        if (!existing.synopsis && incoming.synopsis) existing.synopsis = incoming.synopsis;
        if (!existing.runtimeMinutes && incoming.runtimeMinutes) existing.runtimeMinutes = incoming.runtimeMinutes;
        if (!existing.imdbRating && incoming.imdbRating) existing.imdbRating = incoming.imdbRating;
        if (!existing.imdbId && incoming.imdbId) {
          existing.imdbId = incoming.imdbId;
          existing.imdbUrl = incoming.imdbUrl;
          existing.sceneClipUrl = existing.sceneClipUrl || incoming.sceneClipUrl;
          existing.sceneTitle = existing.sceneTitle || incoming.sceneTitle;
        }
        if (!existing.posterUrl && incoming.posterUrl) existing.posterUrl = incoming.posterUrl;
      } else {
        combined.push({ ...incoming });
      }
    };

    tvMazeMatches.forEach(mergeSeries);
    wikiMatches.forEach(mergeSeries);
    imdbSeries.forEach(mergeSeries);

    // Ensure every series search result synopsis / preview is translated to Italian
    const toTranslateIdx: number[] = [];
    const textsToTranslate: string[] = [];
    combined.forEach((item, idx) => {
      const candidate =
        item.synopsis && !isSyntheticCastNote(item.synopsis)
          ? item.synopsis
          : item.plotSummary && !isSyntheticCastNote(item.plotSummary)
          ? item.plotSummary
          : undefined;
      if (candidate && !isProbablyItalian(candidate)) {
        toTranslateIdx.push(idx);
        textsToTranslate.push(candidate);
      }
    });
    if (textsToTranslate.length > 0) {
      const translated = await translateManyToItalian(textsToTranslate);
      toTranslateIdx.forEach((origIdx, i) => {
        const itText = translated[i];
        if (itText) {
          combined[origIdx].synopsis = itText;
          combined[origIdx].plotSummary = itText.slice(0, 260) + (itText.length > 260 ? '...' : '');
        }
      });
    }

    return combined;
  } catch (err) {
    console.warn('Series search error:', err);
    return localMatches;
  }
}
