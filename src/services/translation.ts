/**
 * Non-AI Italian translation utilities powered by Wikimedia Content Translation (MinT/OPUS)
 * with public translation widget fallback and in-memory caching.
 * Strictly zero Generative AI / LLM usage.
 */

const translationCache = new Map<string, string>();

const ITALIAN_MARKERS = [
  ' il ', ' lo ', ' la ', ' gli ', ' le ', ' un ', ' una ', ' uno ', ' è ', ' ed ',
  ' che ', ' con ', ' per ', ' della ', ' delle ', ' degli ', ' dello ', ' dei ',
  ' nella ', ' nelle ', ' negli ', ' nello ', ' nel ', ' alla ', ' alle ', ' agli ', ' al ',
  ' dalla ', ' dalle ', ' dagli ', ' dallo ', ' dal ', ' sulla ', ' sulle ', ' sugli ', ' sul ',
  ' questo ', ' questa ', ' questi ', ' queste ', ' sono ', ' viene ', ' vengono ', ' essere ', ' avere ',
  ' mentre ', ' dopo ', ' prima ', ' quando ', ' durante ', ' attraverso ', ' insieme ', ' intanto ',
  ' stagione ', ' episodio ', ' puntata ', ' serie ', ' famiglia ', ' scopre ', ' scoprono ',
  ' decide ', ' decidono ', ' cerca ', ' cercano ', ' trova ', ' rivela ', ' inizia ', ' comincia ',
  ' tra ', ' fra ', ' verso ', ' contro ', ' sotto ', ' sopra ', ' tuttavia ', ' infatti ', ' perché ', ' poiché ',
  ' ma ', ' più ', ' anche ', ' così ', ' tutto ', ' tutti ', ' tutte ', ' suo ', ' sua ', ' suoi ', ' sue ',
  ' loro ', ' stato ', ' stata ', ' storia ', ' vita ', ' uomo ', ' donna ', ' casa ', ' città ', ' mondo ',
  ' tempo ', ' lavoro ', ' polizia ', ' morte ', ' guerra ', ' amore ', ' nuovo ', ' nuova ', ' grande ',
  ' quindi ', ' allora ', ' adesso ', ' ancora ', ' sempre ', ' nulla ', ' niente ', ' diventa ', ' riesce ',
];

const FOREIGN_MARKERS = [
  ' the ', ' and ', ' with ', ' from ', ' that ', ' this ', ' when ', ' while ',
  ' is ', ' are ', ' was ', ' were ', ' to ', ' of ', ' on ', ' for ', ' as ', ' by ',
  ' he ', ' she ', ' it ', ' at ', ' an ', ' out ', ' up ', ' off ', ' over ', ' back ',
  ' after ', ' before ', ' into ', ' onto ', ' his ', ' her ', ' their ', ' they ', ' them ', ' him ',
  ' your ', ' my ', ' our ', ' we ', ' you ', ' who ', ' whom ', ' which ', ' where ', ' what ', ' why ', ' how ',
  ' have ', ' has ', ' had ', ' will ', ' would ', ' could ', ' should ', ' can ', ' may ', ' not ', ' but ',
  ' episode ', ' season ', ' series ', ' discovers ', ' decides ', ' tries ', ' learns ', ' gets ', ' takes ',
  ' makes ', ' goes ', ' comes ', ' tells ', ' asks ', ' helps ', ' shows ', ' reveals ', ' begins ', ' starts ',
  ' meanwhile ', ' however ', ' finds ', ' must ', ' about ', ' against ', ' between ', ' through ', ' during ',
  ' und ', ' der ', ' die ', ' das ', ' mit ', ' für ', ' auf ', ' eine ', ' einen ', ' wird ', ' sich ',
  ' les ', ' des ', ' dans ', ' pour ', ' avec ', ' une ', ' est ', ' sont ', ' mais ', ' chez ',
  ' las ', ' los ', ' para ', ' sobre ', ' entre ', ' cuando ', ' mientras ', ' pero ', ' también ', ' después ',
];

export function isProbablyItalian(text?: string | null): boolean {
  if (!text) return true;
  const trimmed = text.trim();
  if (trimmed.length < 4) return true;

  const padded = ` ${trimmed.toLowerCase().replace(/[.,;:!?()"'«»[\]]/g, ' ')} `;
  let itScore = 0;
  let foreignScore = 0;

  for (const m of ITALIAN_MARKERS) {
    if (padded.includes(m)) itScore += 1;
  }
  for (const m of FOREIGN_MARKERS) {
    if (padded.includes(m)) foreignScore += 1;
  }

  // Italian accented vowels are strong indicators only when no foreign function words were detected
  if (/[àèéìòù]/i.test(trimmed) && foreignScore === 0) {
    itScore += 2;
  }

  // Explicit Italian-only short elisions (e.g. "l'", "dell'", "all'", "nell'")
  if (/\b(?:dell|all|nell|sull|dall|quest|quell|l|c|un)['’]/i.test(trimmed)) {
    itScore += 2;
  }

  if (foreignScore === 0 && itScore > 0) return true;
  if (foreignScore >= 2 && itScore < foreignScore) return false;
  if (foreignScore >= 1 && itScore === 0) return false;
  if (itScore === 0 && trimmed.length > 10) return false;

  return itScore >= foreignScore;
}

export function detectSourceLanguage(text: string): 'en' | 'es' | 'fr' | 'de' {
  const padded = ` ${text.toLowerCase()} `;
  if (/( und | der | die | das | mit | für | auf | über | ein | eine | sich )/.test(padded) || /[äöüß]/.test(padded)) {
    return 'de';
  }
  if (/( les | des | dans | pour | avec | une | est | sont | qui | mais | chez )/.test(padded) || /[êîôûç]/.test(padded)) {
    return 'fr';
  }
  if (/( los | las | para | sobre | entre | cuando | mientras | pero | también | después )/.test(padded) || /[ñ¿¡]/.test(padded)) {
    return 'es';
  }
  return 'en';
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function unescapeHtml(html: string): string {
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  }
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

async function translateBatchViaWikimedia(texts: string[], sourceLang: string): Promise<string[] | null> {
  if (texts.length === 0) return [];
  try {
    // IMPORTANT: cxserver drops sibling <p> elements unless wrapped in a single <div> root
    const htmlPayload = `<div>${texts.map((t, idx) => `<p data-i="${idx}">${escapeHtml(t)}</p>`).join('')}</div>`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);

    const res = await fetch(`https://cxserver.wikimedia.org/v2/translate/${sourceLang}/it/MinT`, {
      method: 'POST',
      mode: 'cors',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ html: htmlPayload }),
    });
    clearTimeout(timer);

    if (!res.ok) return null;
    const data = await res.json();
    const contents = data?.contents;
    if (!contents || typeof contents !== 'string') return null;

    if (typeof DOMParser !== 'undefined') {
      const doc = new DOMParser().parseFromString(contents, 'text/html');
      const paragraphs = Array.from(doc.querySelectorAll('p'));
      const byIdx = new Map<number, string>();
      for (const p of paragraphs) {
        const di = p.getAttribute('data-i');
        if (di !== null) {
          const num = parseInt(di, 10);
          const out = (p.textContent || '').replace(/\s+/g, ' ').trim();
          if (!isNaN(num) && out) byIdx.set(num, out);
        }
      }
      if (byIdx.size === texts.length) {
        return texts.map((orig, idx) => byIdx.get(idx) || orig);
      }
      if (byIdx.size === 0 && paragraphs.length === texts.length) {
        return paragraphs.map((p, idx) => {
          const out = (p.textContent || '').replace(/\s+/g, ' ').trim();
          return out || texts[idx];
        });
      }
    }

    // Regex fallback split on </p> matching data-i when available
    const byIdxRegex = new Map<number, string>();
    for (const m of contents.matchAll(/<p[^>]*data-i="(\d+)"[^>]*>([\s\S]*?)<\/p>/gi)) {
      const idx = parseInt(m[1], 10);
      const val = unescapeHtml(m[2]);
      if (!isNaN(idx) && val) byIdxRegex.set(idx, val);
    }
    if (byIdxRegex.size === texts.length) {
      return texts.map((orig, idx) => byIdxRegex.get(idx) || orig);
    }
    const matches = Array.from(contents.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)).map((m) =>
      unescapeHtml(m[1])
    );
    if (byIdxRegex.size === 0 && matches.length === texts.length) {
      return matches.map((val, idx) => val || texts[idx]);
    }
    return null;
  } catch {
    return null;
  }
}

async function translateSingleViaGtx(text: string): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=it&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url, { mode: 'cors', signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data?.[0])) return null;
    const joined = data[0].map((seg: any) => seg?.[0] || '').join('').trim();
    return joined || null;
  } catch {
    return null;
  }
}

export async function translateToItalian(text: string): Promise<string> {
  const clean = text.trim();
  if (!clean) return text;
  if (isProbablyItalian(clean)) return clean;

  const cached = translationCache.get(clean);
  if (cached) return cached;

  const lang = detectSourceLanguage(clean);
  const wikiResult = await translateBatchViaWikimedia([clean], lang);
  if (wikiResult?.[0] && wikiResult[0] !== clean) {
    translationCache.set(clean, wikiResult[0]);
    return wikiResult[0];
  }

  const gtxResult = await translateSingleViaGtx(clean);
  if (gtxResult) {
    translationCache.set(clean, gtxResult);
    return gtxResult;
  }

  return clean;
}

/**
 * Translates an array of texts to Italian in compact batches (skipping texts already in Italian or cached).
 */
export async function translateManyToItalian(texts: string[]): Promise<string[]> {
  if (texts.length === 0) return [];
  const results = [...texts];

  // Collect indices needing translation, grouped by detected source language
  const pendingByLang = new Map<'en' | 'es' | 'fr' | 'de', number[]>();
  texts.forEach((raw, idx) => {
    const clean = (raw || '').trim();
    if (!clean || isProbablyItalian(clean)) {
      results[idx] = clean;
      return;
    }
    const cached = translationCache.get(clean);
    if (cached) {
      results[idx] = cached;
      return;
    }
    const lang = detectSourceLanguage(clean);
    const bucket = pendingByLang.get(lang) || [];
    bucket.push(idx);
    pendingByLang.set(lang, bucket);
  });

  for (const [lang, indices] of pendingByLang.entries()) {
    // Build compact chunks respecting max ~12 paragraphs or ~3200 chars per request
    const chunks: number[][] = [];
    let cursor = 0;
    while (cursor < indices.length) {
      const chunkIndices: number[] = [];
      let charSum = 0;
      while (cursor < indices.length && chunkIndices.length < 12) {
        const targetIdx = indices[cursor];
        const len = texts[targetIdx].length;
        if (chunkIndices.length > 0 && charSum + len > 3200) break;
        chunkIndices.push(targetIdx);
        charSum += len;
        cursor += 1;
      }
      if (chunkIndices.length > 0) chunks.push(chunkIndices);
    }

    // Process up to 2 chunks concurrently for faster preview/batch completion
    for (let cIdx = 0; cIdx < chunks.length; cIdx += 2) {
      const pair = chunks.slice(cIdx, cIdx + 2);
      await Promise.all(
        pair.map(async (chunkIndices) => {
          const chunkTexts = chunkIndices.map((i) => texts[i].trim());
          const translatedChunk = await translateBatchViaWikimedia(chunkTexts, lang);

          if (translatedChunk && translatedChunk.length === chunkIndices.length) {
            chunkIndices.forEach((origIdx, localIdx) => {
              const out = translatedChunk[localIdx] || chunkTexts[localIdx];
              translationCache.set(chunkTexts[localIdx], out);
              results[origIdx] = out;
            });
          } else {
            // Fallback per item (Wikimedia single or GTX)
            for (const origIdx of chunkIndices) {
              results[origIdx] = await translateToItalian(texts[origIdx]);
            }
          }
        })
      );
    }
  }

  return results;
}
