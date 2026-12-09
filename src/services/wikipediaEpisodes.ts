import { SeriesEpisode } from '../types/series';

const ITALIAN_ORDINALS: Record<string, number> = {
  prima: 1,
  seconda: 2,
  terza: 3,
  quarta: 4,
  quinta: 5,
  sesta: 6,
  settima: 7,
  ottava: 8,
  nona: 9,
  decima: 10,
  undicesima: 11,
  dodicesima: 12,
  tredicesima: 13,
  quattordicesima: 14,
  quindicesima: 15,
};

function cleanWikiText(raw: string): string {
  return raw
    .replace(/\[\d+\]/g, '')
    .replace(/\[(?:senza fonte|chiarire|modifica(?: wikitesto)?)\]/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeAnchorOrTitle(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function parseSeasonNumberFromPageTitle(pageTitle: string): number | null {
  const lower = pageTitle.toLowerCase();
  for (const [word, num] of Object.entries(ITALIAN_ORDINALS)) {
    if (lower.includes(`${word} stagione`)) return num;
  }
  const numMatch = lower.match(/(\d+)[ª°]?\s*stagione/);
  if (numMatch) return parseInt(numMatch[1], 10);
  const trailingNum = lower.match(/stagione\s*(\d+)/);
  if (trailingNum) return parseInt(trailingNum[1], 10);
  return null;
}

function extractYearFromWikiTitle(pageTitle: string): number | null {
  const m = pageTitle.match(/\((?:[^)]*?\b)(19\d{2}|20\d{2})\b[^)]*\)/);
  return m ? parseInt(m[1], 10) : null;
}

interface ParsedEpisodePageTitle {
  baseTitle: string;
  seasonNum: number | null;
  pageYear: number | null;
  hasDisambiguator: boolean;
}

/**
 * Parses an Italian Wikipedia page title like:
 * - "Episodi di Dark (prima stagione)" -> baseTitle: "Dark", seasonNum: 1
 * - "Episodi di Dark Matter (serie televisiva 2024) (prima stagione)" -> baseTitle: "Dark Matter", seasonNum: 1, pageYear: 2024
 * - "Episodi de Il Trono di Spade (prima stagione)" -> baseTitle: "Il Trono di Spade", seasonNum: 1
 */
function parseEpisodePageTitle(pageTitle: string): ParsedEpisodePageTitle | null {
  const prefixMatch = pageTitle.match(
    /^Episodi\s+(?:d(?:i|e)|dell['’]|dello|della|degli|delle)\s+(.+)$/i
  );
  if (!prefixMatch) return null;

  let rest = prefixMatch[1].trim();
  const seasonNum = parseSeasonNumberFromPageTitle(rest);
  rest = rest
    .replace(
      /\s*\((?:(?:prima|seconda|terza|quarta|quinta|sesta|settima|ottava|nona|decima|undicesima|dodicesima|tredicesima|quattordicesima|quindicesima|\d+[ª°]?)\s+stagione|stagione\s+\d+)\)\s*$/i,
      ''
    )
    .trim();

  const pageYear = extractYearFromWikiTitle(rest);
  const hadDisamb = /\((?:serie|miniserie|sitcom|programma|anime|film)/i.test(rest);
  const baseTitle = rest
    .replace(/\s*\((?:serie televisiva|miniserie televisiva|sitcom|programma televisivo|anime|serie animata)[^)]*\)\s*/gi, ' ')
    .replace(/\s*\(\d{4}\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!baseTitle) return null;
  return {
    baseTitle,
    seasonNum,
    pageYear,
    hasDisambiguator: hadDisamb,
  };
}

function isYearCompatible(pageYear: number | null, expectedYear?: number): boolean {
  if (!pageYear || !expectedYear) return true;
  return Math.abs(pageYear - expectedYear) <= 2;
}

function cleanSeriesTitleVariants(title: string, originalTitle?: string): string[] {
  const variants = new Set<string>();
  const pushClean = (raw?: string) => {
    if (!raw) return;
    const t = raw.trim();
    if (!t) return;
    variants.add(t);
    const noParens = t.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
    if (noParens) variants.add(noParens);
    const beforeDash = noParens.split(/\s+[-–:]\s+/)[0]?.trim();
    if (beforeDash && beforeDash.length >= 2) variants.add(beforeDash);
    const insideParens = t.match(/\(([^)]+)\)/)?.[1]?.trim();
    if (insideParens && insideParens.length >= 2 && !/^\d{4}$/.test(insideParens)) {
      variants.add(insideParens);
    }
  };

  pushClean(title);
  pushClean(originalTitle);
  return Array.from(variants);
}

/**
 * Resolves the localized Italian Wikipedia title from English Wikipedia langlinks
 * (e.g., "Severance" -> "Scissione (serie televisiva)" -> "Scissione"),
 * verifying title + year compatibility to avoid wrong series matches.
 */
async function resolveItalianTitleFromEnglishWiki(
  title: string,
  yearStart?: number
): Promise<string | null> {
  try {
    const cleanTarget = title.replace(/\s*\(.*?\)\s*/g, '').trim();
    const normTarget = normalizeAnchorOrTitle(cleanTarget);
    if (!normTarget) return null;

    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      `${cleanTarget} TV series`
    )}&format=json&origin=*&utf8=1&srlimit=6`;
    const sRes = await fetch(searchUrl, { mode: 'cors' });
    if (!sRes.ok) return null;
    const sData = await sRes.json();
    const hits = (sData?.query?.search || []) as Array<{ title?: string; snippet?: string }>;

    let matchedPage: string | null = null;
    for (const hit of hits) {
      const candidate = String(hit.title || '');
      if (!candidate) continue;
      if (/^(List of |Category:|Template:)/i.test(candidate)) continue;
      if (/\b(?:episodes|season\s+\d+|characters|discography|soundtrack|franchise)\b/i.test(candidate)) {
        continue;
      }
      if (/\((?:[^)]*\bfilm\b[^)]*)\)/i.test(candidate)) continue;

      const pageYear = extractYearFromWikiTitle(candidate);
      if (!isYearCompatible(pageYear, yearStart)) continue;

      const stripped = candidate.replace(/\s*\(.*?\)\s*/g, '').trim();
      const normStripped = normalizeAnchorOrTitle(stripped);
      if (normStripped === normTarget) {
        matchedPage = candidate;
        break;
      }
      if (!matchedPage && normStripped.startsWith(`${normTarget} `) && /tv series|miniseries/i.test(candidate)) {
        matchedPage = candidate;
      }
    }

    if (!matchedPage) return null;

    const llUrl = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
      matchedPage
    )}&prop=langlinks&lllang=it&format=json&origin=*`;
    const llRes = await fetch(llUrl, { mode: 'cors' });
    if (!llRes.ok) return null;
    const llData = await llRes.json();
    const pages = llData?.query?.pages || {};
    const pageObj = Object.values(pages)[0] as any;
    const itTitle = pageObj?.langlinks?.[0]?.['*'] as string | undefined;
    if (!itTitle) return null;
    return itTitle.replace(/\s*\(.*?\)\s*/g, '').trim();
  } catch {
    return null;
  }
}

async function fetchWikiParseHtml(lang: 'it' | 'en', pageTitle: string): Promise<string | null> {
  try {
    const url = `https://${lang}.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(
      pageTitle
    )}&prop=text&redirects=1&format=json&origin=*`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(url, { mode: 'cors', signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    return data?.parse?.text?.['*'] || null;
  } catch {
    return null;
  }
}

interface ParsedWikiSeason {
  episodes: SeriesEpisode[];
  episodeCount: number;
}

function expandHeaderLabels(headerRow: Element): string[] {
  const labels: string[] = [];
  const cells = Array.from(headerRow.children).filter(
    (c) => c.tagName === 'TH' || c.tagName === 'TD'
  );
  for (const cell of cells) {
    const text = cleanWikiText(cell.textContent || '').toLowerCase();
    const colspan = Math.max(1, parseInt(cell.getAttribute('colspan') || '1', 10) || 1);
    for (let k = 0; k < colspan; k++) {
      labels.push(text);
    }
  }
  return labels;
}

function looksLikeDateOrNumberCell(text: string): boolean {
  const t = text.trim().toLowerCase();
  if (!t) return true;
  if (/^\d+$/.test(t)) return true;
  return /\b(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|january|february|march|april|may|june|july|august|september|october|november|december)\b/i.test(
    t
  ) || /\b\d{4}\b/.test(t);
}

/**
 * Extracts episode numbers, Italian titles, and full Italian plots from an it.wikipedia episode page HTML.
 */
function parseItalianWikipediaSeasonHtml(html: string, defaultSeason: number): ParsedWikiSeason {
  if (typeof DOMParser === 'undefined') {
    return { episodes: [], episodeCount: 0 };
  }

  const doc = new DOMParser().parseFromString(html, 'text/html');
  const root = doc.querySelector('.mw-parser-output') || doc.body;
  if (!root) return { episodes: [], episodeCount: 0 };

  // 1. Collect all h2 episode sections (with anchor IDs and following Trama paragraphs)
  const sectionPlotsById = new Map<string, string>();
  const sectionPlotsByNormTitle = new Map<string, string>();

  const children = Array.from(root.children);
  for (let i = 0; i < children.length; i++) {
    const el = children[i];
    const h2 =
      el.tagName === 'H2'
        ? el
        : el.classList.contains('mw-heading2')
        ? el.querySelector('h2')
        : null;
    if (!h2) continue;

    const h2Id = h2.getAttribute('id') || h2.querySelector('[id]')?.getAttribute('id') || '';
    const rawHeadingText = cleanWikiText(
      (h2.textContent || '').replace(/\[modifica.*?\]/gi, '')
    );
    const normHeading = normalizeAnchorOrTitle(rawHeadingText);
    if (
      !rawHeadingText ||
      /^(note|collegamenti esterni|voci correlate|altri progetti|bibliografia|premi|riconoscimenti|distribuzione)$/i.test(
        rawHeadingText
      )
    ) {
      continue;
    }

    const paragraphs: string[] = [];
    let inSubSectionOtherThanTrama = false;

    for (let j = i + 1; j < children.length; j++) {
      const sibling = children[j];
      if (sibling.tagName === 'H2' || sibling.classList.contains('mw-heading2')) {
        break;
      }
      const h3 =
        sibling.tagName === 'H3'
          ? sibling
          : sibling.classList.contains('mw-heading3')
          ? sibling.querySelector('h3')
          : null;
      if (h3) {
        const subTitle = (h3.textContent || '').toLowerCase();
        inSubSectionOtherThanTrama = !(subTitle.includes('trama') || subTitle.includes('sinossi'));
        continue;
      }
      if (sibling.classList.contains('hatnote') || sibling.classList.contains('navbox')) {
        continue;
      }
      if (inSubSectionOtherThanTrama) continue;

      if (sibling.tagName === 'P') {
        const txt = cleanWikiText(sibling.textContent || '');
        if (txt.length > 25 && !/^questo episodio/i.test(txt)) {
          paragraphs.push(txt);
        }
      }
    }

    if (paragraphs.length > 0) {
      const fullPlot = paragraphs.join(' ');
      if (h2Id) {
        sectionPlotsById.set(h2Id, fullPlot);
        sectionPlotsById.set(h2Id.replace(/_/g, ' '), fullPlot);
      }
      if (normHeading) sectionPlotsByNormTitle.set(normHeading, fullPlot);
    }
  }

  // 2. Parse main episode wikitable
  const episodesMap = new Map<number, SeriesEpisode>();
  const tables = Array.from(root.querySelectorAll('table.wikitable'));
  let maxEpCount = 0;

  for (const table of tables) {
    const allRows = Array.from(table.querySelectorAll('tbody > tr, tr'));
    const headerRow = allRows.find((r) => r.querySelector('th') && !r.querySelector('td'));
    const headerCells = headerRow ? expandHeaderLabels(headerRow) : [];

    const looksLikeEpisodeTable =
      headerCells.some((h) => h.includes('nº') || h.includes('n°') || h.includes('n.') || h === '#' || h.includes('ep')) ||
      headerCells.some((h) => h.includes('titolo'));
    if (!looksLikeEpisodeTable) continue;

    // Collect numeric column indices (if a table has both "nº tot" and "nº stag", prefer the second)
    const numColIndices = headerCells
      .map((h, i) =>
        h === 'nº' || h === 'n°' || h === 'n.' || h === '#' || h.includes('stag') || h.includes('ep')
          ? i
          : -1
      )
      .filter((i) => i >= 0);
    const primaryNumColIdx =
      numColIndices.length >= 2 ? numColIndices[1] : (numColIndices[0] ?? 0);

    const itTitleColIdx = headerCells.findIndex(
      (h) => h.includes('titolo italiano') || h === 'titolo'
    );
    const origTitleColIdx = headerCells.findIndex((h) => h.includes('titolo originale'));

    const rawEntries: Array<{
      rawEpNum: number;
      altEpNum: number | null;
      title: string;
      origTitle: string;
      anchorId: string;
      inlineSynopsis?: string;
    }> = [];

    for (let r = 0; r < allRows.length; r++) {
      const row = allRows[r];
      if (row.querySelector('th') && !row.querySelector('td')) continue;
      if (row.classList.contains('expand-child')) continue;

      const cells = Array.from(row.children).filter(
        (c) => c.tagName === 'TD' || c.tagName === 'TH'
      );
      if (cells.length < 2) continue;

      const numCell = cells[primaryNumColIdx] || cells[0];
      const firstNumMatch = (numCell?.textContent || '').trim().match(/^\d+/);
      if (!firstNumMatch) continue;
      const rawEpNum = parseInt(firstNumMatch[0], 10);
      if (!rawEpNum || rawEpNum <= 0 || rawEpNum > 500) continue;

      let altEpNum: number | null = null;
      if (primaryNumColIdx === 0 && cells[1]) {
        const secondDigits = (cells[1].textContent || '').trim();
        if (/^\d{1,2}$/.test(secondDigits)) {
          altEpNum = parseInt(secondDigits, 10);
        }
      }

      // Safely pick Italian title cell (never mistakenly grab a date column!)
      let titleCell: Element | undefined =
        itTitleColIdx >= 0 && cells[itTitleColIdx] ? cells[itTitleColIdx] : undefined;

      if (!titleCell && origTitleColIdx >= 0) {
        const nextCell = cells[origTitleColIdx + 1];
        const nextHeader = headerCells[origTitleColIdx + 1] || '';
        const nextText = cleanWikiText(nextCell?.textContent || '');
        if (
          nextCell &&
          !nextHeader.includes('prima tv') &&
          !nextHeader.includes('pubblicazione') &&
          !nextHeader.includes('data') &&
          !looksLikeDateOrNumberCell(nextText)
        ) {
          titleCell = nextCell;
        } else if (cells[origTitleColIdx]) {
          titleCell = cells[origTitleColIdx];
        }
      }

      if (!titleCell) {
        const fallbackIdx = altEpNum !== null ? 2 : 1;
        const cCand = cells[fallbackIdx];
        const cNext = cells[fallbackIdx + 1];
        const cNextText = cleanWikiText(cNext?.textContent || '');
        titleCell =
          cNext && !looksLikeDateOrNumberCell(cNextText) && !cCand?.querySelector('a[href^="#"]')
            ? cNext
            : cCand;
      }

      const rawTitle = cleanWikiText(titleCell?.textContent || '') || '';
      const cleanTitle = rawTitle.replace(/^["«]|["»]$/g, '').trim();
      const origTitle =
        origTitleColIdx >= 0 && cells[origTitleColIdx]
          ? cleanWikiText(cells[origTitleColIdx].textContent || '').replace(/^["«]|["»]$/g, '').trim()
          : '';

      const anchorHref =
        titleCell?.querySelector('a[href^="#"]')?.getAttribute('href') ||
        (origTitleColIdx >= 0
          ? cells[origTitleColIdx]?.querySelector('a[href^="#"]')?.getAttribute('href')
          : '') ||
        '';
      let anchorId = '';
      if (anchorHref && anchorHref.startsWith('#')) {
        try {
          anchorId = decodeURIComponent(anchorHref.slice(1));
        } catch {
          anchorId = anchorHref.slice(1);
        }
      }

      let inlineSynopsis: string | undefined;
      if (allRows[r + 1]?.classList.contains('expand-child')) {
        const desc = cleanWikiText(
          allRows[r + 1].querySelector('td.description')?.textContent || ''
        );
        if (desc.length > 20) inlineSynopsis = desc;
      }

      rawEntries.push({
        rawEpNum,
        altEpNum,
        title: cleanTitle,
        origTitle,
        anchorId,
        inlineSynopsis,
      });
    }

    if (rawEntries.length === 0) continue;

    // Detect if the table used an overall episode column (e.g. 14..26 in season 2) vs 1..N
    const firstIsOverallOffset =
      defaultSeason > 1 &&
      rawEntries[0].rawEpNum > 1 &&
      rawEntries.every((entry, i) => i === 0 || entry.rawEpNum >= rawEntries[i - 1].rawEpNum);
    const useAltCol =
      firstIsOverallOffset &&
      rawEntries.every((e) => e.altEpNum !== null && e.altEpNum >= 1 && e.altEpNum <= 40) &&
      rawEntries[0].altEpNum === 1;

    rawEntries.forEach((entry, idx) => {
      const epNum = useAltCol
        ? entry.altEpNum!
        : firstIsOverallOffset
        ? idx + 1
        : entry.rawEpNum;

      if (epNum <= 0 || epNum > 100) return;

      const epTitle = entry.title || entry.origTitle || `Episodio ${epNum}`;
      const synopsis: string | undefined =
        (entry.anchorId
          ? sectionPlotsById.get(entry.anchorId) ||
            sectionPlotsById.get(entry.anchorId.replace(/_/g, ' '))
          : undefined) ||
        sectionPlotsByNormTitle.get(normalizeAnchorOrTitle(epTitle)) ||
        (entry.origTitle
          ? sectionPlotsByNormTitle.get(normalizeAnchorOrTitle(entry.origTitle))
          : undefined) ||
        entry.inlineSynopsis;

      maxEpCount = Math.max(maxEpCount, epNum);
      if (!episodesMap.has(epNum) || synopsis) {
        episodesMap.set(epNum, {
          season: defaultSeason,
          episode: epNum,
          title: epTitle,
          synopsis,
        });
      }
    });

    if (episodesMap.size > 0) break;
  }

  return {
    episodes: Array.from(episodesMap.values()).sort((a, b) => a.episode - b.episode),
    episodeCount: maxEpCount || episodesMap.size,
  };
}

/**
 * Fetches rich Italian episode titles + plots from Italian Wikipedia (`it.wikipedia.org`).
 * Strictly validates series titles and start years so unrelated series with similar prefixes
 * (e.g. "Dark" vs "Dark Matter", "You" vs "Young Sheldon", "Lost" vs "Lost Girl") never mix.
 */
export async function fetchWikipediaSeriesEpisodesIT(
  title: string,
  originalTitle?: string,
  yearStart?: number
): Promise<{ episodes: SeriesEpisode[]; episodesPerSeason?: number[]; synopsis?: string }> {
  try {
    const candidates = cleanSeriesTitleVariants(title, originalTitle);

    let episodePages: string[] = [];
    let resolvedItBaseTitle: string | undefined;

    const searchExactPrefix = async (prefixPhrase: string, base: string): Promise<string[]> => {
      const normTarget = normalizeAnchorOrTitle(base);
      if (!normTarget) return [];

      const url = `https://it.wikipedia.org/w/api.php?action=query&list=prefixsearch&pssearch=${encodeURIComponent(
        prefixPhrase
      )}&pslimit=18&format=json&origin=*`;
      const res = await fetch(url, { mode: 'cors' });
      if (!res.ok) return [];
      const data = await res.json();
      const hits: string[] = (data?.query?.prefixsearch || []).map((p: any) =>
        String(p.title || '')
      );

      const matched: Array<{ title: string; parsed: ParsedEpisodePageTitle; score: number }> = [];
      for (const h of hits) {
        const parsed = parseEpisodePageTitle(h);
        if (!parsed) continue;
        const normPageBase = normalizeAnchorOrTitle(parsed.baseTitle);
        const exactMatch =
          normPageBase === normTarget || normPageBase === `${normTarget} la serie`;
        if (!exactMatch) continue;
        if (!isYearCompatible(parsed.pageYear, yearStart)) continue;

        let score = 0;
        if (parsed.pageYear && yearStart && Math.abs(parsed.pageYear - yearStart) <= 1) score += 10;
        if (normPageBase === normTarget) score += 5;
        if (!parsed.hasDisambiguator) score += 2;
        matched.push({ title: h, parsed, score });
      }

      matched.sort((a, b) => b.score - a.score);
      return matched.map((m) => m.title);
    };

    const tryPrefixSearch = async (base: string): Promise<string[]> => {
      const diPages = await searchExactPrefix(`Episodi di ${base}`, base);
      if (diPages.length > 0) return diPages;
      // Italian Wikipedia uses "Episodi de Il/Lo/La/I/Gli/Le/L'..."
      return await searchExactPrefix(`Episodi de ${base}`, base);
    };

    for (const c of candidates) {
      episodePages = await tryPrefixSearch(c);
      if (episodePages.length > 0) {
        resolvedItBaseTitle = c;
        break;
      }
    }

    if (episodePages.length === 0) {
      const enLangTitle = await resolveItalianTitleFromEnglishWiki(
        originalTitle || candidates[0] || title,
        yearStart
      );
      if (enLangTitle) {
        resolvedItBaseTitle = enLangTitle;
        episodePages = await tryPrefixSearch(enLangTitle);
      }
    }

    // Deduplicate season pages: keep ONLY the highest-ranked match per season number!
    const bySeason = new Map<number, string>();
    for (const pageTitle of episodePages) {
      const sNum = parseSeasonNumberFromPageTitle(pageTitle);
      if (sNum !== null && !bySeason.has(sNum)) {
        bySeason.set(sNum, pageTitle);
      }
    }

    const pagesToFetch: { title: string; seasonNum: number }[] =
      bySeason.size > 0
        ? Array.from(bySeason.entries())
            .sort((a, b) => a[0] - b[0])
            .map(([seasonNum, pageTitle]) => ({ title: pageTitle, seasonNum }))
        : episodePages.slice(0, 1).map((p) => ({ title: p, seasonNum: 1 }));

    const allEpisodes: SeriesEpisode[] = [];
    const seasonCounts = new Map<number, number>();

    if (pagesToFetch.length > 0) {
      for (let i = 0; i < pagesToFetch.length; i += 4) {
        const batch = pagesToFetch.slice(i, i + 4);
        const batchResults = await Promise.all(
          batch.map(async (entry) => {
            const html = await fetchWikiParseHtml('it', entry.title);
            if (!html) return { seasonNum: entry.seasonNum, parsed: { episodes: [], episodeCount: 0 } };
            return {
              seasonNum: entry.seasonNum,
              parsed: parseItalianWikipediaSeasonHtml(html, entry.seasonNum),
            };
          })
        );
        for (const item of batchResults) {
          allEpisodes.push(...item.parsed.episodes);
          if (item.parsed.episodeCount > 0) {
            seasonCounts.set(item.seasonNum, item.parsed.episodeCount);
          }
        }
      }
    }

    // Fetch Italian Wikipedia main page Trama/Summary with strict title & year verification
    let italianSynopsis: string | undefined;
    const baseForMain = resolvedItBaseTitle || candidates[0];
    const allowedNormTargets = new Set(
      [...candidates, resolvedItBaseTitle].filter(Boolean).map((v) => normalizeAnchorOrTitle(v!))
    );

    if (baseForMain) {
      try {
        const sRes = await fetch(
          `https://it.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
            `${baseForMain} serie televisiva`
          )}&format=json&origin=*&utf8=1&srlimit=5`,
          { mode: 'cors' }
        );
        if (sRes.ok) {
          const sJson = await sRes.json();
          const hits = (sJson?.query?.search || []) as Array<{ title?: string }>;
          for (const hit of hits) {
            const candidateTitle = String(hit.title || '');
            if (!candidateTitle) continue;
            if (/^(Episodi d|Personaggi d|Lista d)/i.test(candidateTitle)) continue;

            const pYear = extractYearFromWikiTitle(candidateTitle);
            if (!isYearCompatible(pYear, yearStart)) continue;

            const stripped = candidateTitle
              .replace(/\s*\((?:serie televisiva|miniserie televisiva|sitcom|serie animata|anime)[^)]*\)\s*/gi, '')
              .replace(/\s*\(\d{4}\)\s*/g, '')
              .trim();
            const normStripped = normalizeAnchorOrTitle(stripped);
            if (!allowedNormTargets.has(normStripped)) continue;

            const sumRes = await fetch(
              `https://it.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(candidateTitle)}`,
              { mode: 'cors' }
            );
            if (!sumRes.ok) continue;
            const sumJson = await sumRes.json();
            const desc = String(sumJson?.description || '').toLowerCase();
            const extract = String(sumJson?.extract || '');
            if (
              extract &&
              (desc.includes('serie') ||
                desc.includes('miniserie') ||
                extract.toLowerCase().includes('serie televisiva') ||
                extract.toLowerCase().includes('miniserie'))
            ) {
              italianSynopsis = cleanWikiText(extract);
              break;
            }
          }
        }
      } catch {
        // ignore optional synopsis failure
      }
    }

    const maxSeasonNum = Array.from(seasonCounts.keys()).reduce((m, s) => Math.max(m, s), 0);
    const episodesPerSeason =
      maxSeasonNum > 0
        ? Array.from({ length: maxSeasonNum }, (_, idx) => seasonCounts.get(idx + 1) || 0).filter(
            (n) => n > 0
          )
        : undefined;

    return {
      episodes: allEpisodes.sort((a, b) => a.season - b.season || a.episode - b.episode),
      episodesPerSeason:
        episodesPerSeason && episodesPerSeason.length > 0 ? episodesPerSeason : undefined,
      synopsis: italianSynopsis,
    };
  } catch {
    return { episodes: [] };
  }
}
