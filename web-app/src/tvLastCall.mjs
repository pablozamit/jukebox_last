const madrid=new Intl.DateTimeFormat('en-GB',{
  timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
})

// Service announcements have their own clock. Each WebView is started by Kodi.
export function lastCallWindow(now){
  if(!Number.isFinite(now))return null
  const [h,m,s]=madrid.format(now).split(':').map(Number)
  if(h!==1||m>=30)return null
  const end=now-now%1000+((30-m)*60-s)*1000
  return {end,slot:Math.floor(m/15)}
}

export function lastCallSlot(host){
  const key='catrina.tv.lastCall.v1.'+(host?'bar':'web')
  let last=0
  return now=>{
    const window=lastCallWindow(now)
    if(!window||document.hidden)return null
    try{last=Number(localStorage.getItem(key))||last}catch{}
    const prior=lastCallWindow(last)
    if(prior?.end===window.end&&(window.slot<=prior.slot||now-last<5*60000))return null
    return {...window,mark(){
      last=now
      try{localStorage.setItem(key,String(now))}catch{}
    }}
  }
}

export function countdown(end,now){
  const seconds=Math.max(0,Math.min(1800,Math.ceil((end-now)/1000)))
  return [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
}
