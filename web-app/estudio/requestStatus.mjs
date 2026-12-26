import {rankInfo,rankText} from '../src/musicTools.mjs'
import {displayTrack} from './tracks.mjs'

const clock=at=>new Date(at).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Madrid'})
export function playedRequest(state){
  const last=state?.lastRequest
  return last?.id&&last.at>=state.nowPlaying?.sessionStart&&last.at<=state.now+60000?last:null
}

export function requestStatus(state){
  if(!state)return null
  const {order,userProposals,playing,nowPlaying,now,delays,tracks,isBridgeActive}=state
  const en=state.lang==='en'
  const own=order.filter(s=>userProposals.includes(s.id))
  const last=playedRequest(state)
  // 2.3.11 rounds the start when Kodi reports duration. The settlement
  // timestamp in cooldowns remains exact, including across reconnects.
  const active=last&&playing===last.id&&isBridgeActive&&(
    nowPlaying?.startedAt===last.at||
    (state.cooldowns?.[last.id]===last.at&&Math.abs(nowPlaying?.startedAt-last.at)<15000))
  const next=own.find(s=>!(delays?.[s.id]>now))||own[0]
  const id=active?last.id:next?.id||last?.id
  if(!id)return null
  const track=tracks.find(s=>s.id===id)||{id,title:id.replace(/\.mp4$/i,'')}
  const title=displayTrack(track).song
  const extra=own.length-(active?0:1)
  const result=(label,detail,type)=>({id,title,label,detail,type,more:Math.max(extra,0)})
  if(active)return result(en?'Playing now':'Sonando ahora',en?'Your request is playing':'Tu propuesta está sonando','playing')
  if(!next)return result((en?'Played at ':'Sonó a las ')+clock(last.at),en?'See your night':'Ver mi noche','played')
  if(!isBridgeActive)return result(en?'Checking queue':'Verificando cola',en?'Waiting for an update':'Esperando conexión con la barra','checking')
  if(delays?.[id]>now)return result(en?'On hold':'En espera',en?'Playback failed. Your votes are safe.':'No se pudo reproducir. Conservas tus votos.','delayed')
  const rank=rankInfo(order.filter(s=>!(delays?.[s.id]>now)),id)
  const since=next.firstVotedAt?.toMillis?.()??Number(next.firstVotedAt)
  const minutes=Math.floor((now-since)/60000)
  const wait=minutes>0&&minutes<1440?' · '+minutes+' min':''
  return result((en?'#':'Puesto ')+rank.position+wait,rankText(rank,en).split(' · ').slice(1).join(' · '),'queued')
}
