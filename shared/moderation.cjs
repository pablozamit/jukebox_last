// Use the signed-in staff token throughout. No admin credentials or profile data in responses.
const list = values => ({arrayValue:{values:values.map(stringValue=>({stringValue}))}})
const strings = field => (field?.arrayValue?.values || []).map(x=>x.stringValue)
const mask = ['votes','proposals']
async function moderate({firestore,token,uid,body,root='projects/jukebox-catrinero/databases/(default)/documents'}){
  const {id,operation,stamp}=body
  if(typeof id!=='string'||!id||id.length>255||/[\/\\\x00-\x1f]/.test(id)||['.','..'].includes(id)
    ||!['remove','block','unblock','hide','show'].includes(operation))return {error:400}
  const read=path=>firestore(path,token)
  const post=(path,payload)=>firestore(path,token,'POST',payload)
  if(!await read('/admins/'+uid))return {error:403}
  for(let attempt=0;attempt<3;attempt++){
    const {transaction}=await post(':beginTransaction',{})
    const get=async path=>(await post(':batchGet',{documents:[root+path],transaction}))[0]?.found
    let complete=false
    try{
      const writes=[]
      let refunded=0,people=0
      if(operation!=='remove'){
        const policy=await get('/catalog/policy')
        let hidden=strings(policy?.fields?.hidden),blocked=strings(policy?.fields?.blocked)
        if(!policy){
          const catalog=await get('/catalog/full_list')
          if(!catalog) return {error:409}
          hidden=(catalog.fields.songs.arrayValue.values||[]).map(v=>v.mapValue.fields)
            .filter(s=>s.available?.booleanValue===false).map(s=>s.id.stringValue)
        }
        const set=(items,add)=>[...items.filter(x=>x!==id),...(add?[id]:[])]
        if(operation==='block'||operation==='unblock')blocked=set(blocked,operation==='block')
        else hidden=set(hidden,operation==='hide')
        writes.push({update:{name:root+'/catalog/policy',fields:{hidden:list(hidden),blocked:list(blocked)}}})
      }
      if(operation==='block'||operation==='remove'){
        const song=await get('/songs/'+id)
        if(song){
          const started=Date.parse(song.fields.firstVotedAt?.timestampValue)||0
          if(operation==='remove'&&started!==stamp)return {error:409}
          const owners=new Map()
          for(const fieldPath of mask){
            const result=await post(':runQuery',{transaction,structuredQuery:{
              from:[{collectionId:'users'}],select:{fields:mask.map(fieldPath=>({fieldPath}))},
              where:{fieldFilter:{field:{fieldPath},op:'ARRAY_CONTAINS',value:{stringValue:id}}}
            }})
            for(const {document} of result)if(document)owners.set(document.name,document)
          }
          for(const {name,fields} of owners.values()){
            const update={name,fields:{}}
            for(const field of mask){
              const before=strings(fields[field]),after=before.filter(item=>item!==id)
              refunded+=before.length-after.length
              update.fields[field]=list(after)
            }
            writes.push({update,updateMask:{fieldPaths:mask}})
          }
          people=owners.size
          writes.push({delete:song.name})
        }
      }
      if(writes.length>500)return {error:409}
      await post(':commit',{writes,transaction})
      complete=true
      return {people,refunded}
    }catch(error){
      if(!error.conflict||attempt===2)throw error
    }finally{
      if(!complete)await post(':rollback',{transaction}).catch(()=>{})
    }
  }
}
module.exports={moderate}
