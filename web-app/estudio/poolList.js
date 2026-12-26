const labels={
  es:{low:'Poca gente',medium:'Término medio',high:'Mucha gente'},
  en:{low:'Short list',medium:'Medium list',high:'Long list'}
}
export function poolStatus(live){
  const report=live?.poolReport,en=live?.lang==='en'
  if(report?.error)return en?'List unavailable':'Lista no disponible'
  if(report===undefined)return en?'Checking the list…':'Consultando la lista…'
  if(!report?.updated||!Object.hasOwn(labels.es,report.level))return en?'No reports yet':'Sin avisos todavía'
  const stamp=new Intl.DateTimeFormat(en?'en-GB':'es-ES',{
    timeZone:'Europe/Madrid',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
  }).format(report.updated)
  return labels[en?'en':'es'][report.level]+' · '+stamp
}

export function poolList(get,pause){
  const en=()=>get()?.lang==='en'
  const t=(es,eng)=>en()?eng:es
  const dialog=document.createElement('dialog')
  dialog.id='pool-list'
  dialog.setAttribute('aria-labelledby','pool-heading')
  const launch=document.createElement('button')
  launch.id='pool-survey'
  document.getElementById('table-price').firstElementChild.append(launch)
  document.body.append(dialog)
  let busy=false,notice='',awardedUntil=0,session
  function sync(){
    const live=get()
    if(!live)return
    if(session!==live.session){session=live.session;notice='';awardedUntil=0}
    const paid=Math.max(live.poolRewardUntil||0,awardedUntil)>live.now
    const caption=t('Pizarra','Chalkboard')+(paid?'':t(' · +2 votos',' · +2 votes'))
    if(launch.textContent!==caption)launch.textContent=caption
    if(!dialog.open)return
    const status=dialog.querySelector('.pool-last')
    const summary=poolStatus(live)
    if(status.textContent!==summary)status.textContent=summary
    const reward=dialog.querySelector('.pool-reward')
    const text=paid?t('Ya tienes los 2 votos de esta noche. Puedes actualizar la lista.','You got your 2 votes tonight. You can still update the list.'):
      t('Gana 2 votos extra con tu primera respuesta de la noche.','Earn 2 extra votes for your first report tonight.')
    if(reward.textContent!==text)reward.textContent=text
    dialog.querySelector('.pool-response').textContent=notice
    for(const button of dialog.querySelectorAll('[data-level]'))button.disabled=busy||!live.ready
  }
  async function submit(level){
    if(busy||!get()?.ready)return
    const who=session
    busy=true;notice=t('Guardando…','Saving…');sync()
    try{
      const data=await get().nightly('pool-'+level)
      if(who!==get()?.session)return
      awardedUntil=data.until
      notice=data.rewarded?t('¡Gracias! Has ganado 2 votos.','Thanks! You earned 2 votes.'):t('¡Gracias! Lista actualizada.','Thanks! List updated.')
    }catch{notice=t('No se pudo guardar. Vuelve a intentarlo.','Could not save. Try again.')}
    finally{busy=false;sync()}
  }
  function show(){
    if(dialog.open)return
    pause()
    if(!busy)notice=''
    const choices=Object.entries(labels[en()?'en':'es']).map(([level,label],i)=>
      '<button data-level="'+level+'"><i aria-hidden="true">'+[1,2,3].map(n=>'<b class="'+(n<=i+1?'filled':'')+'"></b>').join('')+'</i>'+label+'</button>').join('')
    dialog.innerHTML=`
      <button class="pool-close" aria-label="${t('Cerrar','Close')}">×</button>
      <small>LA CATRINA · ${t('BILLAR','POOL')}</small>
      <h2 id="pool-heading">${t('Lista del billar','Pool waiting list')}</h2>
      <div class="pool-current">${t('Último aviso de la gente del bar','Latest report from the bar')}<strong class="pool-last"></strong></div>
      <p>${t('¿Cuánta gente hay apuntada en la pizarra del bar?','How many people are on the chalkboard at the bar?')}</p>
      <div class="pool-reward"></div>
      <div class="pool-choices">${choices}</div>
      <div class="pool-response" role="status"></div>`
    dialog.querySelector('.pool-close').onclick=()=>dialog.close()
    for(const b of dialog.querySelectorAll('[data-level]'))b.onclick=()=>submit(b.dataset.level)
    dialog.showModal();sync()
  }
  launch.onclick=show
  return {show,sync,active:()=>dialog.open}
}
