import { useRef, useState } from 'react'

type Pair={term:string;definition:string}

// The two grids share the same height. Lines use fractional row centers, even for
// repeated definitions or wrapped labels. They describe choices, never correctness.
export function MatchBoard({rows,definitions,change}:{
  rows:Pair[]; definitions:string[]; change:(value:Pair[])=>void
}){
  const [active,pick]=useState(0)
  const board=useRef<HTMLDivElement>(null)
  function connect(definition:string){
    const updated=rows.map((pair,i)=>i===active?{...pair,definition}:pair)
    change(updated)
    const next=updated.findIndex(pair=>!pair.definition)
    if(next!==-1){
      pick(next)
      board.current?.querySelectorAll<HTMLButtonElement>('.match-terms button')[next]?.focus({preventScroll:true})
    }else document.getElementById('study-submit')?.focus()
  }
  return <>
    <p className="pair-instruction" aria-live="polite">Choose a match for <strong>{rows[active].term}</strong></p>
    <div className="match-board" ref={board}>
      <div className="match-terms">{rows.map(({term,definition},i)=>
        <button type="button" key={i} aria-pressed={i===active} data-linked={!!definition} onClick={()=>{
          pick(i)
          board.current?.querySelector<HTMLButtonElement>('.match-definitions button')?.focus({preventScroll:true})
        }}>{term}<span className="sr-only">{definition?' matched to '+definition:' unmatched'}</span></button>)}</div>
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
        {rows.map(({definition},i)=>{
          const j=definitions.indexOf(definition)
          if(j<0)return null
          const y=100*(i+.5)/rows.length, end=100*(j+.5)/definitions.length
          return <path key={i+'-'+j} d={'M0 '+y+' C45 '+y+' 55 '+end+' 100 '+end}
            pathLength="1" vectorEffect="non-scaling-stroke" strokeWidth={i===active?3:2}/>
        })}
      </svg>
      <div className="match-definitions">{definitions.map(value=>
        <button type="button" key={value} aria-pressed={rows[active].definition===value}
          data-linked={rows.some(row=>row.definition===value)} onClick={()=>connect(value)}>{value}</button>)}</div>
    </div>
  </>
}
