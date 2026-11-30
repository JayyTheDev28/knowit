import { Button } from '../components/ui/Button'
import { Input, Select, Textarea, Checkbox } from '../components/ui/Fields'
import { entryLabel, strings, pairs, type Question } from './material'

export function QuestionFields({q,change}:{q:Question;change:(q:Question)=>void}) {
  const patch=(update:Partial<Question>)=>change({...q,...update})
  const props=(update:Partial<Question['properties']>)=>patch({properties:{...q.properties,...update}})
  const options=strings(q.properties.options)
  const matches=pairs(q.answer)
  return <div className="editor-fields">
    <Textarea label={q.properties.kind==='study_note'?'Note title':q.format==='flashcard'?'Front of card':'Prompt'} value={q.prompt} onChange={e=>patch({prompt:e.target.value})} hint={q.format==='fill_in_the_blanks'?'Mark each blank with three underscores (___).':undefined}/>
    {q.format==='image_identification' && <Input label="Image URL" type="url" value={String(q.properties.image_url ?? '')} onChange={e=>props({image_url:e.target.value})}/>}
    {q.format==='true_false' ? <Select label="Correct answer" value={String(q.answer)} onChange={e=>patch({answer:e.target.value==='true'})}><option value="true">True</option><option value="false">False</option></Select>
    : q.format==='multiple_choice' || q.format==='multiple_select' ? <>
      <Textarea label="Answer choices" hint="One choice per line." value={options.join('\n')} onChange={e=>props({options:e.target.value.split('\n')})}/>
      {q.format==='multiple_choice'?<Select label="Correct choice" value={typeof q.answer==='string'?q.answer:''} onChange={e=>patch({answer:e.target.value})}>
        <option value="">Choose an answer</option>{options.map((v,i)=>v && <option key={i}>{v}</option>)}</Select>:
        <fieldset><legend>Correct choices</legend>{options.map((v,i)=>v && <Checkbox key={i} label={v} checked={strings(q.answer).includes(v)} onChange={e=>patch({answer:e.target.checked?[...strings(q.answer),v]:strings(q.answer).filter(a=>a!==v)})}/>)}</fieldset>}
    </> : q.format==='matching'? <fieldset className="editor-fields"><legend>Matching pairs</legend>
      {matches.map((row,i)=><div className="pair-row" key={i}>{(['term','definition'] as const).map(field=><Input key={field} label={field==='term'?'Term '+(i+1):'Definition '+(i+1)} value={row[field]}
        onChange={e=>patch({answer:matches.map((r,j)=>j===i?{...r,[field]:e.target.value}:r)})}/>)}<Button variant="ghost" onClick={()=>patch({answer:matches.filter((_,j)=>j!==i)})}>Remove pair</Button></div>)}
      <Button variant="secondary" onClick={()=>patch({answer:[...matches,{term:'',definition:''}]})}>Add pair</Button></fieldset>
    : ['enumeration','sequencing','fill_in_the_blanks'].includes(q.format)? <Textarea label={q.format==='sequencing'?'Steps in order':q.format==='enumeration'?'Expected items':'Answers in blank order'} hint="One per line." value={strings(q.answer).join('\n')} onChange={e=>patch({answer:e.target.value.split('\n')})}/>
    : <Textarea label={q.properties.kind==='study_note'?'Note body':q.format==='flashcard'?'Back of card':'Answer'} value={typeof q.answer==='string'?q.answer:''} onChange={e=>patch({answer:e.target.value})}/>}
    {q.format==='identification' && <Textarea label="Alternate answers" hint="One per line." value={strings(q.properties.alternate_answers).join('\n')} onChange={e=>props({alternate_answers:e.target.value.split('\n')})}/>}
    <details><summary>Hints, explanations and notes</summary><div className="editor-fields">
      <Input label="Hint" value={q.hint} onChange={e=>patch({hint:e.target.value})}/>
      <Textarea label="Explanation" value={q.explanation} onChange={e=>patch({explanation:e.target.value})}/>
      <Textarea label="Study notes" value={String(q.properties.notes ?? '')} onChange={e=>props({notes:e.target.value})}/>
    </div></details>
    <Checkbox label="Bookmark this question" checked={q.is_bookmarked} onChange={e=>patch({is_bookmarked:e.target.checked})}/>
  </div>
}

export function QuestionPreview({q}:{q:Question}) {
  const options=strings(q.properties.options)
  const answer=q.format==='matching'?pairs(q.answer).map(p=>p.term+' — '+p.definition):Array.isArray(q.answer)?strings(q.answer):[String(q.answer ?? '')]
  return <article className="material-preview"><small>{entryLabel(q)}</small><h3>{q.prompt || 'Untitled question'}</h3>
    {q.format==='image_identification' && String(q.properties.image_url).startsWith('https://') && <a href={String(q.properties.image_url)} target="_blank" rel="noreferrer">Open reference image</a>}
    {!!options.length && <ul>{options.map((v,i)=><li key={i}>{v}</li>)}</ul>}
    {q.hint && <p>Hint · {q.hint}</p>}{q.properties.kind==='study_note'?<p>{String(q.answer)}</p>:<details><summary>Show answer</summary>{answer.map((v,i)=><p key={i}>{v}</p>)}{q.explanation && <p>{q.explanation}</p>}</details>}
    {q.properties.notes && <p>{String(q.properties.notes)}</p>}</article>
}
