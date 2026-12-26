// The PC reads state/tv_frequency for the global interval. Only the web
// applications consume the per-content settings, so older bridges still work.
export const rotationPath='state/tv_rotation'
export const defaults=Object.freeze({
  quiz:2, tutorial:2, queue:2, ranking:2, playing:2, credit:3, missions:2, map:2
})
export function readRotation(data){
  const settings={...defaults}
  for(const key of Object.keys(settings)){
    const n=data?.[key]
    if(Number.isInteger(n)&&n>=0&&n<=(key==='quiz'?4:3))settings[key]=n
  }
  return settings
}
export function questionDue(settings,previous,now,audience=Infinity){
  if(!(audience>0)||previous?.pauseUntil>now)return false
  const count=Math.min(readRotation(settings).quiz,audience<4?1:4)
  return count>0&&(!previous||now-previous.started>=3600000/count)
}
const groups={leader:'ranking',closing:'ranking',duel:'queue',request:'queue',achievement:'missions'}
export const category=kind=>groups[kind]||kind
