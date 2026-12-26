import * as T from 'three'
import {waitress,venueTag} from './host.js'
import {barHours,copy,menuUrl,reviewUrl} from './venueInfo.mjs'
import {room} from './model.js'

export function venueActions(locale,pause,reenter,openStats,night,board,walkOutside){
  const host=waitress()
  // Keep the label in front of the projecting wall light.
  const pool=venueTag(room,'pool',-2.23,2.706,5.065)
  pool.tag.visible=false
  const ranking=openStats&&venueTag(room,'stats',-2.74,2.67,-1.445)
  if(ranking)ranking.tag.visible=false
  const signs=[
    {id:'rules',point:new T.Vector3(-2.76,2.1,5.147),width:.99,height:board ? .835:1.88,y:board?2.287:1.756,angle:Math.PI/2},
    {id:'exit',point:new T.Vector3(0,2.986,.2),width:2.81,height:3.2,y:1.6,angle:0},
  ]
  if(board)signs.push({id:'list',point:new T.Vector3(-2.76,1.375,5.147),width:.99,height:1.02,y:1.36,angle:Math.PI/2})
  if(ranking)signs.push({id:'stats',point:new T.Vector3(-2.87,1.82,-1.445),width:2.84,height:3.1,y:1.61,angle:Math.PI/2})
  for(const sign of signs){
    const plane=new T.Mesh(new T.PlaneGeometry(sign.width,sign.height),new T.MeshBasicMaterial({side:T.DoubleSide}))
    plane.position.copy(sign.point);plane.position.y=sign.y
    plane.rotation.y=sign.angle;plane.updateMatrixWorld()
    sign.plane=plane
  }
  const blockers=room.children.filter(o=>o.isMesh&&o.name!=='Gráfica')
  const dialog=document.createElement('dialog')
  dialog.className='bar-dialog'
  dialog.setAttribute('aria-labelledby','bar-heading')
  document.body.append(dialog)
  const close=()=>dialog.close()
  dialog.onclose=()=>dialog.replaceChildren()
  dialog.oncancel=e=>{
    if(dialog.dataset.view==='thanks'){e.preventDefault();return}
    if(dialog.dataset.view==='review'){e.preventDefault();show('thanks')}
  }
  function show(view){
    const lang=locale(),l=copy[lang]
    if(!dialog.open)pause()
    if(view==='list')return board.show()
    if(view==='secret')return night.show('poster')
    if(view==='stats')return openStats()
    dialog.dataset.view=view
    // Only the two bundled dictionaries are used as markup, never user or catalog data.
    const brand='<div class="bar-brand">LA CATRINA</div>'
    const dismiss='<button class="dismiss" aria-label="'+l.close+'">×</button>'
    const title=text=>'<h2 id="bar-heading">'+text+'</h2>'
    const button=(key,label)=>'<button data-do="'+key+'">'+label+'</button>'
    const link=(url,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+label+' ↗</a>'
    if(view==='menu'){
      dialog.innerHTML='<div class="bar-title">'+title(l.menuTitle)+dismiss+'</div>'+
        '<div class="menu-window"><span>'+l.loading+'</span><iframe referrerpolicy="no-referrer" title="'+l.menuTitle+'" src="'+menuUrl(lang,true)+'"></iframe></div>'+
        '<div class="bar-actions">'+link(menuUrl(lang),l.external)+button('close',l.close)+'</div>'
    }else if(view==='rules'){
      dialog.innerHTML=dismiss+'<div class="ball-eight"><span>8</span></div><div class="bar-brand">'+l.ball+'</div>'+title(l.king)+
        '<p class="rotation">'+l.rotation+'</p><ol>'+l.steps.map(([name,body])=>'<li><strong>'+name+'</strong> '+body+'</li>').join('')+'</ol>'+
        '<div class="bar-actions">'+button('close',l.close)+'</div>'
    }else if(view==='hours'){
      const en=lang==='en'
      dialog.innerHTML=dismiss+brand+title(en?'Opening hours':'Horario del bar')+
        '<dl>'+barHours.map(row=>'<dt>'+row[lang]+'</dt><dd>'+row.time+'</dd>').join('')+'</dl>'+
        '<p>'+(en?'You can explore the virtual bar at any time.':'Puedes entrar al bar virtual a cualquier hora.')+'</p>'+
        '<div class="bar-actions">'+button('close',l.close)+'</div>'
    }else if(view==='exit'){
      dialog.innerHTML=brand+title(l.question)+'<div class="bar-actions">'+button('close',l.no)+button('review',l.yes)+'</div>'
    }else if(view==='review'){
      dialog.innerHTML=brand+title(l.review)+'<p>'+l.why+'</p><div class="bar-actions">'+link(reviewUrl,l.write)+button('thanks',l.skip)+'</div>'
      dialog.querySelector('a').onclick=()=>setTimeout(()=>{if(dialog.open&&dialog.dataset.view==='review')show('thanks')},0)
    }else if(view==='thanks'){
      dialog.innerHTML=brand+title(l.thanks)+'<div class="bar-actions">'+button('again',l.again)+button('street',lang==='en'?'Walk outside':'Salir a la calle')+'</div>'
    }
    for(const b of dialog.querySelectorAll('button')){
      const action=b.dataset.do
      b.onclick=()=>{
        if(action==='again'){close();reenter()}
        else if(action==='street'){close();walkOutside()}
        else if(!action||action==='close')close()
        else show(action)
      }
    }
    if(!dialog.open)dialog.showModal()
    dialog.querySelector('button')?.focus({preventScroll:true})
    dialog.scrollTop=0
  }
  return {
    spray:host.spray,
    active:()=>dialog.open,
    update(camera){
      host.update(camera,locale())
      const d=camera.position.distanceTo(pool.tag.position)
      pool.tag.visible=d<8&&camera.position.x>-2.52
      if(pool.tag.visible)pool.update(d,locale())
      if(ranking){
        const distance=camera.position.distanceTo(ranking.tag.position)
        ranking.tag.visible=distance<7&&camera.position.z<.4&&camera.position.x>-2.8
        if(ranking.tag.visible)ranking.update(distance,locale())
      }
    },
    nearby(consider){
      const l=copy[locale()]
      consider(host.point,3.8,l.menu,()=>show('menu'))
      for(const {point,id} of signs){
        if(id==='stats'&&!ranking.tag.visible)continue
        consider(point,id==='stats'?4.4:3.6,id==='list'?(locale()==='en'?'Pool waiting list':'Lista del billar'):l[id],()=>show(id))
      }
    },
    hit(ray,camera){
      const hours=room.getObjectByName('bar-hours')
      if(hours&&ray.intersectObject(hours,true)[0]?.distance<11){show('hours');return true}
      const poster=room.getObjectByName('night-secret')
      if(poster&&ray.intersectObject(poster)[0]?.distance<5){show('secret');return true}
      const picks=[]
      if(ranking?.tag.visible){
        const label=ray.intersectObject(ranking.tag)[0]
        if(label)picks.push({id:'stats',distance:label.distance})
      }
      if(pool.tag.visible){
        const label=ray.intersectObject(pool.tag)[0]
        if(label)picks.push({id:'rules',distance:label.distance})
      }
      if(host.root.visible){
        const body=ray.intersectObject(host.root,true).find(hit=>hit.object.visible)
        if(body)picks.push({id:'menu',distance:body.distance})
      }
      for(const {plane,id} of signs){
        if(id==='stats'&&!ranking.tag.visible)continue
        const hit=ray.intersectObject(plane)[0]
        if(!hit||hit.distance>8)continue
        // The exit faces the inside of the bar.
        if(id==='exit'&&(camera.position.z<.13||(hit.distance>5&&hit.point.y<2.45)))continue
        picks.push({id,distance:hit.distance})
      }
      if(!picks.length)return false
      const first=picks.sort((a,b)=>a.distance-b.distance)[0]
      if(ray.intersectObjects(blockers,false)[0]?.distance<first.distance-.075)return false
      show(first.id)
      return true
    },
  }
}
