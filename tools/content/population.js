// Omtrentlig folketall i millioner (ca. 2024). Brukes til «gjett» og «sorter» – bare grove størrelser.
module.exports = {
  Norge: 5.6, Sverige: 10.6, Danmark: 5.9, Finland: 5.6, Island: 0.39, Tyskland: 84, Frankrike: 68, Storbritannia: 68, Irland: 5.3,
  Nederland: 18, Belgia: 11.8, Luxembourg: 0.67, Sveits: 8.9, Østerrike: 9.1, Italia: 59, Spania: 48, Portugal: 10.5, Hellas: 10.4,
  Malta: 0.54, Polen: 37, Tsjekkia: 10.9, Slovakia: 5.4, Slovenia: 2.1, Russland: 144, Serbia: 6.6, Kroatia: 3.9, Ungarn: 9.6,
  Romania: 19, Bulgaria: 6.4, Estland: 1.4, Latvia: 1.9, Litauen: 2.9, Albania: 2.8, Tyrkia: 85, USA: 340, Canada: 40, Mexico: 130,
  Brasil: 212, Argentina: 46, Chile: 19.6, Colombia: 52, Ecuador: 18, Peru: 34, Uruguay: 3.4, Jamaica: 2.8, Japan: 124, Kina: 1410,
  Vietnam: 100, 'Sør-Korea': 52, India: 1440, Pakistan: 245, Nepal: 30, Thailand: 72, Indonesia: 280, Filippinene: 115, Singapore: 5.9,
  Mongolia: 3.4, Australia: 27, 'New Zealand': 5.2, 'Saudi-Arabia': 33, Iran: 90, Egypt: 114, Marokko: 37, Algerie: 46, Tunisia: 12,
  'Sør-Afrika': 63, Kenya: 56, Nigeria: 230, Ghana: 34, Senegal: 18, Etiopia: 130, Tsjad: 19, Elfenbenskysten: 31, Tanzania: 68,
  // Utvidelse (desember 2026)
  Belarus: 9.2, 'Bosnia-Hercegovina': 3.2, 'Nord-Makedonia': 1.8, Montenegro: 0.62, Kosovo: 1.6, Kypros: 1.3, Moldova: 2.4, Georgia: 3.7,
  Armenia: 3.0, Aserbajdsjan: 10.2, Kasakhstan: 20, Usbekistan: 37, Kirgisistan: 7.1, Tadsjikistan: 10.3, Afghanistan: 42, Irak: 46,
  Syria: 23, Libanon: 5.4, Jordan: 11.4, Israel: 9.9, Kuwait: 4.9, Qatar: 3.0, 'De forente arabiske emirater': 10, Oman: 5.2, Jemen: 35,
  Bangladesh: 173, 'Sri Lanka': 22, Myanmar: 54, Kambodsja: 17.6, Laos: 7.7, Malaysia: 35, 'Nord-Korea': 26, Taiwan: 23.4, Bhutan: 0.79,
  Maldivene: 0.52, 'Papua Ny-Guinea': 10.3, Fiji: 0.93, Venezuela: 28, Bolivia: 12.4, Paraguay: 6.9, Cuba: 11, 'Den dominikanske republikk': 11.4,
  Haiti: 11.8, Guatemala: 18, Honduras: 10.6, Nicaragua: 7, 'El Salvador': 6.3, 'Costa Rica': 5.2, Panama: 4.5, 'Trinidad og Tobago': 1.5,
  Uganda: 49, Rwanda: 14, Burundi: 13.7, Sudan: 49, 'Sør-Sudan': 11.5, Somalia: 18, Kamerun: 29, 'Kongo (DR)': 109, Angola: 37, Mosambik: 34,
  Zambia: 21, Zimbabwe: 16.6, Botswana: 2.5, Namibia: 3.0, Madagaskar: 31, Mali: 23, Niger: 27, 'Burkina Faso': 23, Benin: 14, Togo: 9.3,
  Guinea: 14, 'Sierra Leone': 8.6, Liberia: 5.5, Mauritania: 5, Malawi: 21, Libya: 7.4, Gabon: 2.5, Lesotho: 2.3, Liechtenstein: 0.04,
  Monaco: 0.039, Andorra: 0.08, 'San Marino': 0.034,
};

// Utvidelse nr. 2 (desember 2026): resten av verdens land, pluss delstater, provinser og regioner (ca. 2023–2024).
// Navn som også er et land, får presisering i parentes (Georgia (USA)).
Object.assign(module.exports, {
  // Land og selvstyrte områder som manglet
  Ukraina: 37, Turkmenistan: 7, Bahrain: 1.6, Brunei: 0.46, 'Øst-Timor': 1.4, Eswatini: 1.2, Eritrea: 3.7, Djibouti: 1.1,
  Gambia: 2.8, 'Guinea-Bissau': 2.2, 'Kapp Verde': 0.52, Komorene: 0.85, Mauritius: 1.26, Seychellene: 0.13, 'São Tomé og Príncipe': 0.23,
  'Kongo (Brazzaville)': 6.2, 'Den sentralafrikanske republikk': 5.7, 'Ekvatorial-Guinea': 1.8, Bahamas: 0.41, Barbados: 0.28, Belize: 0.41,
  Guyana: 0.83, Surinam: 0.63, Grenada: 0.12, 'St. Lucia': 0.18, Samoa: 0.22, Tonga: 0.1, Vanuatu: 0.33, Salomonøyene: 0.74,
  Kiribati: 0.13, Tuvalu: 0.011, Nauru: 0.012, Marshalløyene: 0.04, Palau: 0.018, Vatikanstaten: 0.0008, Grønland: 0.057,
  Færøyene: 0.055, 'Puerto Rico': 3.2, 'Hongkong': 7.5,
  // Storbritannias fire nasjoner
  England: 57, Skottland: 5.5, Wales: 3.1, 'Nord-Irland': 1.9,
  // Norske fylker (2024)
  'Oslo (fylke)': 0.72, 'Akershus': 0.72, 'Vestland': 0.65, 'Rogaland': 0.5, 'Trøndelag': 0.48, 'Innlandet': 0.375, 'Agder': 0.32,
  'Østfold': 0.31, 'Buskerud': 0.27, 'Møre og Romsdal': 0.27, 'Vestfold': 0.25, 'Nordland': 0.24, 'Telemark': 0.18, 'Troms': 0.17, 'Finnmark': 0.075,
  // Svenske og danske regioner
  'Stockholms län': 2.4, 'Västra Götaland': 1.8, 'Skåne': 1.4, 'Region Hovedstaden': 1.9, 'Region Midtjylland': 1.4,
  'Region Syddanmark': 1.2, 'Region Sjælland': 0.85, 'Region Nordjylland': 0.6,
  // Delstater i USA
  California: 39, Texas: 30.5, Florida: 22.6, 'New York (delstat)': 19.6, Pennsylvania: 13, Illinois: 12.5, Ohio: 11.8, 'Georgia (USA)': 11,
  'North Carolina': 10.8, Michigan: 10, 'New Jersey': 9.3, Virginia: 8.7, 'Washington (delstat)': 7.8, Arizona: 7.4, Tennessee: 7.1,
  Massachusetts: 7, Indiana: 6.9, Missouri: 6.2, Maryland: 6.2, Wisconsin: 5.9, Colorado: 5.9, Minnesota: 5.7, 'South Carolina': 5.4,
  Alabama: 5.1, Louisiana: 4.6, Kentucky: 4.5, Oregon: 4.2, Oklahoma: 4.1, Connecticut: 3.6, Utah: 3.4, Iowa: 3.2, Nevada: 3.2,
  Arkansas: 3.1, Mississippi: 2.9, Kansas: 2.9, 'New Mexico': 2.1, Nebraska: 2, Idaho: 2, 'West Virginia': 1.8, Hawaii: 1.4,
  'New Hampshire': 1.4, Maine: 1.4, Montana: 1.1, 'Rhode Island': 1.1, Delaware: 1, 'South Dakota': 0.92, 'North Dakota': 0.78,
  Alaska: 0.73, Vermont: 0.65, Wyoming: 0.58,
  // Tyske delstater
  'Nordrhein-Westfalen': 18.1, Bayern: 13.4, 'Baden-Württemberg': 11.3, Niedersachsen: 8.1, Hessen: 6.4, 'Rheinland-Pfalz': 4.2,
  Sachsen: 4.1, 'Berlin (delstat)': 3.8, 'Schleswig-Holstein': 3, Brandenburg: 2.6, 'Sachsen-Anhalt': 2.2, Thüringen: 2.1,
  'Hamburg (delstat)': 1.9, 'Mecklenburg-Vorpommern': 1.6, Saarland: 0.99, 'Bremen (delstat)': 0.68,
  // Canadiske provinser
  Ontario: 16, Québec: 9, 'British Columbia': 5.6, Alberta: 4.8, Manitoba: 1.5, Saskatchewan: 1.2, 'Nova Scotia': 1.1,
  'New Brunswick': 0.85, 'Newfoundland og Labrador': 0.54, 'Prince Edward Island': 0.18,
  // Australske delstater og territorier
  'New South Wales': 8.3, 'Victoria (Australia)': 6.9, Queensland: 5.5, 'Western Australia': 2.9, 'South Australia': 1.9,
  Tasmania: 0.57, 'Australian Capital Territory': 0.47, 'Northern Territory': 0.25,
  // Spanske regioner
  Andalucía: 8.5, Katalonia: 8, 'Madrid (region)': 7, 'Valencia (region)': 5.2, Galicia: 2.7, 'Castilla y León': 2.4,
  Baskerland: 2.2, 'Kanariøyene': 2.2,
});
