import { calendar } from '../../shared/night.mjs'
import { readRotation,category } from '../../shared/tvCadence.mjs'
import { barHours } from '../estudio/venueInfo.mjs'
import { displayTrack } from '../estudio/tracks.mjs'

const time = new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const minutes = clock => Number(clock.slice(0,2))*60 + Number(clock.slice(-2))
export function nearClose(now) {
  const day = new Date(calendar(now).night+'T12:00Z').getUTCDay()
  if (!day) return false
  const clock = minutes(time.format(now))
  const end = minutes(barHours[day<5?0:1].time.slice(-5))
  const remaining = (end-clock+1440)%1440
  return remaining>0 && remaining<=25
}

const clean = value => typeof value==='string'
  ? value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,120) : ''
export function alias(value) {
  const text=clean(value)
  return !text || /@|https?:|www\.|^an[oó]nimo$|^anonymous$|^guest\b|^invitado\b/i.test(text) ? '' : text.slice(0,32)
}
export function leaderboard(data) {
  return Object.entries(data?.points||{})
    .filter(([,n])=>Number.isSafeInteger(n)&&n>0)
    .map(([id,points])=>({name:alias(data.names?.[id]),points}))
    .sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name,'es'))
    .slice(0,5)
}
export function track(id, row) {
  const title=clean(row.title)||clean(id).replace(/\.mp4$/i,'')
  return displayTrack({id,title,artist:clean(row.artist)})
}
export function queue(songs,catalog,playing) {
  return songs.filter(s=>s.id!==playing && Number.isSafeInteger(s.votes) && s.votes>0 &&
    (!catalog || (catalog.has(s.id)&&catalog.get(s.id).available!==false)))
    .sort((a,b)=>b.votes-a.votes || a.firstVotedAt-b.firstVotedAt)
    .slice(0,5).map(s=>({...track(s.id,catalog?.get(s.id)||s),votes:s.votes}))
}
export function currentSong(player, now) {
  if(!player?.songId || !player.title || !player.startedAt || player.startedAt>now+5000 ||
     !(now-player.lastActive<300000) || (player.totalTime>0 && now-player.startedAt>player.totalTime*1000+2500)) return null
  return {...track(player.songId,player),startedAt:player.startedAt}
}
export const closeRace = songs => songs.length>=2 && songs[0].votes-songs[1].votes<=1
const recent = (at,now,window) => Number.isFinite(at)&&at<=now+5000&&now-at<window
const topName = board => board.length && board[0].points!==board[1]?.points ? board[0].name : ''

// One decision per 25-second slot, independently of the song counter on Windows.
// Store only a short rotation history and the public leader, never guest IDs.
export function planPass(data, prior, now) {
  const {board,songs,playing,award,mission,live}=data
  const rotation=readRotation(data.rotation)
  const night=calendar(now).night
  const past=prior?.night===night && Array.isArray(prior.recent) ? prior : {night,recent:[]}
  const last=past.recent.slice(0,8)
  const leader=topName(board)
  const changed=leader && past.leader && leader!==past.leader && recent(past.seen,now,30*60000)
  const history={...past,night, recent:last}
  if (live) {
    history.seen=now
    history.leader=leader || (board.length ? past.leader : '')
  }
  const confirmed=live && playing && award?.songId===playing.id && alias(award.name) && award.at!==past.award &&
    Math.abs(playing.startedAt-award.at)<30000 && recent(award.at,now,180000)
  // Count each confirmed award only once, without storing the DJ's identity.
  if(confirmed&&past.nominee!==award.at){
    history.nominee=award.at
    history.turn=rotation.credit===past.rate?(past.turn||0)+1:1
    history.rate=rotation.credit
  }
  const includeDJ=confirmed&&rotation.credit>0&&(history.turn-1)%(4-rotation.credit)===0
  const portrait=!!(includeDJ && award.look?.outfit && award.look.until>now)
  const eligible=[],available=[]
  const cooldown={...past.cooldown}
  function offer(kind,score,gap=1) {
    const key=category(kind),level=rotation[key]
    if(!level)return
    const recentGroup=last.map(category).indexOf(key)
    const age=last.indexOf(kind)
    // Use the least recent enabled alternative if the usual gaps exclude all.
    available.push({kind,rank:(recentGroup===-1?9:recentGroup)*100+level*10+score/100})
    if(level===1){
      if(cooldown[key]>0||(recentGroup>=0&&recentGroup<6))return
      score-=25
    }
    if(level===3&&key!=='credit'){
      gap=1
      score+=37
    }
    if(last.slice(0,gap).includes(kind))return
    // A busy queue must not crowd out the map, missions or tutorial all night.
    const overdue=age<0 && last.length===8 && ['map','playing','missions','ranking','queue'].includes(kind)
    eligible.push({kind,score:score+(age<0?8:age)*4+(overdue?55:0)})
  }
  if (live) {
    if(changed)offer('leader',215)
    if(mission?.at!==past.mission && recent(mission?.at,now,10*60000) && [1,2,4].includes(mission.bit))offer('achievement',185)
    if(nearClose(now)&&board.length&& !past.closing)offer('closing',175)
    if(closeRace(songs))offer('duel',105,3)
    if(includeDJ&&!portrait)offer('credit',92,3)
    if(board.length)offer('ranking',83,3)
    if(songs.length)offer('queue',87,2)
    if(songs.length<=1)offer('request',78,2)
    if(playing)offer('playing',57,3)
  }
  // With no music data, keep the guide and the map in circulation.
  const guideDue=last.length>=5&&!last.slice(0,5).includes('tutorial')
  // Don't displace the DJ with an optional guide just because the queue is empty.
  if(!portrait||guideDue)offer('tutorial',guideDue?150:!live||!songs.length?88:64,2)
  offer('missions',66,3)
  offer('map',52,2)
  eligible.sort((a,b)=>b.score-a.score)
  available.sort((a,b)=>b.rank-a.rank)
  const kind=eligible[0]?.kind||available[0]?.kind||(portrait?'credit':'idle')
  history.recent=[kind,...last].slice(0,8)
  for(const key of Object.keys(cooldown)){
    if(rotation[key]!==1||--cooldown[key]<=0)delete cooldown[key]
  }
  if(rotation[category(kind)]===1)cooldown[category(kind)]=12
  history.cooldown=cooldown
  if(kind==='closing')history.closing=true
  if(kind==='achievement')history.mission=mission.at
  // Keep the 25s walkthrough uninterrupted. Other programmes can open with a DJ.
  const spotlight=portrait&&kind!=='tutorial'
  if(kind==='credit'||spotlight)history.award=award.at
  return {kind,history,leader,mission,award,playing,spotlight,rotation}
}

export const portraitSeconds=9
export function activePortrait(pass,data,now,t){
  if(!pass.spotlight||t>=portraitSeconds||!data.live||pass.award.look.until<=now||
     data.playing?.id!==pass.playing.id||data.playing.startedAt!==pass.playing.startedAt)return null
  return pass.award.look.outfit

}
