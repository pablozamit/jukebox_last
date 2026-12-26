export const duration=7200000
const hour=3600000
const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'})
// The session changes at 06:00 Madrid even on a daylight-saving transition.
export function calendar(now){
  const [day,h]=fmt.format(new Date(now)).split(' ')
  const date=Date.parse(day+'T00:00:00Z')
  const base=h<6?date-86400000:date
  const local=(d,hourOfDay)=>{
    const noon=d+12*hour
    return noon+(hourOfDay-Number(fmt.format(new Date(noon)).split(' ')[1]))*hour
  }
  return {day,night:new Date(base).toISOString().slice(0,10),close:local(base+86400000,6),evening:local(date,21)}
}
export function compute(s,uid,plays,events,now){
  const from=s.started,until=Math.min(now+1,from+duration)
  const inside=t=>t>=from&&t<until
  let streak=0,best=0,played=false,liked=false
  const ids=new Set()
  for(const p of plays.filter(p=>inside(p.confirmedAt)).sort((a,b)=>a.confirmedAt-b.confirmedAt)){
    if(ids.has(p.attemptId))continue
    ids.add(p.attemptId)
    const created=Date.parse(p.queueIdentity?.createdAt)
    const mine=inside(created)&&created<=p.confirmedAt&&p.cohort?.some(c=>c.uid===uid&&c.participation.some(a=>a.type==='proposal'))
    if(mine){
      played=true
      streak++
      best=Math.max(best,streak)
    }else streak=0
  }
  const owners=new Map()
  for(const e of events.filter(e=>inside(e.at)).sort((a,b)=>a.at-b.at)){
    if(e.type==='proposal')owners.set(e.songId,e.userId)
    else if(e.type==='vote'&&owners.get(e.songId)===uid&&e.userId!==uid)liked=true
  }
  const mask=s.mask|(played?1:0)|(liked?2:0)|(best>=3?4:0)
  return {...s,mask,streak:Math.min(3,streak),bonus:(mask&1)+((mask&2)?3:0)+((mask&4)?10:0)}
}
export function lit(time){return time>=8500&&time<13500}

// Milliseconds from the street entrance. All clients use the same timeline.
export const hood = Object.freeze({board:6500, wipe:7200, leave:13200, bathroom:30000,
  spray:31600, finish:37700, escape:38800, end:53800, cleanup:85000})

export function hoodTime(evening, flameEntry, seed){
  // Pick a Madrid minute between 21:00 and 23:55, away from the pool scene.
  const slots=[]
  for(let m=0;m<=175;m++){
    const time=evening+m*60000
    if(Math.abs(time-flameEntry)>=45*60000)slots.push(time)
  }
  return slots[seed%slots.length]
}
export const hoodInReach=time=>time>=hood.wipe&&time<hood.end
