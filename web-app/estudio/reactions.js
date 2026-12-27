import {choices} from '../../shared/reactions.mjs'
import {Vector3} from 'three'

export function reactions({read,guests,hero,notify,icon}){
  let play,seen=new Set(),from=0,lastBurst=0,lastNotice=0
  const floating=new Map(),point=new Vector3()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const en=()=>read()?.lang==='en'
  const tr=(es,eng)=>en()?eng:es
  function mount(panel){
    const row=panel.querySelector('.reactions')
    for(const [kind,emoji,es,eng] of choices){
      const button=document.createElement('button')
      button.dataset.react=kind
      button.innerHTML='<span>'+emoji+'</span><b></b>'
      button.onclick=async()=>{
        const state=read()?.reactions
        if(!state||state.pending||!state.canReact)return
        if(state.selected===kind)return notify(tr('Ya has reaccionado. Puedes cambiar de emoji.','Already reacted. Pick a different emoji to change it.'))
        const result=await state.send(kind)
        if(read()?.reactions.play!==state.play)return
        if(result===429)notify(tr('Espera unos segundos para cambiar.','Wait a few seconds to switch.'))
        else if(result===409)notify(tr('La canción ya ha cambiado.','The track has changed.'))
        else if(result!==200)notify(tr('No se pudo enviar. Inténtalo de nuevo.','Couldn’t send. Try again.'))
      }
      row.append(button)
    }
    const hits=document.createElement('button')
    hits.className='open-hits'
    hits.onclick=()=>read()?.hits()
    hits.innerHTML=icon('stats')+'<span></span>'
    row.append(hits)
  }
  function update(panel){
    const state=read()?.reactions,row=panel.querySelector('.reactions')
    if(!row)return
    row.hidden=!state?.canReact
    if(row.hidden)return
    row.ariaLabel=tr('Reacciona sin gastar votos','React without spending votes')
    choices.forEach(([kind,emoji,es,eng],i)=>{
      const button=row.children[i],n=state.counts[kind]||0
      button.title=tr(es,eng)
      button.ariaLabel=button.title+' · '+n
      button.setAttribute('aria-pressed',String(state.selected===kind))
      button.setAttribute('aria-busy',String(state.pending===kind))
      const label=n>99?'99+':String(n||'')
      if(button.lastChild.textContent!==label)button.lastChild.textContent=label
    })
    row.lastChild.lastChild.textContent=tr('Temazos','Top hits')
  }
  function float(emoji,id){
    floating.get(id)?.remove()
    const bubble=document.createElement('span')
    bubble.className='reaction-float'
    bubble.ariaHidden='true'
    bubble.textContent=emoji
    document.body.append(bubble)
    floating.set(id,bubble)
    setTimeout(()=>{bubble.remove();if(floating.get(id)===bubble)floating.delete(id)},2200)
  }
  function burst(){
    if(reduced.matches)return
    for(let i=0;i<16;i++){
      const dot=document.createElement('i')
      dot.className='reaction-spark'
      dot.style.left=(i+.5)*6.25+'%'
      dot.style.background=['#ffc46a','#ff875b','#64ffcd'][i%3]
      document.body.append(dot)
      dot.animate([{transform:'translateY(0)'},{transform:'translateY(-28vh) rotate(250deg)',offset:.55},
        {transform:'translateY(-12vh) rotate(450deg)',opacity:0}],{duration:1350,delay:i%5*60}).finished.then(()=>dot.remove())
    }
  }
  function sync(isDJ){
    const {reactions:state,actors,now,session,overlayOpen}=read()
    if(!state)return
    if(play!==state.play){
      play=state.play;from=now;seen.clear()
      for(const bubble of floating.values())bubble.remove()
      floating.clear()
    }
    const group=new Set()
    let fresh=false
    for(const event of state.events){
      const {kind,at,actor,first}=event
      const key=actor+':'+at
      if(at<from||now-at>5500)continue
      if(first)group.add(actor)
      if(seen.has(key))continue
      const id=actors[actor]
      if(!id&&!Object.keys(actors).length&&now-at<1200)continue
      seen.add(key)
      if(document.hidden||overlayOpen)continue
      const emoji=choices.find(c=>c[0]===kind)?.[1]
      if(emoji&&id)float(emoji,id)
      if(first)fresh=true
      if(first&&isDJ&&id!==session&&now-lastNotice>4500){
        lastNotice=now
        notify(emoji+tr(' ¡Han reaccionado a tu canción!',' Someone reacted to your song!'))
      }
    }
    if(fresh&&group.size>=3&&now-lastBurst>12000){lastBurst=now;burst()}
  }
  function position(camera){
    for(const [id,bubble] of floating){
      let pos
      if(id===read()?.session){
        hero.getWorldPosition(point)
        point.y+=1.75
        point.project(camera)
        if(hero.visible&&Math.abs(point.z)<1)pos={x:(1+point.x)*innerWidth/2,y:(1-point.y)*innerHeight/2}
      }else pos=guests.anchor(id,camera)
      bubble.hidden=!pos||pos.x<0||pos.x>innerWidth||pos.y<0||pos.y>innerHeight
      if(pos){
        bubble.style.left=Math.max(28,Math.min(innerWidth-28,pos.x))+'px'
        bubble.style.top=Math.max(pos.y-18,156)+'px'
      }
    }
  }
  return {mount,update,sync,position}
}
