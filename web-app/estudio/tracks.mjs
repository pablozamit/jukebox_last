export function displayTrack({id,title='',artist=''}){
  const cut=title.indexOf(' - ')
  if(cut>0&&(!artist||title.slice(0,cut)===artist)){
    return {id,song:title.slice(cut+3),artist:artist||title.slice(0,cut)}
  }
  return {id,song:title,artist}
}

export function playback({nowPlaying:np,playing,now,isBridgeActive,tracks}){
  const title=isBridgeActive&&np?.title
  const source=title&&(tracks.find(t=>t.id===playing)||np)
  const elapsed=np?.startedAt?(now-np.startedAt)/1000:np?.currentTime||0
  return {
    track:source?{...displayTrack(source),status:'SONANDO AHORA'}:{
      song:isBridgeActive?'Entre canciones':'Sin conexión a Kodi',
      artist:isBridgeActive?'La Catrina':'Consulta el catálogo',status:'JUKEBOX',
    },
    progress:source&&np.totalTime>0?Math.max(0,Math.min(1,elapsed/np.totalTime)):0,
    playing:!!source,
  }
}

// A request puts a song in the queue. A vote is a separate, reversible token.
export function trackAction(queued,proposed,voted){
  if(voted)return 'unvote'
  if(queued)return 'vote'
  return proposed?'withdraw':'proposal'
}

export function restriction(state,id,removing,queued){
  if(!state?.ready)return 'Conectando'
  if(removing)return ''
  if(!state.isBridgeActive)return 'Sin conexión'
  if(state.playing===id)return 'Sonando'
  const remain=state.cooldowns[id]+3600000-state.now
  if(remain>0)return Math.ceil(remain/60000)+' min'
  if(queued?state.userVotes.length>=state.maxVotes:state.userProposals.length>=state.maxProposals)return 'Límite'
  return ''
}
