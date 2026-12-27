import { onAuthStateChanged } from 'firebase/auth'
import { quizRequest, watchQuiz } from './rockQuiz'
import { rotationPath,readRotation } from '../../shared/tvCadence.mjs'
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore'
import { auth, db, IS_LOCAL_DEMO } from './firebase'
import { currentSong, leaderboard, queue } from './tvRotation.mjs'

import {eventClock} from './tvSecrets.mjs'
import {tvReactions} from '../../shared/reactions.mjs'

// A viewer on the bar PC lives for one song. The public /tv tab can stay open.
export function tvFeed() {
  let reactions,player, catalog, events={}, board=[], songs=[], listener, clockOffset=0
  const started=Date.now()
  let quiz,rotation,audience=0
  let lastFetch=0, eventsReady=false, stopped=false
  const secrets=IS_LOCAL_DEMO?null:eventClock()
  const received=new Set(), unsubscribe=[()=>secrets?.stop(),watchQuiz(q=>{quiz=q})]
  function subscribe(key,source,accept) {
    unsubscribe.push(onSnapshot(source,{includeMetadataChanges:true},snap=>{
      if(snap.metadata.fromCache){ received.delete(key); return }
      accept(snap)
      received.add(key)
    },()=>received.delete(key)))
  }
  async function highlights() {
    if(!auth.currentUser || stopped || IS_LOCAL_DEMO || Date.now()-lastFetch<18000)return
    lastFetch=Date.now()
    const signal=AbortSignal.timeout(4500)
    try{
      const token=await auth.currentUser.getIdToken()
      const response=await fetch('/api/night',{method:'POST',signal,
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
        body:JSON.stringify({action:'tv'})})
      if(response.ok){
        events=await response.json()
        const serverTime=Date.parse(response.headers.get('Date'))
        if(Number.isFinite(serverTime)) clockOffset=serverTime-Date.now()
      }
    }catch{ /* The queue and leaderboard work without announcements. */ }
    finally{ eventsReady=true }
  }
  const authStop=onAuthStateChanged(auth,user=>{
    if(!user || listener)return
    listener=true
    subscribe('rotation',doc(db,rotationPath),snap=>{rotation=readRotation(snap.data())})
    subscribe('reactions',doc(db,'liveReactions/catrina'),snap=>{reactions=snap.data()})
    subscribe('player',doc(db,'state/nowPlaying'),snap=>{player=snap.data()})
    subscribe('board',doc(db,'leaderboard/noche'),snap=>{board=leaderboard(snap.data())})
    subscribe('queue',query(collection(db,'songs'),where('votes','>',0)),snap=>{
      songs=snap.docs.map(d=>{
        const {votes,firstVotedAt,title}=d.data()
        return {id:d.id,votes,firstVotedAt:firstVotedAt||0,title}
      })
      if(songs.length && !catalog) {
        catalog=new Map()
        subscribe('catalog',doc(db,'catalog/full_list'),s=>{
          catalog=new Map((s.data()?.songs||[]).map(row=>[row.id,row]))
        })
      }
    })
    highlights()
  })
  window.addEventListener('pagehide',e=>{
    if(e.persisted)return
    stopped=true
    authStop()
    unsubscribe.forEach(stop=>stop())
  },{once:true})
  return {
    secret:()=>secrets?.read(),imminent:()=>secrets?.imminent(),
    ready:()=>Date.now()-started>3500 || ((!secrets||secrets.ready())&&received.has('rotation')&&received.has('player')&&received.has('queue')&&received.has('board')&&
      (!songs.length||received.has('catalog'))&&(IS_LOCAL_DEMO||eventsReady)),
    refresh:highlights,
    setAudience(count){audience=count},
    quiz:()=>quiz,
    async requestQuiz(action){
      const response=await quizRequest(action,{track:player?.startedAt})
      clockOffset=response.now-Date.now()
      const q=response.quiz
      if(q&&(!quiz||q.started>quiz.started||(q.started===quiz.started&&q.total>=quiz.total&&!quiz.result)))quiz=q
      return quiz
    },
    now:()=>Date.now()+clockOffset,
    read(now){
      const live=navigator.onLine && received.has('player') && now-player?.lastActive<300000
      const playing=live?currentSong(player,now):null
      return {live,playing,rotation,audience,board:live&&received.has('board')?board:[],
        ...(live&&received.has('reactions')?tvReactions(reactions,player,now):{}),
        songs:live&&received.has('queue')?queue(songs,received.has('catalog')?catalog:null,playing?.id):[],
        award:events.award,mission:events.mission}
    }
  }
}
