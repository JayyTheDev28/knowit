import type { Mode } from './session'

const paper='#fffaf0', ink='#403159', lilac='#bfa6ff', mint='#80dfbf', apricot='#ffb389'
const check=<path d="m0 5 5 5 10-11" strokeWidth="4" fill="none"/>
const card=<rect x="-32" y="-23" width="64" height="46" rx="6"/>
const question=<path d="M-8-6a8 7 0 1 1 12 6q-4 1-4 6M0 13v.5" fill="none" strokeWidth="5"/>
const drawings:Record<Mode,React.ReactNode>={
  smart_learn:<g transform="translate(64 42) rotate(-7)">
    <rect x="-33" y="-29" width="66" height="58" rx="8" fill={lilac}/>
    <path d="M-33-10h66M-18-34v11M18-34v11" strokeWidth="5"/>
    <circle cy="9" r="15" fill={mint}/><g transform="translate(-7 9)">{check}</g>
  </g>,
  flashcards:<>
    <g fill={lilac} transform="translate(54 37) rotate(-14)">{card}</g>
    <g fill={apricot} transform="translate(66 42) rotate(-4)">{card}</g>
    <g transform="translate(77 50) rotate(8)"><g className="demo-flip">{card}{question}</g>
      <g className="demo-back" fill={mint}>{card}<g transform="translate(-11 -6) scale(1.5)">{check}</g></g>
    </g>
  </>,
  quiz:<g transform="rotate(-5 64 42)">
    <rect x="23" y="11" width="82" height="64" rx="7" fill={lilac}/>
    <rect x="20" y="7" width="82" height="64" rx="7"/>
    <path d="M32 19h47" strokeWidth="4"/>
    {[31,46,60].map(y=><g key={y}><circle cx="34" cy={y} r="4"/><path d={'M46 '+y+'h32'}/></g>)}
    <g className="demo-select"><rect x="26" y="38" width="70" height="16" rx="7" fill={mint}/><circle cx="34" cy="46" r="3" fill={ink}/><path d="M46 46h30"/></g>
    <path className="demo-pointer" d="M81 47l6 23 5-9 11 12 5-5-11-11 11-3Z" fill={apricot}/>
  </g>,
  matching:<>
    <path className="demo-pair" pathLength="1" d="M41 24C68 24 59 60 87 60" fill="none" stroke="#9871eb" strokeWidth="5"/>
    <path className="demo-pair second" pathLength="1" d="M41 60C68 60 59 24 87 24" fill="none" stroke="#37ad8b" strokeWidth="5"/>
    {[10,86].map(x=>[11,47].map(y=>{
      const same=(x===10)===(y===11)
      return <g key={x+'-'+y} transform={'translate('+x+' '+y+')'}>
        <rect width="32" height="26" rx="6" fill={same?lilac:mint}/>
        {same?<circle cx="16" cy="13" r="6"/>:<path d="m16 6 7 13H9Z"/>}
      </g>
    }))}
  </>,
  active_recall:<>
    <path d="M12 16q0-7 7-7h55q7 0 7 7v24q0 7-7 7H40L23 60V47h-4q-7 0-7-7Z" fill={apricot}/>
    <g transform="translate(44 27) scale(.8)">{question}</g>
    <g className="demo-reveal"><path d="M52 39q0-6 6-6h51q7 0 7 6v22q0 6-7 6h-6v11L87 67H58q-6 0-6-6Z"/>
      <path d="M65 46h37M65 55h24" strokeWidth="4" stroke="#6748a4"/></g>
  </>,
  exam_simulation:<g transform="rotate(7 64 42)">
    <rect x="29" y="9" width="63" height="70" rx="5" fill={lilac}/>
    <rect x="35" y="14" width="51" height="58" rx="2"/><rect x="45" y="4" width="31" height="15" rx="5" fill={apricot}/>
    {[31,45,59].map(y=><g key={y}><rect x="41" y={y-4} width="8" height="8" rx="1"/><path d={'M56 '+y+'h20'}/></g>)}
    <g className="demo-stamp" transform="translate(89 56)">
      <circle r="18" fill={mint}/><g transform="translate(-7 -4)">{check}</g></g>
  </g>,
  quick_review:<>
    <g transform="translate(37 47) rotate(-22)"><g className="demo-fan" fill={apricot}><rect x="-21" y="-26" width="42" height="52" rx="5"/>{question}</g></g>
    <g transform="translate(64 35)"><rect x="-21" y="-28" width="42" height="56" rx="5" fill={lilac}/><path d="M-12-17h24m-24 9H4M-12 1H9" strokeWidth="3"/></g>
    <g transform="translate(91 48) rotate(21)"><g className="demo-fan right"><rect x="-21" y="-26" width="42" height="52" rx="5" fill={mint}/><g transform="translate(-8 -5)">{check}</g></g></g>
  </>,
  mistake_review:<><g transform="translate(65 40) rotate(8)">{card}<path d="M-10-10 10 10M10-10-10 10" stroke="#b34458" strokeWidth="6"/></g>
    <path d="M38 70A18 18 0 1 1 39 34M30 24l10 11-13 5" fill="none" strokeWidth="5"/></>,
}

export function ModeArt({mode}:{mode:Mode}){
  return <svg className="mode-art" viewBox="0 0 128 84" width="72" height="48" aria-hidden="true" stroke={ink} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" fill={paper}>
    <ellipse cx="64" cy="75" rx="46" ry="5" stroke="none" fill="#543b882b"/>
    {drawings[mode]}
  </svg>
}
