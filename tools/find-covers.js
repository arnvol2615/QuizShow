// Finner rare coverversjoner på Spotify fra kandidatlista under og skriver tools/content/covers2.json
// (bare spor som finnes, spilles av riktig coverartist og har riktig tittel). covers.js tar dem med.
// Bruker spotify-token.json – start serveren og åpne TV-siden hvis den er utløpt.
// Kjør: node tools/find-covers.js, deretter node tools/build-bank.js
const fs = require('fs');
const path = require('path');

const token = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'spotify-token.json'), 'utf8'));
if (!token.access || Date.now() > token.expiresAt) { console.error('Spotify-tokenet er utløpt – start serveren og åpne TV-siden, så fornyes det.'); process.exit(1); }

// [coverartist, tittel, originalartist, tiår]
const CANDIDATES = [
  ['Pat Boone', 'Enter Sandman', 'Metallica', 1990], ['Pat Boone', 'Smoke on the Water', 'Deep Purple', 1970], ['Pat Boone', 'Paradise City', "Guns N' Roses", 1980],
  ['Pat Boone', 'Crazy Train', 'Ozzy Osbourne', 1980], ['Pat Boone', 'Holy Diver', 'Dio', 1980], ['Pat Boone', 'Panama', 'Van Halen', 1980],
  ['Pat Boone', 'Love Hurts', 'Nazareth', 1970], ['Pat Boone', "You've Got Another Thing Comin'", 'Judas Priest', 1980], ['Pat Boone', 'It\'s a Long Way to the Top (If You Wanna Rock \'n\' Roll)', 'AC/DC', 1970],
  ['Paul Anka', 'Smells Like Teen Spirit', 'Nirvana', 1990], ['Paul Anka', 'Jump', 'Van Halen', 1980], ['Paul Anka', "It's My Life", 'Bon Jovi', 2000],
  ['Paul Anka', 'The Way You Make Me Feel', 'Michael Jackson', 1980], ['Paul Anka', 'Eye of the Tiger', 'Survivor', 1980], ['Paul Anka', 'Hello', 'Lionel Richie', 1980],
  ['Paul Anka', 'Everybody Hurts', 'R.E.M.', 1990], ['Paul Anka', 'Blackhole Sun', 'Soundgarden', 1990], ['Paul Anka', 'Waiting for a Girl Like You', 'Foreigner', 1980],
  ['William Shatner', 'Common People', 'Pulp', 1990], ['William Shatner', 'Rocket Man', 'Elton John', 1970], ['William Shatner', 'Lucy in the Sky with Diamonds', 'The Beatles', 1960],
  ['William Shatner', 'Mr. Tambourine Man', 'Bob Dylan', 1960], ['William Shatner', 'Bohemian Rhapsody', 'Queen', 1970], ['William Shatner', 'Space Oddity', 'David Bowie', 1960],
  ['Johnny Cash', 'Hurt', 'Nine Inch Nails', 1990], ['Johnny Cash', 'Personal Jesus', 'Depeche Mode', 1980], ['Johnny Cash', 'One', 'U2', 1990], ['Johnny Cash', 'Rusty Cage', 'Soundgarden', 1990],
  ['Gary Jules', 'Mad World', 'Tears for Fears', 1980], ['Tori Amos', 'Smells Like Teen Spirit', 'Nirvana', 1990],
  ['Richard Cheese', 'Gin and Juice', 'Snoop Dogg', 1990], ['Richard Cheese', 'Baby Got Back', 'Sir Mix-a-Lot', 1990], ['Richard Cheese', 'Enter Sandman', 'Metallica', 1990],
  ['Richard Cheese', 'Smells Like Teen Spirit', 'Nirvana', 1990], ['Richard Cheese', 'Welcome to the Jungle', "Guns N' Roses", 1980],
  ['Richard Cheese', 'Chop Suey!', 'System of a Down', 2000], ['Richard Cheese', 'Last Resort', 'Papa Roach', 2000], ['Richard Cheese', 'Creep', 'Radiohead', 1990],
  ['Richard Cheese', 'Bohemian Rhapsody', 'Queen', 1970], ['Richard Cheese', 'Down Under', 'Men at Work', 1980], ['Richard Cheese', 'Ice Ice Baby', 'Vanilla Ice', 1990],
  ['Hayseed Dixie', 'Highway to Hell', 'AC/DC', 1970], ['Hayseed Dixie', 'You Shook Me All Night Long', 'AC/DC', 1980], ['Hayseed Dixie', 'Ace of Spades', 'Motörhead', 1980],
  ['Hayseed Dixie', 'Bohemian Rhapsody', 'Queen', 1970], ['Hayseed Dixie', 'Walk This Way', 'Aerosmith', 1970], ['Hayseed Dixie', 'Fat Bottomed Girls', 'Queen', 1970],
  ['Hayseed Dixie', 'Back in Black', 'AC/DC', 1980], ['Hayseed Dixie', 'War Pigs', 'Black Sabbath', 1970], ['Hayseed Dixie', 'Holiday', 'Green Day', 2000],
  ['Hayseed Dixie', 'Roxanne', 'The Police', 1970], ['Hayseed Dixie', 'Hells Bells', 'AC/DC', 1980], ['Hayseed Dixie', 'Duelling Banjos', 'Arthur Smith', 1950],
  ['Me First and the Gimme Gimmes', 'Uptown Girl', 'Billy Joel', 1980], ['Me First and the Gimme Gimmes', 'I Will Survive', 'Gloria Gaynor', 1970],
  ['Me First and the Gimme Gimmes', 'Take Me Home, Country Roads', 'John Denver', 1970], ['Me First and the Gimme Gimmes', 'Stand by Me', 'Ben E. King', 1960],
  ['Me First and the Gimme Gimmes', 'Leaving on a Jet Plane', 'John Denver', 1960], ['Me First and the Gimme Gimmes', 'Sloop John B', 'The Beach Boys', 1960],
  ['Me First and the Gimme Gimmes', 'Over the Rainbow', 'Judy Garland', 1930], ['Me First and the Gimme Gimmes', 'Don\'t Leave Me This Way', 'Thelma Houston', 1970],
  ['Me First and the Gimme Gimmes', 'Hello', 'Adele', 2010], ['Me First and the Gimme Gimmes', 'Straight Up', 'Paula Abdul', 1980],
  ['Nouvelle Vague', 'Love Will Tear Us Apart', 'Joy Division', 1980], ['Nouvelle Vague', "Just Can't Get Enough", 'Depeche Mode', 1980],
  ['Nouvelle Vague', 'Dancing with Myself', 'Billy Idol', 1980], ['Nouvelle Vague', 'Teenage Kicks', 'The Undertones', 1970], ['Nouvelle Vague', 'In a Manner of Speaking', 'Tuxedomoon', 1980],
  ['Nouvelle Vague', 'Making Plans for Nigel', 'XTC', 1970], ['Nouvelle Vague', 'Ever Fallen in Love (With Someone You Shouldn\'t\'ve)', 'Buzzcocks', 1970], ['Nouvelle Vague', 'Guns of Brixton', 'The Clash', 1970],
  ['2CELLOS', 'Smooth Criminal', 'Michael Jackson', 1980], ['2CELLOS', 'Thunderstruck', 'AC/DC', 1990], ['2CELLOS', 'Welcome to the Jungle', "Guns N' Roses", 1980],
  ['2CELLOS', 'With or Without You', 'U2', 1980], ['2CELLOS', 'Highway to Hell', 'AC/DC', 1970], ['2CELLOS', 'Viva la Vida', 'Coldplay', 2000],
  ['Apocalyptica', 'Enter Sandman', 'Metallica', 1990], ['Apocalyptica', 'Nothing Else Matters', 'Metallica', 1990], ['Apocalyptica', 'Seek & Destroy', 'Metallica', 1980],
  ['Gregorian', 'Boulevard of Broken Dreams', 'Green Day', 2000], ['Gregorian', 'The Sound of Silence', 'Simon & Garfunkel', 1960], ['Gregorian', 'Losing My Religion', 'R.E.M.', 1990],
  ['Gregorian', 'Wish You Were Here', 'Pink Floyd', 1970], ['Gregorian', 'Tears in Heaven', 'Eric Clapton', 1990],
  ['Leo Moracchioli', 'Africa', 'Toto', 1980], ['Leo Moracchioli', 'Hello', 'Adele', 2010], ['Leo Moracchioli', 'Rolling in the Deep', 'Adele', 2010],
  ['Leo Moracchioli', 'Toxic', 'Britney Spears', 2000], ['Leo Moracchioli', 'Poker Face', 'Lady Gaga', 2000], ['Leo Moracchioli', 'Barbie Girl', 'Aqua', 1990],
  ['Leo Moracchioli', 'Take On Me', 'a-ha', 1980], ['Leo Moracchioli', 'Despacito', 'Luis Fonsi', 2010], ['Leo Moracchioli', 'Shape of You', 'Ed Sheeran', 2010],
  ['Leo Moracchioli', 'Gangnam Style', 'PSY', 2010], ['Leo Moracchioli', 'Blue (Da Ba Dee)', 'Eiffel 65', 1990], ['Leo Moracchioli', 'Wonderwall', 'Oasis', 1990],
  ['Leo Moracchioli', 'Bad Guy', 'Billie Eilish', 2010], ['Leo Moracchioli', 'Billie Jean', 'Michael Jackson', 1980], ['Leo Moracchioli', 'Old Town Road', 'Lil Nas X', 2010],
  ['Scary Pockets', 'Toxic', 'Britney Spears', 2000], ['Scary Pockets', 'Creep', 'Radiohead', 1990], ['Scary Pockets', 'Bad Guy', 'Billie Eilish', 2010],
  ['Scary Pockets', 'Smells Like Teen Spirit', 'Nirvana', 1990], ['Scary Pockets', 'Africa', 'Toto', 1980], ['Scary Pockets', 'Hey Ya!', 'OutKast', 2000],
  ['Postmodern Jukebox', 'Seven Nation Army', 'The White Stripes', 2000], ['Postmodern Jukebox', 'Royals', 'Lorde', 2010], ['Postmodern Jukebox', 'Umbrella', 'Rihanna', 2000],
  ['Postmodern Jukebox', 'Zombie', 'The Cranberries', 1990], ['Postmodern Jukebox', 'Toxic', 'Britney Spears', 2000], ['Postmodern Jukebox', 'Bad Romance', 'Lady Gaga', 2000],
  ['Postmodern Jukebox', 'Somebody That I Used to Know', 'Gotye', 2010], ['Postmodern Jukebox', 'Take On Me', 'a-ha', 1980], ['Postmodern Jukebox', 'Wonderwall', 'Oasis', 1990],
  ['Postmodern Jukebox', 'Habits (Stay High)', 'Tove Lo', 2010], ['Postmodern Jukebox', 'Shake It Off', 'Taylor Swift', 2010], ['Postmodern Jukebox', 'Mr. Brightside', 'The Killers', 2000],
  ['Vitamin String Quartet', 'Bad Guy', 'Billie Eilish', 2010], ['Vitamin String Quartet', 'Smells Like Teen Spirit', 'Nirvana', 1990], ['Vitamin String Quartet', 'Mr. Brightside', 'The Killers', 2000],
  ['Vitamin String Quartet', 'Thunderstruck', 'AC/DC', 1990], ['Vitamin String Quartet', 'Paint It Black', 'The Rolling Stones', 1960], ['Vitamin String Quartet', 'Blinding Lights', 'The Weeknd', 2010],
  ['Vitamin String Quartet', 'Seven Nation Army', 'The White Stripes', 2000], ['Vitamin String Quartet', 'Uptown Funk', 'Mark Ronson', 2010], ['Vitamin String Quartet', 'Thriller', 'Michael Jackson', 1980],
  ['Vitamin String Quartet', 'Africa', 'Toto', 1980], ['Vitamin String Quartet', 'Creep', 'Radiohead', 1990], ['Vitamin String Quartet', 'Levitating', 'Dua Lipa', 2020],
  ['Rockabye Baby!', 'Sweet Child O\' Mine', "Guns N' Roses", 1980], ['Rockabye Baby!', 'Enter Sandman', 'Metallica', 1990], ['Rockabye Baby!', 'Wonderwall', 'Oasis', 1990],
  ['Rockabye Baby!', 'Stairway to Heaven', 'Led Zeppelin', 1970], ['Rockabye Baby!', 'Back in Black', 'AC/DC', 1980], ['Rockabye Baby!', 'Hey Jude', 'The Beatles', 1960],
  ['Rockabye Baby!', 'Billie Jean', 'Michael Jackson', 1980], ['Rockabye Baby!', 'Single Ladies (Put a Ring on It)', 'Beyoncé', 2000], ['Rockabye Baby!', 'Shake It Off', 'Taylor Swift', 2010],
  ['Rockabye Baby!', 'Paranoid Android', 'Radiohead', 1990], ['Rockabye Baby!', 'Seven Nation Army', 'The White Stripes', 2000], ['Rockabye Baby!', 'Thunderstruck', 'AC/DC', 1990],
  ['The Piano Guys', 'Let It Go', 'Idina Menzel', 2010], ['The Piano Guys', 'What Makes You Beautiful', 'One Direction', 2010], ['The Piano Guys', 'Titanium', 'David Guetta', 2010],
  ['Dread Zeppelin', 'Black Dog', 'Led Zeppelin', 1970], ['Dread Zeppelin', 'Stairway to Heaven', 'Led Zeppelin', 1970], ['Dread Zeppelin', 'Immigrant Song', 'Led Zeppelin', 1970],
  ['Weezer', 'Africa', 'Toto', 1980], ['Weezer', 'Take On Me', 'a-ha', 1980], ['Weezer', 'Everybody Wants to Rule the World', 'Tears for Fears', 1980],
  ['Weezer', 'Billie Jean', 'Michael Jackson', 1980], ['Weezer', 'No Scrubs', 'TLC', 1990], ['Weezer', 'Paranoid', 'Black Sabbath', 1970],
  ['Disturbed', 'Land of Confusion', 'Genesis', 1980], ['Marilyn Manson', 'Sweet Dreams (Are Made of This)', 'Eurythmics', 1980], ['Marilyn Manson', 'Tainted Love', 'Soft Cell', 1980],
  ['Alien Ant Farm', 'Smooth Criminal', 'Michael Jackson', 1980], ['Limp Bizkit', 'Behind Blue Eyes', 'The Who', 1970], ['Limp Bizkit', 'Faith', 'George Michael', 1980],
  ['Orgy', 'Blue Monday', 'New Order', 1980], ['Gotthard', 'Hush', 'Joe South', 1960], ['Children of Bodom', 'Oops!... I Did It Again', 'Britney Spears', 2000],
  ['Children of Bodom', 'Antisocial', 'Trust', 1980], ['Hayseed Dixie', 'Livin\' on a Prayer', 'Bon Jovi', 1980],
  ['Tiny Tim', 'Stayin\' Alive', 'Bee Gees', 1970], ['The Bad Plus', 'Smells Like Teen Spirit', 'Nirvana', 1990], ['The Bad Plus', 'Iron Man', 'Black Sabbath', 1970],
  ['Hermes House Band', 'I Will Survive', 'Gloria Gaynor', 1970], ['Hermes House Band', 'Country Roads', 'John Denver', 1970], ['Hermes House Band', 'Live Is Life', 'Opus', 1980],
  ['Gregorian', 'Hallelujah', 'Leonard Cohen', 1980], ['Gregorian', 'Nothing Else Matters', 'Metallica', 1990], ['Gregorian', 'Viva la Vida', 'Coldplay', 2000],
  ['Pentatonix', 'Bohemian Rhapsody', 'Queen', 1970], ['Pentatonix', 'Hallelujah', 'Leonard Cohen', 1980],
];

const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const bare = (name) => name.replace(/\s*[\(\[][^\)\]]*[\)\]]/g, '').replace(/\s+-\s+.*$/, '').trim();
const sameTitle = (a, b) => { const x = norm(bare(a)), y = norm(bare(b)); return x === y || x.startsWith(y) || y.startsWith(x); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function search(q) {
  for (let tries = 0; tries < 3; tries++) {
    const r = await fetch('https://api.spotify.com/v1/search?' + new URLSearchParams({ q, type: 'track', limit: '10', market: 'from_token' }), { headers: { Authorization: 'Bearer ' + token.access } });
    if (r.status === 429) {
      const wait = Number(r.headers.get('retry-after')) || 2;
      if (wait > 30) throw new Error(`Spotify ber om pause i ${Math.round(wait / 60)} min – prøv igjen senere`);
      await sleep(wait * 1000); continue;
    }
    if (!r.ok) throw new Error('Spotify ' + r.status);
    return (await r.json()).tracks?.items || [];
  }
  return [];
}

(async () => {
  const have = new Set(require('./content/covers').map(c => c.uri));
  const out = [], missing = [];
  for (const [cover, title, artist, decade] of CANDIDATES) {
    const items = await search(`track:"${bare(title)}" artist:"${cover}"`);
    const hit = items.filter(t => t.is_playable !== false && t.artists.some(a => norm(a.name) === norm(cover)) && sameTitle(t.name, title) && !have.has(t.uri))
      .sort((a, b) => b.popularity - a.popularity)[0];
    if (hit) { have.add(hit.uri); out.push({ uri: hit.uri, title: bare(title), artist, decade, cover, key: 'cover-' + hit.id }); }
    else missing.push(`${cover} – ${title}`);
    await sleep(400);   // skånsomt – Spotify sperrer appen ved for mange kall
  }
  fs.writeFileSync(path.join(__dirname, 'content', 'covers2.json'), JSON.stringify(out, null, 1) + '\n');
  console.log(`Covers: fant ${out.length} av ${CANDIDATES.length}.` + (missing.length ? '\nUten treff:\n  ' + missing.join('\n  ') : ''));
})().catch(e => { console.error(e.message); process.exit(1); });
