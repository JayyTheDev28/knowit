import { useId } from 'react'
import { Icon } from '../components/Icon'
import { Mascot } from '../components/Mascot'
import { designs,type Award } from './catalog'

export function Collectible({award}:{award:Award}){
  const id=useId()
  const [,,,shape,icon,tone]=designs[award.code]
  const metal='url(#'+id+')'
  return <span className="collectible" data-tone={tone} data-shape={shape} data-earned={!!award.earned} aria-hidden="true">
    <svg viewBox="0 0 140 140" strokeWidth="2" strokeLinejoin="round" stroke="#643f29" fill={metal}>
      <defs><linearGradient id={id} x1="0" y1="0" x2=".9" y2="1">
        <stop stopColor="#ffc55c"/><stop offset=".28" stopColor="#fff5b1"/><stop offset=".55" stopColor="#f8bf53"/>
        <stop offset=".76" stopColor="#e69438"/><stop offset="1" stopColor="#ffeaa3"/>
      </linearGradient></defs>
      {shape==='medal' && <>
        <path d="M26 8h32l25 50H51zM114 8H82L57 58h32z" fill="var(--binding)" stroke="var(--binding)"/>
        <path d="m38 9 20 40M100 9 80 49" stroke="var(--cloth)" strokeWidth="8"/>
        <circle cx="70" cy="50" r="10" fill="none" stroke="#d69647" strokeWidth="6"/>
        <circle cx="70" cy="91" r="40" fill="#ad6427"/>
        <circle cx="70" cy="87" r="40"/>
        <circle cx="70" cy="87" r="33" stroke="#9d592b" strokeWidth="3" strokeDasharray="2 4"/>
        <circle cx="70" cy="87" r="27" fill="#ffedac"/>
      </>}
      {shape==='ribbon' && <>
        <path d="m48 64-20 65 22-12 11 16 11-56 9 56 13-16 22 9-22-65Z" fill="var(--binding)" stroke="var(--binding)"/>
        <path d="m57 75-10 33m37-33 10 33" stroke="var(--cloth)" strokeWidth="7"/>
        <g fill="var(--cloth)" stroke="var(--binding)">
          {Array.from({length:12},(_,i)=><path key={i} transform={'rotate('+i*30+' 70 54)'} d="m58 26 2-14 10-6 11 6 2 14-13 12Z"/>)}
        </g>
        <circle cx="70" cy="54" r="33"/><circle cx="70" cy="54" r="25" fill="#ffedac"/>
      </>}
      {shape==='cup' && <>
        <path d="M39 31H13q0 45 40 45M101 31h26q0 45-40 45" stroke="#98571c" strokeWidth="11" fill="none"/>
        <path d="M39 30H13q0 45 40 45M101 30h26q0 45-40 45" stroke="#ffd784" strokeWidth="7" fill="none"/>
        <path d="M61 79h18v19l14 13H47l14-13Z"/>
        <path d="M30 20h80q-2 69-40 69T30 20Z"/><rect x="26" y="14" width="88" height="11" rx="5"/>
        <path d="M40 31q2 27 14 39" fill="none" stroke="#fff6c3" strokeWidth="5" strokeLinecap="round"/>
        <rect x="36" y="109" width="68" height="20" rx="4" fill="var(--binding)"/>
        <rect x="53" y="114" width="34" height="10" rx="2"/>
      </>}
      {shape==='book' && <g stroke="var(--binding)">
        <rect x="29" y="19" width="85" height="108" rx="8" fill="var(--binding)"/>
        <rect x="29" y="16" width="82" height="106" rx="7" fill="#fff6db"/>
        <path d="M79 105v28l9-7 9 7v-28Z" fill="#ed8c53"/>
        <rect x="27" y="11" width="87" height="101" rx="7" fill="var(--cloth)"/>
        <path d="M39 12v98" strokeWidth="9"/>
        <rect x="51" y="20" width="55" height="82" rx="3" strokeDasharray="3 3" fill="none"/>
        <path d="M59 31h39M59 92h39"/><circle cx="78" cy="61" r="23" stroke="#ac722f"/>
      </g>}
    </svg>
    {award.code==='guide'?<Mascot variant="tuxedo-winking" size="tiny"/>:<Icon name={icon} size={32}/>}
  </span>
}
