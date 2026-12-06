// Faste spørsmål. Kort form: [spørsmål, [alternativer], indeks for riktig]
const C = (rows) => rows.map(([text, choices, correct]) => ({ text, choices, correct }));

exports.geografi = C([
  ['Hva er hovedstaden i Canada?', ['Toronto', 'Ottawa', 'Vancouver', 'Montreal'], 1],
  ['Hvilken er Europas lengste elv?', ['Donau', 'Volga', 'Rhinen', 'Dnepr'], 1],
  ['Hvilket land har flest innbyggere?', ['Kina', 'USA', 'India', 'Indonesia'], 2],
  ['Hvilket hav er størst?', ['Atlanterhavet', 'Stillehavet', 'Indiahavet', 'Sørishavet'], 1],
  ['Hvilken er Norges lengste fjord?', ['Hardangerfjorden', 'Sognefjorden', 'Geirangerfjorden', 'Trondheimsfjorden'], 1],
  ['Hvilken er Norges største innsjø?', ['Femunden', 'Mjøsa', 'Randsfjorden', 'Tyrifjorden'], 1],
  ['Hvilket land grenser IKKE til Norge?', ['Sverige', 'Finland', 'Russland', 'Danmark'], 3],
  ['Hva er hovedstaden i Australia?', ['Sydney', 'Melbourne', 'Canberra', 'Perth'], 2],
  ['Hvilket kontinent ligger Egypt i?', ['Asia', 'Afrika', 'Europa', 'Oseania'], 1],
  ['I hvilket land ligger Machu Picchu?', ['Bolivia', 'Peru', 'Chile', 'Mexico'], 1],
  ['Hvilket land har flest øyer?', ['Norge', 'Indonesia', 'Sverige', 'Filippinene'], 2],
  ['K2 ligger på grensen mellom Pakistan og …', ['India', 'Nepal', 'Kina', 'Afghanistan'], 2],
  ['Hvilken by kalles «Den evige stad»?', ['Athen', 'Roma', 'Jerusalem', 'Paris'], 1],
  ['Hva er hovedstaden i Tyrkia?', ['Istanbul', 'Ankara', 'Izmir', 'Antalya'], 1],
  ['Hva er verdens største varme ørken?', ['Gobi', 'Sahara', 'Kalahari', 'Atacama'], 1],
  ['Hvor mange fylker har Norge fra 2024?', ['11', '13', '15', '19'], 2],
  ['Hvilken av disse byene ligger lengst nord?', ['Tromsø', 'Bodø', 'Alta', 'Narvik'], 2],
  ['Grønland er en del av hvilket kongerike?', ['Norge', 'Danmark', 'Storbritannia', 'Island'], 1],
  ['Hvilken elv renner gjennom London?', ['Seinen', 'Themsen', 'Donau', 'Rhinen'], 1],
  ['Nairobi er hovedstaden i …', ['Uganda', 'Tanzania', 'Kenya', 'Etiopia'], 2],
  ['Hvilket land har flest tidssoner (med territorier)?', ['Russland', 'USA', 'Frankrike', 'Kina'], 2],
  ['Hvilket av disse landene er IKKE i EU?', ['Østerrike', 'Sveits', 'Belgia', 'Irland'], 1],
]);

exports.vitenskap = C([
  ['Hvor mange ben har en edderkopp?', ['6', '8', '10', '12'], 1],
  ['Hvilket grunnstoff har symbolet Fe?', ['Fluor', 'Jern', 'Fosfor', 'Bly'], 1],
  ['Hvilket grunnstoff har symbolet Au?', ['Sølv', 'Gull', 'Aluminium', 'Argon'], 1],
  ['Hvilken planet er nærmest sola?', ['Venus', 'Mars', 'Merkur', 'Jorda'], 2],
  ['Hvilken planet er størst?', ['Saturn', 'Jupiter', 'Neptun', 'Uranus'], 1],
  ['Hvor mange hjertekamre har et menneske?', ['2', '3', '4', '6'], 2],
  ['Hva er kroppens største organ?', ['Leveren', 'Huden', 'Lungene', 'Hjernen'], 1],
  ['Hvilken gass tar plantene opp fra lufta?', ['Oksygen', 'Nitrogen', 'Karbondioksid', 'Helium'], 2],
  ['Hva er verdens raskeste landdyr?', ['Løve', 'Gepard', 'Antilope', 'Struts'], 1],
  ['Hva er verdens største dyr?', ['Afrikansk elefant', 'Blåhval', 'Kaskelott', 'Hvalhai'], 1],
  ['Hvor mange tenner har et voksent menneske med visdomstenner?', ['28', '30', '32', '36'], 2],
  ['Hva måles i hertz?', ['Effekt', 'Frekvens', 'Spenning', 'Trykk'], 1],
  ['Hvilken blodtype er universell giver?', ['A positiv', 'AB positiv', 'O negativ', 'B negativ'], 2],
  ['Hvor mange bein har et insekt?', ['4', '6', '8', '10'], 1],
  ['Hvilket organ produserer insulin?', ['Leveren', 'Nyrene', 'Bukspyttkjertelen', 'Milten'], 2],
  ['Hva heter stjernen som er nærmest sola?', ['Sirius', 'Proxima Centauri', 'Polarstjernen', 'Betelgeuse'], 1],
  ['Hvor mange planeter er det i solsystemet?', ['7', '8', '9', '10'], 1],
  ['Hvilket landdyr har lengst svangerskap?', ['Hval', 'Elefant', 'Giraff', 'Neshorn'], 1],
  ['Hva kalles en unge av en kenguru?', ['Joey', 'Kalv', 'Valp', 'Kje'], 0],
  ['Hvilket metall er flytende ved romtemperatur?', ['Bly', 'Kvikksølv', 'Tinn', 'Natrium'], 1],
]);

exports.sport = C([
  ['Hvor mange spillere har et fotballag på banen?', ['9', '10', '11', '12'], 2],
  ['Hvilken nasjon har vunnet flest gull i vinter-OL totalt?', ['USA', 'Tyskland', 'Norge', 'Russland'], 2],
  ['Hvor langt er et maraton (avrundet)?', ['40 km', '42 km', '44 km', '46 km'], 1],
  ['Hvor ble sommer-OL 2024 arrangert?', ['London', 'Tokyo', 'Paris', 'Los Angeles'], 2],
  ['Hvilket land vant fotball-VM 2022?', ['Frankrike', 'Argentina', 'Brasil', 'Kroatia'], 1],
  ['Hvor mange ringer har det olympiske flagget?', ['4', '5', '6', '7'], 1],
  ['Hvilken sport forbindes med Wimbledon?', ['Golf', 'Cricket', 'Tennis', 'Hesteveddeløp'], 2],
  ['Hvor mange poeng gir en touchdown i amerikansk fotball?', ['3', '5', '6', '7'], 2],
  ['Hvilken nordmann satte verdensrekord på 400 m hekk i Tokyo-OL?', ['Jakob Ingebrigtsen', 'Karsten Warholm', 'Andreas Thorkildsen', 'Vebjørn Rodal'], 1],
  ['Hvor mange minutter varer en ordinær fotballkamp?', ['80', '90', '100', '120'], 1],
  ['Hvilket land har vunnet flest fotball-VM?', ['Tyskland', 'Italia', 'Brasil', 'Argentina'], 2],
  ['Hvor langt er et olympisk svømmebasseng?', ['25 m', '50 m', '75 m', '100 m'], 1],
  ['Hvor ble vinter-OL 2018 arrangert?', ['Sotsji', 'Pyeongchang', 'Beijing', 'Vancouver'], 1],
  ['Hvor mange hull har en vanlig golfbane?', ['9', '12', '18', '21'], 2],
  ['Hvor mange spillere har et ishockeylag på isen (med keeper)?', ['5', '6', '7', '11'], 1],
  ['I hvilken idrett kan man få en «strike»?', ['Bowling', 'Curling', 'Golf', 'Badminton'], 0],
]);

exports.mat = C([
  ['Hvilket land kommer sushi fra?', ['Kina', 'Japan', 'Korea', 'Thailand'], 1],
  ['Hva er hovedingrediensen i guacamole?', ['Agurk', 'Avokado', 'Kikerter', 'Erter'], 1],
  ['Hvilket land kommer paella fra?', ['Italia', 'Portugal', 'Spania', 'Mexico'], 2],
  ['Hva lages brunost hovedsakelig av?', ['Fløte', 'Myse', 'Smør', 'Kesam'], 1],
  ['Hva er verdens dyreste krydder?', ['Vanilje', 'Kardemomme', 'Safran', 'Kanel'], 2],
  ['Hvilket kjøtt er pinnekjøtt?', ['Svin', 'Sau/lam', 'Storfe', 'Rein'], 1],
  ['Hvilken frukt brukes i en klassisk tarte Tatin?', ['Pære', 'Plomme', 'Eple', 'Fersken'], 2],
  ['Hvilket land kommer champagne fra?', ['Italia', 'Frankrike', 'Spania', 'Tyskland'], 1],
  ['Hva heter den italienske desserten med mascarpone og kaffe?', ['Panna cotta', 'Tiramisu', 'Cannoli', 'Gelato'], 1],
  ['Hvilken nøtt brukes i marsipan?', ['Hasselnøtt', 'Valnøtt', 'Mandel', 'Peanøtt'], 2],
  ['Hva heter den spanske kalde tomatsuppen?', ['Gazpacho', 'Minestrone', 'Borsjtsj', 'Bouillabaisse'], 0],
  ['Fra hvilket land kommer goudaost?', ['Belgia', 'Nederland', 'Sveits', 'Danmark'], 1],
  ['Hva er hovedingrediensen i hummus?', ['Linser', 'Kikerter', 'Bønner', 'Erter'], 1],
  ['Hva slags mat er «lefse»?', ['Fiskerett', 'Flatbrød-lignende bakst', 'Pølse', 'Grøt'], 1],
]);

// Emoji-rebus: [emoji, svar, type]
exports.emoji = [
  ['🦁👑', 'Løvenes konge', 'film'], ['🚢🧊💔', 'Titanic', 'film'], ['🧙‍♂️💍🌋', 'Ringenes herre', 'film'], ['🦖🏝️🧬', 'Jurassic Park', 'film'],
  ['🧊👸⛄', 'Frost', 'film'], ['🐠🔍', 'Oppdrag Nemo', 'film'], ['👻🚫', 'Ghostbusters', 'film'], ['🏠🎈👴', 'Se opp! (Up)', 'film'],
  ['🍫🏭🎩', 'Charlie og sjokoladefabrikken', 'film'], ['🦈🏖️', 'Haisommer', 'film'], ['👽📞🏠', 'E.T.', 'film'], ['🐀👨‍🍳', 'Ratatouille', 'film'],
  ['🧸🤠🚀', 'Toy Story', 'film'], ['🚗⏰⚡', 'Tilbake til fremtiden', 'film'], ['🥊🇺🇸', 'Rocky', 'film'], ['🐼🥋', 'Kung Fu Panda', 'film'],
  ['🦍🏙️', 'King Kong', 'film'], ['🧔🏝️🏐', 'Cast Away', 'film'], ['⏰🐊🏴‍☠️', 'Peter Pan', 'film'], ['💊🕶️', 'Matrix', 'film'],
  ['🌪️👠🦁🤖', 'Trollmannen fra Oz', 'film'], ['🧹⚡👓', 'Harry Potter', 'film'], ['🕷️🧑', 'Spider-Man', 'film'], ['🐒🏔️🤖', 'Planet of the Apes', 'film'],
  ['💜🌧️', 'Purple Rain', 'sang'], ['🏨🌵', 'Hotel California', 'sang'], ['☔🎶', "Singin' in the Rain", 'sang'], ['🍉🍬', 'Watermelon Sugar', 'sang'],
  ['🐯👁️', 'Eye of the Tiger', 'sang'], ['🧊🧊👶', 'Ice Ice Baby', 'sang'], ['🦊❓', 'The Fox', 'sang'], ['🟡🚢', 'Yellow Submarine', 'sang'],
  ['🛣️🔥', 'Highway to Hell', 'sang'], ['💃👑', 'Dancing Queen', 'sang'], ['🌧️☔', 'Umbrella', 'sang'], ['👸💍👸', 'Single Ladies', 'sang'],
  ['🌙🚶', 'Walking on the Moon', 'sang'], ['🔥🌍', 'We Didn’t Start the Fire', 'sang'], ['🚀👨', 'Rocket Man', 'sang'], ['🐍💃', 'Anaconda', 'sang'],
  ['🐈🔄🥣', 'Gå som katten rundt grøten', 'uttrykk'], ['🌳🍎⬇️', 'Eplet faller ikke langt fra stammen', 'uttrykk'], ['🐦✋🔟🏠', 'Bedre med én fugl i hånden enn ti på taket', 'uttrykk'],
  ['🌄💰👄', 'Morgenstund har gull i munn', 'uttrykk'], ['🐱❌🐭💃', 'Når katten er borte, danser musene på bordet', 'uttrykk'], ['🔥👶😨', 'Brent barn skyr ilden', 'uttrykk'],
  ['🦉🌿', 'Det er ugler i mosen', 'uttrykk'], ['🪵🔥⚒️', 'Smi mens jernet er varmt', 'uttrykk'], ['🐻💰', 'Selg ikke skinnet før bjørnen er skutt', 'uttrykk'],
].map(([emoji, answer, kind]) => ({ emoji, answer, kind }));

// Gjett tallet: [spørsmål, fasit, enhet]
exports.numbers = [
  ['Hvor høy er Galdhøpiggen?', 2469, 'moh.'], ['Hvor høyt er Eiffeltårnet (med antenne)?', 330, 'meter'], ['Hvor mye veier en standard gullbarre?', 12.4, 'kg'],
  ['Hvor mange knokler har et voksent menneske?', 206, 'knokler'], ['Hvor langt er det i snitt fra jorda til månen?', 384400, 'km'], ['Hvor høy er Mount Everest?', 8849, 'moh.'],
  ['Hvor høy er Burj Khalifa?', 828, 'meter'], ['Hvor mange medlemsland har FN?', 193, 'land'], ['Hvor mange tangenter har et vanlig piano?', 88, 'tangenter'],
  ['Hvor mange felt er det på et sjakkbrett?', 64, 'felt'], ['Hvor mange minutter bruker sollyset til jorda (ca.)?', 8, 'minutter'], ['Hvor mange liter blod har et voksent menneske (ca.)?', 5, 'liter'],
  ['Hvor lang er Den kinesiske mur med alle deler (målt 2012)?', 21196, 'km'], ['Hvor høy er Frihetsgudinnen fra bakken til fakkelen?', 93, 'meter'],
  ['Hvor mange døgn bruker Mars på én runde rundt sola?', 687, 'døgn'], ['Hvor gammel ble dronning Elizabeth II?', 96, 'år'], ['Hvor dyp er Marianergropen (ca.)?', 10994, 'meter'],
  ['Hvor mange mennesker har gått på månen?', 12, 'personer'], ['Hvor fort går lyden i luft (ca.)?', 343, 'm/s'], ['Hvor fort går lyset?', 299792, 'km/s'],
  ['Hvor mange kommuner har Norge (2024)?', 357, 'kommuner'], ['Hvor mange representanter har Stortinget?', 169, 'representanter'], ['Hvor mange OL-gull vant Marit Bjørgen?', 8, 'gull'],
  ['Hvor langt er hovedspennet på Golden Gate Bridge?', 1280, 'meter'], ['Hvor høyt over Lysefjorden ligger Preikestolen?', 604, 'meter'], ['Hvor mange år varte hundreårskrigen?', 116, 'år'],
  ['Hvor mange stjerner er det i EU-flagget?', 12, 'stjerner'], ['Hvor mange bokstaver har det norske alfabetet?', 29, 'bokstaver'], ['Hvor mange tegn kunne en tweet ha før 2017?', 140, 'tegn'],
  ['Hvor mange sekunder er det i et døgn?', 86400, 'sekunder'], ['Hvor mange land grenser til Tyskland?', 9, 'land'], ['Hvor mange øyne har en vanlig edderkopp (de fleste arter)?', 8, 'øyne'],
].map(([text, answer, unit]) => ({ text, answer, unit, key: text }));

// Film og TV: sitater [sitat, film]
exports.quotes = [
  ['May the Force be with you', 'Star Wars'], ["I'll be back", 'Terminator'], ['Houston, we have a problem', 'Apollo 13'],
  ["Here's looking at you, kid", 'Casablanca'], ["You're gonna need a bigger boat", 'Haisommer'], ['I see dead people', 'Den sjette sansen'],
  ['To infinity and beyond!', 'Toy Story'], ['Why so serious?', 'The Dark Knight'], ['Hasta la vista, baby', 'Terminator 2'], ['My precious', 'Ringenes herre'],
  ['Life is like a box of chocolates', 'Forrest Gump'], ['Just keep swimming', 'Oppdrag Nemo'], ["I'm the king of the world!", 'Titanic'], ['Hakuna Matata', 'Løvenes konge'],
  ['E.T. phone home', 'E.T.'], ['Say hello to my little friend!', 'Scarface'], ["There's no place like home", 'Trollmannen fra Oz'], ['Wax on, wax off', 'Karate Kid'],
  ['Nobody puts Baby in a corner', 'Dirty Dancing'],
].map(([quote, film]) => ({ quote, film, key: quote }));

exports.film = C([
  ['Hva heter kafeen i «Friends»?', ['Central Perk', "Monk's", "MacLaren's", "Luke's"], 0],
  ['Hva heter skolen Harry Potter går på?', ['Galtvort', 'Durmstrang', 'Beauxbatons', 'Hogsmeade'], 0],
  ['Hvilken serie handler om kjemilæreren Walter White?', ['Better Call Saul', 'Breaking Bad', 'Ozark', 'The Wire'], 1],
  ['Hvilken skole går de på i «Skam»?', ['Elvebakken', 'Hartvig Nissen', 'Persbråten', 'Kongshavn'], 1],
  ['Hva heter bilen i «Flåklypa Grand Prix»?', ['Il Tempo Gigante', 'Den Røde Lyn', 'Flåklypa Express', 'Il Furioso'], 0],
  ['Hvem spilte Jack i «Titanic»?', ['Brad Pitt', 'Leonardo DiCaprio', 'Matt Damon', 'Johnny Depp'], 1],
  ['Hvilken film vant Oscar for beste film i 2020?', ['1917', 'Joker', 'Parasite', 'Once Upon a Time in Hollywood'], 2],
  ['Hvem har spilt James Bond i flest offisielle filmer?', ['Sean Connery', 'Roger Moore', 'Pierce Brosnan', 'Daniel Craig'], 1],
  ['Hva heter hobbiten som bærer ringen i «Ringenes herre»?', ['Bilbo', 'Sam', 'Frodo', 'Pippin'], 2],
  ['Hvilken farge har pillen Neo tar i «Matrix»?', ['Blå', 'Rød', 'Grønn', 'Hvit'], 1],
  ['Hvem regisserte «Jurassic Park»?', ['James Cameron', 'George Lucas', 'Steven Spielberg', 'Ridley Scott'], 2],
  ['Hva heter løveungen i «Løvenes konge»?', ['Nala', 'Simba', 'Mufasa', 'Kiara'], 1],
  ['Hva heter snømannen i «Frost»?', ['Sven', 'Olaf', 'Kristoffer', 'Hans'], 1],
  ['Hvilken superhelt er Tony Stark?', ['Captain America', 'Iron Man', 'Thor', 'Batman'], 1],
  ['Hvilket år kom den første «Star Wars»-filmen?', ['1975', '1977', '1980', '1983'], 1],
  ['I hvilken by foregår «Lilyhammer»?', ['Hamar', 'Lillehammer', 'Gjøvik', 'Oslo'], 1],
  ['Hva heter puben i «How I Met Your Mother»?', ["MacLaren's", 'Central Perk', 'Cheers', 'Paddy’s Pub'], 0],
  ['Hvilken serie har «Winter is coming» som kjent replikk?', ['Vikings', 'The Witcher', 'Game of Thrones', 'The Last Kingdom'], 2],
  ['Hva heter den gule svampen som bor i en ananas?', ['Patrick', 'Svampebob', 'Sandy', 'Blekksprut'], 1],
  ['Hvem er Ludvigs beste venn i «Flåklypa»?', ['Reodor Felgen', 'Solan Gundersen', 'Rudolf Blodstrupmoen', 'Mel Gibson'], 1],
]);
// Ferdige film/TV-spørsmål med lyd/bilde (fra den tidligere «Film og TV»-runden)
exports.filmMedia = [
  { text: 'Hvilken serie?', media: { kind: 'spotify', track: "The Rembrandts I'll Be There for You", start: 0 }, choices: ['Seinfeld', 'Friends', 'Frasier', 'How I Met Your Mother'], correct: 1 },
  { text: 'Hvilken serie?', media: { kind: 'spotify', track: 'Ramin Djawadi Game of Thrones Main Title', start: 0 }, choices: ['Vikings', 'The Witcher', 'Game of Thrones', 'Westworld'], correct: 2 },
  { text: 'Hvilken film?', media: { kind: 'spotify', track: "John Williams The Imperial March Darth Vader's Theme", start: 0 }, choices: ['Star Wars', 'Star Trek', 'Indiana Jones', 'Jurassic Park'], correct: 0 },
  { text: 'Hvilken film var denne låta med i?', media: { kind: 'spotify', track: 'Survivor Eye of the Tiger', start: 0 }, choices: ['Top Gun', 'Karate Kid', 'Rambo', 'Rocky III'], correct: 3 },
  { text: 'Hvilken film var denne låta med i?', media: { kind: 'spotify', track: 'Whitney Houston I Will Always Love You', start: 60 }, choices: ['The Bodyguard', 'Titanic', 'Pretty Woman', 'Ghost'], correct: 0 },
  { text: 'Hvilken film?', media: { kind: 'spotify', track: 'Celine Dion My Heart Will Go On', start: 50 }, choices: ['Pearl Harbor', 'Titanic', 'The Notebook', 'Armageddon'], correct: 1 },
  { text: 'Hvilken film?', media: { kind: 'spotify', track: 'Kenny Loggins Danger Zone', start: 0 }, choices: ['Top Gun', 'Days of Thunder', 'Speed', 'Footloose'], correct: 0 },
  { text: 'Hvilken film?', media: { kind: 'spotify', track: 'Ray Parker Jr. Ghostbusters', start: 0 }, choices: ['Gremlins', 'Ghostbusters', 'Beetlejuice', 'Men in Black'], correct: 1 },
  { text: 'Hvilken film?', media: { kind: 'spotify', track: 'Hans Zimmer He\'s a Pirate', start: 0 }, choices: ['Pirates of the Caribbean', 'Gladiator', 'Robin Hood', 'Master and Commander'], correct: 0 },
  { text: 'Hvilken serie?', media: { kind: 'spotify', track: 'Danny Elfman The Simpsons Theme', start: 0 }, choices: ['Family Guy', 'Futurama', 'The Simpsons', 'South Park'], correct: 2 },
];

// Historie: sant eller usant
exports.trueFalse = [
  ['Kleopatra levde nærmere månelandingen i tid enn byggingen av den store pyramiden i Giza.', true],
  ['Universitetet i Oxford er eldre enn Aztekerriket.', true], ['Napoleon var uvanlig lav for sin tid.', false], ['Vikingene hadde horn på hjelmene.', false],
  ['Den kinesiske mur kan ses med det blotte øye fra månen.', false], ['Albert Einstein strøk i matematikk på skolen.', false],
  ['Titanic hadde ikke nok livbåter til alle om bord.', true], ['Eiffeltårnet var opprinnelig ment å være midlertidig.', true],
  ['Norge hadde forbud mot brennevin på 1910- og 1920-tallet.', true], ['Kong Haakon VII var opprinnelig dansk prins.', true],
  ['Fridtjof Nansen fikk Nobels fredspris.', true], ['Det første skirennet i Holmenkollen ble arrangert før år 1900.', true],
  ['Frihetsgudinnen var en gave fra Storbritannia.', false], ['Mammutene døde helt ut før pyramidene i Giza ble bygget.', false],
  ['Det første bildet av jorda tatt fra verdensrommet ble tatt etter 1960.', false], ['Norges grunnlov er en av verdens eldste skrevne grunnlover som fortsatt er i bruk.', true],
  ['Shakespeare og Cervantes døde samme år.', true], ['Romerne brukte urin til å vaske klær.', true], ['Tutankhamon ble bare rundt 19 år gammel.', true],
  ['Pompeii ble ødelagt av Vesuv i år 1066.', false], ['Norske kvinner fikk stemmerett før kvinnene i Sveits.', true],
  ['Den første nobelprisen for fred ble delt ut i Stockholm.', false], ['Columbus trodde han hadde kommet til Asia.', true],
  ['Berlinmuren sto i mer enn 30 år.', false], ['Kong Olav tok trikken under oljekrisen i 1973.', true], ['Norge deltok i Eurovision for første gang i 1960.', true],
  ['Vinter-OL på Lillehammer kom bare to år etter forrige vinter-OL.', true], ['Den første iPhonen hadde ikke App Store.', true],
  ['Roald Amundsen var også den første som nådde Nordpolen til fots.', false], ['Kon-Tiki-flåten var laget av balsatre.', true],
].map(([text, t]) => ({ text, choices: ['Sant', 'Usant'], correct: t ? 0 : 1 }));

// Avisforsiden: overskrifter med et sladdet ord (egne formuleringer)
exports.headlines = C([
  ['«███ har falt!» (Berlin, 1989)', ['Muren', 'Kongen', 'Regjeringen', 'Børsen'], 0],
  ['«Mennesket har landet på ███» (1969)', ['Mars', 'Månen', 'Venus', 'Kometen'], 1],
  ['«Titanic har ███» (1912)', ['ankommet New York', 'sunket', 'kantret i Southampton', 'satt fartsrekord'], 1],
  ['«Folket sa ███ til EF» (1972)', ['ja', 'nei', 'kanskje', 'vent'], 1],
  ['«Bobbysocks vant med ‹La det ███›» (1985)', ['svinge', 'swinge', 'rocke', 'gynge'], 1],
  ['«Elvis er ███» (1977)', ['død', 'gift', 'tilbake', 'i hæren'], 0],
  ['«Mandela er ███ etter 27 år» (1990)', ['president', 'fri', 'gift', 'sykmeldt'], 1],
  ['«Kongen tar ███ under oljekrisen» (1973)', ['trikken', 'sykkelen', 'hesten', 'bussen'], 0],
  ['«Unionen er ███» (1905)', ['oppløst', 'utvidet', 'fornyet', 'forlenget'], 0],
  ['«Amundsen nådde ███ først» (1911)', ['Nordpolen', 'Sydpolen', 'Grønland', 'Svalbard'], 1],
  ['«Radioaktivt ███ over Norge» (1986)', ['nedfall', 'regn', 'nordlys', 'utslipp fra Sverige'], 0],
  ['«Apple lanserer ███» (2007)', ['iPod', 'iPad', 'iPhone', 'iMac'], 2],
  ['«Magnus er ███!» (2013)', ['olympisk mester', 'verdensmester', 'stormester', 'norgesmester'], 1],
  ['«Askeskyen stanser all ███» (2010)', ['togtrafikk', 'flytrafikk', 'skipsfart', 'skolegang'], 1],
  ['«Olje funnet i ███» (1969)', ['Nordsjøen', 'Barentshavet', 'Mjøsa', 'Skagerrak'], 0],
  ['«Luftskipet Hindenburg i ███» (1937)', ['flammer', 'rute', 'havn', 'storm'], 0],
  ['«Gro blir ███» (1981)', ['FN-sjef', 'statsminister', 'ordfører', 'stortingspresident'], 1],
  ['«Norge vinner ███ på hjemmebane» (Lillehammer 1994)', ['medaljetoppen', 'ingenting', 'bare sølv', 'fotball-EM'], 0],
  ['«Rybak vant med rekordmange ███» (2009)', ['poeng', 'stemmer', 'fans', 'feler'], 0],
  ['«Freden er ███!» (1945)', ['her', 'tapt', 'utsatt', 'over'], 0],
]);

// ---------- Utvidelse (desember 2026) ----------
// R: [spørsmål, riktig, [gale]] – riktig svar plasseres på en fast, men varierende plass (samme hver bygging)
const spot = (s, n) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % n; };
const R = (rows) => rows.map(([text, right, wrong]) => {
  const choices = [...wrong]; const i = spot(text, wrong.length + 1); choices.splice(i, 0, right);
  return { text, choices, correct: i };
});
exports.R = R;

exports.quotes.push(...[
  ["Here's Johnny!", 'Ondskapens hotell'], ['You talking to me?', 'Taxi Driver'], ["I'm gonna make him an offer he can't refuse", 'Gudfaren'],
  ["Frankly, my dear, I don't give a damn", 'Tatt av vinden'], ["You can't handle the truth!", 'A Few Good Men'], ['I feel the need – the need for speed!', 'Top Gun'],
  ['Show me the money!', 'Jerry Maguire'], ['There can be only one', 'Highlander'], ["Roads? Where we're going, we don't need roads", 'Tilbake til fremtiden'],
  ['Bond. James Bond.', 'Dr. No'], ['Inconceivable!', 'Prinsessebruden'], ['I am Groot', 'Guardians of the Galaxy'], ['Avengers … assemble!', 'Avengers: Endgame'],
  ["I'm Batman", 'Batman'], ['You shall not pass!', 'Ringenes herre'], ['Hello, Clarice', 'Når lammene tier'], ['Yippee-ki-yay', 'Die Hard'],
  ['They may take our lives, but they will never take our freedom!', 'Braveheart'], ['Are you not entertained?', 'Gladiator'], ['This is Sparta!', '300'],
  ['The first rule of Fight Club is: you do not talk about Fight Club', 'Fight Club'], ["Well, nobody's perfect", 'Noen liker det hett'],
  ["I'll have what she's having", 'Når Harry møtte Sally'], ['Keep the change, ya filthy animal', 'Alene hjemme'], ["It's alive! It's alive!", 'Frankenstein'],
  ['Ogres are like onions', 'Shrek'], ['Wakanda forever!', 'Black Panther'], ['With great power comes great responsibility', 'Spider-Man'],
].map(([quote, film]) => ({ quote, film, key: quote })));

exports.film.push(...R([
  ['Hva heter hotellet i «Ondskapens hotell»?', 'Overlook Hotel', ['Bates Motel', 'Grand Budapest Hotel', 'Hotel California']],
  ['Hvem spiller Jack Sparrow i «Pirates of the Caribbean»?', 'Johnny Depp', ['Orlando Bloom', 'Geoffrey Rush', 'Javier Bardem']],
  ['Hvilken animasjonsfilm fra 2013 har sangen «Let It Go»?', 'Frost', ['Vaiana', 'Rapunzel', 'Modig']],
  ['Hvem regisserte «Verdens verste menneske» (2021)?', 'Joachim Trier', ['Erik Poppe', 'Bent Hamer', 'Joachim Rønning']],
  ['Hva heter faren i «The Simpsons»?', 'Homer', ['Peter', 'Stan', 'Hank']],
  ['Hvilken serie handler om en vennegjeng i Hawkins, Indiana?', 'Stranger Things', ['Dark', 'Riverdale', 'The OA']],
  ['Hva heter «dragenes mor» i «Game of Thrones»?', 'Daenerys Targaryen', ['Cersei Lannister', 'Sansa Stark', 'Margaery Tyrell']],
  ['Hvem spilte Hermine Grang i Harry Potter-filmene?', 'Emma Watson', ['Emma Stone', 'Bonnie Wright', 'Evanna Lynch']],
  ['Hva heter roboten WALL-E forelsker seg i?', 'EVE', ['AUTO', 'MO', 'BB-8']],
  ['Hvilken norsk film fra 2015 handler om en flodbølge i Geiranger?', 'Bølgen', ['Skjelvet', 'Kon-Tiki', 'Max Manus']],
  ['Hvem regisserte «Pulp Fiction»?', 'Quentin Tarantino', ['Martin Scorsese', 'Steven Soderbergh', 'Guy Ritchie']],
  ['I hvilken by foregår «Seinfeld»?', 'New York', ['Los Angeles', 'Chicago', 'Boston']],
  ['Hva heter de små gule hjelperne i «Grusomme meg»?', 'Minions', ['Smurfene', 'Oompa-Loompaene', 'Gremlins']],
  ['Hvilken serie handler om kokken Carmy Berzatto?', 'The Bear', ['Boiling Point', 'Kitchen Confidential', 'Burnt']],
  ['Hva heter skurken i «Løvenes konge»?', 'Scar', ['Jafar', 'Ursula', 'Hades']],
  ['Hvilket år kom den første Harry Potter-filmen?', '2001', ['1999', '2003', '2005']],
  ['Hvem spilte Forrest Gump?', 'Tom Hanks', ['Kevin Costner', 'Robin Williams', 'Bill Murray']],
  ['Hvilken serie handler om det britiske kongehuset under Elizabeth II?', 'The Crown', ['Downton Abbey', 'Victoria', 'The Tudors']],
  ['Hvem skapte Mikke Mus?', 'Walt Disney', ['William Hanna', 'Chuck Jones', 'Stan Lee']],
  ['Hva heter Batmans butler?', 'Alfred', ['Jarvis', 'Jeeves', 'Lucius']],
  ['I hvilken film fra 1994 får Jim Carrey superkrefter av en gammel maske?', 'The Mask', ['Ace Ventura', 'Dum og dummere', 'Liar Liar']],
]));

exports.filmMedia.push(...[
  ['Hvilken film?', 'Hans Zimmer Time Inception', 'Inception', ['Interstellar', 'Dunkirk', 'Tenet']],
  ['Hvilken film?', "John Williams Hedwig's Theme", 'Harry Potter', ['Narnia', 'Ringenes herre', 'Hook']],
  ['Hvilken film?', 'John Williams Theme from Jurassic Park', 'Jurassic Park', ['King Kong', 'Godzilla', 'Indiana Jones']],
  ['Hvilken film?', 'Vangelis Chariots of Fire', 'Ildvognene', ['Rocky', 'Blade Runner', 'Gandhi']],
  ['Hvilken film?', 'Ennio Morricone The Good, the Bad and the Ugly Main Theme', 'Den gode, den onde og den grusomme', ['Django', 'Høyt på en hest', 'Unforgiven']],
  ['Hvilken film?', 'Bill Conti Gonna Fly Now', 'Rocky', ['Karate Kid', 'Creed', 'Raging Bull']],
  ['Hvilken film?', 'Lalo Schifrin Mission: Impossible Theme', 'Mission: Impossible', ['James Bond', 'The Bourne Identity', 'Ocean’s Eleven']],
  ['Hvilken filmserie?', 'Monty Norman James Bond Theme', 'James Bond', ['Mission: Impossible', 'Kingsman', 'Austin Powers']],
  ['Hvilken film?', 'Henry Mancini The Pink Panther Theme', 'Den rosa panteren', ['Inspektør Clouseau i Hongkong', 'Tom & Jerry', 'Garfield']],
  ['Hvilken film?', 'John Williams Main Title Jaws', 'Haisommer', ['Orca', 'Piranha', 'The Meg']],
  ['Hvilken film?', 'Howard Shore Concerning the Hobbits', 'Ringenes herre', ['Narnia', 'Willow', 'Harry Potter']],
].map(([text, track, right, wrong]) => { const choices = [...wrong]; const i = spot(track, 4); choices.splice(i, 0, right); return { text, media: { kind: 'spotify', track, start: 0 }, choices, correct: i }; }));

exports.numbers.push(...[
  ['Hvor høy er Snøhetta (Stortoppen)?', 2286, 'moh.'], ['Hvor lang er Mjøsa?', 117, 'km'], ['Hvor dyp er Hornindalsvatnet, Europas dypeste innsjø?', 514, 'meter'],
  ['Hvor lang er Sognefjorden?', 205, 'km'], ['Hvor høy er Vøringsfossen (samlet fallhøyde)?', 182, 'meter'], ['Hvor mange land er medlem av EU (2024)?', 27, 'land'],
  ['Hvor mange kort er det i en kortstokk uten jokere?', 52, 'kort'], ['Hvor høy er Kilimanjaro?', 5895, 'moh.'], ['Hvor lang er Nilen (ca.)?', 6650, 'km'],
  ['Hvor mange tenner har et voksent menneske med visdomstenner?', 32, 'tenner'], ['Hvor mange hjerter har en blekksprut?', 3, 'hjerter'],
  ['Hvor gammel ble Henrik Ibsen?', 78, 'år'], ['Hvor lang er Norges kystlinje med alle øyene (ca.)?', 100915, 'km'], ['Hvor langt er et maratonløp?', 42195, 'meter'],
  ['Hvor mange kilo veier en voksen afrikansk elefantokse (ca.)?', 6000, 'kg'], ['Hvor høyt er Operahuset i Sydney?', 65, 'meter'],
  ['Hvor mange trappetrinn er det til toppen av Eiffeltårnet?', 1665, 'trinn'], ['Hvor lang er Norges landegrense mot Russland?', 196, 'km'],
  ['Hvor mange øyer, holmer og skjær har Norge (Kartverket 2023)?', 239057, 'øyer'], ['Hvor lang er kystlinja til fastlands-Norge med fjorder, men uten øyer?', 28953, 'km'],
  ['Hvor mange døgn varte Apollo 11-ferden, fra oppskyting til landing på jorda?', 8, 'døgn'], ['Hvor mange ganger har Norge vunnet Eurovision?', 3, 'ganger'],
  ['Hvor mange kalorier er det i ett gram fett (ca.)?', 9, 'kcal'], ['Hvor lang er jordas omkrets ved ekvator?', 40075, 'km'],
  ['Hvor varm er overflaten på sola (ca.)?', 5500, '°C'], ['Hvor mange land deltok i den første Eurovision-finalen i 1956?', 7, 'land'],
  ['Hva er summen av vinklene i en trekant?', 180, 'grader'], ['Hvor lang er Lærdalstunnelen?', 24.5, 'km'], ['Hvor høy er Kristus-statuen i Rio (uten sokkel)?', 30, 'meter'],
  ['Hvor mange år satt Nelson Mandela i fengsel?', 27, 'år'], ['Hvor mange tusen innbyggere har Oslo kommune (2024, ca.)?', 717, 'tusen'],
  ['Hvor mange beinpar har en edderkopp?', 4, 'par'], ['Hvor høyt er Empire State Building til taket (uten antenne)?', 381, 'meter'],
  ['Hvor gammelt er universet (ca.)?', 13.8, 'milliarder år'], ['Hvor mange spillere har et ishockeylag på isen samtidig, med keeper?', 6, 'spillere'],
].map(([text, answer, unit]) => ({ text, answer, unit, key: text })));

exports.trueFalse.push(...[
  ['Pyramidene i Giza ble bygget av slaver.', false], ['Kleopatra var egyptisk av avstamning.', false], ['Vikingene kom til Amerika før Columbus.', true],
  ['Kong Olav V vant OL-gull i seiling.', true], ['Norge var nøytralt under første verdenskrig.', true], ['Hitler var tysk statsborger hele livet.', false],
  ['Marie Curie fikk nobelpris i to ulike vitenskaper.', true], ['Sputnik 1 var en amerikansk satellitt.', false],
  ['De første moderne olympiske lekene ble arrangert i Athen i 1896.', true], ['Fyrstikken ble oppfunnet før den første lighteren.', false],
  ['Henrik Ibsen ble født i Skien.', true], ['Edvard Munch laget flere versjoner av «Skrik».', true], ['Nobels fredspris deles ut i Oslo.', true],
  ['Vulkanutbruddet på Krakatoa i 1883 ble hørt mer enn 4000 km unna.', true], ['Napoleon ble gravlagt på Elba.', false],
  ['Det var mer enn 2000 mennesker om bord på Titanic.', true], ['Japan angrep Pearl Harbor i 1941.', true],
  ['Roald Amundsen omkom under en redningsaksjon i 1928.', true], ['Norges første statsminister var Gro Harlem Brundtland.', false],
  ['Berlinmuren falt samme år som protestene på Den himmelske freds plass.', true], ['Telefonen ble oppfunnet før glødelampen.', true],
  ['Dinosaurer og mennesker levde samtidig.', false], ['Den første kvinnen i verdensrommet kom fra Sovjetunionen.', true],
  ['De norske stavkirkene ble bygget i vikingtiden.', false], ['Svartedauden kom til Norge med et skip til Bergen.', true],
  ['Grunnloven er datert og underskrevet på Eidsvoll 17. mai 1814.', true], ['Oslo het Kristiania fram til 1925.', true],
  ['Den kinesiske mur ble bygget på under hundre år.', false], ['Isaac Newton var også sjef for den kongelige myntverkstedet i England.', true],
  ['Charles Darwin reiste jorda rundt med skipet HMS Beagle.', true], ['Vincent van Gogh solgte hundrevis av malerier mens han levde.', false],
].map(([text, t]) => ({ text, choices: ['Sant', 'Usant'], correct: t ? 0 : 1 })));

exports.headlines.push(...R([
  ['«Challenger ███ etter oppskytingen» (1986)', 'eksploderte', ['landet', 'forsvant', 'snudde']],
  ['«Prinsesse Diana er ███» (1997)', 'død', ['gift igjen', 'dronning', 'skilt']],
  ['«Tvillingtårnene har ███» (2001)', 'kollapset', ['blitt solgt', 'fått ny eier', 'åpnet']],
  ['«Obama blir USAs første ███ president» (2008)', 'svarte', ['yngste', 'kvinnelige', 'demokratiske']],
  ['«Dolly er verdens første klonede ███» (1997)', 'sau', ['ku', 'gris', 'hund']],
  ['«Britene stemte for å ███ EU» (2016)', 'gå ut av', ['bli i', 'utvide', 'lede']],
  ['«Kong Olav er ███» (1991)', 'død', ['abdisert', '90 år', 'gift']],
  ['«███ tok det første steget på månen» (1969)', 'Neil Armstrong', ['Buzz Aldrin', 'Michael Collins', 'Jurij Gagarin']],
  ['«Gagarin er første ███ i verdensrommet» (1961)', 'menneske', ['hund', 'kvinne', 'amerikaner']],
  ['«Sovjetunionen er ███» (1991)', 'oppløst', ['utvidet', 'i krig', 'gjenforent']],
  ['«Vikingskip funnet på ███ i Vestfold» (1904)', 'Oseberg', ['Gokstad', 'Tune', 'Borre']],
  ['«Heyerdahl i mål med ███» (1947)', 'Kon-Tiki', ['Ra', 'Fram', 'Gjøa']],
  ['«Nansen har krysset ███ på ski» (1888)', 'Grønland', ['Svalbard', 'Island', 'Antarktis']],
  ['«Alle kvinner får ███ i Norge» (1913)', 'stemmerett', ['førerkort', 'arverett', 'lik lønn']],
  ['«Norge ███ ned» (mars 2020)', 'stenger', ['bygger', 'legger', 'tar']],
  ['«Norge tar ███ i OL-fotballen» (1936)', 'bronse', ['gull', 'sølv', 'en finaleplass']],
  ['«Björn ███ vinner Wimbledon for femte gang på rad» (1980)', 'Borg', ['Ulvaeus', 'Andersson', 'Skifs']],
  ['«Euroen kommer som ███» (2002)', 'sedler og mynter', ['gull', 'nettpenger', 'sjekk']],
  ['«Titanic-vraket er ███» (1985)', 'funnet', ['hevet', 'solgt', 'sprengt']],
  ['«Pluto er ikke lenger en ███» (2006)', 'planet', ['stjerne', 'måne', 'komet']],
  ['«Notre-Dame i ███» (2019)', 'flammer', ['ruiner', 'vann', 'snø']],
]));

exports.sport.push(...R([
  ['Hvor mange spillere har et vannpololag i vannet (med keeper)?', '7', ['5', '6', '11']],
  ['Hvor høy er en basketballkurv over gulvet (ca.)?', '3,05 m', ['2,75 m', '3,35 m', '3,60 m']],
  ['Hvor mange sett må man vinne for å vinne en herrefinale i Wimbledon?', '3', ['2', '4', '5']],
  ['Hva heter den høyeste poengsummen i én runde dart med tre piler?', '180', ['150', '170', '200']],
  ['Hvilken by arrangerte vinter-OL i 1994?', 'Lillehammer', ['Oslo', 'Albertville', 'Calgary']],
  ['Hvilken by arrangerte vinter-OL i 1952?', 'Oslo', ['Lillehammer', 'Squaw Valley', 'St. Moritz']],
  ['Hva kalles en golfrunde ett slag under par på ett hull?', 'Birdie', ['Eagle', 'Bogey', 'Albatross']],
  ['Hva kalles det når en spiller scorer tre mål i én kamp?', 'Hattrick', ['Treer', 'Triple', 'Grand slam']],
  ['Hvilket land vant fotball-VM for kvinner i 1995?', 'Norge', ['USA', 'Tyskland', 'Sverige']],
  ['Hvor lang er en langrennsløype på femmila?', '50 km', ['30 km', '42 km', '15 km']],
  ['Hvilken idrett er Tour de France?', 'Sykling', ['Bilsport', 'Seiling', 'Løping']],
  ['Hvilken farge har ledertrøya i Tour de France?', 'Gul', ['Grønn', 'Rosa', 'Hvit med røde prikker']],
  ['Hvilket land arrangerte vinter-OL i 2022?', 'Kina', ['Japan', 'Sør-Korea', 'Russland']],
  ['Hvilken idrett bruker en «shuttlecock» (fjærball)?', 'Badminton', ['Squash', 'Tennis', 'Padel']],
  ['Hvor mange ganger går løperne rundt banen på 1500 m (400 m-bane)?', '3¾', ['3', '4', '4½']],
  ['Hva heter NFL-finalen i amerikansk fotball?', 'Super Bowl', ['World Series', 'Stanley Cup', 'NBA Finals']],
  ['Hvilket trofé spiller NHL-lagene om?', 'Stanley Cup', ['Super Bowl', 'Davis Cup', 'Ryder Cup']],
  ['Hvor mange stener har hvert lag per omgang (end) i curling?', '8', ['6', '10', '12']],
  ['Hvilket norsk fotballag nådde semifinalen i Europa League i 2025?', 'Bodø/Glimt', ['Molde', 'Rosenborg', 'Brann']],
  ['Hvilket land har vunnet flest herre-VM i ishockey?', 'Russland/Sovjetunionen', ['Canada', 'Sverige', 'Tsjekkia']],
  ['Hvor mange minutter varer en NBA-kamp (ordinær tid)?', '48', ['40', '60', '36']],
  ['Hvilken svømmeart er raskest?', 'Crawl (fri)', ['Butterfly', 'Bryst', 'Rygg']],
  ['I hvilken idrett finner man disiplinen «halfpipe»?', 'Snøbrett', ['Alpint', 'Skihopp', 'Kunstløp']],
  ['Hvor mange kvadrater har et sjakkbrett?', '64', ['49', '81', '100']],
  ['Hvilket land arrangerte fotball-VM i 2014?', 'Brasil', ['Russland', 'Sør-Afrika', 'Tyskland']],
  ['Hvilken nordmann vant Tour de France-etapper og ble kalt «God of Thunder»?', 'Thor Hushovd', ['Alexander Kristoff', 'Edvald Boasson Hagen', 'Kurt Asle Arvesen']],
  ['Hvor lang er en tennisbane (ca.)?', '24 m', ['18 m', '30 m', '36 m']],
  ['Hva heter den mest kjente sykkelklassikeren mellom to franske byer, kalt «Helvete i nord»?', 'Paris–Roubaix', ['Milano–Sanremo', 'Flandern rundt', 'Liège–Bastogne–Liège']],
  ['Hvor mange spillere er det på et rugbylag (rugby union) på banen?', '15', ['11', '13', '18']],
  ['Hvilken idrett utøver man i Holmenkollen hver mars, i tillegg til langrenn?', 'Skihopp', ['Alpint', 'Skøyter', 'Biathlon i sommerformat']],
  ['Hvor mange disipliner er det i en tikamp?', '10', ['7', '8', '12']],
  ['Hvor mange disipliner er det i en sjukamp?', '7', ['5', '8', '10']],
  ['Hva er høyeste mulige brudd (maximum break) i snooker, uten frispill?', '147', ['100', '155', '180']],
  ['Hvilken idrett har Ryder Cup?', 'Golf', ['Tennis', 'Seiling', 'Cricket']],
  ['Hvilken idrett har Davis Cup?', 'Tennis', ['Golf', 'Seiling', 'Polo']],
  ['Hvem ble den første til å løpe 100 m under 10 sekunder med elektronisk tid?', 'Jim Hines', ['Carl Lewis', 'Jesse Owens', 'Usain Bolt']],
  ['Hva er en «ippon»?', 'Full seier i judo', ['Et spark i taekwondo', 'Et slag i karate', 'En kast i bryting']],
  ['Hvor mange poeng er et feltmål verdt i amerikansk fotball?', '3', ['1', '2', '6']],
  ['Hvilken by har Bislett stadion?', 'Oslo', ['Bergen', 'Trondheim', 'Stavanger']],
  ['Hvor langt er et halvmaraton (avrundet)?', '21 km', ['20 km', '25 km', '18 km']],
  ['Hvilken by arrangerte sommer-OL i 2016?', 'Rio de Janeiro', ['London', 'Tokyo', 'Beijing']],
]));

// Utvidelse (desember 2026)
{ const more = require('./more-static');
  exports.emoji.push(...more.emoji.map(([emoji, answer, kind]) => ({ emoji, answer, kind })));
  exports.quotes.push(...more.quotes.map(([quote, film]) => ({ quote, film, key: quote }))); }
