import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {watchQuiz,quizRequest,clockText,countText,question,options,podiumText} from './rockQuiz'
import './liveQuiz.css'

export default function LiveQuiz({userId,ready,open,setOpen,lang,now,reward}){
  const [round,setRound]=useState(null)
  const [tick,setTick]=useState(now)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(false)
  const [receipt,save]=useState(null)
  const [hidden,hide]=useState('')
  const dialog=useRef(null)
  const en=lang==='en',tr=(es,eng)=>en?eng:es
  const started=round?.started,ends=round?.ends
  const key='catrina.quiz.'+userId
  const closed=tick>=ends
  const result=round?.result?JSON.parse(round.result):null
  const show=!!round&&tick<ends+180000
  const pick=receipt?.id===started&&receipt?.uid===userId?receipt.pick:null
  useEffect(()=>watchQuiz(q=>{setRound(q);setTick(now())}),[now])
  useEffect(()=>{
    if(!started||!userId)return
    setBusy(false);setError(false)
    try{save(JSON.parse(localStorage.getItem(key)))}catch{}
  },[started,userId,key])
  useEffect(()=>{
    if(!show)return
    const refresh=()=>setTick(now())
    const id=setInterval(refresh,500)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{clearInterval(id);document.removeEventListener('visibilitychange',refresh)}
  },[show,now])
  useEffect(()=>{
    if(!show||!closed||round.result||!ready)return
    // A client still looking at the quiz closes it when the TV has already left.
    const timer=setTimeout(()=>quizRequest('quiz-close').catch(()=>{}),300+Math.random()*1800)
    const retry=setInterval(()=>quizRequest('quiz-close').catch(()=>{}),12000)
    return ()=>{clearTimeout(timer);clearInterval(retry)}
  },[show,closed,round?.result,ready])
  useEffect(()=>{
    if(!show&&open)setOpen(false)
    if(open&&show&&!dialog.current?.open)dialog.current?.showModal()
  },[open,show,setOpen])
  if(!show)return null
  const stage=String(started)+(result?'done':'live')
  const correct=pick!==null&&pick===result?.correct
  const countdown=closed?tr('Fin de ronda','Round over'):clockText(round,tick)
  const label=result?(correct?tr('¡Acierto!','Correct!'):tr('Resultados','Results')):
    pick!==null?tr('Respuesta enviada','Answer sent'):tr('Jugar','Play')
  async function answer(i){
    if(busy||pick!==null||now()>=ends||!ready)return
    setBusy(true);setError(false)
    try{
      const data=await quizRequest('quiz-answer',{round:started,pick:i})
      if(data.status!=='recorded')throw Error('answer')
      const next={id:started,uid:userId,pick:data.pick}
      save(next)
      try{localStorage.setItem(key,JSON.stringify(next))}catch{}
    }catch{setError(true)}
    finally{setBusy(false)}
  }
  return createPortal(<>
    {ready&&!open&&hidden!==stage&&<aside className="live-quiz-alert">
      <button onClick={()=>setOpen(true)}>Rock Quiz · {closed?label:countdown+' · '+label}</button>
      <button aria-label={tr('Ocultar','Hide')} onClick={()=>hide(stage)}>×</button>
    </aside>}
    {open&&<dialog className="live-quiz-dialog" aria-labelledby="rock-title" ref={dialog} onCancel={()=>setOpen(false)}>
      <div className="live-quiz-head">ROCK QUIZ · {countdown}<button aria-label={tr('Cerrar','Close')} onClick={()=>setOpen(false)}>×</button></div>
      <h2 id="rock-title">{question(round,en)}</h2>
      <p>{countText(round,en)} · {tr('De 2 a 5 votos por acertar','2 to 5 votes for a correct answer')}</p>
      {options(round,result).map((o,i)=><button key={i} className={'quiz-cell'+(o.correct?' correct':'')+(pick===i?' picked':'')}
        disabled={!ready||closed||busy||pick!==null} aria-pressed={pick===i} onClick={()=>answer(i)}>
        <b>{o.letter}</b><span>{o.text}</span>{result?<strong>{o.correct?'✓ ':''}{o.percent}%</strong>:pick===i?'✓':null}
      </button>)}
      <p role="status">{result?(pick===null?tr('Respuesta correcta en verde','Correct answer in green'):
        correct?tr('¡Has acertado!','Correct!'):tr('Esta vez no hubo suerte.','Better luck next time.')):
        closed?tr('Contando respuestas…','Counting answers…'):!ready?tr('Conectando…','Connecting…'):
        busy?tr('Enviando…','Sending…'):error?tr('No se pudo confirmar. Vuelve a tocar tu respuesta.','Could not confirm. Tap your answer again.'):
        pick!==null?tr('¡Respuesta enviada! Puedes cerrar y volver al terminar.','Answer sent! Come back when time is up.'):
        tr('Una respuesta por persona. Los tres primeros en acertar ganan 5, 4 y 3 votos.','One answer each. First three correct answers earn 5, 4 and 3 votes.')}</p>
      {result&&reward?.round===started&&<p>+{reward.won} {tr('votos para esta noche','votes for tonight')}</p>}
      {result&&<p>{podiumText(result,en)}</p>}
    </dialog>}
  </>,document.body)
}
