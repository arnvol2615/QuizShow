// «Skriv svaret» – spørsmål der lagene skriver inn svaret på mobilen.
// Rettingen tåler små skrivefeil (server.js), og her ligger andre godkjente skrivemåter (alt).
// Kort form for håndskrevne spørsmål: [spørsmål, fasit, [andre godkjente svar]]

// Andre navn på land (engelsk navn godtas automatisk)
const countryAlt = {
  'Storbritannia': ['UK', 'England', 'Det forente kongerike', 'Great Britain', 'Britain'], 'USA': ['Amerika', 'De forente stater', 'United States', 'US'],
  'Nederland': ['Holland'], 'Tsjekkia': ['Den tsjekkiske republikk', 'Czechia'], 'Sør-Korea': ['Korea'], 'Kina': ['Folkerepublikken Kina'],
  'Elfenbenskysten': ["Côte d'Ivoire", 'Cote dIvoire'], 'Hellas': ['Grekenland'], 'Tyrkia': ['Türkiye'], 'Filippinene': ['Filipinene'],
  'Hviterussland': ['Belarus'], 'Russland': ['Russia'], 'Saudi-Arabia': ['Saudi Arabia'],
};
// Andre navn på hovedsteder (engelsk og gamle navn)
const capitalAlt = {
  'København': ['Copenhagen'], 'Helsingfors': ['Helsinki'], 'Reykjavík': ['Reykjavik'], 'Brussel': ['Brussels', 'Bruxelles'], 'Wien': ['Vienna'],
  'Roma': ['Rome', 'Rom'], 'Lisboa': ['Lisbon', 'Lissabon'], 'Athen': ['Athens', 'Athina'], 'Warszawa': ['Warsaw', 'Warsawa'], 'Praha': ['Prague', 'Prag'],
  'Moskva': ['Moscow'], 'Beograd': ['Belgrade'], 'București': ['Bucuresti', 'Bucharest', 'Bukarest'], 'Kyiv': ['Kiev', 'Kijev'],
  'Washington, D.C.': ['Washington', 'Washington DC'], 'Mexico by': ['Mexico City', 'Ciudad de Mexico', 'Mexico'], 'Brasília': ['Brasilia'],
  'Bogotá': ['Bogota'], 'Havanna': ['Havana', 'La Habana'], 'Beijing': ['Peking'], 'New Delhi': ['Delhi'], 'Ulan Bator': ['Ulaanbaatar'],
  'Riyadh': ['Riyad', 'Ar-Riyad'], 'Teheran': ['Tehran'], 'Kairo': ['Cairo'], 'Alger': ['Algiers'], 'Addis Abeba': ['Addis Ababa'],
  "N'Djamena": ['Ndjamena'], 'Singapore': ['Singapore by'], 'Luxembourg': ['Luxemburg'], 'Kathmandu': ['Katmandu'],
};
// Etternavn godtas for personer – unntatt når flere i lista deler det. Noen trenger egne kortformer.
const personAlt = {
  'Martin Luther King': ['MLK', 'Martin Luther King Jr'], 'John F. Kennedy': ['JFK', 'Kennedy'], 'Dronning Elizabeth II': ['Elizabeth', 'Dronning Elizabeth', 'Queen Elizabeth'],
  'Kong Harald V': ['Harald', 'Kong Harald'], 'Dronning Sonja': ['Sonja'], 'Kronprins Haakon': ['Haakon'], 'Prinsesse Diana': ['Diana', 'Lady Di'],
  'Kong Charles III': ['Charles', 'Kong Charles', 'Prins Charles'], 'Wolfgang Amadeus Mozart': ['Mozart'], 'Ludwig van Beethoven': ['Beethoven'],
  'Vincent van Gogh': ['van Gogh', 'Gogh'], 'Galileo Galilei': ['Galileo', 'Galilei'], 'Mahatma Gandhi': ['Gandhi'], 'Jurij Gagarin': ['Gagarin', 'Yuri Gagarin'],
  'Gro Harlem Brundtland': ['Gro', 'Brundtland'], 'Kjetil André Aamodt': ['Aamodt', 'Kjetil Andre Aamodt'], 'Ole Einar Bjørndalen': ['Bjørndalen'],
  'Cristiano Ronaldo': ['Ronaldo'], 'Lionel Messi': ['Messi'], 'Beyoncé': ['Beyonce'], 'Salvador Dalí': ['Dali'], 'Leonardo DiCaprio': ['DiCaprio', 'Di Caprio'],
};
const TITLES = new Set(['kong', 'dronning', 'prins', 'prinsesse', 'kronprins']);
function personAlts(people) {
  const last = (n) => n.split(' ').filter(w => !TITLES.has(w.toLowerCase()) && !/^[IVX]+$/.test(w)).pop();
  const count = {};
  for (const p of people) { const l = last(p.name); count[l] = (count[l] || 0) + 1; }
  return people.map(p => {
    const l = last(p.name), alt = [...(personAlt[p.name] || [])];
    if (p.name.includes(' ') && l && l.length >= 4 && count[l] === 1 && !alt.includes(l)) alt.push(l);
    return { ...p, alt };
  });
}

const Q = (rows) => rows.map(([text, answer, accept = []]) => ({ text, mode: 'text', answer, accept }));

const questions = Q([
  // Geografi
  ['Hva heter Norges lengste elv?', 'Glomma', ['Glåma']],
  ['Hva heter Norges største innsjø?', 'Mjøsa', ['Mjøsen']],
  ['Hva heter Norges høyeste fjell?', 'Galdhøpiggen'],
  ['Hva heter verdens høyeste fjell?', 'Mount Everest', ['Everest', 'Chomolungma']],
  ['Hva heter verdens lengste elv (ifølge de fleste oppslagsverk)?', 'Nilen', ['Nile', 'Nil']],
  ['Hva heter verdens største ørken (som ikke er en polarørken)?', 'Sahara'],
  ['Hva heter verdens største hav?', 'Stillehavet', ['Det stille hav', 'Pacific']],
  ['Hvilken by er hovedstaden i Australia?', 'Canberra'],
  ['Hvilket land har flest innbyggere i verden?', 'India'],
  ['Hva heter fjellkjeden mellom Europa og Asia i Russland?', 'Ural', ['Uralfjellene']],
  ['Hva heter havet mellom Norge og Storbritannia?', 'Nordsjøen', ['North Sea']],
  ['Hvilken by kalles «Den evige stad»?', 'Roma', ['Rome', 'Rom']],
  ['Hvilket land har formen til en støvel?', 'Italia', ['Italy']],
  ['Hva heter øya der Norges nordligste by Longyearbyen ligger?', 'Spitsbergen', ['Svalbard']],
  ['Hvilken norsk by har Bryggen, Fløyen og Fisketorget?', 'Bergen'],
  ['Hva heter Norges nordligste fylke?', 'Finnmark', ['Troms og Finnmark']],
  ['Hvilket kontinent er det eneste uten fast befolkning?', 'Antarktis', ['Antarctica', 'Sydpolen']],
  ['Hva heter den lengste elva i Europa?', 'Volga'],
  ['I hvilket land ligger Machu Picchu?', 'Peru'],
  // Natur og vitenskap
  ['Hvilket grunnstoff har kjemisk symbol Fe?', 'Jern', ['Iron']],
  ['Hvilket grunnstoff har kjemisk symbol Au?', 'Gull', ['Gold']],
  ['Hvilket grunnstoff har kjemisk symbol O?', 'Oksygen', ['Surstoff', 'Oxygen']],
  ['Hva heter planeten nærmest sola?', 'Merkur', ['Mercury']],
  ['Hva heter den største planeten i solsystemet?', 'Jupiter'],
  ['Hvilken planet kalles «den røde planeten»?', 'Mars'],
  ['Hva heter galaksen vi bor i?', 'Melkeveien', ['Melkevegen', 'Milky Way']],
  ['Hva er kroppens største organ?', 'Huden', ['Hud', 'Skinnet']],
  ['Hva heter det minste beinet i kroppen (i øret)?', 'Stigbøylen', ['Stigbøyle']],
  ['Hva heter verdens største pattedyr?', 'Blåhval', ['Blåhvalen']],
  ['Hva heter verdens raskeste landdyr?', 'Gepard', ['Geparden', 'Cheetah']],
  ['Hvilken gass tar plantene opp fra lufta i fotosyntesen?', 'Karbondioksid', ['CO2', 'Kulldioksid', 'Karbondioksyd']],
  ['Hva kalles en babykenguru?', 'Joey'],
  ['Hva kalles et dyr som både spiser planter og kjøtt?', 'Altetende', ['Omnivor', 'Altetere', 'Altetar']],
  ['Hvilken fugl er Norges nasjonalfugl?', 'Fossekall', ['Fossekallen']],
  ['Hva heter Norges nasjonalblomst?', 'Røsslyng', ['Lyng']],
  ['Hvem formulerte relativitetsteorien?', 'Albert Einstein', ['Einstein']],
  ['Hvem oppdaget penicillinet?', 'Alexander Fleming', ['Fleming']],
  ['Hvor mange bein har en edderkopp? (skriv tallet)', '8', ['åtte', 'atte']],
  ['Hvor mange hjertekamre har et menneskehjerte? (skriv tallet)', '4', ['fire']],
  // Kultur og historie
  ['Hvem malte «Skrik»?', 'Edvard Munch', ['Munch']],
  ['Hvem skrev «Et dukkehjem»?', 'Henrik Ibsen', ['Ibsen']],
  ['Hvem skrev «Pippi Langstrømpe»?', 'Astrid Lindgren', ['Lindgren']],
  ['Hvem malte «Mona Lisa»?', 'Leonardo da Vinci', ['da Vinci', 'Leonardo']],
  ['Hvem var den første personen på månen?', 'Neil Armstrong', ['Armstrong']],
  ['Hvem var den første på Sydpolen?', 'Roald Amundsen', ['Amundsen']],
  ['Hvilket skip sank på jomfruturen i 1912?', 'Titanic'],
  ['Hva heter den kjente norske flåten Thor Heyerdahl krysset Stillehavet med?', 'Kon-Tiki', ['Kon Tiki', 'Kontiki']],
  ['I hvilken by ble OL arrangert i Norge i 1994?', 'Lillehammer'],
  ['Hvilket år ble Norge selvstendig fra Sverige? (skriv årstallet)', '1905'],
  ['Hvilket år falt Berlinmuren? (skriv årstallet)', '1989'],
  ['Hvilket år gikk Titanic ned? (skriv årstallet)', '1912'],
  ['Hva het den første kvinnelige statsministeren i Norge (fullt navn)?', 'Gro Harlem Brundtland', ['Gro', 'Brundtland']],
  ['Hva het vikingkongen som ifølge sagaene samlet Norge til ett rike?', 'Harald Hårfagre', ['Harald Harfagre', 'Hårfagre']],
  ['Hva heter Norges nasjonalsang?', 'Ja, vi elsker dette landet', ['Ja vi elsker']],
  ['Hvilken gresk gud var hersker over havet?', 'Poseidon'],
  ['Hva heter tordenguden i norrøn mytologi?', 'Tor', ['Thor']],
  ['Hva heter Odins åttebeinte hest?', 'Sleipner', ['Sleipnir']],
  // Film, TV og musikk
  ['Hva heter snømannen i «Frost»?', 'Olaf'],
  ['Hva heter løven i «Løvenes konge»?', 'Simba'],
  ['Hva heter Harry Potters ugle?', 'Hedvig', ['Hedwig']],
  ['Hva heter trollmannen i «Ringenes herre» som sier «You shall not pass»?', 'Gandalf'],
  ['Hva heter skurken i «Star Wars» med svart hjelm og pustelyd?', 'Darth Vader', ['Vader', 'Anakin Skywalker']],
  ['Hva heter det grønne trollet som bor i en sump i DreamWorks-filmene?', 'Shrek'],
  ['Hvilken gruppe sang «Dancing Queen»?', 'ABBA'],
  ['Hvilket norsk band hadde verdenshit med «Take On Me»?', 'a-ha', ['aha', 'a ha']],
  ['Hva heter vokalisten i Queen som døde i 1991?', 'Freddie Mercury', ['Mercury', 'Freddy Mercury']],
  ['Hvilket band fra Liverpool laget «Hey Jude»?', 'The Beatles', ['Beatles']],
  ['Hvem vant Melodi Grand Prix for Norge i 2009 med «Fairytale»?', 'Alexander Rybak', ['Rybak']],
  ['Hva heter Donald Ducks tre nevøer? Skriv ett av navnene.', 'Ole', ['Dole', 'Doffen']],
  ['Hva heter hunden til Tintin?', 'Terry', ['Milou', 'Snowy']],
  ['Hva heter Snorre Sturlasons kjente verk om de norske kongene? (ett ord)', 'Heimskringla', ['Kongesagaene', 'Snorres kongesagaer']],
  // Mat og drikke
  ['Hvilket land kommer pizzaen opprinnelig fra?', 'Italia', ['Italy']],
  ['Hva kalles den japanske retten med ris og rå fisk?', 'Sushi'],
  ['Hva er hovedingrediensen i guacamole?', 'Avokado', ['Avocado']],
  ['Hva heter den norske julematen av lutet tørrfisk?', 'Lutefisk', ['Lutefisken']],
  ['Hva kaller vi den søte, brune norske osten laget av myse?', 'Brunost', ['Geitost', 'Gudbrandsdalsost', 'Mysost', 'Geitøst']],
  ['Hvilket krydder er verdens dyreste (målt per gram)?', 'Safran', ['Saffron']],
  ['Hva er hovedingrediensen i hummus?', 'Kikerter', ['Kikert', 'Chickpeas']],
  ['Hvilket land er kjent for retten paella?', 'Spania', ['Spain']],
  // Sport
  ['Hvilken sport er Magnus Carlsen verdensmester i?', 'Sjakk', ['Chess']],
  ['Hvor mange spillere har et fotballag på banen samtidig? (skriv tallet)', '11', ['elleve']],
  ['Hva heter Norges nasjonalarena for fotball?', 'Ullevaal stadion', ['Ullevål', 'Ullevaal', 'Ullevål stadion']],
  ['I hvilken idrett kan man score en «touchdown»?', 'Amerikansk fotball', ['American football', 'Football']],
  ['Hva heter hoppbakken i Oslo med verdenscup hver vinter?', 'Holmenkollen', ['Holmenkollbakken']],
  ['Hvilken by arrangerte sommer-OL i 2012?', 'London'],
  ['Hvilket land har vunnet flest herre-VM i fotball?', 'Brasil', ['Brazil']],
  ['Hva heter idretten der man skyver steiner på isen og feier foran dem?', 'Curling'],
  // Språk og ord
  ['Hva er det motsatte av «aldri»?', 'Alltid'],
  ['Hva kalles en unge av en hest?', 'Føll', ['Folen', 'Føllet']],
  ['Hva kalles en unge av en ku?', 'Kalv', ['Kalven']],
  ['Hva kalles et ord som leses likt forlengs og baklengs, som «regninger»?', 'Palindrom', ['Palindrome']],
  ['Hvilket språk snakkes i Brasil?', 'Portugisisk', ['Portuguese']],
  ['Hva er flertall av «mus»?', 'Mus'],
  ['Hvor mange bokstaver er det i det norske alfabetet? (skriv tallet)', '29', ['tjueni']],

  // ---- Runde 2 ----
  // Geografi
  ['I hvilket land ligger Taj Mahal?', 'India'],
  ['Hvilken elv renner gjennom London?', 'Themsen', ['Thames', 'Temsen']],
  ['Hvilken elv renner gjennom Paris?', 'Seinen', ['Seine']],
  ['Hvilket land har flest innsjøer i verden?', 'Canada'],
  ['Hvilken norsk by kalles «Ishavsbyen»?', 'Tromsø'],
  ['Hva heter de berømte fossene på grensen mellom USA og Canada?', 'Niagara', ['Niagarafallene', 'Niagara Falls']],
  ['Hva heter verdens største øy?', 'Grønland', ['Greenland']],
  ['Hvilket hav ligger mellom Europa og Afrika?', 'Middelhavet', ['Mediterranean']],
  ['Hva kalles det lange byggverket som slynger seg gjennom Nord-Kina?', 'Den kinesiske mur', ['Kinesiske muren', 'Den kinesiske muren', 'Great Wall']],
  ['Hvilken norsk øygruppe er kjent for rorbuer, Henningsvær og Reine?', 'Lofoten'],
  ['Hva heter Japans høyeste fjell?', 'Fuji', ['Fujiyama', 'Fujisan', 'Fuji-san']],
  ['I hvilken by står Frihetsgudinnen?', 'New York', ['NYC', 'NY']],
  ['Hvilket lite land ligger i Pyreneene mellom Spania og Frankrike?', 'Andorra'],
  ['Hva heter fjorden Oslo ligger innerst i?', 'Oslofjorden', ['Oslofjord']],
  ['Hvilket land består av over 17 000 øyer og har hovedstad Jakarta?', 'Indonesia'],
  ['Hva heter havet som ligger nord for Norge og Russland?', 'Barentshavet', ['Barents', 'Barentshav']],
  ['Hvilket kontinent ligger Argentina i?', 'Sør-Amerika', ['Sor-Amerika', 'South America']],
  ['Hvilken by kalles «Det store eplet» (The Big Apple)?', 'New York', ['NYC', 'NY']],
  // Natur og vitenskap
  ['Hva er H₂O?', 'Vann', ['Water']],
  ['Hvilket grunnstoff har kjemisk symbol Ag?', 'Sølv', ['Silver']],
  ['Hvilken planet har de tydeligste ringene?', 'Saturn'],
  ['Hva heter stjernen som er nærmest jorda?', 'Sola', ['Solen', 'Sun', 'Sol']],
  ['Hvor mange planeter er det i solsystemet? (skriv tallet)', '8', ['åtte']],
  ['Hvilket organ pumper blodet rundt i kroppen?', 'Hjertet', ['Hjerte', 'Heart']],
  ['Hvilket organ renser blodet og lager urin?', 'Nyrene', ['Nyre', 'Nyrer', 'Nyren', 'Kidney']],
  ['Hvor mange tenner har et voksent menneske, med visdomstenner? (skriv tallet)', '32'],
  ['Hva heter verdens største fugl?', 'Struts', ['Strutsen', 'Ostrich']],
  ['Hvilket krypdyr er kjent for å skifte farge?', 'Kameleon', ['Kameleonen', 'Chameleon']],
  ['Hva heter verdens høyeste dyr?', 'Sjiraff', ['Giraff', 'Sjiraffen', 'Giraffe']],
  ['Hvilket hoppende pungdyr er Australias kjenningsmerke?', 'Kenguru', ['Kenguruen', 'Kangaroo']],
  ['Hvor mange bein har et insekt? (skriv tallet)', '6', ['seks']],
  ['Ved hvor mange grader Celsius koker vann ved havnivå? (skriv tallet)', '100'],
  ['Hva heter lysfenomenet som danser på himmelen i Nord-Norge om vinteren?', 'Nordlys', ['Nordlyset', 'Aurora borealis', 'Aurora']],
  ['Hva kalles smeltet stein som renner ut av en vulkan?', 'Lava'],
  ['Hvilket insekt lager honning?', 'Bie', ['Bier', 'Bien', 'Honningbie', 'Bee']],
  ['Hva kalles stadiet mellom larve og sommerfugl?', 'Puppe', ['Puppen', 'Kokong', 'Kokongen']],
  // Historie og kultur
  ['Hvem var USAs første president?', 'George Washington', ['Washington']],
  ['Hvilket land ga Frihetsgudinnen i gave til USA?', 'Frankrike', ['France']],
  ['Hvilken fransk keiser tapte slaget ved Waterloo?', 'Napoleon', ['Napoleon Bonaparte', 'Bonaparte']],
  ['Hvilket år landet de første menneskene på månen? (skriv årstallet)', '1969'],
  ['Hvilket år startet andre verdenskrig? (skriv årstallet)', '1939'],
  ['Hvilket år sluttet andre verdenskrig? (skriv årstallet)', '1945'],
  ['Hva het Norges konge under andre verdenskrig?', 'Haakon VII', ['Haakon', 'Kong Haakon', 'Haakon 7', 'Håkon']],
  ['Hvilken dato er Norges nasjonaldag?', '17. mai', ['17 mai', 'Syttende mai']],
  ['Hva kalles sjøfolkene fra Norden som plyndret klostre rundt år 800?', 'Vikinger', ['Vikingene', 'Viking', 'Vikings']],
  ['Hvem skrev «Romeo og Julie»?', 'William Shakespeare', ['Shakespeare']],
  ['Hvem komponerte «I Dovregubbens hall»?', 'Edvard Grieg', ['Grieg']],
  ['Hvem malte «Solsikker»?', 'Vincent van Gogh', ['van Gogh', 'Gogh']],
  ['Hva het det første mennesket i verdensrommet?', 'Jurij Gagarin', ['Gagarin', 'Yuri Gagarin']],
  ['I hvilket land ligger pyramidene i Giza?', 'Egypt'],
  ['Hvilken romersk by ble begravd av vulkanen Vesuv i år 79?', 'Pompeii', ['Pompei', 'Pompeji']],
  ['Hvem regnes som telefonens oppfinner?', 'Alexander Graham Bell', ['Graham Bell', 'Bell']],
  ['Hva het den greske dikteren som skrev «Odysseen»?', 'Homer', ['Homeros']],
  ['Hvilken by var hovedstaden i Romerriket?', 'Roma', ['Rome', 'Rom']],
  // Film, TV og musikk
  ['Hva heter kjæresten til Mikke Mus?', 'Minni', ['Minni Mus', 'Minnie']],
  ['Hva heter Donald Ducks kjæreste?', 'Dolly', ['Dolly Duck', 'Daisy']],
  ['Hva heter den gule svampen som bor i en ananas under havet?', 'Svampebob', ['SpongeBob', 'Svampebob Firkant', 'Svampe Bob']],
  ['Hva heter den gule tegnefilmfamilien fra Springfield?', 'Simpson', ['Simpsons', 'The Simpsons', 'Familien Simpson']],
  ['Hvilken by passer Batman på?', 'Gotham', ['Gotham City']],
  ['Hva heter Supermans hjemplanet?', 'Krypton'],
  ['Hva heter hobbiten som bærer ringen til Mordor?', 'Frodo', ['Frodo Lommelun', 'Frodo Baggins']],
  ['Hva heter skolen Harry Potter går på?', 'Galtvort', ['Hogwarts']],
  ['Hva heter klovnefisken som blir borte i en Pixar-film?', 'Nemo'],
  ['Hvilken artist ble kalt «The King of Pop»?', 'Michael Jackson', ['Jackson', 'MJ']],
  ['Hva heter bandet til Mick Jagger?', 'The Rolling Stones', ['Rolling Stones', 'Stones']],
  ['Hva heter agenten med kodenavnet 007?', 'James Bond', ['Bond']],
  ['Hvilken norsk DJ laget «Firestone»?', 'Kygo'],
  ['Hva heter den norske dukkefilmen fra 1975 med Reodor Felgen og Solan?', 'Flåklypa Grand Prix', ['Flåklypa', 'Flaklypa']],
  ['Hva heter NRK-serien fra 2015 om elever på Hartvig Nissens skole?', 'Skam'],
  ['Hva heter den grønne frosken i «Muppet Show»?', 'Kermit', ['Kermit frosken', 'Kermit the Frog']],
  ['Hva heter Elsas søster i «Frost»?', 'Anna'],
  // Mat og drikke
  ['Hvilken nøtt er hovedingrediensen i Nutella?', 'Hasselnøtt', ['Hasselnøtter', 'Hasselnot', 'Hazelnut']],
  ['Hva heter den italienske retten med lag av pastaplater, kjøttsaus og ostesaus?', 'Lasagne', ['Lasagna']],
  ['Hva lages popcorn av?', 'Mais', ['Maiskorn', 'Corn']],
  ['Hva heter Norges nasjonalrett med kål og fårekjøtt?', 'Fårikål', ['Farikal']],
  ['Hva heter julematen av saltet og tørket saueribbe, dampet over bjørkepinner?', 'Pinnekjøtt', ['Pinnekjott']],
  ['Hva er hovedingrediensen i en omelett?', 'Egg'],
  ['Hva kalles japansk risvin?', 'Sake', ['Saké']],
  ['Hvilket land kommer retten tacos fra?', 'Mexico', ['Mexiko']],
  ['Hvilket rødt bær lager amerikanerne saus av til kalkunen på Thanksgiving?', 'Tranebær', ['Tranebar', 'Cranberry']],
  ['Hvilken grønnsak lages pommes frites av?', 'Potet', ['Poteter', 'Potato']],
  // Sport
  ['Hvor mange ringer er det i OL-symbolet? (skriv tallet)', '5', ['fem']],
  ['Hva heter tennisturneringen som spilles på gress i London?', 'Wimbledon'],
  ['I hvilken idrett snakker man om «strike» og «spare»?', 'Bowling'],
  ['Hvor mange hull har en vanlig golfrunde? (skriv tallet)', '18', ['atten']],
  ['Hva heter idretten som kombinerer langrenn og skyting?', 'Skiskyting', ['Biathlon']],
  ['Hvilken idrett er Therese Johaug kjent for?', 'Langrenn', ['Ski', 'Cross country']],
  ['Hvor mange kilometer er et maratonløp, avrundet til hele? (skriv tallet)', '42', ['førtito']],
  ['Hva heter det store sykkelrittet i Frankrike hver sommer?', 'Tour de France', ['Touren']],
  ['Hvor mange spillere har et håndballag på banen samtidig? (skriv tallet)', '7', ['sju', 'syv']],
  ['Hvilket land vant fotball-VM for herrer i 2022?', 'Argentina'],
  // Språk
  ['Hva er det motsatte av «varm»?', 'Kald', ['Kaldt']],
  ['Hva heter «takk» på tysk?', 'Danke'],
  ['Hva heter «hei» på spansk?', 'Hola'],
  ['Hva kalles en unge av en sau?', 'Lam', ['Lammet']],
  ['Hva kalles en unge av en hund?', 'Valp', ['Valpen']],
  ['Hva er flertall av «bok»?', 'Bøker', ['Boker']],
  ['Hvilket språk snakkes i Østerrike?', 'Tysk', ['German']],
  ['Hvor mange dager har et skuddår? (skriv tallet)', '366'],
  ['Hvor mange minutter er det i et døgn? (skriv tallet)', '1440'],
  // Litt av hvert
  ['Hvor mange kort er det i en vanlig kortstokk uten jokere? (skriv tallet)', '52'],
  ['Hvor mange ruter har et sjakkbrett? (skriv tallet)', '64'],
  ['Hvilken farge får du hvis du blander blått og gult?', 'Grønn', ['Grønt', 'Gronn', 'Green']],
  ['Hvor mange strenger har en vanlig gitar? (skriv tallet)', '6', ['seks']],
  ['Hvilket selskap lager iPhone?', 'Apple'],
  ['Fra hvilket land kommer IKEA?', 'Sverige', ['Sweden']],
  ['Fra hvilket land kommer LEGO?', 'Danmark', ['Denmark']],
  ['Hva står «www» for i nettadresser?', 'World Wide Web'],
  ['Hvem grunnla Microsoft sammen med Paul Allen?', 'Bill Gates', ['Gates']],
  ['Hvilken farge har en smaragd?', 'Grønn', ['Grønt', 'Gronn', 'Green']],
]);

// Anagrammer: kjente steder og land med bokstavene stokket – lett å stave fordi bokstavene står der
const anagramWords = [
  'Bergen', 'Tromsø', 'Trondheim', 'Stavanger', 'Drammen', 'Lillehammer', 'Kristiansand', 'Fredrikstad', 'Ålesund', 'Haugesund', 'Bodø', 'Hamar',
  'Sandefjord', 'Tønsberg', 'Molde', 'Narvik', 'Hammerfest', 'Kirkenes', 'Gjøvik', 'Arendal', 'Larvik', 'Halden', 'Lofoten', 'Geiranger',
  'Sverige', 'Danmark', 'Tyskland', 'Frankrike', 'Spania', 'Italia', 'Portugal', 'Hellas', 'Polen', 'Russland', 'Ungarn', 'Kroatia',
  'Brasil', 'Argentina', 'Canada', 'Mexico', 'Australia', 'Egypt', 'Marokko', 'Japan', 'Kina', 'India', 'Thailand', 'Island', 'Irland', 'Nederland',
  'London', 'Paris', 'Berlin', 'Madrid', 'Stockholm', 'Helsingfors', 'Amsterdam', 'Barcelona', 'Budapest', 'Istanbul', 'Chicago', 'Tokyo',
];
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
function anagrams() {
  const rand = rng(20261202);
  return anagramWords.map(word => {
    const letters = [...word.toUpperCase()];
    let mixed = word.toUpperCase();
    // Stokk til det ikke likner ordet (ingen bokstav på samme plass som før, hvis mulig)
    for (let t = 0; t < 50; t++) {
      const a = [...letters];
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      mixed = a.join('');
      if (a.filter((c, i) => c === letters[i]).length <= Math.floor(letters.length / 4)) break;
    }
    return { key: word, word, mixed: mixed.split('').join(' '), kind: anagramWords.indexOf(word) < 24 ? 'et sted i Norge' : anagramWords.indexOf(word) < 50 ? 'et land' : 'en by i verden' };
  });
}

module.exports = { countryAlt, capitalAlt, personAlts, questions, anagrams };
