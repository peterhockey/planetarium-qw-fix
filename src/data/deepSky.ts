export interface DeepSkyDefinition {
  id: string
  name: string
  catalog: string
  subtype: 'galaxy' | 'nebula' | 'cluster'
  ra: number
  dec: number
  magnitude: number
  distanceLabel: string
  angularSize: number
  color: string
  constellation: string
  summary: string
}

export const DEEP_SKY_OBJECTS: DeepSkyDefinition[] = [
  { id: 'm31', name: 'Andromeda Galaxy', catalog: 'M31 · NGC 224', subtype: 'galaxy', ra: 0.712, dec: 41.269, magnitude: 3.44, distanceLabel: '2.54 million light-years', angularSize: 190, color: '#b9cfff', constellation: 'Andromeda', summary: 'The nearest large galaxy to the Milky Way and the most distant object readily visible to the unaided eye.' },
  { id: 'm42', name: 'Orion Nebula', catalog: 'M42 · NGC 1976', subtype: 'nebula', ra: 5.588, dec: -5.391, magnitude: 4.0, distanceLabel: '1,344 light-years', angularSize: 85, color: '#e6a9d5', constellation: 'Orion', summary: 'A vast stellar nursery in Orion’s sword where new stars are forming within glowing hydrogen gas.' },
  { id: 'm45', name: 'Pleiades', catalog: 'M45 · Seven Sisters', subtype: 'cluster', ra: 3.79, dec: 24.117, magnitude: 1.6, distanceLabel: '444 light-years', angularSize: 110, color: '#a9cfff', constellation: 'Taurus', summary: 'A nearby young open cluster whose hot blue stars illuminate surrounding reflection nebulosity.' },
  { id: 'm13', name: 'Hercules Cluster', catalog: 'M13 · NGC 6205', subtype: 'cluster', ra: 16.695, dec: 36.467, magnitude: 5.8, distanceLabel: '22,200 light-years', angularSize: 20, color: '#ffe6bd', constellation: 'Hercules', summary: 'A dense spherical swarm of several hundred thousand ancient stars in the halo of the Milky Way.' },
  { id: 'm8', name: 'Lagoon Nebula', catalog: 'M8 · NGC 6523', subtype: 'nebula', ra: 18.063, dec: -24.386, magnitude: 6.0, distanceLabel: '4,100 light-years', angularSize: 90, color: '#e99ac2', constellation: 'Sagittarius', summary: 'A large emission nebula and active star-forming region near the centerward Milky Way.' },
  { id: 'm57', name: 'Ring Nebula', catalog: 'M57 · NGC 6720', subtype: 'nebula', ra: 18.893, dec: 33.029, magnitude: 8.8, distanceLabel: '2,570 light-years', angularSize: 1.4, color: '#8fd7c8', constellation: 'Lyra', summary: 'A planetary nebula formed from glowing gas expelled by a dying Sun-like star.' },
  { id: 'm51', name: 'Whirlpool Galaxy', catalog: 'M51 · NGC 5194', subtype: 'galaxy', ra: 13.498, dec: 47.195, magnitude: 8.4, distanceLabel: '23 million light-years', angularSize: 11, color: '#b8c9ef', constellation: 'Ursa Major', summary: 'A face-on spiral galaxy interacting with a smaller companion, famous for its clearly defined spiral arms.' },
  { id: 'm104', name: 'Sombrero Galaxy', catalog: 'M104 · NGC 4594', subtype: 'galaxy', ra: 12.667, dec: -11.623, magnitude: 8.0, distanceLabel: '31 million light-years', angularSize: 9, color: '#e4ceb2', constellation: 'Virgo', summary: 'An edge-on galaxy with a bright central bulge divided by a prominent dark dust lane.' },
  { id: 'ngc869', name: 'Double Cluster', catalog: 'NGC 869 & NGC 884', subtype: 'cluster', ra: 2.333, dec: 57.133, magnitude: 3.7, distanceLabel: '7,500 light-years', angularSize: 60, color: '#bcd8ff', constellation: 'Perseus', summary: 'A spectacular neighboring pair of young open clusters visible together in binoculars.' },
  { id: 'm27', name: 'Dumbbell Nebula', catalog: 'M27 · NGC 6853', subtype: 'nebula', ra: 19.993, dec: 22.721, magnitude: 7.5, distanceLabel: '1,360 light-years', angularSize: 8, color: '#8ed2bd', constellation: 'Cygnus', summary: 'A bright planetary nebula with a distinctive hourglass form, produced by a dying star.' },
]
