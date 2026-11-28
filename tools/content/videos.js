// Musikkvideoer (vises uten lyd): [YouTube-id, start (s), låt, artist]
// Kjøres gjennom tools/build-bank.js, som sjekker hver id mot YouTube (finnes / kan bygges inn / riktig tittel).
module.exports = [
  ['dQw4w9WgXcQ', 25, 'Never Gonna Give You Up', 'Rick Astley'], ['9bZkp7q19f0', 20, 'Gangnam Style', 'PSY'],
  ['djV11Xbc914', 60, 'Take On Me', 'a-ha'], ['kJQP7kiw5Fk', 30, 'Despacito', 'Luis Fonsi'], ['JGwWNGJdvx8', 30, 'Shape of You', 'Ed Sheeran'],
  ['fJ9rUzIMcZQ', 60, 'Bohemian Rhapsody', 'Queen'], ['OPf0YbXqDm0', 40, 'Uptown Funk', 'Mark Ronson'], ['RgKAFK5djSk', 30, 'See You Again', 'Wiz Khalifa'],
  ['YQHsXMglC9A', 60, 'Hello', 'Adele'], ['60ItHLz5WEA', 30, 'Faded', 'Alan Walker'], ['pRpeEdMmmQ0', 30, 'Waka Waka', 'Shakira'],
  ['nfWlot6h_JM', 30, 'Shake It Off', 'Taylor Swift'], ['09R8_2nJtjg', 40, 'Sugar', 'Maroon 5'], ['KQ6zr6kCPj8', 40, 'Party Rock Anthem', 'LMFAO'],
  ['CevxZvSJLk8', 30, 'Roar', 'Katy Perry'], ['hT_nvWreIhg', 30, 'Counting Stars', 'OneRepublic'], ['lp-EO5I60KA', 30, 'Thinking Out Loud', 'Ed Sheeran'],
  ['YykjpeuMNEk', 30, 'Hymn for the Weekend', 'Coldplay'], ['1G4isv_Fylg', 40, 'Paradise', 'Coldplay'], ['kXYiU_JCYtU', 30, 'Numb', 'Linkin Park'],
  ['hTWKbfoikeg', 30, 'Smells Like Teen Spirit', 'Nirvana'], ['Zi_XLOBDo_Y', 40, 'Billie Jean', 'Michael Jackson'], ['sOnqjkJTMaA', 120, 'Thriller', 'Michael Jackson'],
  ['1w7OgIMMRc4', 30, "Sweet Child O' Mine", "Guns N' Roses"], ['btPJPFnesV4', 30, 'Eye of the Tiger', 'Survivor'], ['3JWTaaS7LdU', 60, 'I Will Always Love You', 'Whitney Houston'],
  ['xFrGuyw1V8s', 20, 'Dancing Queen', 'ABBA'], ['QJO3ROT-A4E', 30, 'What Makes You Beautiful', 'One Direction'], ['2vjPBrBU-TM', 40, 'Chandelier', 'Sia'],
  ['uelHwf8o7_U', 40, 'Love The Way You Lie', 'Eminem'], ['fWNaR-rxAic', 30, 'Call Me Maybe', 'Carly Rae Jepsen'], ['ru0K8uYEZWw', 40, "Can't Stop the Feeling!", 'Justin Timberlake'],
  ['rYEDA3JcQqw', 30, 'Rolling in the Deep', 'Adele'], ['hLQl3WQQoQ0', 40, 'Someone Like You', 'Adele'], ['4NRXx6U8ABQ', 30, 'Blinding Lights', 'The Weeknd'],
  ['TUVcZfQe-Kw', 30, 'Levitating', 'Dua Lipa'], ['oygrmJFKYZY', 30, "Don't Start Now", 'Dua Lipa'], ['DyDfgMOUjCI', 30, 'bad guy', 'Billie Eilish'],
  ['lWA2pjMjpBs', 40, 'Diamonds', 'Rihanna'], ['bx1Bh8ZvH84', 30, 'Wonderwall', 'Oasis'], ['CvBfHwUxHIk', 30, 'Umbrella', 'Rihanna'],
  ['YR5ApYxkU-U', 60, 'Another Brick in the Wall', 'Pink Floyd'], ['Uj1ykZWtPYI', 30, 'Rhythm of the Night', 'Corona'], ['L_jWHffIx5E', 30, 'All Star', 'Smash Mouth'],
  ['ZbZSe6N_BXs', 40, 'Happy', 'Pharrell Williams'], ['y6Sxv-sUYtM', 30, 'Get Lucky', 'Daft Punk'], ['iS1g8G_njx8', 30, 'Thunder', 'Imagine Dragons'],
  ['ktvTqknDobU', 40, 'Radioactive', 'Imagine Dragons'], ['gGdGFtwCNBE', 30, 'Mr. Brightside', 'The Killers'], ['pAgnJDJN4VA', 30, 'Back in Black', 'AC/DC'],
  ['hejXc_FSYb8', 30, 'Wannabe', 'Spice Girls'], ['ZyhrYis509A', 40, 'Barbie Girl', 'Aqua'], ['C-u5WLJ9Yk4', 30, 'Baby One More Time', 'Britney Spears'],
].map(([id, start, title, artist]) => ({ id, start, title, artist }));
