import {useEffect,useRef,useState} from 'react'
import {doc,onSnapshot,setDoc} from 'firebase/firestore'
import {ChevronDown} from 'lucide-react'
import {db} from './firebase'
import {readRotation,rotationPath} from '../../shared/tvCadence.mjs'

const settings=doc(db,rotationPath)
const labels=[
  ['quiz','Rock Quiz','Rock Quiz'],
  ['tutorial','Tutorial de la jukebox','Jukebox tutorial'],
  ['queue','Cola, votos y peticiones','Queue, votes and requests'],
  ['ranking','Clasificación de DJs','DJ leaderboard'],
  ['playing','Canción en reproducción','Now playing'],
  ['credit','Saludos al DJ y avatares','DJ shout-outs and avatars'],
  ['missions','Misiones y logros','Missions and achievements'],
  ['map','Recorrido por el bar','Bar tour']
]

export default function TvContentSettings({lang,off}){
  const [values,setValues]=useState(null)
  const [error,setError]=useState(false)
  const [pending,setPending]=useState({})
  const writing=useRef(new Set())
  const en=lang==='en'
  const tr=(es,eng)=>en?eng:es
  const never=tr('Nunca','Never')
  useEffect(()=>onSnapshot(settings,{includeMetadataChanges:true},snap=>{
    if(snap.metadata.hasPendingWrites||snap.metadata.fromCache)return
    setValues(readRotation(snap.data()))
    setError(false)
  },()=>{setValues(null);setError(true)}),[])

  async function save(key,n){
    if(writing.current.has(key)||values?.[key]===n)return
    writing.current.add(key)
    setPending(old=>({...old,[key]:n}))
    setError(false)
    try{
      // Do not overwrite another bartender's changes to a different category.
      await setDoc(settings,{[key]:n},{merge:true})
      setValues(old=>({...old,[key]:n}))
    }catch{setError(true)}
    finally{
      writing.current.delete(key)
      setPending(old=>({...old,[key]:undefined}))
    }
  }

  return <details className="group border-t border-zinc-800 mt-2">
    <summary className="flex items-center justify-between cursor-pointer list-none text-sm font-bold py-3">
      {tr('Frecuencia por contenido','Frequency by content')}
      <ChevronDown size={18} className="text-brand-gold group-open:rotate-180"/>
    </summary>
    <p className="text-xs text-zinc-400 mb-3">
      {off?tr('La TV está apagada. Los cambios se aplicarán al activarla.','TV is off. Changes apply when enabled.'):
        tr('Los cambios se guardan al tocar y se aplican en los próximos pases.','Tap to save. Changes apply to upcoming slots.')}
    </p>
    {error&&<p role="alert" className="text-red-400 text-sm">{tr('No se pudo sincronizar. Vuelve a intentarlo.','Could not sync. Try again.')}</p>}
    {labels.map(([key,es,eng])=>{
      const label=en?eng:es,selected=pending[key]??values?.[key]
      const choices=key==='quiz'?[never,'1','2','3','4']:key==='credit'?
        [never,tr('1 de 3','1 in 3'),tr('1 de 2','1 in 2'),tr('Todos','All')]:
        [never,tr('Menos','Less'),tr('Normal','Normal'),tr('Más','More')]
      return <div key={key} className="pb-3" role="group" aria-label={label} data-frequency={key}>
        <div className="flex justify-between items-center gap-1 mb-1 text-sm font-medium">
          <span>{label}{key==='quiz'?tr(' · máximo por hora',' · maximum per hour'):''}</span>
          {pending[key]!=null&&<small role="status">{tr('Guardando…','Saving…')}</small>}
        </div>
        <div className="flex p-1 rounded-xl bg-black/40 gap-1">
          {choices.map((text,n)=><button type="button" key={n} aria-pressed={selected===n}
            aria-label={label+' · '+text} disabled={!values||pending[key]!=null} onClick={()=>save(key,n)}
            className={'flex-1 rounded-lg min-h-11 px-0.5 text-xs font-semibold disabled:opacity-60 '+
              (selected===n?'bg-brand-gold text-black':'text-zinc-300 hover:bg-zinc-800')}>
            {text}
          </button>)}
        </div>
        {key==='quiz'&&values&&<p className="text-xs mt-1.5 text-zinc-400" aria-live="polite">
          {selected?tr('Sin DJs visibles se pausa. Con 1–3, una por hora como máximo. Desde 4, cada '+60/selected+' min si hay pase. Dos rondas sin respuestas pausan el juego 45 min.','Paused without visible DJs. Up to one per hour for 1–3 DJs. With 4 or more, every '+60/selected+' min if slots allow. Two unanswered rounds pause the game for 45 min.'):
            tr('No se abrirán nuevas rondas. La actual podrá terminar.','No new rounds. The current round can finish.')}
        </p>}
      </div>
    })}
  </details>
}
