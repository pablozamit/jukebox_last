export function applyPolicy(catalog,policy){
  const hidden=new Set(policy?.hidden), blocked=new Set(policy?.blocked)
  return catalog.map(track=>{
    const locked=blocked.has(track.id)
    const hide=policy?hidden.has(track.id):track.available===false
    return {...track,hidden:hide,blocked:locked,available:!hide&&!locked}
  })
}
export function bridgeState(heartbeat,now,online=true){
  if(!online||!heartbeat||now-heartbeat>=300000)return 'offline'
  return now-heartbeat>=120000?'checking':'live'
}
