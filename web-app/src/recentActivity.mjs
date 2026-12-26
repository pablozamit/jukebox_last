// The bridge prunes old vote events. Use the existing group index and narrow
// the feed to this session before taking the newest entries.
export function recentActivity(docs,session){
  if(!session)return []
  return docs.map(doc=>({key:doc.ref.path,event:doc.data()}))
    .filter(({event})=>event.countedSession===String(session)&&Number.isFinite(event.ts)&&event.ts>=session)
    .sort((a,b)=>b.event.ts-a.event.ts||b.key.localeCompare(a.key))
    .slice(0,15)
}
