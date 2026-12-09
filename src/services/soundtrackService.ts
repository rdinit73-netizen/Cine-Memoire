import { normalizeItalian } from './movieSearch';

export interface SoundtrackTrack {
  trackId: string;
  trackName: string;
  artistName: string;
  collectionName: string;
  previewUrl: string;
  artworkUrl: string;
  trackViewUrl?: string;
  durationMillis?: number;
}

/**
 * Curated composer / iconic theme hints (strictly non-AI) to ensure accurate
 * soundtrack & TV theme song matches on iTunes Search API.
 */
const SOUNDTRACK_HINTS: Record<string, string> = {
  // Movies
  oppenheimer: 'Oppenheimer Ludwig Goransson',
  'nuovo cinema paradiso': 'Nuovo Cinema Paradiso Ennio Morricone',
  'blade runner 2049': 'Blade Runner 2049 Hans Zimmer',
  parasite: 'Parasite Jung Jaeil',
  gisaengchung: 'Parasite Jung Jaeil',
  'la la land': 'La La Land Justin Hurwitz',
  'la citta incantata': 'Spirited Away Joe Hisaishi',
  'spirited away': 'Spirited Away Joe Hisaishi',
  'dune parte due': 'Dune Part Two Hans Zimmer',
  'dune part two': 'Dune Part Two Hans Zimmer',
  'il padrino': 'The Godfather Love Theme Nino Rota',
  'the godfather': 'The Godfather Love Theme Nino Rota',
  'pulp fiction': 'Pulp Fiction Misirlou Dick Dale',
  '2001 odissea nello spazio': 'Also Sprach Zarathustra 2001',
  '2001 a space odyssey': 'Also Sprach Zarathustra 2001',
  interstellar: 'Interstellar Cornfield Chase Hans Zimmer',
  'la grande bellezza': 'La Grande Bellezza soundtrack',
  'fight club': 'Where Is My Mind Pixies',
  'c era una volta il west': 'Once Upon a Time in the West Ennio Morricone',
  'once upon a time in the west': 'Once Upon a Time in the West Ennio Morricone',
  inception: 'Inception Time Hans Zimmer',
  'blade runner': 'Blade Runner Vangelis',
  'il buono il brutto il cattivo': 'The Good the Bad and the Ugly Ennio Morricone',
  'la vita e bella': 'La Vita e Bella Nicola Piovani',
  'taxi driver': 'Taxi Driver Bernard Herrmann',
  '8 1 2': '8 1/2 Nino Rota',
  '8 e mezzo': '8 1/2 Nino Rota',
  whiplash: 'Whiplash Caravan Justin Hurwitz',
  'il cavaliere oscuro': 'The Dark Knight Hans Zimmer',
  'the dark knight': 'The Dark Knight Hans Zimmer',
  'apocalypse now': 'The End The Doors',
  'il gladiatore': 'Gladiator Now We Are Free Hans Zimmer',
  gladiator: 'Gladiator Now We Are Free Hans Zimmer',
  titanic: 'My Heart Will Go On James Horner',
  matrix: 'The Matrix Don Davis Clubbed to Death',
  'c era una volta in america': 'Once Upon a Time in America Ennio Morricone',
  'ladri di biciclette': 'Ladri di biciclette Alessandro Cicognini',
  amarcord: 'Amarcord Nino Rota',
  shining: 'The Shining Wendy Carlos',
  'forrest gump': 'Forrest Gump Alan Silvestri',
  'bastardi senza gloria': 'Inglourious Basterds Ennio Morricone',
  'django unchained': 'Django Unchained Luis Bacalov',
  'il favoloso mondo di amelie': 'Amelie Yann Tiersen',
  'the truman show': 'Truman Sleeps Philip Glass',
  suspiria: 'Suspiria Goblin',
  'profondo rosso': 'Profondo Rosso Goblin',
  challengers: 'Challengers Trent Reznor Atticus Ross',
  'povere creature': 'Poor Things Jerskin Fendrix',

  // TV Series (Sigle & Colonne Sonore)
  'breaking bad reazioni collaterali': 'Breaking Bad Main Title Theme Dave Porter',
  'breaking bad': 'Breaking Bad Main Title Theme Dave Porter',
  'scissione severance': 'Severance Theodore Shapiro',
  severance: 'Severance Theodore Shapiro',
  boris: 'Gli occhi del cuore Elio e le Storie Tese',
  'the bear': 'Strange Currencies R.E.M.',
  'stranger things': 'Stranger Things Kyle Dixon Michael Stein',
  succession: 'Succession Main Title Theme Nicholas Britell',
  'gomorra la serie': 'Doomed To Live Mokadelic',
  gomorra: 'Doomed To Live Mokadelic',
  'better call saul': 'Better Call Saul Little Barrie',
  dark: 'Goodbye Apparat Dark',
  'peaky blinders': 'Red Right Hand Nick Cave',
  'il trono di spade game of thrones': 'Game of Thrones Ramin Djawadi',
  'game of thrones': 'Game of Thrones Ramin Djawadi',
  'twin peaks': 'Twin Peaks Theme Angelo Badalamenti',
  'the last of us': 'The Last of Us Gustavo Santaolalla',
  'house of the dragon': 'House of the Dragon Ramin Djawadi',
  'the white lotus': 'The White Lotus Cristobal Tapia de Veer',
  chernobyl: 'Chernobyl Hildur Gudnadottir',
  'true detective': 'Far From Any Road The Handsome Family',
  narcos: 'Tuyo Rodrigo Amarante',
  mad: 'Mad Men A Beautiful Mine',
  'mr robot': 'Mr Robot Mac Quayle',
};

const soundtrackCache = new Map<string, SoundtrackTrack[]>();

async function queryItunesSongs(term: string, limit: number = 12): Promise<any[]> {
  const url = `https://itunes.apple.com/search?${new URLSearchParams({
    term,
    media: 'music',
    entity: 'song',
    limit: String(limit),
    country: 'it',
  }).toString()}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(url, { mode: 'cors', signal: controller.signal });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.results) ? data.results : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function searchSoundtracks(params: {
  title: string;
  originalTitle?: string;
  isSeries?: boolean;
  customQuery?: string;
}): Promise<SoundtrackTrack[]> {
  const cleanTitle = params.title.trim();
  const cleanOrig = params.originalTitle?.trim();
  const baseTitle = cleanOrig || cleanTitle;

  if (params.customQuery && params.customQuery.trim()) {
    const q = params.customQuery.trim();
    const raw = await queryItunesSongs(q, 12);
    return raw
      .filter((r) => Boolean(r?.previewUrl && r?.trackName))
      .slice(0, 8)
      .map(mapItunesTrack);
  }

  const cacheKey = `${params.isSeries ? 'tv' : 'mv'}:${normalizeItalian(baseTitle)}`;
  if (soundtrackCache.has(cacheKey)) {
    return soundtrackCache.get(cacheKey)!;
  }

  const normLoc = normalizeItalian(cleanTitle).replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim();
  const normOrig = cleanOrig
    ? normalizeItalian(cleanOrig).replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim()
    : '';

  const hintQuery =
    SOUNDTRACK_HINTS[normOrig] ||
    SOUNDTRACK_HINTS[normLoc] ||
    (normOrig.includes(' ') ? SOUNDTRACK_HINTS[normOrig.split(' ')[0]] : undefined);

  const searchTerms: string[] = [];
  if (hintQuery) {
    searchTerms.push(hintQuery);
  } else if (params.isSeries) {
    searchTerms.push(`${baseTitle} main title theme`);
    searchTerms.push(`${baseTitle} television soundtrack`);
  } else {
    searchTerms.push(`${baseTitle} original motion picture soundtrack`);
    searchTerms.push(`${baseTitle} soundtrack theme`);
  }

  const allRaw: any[] = [];
  for (const term of searchTerms) {
    const list = await queryItunesSongs(term, 10);
    allRaw.push(...list);
    if (hintQuery && list.filter((x) => x?.previewUrl).length >= 3) break;
  }

  // Deduplicate & score tracks so unrelated pop hits are filtered out
  const targetTokens = Array.from(
    new Set(
      `${normLoc} ${normOrig}`
        .split(' ')
        .filter((w) => w.length >= 3 && !['the', 'and', 'una', 'del', 'della', 'serie'].includes(w))
    )
  );

  const seenIds = new Set<string>();
  const scored: { track: SoundtrackTrack; score: number }[] = [];

  for (const r of allRaw) {
    if (!r?.previewUrl || !r?.trackName) continue;
    const tid = String(r.trackId || `${r.trackName}-${r.artistName}`);
    if (seenIds.has(tid)) continue;
    seenIds.add(tid);

    const hay = normalizeItalian(`${r.trackName} ${r.artistName || ''} ${r.collectionName || ''}`);
    let score = 0;

    if (hintQuery) {
      score += 5;
      for (const ht of normalizeItalian(hintQuery).split(' ')) {
        if (ht.length >= 3 && hay.includes(ht)) score += 4;
      }
    } else {
      let matchedTokens = 0;
      for (const tok of targetTokens) {
        if (hay.includes(tok)) matchedTokens++;
      }
      if (targetTokens.length > 0 && matchedTokens === 0) {
        continue; // reject totally unrelated songs
      }
      score += matchedTokens * 8;
      if (hay.includes('soundtrack') || hay.includes('motion picture') || hay.includes('score')) score += 6;
      if (hay.includes('main title') || hay.includes('theme')) score += 6;
      // Penalize unrelated kid shows unless series title actually mentions masha
      if (!normOrig.includes('masha') && hay.includes('masha')) score -= 30;
    }

    if (score < 0) continue;
    scored.push({ track: mapItunesTrack(r), score });
  }

  scored.sort((a, b) => b.score - a.score);
  const tracks = scored.slice(0, 8).map((s) => s.track);
  if (tracks.length > 0) {
    soundtrackCache.set(cacheKey, tracks);
  }
  return tracks;
}

function mapItunesTrack(r: any): SoundtrackTrack {
  const rawArt = String(r.artworkUrl100 || r.artworkUrl60 || '');
  const highResArt = rawArt.replace(/100x100bb|60x60bb/, '300x300bb');
  return {
    trackId: String(r.trackId || `${r.trackName}-${r.artistName}`),
    trackName: String(r.trackName || 'Traccia Colonna Sonora'),
    artistName: String(r.artistName || 'Artista sconosciuto'),
    collectionName: String(r.collectionName || 'Colonna Sonora'),
    previewUrl: String(r.previewUrl),
    artworkUrl: highResArt,
    trackViewUrl: r.trackViewUrl ? String(r.trackViewUrl) : undefined,
    durationMillis: typeof r.trackTimeMillis === 'number' ? r.trackTimeMillis : undefined,
  };
}

export function getSpotifySearchUrl(title: string, isSeries?: boolean): string {
  const q = isSeries ? `${title} soundtrack theme` : `${title} soundtrack`;
  return `https://open.spotify.com/search/${encodeURIComponent(q)}`;
}

export function getYouTubeMusicSearchUrl(title: string, isSeries?: boolean): string {
  const q = isSeries ? `${title} sigla colonna sonora` : `${title} colonna sonora soundtrack`;
  return `https://music.youtube.com/search?q=${encodeURIComponent(q)}`;
}
