import { alias, closeRace, planPass, activePortrait, portraitSeconds } from './tvRotation.mjs'
import { loopSeconds } from './tvStory.mjs'
import {choices} from '../../shared/reactions.mjs'
import {displayTrack} from '../estudio/tracks.mjs'
import { demo } from './tvDemo'
import './tvProgram.css'
import {tardeoSlot,showTardeo} from './tvTardeo.mjs'
import './tvTardeo.css'
import {secretText} from './tvSecrets.mjs'
import {quizSlot,paintQuiz} from './tvQuiz'
import {lastCallSlot,lastCallWindow,countdown} from './tvLastCall.mjs'
import {cemetery} from './tvCemetery.js'

function graphic(en,pass,data,t) {
  const {songs,board,playing}=data
  const tr=(es,eng)=>en?eng:es
  const anon=tr('Anónimo','Anonymous')
  const votes=n=>n===1?tr('voto','vote'):tr('votos','votes')
  const step=Math.min(2,Math.floor(t/8))
  const request=tr('Escanea el QR y propón una canción.','Scan the QR code to request a song.')
  const action=tr('Abre «Cola y votos» y elige qué suena después.','Open “Queue & votes” and pick the next song.')
  const tasks=[
    [tr('Que suene tu propuesta','Get your request played'),1],
    [tr('Que alguien vote tu canción','Get a vote from someone else'),3],
    [tr('Que suenen tres tuyas seguidas','Get three of your songs played in a row'),10]
  ]
  const vinyl=(title,sub,tag)=>({title,sub,tag})
  const map={map:true,title:tr('Explora La Catrina','Explore La Catrina'),
    copy:[tr('Escanea el QR y entra en el bar en 3D.','Scan the QR code to enter the 3D bar.'),
      tr('Toca el suelo para caminar hasta el billar.','Tap the floor to walk to the pool table.'),
      tr('Busca las misiones de la noche y gana votos.','Find the night missions and earn extra votes.')][step]}
  const neutral={title:'Jukebox',copy:request}
  if(pass.kind==='idle')return neutral
  if(pass.kind==='map')return map
  if(pass.kind==='missions')return {
    title:tr('Misiones de la noche','Night missions'),
    copy:[tr('Actívalas en la app. Tienes dos horas.','Start in the app. You have two hours.'),
      tr('Solo cuentan las propuestas nuevas durante el reto.','Only new requests count once you start.'),
      tr('Completa las tres y suma 14 votos extra.','Complete all three to earn 14 extra votes.')][step],
    rows:tasks.map(([name,n],i)=>({name,value:'+'+n,unit:votes(n),key:i,hot:i===step}))
  }
  if(pass.kind==='achievement'){
    const [title,n]=tasks[{1:0,2:1,4:2}[pass.mission.bit]]
    return {title:tr('¡Misión cumplida!','Mission complete!'),
      record:vinyl('+'+n+' '+votes(n),title,tr('Premio de la noche','Night reward')),
      copy:tr('Alguien del bar lo ha conseguido. Activa tus misiones en la app.','Someone at the bar did it. Start your own missions in the app.')}
  }
  if(!data.live)return pass.rotation.map?map:neutral
  if(pass.kind==='leader'&&board[0]?.name===pass.leader&&board[1]?.points!==board[0].points){
    return {title:tr('¡Nuevo número uno!','A new number one!'),
      record:vinyl(pass.leader,board[0].points+tr(' puntos',' points'),tr('DJ de la noche','DJ of the night')),
      copy:tr('Gana 10 puntos cuando suene tu propuesta.','Earn 10 points when your request plays.')}
  }
  if(pass.kind==='ranking'&&t>=loopSeconds/2&&data.hits?.length){
    return {title:tr('Temazos de la noche','Tonight’s top hits'),
      copy:tr('Reacciona al tema que suena. No gastas votos.','React to the song playing now. It costs no votes.'),
      rows:data.hits.slice(0,3).map(row=>{
        const {artist,song}=displayTrack(row)
        return {key:'hit:'+row.id,name:song,sub:artist,value:row.total,index:row.rank,hot:row.rank===1,
          unit:row.total===1?tr('reacción','reaction'):tr('reacciones','reactions')}
      })}
  }
  if(['ranking','leader','closing'].includes(pass.kind)&&board.length){
    const closing=pass.kind==='closing'
    return {title:closing?tr('Última ronda de DJs','Last call for DJs'):tr('DJs de la noche','Tonight’s DJs'),
      copy:closing?tr('Así va la clasificación antes del cierre.','Here’s the leaderboard as closing time approaches.'):
        [tr('Cada propuesta que suena suma 10 puntos.','Earn 10 points when your request plays.'),
          tr('Si votas una canción y suena, sumas 5 puntos.','Earn 5 points when a song you voted for plays.'),request][step],
      rows:board.map(({name,points},i)=>({key:name+':'+i,name:name||anon,value:points,unit:'pts',
        index:board.findIndex(row=>row.points===points)+1,hot:points===board[0].points}))}
  }
  if(['playing','credit'].includes(pass.kind)&&playing){
    const credit=pass.kind==='credit'&&pass.award.songId===playing.id&&pass.playing.startedAt===playing.startedAt
    const name=credit?alias(pass.award.name):''
    const reactions=choices.filter(([kind])=>data.counts?.[kind]).map(([kind,emoji])=>emoji+' '+data.counts[kind]).join('   ')
    return {title:tr('Ahora suena','Now playing'),
      record:vinyl(playing.song,playing.artist,name?tr('A propuesta de ','Requested by ')+name:'La Catrina'),
      copy:reactions&&(!name||step>0)?reactions:name?name+tr(' suma 10 puntos de DJ.',' earns 10 DJ points.'):request}
  }
  if(!pass.rotation.queue)return neutral
  if(songs.length && (['duel','queue'].includes(pass.kind)||songs.length>1)){
    const duel=pass.kind==='duel'&&closeRace(songs)
    const tied=duel&&songs[0].votes===songs[1].votes
    return {title:duel?(tied?tr('¡Empate en cabeza!','Tied for first!'):tr('¡A un voto!','One vote apart!')):tr('Cola y votos','Queue & votes'),
      copy:duel&&step===0?(tied?tr('Deshaz el empate desde tu móvil.','Break the tie from your phone.'):
        tr('Un voto más y empatan.','One more vote makes it a tie.')):action,
      rows:songs.slice(0,duel?2:5).map(({id,song,artist,votes:n},i)=>({
        key:id,name:song,sub:artist,value:n,unit:votes(n),index:i+1,hot:i===0||tied}))}
  }
  return {title:tr('¿Qué ponemos?','What should we play?'),
    record:vinyl(tr('Pide tu canción','Request a song'),tr('Busca por artista o título','Search by artist or title'),'Jukebox'),
    copy:step===1?tr('Gana 10 puntos de DJ cuando suene.','Earn 10 DJ points when it plays.'):request}
}

function node(tag,cls,text) {
  const el=document.createElement(tag)
  el.className=cls
  if(text!=null)el.textContent=text
  return el
}
function line(row) {
  const item=node('div','tv-row'+(row.hot?' hot':''))
  const label=node('div','tv-label')
  label.append(node('b','',row.name))
  if(row.sub)label.append(node('span','',row.sub))
  const score=node('div','tv-value')
  score.append(node('b','',row.value),node('span','',row.unit))
  item.append(node('span','tv-index',row.index?String(row.index).padStart(2,'0'):'✦'),label,score)
  return item
}
function record({title,sub,tag}) {
  const sleeve=node('div','tv-sleeve')
  const vinyl=node('div','tv-record')
  const meta=node('div','tv-meta')
  meta.append(node('span','',tag),node('b','',title),node('small','',sub))
  sleeve.append(vinyl,meta)
  return sleeve
}

export function program(root,feed,host,options=null) {
  const cast=root.querySelector('.cast'), air=root.querySelector('.cast-air')
  const title=cast.querySelector('h1'), copy=cast.querySelector('p')
  const board=node('div','tv-board')
  cast.append(board)
  const key='catrina.tv.rotation.v1'
  let pass,history,preview,lastSlot=-1,previous='',lastDraw=-Infinity,started=false
  if(host)try{history=JSON.parse(localStorage.getItem(key))}catch{ /* Private session. */ }
  const selectQuiz=quizSlot(feed,host)
  const selectTardeo=tardeoSlot(host)
  const selectCall=lastCallSlot(host)
  const clock=node('strong','call-clock')
  const clockLabel=node('span','call-label')
  const validDuration=(n,fallback)=>[10,15,20,25,30,45,60,75].includes(n)?n:fallback
  const cue=options?.cue
  function forced(kind,now){
    if(['map','missions','tutorial','cemetery'].includes(kind))return {kind}
    if(kind==='last-call'){
      return {kind,call:{end:lastCallWindow(now+1000)?.end,mark(){}}}
    }
    if(kind==='tardeo'){
      const poster=new Image()
      poster.src='/tardeo-spritz.jpg'
      poster.className='tardeo-poster'
      return {kind,poster}
    }
    const data=feed.read(now)
    if(data.live&&((kind==='queue'&&data.songs.length)||(kind==='ranking'&&data.board.length)||(kind==='playing'&&data.playing)))
      return {kind,rotation:{queue:1},manual:true}
    return {kind:'idle'}
  }
  let quiz
  function begin(en,normal=false) {
    const now=feed.now()
    const priority=options?(cue==='flame'||cue==='hood'):(feed.secret?.()||feed.imminent?.())
    const manual=cue&&cue!=='auto'
    const call=!options&&!normal&&!priority&&!(feed.quiz?.()?.ends>now)&&selectCall(now)
    quiz=normal||priority||call||(manual&&cue!=='quiz')?null:selectQuiz()
    if(priority)pass={kind:'secret'}
    else if(cue==='replay-flame'||cue==='replay-hood')pass={kind:'secret',replay:cue.slice(7)}
    else if(call)pass={kind:'last-call',call}
    else if(quiz)pass={kind:'quiz'}
    else if(manual)pass=forced(cue,now)
    else{
      const data=feed.read(now)
      pass=planPass(data,history,now)
      const poster=!normal&&pass.kind!=='idle'&&(host||data.live)&&selectTardeo(now)
      if(poster)pass={kind:'tardeo',poster}
      else{
        history=pass.history
        if(host)try{localStorage.setItem(key,JSON.stringify(history))}catch{ /* Optional on locked-down PCs. */ }
      }
    }
    const kind=pass.kind==='secret'?(pass.replay?cue:(feed.secret?.()?.kind||cue)):
      pass.kind==='quiz'&&quiz?.data?.ends<=now?'quiz-result':pass.kind
    story.duration=pass.kind==='quiz'?validDuration(options?.quiz,25):
      kind==='hood'?60:kind==='flame'?25:validDuration(options?.duration,25)
    if(pass.kind!=='idle')options?.report(kind,story.duration)
    document.documentElement.lang=en?'en':'es'
    air.textContent=en?'Live map':'Mapa en directo'
    cast.querySelector('.cast-link img').alt=en?'Jukebox QR code':'Código QR de la jukebox'
    cast.dataset.program=pass.kind
    story.portrait=null
    story.bar=false
    cast.classList.remove('show-demo','tv-live','tv-spotlight','tv-quiz')
    cast.querySelector('.demo-phone')?.remove()
    preview=pass.kind==='tutorial'?demo(root):null
    board.replaceChildren()
    cast.querySelector('.cemetery')?.remove()
    if(pass.kind==='cemetery')cemetery(cast)
    if(pass.kind==='last-call'){
      story.bar=true
      board.append(clockLabel,clock)
    }
    if(pass.kind==='tardeo')showTardeo(board,pass.poster,node,cast.querySelector('header img'),now,en)
    previous=''
    lastDraw=-Infinity
  }
  function showDJ(en,playing,outfit){
    if(story.portrait===outfit)return
    story.portrait=outfit
    cast.classList.add('tv-live','tv-spotlight')
    title.textContent=en?'Now playing':'Ahora suena'
    copy.textContent=en?'Request a song and earn points when it plays.':'Propón una canción y gana puntos cuando suene.'
    const meta=node('div','tv-dj-info')
    const name=alias(pass.award.name)
    const song=node('strong','tv-dj-song',playing.song)
    const score=node('div','tv-dj-score')
    score.append(node('b','','+10'),node('span','',en?'DJ points':'puntos DJ'))
    meta.append(node('div','tv-dj-by',en?'Requested by':'A propuesta de'),
      node('b','tv-dj-name',name),song,node('div','tv-dj-artist',playing.artist),score)
    board.replaceChildren(meta)
    for(const text of [meta.querySelector('.tv-dj-name'),song]){
      const size=parseFloat(getComputedStyle(text).fontSize)
      if(text.scrollWidth>text.clientWidth)text.style.fontSize=Math.max(size*.56,size*text.clientWidth/text.scrollWidth*.98)+'px'
    }
    previous=''
  }
  function draw(view) {
    const signature=JSON.stringify(view)
    if(previous===signature)return
    previous=signature
    title.textContent=view.title
    copy.textContent=view.copy
    cast.classList.toggle('tv-live',!view.map)
    if(view.rows){
      const same=board.dataset.rows===JSON.stringify(view.rows)
      if(same&&board.children.length)return
      board.dataset.rows=JSON.stringify(view.rows)
      const old=Array.from(board.children)
      const rows=view.rows.map((row,i)=>{
        const id=String(row.key)
        const found=old.find(o=>o.dataset.key===id)
        const item=line(row)
        item.dataset.key=id
        const move=found?old.indexOf(found)-i:0
        if(!found || move || found.textContent!==item.textContent) {
          item.style.setProperty('--shift',move?move*103+'%':'.85em')
          item.style.setProperty('--delay',found?'0s':i*.09+'s')
          item.classList.add('tv-arrive')
        }
        return item
      })
      board.replaceChildren(...rows)
    }else if(view.record){
      const next=JSON.stringify(view.record)
      if(board.dataset.record!==next || !board.children.length)board.replaceChildren(record(view.record))
      board.dataset.record=next
    }else board.replaceChildren()
  }
  function story(seconds) {
    const slot=Math.floor(seconds/loopSeconds)
    const en=slot%2===1, t=seconds%loopSeconds
    if(host&&!started)return en
    if(!host&&slot!==lastSlot){
      if(!feed.ready()&&slot===0)return en
      begin(en)
      lastSlot=slot
    }
    if(!host&&t>19)feed.refresh()
    story.secret=options&&cue!=='flame'&&cue!=='hood'?null:feed.secret?.()
    if(story.secret&&pass?.kind!=='secret')begin(en,true)
    if(pass?.kind==='secret'){
      if(pass.replay&&!story.secret){
        const hood=pass.replay==='hood'
        const elapsed=Math.max(0,t/loopSeconds*story.duration-1)*1000
        if(elapsed<(hood?55400:21000))story.secret={kind:pass.replay,elapsed,caught:null}
        air.textContent=en?'Replay':'Repetición'
        draw({map:true,title:hood?(en?'The graffiti artist':'El grafitero'):(en?'The girl with the lighter':'La chica del mechero'),
          copy:en?'Replay · Find the live event on the map to win.':'Repetición · Busca el evento en directo en el mapa para ganar.'})
        return en
      }
      if(story.secret){
        air.textContent=en?'Live · Easter egg':'En directo · Easter egg'
        draw({...secretText(story.secret,en),map:true})
      }else{
        air.textContent=en?'Live map':'Mapa en directo'
        draw({map:true,title:en?'Explore La Catrina':'Explora La Catrina',
          copy:en?'Scan the code to open the map.':'Escanea el código para abrir el mapa.'})
      }
      return en
    }
    if(pass?.kind==='last-call'){
      const {call}=pass
      if(!call.marked&&t>=.75){call.mark();call.marked=true}
      // Three complete Spanish/English pairs in every pass, regardless of Kodi's language.
      const english=Math.floor(t*6/loopSeconds)%2===1
      const remaining=call.end?countdown(call.end,feed.now()):''
      const ended=remaining==='00:00'
      const signature=remaining+english
      if(previous!==signature){
        previous=signature
        document.documentElement.lang=english?'en':'es'
        title.textContent=ended?(english?'Good night!':'¡Buenas noches!'):(english?'Last call for drinks':'Última llamada')
        copy.textContent=ended?(english?'Thanks for coming!':'¡Gracias por venir!'):
          (english?'Order at the bar before 1:30 am.':'Pide tu bebida en la barra antes de la 01:30.')
        if(!remaining)copy.textContent=english?'Order your last drink at the bar.':'Pide tu última bebida en la barra.'
        clockLabel.textContent=!remaining?'':ended?(english?'Closed':'Cerrado'):(english?'Closing in':'Cerramos en')
        clock.textContent=remaining
      }
      return english
    }
    if(pass?.kind==='cemetery')return en
    if(pass?.kind==='tardeo')return en
    if(quiz?.failed){
      if(cue==='quiz'){options.report('idle',0);quiz=null;return en}
      begin(en,true)
    }
    if(quiz){
      if(t-lastDraw>=.25||t<lastDraw){
        lastDraw=t
        paintQuiz(quiz,feed,cast,board,title,copy,en,node)
      }
      return en
    }
    if(preview)return preview(seconds)
    if(pass && (t-lastDraw>=.25 || t<lastDraw)){
      lastDraw=t
      const now=feed.now(), data=feed.read(now)
      const outfit=activePortrait(pass,data,now,t)
      if(outfit)showDJ(en,data.playing,outfit)
      else{
        if(story.portrait){
          story.portrait=null
          cast.classList.remove('tv-spotlight')
          board.replaceChildren()
        }
        const offset=pass.spotlight?portraitSeconds:0
        draw(graphic(en,pass,data,Math.max(0,t-offset)*loopSeconds/(loopSeconds-offset)))
      }
    }
    return en
  }
  return {story,start(en){
    if(!started){started=true;begin(en)}
    return pass.kind!=='idle'
  }}
}
