// Public sample content only. References never identify a real reviewer or account.
export const folders = [
  { name: 'Earth science', tone: 'iris' },
  { name: 'Biology', tone: 'leaf' },
] as const

export const samples = [
  {
    title: 'Earth in motion', folder: 0, tone: 'iris',
    note: 'A spin and a trip around the Sun happen at the same time, but on very different clocks.',
    cards: [
      { prompt: 'What causes day and night on Earth?', answer: 'Rotation', clue: 'Daily spin',
        detail: 'Earth rotates on its axis. The side facing the Sun has daylight, while the other side has night.' },
      { prompt: 'Which motion takes Earth around the Sun once a year?', answer: 'Revolution', clue: 'Yearly orbit',
        detail: 'One revolution around the Sun takes about 365¼ days.' },
      { prompt: 'What causes the seasons as Earth orbits the Sun?', answer: 'Axial tilt', clue: 'Seasonal changes',
        detail: 'The tilt changes the angle and duration of sunlight in each hemisphere over the year.' },
    ],
  },
  {
    title: 'The water cycle', folder: 0, tone: 'lake',
    note: 'Follow a drop of water from the ocean to a cloud and back to the ground.',
    cards: [
      { prompt: 'How does liquid water become water vapor?', answer: 'Evaporation', clue: 'Water to vapor',
        detail: 'Water molecules can escape from the liquid surface into the air.' },
      { prompt: 'What forms liquid droplets from water vapor?', answer: 'Condensation', clue: 'Vapor to drops',
        detail: 'Cooling moist air can cause water vapor to condense into cloud droplets.' },
      { prompt: 'What do rain, hail and snow have in common?', answer: 'Precipitation', clue: 'Rain or snow',
        detail: 'Water falling from clouds in liquid or solid form is precipitation.' },
    ],
  },
  {
    title: 'Inside a cell', folder: 1, tone: 'leaf',
    note: 'Think about how an animal cell stores instructions, releases energy and builds proteins.',
    cards: [
      { prompt: 'Where is most DNA stored in an animal cell?', answer: 'Nucleus', clue: 'Stores most DNA',
        detail: 'The nucleus contains the chromosomes that hold most of the cell’s DNA.' },
      { prompt: 'Which organelle produces most ATP during aerobic respiration?', answer: 'Mitochondrion', clue: 'Produces ATP',
        detail: 'Mitochondria use energy from nutrients to make ATP.' },
      { prompt: 'Which structure assembles proteins?', answer: 'Ribosome', clue: 'Builds proteins',
        detail: 'Ribosomes read messenger RNA and join amino acids together.' },
    ],
  },
  {
    title: 'Plant parts', folder: 1, tone: 'clay',
    note: 'Trace the route of water from the soil to the parts of a plant that capture sunlight.',
    cards: [
      { prompt: 'Which part takes up water from the soil?', answer: 'Root', clue: 'Absorbs water',
        detail: 'Root hairs give the plant more surface area to absorb water and minerals.' },
      { prompt: 'Which part holds up leaves and carries water to them?', answer: 'Stem', clue: 'Supports leaves',
        detail: 'The stem contains tubes that transport water from the roots.' },
      { prompt: 'Where does most photosynthesis happen in a typical tree?', answer: 'Leaf', clue: 'Captures sunlight',
        detail: 'Leaves contain chloroplasts that capture light energy to make sugars.' },
    ],
  },
] as const

export type Sample = typeof samples[number]
export const activities = [
  { key: 'flashcards', name: 'Flashcards' },
  { key: 'quiz', name: 'Quiz' },
  { key: 'matching', name: 'Matching' },
] as const
export type Activity = typeof activities[number]['key']
export type Item = { book: Sample; index: number }
export type Response = Item & { activity: Activity; choice: string; correct: boolean | null }
export type Round = {
  index: number
  flipped?: boolean
  response?: Response
  term?: number
  solved: number[]
}
export const freshRound: Round = { index: 0, solved: [] }
export const sameItem = (a: Item, b: Item) => a.book === b.book && a.index === b.index
export const needsPractice = (answer: Response) => answer.correct === false || answer.choice === 'Again'
