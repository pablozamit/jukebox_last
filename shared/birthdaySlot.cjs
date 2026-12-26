// The installed TV scheduler reads two fixed time slots over Python urllib.
// Reuse the 25s slot only after BOTH public game events have ended tonight.
// Phone/game clocks and award checks always retain their original times.
const birthdayAt=Date.parse('2026-12-26T23:59:00+01:00')
function tvSlot(now,entry,hoodEntry,agent){
  if(!/^Python-urllib\//i.test(agent||''))return null
  if(now<jobStart||now>=birthdayAt+45000)return null
  if(!(Math.max(entry,hoodEntry)+120000<now))return null
  return birthdayAt
}
const jobStart=Date.parse('2026-12-26T23:20:00+01:00')
module.exports={tvSlot,birthdayAt}
