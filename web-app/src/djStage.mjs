import {guestLifetime} from './guestPresence.mjs'
import {isPresenceCurrent} from './socialLifecycle.mjs'

export function quizAudience(visitors,members,now){
  const active=new Set()
  for(const p of visitors)if(p.seen>now-guestLifetime)active.add('guest-'+p.id)
  for(const p of members)if(isPresenceCurrent(p,now))active.add(p.id)
  return active.size
}

export function soloLeader(points){
  let high=0,winner=null
  for(const [id,value] of Object.entries(points||{})){
    const score=Number(value)
    if(!Number.isFinite(score)||score<=0)continue
    if(score>high){high=score;winner=id}
    else if(score===high)winner=null
  }
  return winner
}

export function samePlay(stage,song,startedAt){
  return !!song&&stage?.songId===song&&startedAt>0&&Math.abs(stage.at-startedAt)<15000
}
