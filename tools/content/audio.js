// Historiske lydopptak og gamle fotografier fra Wikimedia Commons (fritt tilgjengelige).
// build-bank.js slår opp fil-URL-ene.
exports.speeches = [
  ['File:Armstrong Small Step.ogg', 0, 'Neil Armstrong', 'Første skritt på månen', 1969],
  ['File:Jfk rice university we choose to go to the moon.ogg', 0, 'John F. Kennedy', '«We choose to go to the Moon»', 1962],
  ['File:Roosevelt Pearl Harbor.ogg', 0, 'Franklin D. Roosevelt', 'Talen etter angrepet på Pearl Harbor', 1941],
  ['File:Ich bin ein Berliner.ogg', 0, 'John F. Kennedy', '«Ich bin ein Berliner»', 1963],
  ['File:Winston Churchill - Be Ye Men of Valour.ogg', 0, 'Winston Churchill', 'Krigstalen «Be Ye Men of Valour»', 1940],
  ['File:Nixon resignation audio with buzz removed.ogg', 0, 'Richard Nixon', 'Går av som president etter Watergate', 1974],
  ['File:Live audio recording from the scene of the Hindenburg disaster 1937-05-06 19-25 EST.oga', 0, 'Radioreporter Herbert Morrison', 'Hindenburg-ulykken direkte', 1937],
  ['File:Barack Obama inauguration speech 2009.ogg', 0, 'Barack Obama', 'Innsettelsestalen', 2009],
  ['File:Gagarin-Poyekhali.ogg', 0, 'Jurij Gagarin', '«Pojekhali!» – første menneske i rommet', 1961],
  ['File:Thomas Edison Mary had lamb.ogg', 0, 'Thomas Edison', 'Et av verdens første lydopptak, gjenskapt', 1927],
  ['File:Chamberlain returns from Munich with Anglo-German Agreement.ogg', 0, 'Neville Chamberlain', '«Peace for our time» etter München-avtalen', 1938],
  ['File:Gen. Dwight D. Eisenhower s D-Day order of the day.mp3', 0, 'Dwight D. Eisenhower', 'Dagsordren på D-dagen', 1944],
].map(([file, start, who, what, year]) => ({ file, start, who, what, year, key: file }));

exports.oldPhotos = [
  ['File:Louis-Emile Durandelle, The Eiffel Tower - State of the Construction, 1888.jpg', 'Eiffeltårnet, Paris', 1888, 48.8583, 2.2945],
  ['File:Times Square illumination 1921.jpeg', 'Times Square, New York', 1921, 40.7580, -73.9855],
  ['File:Karl Johans gate abt 1890.jpg', 'Karl Johans gate, Oslo', 1890, 59.9133, 10.7389],
  ['File:Sydney Harbour Bridge under construction.jpg', 'Sydney Harbour Bridge, Sydney', 1930, -33.8523, 151.2108],
  ['File:Piccadilly Circus, London, England-LCCN2002696938.jpg', 'Piccadilly Circus, London', 1900, 51.5101, -0.1340],
  ['File:Berlin Brandenburger Tor um 1900.jpeg', 'Brandenburger Tor, Berlin', 1900, 52.5163, 13.3777],
].map(([file, name, year, lat, lon]) => ({ file, name, year, lat, lon, key: file }));

// Utvidelse (desember 2026) – filnavn funnet med tools/search-audio.js
exports.speeches.push(...[
  ['File:Fireside Chat 1 On the Banking Crisis (March 12, 1933) Franklin Delano Roosevelt.ogg', 30, 'Franklin D. Roosevelt', 'Den første «peisprat» på radio, om bankkrisen', 1933],
  ['File:JFK inaugural address.ogg', 0, 'John F. Kennedy', 'Innsettelsestalen «Ask not what your country can do for you»', 1961],
  ['File:Reagan Brandenburg Gate speech.ogg', 0, 'Ronald Reagan', '«Tear down this wall!» ved Brandenburger Tor', 1987],
  ['File:Eisenhower farewell address.ogg', 0, 'Dwight D. Eisenhower', 'Avskjedstalen som advarte mot «det militærindustrielle kompleks»', 1961],
  ['File:Apollo 8 genesis reading.ogg', 0, 'Mannskapet på Apollo 8', 'Leser fra skapelsesberetningen i bane rundt Månen på julaften', 1968],
  ['File:Apollo13-wehaveaproblem.ogg', 0, 'Mannskapet på Apollo 13', '«Houston, we\'ve had a problem»', 1970],
  ['File:Lenin - An Appeal to the Red Army.ogg', 0, 'Vladimir Lenin', 'Appell til Den røde armé', 1919],
  ['File:Gandhi - His Spiritual Message to the World, 17 October 1931.mp3', 0, 'Mahatma Gandhi', 'Et åndelig budskap til verden', 1931],
  ['File:Florence Nightingale voice - 1576A 2nd Rendition.ogg', 0, 'Florence Nightingale', 'Hilsen på voksrull fra sykepleiens pioner', 1890],
  ['File:Truman on Hiroshima.oga', 0, 'Harry S. Truman', 'Kunngjør at atombomben er sluppet over Hiroshima', 1945],
  ['File:LightBrigade-Tennyson.ogg', 0, 'Alfred Tennyson', 'Leser sitt eget dikt «The Charge of the Light Brigade»', 1890],
  ['File:Edward VIII abdication speech.ogg', 0, 'Kong Edward VIII', 'Abdiserer for å gifte seg med Wallis Simpson', 1936],
  ['File:Chamberlain-war-declaration.ogg', 0, 'Neville Chamberlain', 'Storbritannia erklærer krig mot Tyskland', 1939],
  ['File:Farewell Address (January 15, 1953) Harry S. Truman.ogg', 0, 'Harry S. Truman', 'Avskjedstalen som president', 1953],
].map(([file, start, who, what, year]) => ({ file, start, who, what, year, key: file })));

exports.oldPhotos.push(...[
  ['File:Provisional assembly of the Statue of Liberty in Paris, 1883.jpg', 'Frihetsgudinnen bygges i Paris', 1883, 48.8780, 2.3010],
  ['File:Tower Bridge, London Under Construction 1.jpg', 'Tower Bridge, London', 1892, 51.5055, -0.0754],
  ['File:Mount Rushmore under construction (circa 1932).jpg', 'Mount Rushmore, South Dakota', 1932, 43.8791, -103.4591],
  ['File:Trafalgar Square, 1890.jpg', 'Trafalgar Square, London', 1890, 51.5080, -0.1281],
  ['File:Krasnaya Ploshad-1900-N.jpg', 'Den røde plass, Moskva', 1900, 55.7539, 37.6208],
  ['File:Colosseum 19th century.jpg', 'Colosseum, Roma', 1880, 41.8902, 12.4922],
  ['File:Paris Avenue des Champs-Élysées um 1900.jpg', 'Champs-Élysées, Paris', 1900, 48.8698, 2.3075],
  ['File:Grand Canal photochrom 2c.jpg', 'Canal Grande, Venezia', 1890, 45.4381, 12.3358],
  ['File:2934. Bergen, Tyskebryggen (5987273004).jpg', 'Bryggen, Bergen', 1890, 60.3975, 5.3241],
  ['File:Christiania Stortingsbygningen.jpg', 'Stortinget, Oslo', 1890, 59.9127, 10.7404],
].map(([file, name, year, lat, lon]) => ({ file, name, year, lat, lon, key: file })));
