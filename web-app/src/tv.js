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
  // One manual draw announcement. Normal rotation always uses cue=auto.
  if(host&&params.get('bridge')==='3'&&params.get('cue')==='map'&&
    Date.now()>=Date.parse('2026-12-28T20:10:00+01:00')&&Date.now()<Date.parse('2026-12-28T20:23:00+01:00')){
    const poster=new Image()
    poster.src='/pool-draw-2812.png'
    poster.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:contain;background:#081717;cursor:none'
    poster.alt='Torneo de bola 8 · Sorteo en 10 minutos'
    try{await poster.decode()}catch{host.postMessage('unavailable');return}
    root.replaceChildren(poster)
    let ready=false,begun=false,stopped=false
    host.addEventListener('message',e=>{
      if(e.data!=='start'||!ready||begun||stopped)return
      begun=true
      host.postMessage('program:pool-draw:60')
      const start=performance.now()
      let last=-500
      function frame(){
        if(stopped)return
        const elapsed=performance.now()-start
        if(elapsed-last>=300){host.postMessage('playing');last=elapsed}
        if(elapsed<60400)requestAnimationFrame(frame)
      }
      frame()
    })
    onAuthStateChanged(auth,user=>{
      if(!user)return
      onSnapshot(doc(db,frequencyPath),{includeMetadataChanges:true},snap=>{
        if(snap.metadata.fromCache||stopped)return
        if(!readFrequency(snap)){stopped=true;host.postMessage('offline');return}
        if(!ready){ready=true;host.postMessage('ready')}
      },()=>host.postMessage('offline'))
    })
    return
  }

  const feed = tvFeed()
  const params=new URLSearchParams(location.search)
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
