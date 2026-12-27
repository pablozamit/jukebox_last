import {visitorKey} from './guestPresence.mjs'
import {samePlay} from './djStage.mjs'
import {auth,db} from './firebase'
import {doc,onSnapshot} from 'firebase/firestore'
import {Compass} from 'lucide-react'
import {createPortal} from 'react-dom'
import {createRoot} from 'react-dom/client'
import {useEffect, useMemo, useRef, useState} from 'react'
import App from './App'
import {ThemeProvider} from './ThemeContext'
import {ToastProvider} from './Toast'
import SocialMapPanel from './SocialMapPanel'
import {IS_LOCAL_DEMO, SOCIAL_MAP_ENABLED} from './firebase'
import {resolveSongId} from './appLogic'
import './index.css'
import '../estudio/explore.css'
import {watchViewport} from '../estudio/searchViewport.mjs'

window.catrinaLoad?.(43,'Buscando el catálogo…','Loading the catalogue…')

// Only the packaged, same-origin viewer can access this adapter. Never render
// catalog text or public names as markup in the frame.
const loadRoom=() => import('../estudio/Jukebox-3D.html?raw').then(({default:frame})=>frame.replace('<body class="active">','<body class="active" data-connected>')
  .replace('JUKEBOX · DEMO LOCAL',IS_LOCAL_DEMO?'3D · ENSAYO LOCAL':'JUKEBOX · 3D'))

// Fetch the room in parallel with sign-in and the catalogue.
const roomSource=loadRoom().catch(()=>null)
export function Venue(props){
  if(!SOCIAL_MAP_ENABLED)return <ConnectedRoom {...props}/>
  return <SocialMapPanel {...props} VenueView={ConnectedRoom} venueProps={props}/>
}

export function ConnectedRoom(props){
  const ref=useRef(null)
  const [source,setSource]=useState(null)
  const explorePending=useRef(false)
  const [painted,setPainted]=useState(false)
  const latest=useRef({})
  const nav=useRef(null)
  useEffect(()=>{
    let stopped=false
    roomSource.then(html=>{if(!stopped){if(html)setSource(html);else setUnavailable(true)}})
    return ()=>{stopped=true}
  },[])
  const [unavailable,setUnavailable]=useState(false)
  const [musicOpen,showMusic]=useState(true)
  useEffect(()=>{
    const reserveQuiz=()=>{
      const body=ref.current?.contentDocument?.body
      if(body)body.toggleAttribute('data-quiz',!!document.querySelector('.live-quiz-alert'))
    }
    const observer=new MutationObserver(reserveQuiz)
    observer.observe(document.body,{childList:true})
    reserveQuiz()
    return ()=>observer.disconnect()
  },[painted])
  const [poolReport,setPoolReport]=useState()
  useEffect(()=>onSnapshot(doc(db,'state','pool_wait'),snap=>{
    const report=snap.data()
    setPoolReport(report?{level:report.level,updated:report.updatedAt?.toMillis?.()}:null)
  },()=>setPoolReport({error:true})),[])
  useEffect(()=>{
    const stop=watchViewport(window,({gap})=>document.documentElement.style.setProperty('--bar-keyboard',gap+'px'))
    return ()=>{
      stop()
      document.documentElement.removeAttribute('data-compact-search')
      document.documentElement.style.removeProperty('--bar-keyboard')
    }
  },[])
  function explore(){
    if(props.overlayOpen)props.closeMenus()
    if(social?.expanded)social.closeMenus()
    const viewer=ref.current?.contentWindow?.catrinaViewer
    if(viewer)viewer.explore()
    else explorePending.current=true
  }
  const {catalog,nowPlaying,activeQueue,isBridgeActive,userId,userData,userVotes,userProposals,
    favorites,queueSongs,cooldowns,maxProposals,maxVotes,getServerTime,social}=props
  const tracks=useMemo(()=>catalog.filter(s=>!s.blocked&&(s.available!==false||activeQueue[s.id])),[catalog,activeQueue])

  const playing=resolveSongId(nowPlaying,catalog)
  const start=nowPlaying?.startedAt
  const [stage,setStage]=useState(null)
  const [ids,setIds]=useState({})
  const roster=JSON.stringify((social?.people||[]).map(p=>p.uid).sort())
  const hasOthers=roster!=='[]'
  useEffect(()=>{
    let done=false
    const entries=JSON.parse(roster)
    Promise.all(entries.map(async id=>[id.startsWith('guest-')?id:await visitorKey(id),id]))
      .then(rows=>{if(!done)setIds(Object.fromEntries(rows))}).catch(()=>{})
    return ()=>{done=true}
  },[roster])
  const [actors,setActors]=useState({})
  useEffect(()=>{
    let done=false
    if(!userId||!playing||!start)return
    const key=':'+playing+':'+start
    const entries=Object.entries(ids).map(([id,uid])=>[id.replace(/^guest-/,''),uid])
    visitorKey(userId).then(own=>Promise.all([...entries,[own,userId]].map(async ([hash,id])=>
      [await visitorKey(hash+key),id]))).then(rows=>{
      if(!done)setActors(Object.fromEntries(rows))
    }).catch(()=>{})
    return ()=>{done=true}
  },[ids,userId,playing,start])
  const [guestLeader,setGuestLeader]=useState(null)
  useEffect(()=>{
    let done=false
    if(props.leaderId)visitorKey(props.leaderId).then(hash=>{
      if(!done)setGuestLeader({id:props.leaderId,publicId:'guest-'+hash})
    }).catch(()=>{})
    return ()=>{done=true}
  },[props.leaderId])
  useEffect(()=>{
    if(IS_LOCAL_DEMO||!userId||!hasOthers||!isBridgeActive||!playing||!start)return
    const controller=new AbortController()
    let timer
    async function update(retry){
      try{
        const current=auth.currentUser
        if(!current||current.uid!==userId)return
        const token=await current.getIdToken()
        const res=await fetch('/api/night',{method:'POST',signal:controller.signal,
          headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
          body:JSON.stringify({action:'stage'})})
        const event=res.ok&&await res.json()
        if(samePlay(event,playing,start)&&!controller.signal.aborted){
          setStage(event)
          return
        }
      }catch{ /* The room can still run without the guest solo. */ }
      if(retry&&!controller.signal.aborted)timer=setTimeout(()=>update(false),4500)
    }
    timer=setTimeout(()=>update(true),850)
    return ()=>{clearTimeout(timer);controller.abort()}
  },[playing,start,isBridgeActive,userId,hasOthers])

  function sync(){
    const viewer=ref.current?.contentWindow?.catrinaViewer
    if(!viewer)return false
    const now=getServerTime()
    viewer.sync({
      ownLeader:!!userId&&props.leaderId===userId,
      leaderId:social?.people?.some(p=>p.uid===props.leaderId)?props.leaderId:
        guestLeader?.id===props.leaderId?guestLeader?.publicId:null,
      djId:isBridgeActive&&samePlay(stage,playing,start)?ids[stage.id]:null,
      reactions:props.reactions,actors,hits:props.onHits,
      tracks,playing,nowPlaying,connection:props.connection,delays:props.delays,
      lastRequest:userData?.lastRequestPlayed,catalogLoading:props.catalogLoading,
      catalogError:props.catalogError,online:props.online,retryCatalog:props.retryCatalog,isBridgeActive,now,showMusic,getServerTime,overlayOpen:props.overlayOpen||props.needsName,
      order:queueSongs,summary:props.onSummary,trivia:props.onTrivia,register:props.onRegister,
      run:userData?.nightRun,session:userId,poolReport,poolRewardUntil:userData?.poolRewardUntil,
      async nightly(action){
        const headers={'Content-Type':'application/json'}
        if(action!=='clock'){
          const current=auth.currentUser
          if(!current||current.uid!==userId)throw Error('session')
          headers.Authorization='Bearer '+await current.getIdToken()
        }
        const send=()=>fetch('/api/night',{method:'POST',headers,body:JSON.stringify({action})})
        let res=await send()
        if(res.status===503&&action!=='hit'&&action!=='hood-hit'){
          await new Promise(resolve=>setTimeout(resolve,750))
          res=await send()
        }
        if(!res.ok)throw Error('night')
        const data=await res.json()
        if(action.startsWith('pool-')&&data.updated){
          setPoolReport(old=>old?.updated>=data.updated?old:{level:data.level,updated:data.updated})
        }
        return data
      },
      lang:props.lang,changeLang:props.setLang,openFull:props.openFull,
      queue:queueSongs.map(song=>[song.id,song.votes]),favorites,userProposals,userVotes,
      cooldowns,maxProposals,maxVotes,ready:!!(userId&&userData&&!props.needsName),registered:props.isRegistered,
      equipped:social?.equipped,people:social?.people||[],pending:social?.pendingInvitations,
      meetings:social?.meetings,socialEnabled:!!social,stale:social?.stale,paused:social?.expanded,onMove:social?.onMove,
      account:props.onAccount,stats:props.onStats,openSocial:social?.openSocial,
      openSelf:social?.openSelf||props.onAccount,backPatch:social?.backPatch,
      async act(action,id,from){
        const song=tracks.find(s=>s.id===id)
        if(!song||!userId||!userData||props.needsName)return false
        if(action==='favorite')return props.toggleFavorite(id)
        if(action==='unvote'||action==='withdraw')return props.handleRemoveAction(id,action)
        if(!isBridgeActive||playing===id||getServerTime()-cooldowns[id]<3600000)return false
        if(action==='vote'&&activeQueue[id]&&!userVotes.includes(id))return props.handleVote(song,true,from)
        if(action==='proposal'&&!activeQueue[id]&&!userProposals.includes(id))return props.handleVote(song)
        return false
      },
    })
    return true
  }
  latest.current={props,social,sync}
  useEffect(()=>{sync();nav.current?.()})
  // A single disposable history entry covers stacked menus, including iframe dialogs.
  useEffect(()=>{
    const viewer=()=>ref.current?.contentWindow?.catrinaViewer
    let leaving=false
    const update=()=>{
      if(leaving)return
      const {props,social}=latest.current
      const layered=props.overlayOpen||social?.expanded||viewer()?.layered()
      if(layered&&!history.state?.catrinaMenu)history.pushState({catrinaMenu:true},'')
      else if(!layered&&history.state?.catrinaMenu){leaving=true;history.back()}
    }
    function pop(){
      const {props,social}=latest.current
      if(leaving)leaving=false
      else if(props.overlayOpen)props.closeTop()
      else if(social?.expanded)social.closeMenus()
      else viewer()?.back()
      requestAnimationFrame(update)
    }
    function resume(){
      if(document.hidden)return
      latest.current.sync()
      update()
    }
    nav.current=update
    const observer=new MutationObserver(update)
    const doc=ref.current?.contentDocument
    if(painted&&doc){
      observer.observe(doc.body,{subtree:true,attributes:true,attributeFilter:['open','aria-expanded']})
      observer.observe(doc.body,{attributes:true,attributeFilter:['class']})
      const panel=doc.getElementById('station')
      if(panel)observer.observe(panel,{childList:true})
    }
    addEventListener('popstate',pop)
    addEventListener('pageshow',resume)
    document.addEventListener('visibilitychange',resume)
    update()
    return ()=>{
      nav.current=null;observer.disconnect()
      removeEventListener('popstate',pop)
      removeEventListener('pageshow',resume)
      document.removeEventListener('visibilitychange',resume)
    }
  },[painted])
  useEffect(()=>{
    if(!window.catrinaLoad)return
    if(unavailable){window.catrinaLoad(100);return}
    if(!painted){
      window.catrinaLoad(61,'Montando el escenario…','Setting the stage…')
      return
    }
    const finish=()=>window.catrinaLoad?.(100)
    if(!props.catalogLoading||props.needsName){finish();return}
    window.catrinaLoad(92,'Cargando las canciones…','Loading songs…')
    const timer=setTimeout(finish,5000)
    return ()=>clearTimeout(timer)
  },[painted,props.catalogLoading,props.needsName,unavailable])
  function onViewerLoad(event){
    if(event.currentTarget.contentDocument?.URL!=='about:srcdoc')return
    if(!sync()){setUnavailable(true);return}
    if(explorePending.current){explorePending.current=false;event.currentTarget.contentWindow.catrinaViewer.explore()}
    window.catrinaLoad?.(89,'Afinando la jukebox…','Tuning the jukebox…')
    requestAnimationFrame(()=>requestAnimationFrame(()=>setPainted(true)))
  }
  if(unavailable)return <div className="p-8 text-white" role="alert">
    <p>{props.lang==='en'?'The 3D bar could not start. It needs WebGL 2.':'El bar 3D no pudo iniciarse. Necesita WebGL 2.'}</p>
    <button className="underline" onClick={()=>location.reload()}>{props.lang==='en'?'Retry':'Volver a intentar'}</button>
    {' · '}<a className="underline" href="/clasica">{props.lang==='en'?'Classic view':'Vista clásica'}</a>
  </div>
  return <>
    {!painted&&!props.fast&&<div role="status" className="fixed inset-0 grid place-items-center text-amber-100">{props.lang==='en'?'Opening the bar…':'Abriendo el bar…'}</div>}
    {source&&<iframe ref={ref} title="La Catrina 3D" srcDoc={source} allow="web-share" allowFullScreen
    style={{position:'fixed',inset:0,width:'100%',height:'100dvh',border:0,zIndex:1}}
    onLoad={onViewerLoad}/>}
    {(musicOpen||props.overlayOpen||social?.expanded)&&createPortal(
      <button type="button" id="explore" className="venue-explore" onClick={explore}><Compass aria-hidden="true"/>{props.lang==='en'?'Explore the bar':'Explorar el bar'}</button>,document.body)}
  </>
}

createRoot(document.getElementById('root')).render(<ThemeProvider><ToastProvider placement="top"><App Venue={Venue}/></ToastProvider></ThemeProvider>)
