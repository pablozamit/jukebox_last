import {songStory} from './songStory.js'
import {requestStatus,playedRequest} from './requestStatus.mjs'
import * as T from 'three'
import {searchMusic,savedSearches,rankInfo,rankText,remainingTime,balanceText} from '../src/musicTools.mjs'
import {room} from './model.js'
import {fanSecret} from './fanSecret.js'
import {attachStation} from './scene.js'
import {beyondCadis} from './sueca.mjs'
import {machine} from './machine.js'
import {triviaQuestions} from '../src/triviaQuestions.js'
import {GUEST_MAX_PROPOSALS,GUEST_MAX_VOTES} from '../src/constants.js'
import {meet} from './meet.js'
import {reactions} from './reactions.js'
import {crowd,television} from './guests.js'
import {displayTrack,playback,restriction,trackAction} from './tracks.mjs'
import {translate} from './locale.mjs'
import {venueActions} from './venueActions.js'
import {visitor} from './nightActors.js'
import {withTagger} from './tagger.js'
import {poolList} from './poolList.js'
import {nightPanel} from './nightPanel.js'
import {createBasics} from './basics.js'
import {watchViewport} from './searchViewport.mjs'

const el=id=>document.getElementById(id)
const symbols={
  wc:'<circle cx="6" cy="4" r="1.6"/><circle cx="18" cy="4" r="1.6"/><path d="M3 14V9h6v5M5 10v11m2-11v11M15 10l-1 6h8l-1-6-3-2zM17 16v5m2-5v5M12 3v18"/>',
  people:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 6 0 0 1 14 0v1M16 5a3 3 0 0 1 0 6m2 3q4 1 4 6"/>',
  account:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="9" r="3.5"/><path d="M5 19q7-10 14 0"/>',
  stats:'<path d="M4 20v-7h4v7zm6 0V4h4v16zm6 0V9h4v11z"/>',
  search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
  back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
  queue:'<path d="M3 5h18M3 11h10M3 17h6m6-2 4-4 4 4m-4-4v10"/>',
  heart:'<path d="M12 21 3.7 12C-2 4 8 0 12 7c4-7 14-3 8.3 5Z"/>',
  song:'<path d="M8 17V5l13-2v12M8 9l13-2"/><ellipse cx="5" cy="18" rx="3" ry="2.5"/><ellipse cx="18" cy="16" rx="3" ry="2.5"/>',
  melody:'<g class="chord"><path d="M7 17V6L19 3V14M7 9L19 6"/><ellipse cx="4.6" cy="17.4" rx="3" ry="2.25"/><ellipse cx="16.6" cy="14.4" rx="3" ry="2.25"/></g><g class="echo"><ellipse cx="21" cy="19.5" rx="1.7" ry="1.3"/><path d="M22 19V12l2 2"/></g>',
  compass:'<circle cx="12" cy="12" r="9.5"/><path d="m16 8-2.7 5.3L8 16l2.7-5.3z"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  entrance:'<path d="M3 21h18M6 21V3h12v18M14 12h.2"/>',
  pool:'<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="9.2" r="2.4"/><circle cx="12" cy="14.6" r="2.9"/>',
  tables:'<path d="M2 5h20v4H2zM5 9v11M19 9v11M5 15h14"/>',
  foosball:'<path d="M2 10h20M8 8h8v5l-2 2v5H10v-5l-2-2z"/><circle cx="12" cy="4.5" r="2.5"/><circle cx="19.5" cy="19" r="2.3"/>',
  bar:'<path d="M3 4h18l-9 10zM12 14v6m-5 0h10M7 8h10"/>',
  mural:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="m4 18 5-5 3 3 5-6 4 5"/>',
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+symbols[k]+'</svg>'
const titles={search:'Buscar canción',queue:'Cola y votos',heart:'Favoritas',song:'Mis canciones'}
const panel=el('station')
const shortcut=el('return')
const connected=document.body.hasAttribute('data-connected')
let inPassage=false
let live=null,maxP=GUEST_MAX_PROPOSALS,maxV=GUEST_MAX_VOTES,limit=60
const t=label=>translate(live?.lang,label)
let songs=connected?[]:triviaQuestions.map(({song,artist},id)=>({song,artist,id}))
let current=songs[0]||{song:'Conectando…',artist:'La Catrina',status:'JUKEBOX'}
let queue=new Map(connected?[]:[[2,7],[4,5],[1,4],[6,2],[8,1]])
let fav=new Set(),proposals=new Set(),votes=new Set()
const count=id=>(queue.get(id)||0)+(connected?0:Number(votes.has(id)))
let mode='home',term='',open=true,quick=false
const {group,cabinet,hero,refresh,equip,setPatch,walk,dock,danceAt,celebrate}=machine()
const guests=connected?crowd(uid=>meeting.select(uid)):null
const reactBar=connected?reactions({read:()=>live,hero,guests,icon,notify:msg=>night.notify(msg)}):null
const tv=connected?television():null
refresh(current)
const navIcons=['entrance','pool','melody','tables','bar',connected?'stats':'mural','wc']
document.querySelectorAll('nav button').forEach((button,i)=>button.insertAdjacentHTML('afterbegin',icon(navIcons[i])))
// Anchor a composited SVG to the cabinet. Its animation doesn't wake the 3D renderer.
const notes=document.createElement('button')
notes.id='jukeboxNotes'
notes.hidden=true
notes.innerHTML=icon('melody')
notes.onclick=()=>open?showList('search'):enter(true)
el('stage').after(notes)
const anchor=new T.Vector3(),eyeLocal=new T.Vector3()
function positionNotes(camera){
  reactBar?.position(camera)
  group.worldToLocal(eyeLocal.copy(camera.position))
  const docked=open&&!quick
  const away=eyeLocal.z<.38||eyeLocal.lengthSq()>68
  notes.hidden=quick||(!docked&&(away||tour.zoomed))
  if(notes.hidden)return
  group.localToWorld(anchor.set(0,docked?1.915:2.63,.47)).project(camera)
  notes.hidden=anchor.z<0||anchor.z>1||Math.abs(anchor.x)>.98||Math.abs(anchor.y)>1
  if(notes.hidden)return
  notes.setAttribute('aria-label',t('Jukebox · Buscar canción'))
  const x=(anchor.x+1)*innerWidth/2,y=(1-anchor.y)*innerHeight/2
  // Do not turn a projected marker into a second hit target on top of a control.
  if(!docked){
    const safeTop=document.body.hasAttribute('data-quiz')?154:97
    const safeBottom=innerHeight-(innerHeight<480?105:145)
    if(x<24||x>innerWidth-24||y<safeTop||y>safeBottom||
       (y>innerHeight-245&&(x<135||x>innerWidth*.45))){
      notes.hidden=true
      return
    }
  }
  notes.style.transform='translate3d('+Math.round(x-23)+'px,'+Math.round(y-23)+'px,0)'
}
const ray=new T.Raycaster()
const portrait=()=>matchMedia('(max-width:760px) and (orientation:portrait)').matches
if(!connected){
  const button=document.createElement('button')
  button.id='explore'
  button.className='venue-explore'
  button.innerHTML=icon('compass')+'Explorar el bar'
  button.onclick=explore
  document.body.append(button)
}
const night=nightPanel(()=>live,connected?window.parent:window,()=>tour.pause())
const mystery=withTagger(visitor(night),night)
const board=connected?poolList(()=>live,()=>tour.pause()):null
const details=venueActions(()=>live?.lang==='en'?'en':'es',()=>tour.pause(),()=>enter(),connected?()=>live?.stats():null,night,board,()=>tour.streetWalk())
const viewportHost=connected?window.parent:window
const basics=createBasics(()=>live?.lang,()=>open?showList('search'):enter(true),viewportHost)
const guideButton=document.createElement('button')
guideButton.id='guide-help'
guideButton.textContent='Guía rápida'
guideButton.onclick=()=>{tour.pause();basics.start()}
el('help').prepend(guideButton)
const fans=fanSecret(room,()=>tour.pause(),()=>tour.invalidate())
const meeting=connected?meet(()=>live,icon,guests,()=>{tour.pause();tour.invalidate()},type=>tour.meetAt(type),
  ()=>!open&&!details.active()&&!night.active()&&!fans.open()&&!board?.active()&&!basics.open,()=>tour.invalidate()):null
const tour=attachStation({
  group,hero,walk,danceAt,positionNotes,mystery,spray:details.spray,
  splash(){night.notify(live?.lang==='en'?'Staff only! 💦':'¡Solo personal! 💦')},
  position(x,z){
    // The street extension uses its shared meeting point.
    const away=beyondCadis(x,z)
    inPassage=z>=20||away
    if(away){live?.onMove?.(62,-4);return}
    live?.onMove?.(x,z)
  },
  active:()=>open||details.active()||night.active()||fans.open()||board?.active()||basics.open,
  streetPaused:()=>live?.paused||live?.overlayOpen||document.querySelector('.meet-wheel:not([hidden]),.meet-note:not([hidden]),#help:not([hidden])'),
  tick(now,camera,dirty,arrivalYaw){
    if(dirty)details.update(camera)
    const dropping=fans.tick(now)
    const moving=guests?.tick(now,camera,dirty,hero,arrivalYaw)
    reactBar?.position(camera)
    meeting?.update(camera)
    return danceAt(now)||moving||dropping
  },
  interaction(camera,player,tableAction){
    if(tour.zoomed)return {label:t('Salir del zoom'),run:()=>tour.focusTV()}
    const paper=fans.action(player)
    if(paper)return paper
    const point=new T.Vector3()
    let best=null,score=Infinity
    function consider(position,limit,label,run){
      const d=player.distanceTo(position)
      if(d>limit)return
      point.copy(position).project(camera)
      if(point.z<0||point.z>1||Math.abs(point.x)>.91||Math.abs(point.y)>.78)return
      const rank=d+Math.hypot(point.x,point.y)*3
      if(rank<score){score=rank;best={label,run}}
    }
    details.nearby(consider)
    if(best)return best
    if(tableAction)return tableAction
    consider(group.localToWorld(new T.Vector3(0,1.22,.33)),8,t('Abrir jukebox'),()=>enter(true))
    if(tv)consider(tv.position,8.7,t('Ampliar TV'),()=>tour.focusTV())
    guests?.nearby((pos,id,name)=>consider(pos,4.6,t('Ver a')+' '+name,()=>meeting.select(id)))
    return best
  },
  view:index=>[
    [-.18,1.78,Math.PI-.055,-.035],
    [1.25,4.29,-.94,-.13,.53],
    [-.54,11.44,-.24,-.1],
    [.10,15.92,1.072,.015],
  ][index],
  compose(camera){
    if(quick||!open)return
    dock()
    const small=portrait()
    const avail=innerHeight-(small?(connected?432:384):85)
    const area=Math.max(132,Math.min(avail*.9,innerWidth*(small ? .9 : .473)))
    const offsetX=small ? -innerWidth*.036 : innerWidth*.182
    const y=small?70+avail*.48:innerHeight*.493
    const eye=group.localToWorld(new T.Vector3(small ? .29 : .57,1.55,3.29))
    const target=group.localToWorld(new T.Vector3(0,1.173,.34))
    camera.position.copy(eye)
    camera.lookAt(target)
    camera.fov=2*Math.atan((1.24*innerHeight/area)/eye.distanceTo(target))*180/Math.PI
    camera.setViewOffset(innerWidth,innerHeight,offsetX,innerHeight/2-y,innerWidth,innerHeight)
    hero.position.x=small ? -.698 : -.716
    hero.scale.setScalar(small ? .98 : 1.04)
  },
  hit(event,camera){
    if(quick)return false
    ray.setFromCamera({x:event.clientX/innerWidth*2-1,y:1-event.clientY/innerHeight*2},camera)
    if(!open&&mystery.tap(ray,hero,tour.punch))return true
    // Test only the active body. The contact shadow belongs to the walkable floor.
    if(hero.visible&&live?.openSelf&&ray.intersectObjects(hero.children.filter(o=>o.isGroup&&o.visible),true).length){
      tour.pause()
      live.openSelf()
      return true
    }
    if(!open&&inPassage)return false
    if(!open&&guests?.hit(ray))return true
    if(!open&&hero.position.z< -3.2&&Math.abs(hero.position.x)>4)return false
    if(!open&&!tour.zoomed&&fans.tap(ray,camera))return true
    if(!open&&!tour.zoomed&&details.hit(ray,camera))return true
    if(!open&&tv?.hit(ray)&&camera.position.z>11){tour.focusTV();return true}
    if(!ray.intersectObject(cabinet,true).length)return false
    if(open)showList('search')
    else enter(true)
    return true
  },
})
function enter(direct=false){
  open=true
  guests?.dock()
  live?.showMusic(true)
  if(!connected)el('explore').hidden=false
  quick=direct
  document.body.classList.add('active')
  hero.visible=!quick||!tour.zoomed
  el('info').setAttribute('aria-expanded','false')
  tour.show()
  if(quick)showList('search')
  else home()
}
function explore(){
  remember()
  document.activeElement?.blur()
  if(!open)return
  open=false
  updateSearchLayout()
  live?.showMusic(false)
  if(!connected)el('explore').hidden=true
  quick=false
  hero.visible=true
  document.body.classList.remove('active')
  el('info').hidden=false
  tour.explore()
  shortcut.focus({preventScroll:true})
}
const en=()=>live?.lang==='en'
const say=(es,eng)=>en()?eng:es
const places={}
let receipt=null,notice='',hold=false,dirty=false,swipe
let searchRevision=0
function remember(){
  if(mode==='search'&&term.trim()&&document.activeElement===el('query'))savedSearches(live?.session,term)
  if(el('tracks'))places[mode]={scroll:el('tracks').scrollTop,limit}
}
function action(text,fn){
  const button=document.createElement('button')
  button.className='music-action'
  button.textContent=text
  button.onclick=fn
  return button
}
function line(parent,text){
  const p=document.createElement('div')
  p.className='music-detail'
  p.textContent=text
  parent.append(p)
  return p
}
function countdown(){
  const target=panel.querySelector('[data-time]')
  if(!target)return
  const time=live?.isBridgeActive&&live.nowPlaying?.title&&remainingTime(live.nowPlaying,live.getServerTime())
  target.textContent=time?' · '+time+(mode==='home'?'':say(' restantes',' left')):''
}
setInterval(countdown,1000)
function helpVotes(target){
  const dlg=document.createElement('dialog')
  dlg.className='bar-dialog vote-help'
  const heading=document.createElement('h2')
  const move=target&&votes.size>=maxV&&queue.has(target)&&!votes.has(target)
  heading.textContent=move?say('Mover voto a ','Move vote to ')+songs.find(x=>x.id===target)?.song:say('Votos y propuestas','Votes and requests')
  dlg.append(heading)
  const close=action('×',()=>dlg.close())
  close.className='dismiss';close.ariaLabel=say('Cerrar','Close')
  dlg.append(close)
  line(dlg,balanceText(en(),maxP-proposals.size,maxV-votes.size))
  if(move){
    line(dlg,say('Elige el voto que quieres mover. Si falla el cambio, se mantiene el original.','Pick a vote to move. If the change fails, your original vote stays in place.'))
    for(const id of votes){
      const song=songs.find(s=>s.id===id)
      if(!song)continue
      dlg.append(action(say('Mover desde ','Move from ')+song.song,async()=>{
        for(const b of dlg.querySelectorAll('button'))b.disabled=true
        const moved=await submit('vote',target,id)
        if(!moved&&el('tracks'))render(say('No se pudo mover el voto. Revisa la cola.','Could not move the vote. Check the queue.'))
        dlg.close()
      }))
    }
  }
  line(dlg,say('Proponer añade un voto inicial. Puedes dar otro con Votar. Retirar tu propuesta conserva los votos adicionales. Recuperas cada voto o propuesta al retirarlo o cuando suena.','A request starts with one vote. You can add another. Withdrawing your request keeps additional votes. You get each credit back on removal or playback.'))
  line(dlg,say('Las misiones dan hasta 14 votos extra. Acertar la trivia te da 2 votos y 1 propuesta.','Earn up to 14 extra votes from missions. A correct trivia answer gives you 2 votes and 1 request.'))
  dlg.append(action(t('Misiones de la noche'),()=>{dlg.close();night.show()}))
  if(live.registered)dlg.append(action('Trivia',()=>{dlg.close();live.trivia()}))
  else dlg.append(action(say('Regístrate · 10 votos, 6 propuestas y trivia','Sign up · 10 votes, 6 requests and trivia'),()=>{dlg.close();live.register()}))
  dlg.onclose=()=>dlg.remove()
  document.body.append(dlg);dlg.showModal()
}
function confirmWithdrawal(id,title,voted,run){
  const dlg=document.createElement('dialog')
  dlg.className='bar-dialog vote-help'
  const heading=document.createElement('h2')
  heading.textContent=say('¿Retirar tu propuesta?','Withdraw your request?')
  dlg.append(heading)
  line(dlg,title)
  line(dlg,say('Recuperas una propuesta. ','You get one request back. ')+
    (voted?say('Tu voto extra se mantiene.','Your extra vote stays.'):
      count(id)>1?say('Los demás votos se mantienen.','Other votes stay.'):say('Si nadie más vota, saldrá de la cola.','If nobody else votes, it leaves the queue.')))
  dlg.append(action(say('Cancelar','Cancel'),()=>dlg.close()),action(say('Retirar propuesta','Withdraw request'),()=>{dlg.close();run('withdraw')}))
  dlg.onclose=()=>dlg.remove()
  document.body.append(dlg);dlg.showModal()
}
function listIntro(list){
  if(live&&(live.catalogLoading||live.catalogError||!live.online||!live.isBridgeActive)){
    const msg=live.catalogLoading?say('Cargando canciones…','Loading songs…'):
      !live.online?say('Sin conexión. Puedes consultar el catálogo guardado.','Offline. You can browse cached songs.'):
      live.catalogError?say('No se pudo actualizar el catálogo.','Could not update the catalogue.'):
      live.connection==='checking'?say('Comprobando conexión con Kodi…','Checking Kodi connection…'):
      say('La música está desconectada.','Music is offline.')
    line(list,msg)
    if(!live.catalogLoading)list.append(action(say('Reintentar','Retry'),()=>live.retryCatalog()))
  }
  if(mode==='song'&&live){
    const status=requestStatus(live)
    if(status){
      const card=document.createElement('div')
      card.className='request-status'
      const name=document.createElement('strong')
      name.textContent=status.title+' · '+status.label
      card.append(name)
      line(card,status.detail)
      const played=playedRequest(live)
      const song=played&&songs.find(s=>s.id===played.id)
      if(song){
        const label=say('Compartir historia','Share story')+(status.id===song.id?'':' · '+song.song)
        const button=action(label,()=>songStory(song,played.at,en()))
        button.classList.add('share-song')
        card.append(button)
      }
      list.append(card)
    }
  }
  if(mode==='search'&&!term.trim()){
    const recent=savedSearches(live?.session)
    if(!recent.length)return
    const box=document.createElement('div')
    box.className='recents'
    box.append(say('Recientes','Recent'))
    for(const q of recent)box.append(action(q,()=>{
      const input=el('query')
      input.value=q;input.oninput();input.blur();savedSearches(live.session,q)
    }))
    box.append(action(say('Borrar','Clear'),()=>{savedSearches(live.session,null);render()}))
    list.append(box)
  }
  if(mode==='song'&&live)list.append(action(say('Mi noche','My night'),()=>live.summary()))
  if(mode==='queue'){
    const intro=line(list,say('Al acabar suena la más votada. En empate gana la que entró antes.','Most votes plays next. First in wins ties.'))
    const time=document.createElement('span')
    time.dataset.time='';intro.append(time);countdown()
  }
}
function showReceipt(){
  const box=el('notice')
  box.replaceChildren()
  if(!receipt){box.textContent=t(notice);return}
  const id=receipt,rank=rankInfo(live.order,id)
  const title=songs.find(s=>s.id===id)?.song||''
  line(box,say('En cola · ','Queued · ')+title+(rank?' · '+rankText(rank,en()):''))
  if(rank&&!votes.has(id))box.append(action(say('Votar mi canción','Vote for my song'),()=>votes.size>=maxV?helpVotes(id):submit('vote',id)))
  box.append(action(say('Ver cola','View queue'),()=>{
    showList('queue')
    if(rank?.position>limit){limit=rank.position;render()}
    const focusRow=()=>el('vote'+id)?.closest('.track')?.scrollIntoView({block:'center'})
    focusRow()
    requestAnimationFrame(focusRow)
  }))
}
// Keep the exact row under the fingertip until the browser has dispatched click.
let releaseTimer
panel.addEventListener('pointerdown',e=>{
  if(e.target.closest('#tracks,#notice,.balance')){
    clearTimeout(releaseTimer);hold=true
  }
})
panel.addEventListener('click',()=>{hold=false},true)
function release(){
  clearTimeout(releaseTimer)
  releaseTimer=setTimeout(()=>{
    hold=false
    if(dirty&&el('tracks'))render(notice)
    dirty=false
  },40)
}
for(const type of ['pointerup','pointercancel','blur'])window.addEventListener(type,release)
panel.addEventListener('touchstart',e=>{
  swipe=e.touches.length===1&&e.target.closest('#tracks')&&!e.target.closest('.recents')?e.touches[0]:null
},{passive:true})
panel.addEventListener('touchend',e=>{
  if(!swipe)return
  const dx=e.changedTouches[0].clientX-swipe.clientX,dy=e.changedTouches[0].clientY-swipe.clientY
  swipe=null
  const tabs=['search','queue','heart'],i=tabs.indexOf(mode)
  const next=tabs[i+(dx<0?1:-1)]
  if(i>=0&&next&&Math.abs(dx)>Math.max(58,Math.abs(dy)*1.6)){
    if(e.cancelable)e.preventDefault()
    showList(next,false)
  }
},{passive:false})
function back(){
  const dlg=[...document.querySelectorAll('dialog[open]')].at(-1)
  if(dlg?.classList.contains('road-scene'))dlg.dispatchEvent(new Event('cancel',{cancelable:true}))
  else if(dlg)dlg.close()
  else if(el('info').getAttribute('aria-expanded')==='true')el('info').click()
  else if(!open)enter()
  else if(quick)explore()
  else if(mode!=='home')home()
  else return false
  return true
}
function layered(){return !open||mode!=='home'||!!document.querySelector('dialog[open],#info[aria-expanded=true]')}
function home(){
  remember();receipt=null
  mode='home'
  updateSearchLayout()
  panel.innerHTML=`
    <h1>${t('¿Qué ponemos?')}</h1>
    <div class="now"><div class="vinyl"></div><div><small>SONANDO AHORA</small><strong></strong><div class="caption"></div></div><button id="guide-home">${t('Guía rápida')}</button></div>
    ${connected?'<div class="reactions" role="group" hidden></div>':''}
    <div class="options">
    <button class="primary" data-tab="search">${icon('search')}${t(titles.search)}${icon('arrow')}</button>
    <button class="menu queue" data-tab="queue">${icon('queue')}${t(titles.queue)}<span></span></button>
    <button class="menu" data-tab="heart">${icon('heart')}${t(titles.heart)}</button>
    <button class="menu" data-tab="song">${icon('song')}${t(titles.song)}</button>
    ${connected?'<button class="menu" id="missions"><span>✦</span>'+t('Misiones de la noche')+'<em>'+say('Hasta +14','Up to +14')+'</em></button><button class="menu" id="extras">'+icon('stats')+t('Actividad, trivia y más')+icon('arrow')+'</button>':''}
    </div>`
  reactBar?.mount(panel)
  el('guide-home').onclick=basics.start
  if(connected)el('missions').onclick=()=>night.show()
  if(connected)el('extras').onclick=()=>live?.openFull()
  updateNow()
  panel.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>showList(b.dataset.tab))
  panel.scrollTop=0
}
function updateNow(){
  reactBar?.update(panel)
  panel.querySelector('strong').textContent=current.song
  panel.querySelector('.caption').textContent=current.artist
  const label=panel.querySelector('.now small')
  label.textContent=current.status||'SONANDO AHORA'
  label.insertAdjacentHTML('beforeend','<span data-time></span>')
  countdown()
  panel.querySelector('.queue span').textContent=queue.size+' '+t('en cola')
  const mine=panel.querySelector('[data-tab=song]')
  const status=requestStatus(live)
  if(status){
    const name=document.createElement('b'),detail=document.createElement('small')
    name.textContent=status.title
    detail.textContent=status.label+(status.more?' · +'+status.more:'')
    const text=document.createElement('span')
    text.append(name,detail)
    const note=mine.querySelector('svg')
    mine.replaceChildren(...(note?[note]:[]),text)
    mine.dataset.status=status.type
    mine.ariaLabel=t(titles.song)+' · '+status.title+' · '+detail.textContent
    mine.title=mine.ariaLabel
  }else if(mine.dataset.status){
    delete mine.dataset.status
    mine.innerHTML=icon('song')+t(titles.song)
    mine.removeAttribute('aria-label');mine.removeAttribute('title')
  }

}
function librarySwitch(){
  return '<div class="library-switch" role="group">'+
    ['search','queue'].map(view=>'<button type="button" data-view="'+view+'" aria-controls="tracks" aria-pressed="'+(view===mode)+'">'+
      icon(view)+'<span></span>'+(view==='queue'?'<b></b>':'')+'</button>').join('')+'</div>'
}
function showList(next,focusSearch=true){
  hold=false;dirty=false
  remember();receipt=null
  el('query')?.blur()
  mode=next
  limit=places[next]?.limit||60
  panel.innerHTML=`
    <div class="top"><button class="flat" id="back" aria-label="Volver a la jukebox">${icon('back')}</button>${mode==='search'||mode==='queue'?librarySwitch():'<h2>'+titles[mode]+'</h2>'}
    <button class="flat" id="close" aria-label="Volver al bar">${icon('close')}</button></div>
    ${mode==='search'?'<input id="query" type="search" enterkeyhint="search" aria-label="Buscar canción o artista" placeholder="Canción o artista" autocomplete="off" autocapitalize="none" spellcheck="false">':''}
    <div class="balance"></div>
    <div id="tracks"></div>
    <div id="notice" role="status"></div>`
  updateSearchLayout()
  for(const button of panel.querySelectorAll('[data-view]')){
    // Don't let input blur move the switch between pointerdown and click.
    button.onpointerdown=e=>e.preventDefault()
    button.onclick=()=>{
      const view=button.dataset.view
      if(view!==mode)showList(view)
      else if(view==='search')el('query').focus({preventScroll:true})
      else el('tracks').scrollTop=0
    }
  }
  el('back').onclick=()=>{
    if(quick)return explore()
    home()
    panel.querySelector('[data-tab="'+next+'"]').focus()
  }
  if(mode==='search'){
    const query=el('query')
    query.value=term
    query.oninput=()=>{
      searchRevision++
      receipt=null
      term=query.value
      limit=60
      render()
      el('tracks').scrollTop=0
    }
    const clear=el('close')
    clear.onpointerdown=e=>e.preventDefault()
    clear.onclick=()=>{
      query.value=''
      query.oninput()
      query.focus({preventScroll:true})
    }
    query.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing){e.preventDefault();query.blur()}
    }
    query.onchange=()=>savedSearches(live?.session,term)
    if(focusSearch)query.focus({preventScroll:true})
    // Selecting the previous query on focus opens the native copy menu on phones.
    if(matchMedia('(pointer:coarse)').matches)query.setSelectionRange(term.length,term.length)
    else query.select()
  }else{
    el('close').onclick=explore
    const target=panel.querySelector('[data-view=queue]')||el('back')
    target.focus({preventScroll:true})
  }
  render()
  el('tracks').scrollTop=places[next]?.scroll||0
  panel.scrollTop=0
}
function act(id,kind){
  const n=songs[id].song
  if(kind==='withdraw'){
    proposals.delete(id)
    queue.delete(id)
    render('Propuesta retirada · '+n)
  }else if(kind==='unvote'){
    votes.delete(id)
    render('Voto retirado · '+n)
  }else if(queue.has(id)){
    if(votes.size>=maxV){el('notice').textContent='Retira un voto para votar otra canción.';return}
    votes.add(id);render('Has votado · '+n)
  }else{
    if(proposals.size>=maxP){el('notice').textContent='Retira una propuesta para añadir otra.';return}
    proposals.add(id);queue.set(id,1);render('Añadida a la cola · '+n)
  }
}
function render(message=''){
  if(hold){dirty=true;notice=message;return}
  dirty=false
  const list=el('tracks'),scroll=list.scrollTop,focus=document.activeElement?.id
  const switcher=panel.querySelector('.library-switch')
  if(switcher){
    switcher.ariaLabel=say('Música','Music')
    switcher.querySelector('[data-view=search] span').textContent=say('Buscar','Search')
    switcher.querySelector('[data-view=queue] span').textContent=say('Cola','Queue')
    switcher.querySelector('b').textContent=queue.size
  }else panel.querySelector('h2').textContent=t(titles[mode])
  el('back').ariaLabel=t(quick?'Volver al bar':'Volver a la jukebox')
  el('close').ariaLabel=mode==='search'?say('Borrar búsqueda','Clear search'):t('Volver al bar')
  el('close').title=el('close').ariaLabel
  if(el('query')){
    el('query').placeholder=t('Canción o artista')
    el('query').ariaLabel=t('Buscar canción o artista')
  }
  const balance=balanceText(en(),maxP-proposals.size,maxV-votes.size)
  panel.querySelector('.balance').replaceChildren(live?action(balance+'  ⓘ',()=>helpVotes()):balance)
  const rows=mode==='search'?searchMusic(songs.filter(s=>!s.hidden),term):songs.filter(({id})=>{
    if(mode==='queue')return queue.has(id)
    if(mode==='heart')return fav.has(id)
    if(mode==='song')return proposals.has(id)||votes.has(id)
    return false
  })
  if(mode==='queue'||mode==='song'){
    const order=[...queue.keys()]
    rows.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id))
  }
  const old=new Map()
  if(mode==='queue'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
    for(const node of list.querySelectorAll('.track'))old.set(node.dataset.id,node.offsetTop)
  list.replaceChildren()
  listIntro(list)
  if(!rows.length&&!(live&&(live.catalogLoading||live.catalogError||!live.online||mode==='song'&&requestStatus(live)))){
    const p=document.createElement('p')
    p.textContent=t({search:connected?'No hay coincidencias en el catálogo.':'Sin resultados en el catálogo de prueba.',heart:'Toca el corazón de una canción para guardarla aquí.',song:'Aquí verás las canciones que propongas o votes.',queue:'La cola está vacía.'}[mode])
    list.append(p)
    if(mode!=='search'){
      const find=document.createElement('button')
      find.className='primary';find.textContent=t(titles.search);find.onclick=()=>showList('search')
      list.append(find)
    }else if(connected&&term.trim()){
      const suggest=document.createElement('button')
      suggest.className='primary';suggest.id='suggest';suggest.textContent=t('Sugerir canción')
      suggest.onclick=()=>live.openFull(term)
      list.append(suggest)
    }
  }
  for(const row of rows.slice(0,limit)){
    const {id,song,artist}=row,div=document.createElement('div')
    const queued=queue.has(id),proposed=proposals.has(id),voted=votes.has(id)
    const kind=trackAction(queued,proposed,voted)
    const removing=kind==='unvote'||kind==='withdraw'
    const run=action=>connected?submit(action,id):act(id,action)
    div.className='track'+(proposed?' own-track':'')
    div.dataset.id=id
    div.innerHTML='<div><strong></strong><span class="caption"></span></div><button class="flat heart">'+icon('heart')+'</button><button class="vote"></button>'
    const rank=live&&queued&&rankInfo(live.order,id)
    div.querySelector('strong').textContent=(mode==='queue'&&rank?'#'+rank.position+'  ':'')+song
    div.querySelector('.caption').textContent=artist+(queue.has(id)?' · '+count(id)+' '+t(count(id)===1?'voto':'votos'):'')
    if(live&&live.delays?.[id]>live.now)line(div.firstElementChild,say('En espera · Se conservan los votos','On hold · Votes kept'))
    else if(rank&&proposed&&receipt!==id&&mode!=='song')line(div.firstElementChild,mode==='queue'?rankText(rank,en()).split(' · ')[1]:rankText(rank,en()))
    const heart=div.querySelector('.heart'),vote=div.querySelector('.vote')
    heart.id='heart'+id;vote.id='vote'+id
    heart.setAttribute('aria-pressed',String(fav.has(id)))
    heart.setAttribute('aria-label',t('Favorita')+' · '+song)
    heart.disabled=connected&&(!live?.ready||pending.has(id))
    heart.onclick=()=>{if(connected)return submit('favorite',id);if(!fav.delete(id))fav.add(id);render()}
    if(proposed&&queued){
      const badge=document.createElement('button')
      badge.className='my-request'
      badge.textContent=say('Retirar propuesta','Withdraw request')
        badge.id='withdraw'+id
        badge.disabled=pending.has(id)||(connected&&!live?.ready)
        badge.setAttribute('aria-label',t('Retirar propuesta')+' · '+song)
        badge.title=t('Retirar propuesta')
        badge.onclick=()=>confirmWithdrawal(id,song,voted,run)
      div.firstElementChild.append(badge)
    }
    const reason=connected?restriction(live,id,removing,queued):row===current?'Sonando':''
    const label={vote:'Votar',unvote:'Votada',proposal:'Proponer',withdraw:'Retirar'}[kind]
    vote.textContent=pending.has(id)?'…':voted&&!reason?say('Quitar voto','Unvote'):t(reason||label)
    vote.setAttribute('aria-label',t(reason||(voted?'Retirar voto':label))+' · '+song)
    if(queued)vote.setAttribute('aria-pressed',String(voted))
    if(!reason&&!pending.has(id))vote.dataset.action=kind
    if(voted)vote.title=t('Retirar voto')
    vote.disabled=!!reason||pending.has(id)
    vote.onclick=()=>run(kind)
    if(reason==='Límite'&&!pending.has(id)){
      vote.disabled=false
      vote.textContent=queued?say('Mover voto','Move vote'):say('Sin cupo','No slots')
      vote.ariaLabel=vote.textContent+' · '+song
      vote.onclick=()=>helpVotes(id)
    }
    list.append(div)
  }
  if(rows.length>limit){
    const more=document.createElement('button')
    more.className='flat';more.textContent=t('Mostrar más')+' · '+(rows.length-limit)
    more.onclick=()=>{limit+=60;render()}
    list.append(more)
  }
  if(focus)el(focus)?.focus({preventScroll:true})
  list.scrollTop=scroll
  for(const node of list.querySelectorAll('.track')){
    const delta=old.get(node.dataset.id)-node.offsetTop
    if(delta)node.animate([{transform:'translateY('+delta+'px)'},{transform:'none'}],{duration:210,easing:'ease-out'})
  }
  notice=message
  showReceipt()
}
const pending=new Set()
async function submit(kind,id,from){
  if(pending.has(id)||!live)return
  const revision=searchRevision,origin=mode
  receipt=null
  if(mode==='search'){savedSearches(live.session,term);el('query')?.blur()}
  pending.add(id)
  render('Guardando…')
  let result
  try{result=await live.act(kind,id,from)}
  finally{
    pending.delete(id)
    if(el('tracks')&&(revision!==searchRevision||origin!==mode)){
      // Refresh the row without restoring a receipt from an earlier search.
      render(result?notice:say('No se pudo confirmar. Revisa la cola.','Could not confirm. Check the queue.'))
    }else if(el('tracks')){
      const message={favorite:'Favoritas actualizadas',withdraw:'Propuesta retirada',unvote:'Voto retirado',proposal:'Añadida a la cola',vote:'Voto registrado'}
      if(result==='proposal')receipt=id
      render(result?message[typeof result==='string'?result:kind]:'No se pudo confirmar. Revisa la cola.')
    }
  }
  return !!result
}
shortcut.onclick=()=>enter(true)
let compactSearch=false
function updateSearchLayout(){
  const active=compactSearch&&open&&(mode==='search'||mode==='queue')
  document.documentElement.toggleAttribute('data-compact-search',active)
  if(connected)viewportHost.document.documentElement.toggleAttribute('data-compact-search',active)
}
const stopViewport=watchViewport(viewportHost,({height,gap,compact})=>{
  document.documentElement.style.setProperty('--bar-keyboard',gap+'px')
  panel.style.setProperty('--keyboard',gap+'px')
  panel.style.setProperty('--visible',height+'px')
  panel.toggleAttribute('data-short',height<350)
  compactSearch=compact
  updateSearchLayout()
})
// Some phones discard a background tab while locked. Restore only this tab and session.
function savePlace(){
  if(!live?.session)return
  remember()
  try{sessionStorage.setItem('catrina.place',JSON.stringify({uid:live.session,at:Date.now(),open,mode,quick,term,places}))}catch{}
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)savePlace()
  else {release();countdown();tour.invalidate()}
})
let restored=false
function restorePlace(){
  if(restored||!live?.ready||!songs.length)return
  restored=true
  try{
    const place=JSON.parse(sessionStorage.getItem('catrina.place'))
    sessionStorage.removeItem('catrina.place')
    if(!place||place.uid!==live.session||Date.now()-place.at>7200000||mode!=='home'||!open)return
    Object.assign(places,place.places)
    term=place.term||''
    if(!place.open)explore()
    else if(['search','queue','heart','song'].includes(place.mode)){
      quick=place.quick
      showList(place.mode,false)
    }
  }catch{}
}
addEventListener('pagehide',event=>{
  savePlace()
  if(event.persisted)return
  stopViewport()
})
addEventListener('keydown',e=>{
  if(e.code==='Escape'&&open&&!basics.open&&!night.active()&&!document.querySelector('dialog[open]')){
    if(quick||mode==='home')explore()
    else home()
  }
})
enter()
if(connected){
  const tools=document.querySelector('.tools')
  for(const [id,title,label,action] of [['stats','Estadísticas de canciones','Ranking',()=>live.stats()],['account','Iniciar sesión','Entrar',()=>live.account()],['people','Gente e invitaciones','Gente',()=>live.openSocial()]]){
    const button=document.createElement('button')
    button.id=id;button.title=title;button.setAttribute('aria-label',id==='stats'?'Ranking de canciones y estadísticas':title)
    button.innerHTML=icon(id)+'<span>'+label+'</span>';button.onclick=action;button.disabled=true
    tools.prepend(button)
  }
  el('info').hidden=false
  el('info').setAttribute('aria-label','Ayuda')
  el('info').setAttribute('aria-controls','help')
  el('info').insertAdjacentHTML('beforeend','<span>Ayuda</span>')
  el('fs').append('Pantalla completa')
  el('help').append(el('fs'))
  const languages=document.createElement('div')
  languages.id='languages'
  languages.innerHTML='<button lang="es" title="Español">ESP</button><button lang="en" title="English">ENG</button>'
  document.querySelector('.mark small').replaceWith(languages)
  for(const button of languages.children)button.onclick=()=>live?.changeLang(button.lang)
  const labels=[...document.querySelectorAll('nav button,#tip,#guide-help,#help strong,#help p,#help a,#fs,#info span,#stats span,#people span')]
    .map(node=>[node.lastChild,node.lastChild.textContent])
  const accessible=[...document.querySelectorAll('nav,#pad,#return,#people,#stats,#info,#fs')]
    .map(node=>[node,node.getAttribute('aria-label')])
  const classic=el('help').querySelector('a')
  if(classic)classic.onclick=e=>{
    e.preventDefault()
    el('info').click()
    live?.openFull()
  }
  function applyLanguage(){
    document.documentElement.lang=live.lang
    for(const button of languages.children)button.setAttribute('aria-pressed',String(button.lang===live.lang))
    for(const [text,label] of labels)text.textContent=t(label)
    for(const [node,label] of accessible){
      node.setAttribute('aria-label',t(label))
      if(node.title)node.title=t(label)
    }
    if(mode==='home')home()
  }
  // Same-origin srcdoc only. React owns the authenticated session and all writes.
  window.catrinaViewer={explore,back,layered,sync(next){
    const old=live
    live=next
    board?.sync()
    night.sync()
    if(next.tracks!==old?.tracks)songs=next.tracks.map(row=>({...displayTrack(row),hidden:row.hidden}))
    const {track,progress,playing}=playback(next)
    if(next.connection==='checking'){track.song=say('Comprobando conexión…','Checking connection…');track.artist='Kodi'}
    track.status=t(track.status)
    if(!playing&&next.connection!=='checking'){track.song=t(track.song);track.artist=t(track.artist)}
    current=track
    refresh(track);tv.update(track,progress)
    guests.sync(next,playing);equip(next.equipped)
    celebrate(next.ownLeader,playing&&requestStatus(next)?.type==='playing')
    reactBar.sync(playing&&requestStatus(next)?.type==='playing')
    meeting.sync(old)
    if(open)guests.dock()
    setPatch(next.backPatch,()=>tour.invalidate())
    queue=new Map(next.queue)
    fav=new Set(next.favorites);proposals=new Set(next.userProposals);votes=new Set(next.userVotes)
    maxP=next.maxProposals;maxV=next.maxVotes
    if(old?.session&&old.session!==next.session){
      document.querySelector('.song-story')?.close()
      searchRevision++
      term='';receipt=null;notice=''
      for(const key of Object.keys(places))delete places[key]
      if(el('query'))el('query').value=''
      panel._last=null
    }
    if(next.lang!==old?.lang)applyLanguage()
    restorePlace()
    el('account').disabled=false
    el('account').setAttribute('aria-label',next.registered?t('Mi perfil'):say('Cuenta · Iniciar sesión','Account · Sign in'))
    el('account').title=el('account').getAttribute('aria-label')
    el('account').querySelector('span').textContent=next.registered?t('Perfil'):say('Cuenta','Account')
    el('stats').disabled=false
    el('people').disabled=!next.socialEnabled
    el('people').dataset.count=next.stale?'!':String(next.pending||next.people.length||'')
    el('people').classList.toggle('has-invite',!!next.pending)
    if(mode==='home')updateNow()
    else {
      if(receipt&&old?.order.some(s=>s.id===receipt)&&!queue.has(receipt)){receipt=null;notice=''}
      const signature=JSON.stringify([next.lang,next.queue,next.favorites,next.userProposals,next.userVotes,maxP,maxV,next.ready,next.playing,next.isBridgeActive,next.cooldowns,next.catalogError,next.catalogLoading,next.online,next.connection,next.lastRequest,next.nowPlaying?.sessionStart,next.delays,Math.floor(next.now/60000)])
      if(signature!==panel._last||next.tracks!==old?.tracks){
        panel._last=signature
        render(next.lang===old?.lang?notice:'')
      }
    }
    tour.invalidate()
  }}
}
