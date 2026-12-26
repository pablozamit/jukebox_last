import {INVITE_TEXT,SOCIAL_TEXT} from '../src/socialText.mjs'

// Render the controls over the character, without switching the scene or
// including player-provided names in markup.
export function meet(get,icon,people,stop,go,available,invalidate){
  const node=(parent,tag,cls)=>{
    const el=document.createElement(tag)
    el.className=cls
    parent.append(el)
    return el
  }
  const wheel=node(document.body,'div','meet-wheel')
  const note=node(document.body,'aside','meet-note')
  wheel.hidden=note.hidden=true
  wheel.setAttribute('role','group')
  note.setAttribute('aria-live','polite')
  const lang=()=>get()?.lang==='en'?'en':'es'
  const copy=(es,en)=>lang()==='en'?en:es
  const text=()=>SOCIAL_TEXT[lang()]
  const plan=type=>type==='drink'?copy('tomar algo en la barra','get a drink at the bar'):INVITE_TEXT[type]?.[lang()]
  const actions={account:'account',pool:'pool',foosball:'foosball',drink:'bar'}
  const labels=()=>({account:copy('Perfil','Profile'),pool:text().poolInvite,foosball:text().foosballInvite,drink:text().drink})
  let selected='',last='',busy=false,flash='',timer,signature=''
  const dismissed=new Set()
  const button=(parent,label,run,cls='')=>{
    const b=node(parent,'button',cls)
    b.type='button'
    b.textContent=label
    b.disabled=busy
    b.onclick=run
    return b
  }
  let ready=false
  function close(){
    if(!selected)return
    people.tag(selected,true)
    invalidate()
    selected=''
    wheel.hidden=true
    last=''
  }
  function say(message,duration=4200){
    clearTimeout(timer)
    flash=message
    timer=setTimeout(()=>{flash='';draw()},duration)
    draw()
  }
  async function submit(action,success){
    if(busy)return
    busy=true
    close()
    say(copy('Enviando…','Sending…'),12000)
    const session=get().session
    let error
    try{error=await action()}catch{error=text().errorGeneric}
    busy=false
    if(session!==get().session)return
    say(error||success||'')
  }
  function select(uid){
    const person=get().people.find(p=>p.uid===uid)
    if(!person||busy)return
    close()
    stop()
    selected=uid
    people.tag(uid,false)
    wheel.replaceChildren()
    const choices=node(wheel,'div','meet-actions')
    wheel.setAttribute('aria-label',person.name)
    for(const [key,symbol] of Object.entries(actions)){
      const b=button(choices,'',()=>{
        if(key==='account'){close();get().openSocial(uid);return}
        if(!get().meetings.visible){
          close()
          say(copy('En Gente, pulsa «Hacerme visible» para invitar.','Choose “Show me” in People to send invites.'))
          return
        }
        submit(()=>get().meetings.send(uid,key),text().inviteSent+' · '+person.name+' · '+labels()[key])
      })
      b.dataset.action=key
      b.setAttribute('aria-label',key==='account'?labels()[key]+' · '+person.name:
        copy('Proponer a ','Invite ')+person.name+copy(' ',' to ')+plan(key))
      const disc=node(b,'i','')
      disc.innerHTML=icon(symbol)
      node(b,'span','').textContent=labels()[key]
    }
    const name=button(wheel,'',()=>{close();draw()},'meet-name')
    name.setAttribute('aria-label',text().closeButton)
    node(name,'strong','').textContent=person.name
    name.insertAdjacentHTML('beforeend',icon('close'))
    wheel.hidden=false
    ready=false
    note.hidden=true
    wheel.style.visibility='hidden'
    last=''
  }
  function draw(){
    const live=get(),inbox=live?.meetings
    ready=!!inbox&&available()&&!live.paused&&!selected
    if(!ready){note.hidden=true;return}
    const now=live.now
    const row=inbox.rows.find(r=>!inbox.muted&&r.direction==='incoming'&&r.status==='pending'&&!dismissed.has(r.id+'pending'))
      ||inbox.rows.find(r=>r.closedAt>now-45000&&!dismissed.has(r.id+r.status)&&
        (r.status==='accepted'||r.status==='declined'&&r.direction==='outgoing'))
    if(!flash&&!row){note.hidden=true;return}
    note.hidden=false
    const key=JSON.stringify([lang(),flash,busy,row?.id,row?.status])
    if(key===signature)return
    signature=key
    note.replaceChildren()
    const dismiss=()=>{
      if(flash){clearTimeout(timer);flash=''}
      else dismissed.add(row.id+row.status)
      draw()
    }
    if(flash){
      node(note,'strong','').textContent=flash
    }else{
      const incoming=row.direction==='incoming'
      const name=(incoming?row.senderName:row.recipientName)||'DJ'
      const title=node(note,'strong','')
      const detail=node(note,'span','')
      const controls=node(note,'div','')
      if(row.status==='pending'){
        title.textContent=name+' '+text().incoming
        detail.textContent=plan(row.type)
        const reply=status=>submit(()=>get().meetings.reply(row.id,status),status==='declined'?text().declined:'')
        button(controls,text().decline,()=>reply('declined'))
        button(controls,text().accept,()=>reply('accepted'),'yes')
      }else if(row.status==='accepted'){
        title.textContent=text().accepted+' · '+name
        detail.textContent=plan(row.type)
        const destination={pool:copy('Ir al billar','Go to pool'),foosball:copy('Ir al futbolín','Go to foosball'),drink:copy('Ir a la barra','Go to the bar')}
        button(controls,destination[row.type],()=>{dismiss();go(row.type)},'yes')
      }else{
        title.textContent=name+copy(' ha dicho «Ahora no»',' said “Not now”')
        detail.textContent=labels()[row.type]
      }
    }
    if(!busy)button(note,'×',dismiss,'meet-x').setAttribute('aria-label',text().closeButton)
  }
  document.addEventListener('pointerdown',e=>{
    if(selected&&!wheel.contains(e.target)){
      close()
      if(e.target.matches('canvas'))e.stopPropagation()
    }
  },true)
  document.addEventListener('keydown',e=>{if(selected&&e.key==='Escape'){close();draw()}})
  return {select,update(camera){
    if(selected){
      const point=people.anchor(selected,camera)
      if(!point||!available()||get().paused){close()}
      else{
        const w=wheel.offsetWidth,h=wheel.offsetHeight
        const x=Math.round(Math.min(innerWidth-w-7,Math.max(7,point.x-w/2)))
        const top=document.body.hasAttribute('data-quiz')?142:79
        const y=Math.round(Math.min(innerHeight-h-82,Math.max(top,point.y-h+17)))
        const position=x+','+y
        if(position!==last){
          wheel.style.setProperty('--shift',Math.max(-w*.24,Math.min(w*.24,point.x-x-w/2))+'px')
          wheel.style.transform='translate3d('+x+'px,'+y+'px,0)'
          wheel.style.visibility=''
          last=position
        }
      }
    }
    if(!selected&&ready!==!!(get()?.meetings&&available()&&!get().paused))draw()
  },sync(old){
    if(old?.session!==get().session){dismissed.clear();flash='';signature='';close()}
    if(old?.lang!==lang())close()
    draw()
  }}
}
