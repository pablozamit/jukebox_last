export const guestLifetime = 75000
export const heartbeat = 30000
export const moveInterval = 1250
const guestOutfit = {top:'tee-teal', hair:'hair-short', colors:{top:'#24566a', hair:'#321f1e'}}

// Each guest owns one document. Keep the Firebase UID out of the public roster.
export async function visitorKey(uid) {
  const bytes = new TextEncoder().encode('catrina-3d:' + uid)
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase()
}

export function guestZone(x, z) {
  if (z >= 20) return 'wc'
  if (z < 0) return 'terrace'
  if (z < 1.9) return 'entrance'
  if (z < 4.1) return 'foosball'
  if (z < 8.2) return 'pool'
  if (z < 12 && x > -.5) return 'jukebox'
  return z > 12 && x > -.6 ? 'bar' : 'tables'
}

export function cleanGuestName(input){
  if(typeof input!=='string')return ''
  const name=input.trim().replace(/\s+/gu,' ').normalize('NFC')
  if(!name||name.length>20||!/[\p{L}\p{N}]/u.test(name)||/[\p{Cc}\p{Cf}<>@]/u.test(name))return ''
  return /^(?:an[oó]nim[oa]|anonymous|guest|invitado)(?: \d+)?$/i.test(name)?'':name
}

export function guestName(number, lang) {
  return (lang === 'en' ? 'Guest ' : 'Invitado ') + number
}

export function guestRoster(rows, ownKey, now, lang) {
  return rows.filter(row => row.id !== ownKey && row.seen > now - guestLifetime)
    .sort((a,b) => a.id.localeCompare(b.id))
    .map(({id, x, z, number, alias}) => ({
      uid: 'guest-' + id, guest: true, number, name: cleanGuestName(alias) || guestName(number, lang), equipped: guestOutfit,
      x: x / 10, z: z / 10, zone: guestZone(x / 10, z / 10),
    }))
}
