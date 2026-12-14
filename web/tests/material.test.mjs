import test from 'node:test'
import assert from 'node:assert/strict'
import { blank, copyMaterial, newQuestion, saveSnapshot, validate } from '../src/library/material.ts'

const examples = {
  study_note:{answer:'Study note text'},flashcard:{answer:'Cell'},identification:{answer:'ATP'},true_false:{answer:false},
  multiple_choice:{answer:'A',properties:{options:['A','B']}},
  multiple_select:{answer:['A','B'],properties:{options:['A','B','C']}},
  fill_in_the_blanks:{prompt:'A ___ is alive.',answer:['cell']},
  matching:{answer:[{term:'Cell',definition:'Unit'},{term:'ATP',definition:'Energy'}]},
  sequencing:{answer:['First','Second']},enumeration:{answer:['One','Two']},
  image_identification:{answer:'Cell membrane',properties:{image_url:'https://example.invalid/cell.png'}},
}
for(const [format,fields] of Object.entries(examples)){
  test(format+' validates required material',()=>{
    const q=newQuestion(format,null)
    assert.ok(validate(q))
    assert.equal(validate({...q,prompt:'Prompt',...fields}),'')
  })
}
test('invalid choice, blanks and matching pairs require correction',()=>{
  const q={...newQuestion('multiple_choice',null),prompt:'Pick one',properties:{options:['A','A']},answer:'B'}
  assert.ok(validate(q))
  assert.ok(validate({...q,format:'fill_in_the_blanks',answer:['A']}))
  assert.ok(validate({...q,format:'matching',answer:[{term:'A',definition:''}]}))
})
test('copy remaps section membership, drops bookmarks and leaves the original intact',()=>{
  const material={...blank(null),title:'Plants',sections:[{id:'s',title:'Roots'}],questions:[{...newQuestion('flashcard','s'),is_bookmarked:true}]}
  const copy=copyMaterial(material)
  assert.notEqual(copy.sections[0].id,'s')
  assert.equal(copy.questions[0].section_id,copy.sections[0].id)
  assert.equal(copy.questions[0].is_bookmarked,false)
  assert.equal(material.questions[0].is_bookmarked,true)
})

test('partial saves retain previous answers, skip new incomplete rows and settle after acknowledgement',()=>{
  const first={...newQuestion('flashcard',null),prompt:'One',answer:'1'}
  const second={...first,id:'second',prompt:'Two',answer:'2'}
  const baseline={...blank(null),title:'Numbers',questions:[first,second]}
  const draft={...baseline,questions:[{...first,answer:''},newQuestion('flashcard',null),{...second,prompt:'Two?'}]}
  const snapshot=saveSnapshot(draft,baseline)
  assert.deepEqual(snapshot.questions,[first,draft.questions[2]])
  assert.equal(draft.questions[0].answer,'')
  assert.equal(saveSnapshot(draft,snapshot),null)
  const complete={...draft,questions:[{...first,answer:'One'},draft.questions[2]]}
  assert.equal(saveSnapshot(complete,snapshot),complete)
})

test('a missing title or new unnamed section cannot orphan questions or prevent unrelated saves',()=>{
  const section={id:'old',title:'Old'}
  const q={...newQuestion('flashcard','old'),prompt:'One',answer:'1'}
  const baseline={...blank(null),title:'Numbers',sections:[section],questions:[q]}
  const draft={...baseline,title:' ',sections:[{...section,title:''},{id:'new',title:''}],
    questions:[{...q,section_id:'new'},{...q,id:'other',section_id:'new'}]}
  assert.equal(saveSnapshot(draft,baseline),null)
  const edited={...draft,description:'New description'}
  const snapshot=saveSnapshot(edited,baseline)
  assert.deepEqual(snapshot,{...baseline,description:'New description'})
  assert.equal(saveSnapshot(edited,snapshot),null)
})

test('deleting a section preserves an unfinished question without resurrecting deleted questions',()=>{
  const q={...newQuestion('flashcard','topic'),prompt:'One',answer:'1'}
  const baseline={...blank(null),title:'Numbers',sections:[{id:'topic',title:'Topic'}],questions:[q,{...q,id:'deleted'}]}
  const draft={...baseline,sections:[],questions:[{...q,section_id:null,prompt:''}]}
  const snapshot=saveSnapshot(draft,baseline)
  assert.deepEqual(snapshot.questions,[{...q,section_id:null}])
  assert.equal(saveSnapshot(draft,snapshot),null)
})
