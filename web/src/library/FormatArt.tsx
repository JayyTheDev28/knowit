import { ModeArt } from '../study/ModeArt'
import type { EntryFormat } from './material'

const marks={
  true_false:<><circle cx="42" cy="42" r="15" fill="#85debd"/><circle cx="86" cy="42" r="15" fill="#ffbc9d"/><path d="m35 42 5 5 9-10m31-1 12 12m0-12-12 12"/></>,
  fill_in_the_blanks:<><path d="M29 31h24m33 0h12M29 52h40m24 0h6"/><path stroke="#9870da" strokeWidth="6" d="M59 32h20m-3 20h11"/></>,
  multiple_select:<>{[27,42,57].map(y=><g key={y}><rect x="31" y={y-5} width="10" height="10" rx="2" fill={y===42?'white':'#85debd'}/><path d={'M49 '+y+'h45'}/></g>)}</>,
  enumeration:<>{[27,42,57].map(y=><g key={y}><circle cx="34" cy={y} r="4" fill="#c2a4ff"/><path d={'M46 '+y+'h'+(y===57?27:49)}/></g>)}</>,
  sequencing:<>{[0,1,2].map(i=><g key={i}><rect x={26+i*26} y={22+i*7} width="22" height="25" rx="4" fill={['#ffa989','#c2a4ff','#85debd'][i]}/><text x={37+i*26} y={40+i*7} textAnchor="middle" stroke="none" fill="#403159" fontSize="16">{i+1}</text></g>)}</>,
  image_identification:<><circle cx="85" cy="28" r="9" fill="#ffca8d"/><path d="M26 58 50 25 68 47 78 37 102 58Z" fill="#a2dfca"/></>,
  study_note:<><path d="M38 17v50" stroke="#ed9673"/><path d="M47 29h48M47 41h48M47 53h28"/><path d="m80 60 3-9 24-24 6 6-24 24Z" fill="#ffcb8b"/></>,
}

export function FormatArt({format}:{format:EntryFormat}){
  if(format==='flashcard')return <ModeArt mode="flashcards"/>
  if(format==='matching')return <ModeArt mode="matching"/>
  if(format==='multiple_choice')return <ModeArt mode="quiz"/>
  if(format==='identification')return <ModeArt mode="active_recall"/>
  return <svg className="mode-art" viewBox="0 0 128 84" aria-hidden="true" width="72" height="48"
    fill="none" stroke="#403159" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="21" y="16" width="90" height="58" rx="7" fill="#bfa6ff" transform="rotate(5 64 42)"/>
    <rect x="19" y="12" width="90" height="58" rx="7" fill="#fffaf0"/>
    {marks[format]}
  </svg>
}
