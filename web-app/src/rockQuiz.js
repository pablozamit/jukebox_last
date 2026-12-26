import {auth,db} from './firebase'
import {doc,onSnapshot} from 'firebase/firestore'

export function watchQuiz(set){
  return onSnapshot(doc(db,'state','rock_quiz'),{includeMetadataChanges:true},snap=>{
    if(!snap.metadata.fromCache)set(snap.data()||null)
  },()=>set(null))
}
export async function quizRequest(action,params={}){
  const token=await auth.currentUser.getIdToken()
  const response=await fetch('/api/night',{method:'POST',signal:AbortSignal.timeout(8500),
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify({action,...params})})
  if(!response.ok)throw Error('quiz')
  return response.json()
}
export function question(q,en){
  return en?'Who performs “'+q.song+'”?':'¿Quién interpreta «'+q.song+'»?'
}
export function clockText(q,now){
  const seconds=Math.max(0,Math.ceil((q.ends-now)/1000))
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}
export function countText(q,en){
  return q.total+(en?(q.total===1?' answer':' answers'):(q.total===1?' respuesta':' respuestas'))
}
export function podiumText(result,en){
  return result.podium.map((p,i)=>(i+1)+'. '+(p.name||(en?'Guest':'Invitado'))+' +'+p.won).join('     ·     ')
}
export function options(q,result){
  return JSON.parse(q.choices).map((text,i)=>({text,letter:'ABCD'[i],correct:i===result?.correct,
    percent:q.total&&result?Math.round(100*result.counts[i]/q.total):0}))
}
