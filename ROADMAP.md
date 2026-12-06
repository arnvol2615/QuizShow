# Forbedringsloop og backlog

Quizen forbedres i små runder: **planlegg → bygg → vurder → bestem**. Én idé per runde, og ingenting
pushes før det er godkjent.

## Slik går en runde

1. **Planlegg** – ta øverste idé i backloggen (høyest effekt ÷ innsats). Skriv en kort spesifikasjon med
   konkrete krav for når den er ferdig.
2. **Bygg** – gjør endringen. Kjør `npm test`. Er det nytt innhold: `node tools/build-bank.js`, duplikatsjekk
   og faktasjekk av stikkprøver.
3. **Vurder**
   - `node tools/playtest.js --runs 3 --seed 11` (samme seed gir samme lag og kategorier, men serveren trekker spørsmålene tilfeldig, så tallene varierer fra spill til spill – se på spennet over flere spill, ikke enkeltverdier), og
     `--game bloff` hvis Bløff er berørt. Rapport i `tools/out/playtest/`.
   - Skjermbilder i nettleserpanelet: `node tools/playtest.js --watch --port 8090 --wait 30 --teams 3`.
     Åpne TV-en i 1920×1080 og mobilen i 375×812, og bli med som ekstra lag. Ta bilder av lobby, rundeintro,
     spørsmål, fasit og sluttskjerm.
   - En kritiker-agent som ikke har sett koden, gir karakterer etter `tools/rubric.md`, før og etter.
4. **Bestem** – beholdes etter tersklene i rubric.md, ellers rulles den tilbake. Skriv en linje i loggen under.
   Stopp og vent på «Ja, push».

Ideer kan komme fra hvem som helst: festgjesten med mobilen, quizmasteren, den som sitter bakerst i rommet,
førstegangsspilleren og laget som ligger sist. Ekte tilbakemeldinger etter en quizkveld går foran alt annet.

## Backlog

Effekt og innsats er 1–5. Prioritet = effekt ÷ innsats. Status: ny · pågår · ferdig · forkastet.

| # | Idé | Type | Effekt | Innsats | Prio | Status | Hvorfor |
|---|---|---|---|---|---|---|---|
| 0 | **Fasitskjermen på TV overlapper** i flervalg: søylene dekker spørsmålet/emojiene, og svarkortene dekker fasiten når det er 4+ lag | feil | 5 | 2 | 2.5 | ferdig (runde 1) | Sett i skjermbilde 1920×1080 med 4 lag: `.dist` starter 30 px over bunnen av `.tv-qtext`, `.agrid` slutter 30 px under toppen av `.tv-foot`. Blir verre med 6–8 lag |
| 0b | **Emojiene i Emoji-rebus er små på TV** (50 px), selv om de er hele spørsmålet | grensesnitt | 4 | 1 | 4.0 | ferdig (runde 1) | Skjermbilde: rebusen er knapt synlig fra sofaen. Bør være 2–3 ganger større når teksten bare er emoji |
| 0c | **Mobilen i lobbyen** viser kategorier med avkrysning, men samtidig «Kategoriene velges på TV-en» | grensesnitt | 2 | 1 | 2.0 | ny | Forvirrende for lag som ikke er 👑: vis valgte kategorier som merker uten avkrysning |
| 0d | **Mobilen ved fasit** er nesten tom: vis plassering og avstand («3. plass, 84 bak»), og riktig/feil tydelig | grensesnitt | 3 | 1 | 3.0 | ferdig (runde 6) | Laget ser mest på mobilen mellom spørsmålene; i dag står bare fasiten der |
| 0f | **Svarkortene på fasitskjermen**: større lagnavn og «+poeng» (i dag ~25 px på 1080p), bedre kontrast på feil svar, og la emojiene beholde størrelsen ved fasit | grensesnitt | 4 | 1 | 4.0 | ferdig (runde 4) | Kritiker runde 1: navn og poeng kan ikke leses fra sofaen; feile kort ser tomme ut; rebusen krymper akkurat i «aha»-øyeblikket |
| 0g | **Vis endring på poengtavla** ved fasit (+poeng og ▲▼ plass) | spenning | 3 | 2 | 1.5 | ferdig (runde 16) | Kritiker runde 1: lista sorteres om uten at man ser hva som skjedde |
| 0e | **Mobilen blir med på feil lag etter omstart av serveren**: den husker lag-ID fra forrige gang, og ID-en kan nå tilhøre et annet lag | feil | 3 | 1 | 3.0 | ferdig (runde 7) | Sett i runde 1: mobilen ble automatisk «Sisteplass FK». Løsning: serveren gir en økt-ID som mobilen lagrer sammen med lag-ID-en |
| 1b | **Playtest med jevne lag** (`--even`) og mange spill, og mål margin før og etter finalen | verktøy | 3 | 1 | 3.0 | ferdig (runde 3) | Kritiker runde 2: med ferdighet 0.8–0.3 vinner det sterkeste laget nesten alltid, så tallene kan ikke vise om spenningen blir bedre |
| 1c | **Innhenting i finalen**: lederen får ikke dobbel poeng, eller bonus for riktig svar når få lag svarer riktig | spenning | 4 | 2 | 2.0 | ferdig (runde 10, 12) | Kritiker runde 2: dobbel poeng gjør ofte bare et stort forsprang større |
| 1d | **Mobilen ved fasit**: vis eget svar ved siden av fasit, «+poeng», og laget over og under; skjul «Bytt lag» der | grensesnitt | 3 | 1 | 3.0 | ferdig (runde 9) | Kritiker runde 7: fasitskjermen på mobilen er fortsatt mest tom flate |
| 1e | **«Ikke svart»-kort på TV-fasiten** for lag som ikke rakk å svare | latter | 3 | 1 | 3.0 | ferdig (runde 8) | Kritiker runde 7: laget forsvinner fra fasiten; et grått kort gir erting og viser at svaret ikke ble borte |
| 1f | **Venting under 6 s i Bløff**: vis hvem som har levert (navnene) på TV mens man venter | tempo | 3 | 2 | 1.5 | delvis (runde 11: 7,4 s) | Kritiker runde 7: 8 s etter runde 5, målet er 6 s |
| 1h | **Samme kjønn på alternativene** når man skal gjette person («Hvem er dette?», «Hvem er artisten?») | innhold | 4 | 1 | 4.0 | ferdig (runde 13) | Ønske fra brukeren: ellers kan man utelukke alternativer uten å kjenne igjen personen |
| 1i | **Bløff-finale med innhenting**: siste runde dobbel poeng (lederen unntatt ved klar ledelse), samme banner som i autopilot | spenning | 4 | 1 | 4.0 | ny | Kritiker runde 18: 7/8 Bløff-spill avgjort i første halvdel, og marginen vokser mot slutten |
| 1j | **Skrevne svar ordrett på TV-fasiten** med «✓ godtatt (skrivefeil)» / «✗ nesten» | latter | 3 | 1 | 3.0 | ny | Kritiker runde 18: gjør godkjenningen av skrivefeil synlig og gir latter |
| 1g | **Kortere fasit og stemming i Bløff**: gå videre straks alle har stemt, kortere fasit når alle svarte likt | tempo | 3 | 2 | 1.5 | ny | Kritiker runde 12: venting etter svar er fortsatt over 6 s i Bløff (7,4 s) |
| 1 | **Finalerunde med dobbel poeng** i autopilot (siste runde, tydelig annonsert på TV) | mekanikk | 5 | 1 | 5.0 | ferdig (runde 2) | Playtest: lederen etter spørsmål 1 vant i 2 av 3 spill. Gir sisteplassen en sjanse og en topp på slutten |
| 2 | **👍/👎 etter hver runde** på mobilen, lagret i `feedback.json` og oppsummert på sluttskjermen | måling | 4 | 2 | 2.0 | ny | Ekte spillere er det eneste gode målet på «gøy». Gir loopen data fra quizkveldene |
| 3 | **Bland inn andre svartyper** i flervalgsrunder i autopilot (tall, skriv, sorter, kart der kategorien har det) | variasjon | 4 | 2 | 2.0 | ferdig (runde 14) | Playtest: 12–15 flervalg på rad i alle tre spill (23 av 25 i ett av dem) |
| 4 | **Kveldens kåringer** på sluttskjermen: raskeste lag, nærmeste gjetning, beste bløffer, flest riktige på rad | moro | 4 | 2 | 2.0 | ferdig (runde 18) | Alle lag får noe å glede seg over, ikke bare vinneren |
| 5 | **Mellomstilling mellom rundene** der poengtavla stokker seg om med animasjon (+ lyd) | spenning | 3 | 2 | 1.5 | ny | Gjør rundeskiftet til et høydepunkt i stedet for en pause |
| 6 | **Lynrunde**: 10 s per spørsmål, 8 spørsmål, flervalg | variasjon | 4 | 3 | 1.3 | ny | Temposkifte; bra som runde nummer to eller tre |
| 7 | **«På rad»-bonus** (🔥 3 riktige på rad) vist på TV og mobil | moro | 3 | 2 | 1.5 | ferdig (runde 17, uten poengbonus) | Små belønninger underveis |
| 8 | **Dynamisk fasittid**: kortere når alle svarte likt, lengre når det er mange ulike svar å vise | tempo | 3 | 2 | 1.5 | delvis (runde 15) | Fasitskjermen er fast 8 s – av og til for lenge, av og til for kort |
| 9 | **Lagavatar/emoji** valgt ved innlogging, vist på poengtavla | grensesnitt | 3 | 2 | 1.5 | ny | Lettere å finne sitt lag på TV-en fra sofaen |
| 10 | **Forslag til lagnavn** (🎲-knapp) på innloggingen | grensesnitt | 2 | 1 | 2.0 | ny | Raskere start, morsomme navn |
| 11 | **«Visste du?»** – kort fakta på fasitskjermen der vi har det | innhold | 3 | 3 | 1.0 | ny | Gir samtale mens fasiten vises |
| 12 | **Hvem svarte hva** – vis alle lagenes svar på fasitskjermen for flervalg i autopilot, også feil svar | latter | 4 | 2 | 2.0 | ny | README: «det er her latteren kommer». Sjekk hva som vises i dag og forsterk |
| 13 | **Fargeblind-vennlig** riktig/feil (ikon i tillegg til grønt/rødt) | grensesnitt | 2 | 1 | 2.0 | ny | Tilgjengelighet, liten jobb |
| 14 | **Vanskelighetsgrad** på spørsmål og jevn miks i hver runde | innhold | 3 | 4 | 0.8 | ny | Unngår runder som bare er lette eller bare vanskelige |
| 15 | **Automatiske skjermbilder** i playtest (Edge headless) | verktøy | 3 | 3 | 1.0 | ny | Gjør vurderingssteget raskere og mer likt fra gang til gang |
| 16 | **Faktasjekk-verktøy**: trekker 20 tilfeldige spørsmål per kategori til gjennomgang | verktøy | 3 | 2 | 1.5 | ny | Vi har funnet faktafeil i nytt innhold før |
| 17 | **Utfordringskort**: laget på sisteplass får velge kategori for neste runde | spenning | 3 | 3 | 1.0 | ny | Innhentingsmekanikk med valg og prat |
| 17b | **Bløff: kortere venting** – når alle unntatt ett lag har levert løgnen, kortes skrivetiden ned til 15 s; vis «3 av 4 har skrevet» på mobilen | tempo | 4 | 1 | 4.0 | ferdig (runde 5) | Playtest Bløff: lagene venter i snitt 24 s fra de har levert til neste steg (autopilot ellers 4 s) |
| 18 | **Lagbilde**: ta et bilde med mobilen ved innlogging, vises på podiet | moro | 3 | 3 | 1.0 | ny | Personlig og morsomt på sluttskjermen |

## Logg

| Dato | Runde | Endring | Resultat |
|---|---|---|---|
| 2026-12-05 | 0 | Satte opp loopen: `tools/playtest.js`, `tools/rubric.md`, denne fila, `QUIZ_SPEED` i serveren | Grunnlinje: se under |
| 2026-12-05 | 1 | Fasitskjermen overlapper ikke lenger (søylene krymper, kompakte kort ved 5+ lag, poeng på kortene i stedet for egen linje); emoji-rebus 6vw | **Beholdt.** Tester 75/75. Playtest uendret (ingen feil, 49–53 % svartid). Kritiker: lesbart 3→4, robust 2→4, forstått 3→3, latter 3→3. Funnet underveis: 0e, 0f, 0g |
| 2026-12-05 | 2 | Finale: siste runde i autopilot (≥ 3 runder) gir dobbel poeng, med banner, fanfare og «FINALE ×2». Jokeren kan ikke brukes i finalen («siste sjanse» runden før). Ny servertest | **Beholdt.** Tester 76/76. Playtest 6 spill: avgjort på siste spørsmål i 2 av 6 (før 0 av 6), men fortsatt etter spørsmål 1 i 3 av 6. Bløff avgjort ved 8/10 (før 4/10). Kritiker: spenning 2→3 med forbehold, de andre uendret. Nye punkter: 1b, 1c |
| 2026-12-05 | 3 | Playtest: `--even` (jevne lag), flere spill samtidig, samlet oversikt, margin før siste runde, A/B-brytere `--no-finale` og `--no-hurry` (QUIZ_FINALE/QUIZ_HURRY) | **Beholdt.** A/B av finalen, jevne lag, 16 spill hver: avgjort i siste fjerdedel 8/16 mot 5/16 uten finale; siste runde snudde resultatet 7/16 mot 3/16 |
| 2026-12-05 | 4 | Svarkort på TV: større navn, poeng på navnelinjen, maks 4 per rad ved 5+ lag, feile svar med gjennomstreking i stedet for nesten svart; undertekster ca. 25 % større; emoji 4,6vw ved fasit | **Beholdt.** 7 lag: hele navn, ingen overlapp (scene 338–828, fasit 848–1022 px). Første forsøk kuttet navnene og ble endret før vurdering |
| 2026-12-05 | 5 | Bløff: når alle unntatt ett lag har levert, kortes skrivetiden til 15 s («⏱ Venter på siste lag»); mobilen viser «3 av 4 lag har levert». Bottene skynder seg som mennesker og måler venting per steg | **Beholdt.** 8 spill hver: venting etter eget svar 8,0 s mot 9,3 s uten, 0 feil |
| 2026-12-05 | 6 | Mobilen ved fasit viser plassering og avstand til laget foran; finale-introen på mobilen sier «gjør dere klare» og skjuler jokerikonet | **Beholdt.** Sett i skjermbilde |
| 2026-12-05 | 7 | Feilretting: husket lag-ID godtas bare når navnet stemmer (etter omstart kunne mobilen havne på et annet lag). Ny test | **Beholdt.** Tester 77/77. Kritiker etter runde 3–7: spenning 3→4, tempo 3, variasjon 3 (ikke målt godt nok), øvrige uendret. Nye punkter: 1d, 1e, 1f |
| 2026-12-05 | 8 | TV-fasiten viser et dempet «💤 Ikke svart»-kort for tilkoblede lag som ikke svarte | **Beholdt.** Sett i skjermbilde med 5 lag |
| 2026-12-05 | 9 | Mobilen ved fasit: «Dere svarte: …», minitabell (laget over, Dere, laget under) og delt plass ved likt («Delt 2. plass … likt med X»). «Bytt lag» vises bare i lobby, rundeintro og slutt | **Beholdt.** Sett i skjermbilde. Første versjon sa «4. plass» ved delt 3. plass og ble rettet |
| 2026-12-05 | 10 | Innhenting i finalen: laget som leder når finalen starter, får vanlige poeng, alle andre dobbelt. TV og mobil sier det. Bryter `--no-catchup` (QUIZ_CATCHUP). Ny test | **Endret i runde 12.** 12 spill hver, jevne lag: siste runde snudde resultatet 10/12 mot 4/12 uten, altså tapte lederen nesten alltid |
| 2026-12-05 | 11 | Bløff: maks 30 s igjen når halvparten har levert; TV viser ✓/✍️ per lag mens de skriver; «skriv nå!» på mobilen uten at tekstfeltet mister fokus. Bottene planlegger på nytt ved ny frist | **Beholdt.** 8 spill: venting etter svar 7,4 s (8,9 s uten hastverk), 0 feil |
| 2026-12-05 | 12 | Innhentingen gjelder bare ved klar ledelse (≥ 15 % av lederens poeng), og TV viser «leder klart (N poeng foran)». Playtest-bot kunne sende samme løgn to ganger når fristen endret seg | **Beholdt.** Tester 78/78. Jevne lag: siste runde snudde 6/12 (uten innhenting 4/12); ujevne lag 2/12 (0/12). Kritiker: forstått 3→4, latter svakt opp, øvrige uendret (tempo 3, variasjon 3). Nytt punkt: 1g. Neste: punkt 3 (variasjon) |
| 2026-12-06 | 13 | Gjett person: alternativene har samme kjønn som fasiten. Kjønn på 204 personer (`tools/content/people.js`) og på artistene i musikkvideoene, også blandet og gruppe/solo (`tools/content/artists.js`). Ny innstilling `same` i spørsmålsbanken: felt som må være like (faller tilbake når det er for få). Ny test | **Beholdt.** Tester 79/79. 749 trukne spørsmål: 0 med annet kjønn blant alternativene. Malerne er alle menn, og blant talene er bare én kvinne, så der gjelder det ikke ennå |
| 2026-12-06 | 14 | Blandede svartyper i autopilot: etter 3 flervalg på rad gjøres neste passende spørsmål om til «skriv svaret» (korte navn, skrivefeil godtas, de gale alternativene avvises, etternavn holder for personer) eller tall (årstall). Forklaringer og «hvilken av disse» forblir flervalg. Mobilen sier «Ingen alternativer denne gangen», autokorrektur av. Bryter `--no-mix` (QUIZ_MIX). Ny test | **Beholdt.** Jevne lag, 24+24 spill: lengste like type 4,8 mot 11,1; ledelsesbytter 4,4 mot 3,1; avgjort i siste fjerdedel 15/24 mot 16/24. Spillet blir ca. 0,4 min lengre. Kritiker: variasjon 3→4 |
| 2026-12-06 | 15 | Fasittid etter innhold: 40 % kortere når alle svarte det samme, 25 % lengre i Bløff. Bryter `--no-dynreveal` (QUIZ_DYNREVEAL) | **Beholdt, liten effekt.** 10,57 mot 10,72 min per spill (12+12). Bløff-stemmingen gikk allerede videre når alle hadde stemt |
| 2026-12-06 | 16 | Poengtavla på TV ved fasit: «+96 ▲1» / «▼1» under lagnavnet (delt plass ved likt, ingen piler når alle sto likt) | **Beholdt.** Første versjon ga piler ut fra tilfeldig rekkefølge ved 0–0, og tallene ved poengsummen kuttet navnene. Begge rettet etter skjermbilde |
| 2026-12-06 | 17 | 🔥 på rad: «🔥4» ved poengene på TV og «🔥 4 på rad!» på mobilen etter 3+ treff (riktig, nærmest, helt riktig rekkefølge, fant sannheten). Bare pynt, ingen poengbonus | **Beholdt.** Første versjon talte «noen poeng» som treff, og nesten alle lag fikk 🔥 i tall- og sorteringsrunder |
| 2026-12-06 | 18 | Kveldens kåringer på sluttskjermen: 🔥 lengste rekke, 🎭 beste bløffer, 🎯 nærmest, ⚡ raskest, 🐢 tenkte seg best om; ved likt går kåringen til et lag uten kåring. Ny test | **Beholdt.** Tester 81/81. 4 av 5 lag fikk en kåring i testspillet. Kritiker etter 13–18: variasjon 3→4, latter 3→4, øvrige uendret (tempo 3). Nye punkter: 1i, 1j |

### Grunnlinje (runde 0)

`node tools/playtest.js --runs 3 --seed 11` (autopilot, 4 lag, 5 tilfeldige kategorier à 5 spørsmål) og
`--game bloff --seed 5 --cats 3`:

| Spill | Spm | Min | Svartid % | Venting etter svar | Ledelsesbytter | Avgjort ved | Lengste like type | Feil |
|---|---|---|---|---|---|---|---|---|
| Auto 1 | 25 | 10.1 | 54 | 4.5 s | 0 | 1/25 | 14 | 0 |
| Auto 2 | 25 | 10.4 | 55 | 4.4 s | 1 | 21/25 | 15 | 0 |
| Auto 3 | 25 | 9.9 | 52 | 4.1 s | 0 | 1/25 | 12 | 0 |
| Bløff | 10 | 11.5 | 84 | 24.4 s | 1 | 4/10 | – | 0 |

Ingen låsinger eller feil. Svakest: spenning (ledelsen skifter nesten aldri), variasjon (lange rekker med
flervalg) og ventetid i Bløff. Skjermbildene viste overlapp på fasitskjermen og små emojier (punkt 0 og 0b).
