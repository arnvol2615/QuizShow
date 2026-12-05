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
| 0d | **Mobilen ved fasit** er nesten tom: vis plassering og avstand («3. plass, 84 bak»), og riktig/feil tydelig | grensesnitt | 3 | 1 | 3.0 | ny | Laget ser mest på mobilen mellom spørsmålene; i dag står bare fasiten der |
| 0f | **Svarkortene på fasitskjermen**: større lagnavn og «+poeng» (i dag ~25 px på 1080p), bedre kontrast på feil svar, og la emojiene beholde størrelsen ved fasit | grensesnitt | 4 | 1 | 4.0 | ny | Kritiker runde 1: navn og poeng kan ikke leses fra sofaen; feile kort ser tomme ut; rebusen krymper akkurat i «aha»-øyeblikket |
| 0g | **Vis endring på poengtavla** ved fasit (+poeng og ▲▼ plass) | spenning | 3 | 2 | 1.5 | ny | Kritiker runde 1: lista sorteres om uten at man ser hva som skjedde |
| 0e | **Mobilen blir med på feil lag etter omstart av serveren**: den husker lag-ID fra forrige gang, og ID-en kan nå tilhøre et annet lag | feil | 3 | 1 | 3.0 | ny | Sett i runde 1: mobilen ble automatisk «Sisteplass FK». Løsning: serveren gir en økt-ID som mobilen lagrer sammen med lag-ID-en |
| 1b | **Playtest med jevne lag** (`--even`) og mange spill, og mål margin før og etter finalen | verktøy | 3 | 1 | 3.0 | ny | Kritiker runde 2: med ferdighet 0.8–0.3 vinner det sterkeste laget nesten alltid, så tallene kan ikke vise om spenningen blir bedre |
| 1c | **Innhenting i finalen**: lederen får ikke dobbel poeng, eller bonus for riktig svar når få lag svarer riktig | spenning | 4 | 2 | 2.0 | ny | Kritiker runde 2: dobbel poeng gjør ofte bare et stort forsprang større |
| 1 | **Finalerunde med dobbel poeng** i autopilot (siste runde, tydelig annonsert på TV) | mekanikk | 5 | 1 | 5.0 | ferdig (runde 2) | Playtest: lederen etter spørsmål 1 vant i 2 av 3 spill. Gir sisteplassen en sjanse og en topp på slutten |
| 2 | **👍/👎 etter hver runde** på mobilen, lagret i `feedback.json` og oppsummert på sluttskjermen | måling | 4 | 2 | 2.0 | ny | Ekte spillere er det eneste gode målet på «gøy». Gir loopen data fra quizkveldene |
| 3 | **Bland inn andre svartyper** i flervalgsrunder i autopilot (tall, skriv, sorter, kart der kategorien har det) | variasjon | 4 | 2 | 2.0 | ny | Playtest: 12–15 flervalg på rad i alle tre spill (23 av 25 i ett av dem) |
| 4 | **Kveldens kåringer** på sluttskjermen: raskeste lag, nærmeste gjetning, beste bløffer, flest riktige på rad | moro | 4 | 2 | 2.0 | ny | Alle lag får noe å glede seg over, ikke bare vinneren |
| 5 | **Mellomstilling mellom rundene** der poengtavla stokker seg om med animasjon (+ lyd) | spenning | 3 | 2 | 1.5 | ny | Gjør rundeskiftet til et høydepunkt i stedet for en pause |
| 6 | **Lynrunde**: 10 s per spørsmål, 8 spørsmål, flervalg | variasjon | 4 | 3 | 1.3 | ny | Temposkifte; bra som runde nummer to eller tre |
| 7 | **«På rad»-bonus** (🔥 3 riktige på rad) vist på TV og mobil | moro | 3 | 2 | 1.5 | ny | Små belønninger underveis |
| 8 | **Dynamisk fasittid**: kortere når alle svarte likt, lengre når det er mange ulike svar å vise | tempo | 3 | 2 | 1.5 | ny | Fasitskjermen er fast 8 s – av og til for lenge, av og til for kort |
| 9 | **Lagavatar/emoji** valgt ved innlogging, vist på poengtavla | grensesnitt | 3 | 2 | 1.5 | ny | Lettere å finne sitt lag på TV-en fra sofaen |
| 10 | **Forslag til lagnavn** (🎲-knapp) på innloggingen | grensesnitt | 2 | 1 | 2.0 | ny | Raskere start, morsomme navn |
| 11 | **«Visste du?»** – kort fakta på fasitskjermen der vi har det | innhold | 3 | 3 | 1.0 | ny | Gir samtale mens fasiten vises |
| 12 | **Hvem svarte hva** – vis alle lagenes svar på fasitskjermen for flervalg i autopilot, også feil svar | latter | 4 | 2 | 2.0 | ny | README: «det er her latteren kommer». Sjekk hva som vises i dag og forsterk |
| 13 | **Fargeblind-vennlig** riktig/feil (ikon i tillegg til grønt/rødt) | grensesnitt | 2 | 1 | 2.0 | ny | Tilgjengelighet, liten jobb |
| 14 | **Vanskelighetsgrad** på spørsmål og jevn miks i hver runde | innhold | 3 | 4 | 0.8 | ny | Unngår runder som bare er lette eller bare vanskelige |
| 15 | **Automatiske skjermbilder** i playtest (Edge headless) | verktøy | 3 | 3 | 1.0 | ny | Gjør vurderingssteget raskere og mer likt fra gang til gang |
| 16 | **Faktasjekk-verktøy**: trekker 20 tilfeldige spørsmål per kategori til gjennomgang | verktøy | 3 | 2 | 1.5 | ny | Vi har funnet faktafeil i nytt innhold før |
| 17 | **Utfordringskort**: laget på sisteplass får velge kategori for neste runde | spenning | 3 | 3 | 1.0 | ny | Innhentingsmekanikk med valg og prat |
| 17b | **Bløff: kortere venting** – når alle unntatt ett lag har levert løgnen, kortes skrivetiden ned til 15 s; vis «3 av 4 har skrevet» på mobilen | tempo | 4 | 1 | 4.0 | ny | Playtest Bløff: lagene venter i snitt 24 s fra de har levert til neste steg (autopilot ellers 4 s) |
| 18 | **Lagbilde**: ta et bilde med mobilen ved innlogging, vises på podiet | moro | 3 | 3 | 1.0 | ny | Personlig og morsomt på sluttskjermen |

## Logg

| Dato | Runde | Endring | Resultat |
|---|---|---|---|
| 2026-12-05 | 0 | Satte opp loopen: `tools/playtest.js`, `tools/rubric.md`, denne fila, `QUIZ_SPEED` i serveren | Grunnlinje: se under |
| 2026-12-05 | 1 | Fasitskjermen overlapper ikke lenger (søylene krymper, kompakte kort ved 5+ lag, poeng på kortene i stedet for egen linje); emoji-rebus 6vw | **Beholdt.** Tester 75/75. Playtest uendret (ingen feil, 49–53 % svartid). Kritiker: lesbart 3→4, robust 2→4, forstått 3→3, latter 3→3. Funnet underveis: 0e, 0f, 0g |
| 2026-12-05 | 2 | Finale: siste runde i autopilot (≥ 3 runder) gir dobbel poeng, med banner, fanfare og «FINALE ×2». Jokeren kan ikke brukes i finalen («siste sjanse» runden før). Ny servertest | **Beholdt.** Tester 76/76. Playtest 6 spill: avgjort på siste spørsmål i 2 av 6 (før 0 av 6), men fortsatt etter spørsmål 1 i 3 av 6. Bløff avgjort ved 8/10 (før 4/10). Kritiker: spenning 2→3 med forbehold, de andre uendret. Nye punkter: 1b, 1c |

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
