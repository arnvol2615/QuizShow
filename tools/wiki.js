// Små hjelpere mot Wikipedia/Wikimedia Commons sitt åpne API (brukes bare når banken bygges).
const UA = 'PartyquizBankBuilder/1.0 (private home quiz)';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function api(host, params) {
  const url = `https://${host}/w/api.php?` + new URLSearchParams({ format: 'json', formatversion: '2', ...params });
  for (let attempt = 0; attempt < 6; attempt++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA } });
    if (r.ok) return r.json();
    // 429 = for mange forespørsler: vent (lenger for hvert forsøk)
    const wait = Number(r.headers.get('retry-after')) * 1000 || 3000 * (attempt + 1);
    await sleep(wait);
  }
  throw new Error('API-feil ' + url);
}
const chunk = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

// Hovedbilde for Wikipedia-artikler -> { title: { url, file } }
async function pageImages(titles, lang = 'en', width = 1200) {
  const out = {};
  for (const part of chunk(titles, 40)) {
    const j = await api(`${lang}.wikipedia.org`, { action: 'query', prop: 'pageimages', piprop: 'thumbnail|name', pithumbsize: String(width), redirects: '1', titles: part.join('|') });
    const back = {};
    for (const n of j.query.normalized || []) back[n.to] = n.from;
    for (const rd of j.query.redirects || []) back[rd.to] = back[rd.from] || rd.from;
    for (const p of j.query.pages || []) {
      const orig = back[p.title] || p.title;
      if (p.thumbnail) out[orig] = { url: p.thumbnail.source, file: p.pageimage };
    }
    await sleep(200);
  }
  return out;
}
// Filer på Commons -> { 'File:x': { url, thumb } }
async function fileInfo(files, width = 640) {
  const out = {};
  for (const part of chunk(files, 40)) {
    const j = await api('commons.wikimedia.org', { action: 'query', prop: 'imageinfo', iiprop: 'url|mime|size', iiurlwidth: String(width), titles: part.join('|') });
    const back = {};
    for (const n of j.query.normalized || []) back[n.to] = n.from;
    for (const p of j.query.pages || []) {
      const ii = p.imageinfo?.[0];
      if (ii) out[back[p.title] || p.title] = { url: ii.url, thumb: ii.thumburl, mime: ii.mime, size: ii.size };
    }
    await sleep(200);
  }
  return out;
}
// Lydfiler brukt i en Wikipedia-artikkel
async function pageAudio(title, lang = 'en') {
  const j = await api(`${lang}.wikipedia.org`, { action: 'query', prop: 'images', imlimit: '100', redirects: '1', titles: title });
  const page = j.query.pages?.[0];
  return { page: page?.title, files: (page?.images || []).map(i => i.title).filter(t => /\.(ogg|oga|mp3|opus|flac|wav)$/i.test(t)) };
}
async function searchFiles(q, limit = 20) {
  const j = await api('commons.wikimedia.org', { action: 'query', list: 'search', srsearch: q, srnamespace: '6', srlimit: String(limit) });
  return j.query.search.map(s => s.title);
}
module.exports = { api, pageImages, fileInfo, pageAudio, searchFiles, sleep };
