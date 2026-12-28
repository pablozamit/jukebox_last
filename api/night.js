// Node runtime. Only a scoped Firebase Auth session is used, never an Admin key.
const {createHash}=require('node:crypto')
const {quiz}=require('../shared/rockQuiz.cjs')
const base='https://firestore.googleapis.com/v1/projects/jukebox-catrinero/databases/(default)/documents'
const json={'Content-Type':'application/json'}
const key=()=>process.env.NIGHT_WEB_KEY
let access,expiry=0
async function judge(){
  if(access&&expiry>Date.now())return access
  const resp=await fetch('https://securetoken.googleapis.com/v1/token?key='+key(),{
    method:'POST',body:new URLSearchParams({grant_type:'refresh_token',refresh_token:process.env.NIGHT_SESSION})
  })
  if(!resp.ok)throw Error('session')
  access=(await resp.json()).id_token
  expiry=Date.now()+3200000
  return access
}
function unpack(v){
  if(v.mapValue)return fields(v.mapValue.fields)
  if(v.arrayValue)return (v.arrayValue.values||[]).map(unpack)
  if(v.integerValue!=null)return Number(v.integerValue)
  return Object.values(v)[0]
}
const fields=obj=>Object.fromEntries(Object.entries(obj||{}).map(([k,v])=>[k,unpack(v)]))
const pack=obj=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,typeof v==='string'?{stringValue:v}:{integerValue:String(v)}]))
async function firestore(path,token,method='GET',body){
  const res=await fetch(base+path,{method,headers:{...json,Authorization:'Bearer '+token},body:body&&JSON.stringify(body)})
  if(res.status===404&&method==='GET')return null
  if(!res.ok){
    const error=new Error('store '+res.status)
    error.conflict=[409,412].includes(res.status)||(await res.json()).error?.status==='FAILED_PRECONDITION'
    throw error
  }
  return res.json()
}
async function recent(j,path,collectionId,field,from){
  const rows=await firestore(path+':runQuery',j,'POST',{structuredQuery:{
    from:[{collectionId}],where:{fieldFilter:{field:{fieldPath:field},op:'GREATER_THAN_OR_EQUAL',value:{integerValue:String(from)}}},
    orderBy:[{field:{fieldPath:field},direction:'ASCENDING'}],limit:500
  }})
  return rows.filter(r=>r.document).map(({document:d})=>({...fields(d.fields),at:Date.parse(d.createTime)}))
}
// One private, replaceable announcement. The colon-delimited key cannot be
// a user's badge. Keep only the milestone and time, never an identity.
const announcement='/nightEggs/tv:latest:mission'
// Resolve the confirmed DJ against their public presence, never by display name.
// Keep session IDs, private wardrobes and the rest of the room out of the reply.
async function publicLook(j,uid,now){
  if(typeof uid!=='string'||!/^[a-zA-Z0-9_-]+$/.test(uid))return
  const snap=await firestore('/rooms/catrina/presence/'+uid,j)
  if(!snap){
    // Visitors can only be listed. Project just the heartbeat of this public avatar.
    const id=createHash('sha256').update('catrina-3d:'+uid).digest('hex').toUpperCase()
    const rows=await firestore('/rooms/catrina:runQuery',j,'POST',{structuredQuery:{
      from:[{collectionId:'visitors'}],select:{fields:[{fieldPath:'seen'}]},limit:1,
      where:{fieldFilter:{field:{fieldPath:'__name__'},op:'EQUAL',value:{
        referenceValue:base.split('/v1/')[1]+'/rooms/catrina/visitors/'+id}}}
    }})
    const doc=rows[0]?.document
    const until=Date.parse(doc?.fields?.seen?.timestampValue)+75000
    if(doc?.name?.endsWith('/'+id)&&until>now)return {guest:id,until,
      outfit:{top:'tee-teal',hair:'hair-short',colors:{top:'#24566a',hair:'#321f1e'}}}
    return
  }
  const {expiresAt,equipped}=fields(snap.fields)
  const until=typeof expiresAt==='number'?expiresAt:Date.parse(expiresAt)
  if(!(until>now)||!equipped)return
  const {CATALOG_BY_ID,CATEGORIES}=await import('../shared/socialCatalog.mjs')
  const outfit={},colors={}
  for(const slot of CATEGORIES){
    const id=equipped[slot],color=equipped.colors?.[slot]
    if(typeof id==='string'&&CATALOG_BY_ID[id]?.category===slot)outfit[slot]=id
    if(typeof color==='string'&&/^#[a-f0-9]{6}$/i.test(color))colors[slot]=color
  }
  if(!Object.keys(outfit).length)return
  if(Object.keys(colors).length)outfit.colors=colors
  return {outfit,until}
}
async function tvEvents(j,now,stage=false){
  const [record,plays]=await Promise.all([
    stage?null:firestore(announcement,j).catch(()=>null),
    recent(j,'','playbackAttempts','confirmedAt',now-(stage?900000:180000)).catch(()=>[])
  ])
  const event=record&&fields(record.fields)
  const mission=event&&event.at>now-600000&&[1,2,4].includes(event.bit)?{at:event.at,bit:event.bit}:null
  const play=plays.at(-1)
  const dj=play?.status==='settled' && play.cohort?.find(entry=>
    play.awards?.[entry.uid]===10 && entry.participation?.some(p=>p.type==='proposal'))
  if(stage){
    const visible=dj&&await publicLook(j,dj.uid,now).catch(()=>null)
    return visible?{songId:play.filename,at:play.confirmedAt,
      id:visible.guest?'guest-'+visible.guest:createHash('sha256').update('catrina-3d:'+dj.uid).digest('hex').toUpperCase()}:{}
  }
  const award=dj&&typeof dj.name==='string'&&!/@|https?:|www\./i.test(dj.name)
    ?{songId:play.filename,name:dj.name.slice(0,32),at:play.confirmedAt}:null
  if(award){
    const look=await publicLook(j,dj.uid,now).catch(()=>null)
    if(look)award.look={outfit:look.outfit,until:look.until}
  }
  return {mission,award}
}
// Return aggregates for the authenticated visitor only. No DJ names or event IDs.
async function summary(token,j,uid,c,lib){
  const [profile,board,history]=await Promise.all([
    firestore('/users/'+encodeURIComponent(uid),token),
    firestore('/leaderboard/noche',token),
    recent(j,'','playbackAttempts','confirmedAt',Date.parse(c.night+'T04:00:00Z'))
  ])
  const me=fields(profile?.fields)
  const scores=fields(board?.fields).points||{}
  const points=Number(scores[uid])||0
  const rank=points>0?1+Object.values(scores).filter(n=>n>points).length:null
  const played=history.filter(p=>p.status==='settled'&&p.awards?.[uid]===10&&lib.calendar(p.confirmedAt).night===c.night)
  let votes=played.reduce((sum,p)=>sum+Object.entries(p.awards).filter(([id,n])=>id!==uid&&n===5).length,0)
  const ids=[...new Set(me.proposals||[])].filter(id=>typeof id==='string'&&id&&!id.includes('/')&&id!=='.'&&id!=='..').slice(0,40)
  const queued=await Promise.all(ids.map(id=>firestore('/songs/'+encodeURIComponent(id),token)))
  let pending=0
  queued.forEach((snap,i)=>{
    const count=fields(snap?.fields).votes
    if(!(count>0))return
    pending++
    votes+=Math.max(0,count-1-Number(me.votes?.includes(ids[i])||false))
  })
  const mask=me.nightRun?.night===c.night?me.nightRun.mask:0
  return {night:c.night,requested:played.length+pending,played:played.length,votes,points,rank,
    missions:[1,2,4].filter(bit=>bit&mask).length}
}
async function review(user,j,uid,now,c,action,lib){
  for(let tries=0;tries<3;tries++){
    const snap=await firestore('/users/'+encodeURIComponent(uid),user)
    if(!snap)throw Error('profile')
    const data=fields(snap.fields)
    const previous=data.nightRun&&(data.nightRun.night===c.night||data.nightRun.ends>now)?data.nightRun:null
    if(!previous&&action!=='start')return null
    if(previous&&(previous.mask===7||previous.checked>=previous.started+lib.duration||now-previous.checked<4500))return previous
    const state=previous||{night:c.night,started:now,ends:now+lib.duration,expires:Math.max(c.close,now+lib.duration),bonus:0,mask:0,streak:0}
    const plays=previous?await recent(j,'','playbackAttempts','confirmedAt',state.started):[]
    const songs=new Set((data.proposals||[]).filter(s=>typeof s==='string'&&s&&!s.includes('/')))
    for(const p of plays)if(p.confirmedAt<state.ends&&p.cohort?.some(e=>e.uid===uid&&e.participation.some(a=>a.type==='proposal')))songs.add(p.filename)
    const events=state.mask&2?[]:(await Promise.all([...songs].map(id=>recent(j,'/songs/'+encodeURIComponent(id),'voteEvents','ts',state.started-600000)))).flat()
    const result={...lib.compute(state,uid,plays,events,now),checked:now}
    if(previous&&result.mask===state.mask&&result.streak===state.streak&&now<state.ends)return result
    try{
      await firestore(':commit',j,'POST',{writes:[{update:{name:snap.name,fields:{nightRun:{mapValue:{fields:pack(result)}}}},updateMask:{fieldPaths:['nightRun']},currentDocument:{updateTime:snap.updateTime}}]})
      const earned=result.mask & ~state.mask
      if(earned){
        const bit=[4,2,1].find(n=>earned&n)
        // A TV outage must never roll back a mission already awarded.
        await firestore(announcement,j,'PATCH',{fields:pack({at:now,bit})}).catch(()=>{})
      }
      return result
    }catch(e){if(!e.conflict)throw e}
  }
  throw Error('concurrent')
}
const reports={'pool-low':'low','pool-medium':'medium','pool-high':'high'}
async function reportPool(user,j,uid,level,now,c){
  const prefix='projects/jukebox-catrinero/databases/(default)/documents'
  for(let tries=0;tries<3;tries++){
    const snap=await firestore('/users/'+encodeURIComponent(uid),user)
    if(!snap)throw Error('profile')
    const rewarded=Number(snap.fields?.poolRewardUntil?.integerValue||0)<=now
    const writes=[{
      update:{name:prefix+'/state/pool_wait',fields:pack({level})},
      updateTransforms:[{fieldPath:'updatedAt',setToServerValue:'REQUEST_TIME'}]
    }]
    if(rewarded)writes.push({
      update:{name:snap.name,fields:pack({poolRewardUntil:c.close})},
      updateMask:{fieldPaths:['poolRewardUntil']},currentDocument:{updateTime:snap.updateTime}
    })
    try{
      const result=await firestore(':commit',j,'POST',{writes})
      return {level,rewarded,until:c.close,updated:Date.parse(result.commitTime)}
    }catch(error){if(!error.conflict)throw error}
  }
  throw Error('concurrent')
}
// The installed TV bridge polls every 120 s and can reserve two timed slots.
// The first channel carries a quarter-final card only away from actual events.
// Phone and TV game clocks always receive the original schedule.
function poolSlot(at,entry,hoodEntry,viewer){
  const first=Date.parse('2026-12-28T20:49:44+01:00')
  const close=Date.parse('2026-12-29T01:30:00+01:00')
  if(at<first-123000||at>=close)return 0
  const k=(at-first)/120000
  const slot=first+120000*(viewer?Math.round(k):Math.ceil(k+0.01))
  if(slot<first||slot+15000>close)return 0
  if(viewer&&(at<slot-30000||at>slot+36000))return 0
  if(Math.abs(entry-slot)<145000||Math.abs(hoodEntry-slot)<98000||
     [1800000,900000].some(lead=>Math.abs(close-lead-slot)<65000))return 0
  return slot
}

module.exports=async function night(req,res){
  res.setHeader('Cache-Control','private, no-store')
  if(req.method!=='POST'){
    res.setHeader('Allow','POST')
    return res.status(405).end()
  }
  const contentType=req.headers?.['content-type']
  if(contentType && contentType.split(';',1)[0].trim().toLowerCase()!=='application/json')return res.status(415).end()
  if(!req.body || typeof req.body!=='object' || Array.isArray(req.body))return res.status(400).end()
  if(Number(req.headers?.['content-length'])>4096 || Buffer.byteLength(JSON.stringify(req.body))>4096)return res.status(413).end()
  const at=Date.now()
  const action=req.body?.action
  const isQuiz=['quiz-open','quiz-answer','quiz-close'].includes(action)
  if(!isQuiz&&!['react','moderate','clock','start','check','poster','hit','hood-hit','hood-note','tv','stage','summary',...Object.keys(reports)].includes(action))return res.status(400).end()
  try{
    const lib=await import('../shared/night.mjs')
    const c=lib.calendar(at)
    const hash=createHash('sha256').update('catrina-luz-'+c.day).digest()
    const plannedEntry=c.evening+(c.day==='2026-12-16'?89*60000:hash.readUInt32BE(0)%(155*60000))
    // Keep the tagger's original slot even when moving the lighter after he has left.
    const hoodEntry=lib.hoodTime(c.evening,plannedEntry,hash.readUInt32BE(4))
    const entry=c.day==='2026-12-19'?c.evening+86*60000:plannedEntry
    const hoodPath='/nightWinners/hood:'+c.day
    const reply=obj=>res.status(200).json({...obj,entry,hoodEntry,day:c.day,night:c.night,now:Date.now()})
    if(action==='clock'){
      // Only dispatch to the Python TV controller. Web clients keep both real game times.
      const controller=/^Python-urllib\//i.test(req.headers?.['user-agent']||'')
      const viewer=req.body.tvFrame==='pool-quarters'
      const slot=(controller||viewer)&&poolSlot(at,entry,hoodEntry,viewer)
      if(slot){
        try{
          const config=await fetch(base+'/state/tv_pool_show',{cache:'no-store',signal:AbortSignal.timeout(1800)})
          const settings=config.ok&&fields((await config.json()).fields)
          if(settings.active===true&&settings.event==='quarters-2812'&&slot<settings.until){
            if(viewer)return reply({quarters:slot,lastGame:settings.lastGame,current:settings.current,score:settings.score??'3000000'})
            return res.status(200).json({entry:slot,hoodEntry,now:Date.now(),night:c.night,day:c.day})
          }
        }catch{ /* Keep the ordinary event schedule if the board is unavailable. */ }
      }


      if(req.body.tvFrame==='flame-replay-22s'&&c.day==='2026-12-19')console.info('TV flame replay 22s')
      if(at>=entry+8500&&at<entry+21000){
        const winner=await firestore('/nightWinners/'+c.day,await judge())
        return reply({flameAt:winner?fields(winner.fields).at:null})
      }
      if(at<hoodEntry||at>=hoodEntry+lib.hood.cleanup)return reply({})
      const winner=await firestore(hoodPath,await judge())
      return reply({caughtAt:winner?fields(winner.fields).at:null})
    }
    const token=req.headers?.authorization?.match(/^Bearer (\S{1,8192})$/)?.[1]
    if(!token)return res.status(401).end()
    const login=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+key(),{method:'POST',headers:json,body:JSON.stringify({idToken:token})})
    if(!login.ok)return res.status(401).end()
    const uid=(await login.json()).users?.[0]?.localId
    if(!uid||!/^[a-zA-Z0-9_-]+$/.test(uid))return res.status(401).end()
    if(action==='moderate'){
      const {moderate}=require('../shared/moderation.cjs')
      const result=await moderate({firestore,token,uid,body:req.body})
      return res.status(result.error||200).json(result)
    }
    const j=await judge()
    if(action==='react'){
      const {react}=require('../shared/reactions.cjs')
      const result=await react({firestore,fields,pack,prefix:base.split('/v1/')[1],j,uid,at,night:c.night,body:req.body})
      return res.status(result.status||200).json(result)
    }
    if(isQuiz)return res.status(200).json(await quiz({firestore,fields,pack,token,j,uid,at,c,body:req.body}))
    if(action==='summary')return res.status(200).json(await summary(token,j,uid,c,lib))
    if(action==='tv'||action==='stage')return res.status(200).json(await tvEvents(j,at,action==='stage'))
    if(Object.hasOwn(reports,action))return reply(await reportPool(token,j,uid,reports[action],at,c))
    if(action==='check'||action==='start')return reply({run:await review(token,j,uid,at,c,action,lib)})
    const hood=action==='hood-hit'||action==='hood-note'
    const path=hood?hoodPath:'/nightWinners/'+c.day
    const badge='/nightEggs/'+(hood?'hood:':'')+uid
    if(action==='hit'||action==='hood-hit'){
      const onTime=hood?lib.hoodInReach(at-hoodEntry):lib.lit(at-entry)
      if(!onTime)return reply({outcome:'late'})
      const prefix='projects/jukebox-catrinero/databases/(default)/documents'
      try{
        await firestore(':commit',j,'POST',{writes:[
          {update:{name:prefix+path,fields:pack({uid,at})},currentDocument:{exists:false}},
          {update:{name:prefix+badge,fields:pack({day:c.day,at})}}
        ]})
        return reply({outcome:'won',...(hood?{caughtAt:at,unlocked:true}:{})})
      }catch(e){if(!e.conflict)throw e}
    }
    const [winner,collection]=await Promise.all([firestore(path,j),firestore(badge,j)])
    return reply({outcome:winner?(fields(winner.fields).uid===uid?'won':'taken'):'open',unlocked:!!collection,
      ...(hood&&winner?{caughtAt:fields(winner.fields).at}:{})})
  }catch(error){
    console.error('night',action,error.message?.startsWith('store ')?error.message.slice(0,10):'unavailable')
    res.status(503).json({retry:true})
  }
}
