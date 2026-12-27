import {useEffect,useMemo,useRef,useState} from 'react'
import {doc,onSnapshot} from 'firebase/firestore'
import {auth,db} from './firebase'
import {calendar} from '../../shared/night.mjs'
import {decode,leaderboard} from '../../shared/reactions.mjs'

export function useReactions(uid,np,active,now){
  const [room,setRoom]=useState(null)
  const [mine,setMine]=useState(null)
  const [sending,setSending]=useState(null)
  const lock=useRef(null)
  const night=calendar(now).night
  const songId=np?.songId,startedAt=np?.startedAt
  useEffect(()=>{
    setRoom(null)
    setMine(null)
    if(!uid)return
    const base=doc(db,'liveReactions','catrina')
    const listen=(ref,set)=>onSnapshot(ref,{includeMetadataChanges:true},snap=>{
      set({uid,data:snap.data(),cached:snap.metadata.fromCache})
    },()=>set({uid,error:true}))
    const stop=listen(base,setRoom),own=listen(doc(base,'mine',uid),setMine)
    return ()=>{stop();own()}
  },[uid])
  const data=room?.uid===uid?room?.data:null
  const rows=useMemo(()=>leaderboard(data,night),[data,night])
  const selected=useMemo(()=>mine?.uid===uid&&mine?.data?.night===night?
    new Map(decode(mine.data.picks)).get(songId):null,[uid,mine,night,songId])
  const ready=!!uid&&room?.uid===uid&&mine?.uid===uid&&!room.error&&!mine.error&&!room.cached&&!mine.cached
  const canReact=!!(ready&&active&&songId&&np?.title&&startedAt&&
    (!np.totalTime||now<startedAt+np.totalTime*1000))
  const play=uid+':'+songId+':'+startedAt
  async function send(kind){
    if(lock.current?.play===play||kind===selected||!canReact)return
    const req={kind,play}
    lock.current=req
    setSending(req)
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),9000)
    try{
      const current=auth.currentUser
      if(current?.uid!==uid)return 401
      const token=await current.getIdToken()
      const res=await fetch('/api/night',{method:'POST',signal:controller.signal,
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
        body:JSON.stringify({action:'react',kind,songId,startedAt})})
      if(!res.ok)return res.status
      return (await res.json()).kind===kind?200:503
    }catch{return 503}
    finally{
      clearTimeout(timer)
      if(lock.current===req){lock.current=null;setSending(null)}
    }
  }
  return {rows,selected,play,canReact,send,pending:sending?.play===play?sending.kind:null,
    loading:!room,error:!!room?.error,cached:room?.cached,counts:rows.find(r=>r.id===songId)?.counts||{},
    events:ready&&active&&data?.night===night&&data.songId===songId&&data.startedAt===startedAt?decode(data.events):[]}
}
