const {randomInt}=require('node:crypto')
const cadence=()=>import('./tvCadence.mjs')
const duration=75000
const base='projects/jukebox-catrinero/databases/(default)/documents'
const display='/state/rock_quiz',ledger='/nightEggs/quiz:live'
const bank=[
 ['Fade to Black','Metallica'],['The Lovecats','The Cure'],['In Bloom','Nirvana'],
 ['Stockholm Syndrome','Muse'],['In the End','Linkin Park'],['The World Is Not Enough','Garbage'],
 ['Stone Cold Crazy','Queen'],['Estranged',"Guns N’ Roses"],['Times Like These','Foo Fighters'],
 ['Clint Eastwood','Gorillaz'],['2 Minutes to Midnight','Iron Maiden'],['Freak on a Leash','Korn'],
 ['Kool Thing','Sonic Youth'],['People Are Strange','The Doors'],['Shoot to Thrill','AC/DC'],
 ['Fairies Wear Boots','Black Sabbath'],['Dance Macabre','Ghost'],['Debaser','Pixies'],
 ['Snow (Hey Oh)','Red Hot Chili Peppers'],['Spoonman','Soundgarden'],['Spiders','System of a Down'],
 ['My Medicine','The Pretty Reckless'],['Livin’ on the Edge','Aerosmith'],['Space Oddity','David Bowie'],
 ['Famous Last Words','My Chemical Romance'],['Do the Evolution','Pearl Jam'],['Seemann','Rammstein'],
 ['Icky Thump','The White Stripes'],['R U Mine?','Arctic Monkeys'],['Basket Case','Green Day'],
 ['Love Will Tear Us Apart','Joy Division'],['True Faith','New Order'],['Misery Business','Paramore'],
 ['Shine On You Crazy Diamond','Pink Floyd'],['High and Dry','Radiohead'],['Maps','Yeah Yeah Yeahs']
]
function take(items){return items.splice(randomInt(items.length),1)[0]}
function nextRound(previous,now,night){
  const used=previous?.night===night?JSON.parse(previous.used):[]
  const all=bank.map((_,i)=>i),available=all.filter(i=>!used.includes(i))
  if(!available.length){used.length=0;available.push(...all)}
  const index=take(available),[song,artist]=bank[index]
  const others=bank.map(row=>row[1]).filter(x=>x!==artist)
  const options=[take(others),take(others),take(others)]
  const correct=randomInt(4)
  options.splice(correct,0,artist)
  return {night,started:now,ends:now+duration,song,choices:JSON.stringify(options),correct,
    used:JSON.stringify([...used,index]),players:'[]'}
}
function visible(r){
  const {started,ends,song,choices}=r
  return {started,ends,song,choices,total:JSON.parse(r.players).length,...(r.result?{result:r.result}:{})}
}
function displayName(name){
  if(typeof name!=='string'||/@|https?:|www\.|^an[oó]nimo$|^anonymous$|^guest\b|^invitado\b/i.test(name.trim()))return ''
  return name.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,22)
}
function resolveRound(r,until,pack){
  const counts=[0,0,0,0],podium=[],writes=[]
  const people=JSON.parse(r.players).sort((a,b)=>a.at-b.at)
  for(const p of people){
    counts[p.pick]++
    if(p.pick!==r.correct)continue
    const won=5-podium.length
    if(podium.length<3)podium.push({name:p.name,won})
    const fields=pack({until,bonus:p.prior+won,won,round:r.started})
    writes.push({update:{name:base+'/users/'+p.uid,fields:{quizReward:{mapValue:{fields}}}},
      updateMask:{fieldPaths:['quizReward']},currentDocument:{exists:true}})
  }
  r.emptyRounds=people.length?0:(r.emptyRounds||0)+1
  if(r.emptyRounds>=2){r.pauseUntil=r.ends+45*60000;r.emptyRounds=0}
  r.result=JSON.stringify({counts,correct:r.correct,podium})
  return writes
}
// Count only public, unexpired sessions. No names or coordinates are needed.
async function audienceSize(firestore,j,now){
  async function count(collectionId,fieldPath,grace){
    const field={fieldPath}
    const rows=await firestore('/rooms/catrina:runQuery',j,'POST',{structuredQuery:{
      from:[{collectionId}],select:{fields:[field]},orderBy:[{field,direction:'DESCENDING'}],limit:4
    }})
    return rows.filter(row=>{
      const value=row.document?.fields?.[fieldPath]
      return (Number(value?.integerValue)||Date.parse(value?.timestampValue))>now-grace
    }).length
  }
  const [guests,members]=await Promise.all([count('visitors','seen',75000),count('presence','expiresAt',0)])
  return guests+members
}
async function quiz({firestore,fields,pack,token,j,uid,at,c,body}){
  const {action,pick,round}=body
  let profile
  if(action==='quiz-answer'){
    if(!Number.isInteger(pick)||pick<0||pick>3)return {status:'invalid'}
    const snap=await firestore('/users/'+uid,token)
    if(!snap)return {status:'profile'}
    profile=fields(snap.fields)
  }
  for(let tries=0;tries<16;tries++){
    const snap=await firestore(ledger,j)
    let r=snap&&fields(snap.fields)
    const now=Date.now()
    const reply=status=>({status,now:Date.now(),quiz:r?visible(r):null})
    let rewards=[]
    let status
    if(r&&!r.result&&now>=r.ends){
      // A single commit both reveals the answer and grants all bonuses.
      rewards=resolveRound(r,r.night===c.night?c.close:r.ends,pack)
      status='closed'
    }else if(action==='quiz-open'){
      const {questionDue,rotationPath}=await cadence()
      const [np,setting,rotation]=await Promise.all([firestore('/state/nowPlaying',j),firestore('/state/tv_frequency',j),firestore('/'+rotationPath,j)])
      if(!questionDue(fields(rotation?.fields),r,now))return reply('waiting')
      const player=fields(np?.fields)
      if((setting&&![1,2,3,4,5].includes(fields(setting.fields).every))||!player.songId||
        !player.startedAt||player.startedAt!==body.track||!(now-player.lastActive<300000)||
        now-player.startedAt>300000||now+duration>=c.close)return reply('inactive')
      const audience=await audienceSize(firestore,j,now)
      if(!questionDue(fields(rotation?.fields),r,now,audience))return reply('waiting')
      const emptyRounds=r?.night===c.night?r.emptyRounds||0:0
      r={...nextRound(r,Date.now(),c.night),emptyRounds}
      status='opened'
    }else if(action==='quiz-answer'&&r&&r.started===round&&!r.result&&at>=r.started&&at<r.ends){
      const players=JSON.parse(r.players)
      const previous=players.find(p=>p.uid===uid)
      if(previous)return {...reply('recorded'),pick:previous.pick}
      if(players.length>=450)return reply('full')
      const prior=profile.quizReward?.until>at?profile.quizReward.bonus:0
      players.push({uid,at,pick,name:displayName(profile.djName),prior})
      r.players=JSON.stringify(players)
      status='recorded'
    }else return reply('waiting')
    const writes=[
      {update:{name:base+ledger,fields:pack(r)},currentDocument:snap?{updateTime:snap.updateTime}:{exists:false}},
      {update:{name:base+display,fields:pack(visible(r))}},...rewards
    ]
    try{
      await firestore(':commit',j,'POST',{writes})
      return {...reply(status),...(status==='recorded'?{pick}:{})}
    }catch(error){
      // Concurrent closers can see a rejected reward update before the
      // optimistic version check. Only acknowledge it if settlement exists.
      if(status==='closed'&&!error.conflict){
        const latest=await firestore(ledger,j)
        const settled=latest&&fields(latest.fields)
        if(settled?.started===r.started&&settled.result){
          r=settled
          return reply('closed')
        }
      }
      if(!error.conflict)throw error
      await new Promise(resolve=>setTimeout(resolve,randomInt(30,Math.min(550,95+tries*40))))
    }
  }
  throw Error('concurrent')
}
module.exports={quiz,visible,nextRound,resolveRound}
