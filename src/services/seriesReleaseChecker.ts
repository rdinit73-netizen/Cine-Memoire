import { SeriesEpisode, SeriesReleaseAlert, TVSeries } from '../types/series';
import { normalizeItalian } from './movieSearch';
import { isProbablyItalian, translateManyToItalian } from './translation';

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

export function formatItalianDate(iso?: string): string | undefined {
  if (!iso) return undefined;
  const parts = iso.trim().split('-');
  if (parts.length !== 3) return iso;
  const year = parseInt(parts[0], 10);
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  const months = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
  if (isNaN(year) || isNaN(monthIdx) || isNaN(day) || monthIdx < 0 || monthIdx > 11) {
    return iso;
  }
  return `${String(day).padStart(2, '0')} ${months[monthIdx]} ${year}`;
}

async function fetchJsonWithTimeout(url: string, timeoutMs: number = 6500): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { mode: 'cors', signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function resolveTvMazeShowWithEpisodes(series: TVSeries): Promise<any | null> {
  let showId: number | null = null;

  if (series.imdbId) {
    const lookup = await fetchJsonWithTimeout(
      `https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(series.imdbId)}`
    );
    if (lookup?.id) showId = Number(lookup.id);
  }

  if (!showId) {
    const cleanVariants = Array.from(
      new Set(
        [series.originalTitle, series.title]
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
    if (cleanVariants.length === 0) return null;

    const normTargets = new Set(cleanVariants.map((v) => normalizeItalian(v)));
    const searchList = await fetchJsonWithTimeout(
      `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(cleanVariants[0])}`
    );
    if (Array.isArray(searchList)) {
      let bestScore = -1;
      for (const entry of searchList) {
        const cand = entry?.show;
        if (!cand?.id || !cand?.name) continue;
        const premieredYear = cand.premiered ? parseInt(String(cand.premiered).slice(0, 4), 10) : null;
        if (series.yearStart && premieredYear && Math.abs(premieredYear - series.yearStart) > 2) continue;
        const normCand = normalizeItalian(String(cand.name));
        const exact = normTargets.has(normCand);
        const closePrefix = Array.from(normTargets).some(
          (nt) => normCand === `${nt} la serie` || normCand.startsWith(`${nt}: `)
        );
        if (!exact && !closePrefix) continue;

        let score = exact ? 10 : 5;
        if (series.yearStart && premieredYear && Math.abs(premieredYear - series.yearStart) <= 1) {
          score += 10;
        }
        if (score > bestScore) {
          bestScore = score;
          showId = Number(cand.id);
        }
      }
    }
  }

  if (!showId) return null;
  return await fetchJsonWithTimeout(
    `https://api.tvmaze.com/shows/${showId}?embed[]=seasons&embed[]=episodes`
  );
}

async function checkSingleSeriesRelease(
  series: TVSeries,
  todayStr: string,
  dismissedMap: Record<string, string>,
  respectDismissed: boolean
): Promise<SeriesReleaseAlert | null> {
  const showData = await resolveTvMazeShowWithEpisodes(series);
  const rawEpisodes: any[] = showData?._embedded?.episodes || [];
  if (!Array.isArray(rawEpisodes) || rawEpisodes.length === 0) return null;

  // Count only aired episodes up to todayStr so future TBA placeholders don't trigger false alerts
  const airedEpisodes = rawEpisodes.filter((ep) => {
    const sNum = Number(ep?.season);
    const eNum = Number(ep?.number);
    if (!(sNum >= 1 && eNum >= 1)) return false;
    const airdate = ep?.airdate ? String(ep.airdate).trim() : '';
    return !airdate || airdate <= todayStr;
  });
  if (airedEpisodes.length === 0) return null;

  const airedCountBySeason = new Map<number, number>();
  let latestEp: any = null;

  for (const ep of airedEpisodes) {
    const sNum = Number(ep.season);
    const eNum = Number(ep.number);
    const prevMax = airedCountBySeason.get(sNum) || 0;
    if (eNum > prevMax) airedCountBySeason.set(sNum, eNum);
    if (
      !latestEp ||
      sNum > Number(latestEp.season) ||
      (sNum === Number(latestEp.season) && eNum > Number(latestEp.number))
    ) {
      latestEp = ep;
    }
  }

  const latestAiredSeason = Math.max(...Array.from(airedCountBySeason.keys()));
  if (!latestAiredSeason || latestAiredSeason < 1) return null;

  const updatedPerSeason: number[] = [];
  for (let sn = 1; sn <= latestAiredSeason; sn++) {
    updatedPerSeason.push(airedCountBySeason.get(sn) || 0);
  }
  const updatedTotalEpisodes = updatedPerSeason.reduce((a, b) => a + b, 0);

  const savedPerSeason =
    series.episodesPerSeason && series.episodesPerSeason.length > 0
      ? series.episodesPerSeason
      : [];
  const savedSeasons = Math.max(
    series.totalSeasons || 0,
    savedPerSeason.length,
    series.currentSeason || 1
  );
  const savedEpisodesCount =
    savedPerSeason.length > 0
      ? savedPerSeason.reduce((a, b) => a + b, 0)
      : series.totalEpisodes || 0;

  const newSeasonsCount = Math.max(0, latestAiredSeason - savedSeasons);

  let newEpisodesCount = 0;
  if (savedPerSeason.length > 0) {
    for (let i = 0; i < latestAiredSeason; i++) {
      const liveCnt = updatedPerSeason[i] || 0;
      const savedCnt = savedPerSeason[i] || 0;
      if (liveCnt > savedCnt) {
        newEpisodesCount += liveCnt - savedCnt;
      }
    }
  } else if (newSeasonsCount > 0) {
    newEpisodesCount = updatedPerSeason
      .slice(savedSeasons)
      .reduce((a, b) => a + b, 0);
  }

  if (newSeasonsCount === 0 && newEpisodesCount === 0) {
    return null;
  }

  const signature = `${latestAiredSeason}:${updatedPerSeason.join(',')}`;
  if (respectDismissed && dismissedMap[series.id] === signature) {
    return null;
  }

  // Collect newly released episodes to store cleanly when user confirms update
  const rawNewEps = airedEpisodes.filter((ep) => {
    const sNum = Number(ep.season);
    const eNum = Number(ep.number);
    if (sNum > savedSeasons) return true;
    if (savedPerSeason.length > 0) {
      const prevCap = savedPerSeason[sNum - 1] || 0;
      return eNum > prevCap;
    }
    return false;
  });

  const newEpisodes: SeriesEpisode[] = rawNewEps.map((ep) => ({
    season: Number(ep.season),
    episode: Number(ep.number),
    title: ep.name ? String(ep.name) : `Episodio ${ep.number}`,
    synopsis: ep.summary ? stripHtml(String(ep.summary)) : undefined,
    runtimeMinutes: typeof ep.runtime === 'number' ? ep.runtime : undefined,
    airDate: ep.airdate ? String(ep.airdate) : undefined,
  }));

  // Non-AI Italian translation for latest episode preview + new episodes (bounded batch)
  let latestEpTitle = latestEp?.name ? String(latestEp.name) : undefined;
  let latestEpSynopsis = latestEp?.summary ? stripHtml(String(latestEp.summary)) : undefined;

  const textsToTranslate: string[] = [];
  const targets: { kind: 'latestTitle' | 'latestSyn' | 'epTitle' | 'epSyn'; idx?: number }[] = [];

  if (
    latestEpTitle &&
    !/^episodio\s+\d+$/i.test(latestEpTitle) &&
    !isProbablyItalian(latestEpTitle) &&
    latestEpTitle.trim().split(/\s+/).length >= 2
  ) {
    textsToTranslate.push(latestEpTitle);
    targets.push({ kind: 'latestTitle' });
  }
  if (latestEpSynopsis && !isProbablyItalian(latestEpSynopsis)) {
    textsToTranslate.push(latestEpSynopsis);
    targets.push({ kind: 'latestSyn' });
  }

  newEpisodes.slice(0, 18).forEach((ep, idx) => {
    if (ep.synopsis && !isProbablyItalian(ep.synopsis)) {
      textsToTranslate.push(ep.synopsis);
      targets.push({ kind: 'epSyn', idx });
    }
    if (
      ep.title &&
      !/^episodio\s+\d+$/i.test(ep.title) &&
      !isProbablyItalian(ep.title) &&
      ep.title.trim().split(/\s+/).length >= 2
    ) {
      textsToTranslate.push(ep.title);
      targets.push({ kind: 'epTitle', idx });
    }
  });

  if (textsToTranslate.length > 0) {
    const translated = await translateManyToItalian(textsToTranslate);
    targets.forEach((t, i) => {
      const val = translated[i];
      if (!val) return;
      if (t.kind === 'latestTitle') latestEpTitle = val;
      else if (t.kind === 'latestSyn') latestEpSynopsis = val;
      else if (t.kind === 'epSyn' && t.idx !== undefined) newEpisodes[t.idx].synopsis = val;
      else if (t.kind === 'epTitle' && t.idx !== undefined) newEpisodes[t.idx].title = val;
    });
  }

  return {
    seriesId: series.id,
    seriesTitle: series.title,
    posterUrl: series.posterUrl,
    platform: series.platform,
    currentStatus: series.status,
    currentSeason: series.currentSeason || 1,
    currentEpisode: series.currentEpisode || 1,
    savedSeasons,
    savedEpisodesCount,
    latestAiredSeason,
    updatedPerSeason,
    updatedTotalSeasons: latestAiredSeason,
    updatedTotalEpisodes,
    newSeasonsCount,
    newEpisodesCount,
    latestEpisodeSeason: Number(latestEp.season),
    latestEpisodeNumber: Number(latestEp.number),
    latestEpisodeTitle: latestEpTitle,
    latestEpisodeSynopsis: latestEpSynopsis,
    latestEpisodeAirDate: latestEp?.airdate ? String(latestEp.airdate) : undefined,
    newEpisodes,
    signature,
  };
}

/**
 * Checks all followed/completed/on-hold/watchlist TV series on startup for
 * newly aired episodes or newly released seasons via TVMaze + Wikimedia/GTX non-AI translation.
 */
export async function checkSeriesUpdatesOnStartup(
  seriesList: TVSeries[],
  dismissedMap: Record<string, string> = {},
  respectDismissed: boolean = true
): Promise<SeriesReleaseAlert[]> {
  const candidates = seriesList.filter((s) => s.status !== 'dropped');
  if (candidates.length === 0) return [];

  const todayStr = new Date().toISOString().slice(0, 10);
  const alerts: SeriesReleaseAlert[] = [];

  for (let i = 0; i < candidates.length; i += 3) {
    const chunk = candidates.slice(i, i + 3);
    const chunkResults = await Promise.all(
      chunk.map((s) => checkSingleSeriesRelease(s, todayStr, dismissedMap, respectDismissed))
    );
    chunkResults.forEach((res) => {
      if (res) alerts.push(res);
    });
  }

  return alerts.sort((a, b) => {
    if (b.newSeasonsCount !== a.newSeasonsCount) return b.newSeasonsCount - a.newSeasonsCount;
    return b.newEpisodesCount - a.newEpisodesCount;
  });
}
