// Only called for the viewer's 25-second scheduled slot, never for game replays.
const at=Date.parse('2026-12-26T23:59:45+01:00')
export async function birthdayWindow(){
  let now=Date.now()
  try{
    const response=await fetch('/api/night',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action:'clock'}),signal:AbortSignal.timeout(2400)})
    const clock=await response.json()
    if(Number.isFinite(clock.now))now=clock.now
  }catch{ /* Local Madrid time is the fallback during a brief network delay. */ }
  return now>=at-35000&&now<at+45000
}

export async function mountBirthday(root,host,replay=false){
  const {makeShow,duration}=await import('../brindis-6d3f/show.mjs')
  const canvas=document.createElement('canvas')
  canvas.width=1280
  canvas.height=720
  canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:contain;background:#130b1b;cursor:none'
  canvas.setAttribute('aria-label','Happy birthday, Alex! We all love you!')
  root.replaceChildren(canvas)
  const draw=await makeShow(canvas)
  draw(0)
  let ready=false,begun=false,stopped=false
  host.addEventListener('message',e=>{
    if(e.data!=='start'||!ready||begun||stopped)return
    begun=true
    const start=performance.now()-(replay?0:Math.max(0,Math.min(8000,Date.now()-at)))
    let last=-100,lastPing=-500
    host.postMessage('program:birthday:'+duration)
    function frame(){
      if(stopped)return
      const elapsed=performance.now()-start
      if(elapsed-last>=30){draw(elapsed/1000);last=elapsed}
      if(elapsed-lastPing>=350){host.postMessage('playing');lastPing=elapsed}
      if(elapsed<duration*1000+350)requestAnimationFrame(frame)
    }
    frame()
  })
  return {allow(enabled){
    if(stopped)return
    if(!enabled){stopped=true;host.postMessage('offline');return}
    if(!ready){ready=true;host.postMessage('ready')}
  }}
}
