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
