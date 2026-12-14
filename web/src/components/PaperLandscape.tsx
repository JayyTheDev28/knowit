/** Layered screen prints for the cloth covers and the desk window. */
export function PaperLandscape({print}:{print:string}) {
  const shore=print==='lake'
  return <svg className="paper-landscape" viewBox="0 0 320 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <circle cx={shore?93:222} cy="53" r="27" fill="#ffe2a1"/>
    <g fill="#fff9e9" opacity=".88">
      <path d="M32 46q0-8 11-8 6-16 22-5 12-2 14 8 8-1 11 5ZM173 59q2-8 12-6 12-17 25 0 10-3 13 6Z"/>
      <path d="m122 18 2 6 6 2-6 2-2 6-2-6-6-2 6-2zm152 12 1 5 5 1-5 1-1 5-1-5-5-1 5-1z"/>
      <circle cx="104" cy="43" r="2"/><circle cx="247" cy="17" r="1.6"/><circle cx="155" cy="16" r="1.6"/>
    </g>
    <g fill="var(--ridge)">
      {print==='clay' ? <path d="M0 55Q85 104 140 54T320 62V120H0Z"/> :
      <path d="M0 72 58 55 90 71 150 30 218 75 265 48 320 82V120H0Z"/>}
      {print!=='clay' && <path fill="#fffbef" d="m115 54 35-24 38 25-26-10 3 8-20-12-9 9 1-6Z"/>}
    </g>
    <g className="near-ridge" fill="var(--binding)">
      <path opacity=".64" d="M0 52Q40 56 107 82C185 106 215 34 320 64V120H0Z"/>
      <path d="M0 74Q65 63 103 84T197 96Q285 78 320 51V120H0Z"/>
      {print==='leaf' && [14,34,51,67,122,210,243,259,292].map((x,i)=>
        <path key={x} transform={'translate('+x+' 89) scale('+(1+i%3*.38)+')'} d="M0-32-6-19H-3L-10-9H-5L-13 3H13L5-9H10L3-19H6Z"/>)}
      {shore && <path fill="#caefff" d="M10 87H238L122 97H196L133 102H155L115 108H96l26-10H70l46-6Z"/>}
      {print==='clay' && <g fill="none" stroke="#ffdda2" strokeWidth="2"><path d="M4 85Q80 77 110 98T283 83M0 92Q60 85 105 105T297 84"/></g>}
    </g>
    <path d="M179 30q5-2 8 4 1-6 8-7m66 31q6-1 8 4 2-6 9-8" stroke="var(--binding)" fill="none" strokeWidth="2" strokeLinecap="round"/>
  </svg>
}
