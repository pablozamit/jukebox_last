import { visitorKey } from './guestPresence.mjs'
import { displayTrack } from '../estudio/tracks.mjs'

export const recentWindow = 2 * 60 * 60 * 1000

// Different guests can share both the "anonymous" label and a guest number.
// Match the author of the proposal, never the displayed name or a voter.
export async function proposalsByAuthor(events, uid, guest) {
  const rows = events.filter(e => e?.kind === 'vote_event' && e.type === 'proposal' &&
    typeof e.userId === 'string' && e.userId && typeof e.songId === 'string' && e.songId && Number.isFinite(e.ts))
  const authors = new Set(rows.map(e => e.userId))
  const author = guest ? (await Promise.all([...authors].map(async id =>
    'guest-' + await visitorKey(id) === uid ? id : null))).find(Boolean) : uid
  return rows.filter(e => e.userId === author)
    .map(({songId, title, ts}) => ({id:songId, title, ts}))
    .sort((a,b) => b.ts - a.ts)
}

export function proposalTracks(rows, {catalog, activeQueue, cooldowns, playing, now}) {
  const tracks = new Map()
  for (const {id, title, ts} of rows) {
    if (ts < now - recentWindow || ts > now + 30000 || tracks.has(id)) continue
    const queued = activeQueue[id]
    const started = queued?.firstVotedAt?.toMillis?.() ?? queued?.firstVotedAt
    const played = cooldowns[id] >= ts - 3000
    const inQueue = queued && (queued.votes > 0) && (!started || Math.abs(started - ts) < 30000)
    const status = playing === id ? 'playing' : inQueue ? 'queued' : played ? 'played' : null
    if (!status) continue
    const item = catalog.find(s => s.id === id)
    const track = displayTrack({id, title: item?.title || title || id.replace(/\.mp4$/i, ''), artist:item?.artist || ''})
    tracks.set(id, {...track, status})
  }
  return [...tracks.values()]
}
