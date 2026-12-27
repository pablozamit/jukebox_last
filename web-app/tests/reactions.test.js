import test from 'node:test'
import assert from 'node:assert/strict'
import {react} from '../../shared/reactions.cjs'
import {leaderboard,tvReactions} from '../../shared/reactions.mjs'
import {calendar} from '../../shared/night.mjs'

const at=Date.parse('2026-12-26T23:59:00+01:00')
const song={songId:'track',title:'Artist - Title',startedAt:at,lastActive:at,totalTime:240}
const room='/liveReactions/catrina'
function harness(){
  const store=new Map([['/state/nowPlaying',{fields:song,updateTime:1}]])
  let revision=1
  const get=path=>store.get(path)?.fields
  const firestore=async (path,j,method,body)=>{
    if(method!=='POST')return store.get(path)
    assert.equal(path,':commit')
    assert.equal(body.writes.length,2)
    for(const {update,currentDocument} of body.writes){
      const current=store.get(update.name)
      if(current?currentDocument.updateTime!==current.updateTime:currentDocument.exists!==false){
        throw Object.assign(Error('conflict'),{conflict:true})
      }
    }
    for(const {update} of body.writes){
      assert.ok(update.name.startsWith(room))
      store.set(update.name,{...update,updateTime:++revision})
    }
  }
  const send=(uid,kind,delay=0,extra={})=>react({firestore,fields:x=>x||{},pack:x=>x,prefix:'',uid,
    at:at+delay,night:calendar(at+delay).night,body:{kind,songId:song.songId,startedAt:at,...extra}})
  return {get,send}
}
test('a guest can switch emoji but cannot multiply the score',async()=>{
  const {get,send}=harness()
  await send('guest1','rock',0,{title:'fake',uid:'fake',count:999})
  const old=get(room)
  assert.deepEqual(await send('guest1','rock',5),{kind:'rock'})
  assert.equal((await send('guest1','love',15)).status,429)
  assert.equal(old,get(room))
  await send('guest1','love',4000)
  const [row]=leaderboard(get(room),calendar(at).night)
  assert.equal(row.title,song.title)
  assert.deepEqual(row.counts,{rock:0,love:1})
  assert.equal(row.total,1)
  assert.equal(JSON.stringify(get(room)).includes('guest1'),false)
  assert.equal(JSON.parse(get(room).events).at(-1).first,false)
})
test('concurrent guests and duplicate requests keep a single count per listener',async()=>{
  const {get,send}=harness()
  await Promise.all(['a','b','b','c'].map(uid=>send(uid,'cheers')))
  const {counts,hits}=tvReactions(get(room),song,at+80000)
  assert.equal(counts.cheers,3)
  assert.equal(hits[0].total,3)
  assert.equal(JSON.parse(get(room).events).length,3)
  assert.equal(tvReactions(get(room),{songId:'different'},at).counts,undefined)
  assert.deepEqual(tvReactions(get(room),song,calendar(at).close).hits,[])
})
test('invalid emoji, changed playback and stale bridge are rejected',async()=>{
  const {get,send}=harness()
  assert.equal((await send('guest','other')).status,400)
  assert.equal((await send('guest','fire',100,{songId:'old'})).status,409)
  assert.equal((await send('guest','fire',100,{startedAt:at-300000})).status,409)
  assert.equal((await send('guest','fire',121000)).status,409)
  assert.equal(get(room),undefined)
})
test('ties share a rank and all four emoji count equally',()=>{
  const board=JSON.stringify([{counts:{love:1}},{counts:{rock:1,fire:1}},{counts:{cheers:2}}])
  assert.deepEqual(leaderboard({board,night:'today'},'today').map(x=>x.rank),[1,1,3])
})
