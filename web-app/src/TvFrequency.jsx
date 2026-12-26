import { useEffect, useRef, useState } from 'react'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { Tv } from 'lucide-react'
import TvContentSettings from './TvContentSettings'
import TvConsole from './TvConsole'
import { db } from './firebase'
import { frequencyPath, intervals, readFrequency, frequencyText } from './tvFrequency.mjs'

const settings = doc(db, frequencyPath)

export default function TvFrequency({ lang }) {
  const en = lang === 'en'
  const [value, setValue] = useState(null)
  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)
  const dragging = useRef(false)
  const writing = useRef(false)
  const selected = draft ?? value
  const text = selected == null ? '…' : frequencyText(selected, lang)

  useEffect(() => onSnapshot(settings, { includeMetadataChanges: true }, snap => {
    if (snap.metadata.hasPendingWrites || snap.metadata.fromCache) return
    const next = readFrequency(snap)
    setValue(next)
    if (!writing.current) setError(next == null)
  }, () => {
    setValue(null)
    setError(true)
  }), [])

  async function save(next) {
    if (writing.current || value == null) return
    setDraft(null)
    if (next === value) return
    writing.current = true
    setSaving(true)
    setError(false)
    setDraft(next)
    try {
      await setDoc(settings, { every: next })
      setValue(next)
    } catch {
      setError(true)
    } finally {
      writing.current = false
      setSaving(false)
      setDraft(null)
    }
  }

  const disabled = value == null || saving
  return (
    <section className="bg-zinc-900 border border-zinc-800 rounded-2xl px-4 pt-4 pb-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="tv-frequency" className="flex items-center gap-2 text-sm font-bold">
          <Tv size={18} className="text-brand-gold" />{en ? 'TV frequency' : 'Frecuencia en TV'}
        </label>
        <span aria-live="polite" className="text-sm font-bold text-brand-gold">
          {saving ? (en ? 'Saving…' : 'Guardando…') : text}
        </span>
      </div>
      <div className="mx-3 pt-1">
        <input id="tv-frequency" type="range" min="0" max="5" step="1"
          className="block h-10 w-full accent-brand-gold cursor-pointer disabled:opacity-50"
          value={Math.max(0, intervals.indexOf(selected))} disabled={disabled}
          aria-valuetext={text}
          onPointerDown={e => {
            dragging.current = true
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onChange={e => {
            const next = intervals[e.currentTarget.valueAsNumber]
            if (dragging.current) setDraft(next)
            else save(next)
          }}
          onPointerUp={e => {
            dragging.current = false
            save(intervals[e.currentTarget.valueAsNumber])
          }}
          onLostPointerCapture={() => {
            if (dragging.current) setDraft(null)
            dragging.current = false
          }}
        />
        <div className="flex justify-between mx-2 -mt-2">
          {intervals.map(n => (
            <div key={n} className="flex w-0 justify-center">
              <button type="button" className={'min-w-11 h-10 text-xs font-bold cursor-pointer ' +
                (n === selected ? 'text-brand-gold' : 'text-zinc-400')}
                disabled={disabled} aria-pressed={n === selected}
                aria-label={frequencyText(n, lang)} onClick={() => save(n)}>
                {n || frequencyText(0, lang)}
              </button>
            </div>
          ))}
        </div>
      </div>
      {error && <p role="alert" className="pb-2 text-sm text-red-400">
        {en ? 'Could not sync TV settings. Try again.' : 'No se pudo sincronizar la TV. Vuelve a intentarlo.'}
      </p>}
      <TvConsole lang={lang} off={selected==null||selected===0}/>
      <TvContentSettings lang={lang} off={selected===0}/>
    </section>
  )
}
