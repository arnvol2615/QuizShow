// Bygger spørsmålsbanken (bank/*.json) fra innholdet i tools/content og tools/out.
// Kjør: node tools/build-countries.js (én gang) og node tools/check-videos.js, deretter node tools/build-bank.js
const fs = require('fs');
const path = require('path');
const { pageImages, fileInfo } = require('./wiki');

const OUT = path.join(__dirname, 'out');
const BANK = path.join(__dirname, '..', 'bank');
const read = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')); } catch { return d; } };
const write = (name, obj) => { fs.writeFileSync(path.join(BANK, name + '.json'), JSON.stringify(obj, null, 1) + '\n'); console.log(`bank/${name}.json: ${obj.variants.length} varianter`); };

const events = require('./content/events');
const tm = require('./content/timemachine');
const people = require('./content/people');
const artistInfo = require('./content/artists');
const art = require('./content/art');
const { landmarks, cities } = require('./content/places');
const lang = require('./content/language');
const S = require('./content/static');
const K = require('./content/knowledge');
const geoTricky = require('./content/geo-tricky');
require('./content/more-knowledge');   // fyller på listene over (utvidelse nr. 2)
const { geoExtremes } = require('./geo-extremes');
const norway = require('./content/norway');
const sport = require('./content/sport');
const covers = require('./content/covers');
const { genres } = require('./content/genres');
const genreRows = (() => { try { return require('./content/genres.json'); } catch { return []; } })();   // fra tools/find-genres.js
const read8bit = () => { try { return require('./content/8bit.json'); } catch { return []; } };
const { brands, names: brandNames, badLogos, marks } = require('./content/brands');
const bluff = require('./content/bluff');
const music = require('./content/music');
const W = require('./content/write');
const audioClips = (() => { try { return require('./content/audio'); } catch { return { speeches: [], oldPhotos: [] }; } })();

const DECADES = ['year:1960-1969', 'year:1970-1979', 'year:1980-1989', 'year:1990-1999', 'year:2000-2009', 'year:2010-2019', 'year:2020-2025'];

(async () => {
  fs.mkdirSync(BANK, { recursive: true });
  // ---------- Bilder fra Wikipedia (mellomlagret) ----------
  const cache = read('images.json', {});
  const titles = [...new Set([...events, ...tm, ...people, ...art, ...landmarks].map(x => x.wiki))].filter(t => !(t in cache));
  if (titles.length) {
    console.log(`Henter bilder for ${titles.length} artikler …`);
    const got = await pageImages(titles);
    for (const t of titles) cache[t] = got[t] || null;
    fs.writeFileSync(path.join(OUT, 'images.json'), JSON.stringify(cache, null, 1));
  }
  // Lydopptak og gamle bilder fra Commons: slå opp URL-ene
  const fcache = read('files.json', {});
  const need = [...audioClips.speeches, ...audioClips.oldPhotos].map(x => x.file).filter(f => !(f in fcache));
  if (need.length) {
    const got = await fileInfo(need, 1200);
    for (const f of need) fcache[f] = got[f] || null;
    fs.writeFileSync(path.join(OUT, 'files.json'), JSON.stringify(fcache, null, 1));
  }
  audioClips.speeches = audioClips.speeches.map(s => ({ ...s, src: fcache[s.file]?.url })).filter(s => s.src);
  audioClips.oldPhotos = audioClips.oldPhotos.map(p => ({ ...p, old: fcache[p.file]?.thumb || fcache[p.file]?.url })).filter(p => p.old);
  // Bilder som er kart, logoer, flagg o.l. egner seg ikke som «hva skjedde her?»
  const photo = (t) => { const c = cache[t]; return c && !/\.(svg|gif)$/i.test(c.file) && !/map|logo|flag|seal|coat|diagram|chart|locator|signature|emblem/i.test(c.file) ? c.url : null; };
  const img = (t) => cache[t]?.url || null;

  // ---------- Musikk ----------
  write('musikk', {
    id: 'musikk', name: 'Musikk', icon: '🎵', order: 1, info: 'Låter fra Spotify, forvridde titler og hva låta handler om. Gjett tittel, artist eller år.',
    // Uten Spotify: forvridde titler og handlingen i låta (egne formuleringer, ingen sangtekst)
    tables: { oversatt: music.mangled, handling: music.plots, atteBit: read8bit(), covers, sjangre: genreRows },
    variants: [
      { id: 'oversatt', name: 'Gjennom Google Translate', gen: 'choice', table: 'oversatt', text: '«{text}» – hvilken låt er dette, oversatt fram og tilbake?', answer: 'title', answerText: '{title} – {artist}', groups: ['decade'] },
      { id: 'handling', name: 'Hva handler låta om?', gen: 'choice', table: 'handling', text: '{text}', answer: 'answer', groups: ['decade'] },
      { id: 'tittel', name: 'Hvilken låt?', gen: 'spotify', search: DECADES, ask: 'title', start: 30, weight: 2 },
      { id: 'artist', name: 'Hvem synger?', gen: 'spotify', search: DECADES, ask: 'artist', start: 40 },
      { id: 'aar', name: 'Når kom den?', gen: 'spotify', search: DECADES, ask: 'year', start: 30 },
      { id: 'norsk', name: 'Norske låter', gen: 'spotify', search: ['genre:"norwegian pop"', 'genre:"norwegian rock"', 'genre:"norwegian hip hop"'], ask: 'mix', start: 30 },
      // Kjente låter som 8-bit-remiks – funnet med tools/find-8bit.js (eksakte Spotify-spor)
      { id: '8bit', name: '8-bit remix', gen: 'choice', table: 'atteBit', spotify: true, text: 'Hvilken låt er dette – i 8-bit-versjon?', media: { kind: 'spotify', track: '{uri}', start: 30 }, answer: 'title', groups: ['decade'], answerText: '{title} – {artist}' },
      // Rare coverversjoner (fra spillelista «Strange Covers») – fasiten viser originalen og hvem som coverer
      { id: 'covers', name: 'Strange covers', gen: 'choice', table: 'covers', spotify: true, text: 'Hvilken låt er dette – i en litt rar coverversjon?', media: { kind: 'spotify', track: '{uri}', start: 30 }, answer: 'title', groups: ['decade'], answerText: '{title} – {artist} (cover: {cover})' },
      // Sjangre utenom mainstream-pop – kjente låter slått opp på Spotify (tools/find-genres.js)
      ...genres.filter(g => genreRows.some(r => r.genre === g.id)).map(g => ({ id: g.id, name: g.name, gen: 'choice', table: 'sjangre', where: { genre: g.id }, spotify: true, text: `${g.name}: hvilken låt er dette?`, media: { kind: 'spotify', track: '{uri}', start: g.start }, answer: 'answer' })),
      { id: 'intro', name: 'Intro 1–3–5', gen: 'spotify', search: DECADES, ask: 'title', start: 0, mode: 'buzz', steps: [1, 3, 5], points: [3, 2, 1], auto: false, text: 'Kjenner dere igjen introen?' },
      { id: 'forkledd', name: 'Forkledd', gen: 'static', spotify: true, questions: [
        ['Rockabye Baby Smells Like Teen Spirit', 'Smells Like Teen Spirit', ['Come as You Are', 'Lithium', 'Heart-Shaped Box']],
        ['Rockabye Baby Bohemian Rhapsody', 'Bohemian Rhapsody', ["Don't Stop Me Now", 'Somebody to Love', 'We Are the Champions']],
        ['Postmodern Jukebox Thrift Shop', 'Thrift Shop', ['Can’t Hold Us', 'Uptown Funk', 'Happy']],
        ['Postmodern Jukebox All About That Bass', 'All About That Bass', ['Shake It Off', 'Call Me Maybe', 'Royals']],
        ['Postmodern Jukebox Creep', 'Creep', ['Karma Police', 'Zombie', 'Wonderwall']],
        ['Hayseed Dixie Highway to Hell', 'Highway to Hell', ['Back in Black', 'Thunderstruck', 'T.N.T.']],
        ['Hayseed Dixie Bohemian Rhapsody', 'Bohemian Rhapsody', ['Hotel California', 'Stairway to Heaven', 'Sweet Child O’ Mine']],
        ['Vitamin String Quartet Viva la Vida', 'Viva la Vida', ['Clocks', 'Yellow', 'Fix You']],
        ['Vitamin String Quartet Toxic', 'Toxic', ['Oops!... I Did It Again', 'Bad Romance', 'Umbrella']],
        ['Rockabye Baby Take On Me', 'Take On Me', ['Hunting High and Low', 'The Sun Always Shines on T.V.', 'Summer of ’69']],
        // Utvidelse (desember 2026)
        ['Rockabye Baby Paranoid Android', 'Paranoid Android', ['Karma Police', 'Creep', 'No Surprises']],
        ['Rockabye Baby Hey Jude', 'Hey Jude', ['Let It Be', 'Yesterday', 'Help!']],
        ['Vitamin String Quartet Mr. Brightside', 'Mr. Brightside', ['Somebody Told Me', 'When You Were Young', 'Human']],
        ['Vitamin String Quartet bad guy', 'Bad Guy', ['Ocean Eyes', 'Lovely', 'Happier Than Ever']],
        ['Postmodern Jukebox Seven Nation Army', 'Seven Nation Army', ['Fell in Love with a Girl', 'Icky Thump', 'Blue Orchid']],
        ['Postmodern Jukebox Royals', 'Royals', ['Team', 'Green Light', 'Tennis Court']],
        ['Hayseed Dixie Walk This Way', 'Walk This Way', ['Dream On', 'Sweet Emotion', 'Crazy']],
        ['2CELLOS Smooth Criminal', 'Smooth Criminal', ['Beat It', 'Billie Jean', 'Bad']],
        ['Richard Cheese Baby Got Back', 'Baby Got Back', ['Gin and Juice', 'Ice Ice Baby', "U Can't Touch This"]],
        ['Gregorian Boulevard of Broken Dreams', 'Boulevard of Broken Dreams', ['American Idiot', 'Wake Me Up When September Ends', 'Basket Case']],
        ['Richard Cheese Enter Sandman', 'Enter Sandman', ['Nothing Else Matters', 'Master of Puppets', 'One']],
        ['Richard Cheese Chop Suey!', 'Chop Suey!', ['Toxicity', 'Aerials', 'B.Y.O.B.']],
        ['Hayseed Dixie Ace of Spades', 'Ace of Spades', ['Overkill', 'Paranoid', 'Iron Man']],
        ['Hayseed Dixie Fat Bottomed Girls', 'Fat Bottomed Girls', ['Bicycle Race', 'Killer Queen', 'Another One Bites the Dust']],
        ['Hayseed Dixie War Pigs', 'War Pigs', ['Paranoid', 'Iron Man', 'Children of the Grave']],
        ['2CELLOS Thunderstruck', 'Thunderstruck', ['Back in Black', 'Highway to Hell', 'Hells Bells']],
        ['2CELLOS With or Without You', 'With or Without You', ['One', 'Beautiful Day', 'Where the Streets Have No Name']],
        ['Gregorian The Sound of Silence', 'The Sound of Silence', ['Mrs. Robinson', 'Bridge Over Troubled Water', 'The Boxer']],
        ['Gregorian Losing My Religion', 'Losing My Religion', ['Everybody Hurts', 'Man on the Moon', 'Shiny Happy People']],
        ['Postmodern Jukebox Somebody That I Used to Know', 'Somebody That I Used to Know', ['Royals', 'Pumped Up Kicks', 'Rolling in the Deep']],
        ['Postmodern Jukebox Habits', 'Habits (Stay High)', ['Cool Girl', 'Talking Body', 'Lies in the Dark']],
        ['Vitamin String Quartet Blinding Lights', 'Blinding Lights', ['Save Your Tears', 'Starboy', 'The Hills']],
        ['Vitamin String Quartet Paint It Black', 'Paint It Black', ['Angie', 'Satisfaction', 'Gimme Shelter']],
        ['Rockabye Baby Stairway to Heaven', 'Stairway to Heaven', ['Whole Lotta Love', 'Kashmir', 'Black Dog']],
        ['Rockabye Baby Single Ladies', 'Single Ladies (Put a Ring on It)', ['Crazy in Love', 'Halo', 'Irreplaceable']],
      ].map(([track, ans, wrong]) => { const choices = [ans, ...wrong].sort(() => Math.random() - 0.5); return { text: 'Hvilken låt er dette egentlig?', media: { kind: 'spotify', track, start: 20 }, choices, correct: choices.indexOf(ans), answer: ans }; }) },
    ],
  });

  // ---------- Musikkvideoer (YouTube) ----------
  const videos = read('videos.json', []).filter(v => v.status === 'ok');
  write('musikkvideo', {
    id: 'musikkvideo', name: 'Musikkvideoer', icon: '🎬', order: 2, info: 'Kjente musikkvideoer fra YouTube. Virker også uten Spotify.',
    tables: { videoer: videos.map(v => ({ key: v.id, id: v.id, start: v.start, title: v.title, artist: v.artist, ...artistInfo(v.artist) })) },
    variants: [
      { id: 'uten-lyd', name: 'Uten lyd', gen: 'choice', table: 'videoer', text: 'Hvilken låt er dette?', media: { kind: 'youtube', id: '{id}', start: '{start}', mute: true }, answer: 'title', answerText: '{artist} – {title}', weight: 2 },
      { id: 'hvem', name: 'Hvem er artisten?', gen: 'choice', table: 'videoer', text: 'Hvem er artisten?', media: { kind: 'youtube', id: '{id}', start: '{start}', mute: true }, answer: 'artist', same: ['kjonn'], groups: ['type'], answerText: '{artist} – {title}' },
      { id: 'bare-lyd', name: 'Bare lyd', gen: 'choice', table: 'videoer', text: 'Lytt! Hvilken låt er det?', media: { kind: 'youtube', id: '{id}', start: '{start}', audioOnly: true }, answer: 'title', answerText: '{artist} – {title}' },
    ],
  });

  // ---------- Film og TV ----------
  write('film', {
    id: 'film', name: 'Film og TV', icon: '🍿', order: 3, info: 'Filmsitater, kjenningsmelodier og TV-kunnskap.',
    tables: { sitater: S.quotes },
    variants: [
      { id: 'sitat', name: 'Hvilken film?', gen: 'choice', table: 'sitater', text: '«{quote}»', answer: 'film' },
      { id: 'kunnskap', name: 'Film og TV', gen: 'static', questions: S.film },
      { id: 'musikk', name: 'Kjenningsmelodi', gen: 'static', spotify: true, questions: S.filmMedia },
    ],
  });

  // ---------- Emoji ----------
  write('emoji', {
    id: 'emoji', name: 'Emoji-rebus', icon: '🤔', order: 4, info: 'Hva skjuler seg bak emojiene?',
    tables: { emoji: S.emoji.map(e => ({ ...e, key: e.emoji })) },
    variants: ['film', 'sang', 'uttrykk'].map(k => ({ id: k, name: { film: 'Hvilken film?', sang: 'Hvilken sang?', uttrykk: 'Hvilket uttrykk?' }[k], gen: 'choice', table: 'emoji', where: { kind: k }, text: '{emoji}', answer: 'answer' })),
  });

  // ---------- Allmennkunnskap ----------
  write('kunnskap', {
    id: 'kunnskap', name: 'Allmennkunnskap', icon: '🧠', order: 5, info: 'Geografi, natur, mat, verdensrommet, kroppen, Norge og teknologi.',
    variants: [
      { id: 'geografi', name: 'Geografi', gen: 'static', questions: [...S.geografi, ...K.geografi] },
      { id: 'vitenskap', name: 'Natur og vitenskap', gen: 'static', questions: [...S.vitenskap, ...K.vitenskap] },
      { id: 'mat', name: 'Mat og drikke', gen: 'static', questions: [...S.mat, ...K.mat] },
      { id: 'finurlig', name: 'Finurlig geografi', gen: 'static', questions: geoTricky },
      // «Hvilket lands nordligste punkt ligger lengst sør?» – regnet ut fra kartdata (tools/build-outlines.js → extents.json)
      { id: 'ytterpunkter', name: 'Lengst nord, sør, øst og vest', gen: 'static', questions: geoExtremes(read('countries.json', []), read('extents.json', {}), 40) },
      { id: 'rommet', name: 'Verdensrommet', gen: 'static', questions: K.rommet },
      { id: 'kroppen', name: 'Kroppen', gen: 'static', questions: K.kroppen },
      { id: 'norge', name: 'Norge', gen: 'static', questions: K.norge },
      { id: 'teknologi', name: 'Teknologi', gen: 'static', questions: K.teknologi },
    ],
  });

  // ---------- Sport ----------
  write('sport', {
    id: 'sport', name: 'Sport', icon: '⚽', order: 5.5, info: 'Hvor hører klubben hjemme? Hjemmebaner, utøvere og sportskunnskap.',
    tables: { klubber: sport.clubs, utovere: sport.athletes },
    variants: [
      { id: 'fotball-by', name: 'Fotballklubber', gen: 'choice', table: 'klubber', where: { sport: 'fotball', guess: true }, text: 'I hvilken by hører fotballklubben {name} hjemme?', answer: 'city', groups: ['country'], answerText: '{city} ({country})', weight: 2 },
      { id: 'hockey-by', name: 'Ishockeyklubber', gen: 'choice', table: 'klubber', where: { sport: 'ishockey', guess: true }, text: 'I hvilken by hører ishockeylaget {name} hjemme?', answer: 'city', groups: ['country'], answerText: '{city} ({country})' },
      { id: 'lag-idrett', name: 'Hvilken idrett? (lag i USA og Canada)', gen: 'choice', table: 'klubber', where: { region: 'Nord-Amerika' }, text: 'Hvilken idrett spiller {name}?', answer: 'sportName', answerText: '{sportName} – {city}' },
      // Kart uten stedsnavn – ellers står svaret på kartet
      { id: 'klubb-kart', name: 'Klubben på kartet', gen: 'map', table: 'klubber', text: 'Sett nålen der {name} ({sport}) hører hjemme!', answerText: '{name} – {city}, {country}', mapTiles: 'blank', mapView: { center: [48, -30], zoom: 2 } },
      { id: 'stadion', name: 'Hjemmebanen', gen: 'choice', table: 'klubber', requires: ['stadium'], text: 'Hva heter hjemmebanen til {name}?', answer: 'stadium', groups: ['country'], answerText: '{stadium} ({city})' },
      { id: 'utover', name: 'Hvilken idrett?', gen: 'choice', table: 'utovere', text: 'Hvilken idrett er {name} kjent for?', answer: 'sport', groups: ['group'] },
      { id: 'kunnskap', name: 'Sportsquiz', gen: 'static', questions: [...S.sport, ...K.sport] },
    ],
  });

  // ---------- Gjett tallet ----------
  // Avstand i luftlinje mellom byer (regnet ut her) og folketall
  const hav = (a, b) => { const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2; return 6371 * 2 * Math.asin(Math.sqrt(x)); };
  const pairs = [];
  // I tillegg til byene i places.js: hovedstedene i de 50 folkerikeste landene som ikke allerede er med
  const popAll = require('./content/population');
  const cityNames = new Set(cities.map(c => c.name));
  const capitals = read('countries.json', []).filter(c => c.capital && c.lat != null && !cityNames.has(c.capital))
    .sort((a, b) => (popAll[b.name] || 0) - (popAll[a.name] || 0)).slice(0, 50)
    .map(c => ({ name: c.capital, lat: c.lat, lon: c.lon }));
  const distCities = [...cities, ...capitals];
  for (let i = 0; i < distCities.length; i++) for (let j = i + 1; j < distCities.length; j++) {
    const a = distCities[i], b = distCities[j];
    if (a.name === 'Machu Picchu' || b.name === 'Machu Picchu') continue;
    const km = hav(a, b);
    if (km > 150) pairs.push({ key: a.name + '|' + b.name, a: a.name, b: b.name, km: Math.round(km / 10) * 10 });
  }
  const pop = require('./content/population');
  const popRows = Object.entries(pop).map(([name, mill]) => ({ key: name, name, mill }));
  write('gjett', {
    id: 'gjett', name: 'Gjett tallet', icon: '📏', order: 6, info: 'Lengde, høyde, avstand og folketall i land og regioner. Nærmest får mest!',
    tables: { tall: S.numbers, avstand: pairs, folk: popRows },
    variants: [
      { id: 'tall', name: 'Gjett tallet', gen: 'number', table: 'tall', text: '{text}', answer: 'answer', unit: '{unit}', weight: 2 },
      { id: 'avstand', name: 'Luftlinje', gen: 'number', table: 'avstand', text: 'Hvor langt er det i luftlinje fra {a} til {b}?', answer: 'km', unit: 'km' },
      { id: 'folk', name: 'Folketall', gen: 'number', table: 'folk', text: 'Hvor mange millioner innbyggere har {name} (ca.)?', answer: 'mill', unit: 'millioner' },
      { id: 'sorter', name: 'Størst først', gen: 'order', table: 'folk', count: 4, minRatio: 1.6, text: 'Sorter stedene etter folketall – færrest først!', label: '{name}', value: 'mill', unit: 'mill.' },
    ],
  });

  // ---------- Kunst ----------
  const artRows = art.map(a => ({ ...a, key: a.wiki, image: img(a.wiki) })).filter(a => a.image);
  write('kunst', {
    id: 'kunst', name: 'Kunst', icon: '🎨', order: 7, info: 'Kjente malerier – avslørt litt etter litt.',
    tables: { malerier: artRows },
    variants: [
      { id: 'maleri', name: 'Hvilket maleri?', gen: 'choice', table: 'malerier', text: 'Hvilket maleri er dette?', media: { kind: 'image', src: '{image}', reveal: 'pixelate', levels: 5 }, answer: 'name', answerText: '{name} – {artist}' },
      { id: 'kunstner', name: 'Hvem malte?', gen: 'choice', table: 'malerier', text: 'Hvem malte dette?', media: { kind: 'image', src: '{image}', reveal: 'blocks', levels: 4 }, answer: 'artist', answerText: '{name} – {artist}' },
      { id: 'detalj', name: 'Detaljen', gen: 'choice', table: 'malerier', text: 'Et lite utsnitt – hvilket maleri?', media: { kind: 'image', src: '{image}', reveal: 'zoom', zoom: 10, levels: 5 }, answer: 'name', answerText: '{name} – {artist}' },
      { id: 'aar', name: 'Når ble det malt?', gen: 'number', table: 'malerier', text: 'Hvilket år ble «{name}» malt?', media: { kind: 'image', src: '{image}' }, answer: 'year', answerText: '{year} – {name} av {artist}' },
    ],
  });

  // ---------- Kjente steder ----------
  const lmRows = landmarks.map(l => ({ ...l, key: l.wiki, image: img(l.wiki) }));
  write('steder', {
    id: 'steder', name: 'Kjente steder', icon: '🗺️', order: 8, info: 'Landemerker fra bakken og fra lufta – og hvor i all verden er vi?',
    tables: { landemerker: lmRows, byer: cities.map(c => ({ ...c, key: c.name })), norge: norway },
    variants: [
      { id: 'bilde', name: 'Bit for bit', gen: 'choice', table: 'landemerker', requires: ['image'], text: 'Hvilket landemerke?', media: { kind: 'image', src: '{image}', reveal: 'blocks', levels: 5 }, answer: 'name', groups: ['group'], answerText: '{name}, {city}' },
      { id: 'lufta', name: 'Fra lufta', gen: 'choice', table: 'landemerker', text: 'Vi zoomer inn – hva er det?', media: { kind: 'satellite', lat: '{lat}', lon: '{lon}', zoomFrom: 11, zoomTo: 17, levels: 5 }, answer: 'name', groups: ['group'], answerText: '{name}, {city}' },
      { id: 'hvor', name: 'Hvor ligger det?', gen: 'map', table: 'landemerker', requires: ['image'], text: 'Hvor i verden ligger dette?', media: { kind: 'image', src: '{image}' }, answerText: '{name}, {city}' },
      { id: 'verden', name: 'Hvor i verden?', gen: 'map', table: 'byer', text: 'Hvor i verden er vi?', media: { kind: 'satellite', lat: '{lat}', lon: '{lon}', zoomFrom: 15, zoomTo: 11, levels: 3 }, answerText: '{name}, {country}' },
      // Kart uten stedsnavn – ellers står svaret på kartet
      { id: 'norge', name: 'Hvor i Norge?', gen: 'map', table: 'norge', text: 'Hvor i Norge ligger {label}?', answerText: '{name}', mapView: { center: [65, 17.5], zoom: 4 }, mapTiles: 'blank', weight: 2 },
      { id: 'by', name: 'Hvilken by?', gen: 'choice', table: 'byer', text: 'Hvilken by ser vi ovenfra?', media: { kind: 'satellite', lat: '{lat}', lon: '{lon}', zoomFrom: 16, zoomTo: 12, levels: 4 }, answer: 'name', answerText: '{name}, {country}' },
    ],
  });

  // ---------- Historie ----------
  const evRows = events.map(e => ({ ...e, key: e.wiki + e.year, photo: photo(e.wiki), era: e.year < 1800 ? 'gammel' : e.year < 1950 ? 'tidlig' : e.year < 1990 ? 'midt' : 'ny' }));
  const tmRows = tm.map(t => ({ ...t, key: String(t.year), image: img(t.wiki) })).filter(t => t.image);
  write('historie', {
    id: 'historie', name: 'Historie', icon: '📜', order: 9, info: 'Tidslinjer, tidsmaskin, kart og kuriosa fra historien.',
    tables: { hendelser: evRows, tidsmaskin: tmRows, taler: audioClips.speeches, foerNaa: audioClips.oldPhotos },
    variants: [
      { id: 'tidslinje', name: 'Tidslinja', gen: 'order', table: 'hendelser', count: 4, text: 'Sett i riktig rekkefølge – eldst først!', label: '{name}', value: 'year', weight: 2 },
      { id: 'tidsmaskin', name: 'Tidsmaskinen', gen: 'number', table: 'tidsmaskin', text: 'Tidsmaskinen: hvilket år er vi i?', timer: 36,
        media: { kind: 'multi', parts: [{ kind: 'spotify', track: '{song}', start: 30, clip: 12 }, { kind: 'image', src: '{image}' }, { kind: 'text', text: '{headline}' }] },
        answer: 'year', answerText: '{year} – {event}', weight: 2 },
      { id: 'aar', name: 'Hvilket år?', gen: 'number', table: 'hendelser', text: 'Hvilket år: {name}?', answer: 'year', answerText: '{year} – {name}' },
      { id: 'aar-valg', name: 'Hvilket år? (flervalg)', gen: 'choice', table: 'hendelser', text: 'Når skjedde dette: {name}?', answer: 'year', yearChoices: true, answerText: '{year} – {name}' },
      { id: 'hvor', name: 'Hvor skjedde det?', gen: 'map', table: 'hendelser', requires: ['lat'], text: 'Hvor skjedde dette: {name} ({year})?', answerText: '{place}' },
      { id: 'bilde', name: 'Hva skjedde her?', gen: 'choice', table: 'hendelser', requires: ['photo'], text: 'Hvilken hendelse viser bildet?', media: { kind: 'image', src: '{photo}', reveal: 'blocks', levels: 3 }, answer: 'name', groups: ['era'], answerText: '{name} ({year})' },
      { id: 'sant', name: 'Sant eller usant?', gen: 'static', questions: S.trueFalse },
      { id: 'avis', name: 'Avisforsiden', gen: 'static', questions: S.headlines },
      ...(audioClips.speeches.length ? [{ id: 'lyd', name: 'Hør historien', gen: 'choice', table: 'taler', text: 'Lytt! Hvem er dette?', media: { kind: 'audio', src: '{src}', start: '{start}', steps: [20] }, answer: 'who', answerText: '{who}: {what} ({year})' },
        { id: 'lyd-hva', name: 'Hva hører vi?', gen: 'choice', table: 'taler', text: 'Lytt! Hva er dette opptaket?', media: { kind: 'audio', src: '{src}', start: '{start}', steps: [20] }, answer: 'what', answerText: '{who}: {what} ({year})' }] : []),
      ...(audioClips.oldPhotos.length ? [{ id: 'foer-naa', name: 'Før og nå', gen: 'map', table: 'foerNaa', text: 'Et gammelt bilde – og samme sted i dag. Hvor er vi?',
        media: { kind: 'multi', parts: [{ kind: 'image', src: '{old}' }, { kind: 'satellite', lat: '{lat}', lon: '{lon}', zoomFrom: 16 }] }, answerText: '{name} ({year} og i dag)' }] : []),
    ],
  });

  // ---------- Språk ----------
  write('sprak', {
    id: 'sprak', name: 'Språk og ordtak', icon: '💬', order: 10, info: 'Rare ord, ordtak, hvor ordene kommer fra – og «takk» på mange språk.',
    tables: { ord: lang.words.map(w => ({ ...w, key: w.word })), ordtak: lang.proverbs, opphav: lang.origins,
      takk: lang.thanks.map(t => ({ ...t, key: t.word })), laan: lang.loanwords.map(l => ({ ...l, key: l.word })),
      venner: lang.falseFriends.map(f => ({ ...f, adj: f.lang === 'svensk' ? 'svenske' : 'danske' })) },
    variants: [
      { id: 'ord', name: 'Hva betyr ordet?', gen: 'choice', table: 'ord', text: 'Hva betyr «{word}»?', answer: 'meaning', answerText: '{word}: {meaning}', weight: 2 },
      { id: 'ordtak', name: 'Fullfør ordtaket', gen: 'choice', table: 'ordtak', text: 'Fullfør ordtaket: «{start} …»', answer: 'end', answerText: '{start} {end}' },
      { id: 'opphav', name: 'Hvor kommer ordet fra?', gen: 'choice', table: 'opphav', text: 'Hvor kommer ordet «{word}» fra – hva betydde det opprinnelig?', answer: 'origin', answerText: '{word}: «{origin}» – {note}', weight: 2 },
      { id: 'takk', name: '«Takk» på mange språk', gen: 'choice', table: 'takk', text: '«{word}» betyr «takk». På hvilket språk?', answer: 'lang', groups: ['region'] },
      { id: 'laan', name: 'Lånord', gen: 'choice', table: 'laan', text: 'Ordet «{word}» kommer opprinnelig fra hvilket språk?', answer: 'lang' },
      { id: 'venner', name: 'Falske venner', gen: 'choice', table: 'venner', text: 'Hva betyr det {adj} ordet «{word}»?', answer: 'meaning', answerText: '{word} ({lang}) = {meaning}' },
    ],
  });

  // ---------- Flagg og nasjonalsanger ----------
  const outlines = read('outlines.json', {});   // fra tools/build-outlines.js
  const countries = read('countries.json', []).map(c => ({ key: c.en, name: c.name, region: c.region, look: c.look, capital: c.capital, lat: c.lat, lon: c.lon, flag: c.flag, anthem: c.anthem, outline: outlines[c.en] }));
  write('flagg', {
    id: 'flagg', name: 'Flagg og nasjonalsanger', icon: '🏳️', order: 11, info: 'Kjenn igjen flagg, omriss av land, hovedsteder – og nasjonalsanger!',
    tables: { land: countries },
    variants: [
      { id: 'flagg', name: 'Hvilket land?', gen: 'choice', table: 'land', requires: ['flag'], text: 'Hvilket land har dette flagget?', media: { kind: 'image', src: '{flag}' }, answer: 'name', groups: ['look', 'region'], weight: 2 },
      { id: 'flagg-bit', name: 'Flagget bit for bit', gen: 'choice', table: 'land', requires: ['flag'], text: 'Flagget avsløres bit for bit – hvilket land?', media: { kind: 'image', src: '{flag}', reveal: 'blocks', levels: 4 }, answer: 'name', groups: ['look', 'region'] },
      { id: 'omriss', name: 'Omriss av land', gen: 'choice', table: 'land', requires: ['outline'], text: 'Hvilket land har denne formen?', media: { kind: 'image', src: '{outline}' }, answer: 'name', groups: ['region'], weight: 2 },
      { id: 'hovedstad', name: 'Hovedstaden', gen: 'choice', table: 'land', requires: ['flag'], text: 'Hva er hovedstaden i {name}?', media: { kind: 'image', src: '{flag}' }, answer: 'capital', groups: ['region'] },
      { id: 'kart', name: 'Hvor ligger landet?', gen: 'map', table: 'land', requires: ['flag'], text: 'Sett nålen i landet med dette flagget!', media: { kind: 'image', src: '{flag}' }, answerText: '{name} (hovedstad {capital})' },
      { id: 'sang', name: 'Nasjonalsang', gen: 'choice', table: 'land', requires: ['anthem'], text: 'Hvilket lands nasjonalsang er dette?', media: { kind: 'audio', src: '{anthem}', start: 0, steps: [25] }, answer: 'name', groups: ['region'], weight: 2 },
    ],
  });

  // ---------- Kjente ansikter (ny kategori) ----------
  const pplRows = people.map(p => ({ ...p, key: p.wiki, image: img(p.wiki) })).filter(p => p.image);
  write('ansikter', {
    id: 'ansikter', name: 'Kjente ansikter', icon: '🕵️', order: 12, info: 'Hvem skjuler seg bak pikslene?',
    tables: { personer: pplRows },
    variants: [
      { id: 'piksel', name: 'Pikselert', gen: 'choice', table: 'personer', text: 'Hvem er dette?', media: { kind: 'image', src: '{image}', reveal: 'pixelate', levels: 5 }, answer: 'name', same: ['kjonn'], groups: ['group'], weight: 2 },
      { id: 'bit', name: 'Bit for bit', gen: 'choice', table: 'personer', text: 'Hvem er dette?', media: { kind: 'image', src: '{image}', reveal: 'blocks', levels: 5 }, answer: 'name', same: ['kjonn'], groups: ['group'] },
      { id: 'uskarp', name: 'Uskarpt', gen: 'choice', table: 'personer', text: 'Hvem er dette?', media: { kind: 'image', src: '{image}', reveal: 'blur', levels: 5 }, answer: 'name', same: ['kjonn'], groups: ['group'] },
    ],
  });
  // ---------- Logoer og merker ----------
  // Logoene slås opp av tools/build-logos.js (frie filer fra Commons) -> out/logos.json
  const logos = read('logos.json', {});
  // «Hvilket merke er dette?» bruker bare logoer UTEN merkenavnet (symbolet alene), valgt for hånd etter
  // tools/build-symbols.js + øyekontroll (content/brands.js: marks). Ordmerker (Coca-Cola, IKEA …) brukes bare der
  // navnet står i spørsmålet uansett (land, grunnlagt). Småbilder (640 px) slås opp én gang -> out/marks.json
  const markCache = read('marks.json', {});
  const needMarks = Object.entries(marks).filter(([k, f]) => k !== 'alt' && !(f in markCache)).map(([, f]) => f);
  if (needMarks.length) {
    const info = await fileInfo(needMarks, 640);
    for (const f of needMarks) markCache[f] = info[f] ? (info[f].thumb || info[f].url) : null;
    fs.writeFileSync(path.join(OUT, 'marks.json'), JSON.stringify(markCache, null, 1));
  }
  const LOGO = (reveal, extra = {}, src = '{logo}') => ({ kind: 'image', src, bg: '#ffffff', ...(reveal ? { reveal, levels: 5 } : {}), ...extra });
  const MARK = (reveal, extra = {}) => LOGO(reveal, extra, '{mark}');
  const brandRows = brands.map(b => ({ ...b, key: b.name, logo: badLogos.includes(b.name) ? null : logos[b.wiki]?.url || null, mark: (marks[b.name] && markCache[marks[b.name]]) || null }));
  write('logoer', {
    id: 'logoer', name: 'Logoer og merker', icon: '™️', order: 13, info: 'Kjenner dere igjen logoen før den er helt skarp?',
    tables: { merker: brandRows, navn: brandNames },
    variants: [
      { id: 'piksel', name: 'Pikselert logo', gen: 'choice', table: 'merker', requires: ['mark'], text: 'Hvilket merke er dette?', media: MARK('pixelate'), answer: 'name', groups: ['group', 'country'], weight: 2 },
      { id: 'detalj', name: 'Logo-detaljen', gen: 'choice', table: 'merker', requires: ['mark'], text: 'Et lite utsnitt – hvilken logo?', media: MARK('zoom', { zoom: 6 }), answer: 'name', groups: ['group'] },
      { id: 'uskarp', name: 'Uskarp logo', gen: 'choice', table: 'merker', requires: ['mark'], text: 'Hvilket merke er dette?', media: MARK('blur'), answer: 'name', groups: ['group'] },
      { id: 'slagord', name: 'Slagordet', gen: 'choice', table: 'merker', requires: ['slogan'], text: '«{slogan}» – hvilket merke?', answer: 'name', groups: ['group'] },
      // Ingen logo med navnet i noe logospørsmål: merker med symbol viser symbolet, de andre vises uten bilde
      { id: 'land', name: 'Hvor kommer merket fra?', gen: 'choice', table: 'merker', requires: ['mark'], text: 'Fra hvilket land kommer {name}?', media: MARK(null), answer: 'country', groups: ['region'] },
      { id: 'land-tekst', name: 'Hvor kommer merket fra?', gen: 'choice', table: 'merker', requires: ['logo'], text: 'Fra hvilket land kommer {name}?', answer: 'country', groups: ['region'] },
      { id: 'aar', name: 'Når ble det grunnlagt?', gen: 'number', table: 'merker', requires: ['mark', 'year'], text: 'Hvilket år ble {name} grunnlagt?', media: MARK(null), answer: 'year', unit: '', answerText: '{name}: {year}' },
      { id: 'aar-tekst', name: 'Når ble det grunnlagt?', gen: 'number', table: 'merker', requires: ['logo', 'year'], text: 'Hvilket år ble {name} grunnlagt?', answer: 'year', unit: '', answerText: '{name}: {year}' },
      { id: 'tidslinje', name: 'Eldst først', gen: 'order', table: 'merker', requires: ['year'], text: 'Sorter merkene – eldst først!', label: '{name}', value: 'year', count: 4, minRatio: 1.004 },
      { id: 'navn', name: 'Hva betyr navnet?', gen: 'choice', table: 'navn', text: 'Hva betyr – eller står – navnet «{name}» for?', answer: 'meaning', answerText: '{name}: {meaning}' },
    ],
  });

  // ---------- Bløff (skriv en løgn, finn sannheten) ----------
  // ---------- Skriv svaret ----------
  // Lagene skriver svaret på mobilen. Små skrivefeil godtas, og andre svar i samme tabell (Irland/Island) regnes som feil.
  const enName = (c) => String(c.key).replace(/^the /, '');
  write('skriv', {
    id: 'skriv', name: 'Skriv svaret', icon: '✍️', order: 4.5, info: 'Ingen alternativer – skriv svaret på mobilen! Små skrivefeil er lov.',
    tables: {
      land: countries.map(c => ({ ...c, alt: [...new Set([enName(c), ...(W.countryAlt[c.name] || [])])].filter(a => a !== c.name) })),
      hovedsteder: countries.filter(c => c.capital !== c.name).map(c => ({ ...c, alt: W.capitalAlt[c.capital] || [] })),
      personer: W.personAlts(pplRows),
      merker: brandRows.filter(b => b.mark).map(b => ({ ...b, alt: marks.alt?.[b.name] || [] })),
      anagram: W.anagrams(),
    },
    variants: [
      { id: 'kunnskap', name: 'Allmennkunnskap', gen: 'static', questions: W.questions, weight: 2 },
      { id: 'hovedstad', name: 'Hovedstaden', gen: 'text', table: 'hovedsteder', requires: ['flag'], text: 'Hva er hovedstaden i {name}?', media: { kind: 'image', src: '{flag}' }, answer: 'capital', answerText: '{capital} ({name})' },
      { id: 'flagg', name: 'Hvilket land? (flagg)', gen: 'text', table: 'land', requires: ['flag'], text: 'Hvilket land har dette flagget?', media: { kind: 'image', src: '{flag}' }, answer: 'name' },
      { id: 'omriss', name: 'Hvilket land? (omriss)', gen: 'text', table: 'land', requires: ['outline'], text: 'Hvilket land har denne formen?', media: { kind: 'image', src: '{outline}' }, answer: 'name' },
      { id: 'ansikt', name: 'Hvem er dette?', gen: 'text', table: 'personer', text: 'Hvem er dette? (etternavn holder)', media: { kind: 'image', src: '{image}', reveal: 'blur', levels: 5 }, answer: 'name' },
      { id: 'logo', name: 'Hvilket merke?', gen: 'text', table: 'merker', requires: ['mark'], text: 'Hvilket merke er dette?', media: MARK('pixelate'), answer: 'name' },
      { id: 'anagram', name: 'Anagram', gen: 'text', table: 'anagram', text: 'Stokk om bokstavene – det er {kind}:  {mixed}', answer: 'word' },
    ],
  });

  const bq = (text, [, answer, accept, fakes]) => ({ text, mode: 'bluff', answer, accept, fakes });
  // Bløff er en egen spillvariant (velges på landingssiden): kategoriene har game: 'bloff'
  write('bloff-fakta', {
    id: 'bloff-fakta', game: 'bloff', name: 'Rare fakta', icon: '🤯', order: 1,
    info: 'Sant eller oppspinn? Skriv en troverdig løgn – og finn sannheten blant de andres!',
    variants: [{ id: 'fakta', name: 'Rare fakta', gen: 'static', questions: bluff.facts.map(f => bq(f[0], f)) }],
  });
  write('bloff-musikk', {
    id: 'bloff-musikk', game: 'bloff', name: 'Musikkfakta', icon: '🎸', order: 3,
    info: 'Rare historier om artister og låter – hva er sant?',
    variants: [{ id: 'musikk', name: 'Musikkfakta', gen: 'static', questions: bluff.music.map(f => bq(f[0], f)) }],
  });
  write('bloff-ord', {
    id: 'bloff-ord', game: 'bloff', name: 'Rare ord', icon: '📖', order: 2,
    info: 'Hva betyr ordet? Finn på en forklaring som høres ekte ut!',
    variants: [{ id: 'ord', name: 'Hva betyr ordet?', gen: 'static', questions: bluff.words.map(w => bq(`Hva betyr «${w[0]}»?`, w)) }],
  });

  const n = (t) => t.length;
  console.log(`Rader: hendelser ${n(evRows)} (med bilde ${evRows.filter(e => e.photo).length}), tidsmaskin ${n(tmRows)}, personer ${n(pplRows)}, malerier ${n(artRows)}, landemerker ${lmRows.filter(l => l.image).length}/${n(lmRows)}, land ${n(countries)} (sang ${countries.filter(c => c.anthem).length}), videoer ${n(videos)}`);
})();
