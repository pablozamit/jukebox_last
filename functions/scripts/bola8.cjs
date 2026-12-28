// From project root: node functions/scripts/bola8.cjs B Joe
// Only the operator uses the Admin SDK. No write path in the TV client.
const admin=require('firebase-admin')
const path=require('node:path')
async function main(){
  const {bracket,record,games}=await import('../../web-app/src/poolBracket.mjs')
  const args=process.argv.slice(2)
  if(args.length && !(args.length===2 || (args.length===3&&args[2]==='--corregir')))
    throw Error('Uso: bola8.cjs [A|B|C|D|S1|S2|F nombre [--corregir]]')
  const sa=require(path.resolve('python-bridge/serviceAccountKey.json'))
  if(sa.project_id!=='jukebox-catrinero'||process.env.FIRESTORE_EMULATOR_HOST)throw Error('Proyecto incorrecto')
  admin.initializeApp({credential:admin.credential.cert(sa)})
  const db=admin.firestore()
  try {
    const ref=db.doc('state/tv_pool_show')
    const result=await db.runTransaction(async tx=>{
      const state=(await tx.get(ref)).data()
      if(state?.event!=='quarters-2812'||state.active!==true||Date.now()>=state.until)
        throw Error('Torneo inactivo')
      const score=state.score??'3000000'
      const next=args.length?record(score,args[0],args[1],args[2]==='--corregir'):score
      bracket(next)
      const changed=args.length && next!==state.score
      if(changed)tx.update(ref,{score:next,lastGame:args[0].toUpperCase(),revision:(state.revision||0)+1})
      return {changed,next}
    })
    console.log(result.changed?'Guardado':'Sin cambios', result.next)
    bracket(result.next).forEach(({players,winner},i)=>console.log(games[i],players.map(n=>n||'?').join(' vs '),winner?'-> '+winner:''))
  } finally {await db.terminate()}
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
