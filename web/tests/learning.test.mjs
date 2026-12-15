import test from 'node:test'
import assert from 'node:assert/strict'
import { midnight, schedule, selectCards, dueCount } from '../src/study/learning.ts'

const day=new Date(2026,2,8,14)
const row=(id,offset,difficulty=0,section_id=null)=>({
  id,reviewer_id:'book',position:0,section_id,difficulty,
  next_review_at:offset===null?null:midnight(day,offset).toISOString(),
})
test('local midnight through next midnight, including the DST boundary',()=>{
  const last=new Date(+midnight(day,1)-1).toISOString()
  const {cards,upcoming}=schedule([row('tomorrow',1),row('today',0),row('late',-1),
    {...row('night',0),next_review_at:last},row('next week',7),row('later',8)],day)
  assert.equal(dueCount(cards),3)
  assert.deepEqual(selectCards(cards,'today').map(c=>c.id),['today','night'])
  assert.deepEqual(upcoming.map(d=>d.count),[1,0,0,0,0,0,1])
  assert.equal(selectCards(schedule(cards,midnight(day,1)).cards,'overdue').length,3)
})
test('recommendations prioritize overdue and difficult reviews then new material without duplicates',()=>{
  const {cards}=schedule([row('new',null),row('later',4,4),row('today',0),
    row('weak',0,3,'section'),row('late',-1),row('weak',0,3,'section')],day)
  const ids=(...args)=>selectCards(cards,...args).map(c=>c.id)
  assert.deepEqual(ids('recommended'),['late','weak','today','new'])
  assert.deepEqual(ids('recommended','all',2),['late','weak'])
  assert.deepEqual(ids('difficult'),['weak','later'])
  assert.deepEqual(ids('fresh','none'),['new'])
  assert.deepEqual(ids('recommended','section'),['weak'])
  assert.deepEqual(selectCards([],'recommended'),[])
})
