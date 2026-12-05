# Partyquiz

Sosial quiz for ett rom: **storskjerm på TV-en**, **mobilen som buzzer/svarskjerm** og et **quizmasterpanel**.
Musikk fra Spotify (Premium), video fra YouTube, bilder som avsløres gradvis, og vanlige spørsmål.

## Kom i gang på en ny PC (Windows)

Du trenger: en PC koblet til TV-en (HDMI), internett, og at PC-en og alle mobilene er på **samme wifi**.

**1. Installer Node.js** (én gang)
Last ned «LTS» fra <https://nodejs.org> og installer med standardvalgene.

**2. Hent quizen**
Gå til <https://github.com/arnvol2615/QuizShow>, trykk den grønne **Code**-knappen → **Download ZIP**.
Pakk ut ZIP-fila, for eksempel til `Dokumenter\QuizShow`.
(Har du git: `git clone https://github.com/arnvol2615/QuizShow.git`)

**3. Åpne et terminalvindu i mappa**
Åpne den utpakkede mappa i Filutforsker (den som inneholder `server.js`), høyreklikk på et tomt område
og velg **Åpne i terminal**.

**4. Installer og start** – skriv i terminalen:

```
npm install
npm start
```

`npm install` trengs bare første gang (og etter oppdateringer). La terminalvinduet stå åpent mens dere spiller –
lukker du det, stopper quizen. Stopp med **Ctrl+C**.

**5. Tillat brannmuren**
Første gang spør Windows om Node.js skal få tilgang til nettverket: kryss av for **Private nettverk** og trykk
**Tillat**. Uten dette kommer ikke mobilene inn.

**6. Åpne quizen**
Åpne **<http://localhost:8080/>** i Chrome eller Edge på PC-en, velg spill og trykk **F11** for fullskjerm på TV-en.
Første gang spør TV-siden om Spotify – trykk **«Fortsett uten Spotify»** hvis du ikke har satt det opp (se under).

**7. Bli med**
Lagene skanner QR-koden på TV-en med mobilkameraet og skriver et lagnavn. Ferdig! 🎉

### Chromebook

1. Slå på Linux: Innstillinger → Om ChromeOS → Utviklere → **Linux-utviklingsmiljø**.
2. I Linux-terminalen: `sudo apt update && sudo apt install -y curl git`, deretter
   `curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/master/install.sh | bash`, lukk og åpne terminalen, og `nvm install --lts`.
3. Hent quizen med `git clone https://github.com/arnvol2615/QuizShow.git` (eller flytt den utpakkede ZIP-mappa til **Linux-filer** i Filer-appen),
   gå inn i mappa med `cd` og kjør `npm install` og `npm start`.
4. Innstillinger → Linux → **Viderekobling av porter**: legg til port **8080** og slå den på – ellers når ikke mobilene fram.
5. Åpne `http://localhost:8080/`. Linux på Chromebook kjører i en egen boks med en intern adresse, så startsiden ber deg
   skrive inn Chromebookens wifi-adresse (Innstillinger → Nettverk → Wifi → nettverket ditt). Den huskes til neste gang.
   Alternativt: `npm start -- --ip 192.168.1.50`.

   Har Linux-miljøet en global IPv6-adresse (vanlig på norske bredbånd), bruker QR-koden den automatisk.
   Da når mobilene quizen direkte, uten viderekobling av porter. Vil du styre adressen selv, start med
   `PUBLIC_HOST=192.168.1.50 npm run quiz`. Det kan også være et vertsnavn. En adresse du lagrer på startsiden, går foran IPv6.

Bare USB-C? En USB-C-til-HDMI-overgang virker på de fleste Chromebooker.

### Spotify (valgfritt – bare for musikkspørsmål)

Krever Spotify **Premium**. Uten Spotify virker alt annet (YouTube, bilder, Bløff …) – musikkspørsmålene hoppes bare over.

1. Gå til <https://developer.spotify.com/dashboard>, logg inn og trykk **Create app**.
2. Under **Redirect URIs** legger du inn nøyaktig `http://127.0.0.1:8080/tv` (ikke `localhost` – det godtar ikke Spotify).
3. Kryss av for **Web API** og **Web Playback SDK**, og lagre.
4. Kopier **Client ID**, lim den inn på TV-siden og logg inn med Spotify.

Innloggingen lagres på PC-en i `spotify-token.json` (den er privat og legges aldri ut på GitHub), så på en ny PC
må du logge inn på nytt. Samme app og Client ID kan brukes på flere PC-er.

### Hvis noe ikke virker

| Problem | Løsning |
|---|---|
| `npm` er ukjent kommando | Node.js er ikke installert – eller terminalen ble åpnet før installasjonen. Lukk terminalen og åpne en ny. |
| Mobilene får ikke opp siden | Sjekk at adressen under QR-koden er PC-ens wifi-adresse – den kan endres nederst på startsiden. Sjekk at mobilene er på samme wifi som PC-en (ikke gjestenett eller mobildata). Tillat Node.js i brannmuren: Windows-søk → «Tillat en app gjennom Windows-brannmuren» → kryss av for Node.js under *Privat*. Sjekk at wifi-nettverket er satt til *Privat* i Windows. |
| «Port 8080 er allerede i bruk» | Quizen kjører allerede i et annet terminalvindu – lukk det (Ctrl+C), eller på Chromebook/Mac: `pkill -f "node server.js"`. Eller start på en annen port: `PORT=8081 npm start`. |
| YouTube-videoer vil ikke spille | Åpne TV-siden via `http://localhost:8080/` (ikke IP-adressen). |
| Ingen lyd fra musikk | Logg inn med Spotify Premium på TV-siden, og klikk én gang på TV-siden (nettleseren krever et klikk før lyd). |

### Oppdatere til nyeste versjon

Last ned ZIP-en på nytt (eller `git pull` hvis du brukte git), og kjør `npm install` igjen før `npm start`.
Ta gjerne vare på `spotify-token.json` og `played.json` fra den gamle mappa (innlogging og hvilke spørsmål som er brukt).

## Kjøre quizen

Kjør `npm start` og åpne **http://localhost:8080/** på PC-en. Der velger du spillvariant, og TV-skjermen åpnes:

| Spill | Hva |
|---|---|
| 🎤 **Quiz med quizmaster** | En quizmaster styrer fra `/host` (mobil eller PC) og velger kategorier |
| 🤖 **Quiz uten quizmaster** | Autopilot: alternativer eller skrivesvar, raske svar gir mest poeng. Kategoriene velges på TV-en (med mus) eller av 👑-laget på mobilen |
| 🤥 **Bløff** | Lagene skriver troverdige løgner, og alle stemmer på det de tror er sant. Velg tema (Rare fakta / Rare ord / Musikkfakta) |

Du kan gå tilbake til landingssiden («⇄ Bytt spill» på TV-en) og bytte spill når som helst mellom to spill.

| Kommando | Hva |
|---|---|
| `npm start` | Spørsmålsbanken – landingssiden har «Quiz med quizmaster» valgt |
| `npm run auto` / `npm run bloff` | Samme, men starter med «Quiz uten quizmaster» / «Bløff» valgt |
| `npm run fast` / `npm run fast-auto` | Fast quiz fra `quiz.json` / `quiz-auto.json` (som før) |

### Spørsmålsbanken og startskjermen

I lobbyen huker du av hvilke **kategorier** som skal være med og hvor mange spørsmål per kategori (3–10) –
hos quizmasteren, eller på TV-en / 👑-mobilen i autopilot. Velg antall per kategori, eller et totalt antall som fordeles jevnt. **🎲 Tilfeldige 5** velger fem tilfeldige kategorier. Hver kategori blir én runde, og spørsmålene i runden **blandes på tvers
av kategoriens varianter**. Hvert spill trekkes nytt: det som er spilt sist, legges bakerst i køen (historikk i
`played.json`), og samme person/land/hendelse kommer aldri to ganger i samme spill.

| Kategori | Varianter |
|---|---|
| 🎵 Musikk | Hvilken låt? · Hvem synger? · Når kom den? · Norske låter · Intro 1–3–5 (quizmaster) · Forkledd · 8-bit remix · Strange covers · Techno og elektronisk · Heavy metal · Svenske viser · Norske viser · Irske viser og folk · Country · Punk · Eurodance · Disco · Reggae · Hiphop-klassikere (Spotify) · Gjennom Google Translate · Hva handler låta om? (uten Spotify) |
| 🎬 Musikkvideoer | Uten lyd · Hvem er artisten? · Bare lyd (244 videoer fra 60-tallet til i dag) |
| 🍿 Film og TV | Filmsitater · Film- og TV-kunnskap · Kjenningsmelodi |
| 🤔 Emoji-rebus | Film · Sang · Uttrykk |
| ✍️ Skriv svaret | Allmennkunnskap · Hovedstaden · Hvilket land? (flagg/omriss) · Hvem er dette? · Hvilket merke? · Anagram – ingen alternativer, lagene skriver svaret |
| 🧠 Allmennkunnskap | Geografi · Natur og vitenskap · Mat og drikke · Finurlig geografi · Lengst nord, sør, øst og vest · Verdensrommet · Kroppen · Norge · Teknologi |
| ⚽ Sport | Fotballklubber (hvilken by?) · Ishockeyklubber · Hvilken idrett? (lag i USA og Canada) · Klubben på kartet · Hjemmebanen · Hvilken idrett? (utøvere) · Sportsquiz |
| 📏 Gjett tallet | Gjett tallet · Luftlinje mellom byer og hovedsteder · Folketall (land, delstater og regioner) · Sorter etter folketall |
| 🎨 Kunst | Hvilket maleri? (pikselert) · Hvem malte? · Detaljen (zoom) · Når ble det malt? |
| 🗺️ Kjente steder | Bit for bit · Fra lufta (satellitt) · Hvor ligger det? (kartnål) · Hvor i verden? · Hvor i Norge? (kartnål, kart uten stedsnavn) · Hvilken by? |
| 📜 Historie | Tidslinja (sortering) · **Tidsmaskinen** (låt → bilde → avisoverskrift: gjett året) · Hvilket år? · Hvor skjedde det? · Hva skjedde her? · Hør historien / Hva hører vi? (ekte opptak) · Før og nå · Sant eller usant · Avisforsiden |
| 💬 Språk og ordtak | Hva betyr ordet? · Fullfør ordtaket · Hvor kommer ordet fra? (opphav og opprinnelig betydning) · «Takk» på mange språk · Lånord · Svenske/danske falske venner |
| 🏳️ Flagg og nasjonalsanger | Hvilket land? · Flagget bit for bit · Omriss av land · Hovedstaden · Hvor ligger landet? · Nasjonalsang (70 land) |
| 🕵️ Kjente ansikter | Pikselert · Bit for bit · Uskarpt |
| ™️ Logoer og merker | Pikselert logo · Logo-detaljen · Uskarp logo · Slagordet · Hvor kommer merket fra? · Når ble det grunnlagt? · Eldst først · Hva betyr navnet? |

Uten Spotify hoppes de Spotify-avhengige variantene over automatisk – Musikk får da bare «Gjennom Google Translate» og «Hva handler låta om?».

**Nye svartyper:** *bløff* (`"mode": "bluff"`, `answer`, `accept`, `fakes`: hvert lag skriver en løgn, så stemmer alle blant løgnene + sannheten. Poeng for å finne sannheten og for hvert lag man lurer; `fakes` fyller opp når det er få lag), *sortering* (trykk alternativene i riktig rekkefølge på mobilen – poeng for hvert par som står riktig)
og *lyd* (nasjonalsanger og historiske opptak spilles direkte på TV-en).

**Endre/utvide banken:** innholdet ligger i `tools/content/*.js` (tabeller med land, hendelser, personer, ord …).
8-bit-låtene finnes med `node tools/find-8bit.js` (søker opp 8-bit-versjoner av låtene i `tools/content/music.js` med Spotify-innloggingen og skriver `tools/content/8bit.json`). Spotify slipper ikke appen inn i spillelister som andre eier – derfor en fast liste. Sjangerlåtene står i `tools/content/genres.js` og slås opp med `node tools/find-genres.js` (skriver `genres.json`). «Strange covers» utvides med `node tools/find-covers.js` (skriver `covers2.json`). Alle tre søker bare opp låter som ikke er slått opp før.

**Obs:** Spotify sperrer appen i flere timer ved for mange kall – og da virker heller ikke avspillingen på TV-en. Kjør oppslagsverktøyene sjelden, og ikke rett før en quizkveld. Nye musikkvideoer legges i `tools/content/videos.js` og sjekkes med `node tools/check-videos.js`.

Klubber og utøvere ligger i `tools/content/sport.js` (by med koordinater, hjemmebane). Steder til «Hvor i Norge?» ligger i `tools/content/norway.js` (navn, hint og koordinater). Omriss av land og ytterpunktene til «Lengst nord, sør, øst og vest» lages av `node tools/build-outlines.js` (laster ned Natural Earth én gang og skriver `public/outlines/*.svg`) – kjør den før `build-bank.js` hvis det kommer nye land.

Nye merker i `tools/content/brands.js`: kjør først `node tools/build-logos.js` (finner frie logoer på Wikimedia Commons; sjekk resultatet og legg feil i `badLogos`). Kjør så `node tools/build-bank.js` – den henter bilder fra Wikipedia og skriver `bank/*.json`.
(`tools/build-countries.js` henter flagg og nasjonalsanger, `tools/check-videos.js` sjekker YouTube-id-er.)
Man kan også redigere `bank/*.json` direkte – se kommentaren øverst i `bank.js` for formatet.

**Testbot:** `node tools/playtest.js` spiller et helt autopilot-spill med falske lag på en egen server (rører ikke `played.json`) og måler tempo, ventetid, variasjon og spenning. Se `ROADMAP.md` for forbedringsloopen og backloggen, og `tools/rubric.md` for vurderingsskjemaet.

| Side | Hvor | Adresse |
|---|---|---|
| **TV** | Bærbar PC koblet til TV-en med HDMI (F11 = fullskjerm). Chrome eller Edge. | `http://localhost:8080/tv` |
| **Quizmaster** | PC-en (egen fane) eller din mobil på samme wifi | `http://<PC-ens IP>:8080/host` |
| **Deltakere** | Én mobil per lag – skann QR-koden på TV-en | `http://<PC-ens IP>:8080/play` |

Adressene skrives ut når serveren starter. Første gang Windows spør om brannmur for Node.js:
tillat **private nettverk**, ellers når ikke mobilene fram.

## Spillflyt

1. **Lobby** – TV-en viser QR-kode, lagene blir med.
2. **Rundestart** – TV-en viser rundenavnet. Lagene kan bruke **jokeren** (dobbel poeng i én runde, én gang per quiz). Quizmaster trykker «Start runden».
3. **Spørsmål** – avhengig av svarmodus:
   - **Buzzer:** quizmaster spiller klipp/avslører bildenivå (Mellomrom). Første lag som buzzer stopper musikken. Riktig → poeng (flere jo tidligere). Feil → laget er utestengt på spørsmålet.
   - **Flervalg / fritekst / tall:** lagene svarer på mobilen. Start nedtelling (T), lås svar (L), **vis alles svar på TV-en (S)** – det er her latteren kommer – og så fasit og poeng (V). Poeng regnes ut automatisk.
   - **Muntlig/papir:** vis fasit og gi poeng manuelt med + / −.
4. **Resultat** – podium på TV-en etter siste spørsmål.

## Lage egen quiz – `quiz.json`

Rediger fila og trykk **Last quiz.json på nytt** i quizmasterpanelet. En quiz består av runder med spørsmål:

```json
{ "title": "Fredagsquiz", "rounds": [ { "name": "Runde 1", "info": "Forklaring", "hideScores": false, "questions": [ ... ] } ] }
```

`hideScores: true` skjuler poengtavla i runden (fin til finalen).

### Medier (`media`)

| Type | Eksempel | Merknad |
|---|---|---|
| Spotify | `{ "kind": "spotify", "track": "a-ha Take On Me", "start": 0, "steps": [1, 3, 5] }` | `track` = søketekst, `spotify:track:ID` eller en `open.spotify.com/track/...`-lenke. `steps` = klipplengder i sekunder. |
| YouTube | `{ "kind": "youtube", "id": "jofNR_WkoCE", "start": 30, "end": 60, "mute": true, "rate": 0.5, "steps": [4, 8] }` | `id` er koden etter `watch?v=`. `mute` = uten lyd (lyden slås på ved fasit). `rate` = 0.25–2. |
| Bilde | `{ "kind": "image", "src": "/media/bilde.jpg", "reveal": "zoom", "levels": 5 }` | `reveal`: `zoom` (med `zoom`: 8 og `focus`: [x, y] 0–1), `pixelate`, `blur`, `blocks`, `silhouette` (krever PNG med gjennomsiktig bakgrunn) eller `none`. Egne bilder legges i `public/media/`. |
| Satellitt | `{ "kind": "satellite", "lat": 48.858, "lon": 2.294, "zoomFrom": 19, "zoomTo": 13, "levels": 5 }` | Flyfoto (gratis, Esri) som zoomer ett steg per nivå fra `zoomFrom` til `zoomTo` (2 = hele jorda, 19 = hustak). Lavt → høyt = zoom **inn** mot landemerket (fint for «Fra lufta»), høyt → lavt = zoom **ut** fra et nærbilde. Koordinater: høyreklikk i Google Maps / OpenStreetMap og kopier. |
| Ingen | (utelat `media`) | Teksten i `text` vises stort på TV-en – fint til emoji-rebus. |

### Svarmodus (`mode`)

| Modus | Felter | Poeng |
|---|---|---|
| `buzz` (standard for Spotify) | `answer` | `points` per steg, f.eks. `[3, 2, 1]` |
| `choice` (standard når `choices` finnes) | `choices`, `correct` (0 = første) | `points` + 1 i fartsbonus til raskeste riktige |
| `text` | `answer`, `accept` (alternative svar) | `points`, `deny` (andre svar som ligner, f.eks. Irland når fasit er Island). Retting tåler små skrivefeil (ombyttede bokstaver, manglende æøå, fyllord som «det er»), men tall må være eksakte; quizmaster kan overstyre. |
| `number` | `answer` (tall eller `"auto:year"` = Spotify-utgivelsesår), `unit` | Nærmeste lag får `points`, eksakt svar +1 |
| `map` (kartnål) | `answer` (stedsnavn), `location`: [lat, lon] (utelates for satellitt – da brukes bildets sted), `mapView`: `{ "center": [65, 14], "zoom": 4 }` (startutsnitt på mobilen, f.eks. Norge) | Lagene setter en nål på et kart på mobilen. TV-en viser alle nålene, fasit og avstand i km. Nærmeste lag får `points` (autopilot: etter plassering) |
| `oral` | `answer` | Gis manuelt |

Andre felter: `text` (spørsmålet), `timer` (sekunder), `hint` (vises bare for quizmaster), `speedBonus` (true/false).

### Spilleliste- og søkerunder (automatiske alternativer)

En runde kan lages automatisk fra Spotify – du skriver ingen spørsmål selv, og det blir nye tilfeldige låter hver gang
(ved oppstart, «Spill igjen», nullstilling og «Last quiz på nytt»):

```json
{ "name": "80-tallet", "search": "year:1980-1989", "count": 5, "ask": "mix", "start": 30 }
{ "name": "Vår spilleliste", "playlist": "https://open.spotify.com/playlist/...", "count": 6, "ask": "mix" }
```

- `playlist`: lenke til en spilleliste (Del → Kopier lenke i Spotify-appen), **eller** `search`: Spotify-søk,
  f.eks. `year:1980-1989`, `year:2000-2009 genre:pop` eller `artist:ABBA`.
- `ask`: `title` (hvilken låt?), `artist`, `year` eller `mix` (veksler). Gale alternativer hentes fra andre låter i samme liste/søk,
  årstall lages rundt riktig år.
- `count` (antall spørsmål), `start` (sekunder inn i låta, standard 30), `clip` (klipplengde).
- Status vises på TV-en i lobbyen. Runden hoppes over hvis Spotify ikke er innlogget eller lista ikke finnes.
- **Begrensninger:** Spotifys *egne* redaksjonelle spillelister (f.eks. «All Out 80s», «Today's Top Hits») er sperret for nye
  Spotify-apper – lag en egen kopi (… → Legg til i annen spilleliste) eller bruk en spilleliste en person har laget.
  Private spillelister krever at du logger inn på nytt på TV-siden (Bytt / logg ut av Spotify).
  Spotify oppgir ofte året for remaster/samleplate, så årstallsspørsmål kan bomme for eldre låter.

**Tips til «forkledde» låter i Spotify:** søk etter *Karaoke version*, *Instrumental*, *Rockabye Baby*,
*Vitamin String Quartet*, *Postmodern Jukebox*, *Hayseed Dixie*, *8-bit*, *slowed + reverb*.

## Autopilot – quiz uten quizmaster

```
npm run auto
```

Starter `quiz-auto.json` (eller `node server.js minfil.json`). Alt går av seg selv:
lagene blir med via QR, **TV-en (med mus) eller spilleder-laget 👑 trykker «Start quiz»**. Første lag som blir med er 👑 spilleder; de andre ser bare valgene. Spilleder kan gi 👑 videre, og er laget borte i mer enn 15 sekunder, går rollen til neste lag, og så går rundeintro → spørsmål → fasit → neste automatisk.

- Alle spørsmål er flervalg (4 alternativer). Ett svar per lag – det kan ikke endres.
- **Fartspoeng:** riktig svar gir 100 p ved umiddelbart svar, ned mot 50 p når tiden er ute. Jokeren dobler.
- **Kartnål** (`"mode": "map"`) poengsettes på samme måte som gjetting: nærmest først.
- **Gjett tallet** (`"mode": "number"`, f.eks. lengde/vekt/høyde): lagene skriver et tall, og poeng gis etter
  plassering – nærmest får mest (4 lag: 100 / 75 / 50 / 25), likt avvik deler plass, eksakt svar gir +20 %. Standardtid 30 s.
- Nedtellingen starter først når låta/videoen faktisk spiller (svarknappene er låst til da). Bilder blir tydeligere mens tiden går.
- Fasit vises med en gang alle lag har svart, ellers når tiden er ute.
- Innstillinger øverst i fila: `"autopilot": { "intro": 8, "reveal": 8, "timer": 20, "maxPoints": 100 }`. `timer` kan også settes per spørsmål. Kartoppgaver får 8 sekunder ekstra (38 s i autopilot, 53 s med quizmaster).
- Quizmasterpanelet kan fortsatt åpnes for å hoppe over spørsmål eller justere poeng, men trengs ikke.
- **Lyd på TV-en:** en kort jingle når en ny runde starter og trommevirvel med fanfare når resultatet vises. En valgfri, rolig bakgrunnsmelodi spiller under spørsmål uten egen lyd (ikke under musikk, video eller lydklipp). Slå av og på med knappene nederst til venstre, eller tastene **M** (effekter) og **B** (melodi). Effektene er på og melodien av som standard; valget huskes. Gjelder også quiz med quizmaster.

## Tester

```
npm install
npm test
```

Testene ligger i `test/` og bruker Node sin innebygde testløper (ingen ekstra verktøy). De tar rundt 15 sekunder:

| Fil | Hva den sjekker |
|---|---|
| `answer.test.js` | Retting av skrivesvar (skrivefeil, fyllord, lignende svar som Island/Irland, tall), sortering og kartavstand |
| `address.test.js` | Adressen i QR-koden: Windows, Chromebook med og uten IPv6, `PUBLIC_HOST`, `--ip` og lagret adresse |
| `bank.test.js` | Hele spørsmålsbanken: hvert spørsmål har gyldig fasit og alternativer, skrivesvar godtar sin egen fasit, lokale bilder finnes |
| `server.test.js` | Starter en ekte server og spiller en runde med quizmaster og mobiler – også med ødelagte og ondsinnede meldinger, opptatt port og `/api/ip` |

Testene bruker en midlertidig mappe (`QUIZ_DATA_DIR`), så `played.json`, `ip.json` og Spotify-innloggingen røres ikke.
Kjør `npm test` etter at du har endret spørsmål i `tools/content/` og bygget banken på nytt – da fanges f.eks. et skrivesvar som ikke godtar sin egen fasit.

Serveren tåler feil fra mobilene: en melding med rare data blir logget og ignorert i stedet for å stoppe quizen for alle.

## Kjente begrensninger

- Buzz-rekkefølgen er rekkefølgen serveren mottar trykkene i (på samme wifi: noen få millisekunder forskjell).
- Ingen passord på quizmasterpanelet – alle på wifi-en kan i teori åpne `/host`.
- Spilltilstanden ligger i minnet og nullstilles hvis serveren startes på nytt.
- Spotify kan bare spille på én enhet om gangen per konto.
- Noen YouTube-videoer tillater ikke innebygging. TV-en sjekker alle videoene ved oppstart og markerer dem med ✓ / ⚠ i quizmasterpanelet. Logg inn med YouTube Premium i nettleseren for å slippe reklame.
- TV-en legger en mørk stripe over toppen av YouTube-videoen for å skjule tittelen. Det strider strengt tatt mot YouTubes utviklervilkår – greit til privat bruk, men verdt å vite.
- Spørsmål fra/om deltakerne og kart-runder er ikke med ennå.
