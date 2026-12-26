import {test} from 'node:test'
import assert from 'node:assert/strict'
import slot from '../../shared/birthdaySlot.cjs'
import {music,rate} from '../brindis-6d3f/bells.mjs'
import {duration} from '../brindis-6d3f/show.mjs'

test('One Saturday slot for the TV after both game events. No changes to the game clock.',()=>{
  const at=Date.parse('2026-12-26T22:59:00Z')
  const agent='Python-urllib/3.12'
  const testAt=(time,ua)=>slot.tvSlot(time,1798321888220,1798318860000,ua)
  assert.equal(testAt(at-24000,agent),at)
  assert.equal(testAt(at-600000,agent),at)
  for(const other of ['Mozilla/5.0',null,'','Googlebot','python-requests/2.1']){
    assert.equal(testAt(at,other),null)
  }
  for(const time of [at-86400000,at-3600000,at+45000,at+86400000])assert.equal(testAt(time,agent),null)
  assert.equal(slot.tvSlot(at-1000,at-1600,at-300000,agent),null)
  assert.equal(slot.tvSlot(at-1000,at-600000,at+1000,agent),null)
})
test('The local audio and the TV animation have the same duration',()=>{
  const samples=music()
  assert.equal(duration,25)
  assert.equal(samples.length,duration*rate)
  assert.ok(samples.some(x=>x>.25))
  assert.ok(samples.every(x=>Math.abs(x)<1))
})
