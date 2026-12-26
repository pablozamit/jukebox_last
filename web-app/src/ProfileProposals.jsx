import { useEffect, useState } from 'react'
import { collectionGroup, onSnapshot, query, where } from 'firebase/firestore'
import { ListMusic, Music2 } from 'lucide-react'
import { db } from './firebase'
import { resolveSongId } from './appLogic'
import { proposalsByAuthor, proposalTracks } from './profileProposals.mjs'

const labels = {
  es: { title:'Canciones propuestas', period:'Últimas 2 h', queued:'En cola', playing:'Sonando', played:'Ya sonó',
    loading:'Buscando propuestas…', empty:'No hay propuestas recientes.',
    error:'No se han podido cargar las propuestas.', retry:'Reintentar' },
  en: { title:'Song requests', period:'Last 2 hours', queued:'Queued', playing:'Playing', played:'Played',
    loading:'Loading requests…', empty:'No song requests in the past two hours.',
    error:'Could not load song requests.', retry:'Try again' },
}

export default function ProfileProposals({uid, guest, lang, venue}) {
  const [rows, setRows] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const t = labels[lang] || labels.es
  useEffect(() => {
    let revision = 0
    // The bridge prunes old events. Listen only for the lifetime of this card.
    const feed = query(collectionGroup(db, 'voteEvents'), where('kind', '==', 'vote_event'))
    const unsubscribe = onSnapshot(feed, snapshot => {
      const current = ++revision
      proposalsByAuthor(snapshot.docs.map(d => d.data()), uid, guest)
        .then(songs => { if (current === revision) setRows(songs) })
        .catch(() => { if (current === revision) setRows(false) })
    }, () => { revision++; setRows(false) })
    return () => { revision++; unsubscribe() }
  }, [uid, guest, attempt])
  const {catalog, activeQueue, cooldowns, isBridgeActive, nowPlaying, getServerTime} = venue
  const playing = isBridgeActive ? resolveSongId(nowPlaying, catalog) : null
  const tracks = rows && proposalTracks(rows, {catalog, activeQueue, cooldowns, playing, now:getServerTime()})
  return <section className="profile-proposals" aria-label={t.title}>
    <h3><ListMusic size={19} aria-hidden="true"/>{t.title}<small>{t.period}</small></h3>
    {rows === null ? <p role="status">{t.loading}</p> : rows === false ?
      <p role="alert">{t.error} <button type="button" className="social-text-button" onClick={() => {setRows(null); setAttempt(n => n + 1)}}>{t.retry}</button></p> :
      !tracks.length ? <p>{t.empty}</p> :
      <ul>{tracks.map(track => <li key={track.id}>
        <Music2 size={16} aria-hidden="true"/>
        <div><strong>{track.song}</strong>{track.artist && <span>{track.artist}</span>}</div>
        <small data-state={track.status}>{t[track.status]}</small>
      </li>)}</ul>}
  </section>
}
