import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {rig,dancePose,rest,crown} from '../estudio/djDance.js'
import {playedRequest} from '../estudio/requestStatus.mjs'
import {soloLeader,samePlay,quizAudience} from '../src/djStage.mjs'
import {questionDue} from '../../shared/tvCadence.mjs'
import quiz from '../../shared/rockQuiz.cjs'

test('Solo una primera posición positiva lleva corona',()=>{
  assert.equal(soloLeader(),null)
  assert.equal(soloLeader({a:0}),null)
  assert.equal(soloLeader({a:10,b:10,c:9}),null)
  assert.equal(soloLeader({a:10,b:10,c:20}),'c')
  assert.equal(soloLeader({a:30,b:10,c:30}),null)
})

test('El solo y la historia pertenecen a la reproducción de esa sesión',()=>{
  const event={songId:'track',at:32000}
  assert.ok(samePlay(event,'track',30000))
  assert.ok(!samePlay(event,'track',10000))
  assert.ok(!samePlay(event,'other',32000))
  const state={lastRequest:{id:'s',at:500},now:590,nowPlaying:{sessionStart:200}}
  assert.equal(playedRequest(state).id,'s')
  state.nowPlaying.sessionStart=510
  assert.equal(playedRequest(state),null)
  assert.equal(playedRequest({}),null)
})

test('El avatar mueve cuatro articulaciones y puede volver a caminar',()=>{
  const model=new T.Group()
  for(const s of [-1,1])for(const [x,y] of [[.23,.42],[.1,.2]]){
    const piece=new T.Mesh()
    piece.position.set(x*s,y,0)
    model.add(piece)
  }
  const pivots=rig(model)
  assert.equal(pivots.length,4)
  assert.ok(pivots.every(j=>j.pivot.children.length))
  dancePose(model,pivots,.23)
  assert.ok(pivots.every(j=>j.pivot.rotation.z))
  rest(model,pivots)
  assert.equal(model.position.length(),0)
  assert.ok(pivots.every(j=>j.pivot.rotation.z===0))
  assert.ok(crown().position.y>1.45)
})

test('Se cuentan presencias vigentes una sola vez. La barra fija el máximo',()=>{
  const now=10000000
  assert.equal(quizAudience([{id:'a',seen:now-75000},{id:'b',seen:now-100}],
    [{id:'c',expiresAt:now},{id:'d',expiresAt:now+1},{id:'d',expiresAt:now+1}],now),2)
  assert.ok(!questionDue({quiz:4},null,now,0))
  for(const audience of [1,2,3]){
    assert.ok(!questionDue({quiz:4},{started:now-3599999},now,audience))
    assert.ok(questionDue({quiz:4},{started:now-3600000},now,audience))
  }
  assert.ok(questionDue({quiz:4},{started:now-900000},now,4))
  assert.ok(!questionDue({quiz:1},{started:now-900000},now,10))
  assert.ok(!questionDue({quiz:0},null,now,10))
})

test('Dos preguntas vacías pausan 45 minutos sin exponer el contador privado',()=>{
  const r={players:'[]',ends:9000000,started:8925000}
  quiz.resolveRound(r,0,v=>v)
  assert.equal(r.emptyRounds,1)
  quiz.resolveRound(r,0,v=>v)
  assert.ok(!questionDue({quiz:4},r,r.ends+2700000-1,4))
  assert.ok(questionDue({quiz:4},r,r.ends+2700000,4))
  assert.equal(quiz.visible(r).pauseUntil,undefined)
})

test('La API comprueba la audiencia antes de abrir y no escribe para una sala vacía',async()=>{
  let members=[],writes=0
  const at=Date.now()
  const firestore=async (path,j,method,body)=>{
    if(path.endsWith(':runQuery'))return body.structuredQuery.from[0].collectionId==='presence'?members:[]
    if(path.endsWith(':commit')){writes++;return {}}
    if(path.includes('nowPlaying'))return {fields:{songId:'s',lastActive:at,startedAt:at}}
    return null
  }
  const open=()=>quiz.quiz({firestore,fields:x=>x||{},pack:x=>x,c:{night:'n',close:at+7200000},body:{action:'quiz-open',track:at}})
  assert.equal((await open()).status,'waiting')
  assert.equal(writes,0)
  members=[{document:{fields:{expiresAt:{timestampValue:new Date(at+60000).toISOString()}}}}]
  assert.equal((await open()).status,'opened')
  assert.equal(writes,1)
})
