import {hood,hoodInReach,lit} from '../../shared/night.mjs'
import {arrestRoute} from '../estudio/hoodRoute.mjs'

export function liveSecret(clock,now){
  if(!clock)return null
  const fire=now-clock.entry
  if(fire>=0&&fire<21000)return {kind:'flame',elapsed:fire,
    caught:clock.flameAt?clock.flameAt-clock.entry:null}
  const elapsed=now-clock.hoodEntry
  if(!(elapsed>=0&&elapsed<hood.cleanup))return null
  const caught=clock.caughtAt?clock.caughtAt-clock.hoodEntry:null
  const end=caught===null?hood.end+1600:caught+arrestRoute(caught).end
  if(elapsed>=end)return null
  return {kind:'hood',elapsed,caught}
}

export function secretText({kind,elapsed,caught},en){
  const tr=(es,eng)=>en?eng:es
  const hooded=kind==='hood'
  const title=hooded?tr('El grafitero','The tagger'):tr('La chica del mechero','The lighter girl')
  if(caught!=null)return {title:tr('¡Secreto descubierto!','Secret unlocked!'),
    copy:hooded?tr('La policía viene a por él.','The police are on their way.'):tr('¡Alguien la pilló con la llama encendida!','Someone caught her with the flame lit!')}
  if(hooded?hoodInReach(elapsed):lit(elapsed))return {title,
    copy:hooded?tr('¡Ahora! Acércate y tócalo en el mapa del móvil.','Quick! Get close and tap him on your phone’s map.'):
    tr('¡Ahora! Acércate y tócala en el mapa del móvil.','Quick! Get close and tap her on your phone’s map.')}
  if(elapsed>=(hooded?hood.end:13500))return {title,copy:tr('Se ha escapado. Mañana tendrás otra oportunidad.','Too late! Try again tomorrow.')}
  return {title,copy:hooded?tr('Abre el mapa y ve a la pizarra del billar.','Open the map and head to the pool chalkboard.'):
    tr('Abre el mapa y espera la llama junto al billar.','Open the map and wait for the flame by the pool table.')}
}

export function eventClock(){
  let clock,offset=0,busy=false,next=0,ready=false
  const now=()=>Date.now()+offset
  async function poll(){
    if(document.hidden||busy||Date.now()<next)return
    busy=true
    const then=Date.now()
    try{
      const response=await fetch('/api/night',{method:'POST',signal:AbortSignal.timeout(3200),
        headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'clock'})})
      if(!response.ok)throw Error('clock')
      const data=await response.json()
      const end=Date.now()
      offset=data.now-end+Math.min(120,(end-then)/2)
      clock=data
      const current=liveSecret(clock,now())
      const until=Math.min(...[clock.entry,clock.hoodEntry].filter(t=>t>now()).map(t=>t-now()))
      next=end+(current&&current.caught===null?850:Math.min(120000,until))
    }catch{next=Date.now()+2500}
    finally{busy=false;ready=true}
  }
  poll()
  const timer=setInterval(poll,350)
  return {
    stop:()=>clearInterval(timer),ready:()=>ready,
    read:()=>liveSecret(clock,now()),
    imminent:()=>clock&&[clock.entry,clock.hoodEntry].some(t=>t>=now()&&t<now()+25000)
  }
}
