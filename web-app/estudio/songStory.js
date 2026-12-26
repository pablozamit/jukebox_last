// The file is generated entirely on the device. Only song metadata goes in it.
async function poster(track,at,en){
  const canvas=document.createElement('canvas')
  canvas.width=1080;canvas.height=1920
  const ctx=canvas.getContext('2d')
  const cream='#fff0ce',mint='#84f1d2',gold='#ffd590'
  const face='800 120px "Catrina Poster"'
  try{await document.fonts.load(face)}catch{}
  const bg=ctx.createRadialGradient(550,715,150,540,720,1190)
  bg.addColorStop(0,'#e87943');bg.addColorStop(.42,'#742636');bg.addColorStop(.81,'#24141f');bg.addColorStop(1,'#110f19')
  ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1920)
  ctx.textAlign='center';ctx.textBaseline='middle'
  function label(value,y,size,color,condensed=false,max=900){
    ctx.font=condensed?'800 '+size+'px "Catrina Poster",sans-serif':'bold '+size+'px Arial,sans-serif'
    ctx.fillStyle=color
    ctx.fillText(value,540,y,max)
  }
  function line(x1,x2,y){
    ctx.strokeStyle='#ffd590ad';ctx.lineWidth=3
    ctx.beginPath();ctx.moveTo(x1,y);ctx.lineTo(x2,y);ctx.stroke()
  }
  label('LA CATRINA',218,112,cream,true)
  line(105,355,312);line(725,975,312)
  label('J U K E B O X',312,38,gold)
  const circle=(r,c,stroke)=>{
    ctx.beginPath();ctx.arc(540,715,r,0,Math.PI*2)
    if(stroke){ctx.strokeStyle=c;ctx.lineWidth=stroke;ctx.stroke()}
    else{ctx.fillStyle=c;ctx.fill()}
  }
  circle(334,'#ffc079',5)
  circle(329,'#110f1b')
  for(let r=144;r<322;r+=6)circle(r,r%24?'#493344':'#685162',2)
  const sheen=ctx.createLinearGradient(255,412,905,988)
  for(const [k,c] of [[0,'#ffb96a00'],[.22,'#ffca982b'],[.39,'#ffcb9a00'],[.62,'#57faea00'],[.72,'#57faea23'],[.97,'#57faea00']])sheen.addColorStop(k,c)
  circle(326,sheen)
  circle(134,'#b5353f');circle(126,gold,3)
  const skull=document.getElementById('poster-mark')
  if(skull?.naturalWidth)ctx.drawImage(skull,461,626,158,178)
  else label('DJ',715,123,gold,true)
  const time=new Date(at).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Madrid'})
  label((en?'MY REQUEST PLAYED AT ':'MI CANCIÓN SONÓ A LAS ')+time,1141,41,mint)
  const title=track.song.toUpperCase()
  ctx.font=face+',sans-serif'
  const words=title.split(/\s+/)
  if(ctx.measureText(title).width>907&&words.length>1){
    const cuts=words.slice(1).map((_,i)=>[words.slice(0,i+1).join(' '),words.slice(i+1).join(' ')])
    const width=pair=>Math.max(...pair.map(v=>ctx.measureText(v).width))
    const [a,b]=cuts.sort((a,b)=>width(a)-width(b))[0]
    label(a,1260,114,cream,true);label(b,1372,114,cream,true)
  }else label(title,1314,138,cream,true)
  label(track.artist,1474,56,gold)
  line(190,890,1558)
  label(en?'+10 DJ POINTS':'+10 PUNTOS DJ',1632,75,mint,true)
  label('jukebox-last.vercel.app',1736,38,cream)
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG')),'image/png'))
}

export function songStory(track,at,en){
  if(document.querySelector('.song-story'))return
  const dialog=document.createElement('dialog')
  dialog.className='song-story'
  dialog.setAttribute('aria-labelledby','story-title')
  const node=(tag,text)=>{
    const el=document.createElement(tag);el.textContent=text;dialog.append(el);return el
  }
  node('h2',en?'Your story':'Tu historia').id='story-title'
  const close=node('button','×')
  close.setAttribute('aria-label',en?'Close':'Cerrar')
  close.onclick=()=>dialog.close()
  const image=node('img','')
  image.alt=track.song+' · '+track.artist
  image.hidden=true
  const info=node('p',en?'Preparing image…':'Preparando imagen…')
  info.setAttribute('role','status')
  const share=node('button',en?'Share':'Compartir')
  const save=node('a',en?'Save image':'Guardar imagen')
  share.hidden=save.hidden=true
  document.body.append(dialog)
  let url
  dialog.onclose=()=>{if(url)URL.revokeObjectURL(url);dialog.remove()}
  dialog.showModal()
  poster(track,at,en).then(blob=>{
    if(!dialog.open)return
    url=URL.createObjectURL(blob)
    image.src=save.href=url
    image.hidden=save.hidden=false
    save.download='la-catrina-jukebox.png'
    info.textContent=en?'Save it and choose it in Instagram Stories.':'Guárdala y elígela en Historias de Instagram.'
    if(!navigator.share||!navigator.canShare||!window.File)return
    const files=[new File([blob],save.download,{type:blob.type})]
    if(!navigator.canShare({files}))return
    share.hidden=false
    info.textContent=en?'Choose an app or save the image for Instagram.':'Elige una app o guarda la imagen para Instagram.'
    share.onclick=async()=>{
      share.disabled=true
      try{await navigator.share({files})}
      catch(e){if(e.name!=='AbortError')info.textContent=en?'Could not share. Save the image instead.':'No se pudo compartir. Puedes guardar la imagen.'}
      finally{share.disabled=false}
    }
  }).catch(()=>{info.textContent=en?'Could not prepare the image. Please try again.':'No se pudo preparar la imagen. Vuelve a intentarlo.'})
}
