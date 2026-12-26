import { guestRoster } from './guestPresence.mjs'
import { isPresenceCurrent } from './socialLifecycle.mjs'

// A public display gets anonymous figures only. Don't pass names, outfits,
// profile details or session numbers into the renderer.
export function tvRoster(visitors, members, now) {
  const people = guestRoster(visitors, null, now, 'es')
    .filter(p => p.z >= 0 && p.z < 19.6)
    .map(({uid,x,z,zone,guest,equipped}) => ({uid,x,z,zone,guest,equipped}))
  for (const p of members) {
    if (!isPresenceCurrent(p,now) || !['entrance','pool','bar','foosball','tables'].includes(p.zone)) continue
    people.push({ uid: 'member-'+p.id, zone: p.zone })
  }
  return people
}
