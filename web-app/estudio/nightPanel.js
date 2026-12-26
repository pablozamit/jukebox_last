import {poolStatus} from './poolList.js'
import {reviewUrl} from './venueInfo.mjs'
import {hood} from '../../shared/night.mjs'

const maps='https://www.google.com/maps/search/?api=1&query=La+Catrina&query_place_id='+new URL(reviewUrl).searchParams.get('placeid')
export function nightPanel(get,host,pause){
  const dialog=document.createElement('dialog')
  dialog.id='night'
  dialog.setAttribute('aria-labelledby','night-title')
  const note=document.createElement('div')
  note.id='night-note'
  note.setAttribute('role','status')
  document.body.append(dialog,note)
  let timer,offset=0,entry=0,night='',refresh=0,busy=false,warning=false,view='',egg=null
  const t=(es,en)=>get()?.lang==='en'?en:es
  const now=()=>Date.now()+offset
  let hoodEntry=0,caughtAt=null,hoodStatus=null,polling=false,nextPoll=0
  const hoodElapsed=()=>hoodEntry?now()-hoodEntry:-1
  const run=()=>{const s=get()?.run;return s&&(s.night===night||s.ends>now())?s:null}
  const notify=msg=>{
    clearTimeout(timer);note.textContent=msg
    timer=setTimeout(()=>note.textContent='',3600)
  }
  async function request(action){
    const live=get()
    if(!live?.nightly)return
    const then=Date.now()
    const result=await live.nightly(action)
    if(live.session!==get()?.session)return
    const end=Date.now()
    if(result.hoodEntry&&result.hoodEntry>=hoodEntry){
      if(hoodEntry!==result.hoodEntry){caughtAt=null;hoodStatus=null}
      hoodEntry=result.hoodEntry
      if(result.caughtAt) caughtAt=result.caughtAt
    }
    if(action==='clock'||!entry)offset=result.now-end+Math.min(120,(end-then)/2)
    const changed=night!==result.night
    entry=result.entry;night=result.night
    if(changed&&dialog.open)render()
    return result
  }
  async function check(action){
    if(busy)return
    busy=true;warning=false
    refresh=Date.now()+50000
    try{
      const data=await request(action)
      if(!data)return
      if(action==='poster'){
        egg=data
        hoodStatus=await request('hood-note')
      }
    }catch{warning=true}
    finally{busy=false;if(dialog.open)render()}
  }
  async function hit(){
    try{
      const result=await request('hit')
      if(!result)return
      egg=result
      notify(result.outcome==='won'?t('★ La llama · Easter egg conseguido','★ The Flame · Easter egg unlocked'):
        result.outcome==='taken'?t('Alguien se adelantó','Someone beat you to it'):t('La llama se ha apagado','The flame is out'))
    }catch{notify(t('No se pudo confirmar el golpe','Could not confirm the hit'))}
  }
  async function catchHood(){
    try{
      const result=await request('hood-hit')
      if(!result)return
      hoodStatus=result
      notify(result.outcome==='won'?t('★ El grafitero · ¡Lo has pillado!','★ The Tagger · You caught him!'):
        result.outcome==='taken'?t('Alguien se adelantó','Someone beat you to it'):t('Ha cruzado la puerta','He’s already out'))
    }catch{notify(t('No se pudo confirmar el golpe','Could not confirm the hit'))}
  }
  const clock=ms=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')
  function render(){
    const s=run(),left=s?Math.max(0,s.ends-now()):0
    const title=view==='poster'?t('La llama','The Flame'):t('Misiones de la noche','Night missions')
    let body='<button id="night-close" aria-label="'+t('Cerrar','Close')+'">×</button><small>LA CATRINA · '+(view==='poster'?'SECRET 01':'DJ')+'</small><h2 id="night-title">'+title+'</h2>'
    if(view==='poster'){
      body+='<div class="night-symbol">♠</div><p>'+t('Una mujer con gafas de sol cruza esta puerta una vez al día. Síguela al billar.','A woman in sunglasses walks through this door once a day. Follow her to the pool table.')+'</p><p>'+
        t('Cuando encienda el mechero, acércate y tócala para darle un golpe. Tienes cinco segundos. Solo gana la primera persona en acertar.','Get close and tap her to land a punch while the lighter burns. Five seconds. Only the first hit wins.')+'</p><div class="night-status">'+
        (egg?.outcome==='won'?t('★ La llama es tuya hoy','★ You won today'):egg?.outcome==='taken'?t('Hoy ya hay ganador','Already claimed today'):egg&&now()>entry+13500?t('La visita de hoy ha terminado','Today’s visit is over'):t('Una oportunidad al día','One chance a day'))+
        (egg?.unlocked&&egg.outcome!=='won'?t(' · Ya desbloqueada',' · Unlocked'):'')+'</div>'
      body+='<small style="display:block;margin-top:24px">LA CATRINA · SECRET 02</small><h2>'+t('El grafitero','The Tagger')+'</h2><div class="night-status">'+
        (hoodStatus?.outcome==='won'?t('★ Lo has pillado hoy','★ You caught him today'):
          caughtAt?t('Hoy ya hay ganador','Already claimed today'):
          hoodStatus&&hoodElapsed()>=hood.end?t('Hoy se ha escapado','He got away today'):t('Una oportunidad al día','One chance a day'))+
        (hoodStatus?.unlocked&&hoodStatus.outcome!=='won'?t(' · Ya desbloqueado',' · Unlocked'):'')+'</div>'
    }else{
      const tasks=[
        [t('Que suene una propuesta tuya','Get your request played'),1],
        [t('Que otra persona vote tu propuesta','Get someone else to vote for your request'),3],
        [t('Que suenen tres propuestas tuyas seguidas','Get three of your requests played in a row'),10]
      ]
      body+='<div class="night-status"><span id="night-time">'+(s?s.mask===7?t('¡Completadas!','Complete!'):left?clock(left):t('Tiempo agotado','Time’s up'):'2 h')+'</span><span>+'+(s?.bonus||0)+' / 14 '+t('votos','votes')+'</span></div>'
      for(const [i,[label,reward]] of tasks.entries()){
        const done=(s?.mask||0)&(1<<i)
        body+='<div class="quest '+(done?'done':'')+'"><i>'+(done?'✓':i+1)+'</i><span>'+label+(i===2&&!done?' · '+(s?.streak||0)+'/3':'')+'</span><b>+'+reward+'</b></div>'
      }
      body+='<p>'+t('Dos horas desde que empiezas. Solo cuentan propuestas nuevas. Los votos extra duran esta noche.','Two hours from the start. Only new requests count. Extra votes last for tonight.')+'</p>'
      if(!s)body+='<button id="night-start">'+t('Empezar misiones','Start missions')+'</button>'
      body+='<div class="pool-summary">'+t('Lista del billar','Pool waiting list')+'<strong></strong></div>'
      const count=get()?.people?.length||0
      body+='<div class="night-maps"><span>'+t('Otras personas visibles en la jukebox','Others visible in the jukebox')+' · '+count+'</span><a target="_blank" rel="noopener noreferrer" href="'+maps+'">'+t('Ver afluencia en Google Maps','Check busyness on Google Maps')+' ↗</a></div>'
    }
    if(warning)body+='<button id="night-retry">'+t('Sin conexión · Reintentar','Offline · Retry')+'</button>'
    dialog.innerHTML=body
    if(view==='missions')dialog.querySelector('.pool-summary strong').textContent=poolStatus(get())
    dialog.querySelector('#night-close').onclick=()=>dialog.close()
    const start=dialog.querySelector('#night-start')
    if(start){start.disabled=busy||!get()?.ready;start.onclick=()=>{start.disabled=true;check('start')}}
    const retry=dialog.querySelector('#night-retry')
    if(retry)retry.onclick=()=>check(view==='poster'?'poster':'check')
  }
  dialog.onclose=()=>host.document.documentElement.removeAttribute('data-practice')
  function show(next='missions'){
    pause()
    view=next
    host.document.documentElement.setAttribute('data-practice','')
    render()
    dialog.showModal()
    check(view==='poster'?'poster':get()?.run?'check':'clock')
  }
  let signature='',lastSession,previous,clockAt=0
  function sync(){
    const live=get()
    if(lastSession!==live.session){egg=null;hoodStatus=null;previous=null;signature='';lastSession=live.session}
    if(!live.ready)return
    const s=live.run
    if(previous&&s&&s.night===previous.night&&s.bonus>previous.bonus)
      notify(t('Misión completada','Mission complete')+' · +'+(s.bonus-previous.bonus)+t(' votos',' votes'))
    if(dialog.open&&(s!==previous||(dialog.querySelector('#night-start')?.disabled&&!busy)))render()
    if(dialog.open&&view==='missions'){
      const target=dialog.querySelector('.pool-summary strong')
      const report=poolStatus(live)
      if(target.textContent!==report)target.textContent=report
    }
    previous=s
    const id=JSON.stringify([live.playing,live.queue.filter(([song])=>live.userProposals.includes(song))])
    if(id!==signature){signature=id;refresh=Math.min(refresh,Date.now()+5700)}
  }
  setInterval(()=>{
    if(document.hidden||!get()?.nightly)return
    const age=hoodElapsed()
    const watch=age>=hood.wipe&&age<hood.end+4000&&!caughtAt
    if(!polling&&(Date.now()>clockAt||(watch&&Date.now()>=nextPoll))){
      clockAt=Date.now()+300000
      nextPoll=Date.now()+1750
      polling=true
      request('clock').catch(()=>{clockAt=Date.now()+30000}).finally(()=>{polling=false})
    }
    const s=run()
    if(s&&s.checked<s.ends&&s.mask!==7&&Date.now()>refresh)check('check')
    if(dialog.open&&s&&view==='missions'&&s.mask!==7){
      const label=dialog.querySelector('#night-time')
      label.textContent=s.ends>now()?clock(s.ends-now()):t('Tiempo agotado','Time’s up')
    }
  },1000)
  return {show,sync,notify,hit,catchHood,hoodElapsed,arrest:()=>caughtAt?caughtAt-hoodEntry:null,
    active:()=>dialog.open,elapsed:()=>entry?now()-entry:-1}
}
