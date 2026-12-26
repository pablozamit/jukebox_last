import {useEffect,useState} from 'react'
import {doc,collection,query,orderBy,limit,onSnapshot,setDoc,serverTimestamp} from 'firebase/firestore'
import {db} from './firebase'
import {ChevronDown,Radio} from 'lucide-react'

const panel=doc(db,'tvControl/panel')
const choices={
  ticker:['Rótulo con camarera','Waitress banner'],map:['Recorrido 3D','3D tour'],tutorial:['Cómo usar la jukebox','Jukebox tutorial'],
  playing:['Ahora suena','Now playing'],queue:['Cola y votos','Queue and votes'],ranking:['DJs de la noche','DJ leaderboard'],
  missions:['Misiones','Missions'],quiz:['Rock Quiz','Rock Quiz'],tardeo:['Spritz + Gilda','Spritz + Gilda'],
  'last-call':['Última llamada','Last call'],cemetery:['Cementerio','Cemetery'],
  'replay-flame':['Repetición · Mechero','Replay · Lighter'],'replay-hood':['Repetición · Grafiti','Replay · Graffiti'],
  auto:['Siguiente de la rotación','Next in rotation']
}
const terms={...choices,flame:['Mechero','Lighter'],hood:['Grafiti','Graffiti'],credit:['Saludo DJ','DJ shout-out'],
  closing:['Últimos DJs','Closing DJs'],achievement:['Logro','Achievement'],leader:['Nuevo líder','New leader'],
  request:['Pide canción','Request'],duel:['Duelo','Duel'],'quiz-result':['Resultado del quiz','Quiz results'],
  showing:['En pantalla','On screen'],done:['Emitido','Completed'],failed:['Sin emitir','Not played'],
  cancelled:['Interrumpido','Interrupted'],unavailable:['Contenido no disponible','Content unavailable'],
  'not-playing':['Kodi sin vídeo a pantalla completa','Kodi not playing fullscreen'],priority:['Otro aviso prioritario','Priority announcement'],
  disabled:['Desactivada','Disabled'],offline:['Sin conexión','Offline'],stalled:['Visor bloqueado','Viewer stalled'],
  timeout:['Tiempo agotado','Timeout'],'no-fullscreen-kodi':['Kodi fuera de pantalla completa','Kodi not fullscreen'],
  rotation:['Rotación','Rotation'],manual:['Manual','Manual'],scheduled:['Programado','Scheduled']}
const times=new Intl.DateTimeFormat('es-ES',{timeZone:'Europe/Madrid',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'})
const normalize=value=>value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const input='min-w-0 w-full bg-zinc-950 text-white rounded-xl border border-zinc-700 px-3 min-h-11 text-sm'

export default function TvConsole({lang,off}){
  const en=lang==='en',tr=(a,b)=>en?b:a
  const label=k=>terms[k]?.[en?1:0]||k
  const [values,set]=useState(null),[status,pulse]=useState(null),[logs,rows]=useState([])
  const [search,filter]=useState('')
  const visible=search.trim()?logs.filter(r=>normalize([label(r.cue),label(r.state),label(r.reason),label(r.source),
    times.format(r.started||r.at)].join(' ')).includes(normalize(search))):logs
  const [cue,choose]=useState('ticker'),[text,edit]=useState(''),[now,tick]=useState(Date.now)
  const [error,warn]=useState(false),[saving,busy]=useState(false),[sent,track]=useState(null)
  useEffect(()=>{
    const fail=()=>warn(true)
    const stop=[onSnapshot(panel,s=>set(s.data()||{}),fail),
      onSnapshot(doc(db,'tvControl/status'),s=>pulse(s.data()),fail),
      onSnapshot(query(collection(db,'tvHistory'),orderBy('at','desc'),limit(30)),s=>rows(s.docs.map(d=>({id:d.id,...d.data()}))),fail)]
    const t=setInterval(()=>tick(Date.now()),3000)
    return ()=>{clearInterval(t);stop.forEach(f=>f())}
  },[])
  const online=status&&Math.abs(now-status.at)<95000&&status.state==='ready'
  const result=sent&&logs.find(r=>r.token===sent.token)
  const waiting=sent&&!result&&now-sent.at<65000
  async function save(change){
    if(saving||!navigator.onLine){warn(true);return}
    busy(true);warn(false)
    try{
      await setDoc(panel,change,{merge:true})
      if(change.token)track({token:change.token,at:Date.now()})
    }catch{warn(true)}
    finally{busy(false)}
  }
  const lock=!!off||!online||!values||saving||!!waiting
  const state=result?label(result.state)+(result.reason?' · '+label(result.reason):''):waiting?tr('Esperando confirmación del visor…','Waiting for the viewer…'):tr('Sin confirmación del visor','No confirmation received')
  return <div className="border-t border-zinc-800 text-sm">
    <details className="group">
      <summary className="flex items-center justify-between gap-2 min-h-12 cursor-pointer list-none font-bold">
        <span className="flex items-center gap-2"><Radio size={18} className="text-brand-gold"/>{tr('Emitir en TV','TV controls')}</span>
        <span className={online&&!off?'text-emerald-300 text-xs':'text-zinc-400 text-xs'}>{off?tr('Apagada','Off'):online?tr('Conectada','Connected'):tr('Sin señal','Offline')}</span>
        <ChevronDown size={18} className="group-open:rotate-180"/>
      </summary>
      <div className="grid gap-3 pb-3">
        {!online&&<p className="text-xs text-zinc-400">{tr('En espera del puente 2.3.10 y de Kodi.','Waiting for bridge 2.3.10 and Kodi.')}</p>}
        <select aria-label={tr('Contenido','Content')} className={input} value={cue} onChange={e=>choose(e.target.value)}>
          {Object.keys(choices).map(k=><option key={k} value={k}>{label(k)}</option>)}
        </select>
        {cue==='ticker'&&<textarea rows={2} maxLength={100} className={input+' py-2 resize-none'} value={text} onChange={e=>edit(e.target.value)}
          aria-label={tr('Mensaje del rótulo','Banner text')} placeholder={tr('Escribe un mensaje para la tele…','Type a message for the screen…')}/>}
        {cue==='quiz'&&<p className="text-xs text-zinc-400">{tr('Respeta el intervalo entre preguntas y la ronda en curso.','Respects the quiz interval and any open round.')}</p>}
        {cue.startsWith('replay')&&<p className="text-xs text-zinc-400">{tr('Solo se reproduce la escena. No se reparten premios.','Replay only. No rewards.')}</p>}
        <button type="button" className="rounded-xl min-h-11 bg-brand-gold text-black font-bold disabled:opacity-40"
          disabled={lock||(cue==='ticker'&&!text.trim())}
          onClick={()=>save({cue,text:cue==='ticker'?text.trim():'',token:crypto.randomUUID(),requested:serverTimestamp()})}>
          {tr('Mostrar ahora','Show now')}
        </button>
        {sent&&<p role="status" className="text-xs text-amber-100">{state}</p>}
        <div className="mt-1 text-zinc-400 text-xs font-bold uppercase tracking-wider">{tr('Duración de los pases','Screen time')}</div>
        {[['seconds',25,tr('Anuncios y rotación','Ads and rotation')],['quiz',45,'Rock Quiz'],['ticker',10,tr('Rótulos','Banners')]].map(([key,fallback,title])=>
          <label key={key} className="grid grid-cols-[1fr_6rem] items-center gap-2">{title}
            <select className={input} disabled={!values||saving} value={values?.[key]??fallback} onChange={e=>save({[key]:Number(e.target.value)})}>
              {[10,15,20,25,30,45,60,75].map(n=><option key={n} value={n}>{n} s</option>)}
            </select>
          </label>)}
        <div className="mt-1 text-zinc-400 text-xs font-bold uppercase tracking-wider">{tr('Programación · Madrid','Schedule · Madrid')}</div>
        {[['events',tr('Easter eggs en directo','Live Easter eggs')],['calls',tr('Última llamada · 01:00 y 01:15','Last call · 01:00 and 01:15')]].map(([key,title])=>
          <label key={key} className="flex items-center justify-between min-h-11 gap-2">{title}
            <input type="checkbox" className="w-5 h-5 accent-amber-300" checked={values?.[key]!==false} disabled={!values||saving} onChange={e=>save({[key]:e.target.checked})}/>
          </label>)}
      </div>
    </details>
    <details className="group border-t border-zinc-800">
      <summary className="flex items-center justify-between min-h-12 cursor-pointer font-bold">{tr('Historial de emisiones','TV history')}<ChevronDown size={18} className="group-open:rotate-180"/></summary>
      {!!logs.length&&<input className={input+' mb-2'} type="search" value={search} onChange={e=>filter(e.target.value)}
        aria-label={tr('Buscar en las últimas 30 emisiones','Search the last 30 broadcasts')}
        placeholder={tr('Buscar por contenido, estado u hora','Search by content, status or time')}/>}
      <div className="max-h-72 overflow-y-auto">
      {!logs.length&&<p className="text-zinc-400 pb-3">{tr('Aún no hay emisiones registradas.','No broadcasts recorded yet.')}</p>}
      {!!logs.length&&!visible.length&&<p className="text-zinc-400 pb-3">{tr('Sin coincidencias','No matches')}</p>}
      {visible.map(r=><div key={r.id} className="py-2 border-t border-zinc-800">
        <div className="flex flex-wrap gap-2 justify-between"><strong>{label(r.cue)}</strong><span className="tabular-nums">{times.format(r.started||r.at)}</span></div>
        <div className="text-xs text-zinc-400 mt-1">{label(r.source)} · {label(r.state)} · {r.state==='showing'?r.seconds:r.elapsed} s {r.reason?' · '+label(r.reason):''}</div>
      </div>)}
      </div>
    </details>
    {error&&<p role="alert" className="text-red-300">{tr('No se pudo sincronizar la TV.','TV sync failed.')}</p>}
  </div>
}
