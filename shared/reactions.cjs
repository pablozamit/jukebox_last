const {createHash}=require('node:crypto')
const digest=value=>createHash('sha256').update('catrina-3d:'+value).digest('hex').toUpperCase()
const room='/liveReactions/catrina'
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))

// Private selections and public totals advance together. Re-read all three
// documents on contention, including the bridge's current playback.
async function react({firestore,fields,pack,prefix,j,uid,at,night,body}){
  const {kind,songId,startedAt}=body
  if(!['fire','rock','love','cheers'].includes(kind)||typeof songId!=='string'||!songId||
      songId.length>1500||!Number.isSafeInteger(startedAt))return {status:400}
  const mine=room+'/mine/'+uid
  const write=(path,data,snap)=>({
    update:{name:prefix+path,fields:pack(data)},
    currentDocument:snap?{updateTime:snap.updateTime}:{exists:false}
  })
  for(let n=0;n<8;n++){
    const [play,shared,privateDoc]=await Promise.all(
      ['/state/nowPlaying',room,mine].map(path=>firestore(path,j)))
    const np=fields(play?.fields)
    if(!np.title||np.songId!==songId||!Number.isSafeInteger(np.startedAt)||
        Math.abs(np.startedAt-startedAt)>1500||np.startedAt>at+5000||
        !(np.lastActive>at-120000)||np.totalTime>0&&at>np.startedAt+np.totalTime*1000+1500)
      return {status:409}
    const data=fields(shared?.fields),user=fields(privateDoc?.fields)
    const picks=new Map(user.night===night?JSON.parse(user.picks):[])
    const old=picks.get(songId)
    if(old===kind)return {kind}
    if(user.at>at-3500)return {status:429}
    const board=data.night===night?JSON.parse(data.board):[]
    let row=board.find(s=>s.id===songId)
    if(!row){
      row={id:songId,title:np.title.slice(0,240),artist:(np.artist||'').slice(0,120),counts:{}}
      board.push(row)
    }
    if(old&&row.counts[old])row.counts[old]--
    row.counts[kind]=(row.counts[kind]||0)+1
    picks.set(songId,kind)
    const events=data.night===night&&data.songId===songId&&data.startedAt===np.startedAt?
      JSON.parse(data.events).filter(e=>e.at>at-5500).slice(-11):[]
    // A rotating avatar key is only useful for matching this playback.
    const actor=digest(digest(uid)+':'+songId+':'+np.startedAt)
    events.push({actor,kind,at,first:!old})
    try{
      await firestore(':commit',j,'POST',{writes:[
        write(room,{night,songId,startedAt:np.startedAt,board:JSON.stringify(board),
          events:JSON.stringify(events),at:Math.max(at,data.at||0)},shared),
        write(mine,{night,picks:JSON.stringify([...picks]),at},privateDoc)
      ]})
      return {kind}
    }catch(error){
      if(!error.conflict)throw error
      await wait(15+Math.random()*Math.min(350,25*2**n))
    }
  }
  return {status:503}
}
module.exports={react}
