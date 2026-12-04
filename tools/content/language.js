// Språk: tabeller for automatisk laging av flervalgsspørsmål
exports.words = [
  ['fadese', 'pinlig tabbe'], ['kverulant', 'en som stadig klager og krangler'], ['lurendreier', 'svindler, bedrager'],
  ['forfjamset', 'forvirret, satt ut'], ['fjasete', 'tullete, useriøs'], ['snål', 'rar, underlig'], ['ufyselig', 'ekkel, motbydelig'],
  ['furten', 'sur og fornærmet'], ['petimeter', 'overdrevent pertentlig person'], ['kaudervelsk', 'uforståelig språk'],
  ['lakonisk', 'kort og tørr i formen'], ['flegmatisk', 'rolig og vanskelig å bringe ut av fatning'], ['pittoresk', 'malerisk'],
  ['sjarlatan', 'bløffmaker som utgir seg for å være ekspert'], ['prekær', 'vanskelig, kritisk'], ['pompøs', 'oppblåst og overdrevent høytidelig'],
  ['sneversynt', 'trangsynt'], ['mismodig', 'motløs'], ['tufs', 'klønete og dum person'], ['kålhue', 'dumming'], ['pjokk', 'liten gutt'],
  ['dorsk', 'sløv, doven'], ['skvær', 'real, ordentlig'], ['sardonisk', 'hånlig og bitter'], ['obskur', 'lite kjent, dunkel'],
  ['eksentrisk', 'særpreget, litt rar'], ['lunefull', 'uforutsigbar, skiftende'], ['ambivalent', 'har motstridende følelser'],
  ['prokrastinere', 'utsette ting'], ['kakofoni', 'stygg blanding av lyder'], ['nostalgi', 'lengsel tilbake til fortiden'], ['hybris', 'overmot'],
  ['empati', 'evnen til å sette seg inn i andres følelser'], ['akrofobi', 'høydeskrekk'], ['klaustrofobi', 'angst for trange rom'],
  ['svada', 'langt og innholdsløst prat'], ['hoven', 'overlegen, kry'], ['hespetre', 'klønete og ubehjelpelig person'], ['pirrelig', 'irritabel'],
  ['selvhøytidelig', 'tar seg selv for alvorlig'], ['slaraffenliv', 'liv i lediggang og overflod'], ['serendipitet', 'å finne noe verdifullt ved et lykketreff'],
  ['gnål', 'mas og gnagende klaging'], ['kjeltring', 'skurk'], ['rabulist', 'bråkmaker som vil velte det bestående'], ['pedant', 'person som er overdrevent nøye med detaljer'],
  ['filantrop', 'person som gir penger til gode formål'], ['misantrop', 'person som misliker andre mennesker'], ['eufemisme', 'mildere ord for noe ubehagelig'],
  ['ironi', 'å si det motsatte av det man mener'], ['plagiat', 'kopiering av andres verk som sitt eget'],
].map(([word, meaning]) => ({ word, meaning }));

exports.proverbs = [
  ['Borte bra, men hjemme', 'best'], ['Den som intet våger,', 'intet vinner'], ['Morgenstund har', 'gull i munn'], ['Bedre føre var', 'enn etter snar'],
  ['Når katten er borte,', 'danser musene på bordet'], ['Mange bekker små', 'gjør en stor å'], ['Den som ler sist,', 'ler best'], ['Ingen roser', 'uten torner'],
  ['Liten tue kan', 'velte stort lass'], ['Det er ikke gull alt', 'som glimrer'], ['Smi mens', 'jernet er varmt'], ['Man skal ikke skue hunden', 'på hårene'],
  ['Kjært barn', 'har mange navn'], ['Brent barn', 'skyr ilden'], ['Bedre med en fugl i hånden', 'enn ti på taket'], ['Øvelse gjør', 'mester'],
  ['Tiden leger', 'alle sår'], ['Som man reder,', 'ligger man'], ['Stille vann', 'har dyp bunn'], ['Man skal ikke selge skinnet', 'før bjørnen er skutt'],
  ['Den enes død,', 'den andres brød'], ['Hastverk er', 'lastverk'], ['Eplet faller ikke langt', 'fra stammen'], ['Ingen røyk', 'uten ild'],
  ['Ute av øye,', 'ute av sinn'], ['Først til mølla', 'får først malt'], ['Alle gode ting', 'er tre'], ['Man skal ikke kaste stein', 'når man sitter i glasshus'],
  ['Mens gresset gror,', 'dør kua'], ['Det man ikke har i hodet,', 'får man ha i beina'], ['Tomme tønner', 'ramler mest'], ['Bedre sent', 'enn aldri'],
  ['Den som graver en grav for andre,', 'faller selv i den'], ['Skomakerens barn', 'har dårligst sko'], ['Man må krype', 'før man kan gå'],
  ['Alle veier', 'fører til Rom'], ['Lykken er', 'en ny tralle'], ['Lite og godt', 'er bedre enn mye og vondt'], ['Etter regn', 'kommer solskinn'],
].map(([start, end]) => ({ start, end, key: start }));

exports.expressions = [
  ['å gå som katten rundt den varme grøten', 'å unngå det egentlige temaet'], ['å kaste perler for svin', 'å gi noe verdifullt til noen som ikke setter pris på det'],
  ['å ha is i magen', 'å holde seg rolig og avvente'], ['å ta seg vann over hodet', 'å påta seg mer enn man klarer'], ['å være på bærtur', 'å være helt på villspor'],
  ['å ha bein i nesa', 'å være tøff og handlekraftig'], ['å gå over bekken etter vann', 'å gjøre noe unødvendig tungvint'], ['å skjære alle over én kam', 'å behandle alle likt uten å skille'],
  ['å slå to fluer i én smekk', 'å oppnå to ting på én gang'], ['å ha en høne å plukke med noen', 'å ha noe uoppgjort med noen'], ['å snakke rett fra levra', 'å si åpent hva man mener'],
  ['å stikke kjepper i hjulene', 'å hindre eller sabotere'], ['å henge med nebbet', 'å være nedfor'], ['å ta noen på senga', 'å overraske noen'],
  ['å legge alle eggene i én kurv', 'å satse alt på én ting'], ['å ha flere jern i ilden', 'å ha flere muligheter samtidig'], ['å smøre tykt på', 'å overdrive'],
  ['å koke suppe på en spiker', 'å lage mye ut av lite'], ['å bite i det sure eplet', 'å gjøre noe ubehagelig man ikke kommer unna'], ['å være ute på tynn is', 'å ta en risiko'],
  ['å feie for egen dør', 'å rette egne feil før man kritiserer andre'], ['å ha en finger med i spillet', 'å være involvert'], ['å kjøpe katta i sekken', 'å kjøpe noe uten å vite hva man får'],
  ['å få kalde føtter', 'å angre seg i siste liten'], ['å slå seg på brystet', 'å skryte'], ['å være på felgen', 'å være helt utslitt'], ['å trå i salaten', 'å dumme seg ut'],
  ['å male fanden på veggen', 'å forestille seg det verste'], ['å ha tunga rett i munnen', 'å være konsentrert og nøye'], ['å gi blaffen', 'å ikke bry seg'],
  ['å skyte gullfuglen', 'å få et stort hell'], ['det er ugler i mosen', 'noe mistenkelig foregår'], ['å ta beina fatt', 'å gå til fots'],
  ['å gå på limpinnen', 'å bli lurt'],
].map(([expr, meaning]) => ({ expr, meaning }));

exports.thanks = [
  ['Arigatō', 'japansk', 'asia'], ['Xièxie', 'kinesisk', 'asia'], ['Kamsahamnida', 'koreansk', 'asia'], ['Dhanyavaad', 'hindi', 'asia'],
  ['Terima kasih', 'indonesisk', 'asia'], ['Khop khun', 'thai', 'asia'], ['Spasibo', 'russisk', 'ost'], ['Dziękuję', 'polsk', 'ost'],
  ['Děkuji', 'tsjekkisk', 'ost'], ['Köszönöm', 'ungarsk', 'ost'], ['Mulțumesc', 'rumensk', 'ost'], ['Hvala', 'kroatisk', 'ost'],
  ['Kiitos', 'finsk', 'nord'], ['Tack', 'svensk', 'nord'], ['Aitäh', 'estisk', 'nord'], ['Paldies', 'latvisk', 'nord'], ['Ačiū', 'litauisk', 'nord'],
  ['Giitu', 'nordsamisk', 'nord'], ['Danke', 'tysk', 'vest'], ['Dank je', 'nederlandsk', 'vest'], ['Merci', 'fransk', 'vest'],
  ['Diolch', 'walisisk', 'vest'], ['Go raibh maith agat', 'irsk', 'vest'], ['Gracias', 'spansk', 'sor'], ['Grazie', 'italiensk', 'sor'],
  ['Obrigado', 'portugisisk', 'sor'], ['Efcharistó', 'gresk', 'sor'], ['Teşekkür ederim', 'tyrkisk', 'midt'], ['Shukran', 'arabisk', 'midt'],
  ['Toda', 'hebraisk', 'midt'], ['Mamnoon', 'persisk', 'midt'], ['Asante', 'swahili', 'afrika'], ['Ngiyabonga', 'zulu', 'afrika'], ['Mahalo', 'hawaiisk', 'oseania'],
].map(([word, lang, region]) => ({ word, lang, region }));

exports.loanwords = [
  ['robot', 'tsjekkisk'], ['kajakk', 'inuittisk'], ['anorakk', 'inuittisk'], ['iglo', 'inuittisk'], ['sjampo', 'hindi'], ['jungel', 'hindi'],
  ['tsunami', 'japansk'], ['karaoke', 'japansk'], ['emoji', 'japansk'], ['tycoon', 'japansk'], ['sofa', 'arabisk'], ['algebra', 'arabisk'],
  ['safari', 'swahili'], ['sjokolade', 'nahuatl (aztekisk)'], ['tomat', 'nahuatl (aztekisk)'], ['avokado', 'nahuatl (aztekisk)'],
  ['sjakk', 'persisk'], ['pyjamas', 'persisk'], ['sauna', 'finsk'], ['ombudsmann', 'svensk'], ['moped', 'svensk'],
  ['slalåm', 'norsk'], ['fjord', 'norsk'], ['kindergarten', 'tysk'], ['ketchup', 'kinesisk'], ['kiosk', 'tyrkisk'],
  ['bagel', 'jiddisk'], ['tabu', 'polynesisk'], ['bumerang', 'australsk urfolksspråk'], ['kenguru', 'australsk urfolksspråk'],
  ['mammut', 'russisk'], ['steppe', 'russisk'],
].map(([word, lang]) => ({ word, lang }));

// Svenske og danske «falske venner»
exports.falseFriends = [
  ['rolig', 'svensk', 'morsom'], ['glass', 'svensk', 'iskrem'], ['semester', 'svensk', 'ferie'], ['affär', 'svensk', 'butikk'],
  ['rar', 'svensk', 'søt og snill'], ['kul', 'svensk', 'gøy'], ['tyst', 'svensk', 'stille'], ['trevlig', 'svensk', 'hyggelig'],
  ['dricks', 'svensk', 'tips (driks)'], ['kudde', 'svensk', 'pute'], ['byxor', 'svensk', 'bukser'], ['mössa', 'svensk', 'lue'],
  ['glasögon', 'svensk', 'briller'], ['smutsig', 'svensk', 'skitten'], ['läskig', 'svensk', 'skummel'], ['ful', 'svensk', 'stygg'],
  ['frokost', 'dansk', 'lunsj'], ['knallert', 'dansk', 'moped'], ['sjov', 'dansk', 'morsom'], ['tøj', 'dansk', 'klær'],
  ['grine', 'dansk', 'le'], ['smuk', 'dansk', 'vakker'], ['ked af det', 'dansk', 'lei seg'],
].map(([word, lang, meaning]) => ({ word, lang, meaning, key: lang + ':' + word }));

// ---------- Utvidelse (desember 2026) ----------
exports.words.push(...[
  ['apati', 'mangel på følelser og engasjement'], ['bombastisk', 'skråsikker og høyttravende'], ['dekadent', 'preget av forfall og overflod'],
  ['efemer', 'kortvarig, forbigående'], ['eklektisk', 'sammensatt av mange ulike kilder'], ['floskel', 'tom, forslitt frase'],
  ['glorifisere', 'framstille noe som bedre enn det er'], ['idiosynkrasi', 'sterk personlig uvilje mot noe'], ['ignorant', 'uvitende'],
  ['kontroversiell', 'omstridt'], ['kuriøs', 'merkelig og påfallende'], ['meritokrati', 'styre etter fortjeneste og dyktighet'],
  ['nepotisme', 'å favorisere sine egne slektninger'], ['nihilisme', 'troen på at ingenting har verdi'], ['opportunist', 'en som griper enhver sjanse uten prinsipper'],
  ['paradoks', 'tilsynelatende selvmotsigelse'], ['pragmatisk', 'praktisk og løsningsorientert'], ['redundant', 'overflødig'],
  ['retorikk', 'talekunst'], ['skeptisk', 'tvilende'], ['sofistikert', 'raffinert og forfinet'], ['subtil', 'fin og vanskelig å få øye på'],
  ['banalitet', 'flau selvfølgelighet'], ['utopi', 'idealsamfunn som ikke finnes'], ['vulgær', 'grov og simpel'], ['xenofobi', 'fremmedfrykt'],
  ['senit', 'punktet rett over hodet, høydepunkt'], ['anakronisme', 'noe som hører hjemme i en annen tid'], ['apokryf', 'uekte, av tvilsom opprinnelse'],
  ['bravur', 'glans og dristighet'], ['dilemma', 'valg mellom to vanskelige alternativer'], ['entusiast', 'en som er sterkt begeistret'],
  ['fiasko', 'fullstendig mislykket forsøk'], ['gemyttlig', 'hyggelig og koselig'], ['heroisk', 'modig som en helt'],
  ['impulsiv', 'handler uten å tenke seg om'], ['kalamitet', 'ulykke, uheldig situasjon'], ['lojal', 'trofast'],
  ['melodramatisk', 'overdrevent følelsesladet'], ['naiv', 'godtroende'], ['objektiv', 'saklig og upartisk'],
  ['pessimist', 'en som alltid venter det verste'], ['raljere', 'gjøre narr av, spøke med'], ['sporadisk', 'nå og da, spredt'],
  ['tvetydig', 'kan forstås på to måter'], ['unison', 'samstemt, med én stemme'], ['vemod', 'stille tristhet'],
  ['ærbødig', 'full av respekt'], ['øyentjener', 'en som bare gjør jobben når sjefen ser på'], ['grandios', 'storslått'],
  ['skrønemaker', 'en som forteller oppdiktede historier'], ['flanere', 'spasere rolig og se seg rundt'], ['smiske', 'innynde seg'],
  ['fornem', 'fin og stilfull, av høy rang'],
].map(([word, meaning]) => ({ word, meaning })));

exports.proverbs.push(...[
  ['Den som venter på noe godt,', 'venter ikke forgjeves'], ['Det er ingen skam', 'å snu'], ['Nød lærer', 'naken kvinne å spinne'],
  ['Godt begynt', 'er halvt fullendt'], ['Kommer tid,', 'kommer råd'], ['Som man roper i skogen,', 'får man svar'],
  ['Enhver er', 'sin egen lykkes smed'], ['Ingen kjenner dagen', 'før sola går ned'], ['Uten mat og drikke', 'duger helten ikke'],
  ['Det er lett å være', 'etterpåklok'], ['Gammel vane', 'er vond å vende'], ['Ulykker kommer', 'sjelden alene'],
  ['Den som tier,', 'samtykker'], ['Rom ble ikke bygget', 'på én dag'], ['Penger', 'lukter ikke'], ['Det er bedre å gi', 'enn å få'],
  ['Det man ikke vet,', 'har man ikke vondt av'], ['Gjort er gjort,', 'og spist er spist'], ['Man blir klok', 'av skade'],
  ['Små gryter', 'har også ører'], ['Ut på tur,', 'aldri sur'], ['Når enden er god,', 'er allting godt'],
  ['Det finnes ikke dårlig vær,', 'bare dårlige klær'], ['Gammel kjærlighet', 'ruster aldri'], ['Den som sover,', 'synder ikke'],
  ['Sulten er', 'den beste kokk'], ['Tid er', 'penger'], ['Kunnskap er', 'makt'], ['Tale er sølv,', 'taushet er gull'],
  ['Den som gaper over for mye,', 'mister ofte hele stykket'], ['Når nøden er størst,', 'er hjelpen nærmest'],
  ['Ingenting er så galt', 'at det ikke er godt for noe'], ['Lettere sagt', 'enn gjort'], ['Like barn', 'leker best'],
  ['Mange kokker,', 'mye søl'], ['Ingen regel', 'uten unntak'], ['Én svale', 'gjør ingen sommer'],
  ['Skjønnhet ligger i', 'betrakterens øye'], ['Kjærlighet', 'gjør blind'], ['Blod er', 'tykkere enn vann'], ['Ærlighet', 'varer lengst'],
].map(([start, end]) => ({ start, end, key: start })));

exports.thanks.push(...[
  ['Tak', 'dansk', 'nord'], ['Þakka þér', 'islandsk', 'nord'], ['Qujanaq', 'grønlandsk', 'nord'], ['Djakuju', 'ukrainsk', 'ost'],
  ['Blagodarja', 'bulgarsk', 'ost'], ['Ďakujem', 'slovakisk', 'ost'], ['Faleminderit', 'albansk', 'ost'], ['Madloba', 'georgisk', 'midt'],
  ['Shnorhakalutjun', 'armensk', 'midt'], ['Spas', 'kurdisk', 'midt'], ['Rakhmet', 'kasakhisk', 'asia'], ['Bajarlalaa', 'mongolsk', 'asia'],
  ['Cảm ơn', 'vietnamesisk', 'asia'], ['Salamat', 'tagalog (Filippinene)', 'asia'], ['Dhonnobad', 'bengali', 'asia'], ['Shukriya', 'urdu', 'asia'],
  ['Nandri', 'tamil', 'asia'], ['Arkun', 'khmer (Kambodsja)', 'asia'], ['Kyay zu tin ba de', 'burmesisk', 'asia'],
  ['Ameseginalehu', 'amharisk (Etiopia)', 'afrika'], ['Ẹ ṣé', 'joruba (Nigeria)', 'afrika'], ['Na gode', 'hausa', 'afrika'], ['Mahadsanid', 'somali', 'afrika'],
  ['Dankie', 'afrikaans', 'afrika'], ['Enkosi', 'xhosa', 'afrika'], ['Misaotra', 'gassisk (Madagaskar)', 'afrika'], ['Kia ora', 'maori', 'oseania'],
  ['Faʻafetai', 'samoansk', 'oseania'], ['Dankon', 'esperanto', 'vest'], ['Gratias tibi', 'latin', 'sor'], ['Eskerrik asko', 'baskisk', 'sor'],
  ['Gràcies', 'katalansk', 'sor'], ['Grazzi', 'maltesisk', 'sor'], ['Tapadh leat', 'skotsk-gælisk', 'vest'], ['Trugarez', 'bretonsk', 'vest'],
  ['Sulpayki', 'quechua', 'amerika'], ['Aguyje', 'guaraní', 'amerika'], ['Mèsi', 'haitisk kreol', 'amerika'],
].map(([word, lang, region]) => ({ word, lang, region })));

exports.loanwords.push(...[
  ['orkan', 'taíno (Karibia)'], ['kano', 'taíno (Karibia)'], ['barbecue', 'taíno (Karibia)'], ['kaffe', 'arabisk'], ['sukker', 'sanskrit'],
  ['mango', 'tamil'], ['katamaran', 'tamil'], ['karri', 'tamil'], ['bungalow', 'hindi'], ['guru', 'sanskrit'], ['karma', 'sanskrit'],
  ['kimono', 'japansk'], ['sushi', 'japansk'], ['judo', 'japansk'], ['te', 'kinesisk'], ['kung fu', 'kinesisk'], ['zombie', 'kikongo (Sentral-Afrika)'],
  ['sjimpanse', 'bantuspråk'], ['ballett', 'italiensk'], ['pizza', 'italiensk'], ['balkong', 'italiensk'], ['yoghurt', 'tyrkisk'],
  ['sjal', 'persisk'], ['basar', 'persisk'], ['smørgåsbord', 'svensk'], ['koala', 'australsk urfolksspråk'], ['jaguar', 'tupi-guaraní'],
  ['puma', 'quechua'], ['lama', 'quechua'], ['kondor', 'quechua'], ['kakao', 'nahuatl (aztekisk)'], ['tundra', 'samisk'],
  ['sputnik', 'russisk'], ['kosher', 'hebraisk'], ['amen', 'hebraisk'], ['marmelade', 'portugisisk'], ['siesta', 'spansk'], ['alligator', 'spansk'],
].map(([word, lang]) => ({ word, lang })));

exports.falseFriends.push(...[
  ['by', 'svensk', 'landsby'], ['stad', 'svensk', 'by'], ['lov', 'svensk', 'skoleferie, fri'], ['kissa', 'svensk', 'tisse'],
  ['puss', 'svensk', 'kyss'], ['skicka', 'svensk', 'sende'], ['kostym', 'svensk', 'dress'], ['fånig', 'svensk', 'tåpelig'],
  ['roa', 'svensk', 'underholde'], ['spis', 'svensk', 'peis'], ['hemsk', 'svensk', 'forferdelig'], ['skratta', 'svensk', 'le høyt'],
  ['flink', 'dansk', 'snill og vennlig'], ['ræv', 'dansk', 'rumpe'], ['grim', 'dansk', 'stygg'], ['slik', 'dansk', 'godteri'],
  ['is', 'dansk', 'iskrem'], ['artig', 'dansk', 'veloppdragen'], ['loft', 'dansk', 'tak (i et rom)'], ['tak', 'dansk', 'takk'],
  ['lege', 'dansk', 'leke'], ['rask', 'dansk', 'frisk, ikke syk'], ['blød', 'dansk', 'myk'], ['svær', 'dansk', 'vanskelig'],
].map(([word, lang, meaning]) => ({ word, lang, meaning, key: lang + ':' + word })));

// Ordets opphav: hva betydde ordet opprinnelig? [ord, opprinnelig betydning, forklaring]
// Bare godt dokumenterte etymologier – ikke folkeetymologi (f.eks. ikke «kenguru = jeg forstår ikke»).
exports.origins = [
  ['vindu', 'vindøye', 'norrønt vindauga – en åpning i taket der vinden kom inn'],
  ['torsdag', 'Tors dag', 'oppkalt etter tordenguden Tor'], ['onsdag', 'Odins dag', 'oppkalt etter Odin'],
  ['tirsdag', 'guden Tyrs dag', 'oppkalt etter krigsguden Tyr'], ['lørdag', 'vaskedagen', 'norrønt laugardagr – dagen for bad og vask'],
  ['søndag', 'solens dag', 'fra latin dies solis'], ['mandag', 'månens dag', 'fra latin dies lunae'],
  ['gift', 'gave', 'samme ord som i «medgift» – gift betydde «det som gis»'], ['skål', 'drikkebolle', 'norrønt skál – myten om hodeskaller er feil'],
  ['kalender', 'første dag i måneden', 'latin calendae – da gjeld skulle betales'], ['salær', 'saltpenger', 'latin salarium, knyttet til salt'],
  ['kandidat', 'kledd i hvitt', 'romerske kandidater bar hvitkalket toga (candidus = hvit)'], ['sarkasme', 'å rive i kjøttet', 'gresk sarkazein'],
  ['idiot', 'privatperson', 'gresk idiotes – en som ikke deltok i det offentlige liv'], ['muskel', 'liten mus', 'latin musculus – musklene minnet om mus under huden'],
  ['vaksine', 'fra kua', 'latin vacca = ku – den første vaksinen var kukopper'], ['bikini', 'en atoll i Stillehavet', 'oppkalt etter Bikini-atollen (1946)'],
  ['sandwich', 'en britisk jarl', 'jarlen av Sandwich ville spise uten å forlate spillebordet'], ['boikott', 'en irsk godsforvalter', 'Charles Boycott ble frosset ut av naboene i 1880'],
  ['sadisme', 'en fransk markis', 'oppkalt etter forfatteren markis de Sade'], ['nikotin', 'en fransk diplomat', 'Jean Nicot innførte tobakk i Frankrike'],
  ['giljotin', 'en fransk lege', 'Joseph-Ignace Guillotin foreslo en «humanere» henrettelse'], ['silhuett', 'en gjerrig finansminister', 'Étienne de Silhouette – billige skyggeportretter'],
  ['cardigan', 'en britisk general', 'jarlen av Cardigan under Krimkrigen'], ['diesel', 'en tysk oppfinner', 'Rudolf Diesel'],
  ['quisling', 'en norsk politiker', 'Vidkun Quisling – ordet betyr nå «forræder» på mange språk'], ['panikk', 'guden Pan', 'gresk – Pan skremte folk i skogen'],
  ['hypnose', 'søvnens gud', 'gresk Hypnos'], ['ekko', 'en nymfe', 'nymfen Ekko kunne bare gjenta andres ord'],
  ['narsissisme', 'en forfengelig yngling', 'Narkissos forelsket seg i sitt eget speilbilde'], ['maraton', 'en gresk landsby', 'løpet fra Marathon til Athen'],
  ['atlas', 'en titan', 'Atlas bar himmelhvelvingen på skuldrene'], ['museum', 'musenes tempel', 'gresk mouseion'],
  ['alkohol', 'finmalt pulver', 'arabisk al-kuhl – sminkepulver til øynene'], ['sjakkmatt', 'kongen er hjelpeløs', 'persisk shāh māt'],
  ['dollar', 'mynt fra Joachimsthal', 'tysk Taler, sølvmynt fra Joachimsthal i Böhmen'], ['jeans', 'fra Genova', 'fransk Gênes – stoffet til sjømannsbukser fra Genova'],
  ['denim', 'fra Nîmes', 'fransk «de Nîmes» – stoff fra byen Nîmes'], ['tulipan', 'turban', 'tyrkisk/persisk – blomsten lignet en turban'],
  ['appelsin', 'eple fra Kina', 'nederlandsk appelsien'], ['grapefrukt', 'vokser i klaser som druer', 'engelsk grape = drue'],
  ['hamburger', 'fra Hamburg', 'oppkalt etter den tyske byen'], ['kannibal', 'et folk i Karibia', 'fra Columbus sitt navn på kariberne'],
  ['robot', 'tvangsarbeid', 'tsjekkisk robota – fra Karel Čapeks skuespill (1920)'], ['dinosaur', 'fryktelig øgle', 'gresk deinos + sauros'],
  ['hippopotamus', 'elvehest', 'gresk hippos + potamos'], ['alfabet', 'de to første greske bokstavene', 'alfa + beta'],
  ['demokrati', 'folkestyre', 'gresk demos + kratos'], ['filosofi', 'kjærlighet til visdom', 'gresk philos + sophia'],
  ['telefon', 'fjernlyd', 'gresk tele + phone'], ['mikroskop', 'se det lille', 'gresk mikros + skopein'], ['pandemi', 'hele folket', 'gresk pan + demos'],
  ['planet', 'vandrer', 'gresk planetes – stjernene som flyttet seg'], ['komet', 'langhåret', 'gresk kometes – stjerne med hår'],
  ['kirurg', 'håndarbeider', 'gresk kheir (hånd) + ergon (arbeid)'], ['apotek', 'forrådsrom', 'gresk apotheke'],
  ['bibliotek', 'bokkasse', 'gresk biblion + theke'], ['kompani', 'en du deler brød med', 'latin com + panis'],
  ['budsjett', 'liten skinnpung', 'gammelfransk bougette'], ['bankerott', 'knust benk', 'italiensk banca rotta – pengevekslerens benk ble knust'],
  ['karantene', 'førti dager', 'italiensk quaranta giorni – skip måtte vente 40 dager'], ['vandal', 'en germansk stamme', 'vandalene plyndret Roma i 455'],
  ['barbar', 'en som sier «bar-bar»', 'grekernes ord for folk som snakket uforståelig'], ['hysteri', 'livmor', 'gresk hystera – man trodde det var en kvinnesykdom'],
  ['melankoli', 'svart galle', 'gresk melas + khole'], ['katastrofe', 'omveltning', 'gresk katastrophe – vendepunktet i en tragedie'],
  ['katedral', 'biskopens stol', 'gresk kathedra = stol'], ['ambulanse', 'vandrende sykehus', 'fransk hôpital ambulant – feltsykehus som fulgte hæren'],
  ['tragedie', 'bukkesang', 'gresk tragos (bukk) + oide (sang)'], ['sirkus', 'ring', 'latin circus – kappkjøringsbanen i Roma'],
  ['person', 'teatermaske', 'latin persona'], ['kalkun', 'fra Calicut', 'byen Calicut i India – man trodde fuglen kom derfra'],
  ['triviell', 'veikryss', 'latin trivium – der tre veier møtes og folk småprater'], ['tennis', 'ta imot!', 'fransk tenez! ropt ved serven'],
  ['gymnastikk', 'naken trening', 'gresk gymnos = naken'], ['lakris', 'søt rot', 'gresk glykyrrhiza'], ['paradis', 'inngjerdet hage', 'persisk pairidaeza'],
  ['magasin', 'lagerbygninger', 'arabisk makhazin'], ['admiral', 'befalingsmann', 'arabisk amir al- (sjefen over …)'],
  ['påske', 'å gå forbi', 'hebraisk pesach – engelen gikk forbi israelittenes hus'], ['pinse', 'den femtiende dagen', 'gresk pentekoste'],
  ['kirke', 'Herrens hus', 'gresk kyriakon'], ['prest', 'eldste', 'gresk presbyteros'], ['biskop', 'oppsynsmann', 'gresk episkopos'],
  ['engel', 'budbringer', 'gresk angelos'], ['djevel', 'baktaler', 'gresk diabolos – en som anklager'], ['skole', 'fritid', 'gresk skhole – tid til å tenke og lære'],
  ['økonomi', 'husholdning', 'gresk oikos (hus) + nomos (lov)'], ['atom', 'udelelig', 'gresk atomos'], ['elektrisitet', 'rav', 'gresk elektron – rav blir statisk ladet'],
  ['oksygen', 'syremaker', 'gresk oxys + gen'], ['hydrogen', 'vannmaker', 'gresk hydor + gen'], ['vulkan', 'en romersk ildgud', 'Vulcanus, smedenes gud'],
  ['januar', 'en romersk gud med to ansikter', 'Janus så både bakover og framover'], ['juli', 'Julius Cæsar', 'måneden ble omdøpt til hans ære'],
  ['september', 'den sjuende måneden', 'latin septem – det romerske året begynte i mars'], ['kaos', 'gapende tomrom', 'gresk khaos'],
  ['kosmetikk', 'å ordne og smykke', 'gresk kosmos = orden'], ['teater', 'et sted å se', 'gresk theatron'], ['orkester', 'danseplassen foran scenen', 'gresk orkhestra'],
  ['piano', 'svakt', 'kortform av pianoforte – kan spille både svakt og sterkt'], ['karneval', 'å fjerne kjøttet', 'latin carnem levare – festen før fasten'],
  ['leopard', 'løve-panter', 'gresk leon + pardos'], ['krokodille', 'rullesteinsorm', 'gresk krokodeilos'], ['orangutang', 'skogens menneske', 'malayisk orang hutan'],
  ['kanarifugl', 'hundeøya', 'Kanariøyene – latin Canaria insula, øya med hunder'], ['ferie', 'helligdager', 'latin feriae'],
  ['sekretær', 'en som bevarer hemmeligheter', 'latin secretarius'], ['minister', 'tjener', 'latin minister'], ['doktor', 'lærer', 'latin docere = å undervise'],
  ['student', 'en som streber', 'latin studere = å strebe etter'],
].map(([word, origin, note]) => ({ word, origin, note, key: 'opphav:' + word }));
