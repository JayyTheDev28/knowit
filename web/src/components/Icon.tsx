const paths = {
  home: 'M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z',
  library: 'M4 4h4v16H4z M11 4v16 M14 5l4-1 4 15-4 1z',
  study: 'm3 9 9-5 9 5-9 5z M6 11v5q6 5 12 0v-5 M21 9v7',
  planner: 'M4 6h16v15H4z M4 11h16 M8 3v5 M16 3v5 M8 15h3',
  bookmarks: 'M6 4h12v17l-6-4-6 4z',
  progress: 'M3 3v17h18 M7 15l4-5 4 2 5-7',
  achievements: 'm9 14-2 7 5-2 5 2-2-7 M18 9a6 6 0 1 1-12 0 6 6 0 1 1 12 0',
  settings: 'M3 6h8m4 0h6 M3 12h3m4 0h11 M3 18h10m4 0h4 M11 3v6 M7 9v6 M14 15v6',
  users: 'M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M3 21v-2a8 6 0 0 1 16 0v2 M17 4q5 1 3 6 M19 14q3 1 3 5',
  announcements: 'm3 10 17-6v15L3 14z M6 15l2 6h3l-2-5',
  resources: 'M4 5h16v6H4z M4 14h16v6H4z M7 8h1 M7 17h1',
  activity: 'M3 12h4l3-8 4 16 3-8h4',
  overview: 'M3 4h8v8H3z M15 4h6v5h-6z M15 13h6v7h-6z M3 16h8v4H3z',
  eye: 'M2 12q10-15 20 0-10 15-20 0z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  eyeOff: 'm3 3 18 18 M8 6q8-4 14 6l-3 4 M5 8l-3 4q6 10 15 6',
  layers: 'm3 8 9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5',
  flip: 'M4 11a8 8 0 0 1 14-5l2 2 M20 3v5h-5 M20 13a8 8 0 0 1-14 5l-2-2 M4 21v-5h5',
  book: 'M12 5q-5-3-10-1v15q5-2 10 1 5-3 10-1V4q-5-2-10 1z M12 5v15',
  orbit: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M4 17c5 4 21-8 16-10-3-2-9 1-13 4s-6 6-3 6z',
  plus: 'M12 5v14 M5 12h14',
  menu: 'M3 6h18 M3 12h18 M3 18h18',
  pause: 'M8 5v14 M16 5v14',
  play: 'm7 4 12 8-12 8z',
  email: 'M3 5h18v14H3z m0 1 9 7 9-7',
  down: 'm6 9 6 6 6-6',
  sidebar: 'M3 4h18v16H3z M9 4v16',
  shield: 'm12 3 8 3v6c0 5-5 8-8 10-3-2-8-5-8-10V6z M8 12l3 3 5-6',
  search: 'M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0 M15 15l6 6',
} as const

export type IconName = keyof typeof paths

export function Icon({ name, size = 19 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="ui-icon"><path d={paths[name]} /></svg>
}
