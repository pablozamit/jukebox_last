import { translate } from '../estudio/locale.mjs'
import { storyFrame, proposalAward, startPoints } from './tvStory.mjs'
import './tvDemo.css'

const symbols = {
  search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
  queue:'<path d="M3 5h18M3 12h11M3 19h8M18 11v9m-3-3 3 3 3-3"/>',
  heart:'<path d="M12 21 3 12C-2 5 7 0 12 6c5-6 14-1 9 6Z"/>',
  note:'<path d="M9 17V5l11-2v12M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/>',
  star:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>',
  compass:'<circle cx="12" cy="12" r="10"/><path d="m17 7-3 7-7 3 3-7Z"/>',
}
const icon = key => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${symbols[key]}</svg>`
const disc = '<div class="demo-disc"></div>'
const meter = '<div class="demo-meter">'+Array.from({length:15},(_,i)=>
  `<i style="animation-delay:-${(i*17)%11/10}s;animation-duration:${.45+(i%4)*.085}s"></i>`).join('')+'</div>'

function captions(en, phase) {
  const es = {
    intro:['Tú eliges la música','Escanea el QR, propón canciones y vota.'],
    home:['Busca tu canción','Toca «Buscar canción» en la jukebox.'],
    search:['Propón un tema','Escribe el artista y pulsa «Proponer».'],
    queue:['Cada voto cuenta','Tu canción sube con los votos del bar.'],
    first:['¡Va primera!','Cuando termine Zombie, sonará la más votada.'],
    play:['Ahora suena la tuya','Back in Black ganó con 6 votos.'],
    award:['+'+proposalAward+' puntos de DJ','Los ganas cuando suena tu propuesta.']
  }
  const eng = {
    intro:['You pick the music','Scan the QR code to request songs and vote.'],
    home:['Find your song','Tap “Search songs” on the jukebox.'],
    search:['Request a song','Type the artist and tap “Request”.'],
    queue:['Every vote counts','Votes from the bar move your song up the queue.'],
    first:['You’re at the top!','After Zombie, the song with the most votes plays next.'],
    play:['Your song is on','Back in Black won with 6 votes.'],
    award:['+'+proposalAward+' DJ points','You earn them when your song plays.']
  }
  return (en ? eng : es)[phase]
}

function panel(screen,en) {
  const tr = s => translate(en?'en':'es',s)
  const now = `<div class="demo-now">${disc}<div><small>${tr('SONANDO AHORA')}</small><strong>Zombie</strong><span>The Cranberries</span></div></div>`
  const title = s => `<div class="demo-title">${tr(s)}</div>`
  const action = (name,label) => `<div class="demo-action">${icon(name)}${tr(label)}</div>`
  if (screen==='home') return title('¿Qué ponemos?')+now+
    `<div class="demo-action demo-primary demo-tap">${icon('search')}${tr('Buscar canción')}${icon('arrow')}</div>`+
    action('queue','Cola y votos')+action('heart','Favoritas')+action('note','Mis canciones')+
    `<div class="demo-explore">${icon('compass')}${en?'Explore the bar':'Explorar el bar'}</div>`
  if (screen==='search') return title('Buscar canción')+
    `<div class="demo-query">${icon('search')}<b></b></div>
     <div class="demo-results">${['Back in Black','Highway to Hell','Thunderstruck'].map((song,i)=>
       `<div class="demo-result"><div><strong>${song}</strong><span>AC/DC</span></div>
       <b class="${i===0?'demo-tap':''}">${tr('Proponer')}</b></div>`).join('')}</div>
     <div class="demo-keys">${['QWERTYUIOP','ASDFGHJKL','ZXCVBNM/'].map(keys=>
       '<div>'+[...keys].map(key=>`<b data-key="${key}">${key}</b>`).join('')+'</div>').join('')}</div>
     <div class="demo-notice">✓ &nbsp;${tr('Añadida a la cola')}</div>`
  if (screen==='queue') return title('Cola y votos')+now+
    `<div class="demo-clock"><div><i></i></div><b></b></div>
      <div class="demo-rankhead"><span>${en?'Up next':'A continuación'}</span><span>${tr('Votos')}</span></div>
      <div class="demo-list">${[['Creep','Radiohead',4],['Song 2','Blur',2],['Back in Black','AC/DC · DJ Luna',1]].map(([song,artist,votes],i)=>
        `<div class="demo-row" style="--pos:${i}"><b>${i+1}</b><div><strong>${song}</strong><span>${artist}</span></div><b>${votes}</b></div>`
      ).join('')}</div>`
  if (screen==='play') return `<div class="demo-play"><small>${tr('SONANDO AHORA')}</small>
    ${disc}<strong>Back in Black</strong><span>AC/DC</span>${meter}
    <b>${en?'Requested by':'Propuesta de'} DJ Luna</b></div>`
  if (screen==='award') return `<div class="demo-award">
    <div class="demo-medal">${icon('star')}</div><strong>DJ Luna</strong>
    <div class="demo-gain">+${proposalAward}</div><small>${en?'DJ points':'Puntos de DJ'}</small>
    <div class="demo-score">${startPoints} ${icon('arrow')} <b>${startPoints}</b></div>
    <span>Back in Black · AC/DC</span></div>`
  return ''
}

function updateQueue(view, state) {
  const {position, votes, t, remaining} = state
  const progress = view.querySelector('.demo-clock i')
  progress.style.transform = 'scaleX('+ Math.min(1,.63+.37*(t-7.85)/7.01) +')'
  const time = view.querySelector('.demo-clock b')
  const countdown = '0:0'+remaining
  if (time.textContent !== countdown) time.textContent=countdown
  if (view.dataset.votes===String(votes)) return
  view.dataset.votes=String(votes)
  const rows=view.querySelectorAll('.demo-row')
  rows.forEach((row,i)=>{
    const rank = i===2 ? position : i+1+Number(i+1>=position)
    row.style.setProperty('--pos',rank-1)
    row.firstElementChild.textContent=rank
  })
  const mine=rows[2]
  mine.classList.toggle('winner',position===1)
  mine.lastElementChild.textContent=votes
  if(votes>1) mine.lastElementChild.animate(
    [{transform:'scale(1)'},{transform:'scale(1.45)'},{transform:'scale(1)'}],
    {duration:420,easing:'ease-out'})
}

export function demo(root) {
  const cast=root.querySelector('.cast')
  const phone=document.createElement('div')
  phone.className='demo-phone'
  phone.innerHTML=`<div class="demo-glass"><div class="demo-cutout"></div>
    <div class="demo-user"><b>DJ Luna</b><span>Demo</span></div><div class="demo-view"></div></div>`
  cast.append(phone)
  const view=phone.querySelector('.demo-view')
  const heading=root.querySelector('h1'), description=root.querySelector('p')
  let previous, caption, english
  return seconds=>{
    const state=storyFrame(seconds)
    const {screen,t}=state
    if(english!==state.english){
      english=state.english
      document.documentElement.lang=english?'en':'es'
      root.querySelector('.cast-air').textContent=english?'Live map':'Mapa en directo'
      root.querySelector('.cast-link img').alt=english?'Jukebox QR code':'Código QR de la jukebox'
      caption=null
    }
    const phase=screen==='queue' && state.position===1?'first':screen
    if(caption!==phase){
      caption=phase
      const [headline,copy]=captions(english,phase)
      heading.textContent=headline
      description.textContent=copy
      for(const node of [heading,description]) node.animate(
        [{transform:'translateY(12px)',opacity:0},{transform:'none',opacity:1}],
        {duration:310,easing:'ease-out'})
    }
    if(previous!==screen){
      previous=screen
      view.className='demo-view'
      cast.classList.toggle('show-demo',screen!=='intro')
      view.dataset.screen=screen
      delete view.dataset.votes
      if(screen!=='intro'){
        view.innerHTML=panel(screen,english)
        view.animate([{transform:'translateX(15%)',opacity:0},{transform:'none',opacity:1}],{duration:280,easing:'ease-out'})
      }
    }
    if(screen==='home'||screen==='search') view.classList.toggle('tapping',state.tap)
    if(screen==='search'){
      const input=view.querySelector('.demo-query b')
      if(input.textContent!==state.query) {
        input.textContent=state.query
        view.querySelector(`[data-key="${state.query.at(-1)}"]`)?.animate(
          [{background:'#ffcd84',color:'#151019',transform:'translateY(-15%) scale(1.2)'},{transform:'none'}],
          {duration:260})
      }
      view.classList.toggle('results',state.query.length>=2)
      if(t>=7 && !view.classList.contains('submitted')){
        view.classList.add('submitted')
        view.querySelector('.demo-tap').textContent=english?'Added':'Añadida'
      }
    } else if(screen==='queue') updateQueue(view,state)
    else if(screen==='award'){
      const score=view.querySelector('.demo-score b')
      if(score.textContent!==String(state.points)) score.textContent=state.points
    }
    return english
  }
}
