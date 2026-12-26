import * as T from 'three'
import {paint} from './art.js'
import {tables,localizePrices} from './model.js'
import {advance,footballRadius,radius,strike,tableState} from './tableMotion.mjs'
import {copy} from './venueInfo.mjs'

// A single atlas for the cue ball, solids and stripes. The eight is in
// the centre, with one solid and one stripe at the two rear corners.
function poolAtlas(){
  const colors=['#ffefcc','#ffbc0a','#164bc9','#ed3026','#7429a1','#ff690e','#158560','#96172e','#101018']
  return paint(1024,512,c=>{
    for(const [i,n] of [0,1,11,2,6,8,13,10,3,14,7,5,12,4,15,9].entries()){
      c.save()
      c.translate(i%4*256,Math.floor(i/4)*128)
      c.fillStyle='#fff4db';c.fillRect(0,0,256,128)
      if(n){
        c.fillStyle=colors[n>8?n-8:n]
        c.fillRect(0,n>8?41:0,256,n>8?46:128)
        for(const x of [64,192]){
          c.fillStyle='#fff4db';c.beginPath();c.arc(x,64,16,0,Math.PI*2);c.fill()
          c.font='bold 23px Arial';c.fillStyle='#16141b';c.textAlign='center'
          c.fillText(n,x,72,25)
        }
      }
      c.restore()
    }
  })
}

export function ballMeshes(scene,table){
  const {football,position:[x,,z],bed}=table
  const state=tableState(football),r=football?footballRadius:radius
  const texture=football?paint(128,64,c=>{
    c.fillStyle='#ffae35';c.fillRect(0,0,128,64);c.fillStyle='#402019'
    for(let i=0;i<8;i++){c.beginPath();c.arc(8+16*i,i%2?21:43,6,0,Math.PI*2);c.fill()}
  }):poolAtlas()
  texture.colorSpace=T.SRGBColorSpace
  const mat=new T.MeshStandardMaterial({map:texture,roughness:.22,envMapIntensity:1.15,
    emissiveMap:texture,emissive:0xffffff,emissiveIntensity:football?1.35:.42})
  if(!football)mat.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec2 cell=vec2(gl_InstanceID%4,3-gl_InstanceID/4);
      vMapUv=(cell+mix(vec2(.012),vec2(.988),uv))*.25;
      vEmissiveMapUv=vMapUv;
    `)
  }
  const balls=new T.InstancedMesh(new T.SphereGeometry(r,20,14),mat,state.balls.length)
  const shade=new T.InstancedMesh(new T.CircleGeometry(r*1.14,18).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x06121c,transparent:true,opacity:.59,depthWrite:false}),state.balls.length)
  const poses=state.balls.map(()=>new T.Object3D())
  const axis=new T.Vector3(),shadow=new T.Matrix4()
  for(const mesh of [balls,shade]){
    mesh.position.set(x,bed,z)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.boundingSphere=new T.Sphere(new T.Vector3(),football?1.12:1.55)
    scene.add(mesh)
  }
  function sync(){
    state.balls.forEach((b,i)=>{
      const pose=poses[i],dx=b.x-pose.position.x,dz=b.z-pose.position.z
      if(dx||dz)pose.rotateOnWorldAxis(axis.set(dz,0,-dx).normalize(),Math.hypot(dx,dz)/r)
      pose.position.set(b.x,r,b.z)
      pose.updateMatrix()
      balls.setMatrixAt(i,pose.matrix)
      shade.setMatrixAt(i,shadow.makeTranslation(b.x,.001,b.z))
    })
    balls.instanceMatrix.needsUpdate=shade.instanceMatrix.needsUpdate=true
  }
  sync()
  return {state,balls,sync,table,center:new T.Vector3(x,bed,z)}
}

export function tableGames(scene,visit){
  const games=tables.map(t=>ballMeshes(scene,t))
  const card=document.createElement('div')
  card.id='table-price'
  card.hidden=true
  card.innerHTML='<div aria-live="polite"><strong></strong><span></span></div><button type="button"></button>'
  document.getElementById('controls').append(card)
  const next=card.querySelector('button')
  let shown=null,lang='',last=0,tapped=null
  const from=new T.Vector3()
  next.onclick=()=>visit(shown===games[0])
  const point=new T.Vector3()
  function display(game){
    const language=document.documentElement.lang==='en'?'en':'es'
    if(lang!==language)localizePrices(language)
    if(game===shown&&lang===language)return
    lang=language;shown=game
    card.hidden=!game
    if(!game)return
    const l=copy[lang],football=game.table.football
    card.dataset.game=football?'football':'pool'
    card.querySelector('strong').textContent=football?l.footballPrice:l.poolPrice
    card.querySelector('span').textContent=football?l.footballHint:l.poolHint
    next.textContent=football?l.toPool:l.toFootball
  }
  function play(game,x,z){
    strike(game.state,x,z)
    display(game)
  }
  return {
    pool:games[0],
    update(camera,player,zoom){
      let closest=null,score=Infinity
      if(tapped&&(zoom||from.distanceTo(player)>.35))tapped=null
      if(!zoom)for(const game of games){
        const d=player.distanceTo(game.center)
        if(d>3.1&&game!==tapped)continue
        point.copy(game.center).project(camera)
        if(point.z<0||point.z>1||Math.abs(point.x)>.95||Math.abs(point.y)>.73)continue
        const rank=game===tapped?0:d+Math.abs(point.x)
        if(rank<score){score=rank;closest=game}
      }
      display(closest)
    },
    action(){
      if(!shown)return null
      const game=shown
      return {label:game.table.football?copy[lang].kick:copy[lang].shoot,run:()=>play(game,0,0)}
    },
    hit(hit,player){
      // Check the actual front surface, including rails and coin plates.
      // The walls, lamps, floor and gaps under the tables stay walkable.
      if(!hit||hit.distance>7)return false
      for(const game of games){
        const {football,plate,name}=game.table
        const onPlate=hit.object.material.uniforms?.art?.value===plate
        const dx=hit.point.x-game.center.x,dz=hit.point.z-game.center.z
        const inside=football?Math.abs(dx)<1.04&&Math.abs(dz)<.91&&hit.point.y<1.46:
          Math.abs(dx)<.82&&Math.abs(dz)<1.46&&hit.point.y<1.01
        if(onPlate||(inside&&hit.object.name===name)){
          tapped=game
          from.copy(player)
          play(game,dx,dz)
          return true
        }
      }
      return false
    },
    tick(now){
      const elapsed=Math.min(.09,Math.max(0,now-last)/1000)
      last=now
      let changed=false
      for(const game of games)if(game.state.moving){
        advance(game.state,elapsed)
        game.sync()
        changed=true
      }
      return changed
    },
  }
}
