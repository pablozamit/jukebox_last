import {quizAudience} from './djStage.mjs'
import { onAuthStateChanged } from 'firebase/auth'
import { collection, doc, limit, onSnapshot, orderBy, query } from 'firebase/firestore'
import { frequencyPath, readFrequency } from './tvFrequency.mjs'
import { auth, db } from './firebase'
import { tvRoster } from './tvRoster.mjs'
import skull from './tv-skull.svg'
import qr from './tv-code.svg'
import './tv.css'
import { tvFeed } from './tvFeed'
import { program } from './tvProgram'

function observe(render, signal) {
  let stop = () => undefined
  function connect() {
    stop()
    if (!auth.currentUser || document.hidden) return
    const sources = [
      query(collection(db, 'rooms/catrina/visitors'), orderBy('seen','desc'), limit(40)),
      collection(db, 'rooms/catrina/presence')
    ]
    const rows = [[], []], ready = [false,false]
    let retry, closed = false, previous = ''
    const sync = () => {
      if (closed) return
      const live = ready.every(Boolean) && navigator.onLine
      signal(live,live?quizAudience(...rows,Date.now()):0)
      const people = live ? tvRoster(...rows, Date.now()) : []
      const next = JSON.stringify(people)
      if (next !== previous) render(people)
      previous = next
    }
    const unsub = sources.map((source, i) => onSnapshot(source, {includeMetadataChanges:true}, snap => {
      ready[i] = !snap.metadata.fromCache
      rows[i] = snap.docs.map(doc => {
        const {x,z,seen,zone,expiresAt} = doc.data()
        return i === 0 ? {id:doc.id,x,z,seen:seen?.toMillis()} : {id:doc.id,zone,expiresAt}
      })
      sync()
    }, () => {
      if (closed) return
      ready[i] = false
      sync()
      retry ??= setTimeout(connect, 15000)
    }))
    const timer = setInterval(sync, 2000)
    stop = () => {
      if (closed) return
      closed = true
      unsub.forEach(fn => fn())
      clearInterval(timer)
      clearTimeout(retry)
      signal(false)
      render([])
    }
  }
  onAuthStateChanged(auth,connect)
  document.addEventListener('visibilitychange',connect)
  window.addEventListener('online',connect)
}

export async function startTV() {
  document.title = 'La Catrina · Jukebox TV'
  const root = document.getElementById('root')
  root.innerHTML = `
    <main class="cast">
      <div class="cast-stage" aria-hidden="true"></div>
      <header><img src="${skull}" alt="">La Catrina</header>
      <div class="cast-air" hidden></div>
      <section>
        <div class="cast-channel"><i></i><i></i><i></i><i></i><i></i>Jukebox</div>
        <h1></h1>
        <p></p>
      </section>
      <div class="cast-link">
        <img src="${qr}" alt="">
        jukebox-last.vercel.app
      </div>
    </main>`
  const stage = root.querySelector('.cast-stage')
  const badge = root.querySelector('.cast-air')
  window.catrinaLoad?.(100)
  // Only a dedicated local WebView2 display waits for the TV controller.
  const mode = new URLSearchParams(location.search).get('display')
  const host = ['es','en'].includes(mode) && window.chrome?.webview
  const params=new URLSearchParams(location.search)
  // TV preloads a slot up to 24 seconds early. Refresh just before air.
  async function quarterSlot(){
    if(!host||params.get('bridge')!=='3'||params.get('cue')!=='flame'||
       Date.now()<Date.parse('2026-12-28T20:43:00+01:00')||Date.now()>=Date.parse('2026-12-29T01:30:00+01:00'))return null
    try{
      const r=await fetch('/api/night',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action:'clock',tvFrame:'pool-quarters'}),signal:AbortSignal.timeout(3200)})
      const data=r.ok&&await r.json()
      return data?.quarters?data:null
    }catch{return null}
  }
  const slot=await quarterSlot()
  if(slot){
    const board=document.createElement('div')
    board.style.cssText='position:fixed;inset:0;background:#081717;cursor:none'
    board.setAttribute('aria-label','Torneo de bola 8')
    const shadow=board.attachShadow({mode:'open'})
    let begun=false,advance
    try{
      const {draw}=await import('./poolBoard.js')
      advance=draw(shadow,slot.score,slot.current,slot.lastGame)
      root.replaceChildren(board)
      await document.fonts.load('800 48px "Barlow Condensed"')
      const delay=slot.quarters-slot.now-2500
      if(delay>1000)setTimeout(async()=>{
        if(begun)return
        const update=await quarterSlot()
        if(!begun&&update?.quarters===slot.quarters&&(update.score!==slot.score||update.current!==slot.current||update.lastGame!==slot.lastGame)){
          try{ advance=draw(shadow,update.score,update.current,update.lastGame) }catch{ /* Keep the last valid draw. */ }
        }
      },delay)
    }catch{
      host.postMessage('unavailable')
      return
    }
    host.addEventListener('message',e=>{
      if(e.data!=='start'||begun)return
      begun=true
      host.postMessage('program:pool-quarters:10')
      host.postMessage('playing')
      const ping=setInterval(()=>host.postMessage('playing'),320)
      setTimeout(()=>clearInterval(ping),11000)
      advance?.()
    })
    host.postMessage('ready')
    return
  }

  const feed = tvFeed()

  const controller=host&&params.get('bridge')==='3'
  const options=controller?{cue:params.get('cue'),duration:Number(params.get('seconds')),quiz:Number(params.get('quiz')),
    report:(kind,duration)=>host.postMessage('program:'+kind+':'+duration)}:null
  const {story,start} = program(root,feed,host,options)
  let live = false, qrReady = false, enabled = !host
  if (host) {
    // The Windows viewer already closes on "offline". This also covers a pass
    // in progress, or an older bridge still polling at its original cadence.
    const stop = () => { enabled = false; host.postMessage('offline') }
    onSnapshot(doc(db, frequencyPath), {includeMetadataChanges:true}, snap => {
      if (snap.metadata.fromCache) return
      if (!readFrequency(snap)) stop()
      else enabled = true
    }, stop)
    const qrImage = root.querySelector('.cast-link img')
    qrImage.decode().then(() => { qrReady = true }).catch(() => {})
  }
  // Keep the address and QR usable even when WebGL is unavailable.
  try {
    const { startTour } = await import('../estudio/tvTour.js')
    const render = startTour(stage, story, host && {
      english: mode === 'en',
      online: () => live && qrReady && enabled && feed.ready(),
      notify: message => host.postMessage(message),
      listen: play => host.addEventListener('message', event => {
        if (event.data === 'start' && live && enabled && qrReady && feed.ready()) {
          if(!start(mode==='en')){host.postMessage(controller?'unavailable':'offline');return}
          play()
        }
      })
    })
    observe(render, (online,count=0) => {
      feed.setAudience(count)
      live = online
      badge.hidden = !online || !stage.childElementCount
    })
  } catch (error) {
    console.error('Vista 3D de TV', error)
    stage.replaceChildren()
    const started = performance.now()
    setInterval(() => story((performance.now()-started)/1000), 50)
  }
}
