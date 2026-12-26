import {question,clockText,countText,podiumText,options} from './rockQuiz'
import {questionDue} from '../../shared/tvCadence.mjs'

// Only the Windows viewer schedules a round, and only on a real start message.
// A browser watching /tv can mirror the current question but never starts one.
export function quizSlot(feed,host){
  const key='catrina.quiz.shown'
  let shown=0
  if(host)try{shown=Number(localStorage.getItem(key))}catch{}
  return ()=>{
    const now=feed.now(),q=feed.quiz?.()
    const {rotation,playing,audience=0}=feed.read(now)
    const active=q&&q.ends>now&&!q.result
    if(host&&q&&q.ends<=now&&!q.result&&(!q.total||now-q.ends>=25*60000)){
      feed.requestQuiz('quiz-close').catch(()=>{})
      return null
    }
    const result=q?.total>0&&q.ends<=now&&now-q.ends<25*60000&&shown!==q.started
    const due=host&&playing&&questionDue(rotation,q,now,audience)
    if(!active&&!result&&!due)return null
    const slot={data:active||result?q:null,failed:false,waiting:false}
    const request=result&&!q.result?'quiz-close':due&&!result&&!active?'quiz-open':null
    if(request){
      slot.waiting=true
      feed.requestQuiz(request).then(next=>{
        if(!next||(request==='quiz-open'&&next.ends<=feed.now()))slot.failed=true
        else slot.data=next
      }).catch(()=>{slot.failed=true}).finally(()=>{slot.waiting=false})
    }
    slot.mark=()=>{
      if(shown===slot.data.started)return
      shown=slot.data.started
      if(host)try{localStorage.setItem(key,String(shown))}catch{}
    }
    return slot
  }
}

export function paintQuiz(slot,feed,cast,board,title,copy,en,node){
  const now=feed.now()
  const fresh=feed.quiz()
  if(fresh&&fresh.started===slot.data?.started)slot.data=fresh
  const q=slot.data
  const result=q?.result?JSON.parse(q.result):null
  const closed=q&&q.ends<=now
  if(closed&&!result&&!slot.waiting){
    slot.waiting=true
    feed.requestQuiz('quiz-close').then(next=>{if(next?.started===q.started)slot.data=next})
      .catch(()=>{slot.failed=true}).finally(()=>{slot.waiting=false})
  }
  cast.dataset.program=result?'quiz-result':'quiz'
  cast.classList.add('tv-live','tv-quiz')
  if(!q||closed&&!result){
    title.textContent='Rock Quiz'
    copy.textContent=closed?(en?'Counting answers…':'Contando respuestas…'):(en?'Open La Catrina Jukebox to play.':'Entra en la Jukebox de La Catrina para jugar.')
    board.replaceChildren()
    return
  }
  const key=q.started+':'+!!result
  if(slot.key!==key){
    slot.key=key
    if(result)slot.mark()
    title.textContent=question(q,en)
    copy.textContent=result?(podiumText(result,en)||(en?'Correct answer in green':'Respuesta correcta en verde')):
      (en?'Scan the QR and answer in La Catrina Jukebox.':'Escanea el QR y responde en la Jukebox de La Catrina.')
    const bar=node('div','quiz-score')
    slot.clock=node('b','')
    slot.count=node('span','')
    bar.append(slot.clock,slot.count)
    const grid=node('div','quiz-grid')
    for(const option of options(q,result)){
      const answer=node('div','quiz-cell'+(option.correct?' correct':''))
      answer.append(node('b','',option.letter),node('span','',option.text))
      if(result)answer.append(node('strong','',(option.correct?'✓ ':'')+option.percent+'%'))
      grid.append(answer)
    }
    board.replaceChildren(bar,grid)
  }
  slot.clock.textContent=result?(en?'Results':'Resultados'):clockText(q,now)
  slot.count.textContent=countText(q,en)+(result?'':en?'  ·  +2 to +5 votes':'  ·  +2 a +5 votos')
}
