// Treat stored suggestions as untrusted, including records from older clients.
export function youtubeVideo(value) {
  if(typeof value !== 'string' || value.length > 2048) return ''
  const raw=value.trim()
  if(!raw || /[\s\\\u0000-\u001f]/u.test(raw)) return ''
  try {
    const url=new URL(/^https?:\/\//i.test(raw) ? raw : 'https://'+raw)
    if(url.username || url.password || url.port) return ''
    const short=url.hostname==='youtu.be'
    if(!short && !['www.youtube.com','youtube.com','m.youtube.com','music.youtube.com'].includes(url.hostname)) return ''
    const id=short ? url.pathname.slice(1).replace(/\/$/,'')
      : url.pathname==='/watch' ? url.searchParams.get('v')
      : url.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)\/?$/)?.[1]
    return id && /^[\w-]{11}$/.test(id) ? 'https://www.youtube.com/watch?v='+id : ''
  } catch {return ''}
}

export function suggestionRow(id, data) {
  return {
    id,
    title:typeof data.title==='string' && data.title.trim() ? data.title.trim().slice(0,240) : '—',
    youtubeUrl:youtubeVideo(data.youtubeUrl),
    timestamp:Number.isSafeInteger(data.timestamp) && data.timestamp>0 && data.timestamp<8640000000000000 ? data.timestamp : 0
  }
}
