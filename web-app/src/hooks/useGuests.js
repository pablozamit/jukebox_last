import { useCallback, useEffect, useRef, useState } from 'react'
import { collection, deleteDoc, doc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { cleanGuestName, guestLifetime, guestName, guestRoster, heartbeat, moveInterval, visitorKey } from '../guestPresence.mjs'

const preference = 'catrina.hideGuest'
function isHidden() {
  try { return localStorage.getItem(preference) === '1' } catch { return false }
}

export function useGuests({enabled, userId, isRegistered, getServerTime, lang, djName}) {
  const name=cleanGuestName(djName)
  const [hidden, setHidden] = useState(isHidden)
  const [key, setKey] = useState('')
  const [muted, setMuted] = useState(() => {
    try { return localStorage.getItem('catrina.muteGuest') === '1' } catch { return false }
  })
  const mute = value => {
    setMuted(value)
    try { localStorage.setItem('catrina.muteGuest', value ? '1' : '0') } catch { /* session only */ }
  }
  const [number] = useState(() => 100 + Math.floor(Math.random() * 900))
  const [error, setError] = useState(false)
  const [roster, setRoster] = useState([])
  const position = useRef({x: 6, z: 86})
  const onMove = useCallback((x, z) => {
    position.current = {x: Math.round(x * 10), z: Math.round(z * 10)}
  }, [])
  const toggle = () => {
    try { localStorage.setItem(preference, hidden ? '0' : '1') } catch { /* session only */ }
    setHidden(!hidden)
  }
  useEffect(() => {
    if (!enabled || !userId) return
    const visitors = collection(db, 'rooms/catrina/visitors')
    let active = true, mine, unsubscribe, timer, expiry, published = false
    let last = 0, sent, pending = false, cleaned = false
    const remove = () => {
      if (!published) return
      published = false
      deleteDoc(mine).catch(() => { /* Other clients expire a lost connection. */ })
    }
    function publish() {
      if (!active || !mine || !name || hidden || isRegistered || pending || document.hidden ||
          auth.currentUser?.uid !== userId || !auth.currentUser?.isAnonymous || !navigator.onLine) return
      const current = position.current
      const elapsed = Date.now() - last
      if (published && (elapsed < moveInterval ||
          (sent && sent.x === current.x && sent.z === current.z && elapsed < heartbeat))) return
      sent = current
      last = Date.now()
      pending = published = true
      setDoc(mine, {...current, number, name, muted, seen: serverTimestamp()})
        .then(() => { if (active) setError(false) })
        .catch(() => { if (active) { setError(true); sent=null } })
        .finally(() => { pending = false })
    }
    // A short app switch should not make a DJ vanish mid-conversation.
    // No writes while hidden. The 75 s lease and pagehide still remove departures.
    const visibility = () => { if (!document.hidden) { sent=null; publish() } }
    const storage = event => { if (event.key === preference) setHidden(isHidden()) }
    visitorKey(userId).then(key => {
      if (!active) return
      setKey(key)
      mine = doc(visitors, key)
      const visible = query(visitors, orderBy('seen', 'desc'), limit(100))
      unsubscribe = onSnapshot(visible, snapshot => {
        const rows = snapshot.docs.map(item => {
          const {x,z,number,name,seen} = item.data()
          return {id: item.id, x,z,number,alias:name, seen: seen?.toMillis() || 0}
        })
        function refresh() {
          clearTimeout(expiry)
          const now = getServerTime()
          const people = guestRoster(rows, key, now, lang)
          setRoster(previous => JSON.stringify(previous) === JSON.stringify(people) ? previous : people)
          const next = Math.min(...rows.filter(row => row.id !== key && row.seen + guestLifetime > now)
            .map(row => row.seen + guestLifetime))
          if (Number.isFinite(next)) expiry = setTimeout(refresh, next - now + 20)
        }
        refresh()
        // Clear abandoned sessions on the next visit. Rules independently
        // check server time and refuse removal of any active visitor.
        if (!cleaned && !snapshot.metadata.fromCache) {
          cleaned = true
          for (const row of rows.filter(v => v.seen && v.seen < getServerTime() - 150000).slice(-3)) {
            deleteDoc(doc(visitors, row.id)).catch(() => {})
          }
        }
      }, () => { setRoster([]); setError(true) })
      if (name && !isRegistered && !hidden) {
        publish()
        timer = setInterval(publish, 250)
      }
    }).catch(() => { if (active) setError(true) })
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', remove)
    window.addEventListener('pageshow', publish)
    window.addEventListener('storage', storage)
    return () => {
      active = false
      clearInterval(timer)
      clearTimeout(expiry)
      unsubscribe?.()
      remove()
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', remove)
      window.removeEventListener('pageshow', publish)
      window.removeEventListener('storage', storage)
    }
  }, [enabled, userId, isRegistered, hidden, number, name, muted, getServerTime, lang])
  return {roster, muted, mute, number, id: name && key && 'guest-' + key, name: name || guestName(number, lang), hidden, toggle, error, onMove}
}
