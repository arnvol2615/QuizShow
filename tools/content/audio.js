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
