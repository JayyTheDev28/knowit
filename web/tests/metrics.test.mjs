import test from 'node:test'
import assert from 'node:assert/strict'
import {shift,blankDay,accuracy,sumDays,consistency,buckets,compare,elapsed} from '../src/insights/metrics.ts'
import {earnedFirst} from '../src/insights/catalog.ts'

const today='2026-01-04'
const rows=[-5,-4,-2,-1].map(n=>({...blankDay(shift(today,n)),attempts:5,correct:2,wrong:1,easy:2}))
test('ratings and empty ranges never inflate graded accuracy',()=>{
  assert.equal(accuracy(sumDays(rows)),67)
  assert.equal(accuracy({...blankDay(today),attempts:10,good:10}),null)
  assert.equal(accuracy(sumDays([])),null)
  assert.equal(elapsed(3700),'1h 1m')
})
test('streaks bridge the year and allow the current UTC day to be incomplete',()=>{
  assert.deepEqual(consistency(rows,today),{current:2,longest:2,week:4,days:4})
  assert.equal(consistency(rows,shift(today,1)).current,0)
  assert.equal(consistency([...rows,rows[0],blankDay(today)],today).days,4)
  assert.equal(consistency([],today).current,0)
})
test('partial calendar weeks, empty days and leap dates',()=>{
  assert.equal(shift('2024-02-28',1),'2024-02-29')
  assert.equal(buckets(rows,shift(today,-5),today,false).length,6)
  assert.deepEqual(buckets(rows,shift(today,-7),today,true).map(d=>d.attempts),[0,20])
})
test('comparison totals are weighted and keep same-name sections distinct',()=>{
  const topics=[{subject:'A',book:'1',title:'A',section_id:'a',correct:2,wrong:0,attempts:2},
    {subject:'A',book:'2',title:'A',section_id:'a',correct:1,wrong:7,attempts:8}]
  assert.equal(accuracy(compare(topics,'Subject')[0]),30)
  assert.equal(compare(topics,'Section').length,2)
  assert.equal(compare(topics,'Reviewer').length,2)
})
test('recent collection omits locked items and orders by actual award date',()=>{
  assert.deepEqual(earnedFirst([{code:'guide',earned:null},{code:'session',earned:'2026-02-02'},
    {code:'practice',earned:'2026-04-04'}]).map(a=>a.code),['practice','session'])
})
