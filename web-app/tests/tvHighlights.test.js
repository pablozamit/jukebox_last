import {visitorKey} from '../src/guestPresence.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import night from '../../api/night.js'
import {calendar} from '../../shared/night.mjs'

const pack=v=>typeof v==='string'?{stringValue:v}:typeof v==='number'?{integerValue:String(v)}:
  Array.isArray(v)?{arrayValue:{values:v.map(pack)}}:{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,a])=>[k,pack(a)]))}}
async function invoke(action,token=true){
  const res={setHeader(){},status(code){this.code=code;return this},end(){},json(body){this.body=body}}
  await night({method:'POST',body:{action},headers:token?{authorization:'Bearer demo'}:{}},res)
  return res
}
test('Anuncios de TV con adjudicación real, sin exponer los perfiles ni tocar la cola',async t=>{
  const now=Date.now()
  const run={night:calendar(now).night,started:now-60000,ends:now+3600000,mask:0,checked:now-10000,bonus:0}
  const play={attemptId:'test',filename:'rock.mp4',confirmedAt:now-2000,status:'settled',awards:{privateId:10},
    queueIdentity:{createdAt:new Date(now-30000).toISOString()},
    cohort:[{uid:'privateId',name:'DJ Sol',participation:[{type:'proposal'}]}]}
  let announcement,commits=0,presence,guest
  t.mock.method(globalThis,'fetch',async(url,params)=>{
    let response
    if(url.includes('accounts:lookup'))response={users:[{localId:'privateId'}]}
    else if(url.includes('securetoken'))response={id_token:'judge'}
    else if(url.endsWith('/rooms/catrina/presence/privateId'))return presence?Response.json(pack(presence).mapValue):new Response(null,{status:404})
    else if(url.endsWith('/users/privateId'))response={name:'profile',updateTime:'stamp',fields:pack({nightRun:run}).mapValue.fields}
    else if(url.endsWith('/rooms/catrina:runQuery')){
      const q=JSON.parse(params.body).structuredQuery
      response=guest?[{document:{name:q.where.fieldFilter.value.referenceValue,fields:{seen:{timestampValue:new Date(guest).toISOString()}}}}]:[]
    }
    else if(url.endsWith(':runQuery'))response=url.includes('/songs/')?[]:[{document:{fields:pack(play).mapValue.fields}}]
    else if(url.endsWith(':commit')){commits++;response={}}
    else if(url.endsWith('/nightEggs/tv:latest:mission')){
      if(params.method==='PATCH')announcement=JSON.parse(params.body)
      response=announcement
    }else throw Error('unexpected request')
    return Response.json(response)
  })
  assert.equal((await invoke('tv',false)).code,401)
  const check=await invoke('check')
  assert.equal(check.body.run.bonus,1)
  assert.deepEqual(Object.keys(announcement.fields).sort(),['at','bit'])
  const {body}=await invoke('tv')
  assert.deepEqual(body.award,{songId:'rock.mp4',name:'DJ Sol',at:play.confirmedAt})
  assert.equal(body.mission.bit,1)
  assert.ok(!JSON.stringify(body).includes('privateId'))
  assert.deepEqual((await invoke('stage')).body,{})
  guest=now
  const id=await visitorKey('privateId')
  assert.deepEqual((await invoke('stage')).body,{id:'guest-'+id,songId:'rock.mp4',at:play.confirmedAt})
  const guestTV=(await invoke('tv')).body
  assert.equal(guestTV.award.look.outfit.top,'tee-teal')
  assert.ok(!JSON.stringify(guestTV).includes(id))
  guest=now-80000
  assert.deepEqual((await invoke('stage')).body,{})
  presence={expiresAt:now+60000,uid:'privateId',equipped:{top:'look-daisy',accessory:'gear-roses',face:'gear-roses',
    secret:'privateId',colors:{hair:'#554433',face:'privateId'}}}
  const visible=(await invoke('tv')).body
  assert.deepEqual(visible.award.look,{until:presence.expiresAt,outfit:{top:'look-daisy',accessory:'gear-roses',colors:{hair:'#554433'}}})
  assert.ok(!JSON.stringify(visible).includes('privateId'))
  assert.deepEqual((await invoke('stage')).body,{id,songId:'rock.mp4',at:play.confirmedAt})
  presence.expiresAt=now-1
  assert.equal((await invoke('tv')).body.award.look,undefined)
  play.status='confirmed'
  assert.equal((await invoke('tv')).body.award,null)
  play.status='settled'
  play.awards.privateId=5
  assert.equal((await invoke('tv')).body.award,null)
  assert.equal(commits,1)
})
