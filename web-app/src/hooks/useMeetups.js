import { useEffect, useState } from 'react'
import { collection, deleteDoc, doc, onSnapshot, query, runTransaction, serverTimestamp, where } from 'firebase/firestore'
import { db } from '../firebase'
import { INVITATION_TTL_MS } from '../../../shared/socialCatalog.mjs'
import { guestName } from '../guestPresence.mjs'

const path = 'rooms/catrina/meetups'
const sessionOf = p => p?.guest ? p.number : p?.version
const ref = uid => doc(db, path, uid)

// Keep the guest's private login ID out of the invitations as well as the roster.
// Each sender has one slot. The timestamp identifies a particular use of it.
export function useMeetups({ enabled, me, session, people, getServerTime, lang, muted }) {
  const [incoming, setIncoming] = useState([])
  const [outgoing, setOutgoing] = useState([])
  const [failed, setFailed] = useState(false)
  const id = enabled && session && me
  useEffect(() => {
    if (!id) return
    const timers = new Map()
    const receive = (update, snapshots) => {
      clearTimeout(timers.get(update))
      const now = getServerTime()
      const rows = []
      for (const snap of snapshots) {
        if (!snap.exists() || snap.metadata.hasPendingWrites) continue
        const data = snap.data()
        const createdAt = data.createdAt.toMillis()
        const expiresAt = createdAt + INVITATION_TTL_MS
        if (expiresAt <= now) {
          if (!snap.metadata.fromCache && now > expiresAt + 5000) deleteDoc(snap.ref).catch(() => {})
          continue
        }
        rows.push({ id: 'meet-' + snap.id + '-' + createdAt, senderId: snap.id,
          recipientId: data.to, fromSession: data.fromSession, toSession: data.toSession,
          type: data.type, status: data.status, createdAt, expiresAt,
          closedAt: data.closedAt?.toMillis(), stamp: data.createdAt })
      }
      update(rows)
      if (rows.length) timers.set(update, setTimeout(() => receive(update, snapshots),
        Math.min(...rows.map(row => row.expiresAt)) - now + 50))
    }
    const fail = () => setFailed(true)
    const stopOut = onSnapshot(ref(id), {includeMetadataChanges:true}, snap => {
      if (!snap.metadata.hasPendingWrites) receive(setOutgoing, [snap])
    }, fail)
    const stopIn = onSnapshot(query(collection(db, path), where('to', '==', id)), {includeMetadataChanges:true}, snap => {
      if (!snap.metadata.hasPendingWrites) receive(setIncoming, snap.docs)
    }, fail)
    return () => {
      for (const timer of timers.values()) clearTimeout(timer)
      stopOut()
      stopIn()
    }
  }, [id, getServerTime])

  const find = uid => people.find(p => p.uid === uid)
  const rows = []
  if (id) for (const row of [...incoming, ...outgoing]) {
    const received = row.recipientId === id
    if (received ? row.toSession !== session || muted : row.senderId !== id || row.fromSession !== session) continue
    const peer = find(received ? row.senderId : row.recipientId)
    const otherSession = received ? row.fromSession : row.toSession
    const active = peer && sessionOf(peer) === otherSession
    if (!active && received && row.status === 'pending') continue
    const name = active ? peer.name : typeof otherSession === 'number' ? guestName(otherSession, lang) : 'DJ'
    rows.push({ ...row, [received ? 'senderName' : 'recipientName']: name })
  }

  async function send(person, type) {
    if (!id || !navigator.onLine) throw Error('unavailable')
    await runTransaction(db, async tx => {
      const mine = ref(id)
      const snap = await tx.get(mine)
      if (snap.exists()) {
        const old = snap.data()
        const age = getServerTime() - old.createdAt.toMillis()
        if (old.status === 'pending' && age < INVITATION_TTL_MS) throw Error('pending invitation')
        if (age < 15000) throw Error('wait before')
      }
      tx.set(mine, { to: person.uid, type, status: 'pending', createdAt: serverTimestamp(),
        fromSession: session, toSession: sessionOf(person) })
    })
  }
  async function respond(row, status) {
    if (!id || !navigator.onLine) throw Error('unavailable')
    await runTransaction(db, async tx => {
      const slot = ref(row.senderId)
      const snap = await tx.get(slot)
      if (!snap.exists() || !snap.data().createdAt.isEqual(row.stamp) || snap.data().status !== 'pending') throw Error('expired')
      tx.update(slot, { status, closedAt: serverTimestamp() })
    })
  }
  return { rows, send, respond, failed }
}
