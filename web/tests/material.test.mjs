import test from 'node:test'
import assert from 'node:assert/strict'
import { blank, copyMaterial, newQuestion, validate } from '../src/library/material.ts'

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
