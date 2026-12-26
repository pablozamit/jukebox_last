import {useEffect,useRef,useState} from 'react'
import {doc,runTransaction} from 'firebase/firestore'
import {auth,db} from './firebase'
import {cleanGuestName} from './guestPresence.mjs'
import skull from './tv-skull.svg'
import './DjNameGate.css'

export default function DjNameGate({uid,lang,setLang,login,hidden}){
  const dialog=useRef(null)
  const [value,edit]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(false)
  const en=lang==='en',name=cleanGuestName(value)
  useEffect(()=>{
    const node=dialog.current
    node.querySelector('h2').setAttribute('autofocus','')
    node.showModal()
    return ()=>node.close()
  },[])
  async function save(e){
    e.preventDefault()
    if(!name||busy)return
    setBusy(true)
    setError(false)
    try{
      const ref=doc(db,'users',uid)
      await runTransaction(db,async tx=>{
        const profile=await tx.get(ref)
        if(auth.currentUser?.uid!==uid||!profile.exists())throw Error('session')
        if(!cleanGuestName(profile.data().djName))tx.update(ref,{djName:name})
      })
    }catch{setError(true)}
    finally{setBusy(false)}
  }
  return <dialog ref={dialog} className="dj-entry" aria-labelledby="entry-title" onCancel={e=>e.preventDefault()}>
    <form onSubmit={save}>
      <div className="entry-brand"><img src={skull} alt=""/>La Catrina
        <button type="button" onClick={()=>setLang(en?'es':'en')}>{en?'Español':'English'}</button>
      </div>
      <h2 tabIndex={-1} id="entry-title">{en?'Choose a DJ name':'Elige tu apodo'}</h2>
      <p>{hidden?(en?'Your name appears with your songs. Your avatar stays hidden.':'Tu nombre saldrá en tus canciones. Tu personaje seguirá oculto.'):(en?'Others will see your nickname on the map and with your songs.':'Los demás verán tu apodo en el mapa y en tus canciones.')}</p>
      <label htmlFor="dj-alias">{en?'DJ name':'Nombre de DJ'}</label>
      <input id="dj-alias" autoComplete="off" autoCapitalize="words" maxLength={20} required
        placeholder={en?'e.g. Luna':'Ej. Luna'} value={value} onChange={e=>{edit(e.target.value);setError(false)}}/>
      {value&&!name&&<small role="status">{en?'Use at least one letter or number. Choose a nickname, not an email.':'Usa un apodo con alguna letra o número y sin correo electrónico.'}</small>}
      {error&&<small role="alert">{en?'Could not save your name. Check your connection and try again.':'No se pudo guardar. Comprueba tu conexión e inténtalo otra vez.'}</small>}
      <button className="entry-go" disabled={!name||busy}>{busy?(en?'Saving…':'Guardando…'):(en?'Enter the bar':'Entrar al bar')}</button>
      {login&&<><span>{en?'No account needed':'Sin crear una cuenta'}</span>
        <button className="entry-login" type="button" disabled={busy} onClick={login}>{en?'Already have an account? Sign in':'¿Ya tienes cuenta? Inicia sesión'}</button></>}
    </form>
  </dialog>
}
