import type { ConstellationDefinition, StarDefinition } from '../types'
import { ZODIAC_CONSTELLATIONS, ZODIAC_STARS } from './zodiac'
import { EXTENDED_CONSTELLATIONS, EXTENDED_STARS } from './extendedConstellations'

export const STARS: StarDefinition[] = [
  { id: 'polaris', name: 'Polaris', designation: 'Alpha Ursae Minoris', ra: 2.5303, dec: 89.2641, magnitude: 1.98, distance: 433, color: '#fff5df', summary: 'The North Star, located close to the north celestial pole.' },
  { id: 'dubhe', name: 'Dubhe', designation: 'Alpha Ursae Majoris', ra: 11.0621, dec: 61.7508, magnitude: 1.79, distance: 123, color: '#ffd2a1', summary: 'An orange giant marking the outer bowl of the Big Dipper.' },
  { id: 'merak', name: 'Merak', designation: 'Beta Ursae Majoris', ra: 11.0307, dec: 56.3824, magnitude: 2.37, distance: 80, color: '#dbe9ff', summary: 'One of the pointer stars that guide observers toward Polaris.' },
  { id: 'phecda', name: 'Phecda', designation: 'Gamma Ursae Majoris', ra: 11.8972, dec: 53.6948, magnitude: 2.44, distance: 83, color: '#e2edff', summary: 'A hot main-sequence star forming the lower bowl of the Big Dipper.' },
  { id: 'megrez', name: 'Megrez', designation: 'Delta Ursae Majoris', ra: 12.257, dec: 57.0326, magnitude: 3.31, distance: 81, color: '#e8f0ff', summary: 'The faintest of the seven principal Big Dipper stars.' },
  { id: 'alioth', name: 'Alioth', designation: 'Epsilon Ursae Majoris', ra: 12.9005, dec: 55.9598, magnitude: 1.77, distance: 83, color: '#e2ecff', summary: 'The brightest star in Ursa Major and the first star of the Dipper handle.' },
  { id: 'mizar', name: 'Mizar', designation: 'Zeta Ursae Majoris', ra: 13.3987, dec: 54.9254, magnitude: 2.23, distance: 83, color: '#e1edff', summary: 'A celebrated multiple-star system paired visually with Alcor.' },
  { id: 'alkaid', name: 'Alkaid', designation: 'Eta Ursae Majoris', ra: 13.7923, dec: 49.3133, magnitude: 1.86, distance: 104, color: '#dbe9ff', summary: 'The blue-white star at the tip of the Big Dipper handle.' },
  { id: 'betelgeuse', name: 'Betelgeuse', designation: 'Alpha Orionis', ra: 5.9195, dec: 7.4071, magnitude: 0.42, distance: 548, color: '#ffb27a', summary: 'A red supergiant and one of the largest stars visible to the unaided eye.' },
  { id: 'bellatrix', name: 'Bellatrix', designation: 'Gamma Orionis', ra: 5.4189, dec: 6.3497, magnitude: 1.64, distance: 250, color: '#d8e8ff', summary: 'A hot blue giant forming Orion’s western shoulder.' },
  { id: 'alnilam', name: 'Alnilam', designation: 'Epsilon Orionis', ra: 5.6036, dec: -1.2019, magnitude: 1.69, distance: 2000, color: '#d5e5ff', summary: 'The distant blue supergiant at the center of Orion’s Belt.' },
  { id: 'alnitak', name: 'Alnitak', designation: 'Zeta Orionis', ra: 5.6793, dec: -1.9426, magnitude: 1.74, distance: 1260, color: '#d7e7ff', summary: 'The easternmost star of Orion’s Belt, close to the Flame Nebula.' },
  { id: 'mintaka', name: 'Mintaka', designation: 'Delta Orionis', ra: 5.5334, dec: -0.2991, magnitude: 2.25, distance: 1200, color: '#e2ecff', summary: 'The westernmost star of Orion’s Belt, almost on the celestial equator.' },
  { id: 'saiph', name: 'Saiph', designation: 'Kappa Orionis', ra: 5.7959, dec: -9.6696, magnitude: 2.07, distance: 650, color: '#dae8ff', summary: 'A luminous blue supergiant marking Orion’s southeastern foot.' },
  { id: 'rigel', name: 'Rigel', designation: 'Beta Orionis', ra: 5.2423, dec: -8.2016, magnitude: 0.13, distance: 860, color: '#cfe3ff', summary: 'A brilliant blue supergiant marking Orion’s western foot.' },
  { id: 'sirius', name: 'Sirius', designation: 'Alpha Canis Majoris', ra: 6.7525, dec: -16.7161, magnitude: -1.46, distance: 8.6, color: '#eef6ff', summary: 'The brightest star in Earth’s night sky and one of our nearest stellar neighbors.' },
  { id: 'procyon', name: 'Procyon', designation: 'Alpha Canis Minoris', ra: 7.655, dec: 5.225, magnitude: 0.34, distance: 11.5, color: '#fff5dc', summary: 'A nearby binary star forming one corner of the Winter Triangle.' },
  { id: 'aldebaran', name: 'Aldebaran', designation: 'Alpha Tauri', ra: 4.5987, dec: 16.5093, magnitude: 0.85, distance: 65, color: '#ffc080', summary: 'An orange giant appearing as the fiery eye of Taurus.' },
  { id: 'capella', name: 'Capella', designation: 'Alpha Aurigae', ra: 5.2782, dec: 45.998, magnitude: 0.08, distance: 43, color: '#fff0c3', summary: 'A bright quadruple-star system and the leading light of Auriga.' },
  { id: 'castor', name: 'Castor', designation: 'Alpha Geminorum', ra: 7.5767, dec: 31.8883, magnitude: 1.58, distance: 51, color: '#e5efff', summary: 'A complex six-star system forming one head of Gemini.' },
  { id: 'pollux', name: 'Pollux', designation: 'Beta Geminorum', ra: 7.7553, dec: 28.0262, magnitude: 1.14, distance: 34, color: '#ffd3a1', summary: 'An orange giant and the brightest star in Gemini.' },
  { id: 'alhena', name: 'Alhena', designation: 'Gamma Geminorum', ra: 6.6285, dec: 16.3993, magnitude: 1.93, distance: 109, color: '#e2ecff', summary: 'A white subgiant marking one of the feet of Pollux, the southern twin.' },
  { id: 'posterior', name: 'Posterior', designation: 'Mu Geminorum', ra: 6.3827, dec: 22.5136, magnitude: 2.87, distance: 230, color: '#ffb77d', summary: 'A red giant also called Tejat Posterior, marking Castor’s extended foot.' },
  { id: 'mebsuta', name: 'Mebsuta', designation: 'Epsilon Geminorum', ra: 6.7322, dec: 25.1311, magnitude: 3.06, distance: 840, color: '#ffd69a', summary: 'A distant yellow supergiant on Castor’s outstretched leg.' },
  { id: 'propus', name: 'Propus', designation: 'Eta Geminorum', ra: 6.2479, dec: 22.5068, magnitude: 3.28, distance: 380, color: '#ffad78', summary: 'A variable red giant near the foot of Castor, also known as Tejat Prior.' },
  { id: 'alzirr', name: 'Alzirr', designation: 'Xi Geminorum', ra: 6.7548, dec: 12.8956, magnitude: 3.35, distance: 58, color: '#fff0cd', summary: 'A nearby yellow-white star marking the southern foot of Pollux.' },
  { id: 'wasat', name: 'Wasat', designation: 'Delta Geminorum', ra: 7.3354, dec: 21.9823, magnitude: 3.53, distance: 60, color: '#fff1d6', summary: 'A multiple-star system near the waist of the twin Pollux.' },
  { id: 'regulus', name: 'Regulus', designation: 'Alpha Leonis', ra: 10.1395, dec: 11.9672, magnitude: 1.35, distance: 79, color: '#dceaff', summary: 'A fast-spinning blue-white star at the heart of Leo.' },
  { id: 'spica', name: 'Spica', designation: 'Alpha Virginis', ra: 13.4199, dec: -11.1613, magnitude: 0.98, distance: 250, color: '#d4e5ff', summary: 'A close binary whose two hot stars orbit every four days.' },
  { id: 'arcturus', name: 'Arcturus', designation: 'Alpha Bootis', ra: 14.261, dec: 19.1824, magnitude: -0.05, distance: 36.7, color: '#ffc27d', summary: 'The brightest star of the northern celestial hemisphere.' },
  { id: 'vega', name: 'Vega', designation: 'Alpha Lyrae', ra: 18.6156, dec: 38.7837, magnitude: 0.03, distance: 25, color: '#dceaff', summary: 'A nearby blue-white star and a vertex of the Summer Triangle.' },
  { id: 'deneb', name: 'Deneb', designation: 'Alpha Cygni', ra: 20.6905, dec: 45.2803, magnitude: 1.25, distance: 2615, color: '#e1ebff', summary: 'An extremely luminous supergiant at the tail of Cygnus.' },
  { id: 'altair', name: 'Altair', designation: 'Alpha Aquilae', ra: 19.8464, dec: 8.8683, magnitude: 0.77, distance: 16.7, color: '#edf4ff', summary: 'A rapidly rotating nearby star in the Summer Triangle.' },
  { id: 'antares', name: 'Antares', designation: 'Alpha Scorpii', ra: 16.4901, dec: -26.432, magnitude: 0.96, distance: 550, color: '#ff9c68', summary: 'A red supergiant whose name means “rival of Mars.”' },
  { id: 'fomalhaut', name: 'Fomalhaut', designation: 'Alpha Piscis Austrini', ra: 22.9608, dec: -29.6222, magnitude: 1.16, distance: 25, color: '#f0f6ff', summary: 'A nearby young star surrounded by a prominent debris disk.' },
  { id: 'achernar', name: 'Achernar', designation: 'Alpha Eridani', ra: 1.6286, dec: -57.2368, magnitude: 0.46, distance: 139, color: '#d9e9ff', summary: 'A bright, extremely flattened star at the end of Eridanus.' },
  { id: 'acrux', name: 'Acrux', designation: 'Alpha Crucis', ra: 12.4433, dec: -63.0991, magnitude: 0.76, distance: 320, color: '#d9e8ff', summary: 'The brightest star in Crux and a multiple-star system.' },
  ...ZODIAC_STARS,
  ...EXTENDED_STARS,
]

export const CONSTELLATIONS: ConstellationDefinition[] = [
  { name: 'Ursa Major', abbreviation: 'UMa', family: 'constellation', summary: 'The Great Bear dominates northern skies. Its seven brightest stars form the familiar Big Dipper, whose pointer stars lead toward Polaris.', lines: [['dubhe', 'merak'], ['merak', 'phecda'], ['phecda', 'megrez'], ['megrez', 'dubhe'], ['megrez', 'alioth'], ['alioth', 'mizar'], ['mizar', 'alkaid']] },
  { name: 'Orion', abbreviation: 'Ori', family: 'constellation', summary: 'The Hunter is one of the most recognizable equatorial constellations, framed by Betelgeuse and Rigel around its distinctive three-star belt.', lines: [['betelgeuse', 'bellatrix'], ['betelgeuse', 'alnitak'], ['bellatrix', 'mintaka'], ['mintaka', 'alnilam'], ['alnilam', 'alnitak'], ['alnitak', 'saiph'], ['saiph', 'rigel'], ['rigel', 'mintaka']] },
  { name: 'Winter Triangle', abbreviation: 'Win', family: 'asterism', summary: 'A prominent northern-winter asterism joining three exceptionally bright stars: Sirius, Procyon, and Betelgeuse.', lines: [['betelgeuse', 'sirius'], ['sirius', 'procyon'], ['procyon', 'betelgeuse']] },
  { name: 'Summer Triangle', abbreviation: 'Sum', family: 'asterism', summary: 'A large northern-summer asterism formed by Vega, Deneb, and Altair, spanning three separate constellations.', lines: [['vega', 'deneb'], ['deneb', 'altair'], ['altair', 'vega']] },
  { name: 'Gemini', abbreviation: 'Gem', family: 'constellation', summary: 'The Twins are anchored by Castor and Pollux, with two parallel chains of stars extending southwest to their feet. The constellation lies on the zodiac beside Taurus and Cancer.', lines: [['castor', 'pollux'], ['castor', 'mebsuta'], ['mebsuta', 'posterior'], ['posterior', 'propus'], ['pollux', 'wasat'], ['wasat', 'alhena'], ['alhena', 'alzirr']] },
  ...ZODIAC_CONSTELLATIONS,
  ...EXTENDED_CONSTELLATIONS,
]

export const STAR_BY_ID = new Map(STARS.map((star) => [star.id, star]))

// Membership is fixed at module load, so resolve it once instead of scanning
// every constellation for every star on each sky recalculation.
const PRIMARY_CONSTELLATION = new Map<string, string>()
const ANY_CONSTELLATION = new Map<string, string>()
for (const constellation of CONSTELLATIONS) {
  for (const id of new Set(constellation.lines.flat())) {
    if (!ANY_CONSTELLATION.has(id)) ANY_CONSTELLATION.set(id, constellation.name)
    if (constellation.family === 'constellation' && !PRIMARY_CONSTELLATION.has(id)) PRIMARY_CONSTELLATION.set(id, constellation.name)
  }
}

export function constellationForStar(id: string): string | undefined {
  return PRIMARY_CONSTELLATION.get(id) ?? ANY_CONSTELLATION.get(id)
}

export function constellationByName(name?: string) {
  return name ? CONSTELLATIONS.find((constellation) => constellation.name === name) : undefined
}

export function constellationMembers(constellation: ConstellationDefinition) {
  return [...new Set(constellation.lines.flat())]
    .map((id) => STAR_BY_ID.get(id))
    .filter((star): star is StarDefinition => Boolean(star))
}
