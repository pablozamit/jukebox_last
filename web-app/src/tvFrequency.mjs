export const frequencyPath = 'state/tv_frequency'
export const intervals = [1, 2, 3, 4, 5, 0]

// A missing document is the initial installation. Malformed settings never enable the TV.
export function readFrequency(snapshot) {
  if (!snapshot.exists()) return 1
  const value = snapshot.data().every
  return intervals.includes(value) ? value : null
}

export function frequencyText(every, lang) {
  if (lang === 'en') {
    if (every === 0) return 'Never'
    return every === 1 ? 'Every song' : 'Every ' + every + ' songs'
  }
  if (every === 0) return 'Nunca'
  return every === 1 ? 'Cada canción' : 'Cada ' + every + ' canciones'
}
