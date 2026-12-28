import test from 'node:test'
import assert from 'node:assert/strict'
import {bracket,record,games} from '../src/poolBracket.mjs'

test('all 128 tournament outcomes advance the correct players',()=>{
 for(let path=0;path<128;path++){
   let score='0000000'
   for(const [i,game] of games.entries()){
     const player=bracket(score)[i].players[(path>>i)&1]
     score=record(score,game,player)
     assert.equal(bracket(score)[i].winner,player)
     assert.equal(record(score,game,player),score)
   }
 }
})
test('rejects premature results and conflicts, accepts explicit safe corrections',()=>{
 assert.throws(()=>record('3000000','S1','Johnny'))
 assert.throws(()=>record('3000000','B','Eric'))
 assert.throws(()=>record('3000000','A','Alvaro'))
 assert.throws(()=>record('3400300','A','Alvaro',true))
 assert.equal(record('3000000','A','Alvaro',true),'1000000')
 assert.throws(()=>bracket('300000x'))
})
