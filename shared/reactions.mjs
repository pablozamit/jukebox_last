import {calendar} from './night.mjs'
export const choices=[
  ['fire','🔥','Temazo','Banger'],
  ['rock','🤘','Rock & Roll','Rock & Roll'],
  ['love','❤️','Me encanta','Love it'],
  ['cheers','🍻','Brindis','Cheers']
]
export const total=counts=>choices.reduce((n,[k])=>n+(counts[k]||0),0)
export function decode(value){
  try{const rows=JSON.parse(value);return Array.isArray(rows)?rows:[]}catch{return []}
}
export function leaderboard(data,night){
  if(data?.night!==night)return []
  const rows=decode(data.board).map(row=>({...row,total:total(row.counts)}))
    .sort((a,b)=>b.total-a.total)
  rows.forEach((r,i)=>{r.rank=rows[i-1]?.total===r.total?rows[i-1].rank:i+1})
  return rows
}
export function tvReactions(data,player,now){
  const hits=leaderboard(data,calendar(now).night)
  return {hits,counts:hits.find(row=>row.id===player?.songId)?.counts}
}
