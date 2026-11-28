// Kjente låter i flere sjangre – slås opp på Spotify med tools/find-genres.js (skriver genres.json).
// id = variant-id i Musikk, name = navnet som vises, start = sekunder inn i låta klippet starter
exports.genres = [
  { id: 'techno', name: 'Techno og elektronisk', start: 60, songs: [
    ['Darude', 'Sandstorm'], ['Daft Punk', 'Around the World'], ['Daft Punk', 'One More Time'], ['The Prodigy', 'Firestarter'], ['The Prodigy', 'Breathe'],
    ['Underworld', 'Born Slippy (Nuxx)'], ['Faithless', 'Insomnia'], ['Robert Miles', 'Children'], ['Paul Kalkbrenner', 'Sky and Sand'], ['Moby', 'Go'],
    ['The Chemical Brothers', "Block Rockin' Beats"], ['Fatboy Slim', 'Right Here, Right Now'], ['Fatboy Slim', 'The Rockafeller Skank'], ['Kraftwerk', 'Das Model'], ['Kraftwerk', 'Autobahn'],
    ['Laurent Garnier', 'The Man with the Red Face'], ['Avicii', 'Levels'], ['Swedish House Mafia', "Don't You Worry Child"], ['deadmau5', 'Strobe'], ['Eric Prydz', 'Call on Me'],
    ['Benny Benassi', 'Satisfaction'], ['Scooter', 'How Much Is the Fish?'], ['Scooter', 'Hyper Hyper'], ['Mr. Oizo', 'Flat Beat'], ['Röyksopp', 'Eple'],
    ['Röyksopp', 'What Else Is There?'], ['Alan Walker', 'Faded'], ['Stardust', 'Music Sounds Better with You'], ['ATB', '9 PM (Till I Come)'], ['Paul van Dyk', 'For an Angel'],
  ] },
  { id: 'metal', name: 'Heavy metal', start: 40, songs: [
    ['Metallica', 'Master of Puppets'], ['Metallica', 'Nothing Else Matters'], ['Iron Maiden', 'The Trooper'], ['Iron Maiden', 'Fear of the Dark'], ['Black Sabbath', 'Paranoid'],
    ['Black Sabbath', 'Iron Man'], ['Judas Priest', 'Breaking the Law'], ['Judas Priest', 'Painkiller'], ['Motörhead', 'Ace of Spades'], ['Ozzy Osbourne', 'Crazy Train'],
    ['Slayer', 'Raining Blood'], ['Megadeth', 'Symphony of Destruction'], ['Pantera', 'Walk'], ['Pantera', 'Cowboys from Hell'], ['Rammstein', 'Sonne'],
    ['System of a Down', 'Toxicity'], ['Slipknot', 'Duality'], ['Dio', 'Holy Diver'], ['Twisted Sister', "We're Not Gonna Take It"], ['Scorpions', 'Rock You Like a Hurricane'],
    ['Def Leppard', 'Pour Some Sugar on Me'], ['Mötley Crüe', 'Kickstart My Heart'], ['Nightwish', 'Nemo'], ['Sabaton', 'Primo Victoria'], ['Lordi', 'Hard Rock Hallelujah'],
    ['Ghost', 'Square Hammer'], ['Disturbed', 'The Sound of Silence'], ['Dimmu Borgir', 'Mourning Palace'],
  ] },
  { id: 'svenskvise', name: 'Svenske viser', start: 20, songs: [
    ['Evert Taube', 'Calle Schewens vals'], ['Evert Taube', 'Fritiof och Carmencita'], ['Evert Taube', 'Så skimrande var aldrig havet'], ['Evert Taube', 'Möte i monsunen'],
    ['Cornelis Vreeswijk', 'Felicia – adjö'], ['Cornelis Vreeswijk', 'Balladen om herr Fredrik Åkare och den söta fröken Cecilia Lind'], ['Cornelis Vreeswijk', 'Somliga går med trasiga skor'], ['Cornelis Vreeswijk', 'Turistens klagan'],
    ['Lasse Berghagen', 'Teddybjörnen Fredriksson'], ['Lasse Berghagen', 'Stockholm i mitt hjärta'], ['Ted Gärdestad', 'Sol, vind och vatten'], ['Ted Gärdestad', 'Jag vill ha en egen måne'],
    ['Lars Winnerbäck', 'Hugger i sten'], ['Lars Winnerbäck', 'Kom ihåg mig'], ['Ulf Lundell', 'Öppna landskap'], ['Mikael Wiehe', 'Flickan och kråkan'],
    ['Björn Afzelius', 'Tusen bitar'], ['Monica Zetterlund', 'Sakta vi gå genom stan'], ['Lisa Ekdahl', 'Vem vet'], ['Håkan Hellström', 'Känn ingen sorg för mig Göteborg'],
  ] },
  { id: 'norskvise', name: 'Norske viser', start: 20, songs: [
    ['Alf Prøysen', 'Du skal få en dag i mårå'], ['Alf Prøysen', 'Julekveldsvise'], ['Lillebjørn Nilsen', 'Barn av regnbuen'], ['Lillebjørn Nilsen', 'Tanta til Beate'],
    ['Lillebjørn Nilsen', 'Haba Haba'], ['Ole Paus', 'Mitt lille land'], ['Jan Eggum', 'Mor'], ['Øystein Sunde', 'Kjekt å ha'], ['Øystein Sunde', 'Smi mens liket er varmt'], ['Øystein Sunde', 'Hest er best som pålegg'], ['Jan Eggum', 'En natt forbi'],
    ['Finn Kalvik', 'Aldri i livet'], ['Halvdan Sivertsen', 'Kjærlighetsvisa'], ['Halvdan Sivertsen', 'Sommerfuggel i vinterland'], ['Odd Børretzen', 'Noen ganger er det all right'],
    ['Vamp', "Tir n'a Noir"], ['Åge Aleksandersen', 'Lys og varme'], ['Ole Paus', 'Blues for Pyttsan Jespersens pårørende'], ['Erik Bye', 'Vår beste dag'],
    ['Kari Bremnes', 'Byssan lull'], ['Jonas Fjeld', 'Engler i sneen'],
  ] },
  { id: 'irsk', name: 'Irske viser og folk', start: 20, songs: [
    ['The Dubliners', 'The Wild Rover'], ['The Dubliners', 'Whiskey in the Jar'], ['The Dubliners', 'Molly Malone'], ['The Dubliners', 'Seven Drunken Nights'], ['The Dubliners', 'The Irish Rover'],
    ['The Pogues', 'Fairytale of New York'], ['The Pogues', 'Dirty Old Town'], ['Flogging Molly', 'Drunken Lullabies'], ['Dropkick Murphys', "I'm Shipping Up to Boston"], ['The Wolfe Tones', 'A Nation Once Again'],
    ['Luke Kelly', 'Raglan Road'], ['Christy Moore', 'Ride On'], ['The Corrs', 'Toss the Feathers'], ['The Fureys', 'When You Were Sweet Sixteen'], ['The Fureys', 'The Green Fields of France'],
    ['Paddy Reilly', 'The Fields of Athenry'], ['The High Kings', 'Rocky Road to Dublin'], ['Thin Lizzy', 'Whiskey in the Jar'],
  ] },
  { id: 'country', name: 'Country', start: 30, songs: [
    ['Johnny Cash', 'Ring of Fire'], ['Johnny Cash', 'Folsom Prison Blues'], ['Dolly Parton', 'Jolene'], ['Dolly Parton', '9 to 5'], ['Kenny Rogers', 'The Gambler'],
    ['John Denver', 'Take Me Home, Country Roads'], ['Shania Twain', 'Man! I Feel Like a Woman!'], ['Shania Twain', "You're Still the One"], ['Garth Brooks', 'Friends in Low Places'], ['Willie Nelson', 'On the Road Again'],
    ['Patsy Cline', 'Crazy'], ['Tammy Wynette', 'Stand by Your Man'], ['Billy Ray Cyrus', 'Achy Breaky Heart'], ['Hank Williams', "Your Cheatin' Heart"], ['Glen Campbell', 'Rhinestone Cowboy'],
    ['Kenny Rogers', 'Islands in the Stream'], ['Brooks & Dunn', "Boot Scootin' Boogie"], ['Morgan Wallen', 'Last Night'], ['Zac Brown Band', 'Chicken Fried'], ['Carrie Underwood', 'Before He Cheats'],
    ['Lady A', 'Need You Now'], ['Hellbillies', 'Leite etter lykka'], ['Alan Jackson', 'Chattahoochee'], ['Tim McGraw', 'Live Like You Were Dying'], ['Beyoncé', 'TEXAS HOLD \'EM'],
  ] },
  { id: 'punk', name: 'Punk', start: 20, songs: [
    ['Sex Pistols', 'God Save the Queen'], ['Sex Pistols', 'Anarchy in the U.K.'], ['The Clash', 'London Calling'], ['The Clash', 'Should I Stay or Should I Go'], ['Ramones', 'Blitzkrieg Bop'],
    ['Ramones', 'I Wanna Be Sedated'], ['Green Day', 'Basket Case'], ['Green Day', 'American Idiot'], ['The Offspring', 'Self Esteem'], ['The Offspring', 'Pretty Fly (For a White Guy)'],
    ['blink-182', 'All the Small Things'], ['blink-182', "What's My Age Again?"], ['Dead Kennedys', 'California Über Alles'], ['The Stooges', 'I Wanna Be Your Dog'], ['Buzzcocks', "Ever Fallen in Love (With Someone You Shouldn't've)"],
    ['NOFX', 'Linoleum'], ['Rancid', 'Time Bomb'], ['Sum 41', 'Fat Lip'], ['Sum 41', 'In Too Deep'], ['The Undertones', 'Teenage Kicks'],
    ['Social Distortion', 'Ball and Chain'], ['The Damned', 'New Rose'], ['Turbonegro', 'I Got Erection'], ['Jokke & Valentinerne', 'Her kommer vinteren'],
  ] },
];
