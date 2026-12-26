// Same index and ordering for the cabinet and the lightweight catalogue.
export const fold = value => String(value||'').normalize('NFD').replace(/\p{M}/gu,'')
  .toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const cache=new WeakMap()
function index(row){
  if(!cache.has(row)){
    const title=fold(row.song||row.title),artist=fold(row.artist)
    const words=(artist+' '+title).trim()
    cache.set(row,{title,artist,words,flat:words.replaceAll(' ',''),tokens:words.split(' ')})
  }
  return cache.get(row)
}
function typo(a,b){
  if(a.length<5||Math.abs(a.length-b.length)>1)return false
  let i=0
  while(i<a.length&&a[i]===b[i])i++
  if(a.length!==b.length)return a.length>b.length?a.slice(i+1)===b.slice(i):a.slice(i)===b.slice(i+1)
  return a.slice(i+1)===b.slice(i+1)||
    (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
}
export function searchMusic(rows,term){
  const q=fold(term)
  if(!q)return rows
  const flat=q.replaceAll(' ',''),parts=q.split(' ')
  const hits=[]
  for(const row of rows){
    const s=index(row)
    let weight=0
    if(s.title===q||s.artist===q)weight=100
    else if(s.title.startsWith(q)||s.artist.startsWith(q))weight=90
    else if(s.words.includes(q)||s.flat.includes(flat))weight=80
    else if(parts.every(w=>s.words.includes(w)||s.flat.includes(w)))weight=65
    else if(parts.every(w=>s.words.includes(w)||s.tokens.some(t=>typo(w,t))))weight=30
    if(weight)hits.push({row,weight})
  }
  return hits.sort((a,b)=>b.weight-a.weight).map(x=>x.row)
}
export function recentQueries(values,term=''){
  const seen=new Set(),out=[]
  for(const entry of [term,...(Array.isArray(values)?values:[])]){
    if(typeof entry!=='string')continue
    const text=entry.trim().replace(/\s+/g,' ').slice(0,80)
    const key=fold(text).replaceAll(' ','')
    if(!key||seen.has(key))continue
    seen.add(key);out.push(text)
    if(out.length===6)break
  }
  return out
}
export function savedSearches(user,term){
  if(!user)return []
  try{
    const key='catrina.search.'+user
    const list=term===null?[]:recentQueries(JSON.parse(localStorage.getItem(key)||'[]'),term)
    if(term===null)localStorage.removeItem(key)
    else if(term)localStorage.setItem(key,JSON.stringify(list))
    return list
  }catch{return []}
}
export function rankInfo(order,id){
  const at=order.findIndex(s=>s.id===id)
  if(at<0)return null
  const first=order[0],mine=order[at]
  const leadOnTie=mine.firstVotedAt<first.firstVotedAt
  return {position:at+1,total:order.length,needed:at?first.votes-mine.votes+(leadOnTie?0:1):0}
}
export function remainingTime(np,now){
  if(!np?.totalTime||!np.startedAt)return ''
  const seconds=Math.max(0,Math.ceil(np.totalTime-(now-np.startedAt)/1000))
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}
export function balanceText(en,proposals,votes){
  const p=Math.max(0,proposals),v=Math.max(0,votes)
  return en?v+' vote'+(v===1?'':'s')+' · '+p+' request'+(p===1?'':'s')+' left':
    (v===1?'Te queda 1 voto': 'Te quedan '+v+' votos')+' · '+p+' propuesta'+(p===1?'':'s')
}
export function rankText(info,en){
  if(!info)return ''
  const {position:p,total:n,needed:k}=info
  const place=en?'#'+p+' of '+n:'Puesto '+p+' de '+n
  if(!k)return place+(en?' · Up next if it stays ahead':' · Suena después si sigue primera')
  return place+' · '+(en?k+' more vote'+(k===1?'':'s')+' to lead':k+' voto'+(k===1?'':'s')+' para ser primera')
}
