// Practice is local to this dialog. No catalogue or voting callbacks are bound.
export function createBasics(language,search,host){
  const dialog=document.createElement('dialog')
  dialog.id='basics'
  dialog.setAttribute('aria-labelledby','lesson-title')
  document.body.append(dialog)
  const hide=value=>host.document.documentElement.toggleAttribute('data-practice',value)
  dialog.onclose=()=>hide(false)
  const close=()=>dialog.close()
  function render(step){
    const t=(es,en)=>language()==='en'?en:es
    const [title,hint,action]=[
      [t('Busca una canción','Find a song'),t('En «Buscar canción» puedes escribir un título o un artista. Prueba con Nirvana.','In “Search songs”, type a title or artist. Try Nirvana.'),t('Buscar «Nirvana»','Search for “Nirvana”')],
      [t('Propón tu tema','Request a song'),t('Toca «Proponer» para añadir la canción a la cola del bar.','Tap “Request” to add this song to the bar queue.'),t('Proponer','Request')],
      [t('Cola y votos','Queue and votes'),t('Toca «Votar» para apoyar una canción de la cola. También puedes votar la tuya.','Tap “Vote” to support a song in the queue. You can vote for your own request too.'),t('Votar','Vote')],
      [t('¡Ya sabes lo básico!','You’re ready!'),t('En el bar, toca «Jukebox» para buscar música desde cualquier sitio.','In the bar, tap “Jukebox” to find music from anywhere.'),t('Ir al buscador','Go to search')],
    ][step]
    dialog.innerHTML=`
      <div class="practice-head"><small>${t('GUÍA RÁPIDA','QUICK GUIDE')} · ${Math.min(3,step+1)}/3</small>
      <button class="practice-skip">${step===3?t('Cerrar','Close'):t('Saltar','Skip')}</button></div>
      <div class="practice-line"><div style="width:${Math.min(3,step+1)*100/3}%"></div></div>
      <div aria-live="polite"><h2 id="lesson-title">${title}</h2><p>${hint}</p></div>
      <div class="practice-row">
        ${step?'<div><strong>Come As You Are</strong><span>Nirvana'+(step>=2?' · '+(step-2)+t(step===2?' votos':' voto',step===2?' votes':' vote'):'')+'</span></div>':''}
        ${step===3?'<strong>✓ '+t('Votada','Voted')+'</strong>':''}
        ${step!==3?'<button class="practice-next">'+action+'</button>':''}
      </div>
      ${step===3?'<button class="practice-next">'+action+'</button>':''}
      <div class="practice-note">${t('Práctica sin gastar votos ni cambiar la cola.','Practice only. No votes spent or changes to the queue.')}</div>`
    dialog.querySelector('.practice-skip').onclick=close
    const next=dialog.querySelector('.practice-next')
    next.onclick=()=>{
      if(step<3)render(step+1)
      else {close();search()}
    }
    if(dialog.open)next.focus({preventScroll:true})
  }
  return {
    get open(){return dialog.open},
    start(){
      render(0)
      hide(true)
      dialog.showModal()
      dialog.querySelector('.practice-next').focus({preventScroll:true})
    }
  }
}
