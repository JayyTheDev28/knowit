import { Button } from '../components/ui/Button'
import { Input, Select, Textarea, Checkbox } from '../components/ui/Fields'
import { entryLabel, strings, pairs, type Question } from './material'

export function QuestionFields({q,change}:{q:Question;change:(q:Question)=>void}) {
  const patch=(update:Partial<Question>)=>change({...q,...update})
  const props=(update:Partial<Question['properties']>)=>patch({properties:{...q.properties,...update}})
  const options=strings(q.properties.options)
  const matches=pairs(q.answer)
  return <div className="editor-fields entry-paper" data-format={q.properties.kind==='study_note'?'note':q.format} data-note={q.properties.kind==='study_note'}>
    <Textarea name="prompt" label={q.properties.kind==='study_note'?'Note title':q.format==='flashcard'?'Front of card':'Prompt'} value={q.prompt} onChange={e=>patch({prompt:e.target.value})} hint={q.format==='fill_in_the_blanks'?'Mark each blank with three underscores (___).':undefined}/>
    {q.format==='image_identification' && <Input name="image" label="Image URL" type="url" value={String(q.properties.image_url ?? '')} onChange={e=>props({image_url:e.target.value})}/>}
    {q.format==='true_false' ? <Select name="answer" label="Correct answer" value={String(q.answer)} onChange={e=>patch({answer:e.target.value==='true'})}><option value="true">True</option><option value="false">False</option></Select>
    : q.format==='multiple_choice' || q.format==='multiple_select' ? <>
      <fieldset className="option-editor"><legend>{q.format==='multiple_choice'?'Mark one correct answer':'Mark all correct answers'}</legend>
        {options.map((value,i)=>{
          const multiple=q.format==='multiple_select'
          const correct=multiple?strings(q.answer).includes(value):q.answer===value
          function replaceOption(next:string|null){
            const updated=options.map((v,k)=>k===i?next:v).filter((v):v is string=>v!==null)
            const answer=!value || !correct?q.answer:multiple
              ?strings(q.answer).flatMap(a=>a!==value?[a]:next?[next]:[]):next??''
            patch({answer,properties:{...q.properties,options:updated}})
          }
          return <div className="editable-choice" key={i}>
            <input type={multiple?'checkbox':'radio'} aria-label={'Mark choice '+(i+1)+' correct'}
              name="correct-choice" disabled={!value.trim()} checked={!!value && correct}
              onChange={e=>patch({answer:multiple?(e.target.checked?[...strings(q.answer),value]:strings(q.answer).filter(a=>a!==value)):value})}/>
            <input name={'choice-'+i} className="control" aria-label={'Choice '+(i+1)} placeholder={'Choice '+(i+1)} value={value} onChange={e=>replaceOption(e.target.value)}/>
            <Button variant="ghost" disabled={options.length<=2} aria-label={'Remove choice '+(i+1)} onClick={()=>replaceOption(null)}>×</Button>
          </div>
        })}
        <Button name="add-choice" variant="ghost" onClick={()=>props({options:[...options,'']})}>Add choice</Button>
      </fieldset>
    </> : q.format==='matching'? <fieldset className="editor-fields edit-pairs"><legend>Matching pairs</legend>
      {matches.map((row,i)=><div className="pair-row" key={i}>{(['term','definition'] as const).map(field=><Input key={field} name={field+'-'+i} label={field==='term'?'Term '+(i+1):'Definition '+(i+1)} value={row[field]}
        onChange={e=>patch({answer:matches.map((r,j)=>j===i?{...r,[field]:e.target.value}:r)})}/>)}<Button variant="ghost" onClick={()=>patch({answer:matches.filter((_,j)=>j!==i)})}>Remove pair</Button></div>)}
      <Button name="add-pair" variant="secondary" onClick={()=>patch({answer:[...matches,{term:'',definition:''}]})}>Add pair</Button></fieldset>
    : ['enumeration','sequencing','fill_in_the_blanks'].includes(q.format)? <Textarea name="answer" label={q.format==='sequencing'?'Steps in order':q.format==='enumeration'?'Expected items':'Answers in blank order'} hint="One per line." value={strings(q.answer).join('\n')} onChange={e=>patch({answer:e.target.value.split('\n')})}/>
    : <Textarea name="answer" label={q.properties.kind==='study_note'?'Note body':q.format==='flashcard'?'Back of card':'Answer'} value={typeof q.answer==='string'?q.answer:''} onChange={e=>patch({answer:e.target.value})}/>}
    {q.format==='identification' && <details><summary>Accepted alternatives</summary><Textarea label="Alternate answers" hint="One per line." value={strings(q.properties.alternate_answers).join('\n')} onChange={e=>props({alternate_answers:e.target.value.split('\n')})}/></details>}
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
  return <article className="material-preview" data-note={q.properties.kind==='study_note'}><small>{entryLabel(q)}</small><h3>{q.prompt || 'Untitled question'}</h3>
    {q.format==='image_identification' && String(q.properties.image_url).startsWith('https://') && <a href={String(q.properties.image_url)} target="_blank" rel="noreferrer">Open reference image</a>}
    {!!options.length && <ul>{options.map((v,i)=><li key={i}>{v}</li>)}</ul>}
    {q.hint && <p>Hint · {q.hint}</p>}{q.properties.kind==='study_note'?<p>{String(q.answer)}</p>:<details><summary>Show answer</summary>{answer.map((v,i)=><p key={i}>{v}</p>)}{q.explanation && <p>{q.explanation}</p>}</details>}
    {q.properties.notes && <p>{String(q.properties.notes)}</p>}</article>
}
