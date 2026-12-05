// Artistene i musikkvideoene: kjønn og om det er en gruppe.
// «Hvem er artisten?» vises uten lyd, så alternativene skal ligne på det man ser:
// samme kjønn (k = bare kvinner, m = bare menn, x = blandet), og helst gruppe mot gruppe, solo mot solo.
// Artister som ikke står her, regnes som mannlige soloartister – legg til nye kvinner, blandede og grupper her.
const KVINNER = [
  'Adele', 'Shakira', 'Taylor Swift', 'Katy Perry', 'Whitney Houston', 'Sia', 'Carly Rae Jepsen', 'Dua Lipa', 'Billie Eilish', 'Rihanna',
  'Britney Spears', 'Madonna', 'Cyndi Lauper', 'Bonnie Tyler', "Sinéad O'Connor", 'Beyoncé', 'Lady Gaga', 'Kate Bush', 'Miley Cyrus',
  'Olivia Rodrigo', 'Doja Cat', 'Sabrina Carpenter', 'Lizzo', 'Tones and I', 'Jamala', 'Lena Meyer-Landrut', 'Netta Barzilai', 'Kylie Minogue',
  'Marija Šerifović', 'Loreen', 'Avril Lavigne', 'Édith Piaf', 'Gloria Gaynor', 'Kesha', 'Amy Winehouse', 'Helena Paparizou', 'Leona Lewis',
  'Nelly Furtado', 'Kelly Clarkson', 'Dana International', 'Jacqueline Boyer', 'Jennifer Lopez',
  'Spice Girls', 'Las Ketchup',
];
const BLANDET = [
  'ABBA', 'Aqua', 'Vengaboys', 'Rednex', 'Evanescence', 'The White Stripes', 'Ell & Nikki', 'ROSÉ & Bruno Mars', 'Lady Gaga & Bruno Mars',
  'Måneskin', 'Gotye', 'Conchita Wurst', 'Nemo',
];
const GRUPPER = [
  'a-ha', 'Queen', 'Maroon 5', 'LMFAO', 'OneRepublic', 'Coldplay', 'Linkin Park', 'Nirvana', "Guns N' Roses", 'Survivor', 'ABBA', 'One Direction',
  'Oasis', 'Pink Floyd', 'Smash Mouth', 'Imagine Dragons', 'The Killers', 'AC/DC', 'Spice Girls', 'Aqua', 'Dire Straits', 'Duran Duran', 'Toto',
  'Europe', 'Bon Jovi', 'Metallica', 'R.E.M.', 'Backstreet Boys', 'OutKast', 'Ylvis', 'Bee Gees', 'Rednex', 'Las Ketchup', 'Los del Río',
  'Eiffel 65', 'Vengaboys', 'Silk Sonic', 'ROSÉ & Bruno Mars', 'Lady Gaga & Bruno Mars', 'Glass Animals', 'BTS', 'Village People', 'Led Zeppelin',
  'Lordi', 'The Beatles', 'Ell & Nikki', 'Scorpions', 'Måneskin', 'O-Zone', 'Evanescence', 'The Rolling Stones', 'The White Stripes',
  'Kalush Orchestra', 'System of a Down', 'Green Day', 'Depeche Mode', 'Band Aid', 'The Doors', 'Rammstein', 'The Beach Boys', 'The Jackson 5',
];
const k = new Set(KVINNER), x = new Set(BLANDET), g = new Set(GRUPPER);
module.exports = (artist) => ({ kjonn: k.has(artist) ? 'k' : x.has(artist) ? 'x' : 'm', type: g.has(artist) ? 'gruppe' : 'solo' });
