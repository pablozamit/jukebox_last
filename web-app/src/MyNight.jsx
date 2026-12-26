import {useEffect,useRef,useState} from 'react'
import {auth} from './firebase'

function story(name,heading,night,stats){
  const canvas=document.createElement('canvas')
  canvas.width=1080;canvas.height=1920
  const ctx=canvas.getContext('2d')
  const bg=ctx.createLinearGradient(0,0,1080,1920)
  bg.addColorStop(0,'#471713');bg.addColorStop(.52,'#170f11');bg.addColorStop(1,'#0c3534')
  ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1920)
  ctx.strokeStyle='#ffcb8126'
  for(let r=87;r<530;r+=11){
    ctx.beginPath();ctx.arc(540,420,r,0,Math.PI*2);ctx.stroke()
  }
  ctx.textAlign='center'
  function label(text,y,font,color='#ffe2a4',x=540,width=910){
    ctx.font=font;ctx.fillStyle=color;ctx.fillText(String(text),x,y,width)
  }
  label('L A   C A T R I N A',284,'bold 47px Georgia')
  label(heading,461,'bold 124px Georgia','#fff1d2')
  label(name,585,'bold 66px Arial','#a2f5df')
  stats.forEach(([text,value],i)=>{
    const x=i%2?775:305,y=837+Math.floor(i/2)*250
    label(value,y,'bold 100px Georgia','#ffe2a4',x,414)
    label(text,y+73,'40px Arial','#fff1d2',x,420)
  })
  label('J U K E B O X   /   '+night,1635,'bold 34px Arial')
  return new Promise(resolve=>canvas.toBlob(blob=>resolve(blob&&new File([blob],'la-catrina-'+night+'.png',{type:'image/png'}))))
}

export default function MyNight({lang,userId,name,close}){
  const ref=useRef(null)
  const [recap,setRecap]=useState(null)
  const [file,setFile]=useState(null)
  const [retry,refresh]=useState(0)
  const en=lang==='en',heading=en?'My night':'Mi noche'
  const stats=recap&&[
    [en?'Requests':'Propuestas',recap.requested],[en?'Played':'Han sonado',recap.played],
    [en?'Votes received':'Votos recibidos',recap.votes],[en?'DJ points':'Puntos DJ',recap.points],
    [en?'DJ rank':'Puesto DJ',recap.rank?'#'+recap.rank:'—'],[en?'Missions':'Misiones',recap.missions+'/3']
  ]
  useEffect(()=>{
    const dialog=ref.current
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  useEffect(()=>{
    let active=true
    async function read(){
      const user=auth.currentUser
      if(!user||user.uid!==userId)throw Error('session')
      const response=await fetch('/api/night',{method:'POST',headers:{Authorization:'Bearer '+await user.getIdToken(),'Content-Type':'application/json'},body:JSON.stringify({action:'summary'})})
      if(!response.ok)throw Error('summary')
      const data=await response.json()
      if(active)setRecap(data)
    }
    read().catch(()=>{if(active)setRecap(false)})
    return ()=>{active=false}
  },[userId,retry])
  useEffect(()=>{
    if(!recap)return
    let active=true
    story(name,heading,recap.night,stats).then(f=>{if(active)setFile(f)})
    return ()=>{active=false}
  },[recap,name,lang])
  function download(){
    const a=document.createElement('a')
    a.href=URL.createObjectURL(file);a.download=file.name;a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  async function share(){
    try{await navigator.share({files:[file]})}
    catch(err){if(err.name!=='AbortError')download()}
  }
  const button='rounded-xl border border-amber-200/30 p-3 text-amber-100 font-semibold'
  return <dialog ref={ref} onCancel={close} aria-labelledby="summary-heading" style={{margin:'auto',maxHeight:'88dvh',width:'min(92vw,420px)',background:'#191316'}} className="backdrop:bg-black/70 text-amber-50 rounded-2xl p-5 border border-amber-200/30">
    <div className="flex items-center justify-between"><h2 id="summary-heading" className="text-2xl font-bold">{heading}</h2>
      <button onClick={close} className="h-11 w-11 text-2xl" aria-label={en?'Close':'Cerrar'}>×</button></div>
    {recap===null?<p role="status">{en?'Loading…':'Cargando…'}</p>:recap===false?
      <button className={button} onClick={()=>{setRecap(null);refresh(n=>n+1)}}>{en?'Could not load. Retry':'No se pudo cargar. Reintentar'}</button>:
      <>
        <p className="truncate">{name} · {recap.night}</p>
        <dl className="my-4">{stats.map(([label,value])=><div key={label} className="flex justify-between py-2 border-b border-white/10"><dt>{label}</dt><dd className="font-bold text-amber-200">{value}</dd></div>)}</dl>
        <p className="text-sm mb-4">{en?'Includes queued and played requests. Only votes from others count.':'Incluye tus propuestas en cola y las que han sonado. Solo cuentan votos de otras personas.'}</p>
        <div className="flex gap-2 flex-wrap">
          {file&&navigator.canShare?.({files:[file]})&&<button className={button} onClick={share}>{en?'Share story':'Compartir historia'}</button>}
          {file&&<button className={button} onClick={download}>{en?'Save image':'Guardar imagen'}</button>}
        </div>
      </>}
  </dialog>
}
