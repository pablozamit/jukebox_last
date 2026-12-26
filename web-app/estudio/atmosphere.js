import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import layout from '../src/map/mapData.mjs'

// Lightweight atmosphere: merged additive light shafts (one draw call) and
// GPU-animated dust motes (one draw call). Kept outside `room` so picking,
// walk blockers and the GLB exporter never see these helpers.
const shaftVert=`
  attribute float alpha;
  varying vec3 vN,vW,vCol; varying vec2 vUv; varying float vA;
  void main(){
    vec4 w=modelMatrix*vec4(position,1.);
    vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vUv=uv;vCol=color;vA=alpha;
    gl_Position=projectionMatrix*viewMatrix*w;
  }`
const shaftFrag=`
  uniform float uStrength;
  varying vec3 vN,vW,vCol; varying vec2 vUv; varying float vA;
  void main(){
    vec3 v=normalize(cameraPosition-vW);
    float edge=pow(abs(dot(normalize(vN),v)),1.5);
    float fall=smoothstep(0.,.55,vUv.y);
    float top=1.-.65*smoothstep(.9,1.,vUv.y);
    float a=vA*edge*fall*top*uStrength;
    gl_FragColor=vec4(vCol,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
const dustVert=`
  attribute vec3 dustColor; attribute float phase; attribute float dsize;
  uniform float uTime,uDpr;
  varying vec3 vCol; varying float vA;
  void main(){
    vec3 pos=position;float ph=phase*6.2831;float t=uTime;
    pos.x+=sin(t*.13+ph)*.14+sin(t*.37+ph*3.1)*.03;
    pos.y+=sin(t*.21+ph*2.3)*.11+cos(t*.09+ph)*.05;
    pos.z+=cos(t*.11+ph*1.7)*.14;
    vec4 mv=viewMatrix*vec4(pos,1.);
    gl_Position=projectionMatrix*mv;
    float dist=max(.4,-mv.z);
    gl_PointSize=clamp(dsize*(4.6/dist)*uDpr,1.,5.5);
    float tw=.5+.5*sin(t*.8+ph*9.);
    vA=(.2+.4*tw)*smoothstep(14.,5.,dist)*smoothstep(1.1,2.8,dist);
    vCol=dustColor;
  }`
const dustFrag=`
  uniform float uStrength;
  varying vec3 vCol; varying float vA;
  void main(){
    float d=length(gl_PointCoord-.5);
    float a=smoothstep(.5,.08,d)*vA*uStrength;
    gl_FragColor=vec4(vCol,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
export function createAtmosphere(){
  const group=new T.Group()
  group.matrixAutoUpdate=false
  const shafts=[
    // [x, topY, bottomY, z, topRadius, bottomRadius, tiltZ, colHex, alpha]
  ]
  const warm=0xffab55,cool=0xffd7a6,tealC=0x62f0d8
  // Bar pendants.
  for(let k=0;k<4;k++)shafts.push([1,2.3,.92,14.03+1.26*k,.11,.6,0,warm,.105])
  // Pool table lamps.
  const poolZ=layout.objects.find(o=>o.name==='pool-table-blue')?.position[2]??6.1
  for(const a of [-.86,0,.86])shafts.push([0,2.12,1.0,poolZ+a,.22,.74,0,cool,.075])
  // Ceiling track spots (left row all, right row single fixture).
  const spots=[[-2.64,2.45,0],[-2.64,6.13,0],[-2.64,9.81,0],[-2.64,13.49,0],[-2.64,17.17,0],[2.64,9.81,0]]
  for(const [fx,z] of spots){
    const left=fx<0,tilt=left?.17:-.17,topY=2.76,bottomY=.5
    const h=topY-bottomY
    const cx=fx+(left?1:-1)*Math.sin(Math.abs(tilt))*h/2
    shafts.push([cx,topY,bottomY,z,.05,.82,tilt,0xffc27c,.05])
  }
  const geos=[]
  for(const [x,topY,bottomY,z,rt,rb,tilt,hex,alpha] of shafts){
    const h=topY-bottomY
    const g=new T.CylinderGeometry(rt,rb,h,14,1,true)
    if(tilt)g.rotateZ(tilt)
    g.translate(x,(topY+bottomY)/2,z)
    const n=g.attributes.position.count,col=new T.Color(hex),c=new Float32Array(n*3),a=new Float32Array(n)
    for(let i=0;i<n;i++){col.toArray(c,i*3);a[i]=alpha}
    g.setAttribute('color',new T.BufferAttribute(c,3))
    g.setAttribute('alpha',new T.BufferAttribute(a,1))
    geos.push(g)
  }
  const shaftMesh=new T.Mesh(mergeGeometries(geos),new T.ShaderMaterial({
    vertexShader:shaftVert,fragmentShader:shaftFrag,vertexColors:true,
    uniforms:{uStrength:{value:1.5}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  }))
  shaftMesh.frustumCulled=false
  shaftMesh.renderOrder=3
  geos.forEach(g=>g.dispose())
  group.add(shaftMesh)
  // Dust motes clustered around practical lights, seeded for stable shots.
  const MAX=220
  let seed=913
  const rnd=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const pos=new Float32Array(MAX*3),col=new Float32Array(MAX*3),phase=new Float32Array(MAX),dsize=new Float32Array(MAX)
  const tint=new T.Color()
  for(let i=0;i<MAX;i++){
    let x,y,z,c
    const pick=rnd()
    if(pick<.3){x=.2+rnd()*1.5;z=13.2+rnd()*5.4;y=.9+rnd()*1.8;c=0xffc98a}
    else if(pick<.5){x=-.9+rnd()*1.8;z=poolZ-1.9+rnd()*3.8;y=1.0+rnd()*1.4;c=0xdfeaff}
    else if(pick<.62){x=.8+rnd()*1.7;z=9.2+rnd()*2.4;y=.5+rnd()*1.9;c=0x9af5e2}
    else if(pick<.76){const s=rnd()<.5?-1:1;x=s*(1.3+rnd()*1.4);z=1.4+rnd()*8.6;y=.6+rnd()*2.1;c=rnd()<.5?0xffb37a:0x9fd8ff}
    else{x=-2.65+rnd()*5.3;z=-1.2+rnd()*20;y=.35+rnd()*2.8;c=0xffd8b0}
    pos[i*3]=x;pos[i*3+1]=y;pos[i*3+2]=z
    tint.set(c);col[i*3]=tint.r;col[i*3+1]=tint.g;col[i*3+2]=tint.b
    phase[i]=rnd();dsize[i]=.55+rnd()*1.05
  }
  const dustGeo=new T.BufferGeometry()
  dustGeo.setAttribute('position',new T.BufferAttribute(pos,3))
  dustGeo.setAttribute('dustColor',new T.BufferAttribute(col,3))
  dustGeo.setAttribute('phase',new T.BufferAttribute(phase,1))
  dustGeo.setAttribute('dsize',new T.BufferAttribute(dsize,1))
  const dustMat=new T.ShaderMaterial({
    vertexShader:dustVert,fragmentShader:dustFrag,
    uniforms:{uTime:{value:0},uDpr:{value:1},uStrength:{value:.55}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  })
  const dust=new T.Points(dustGeo,dustMat)
  dust.frustumCulled=false
  dust.renderOrder=4
  group.add(dust)
  let visibleDust=MAX,qualityTier='high'
  function setQuality(preset){
    qualityTier=preset?qualityTier:'high'
    shaftMesh.visible=preset.cones!==false
    visibleDust=Math.min(MAX,preset.dust??MAX)
    dust.visible=visibleDust>0
    dustGeo.setDrawRange(0,visibleDust)
  }
  function setPixelRatio(pr){dustMat.uniforms.uDpr.value=pr}
  function update(nowMs){
    if(dust.visible)dustMat.uniforms.uTime.value=nowMs*.001
  }
  return {group,setQuality,setPixelRatio,update}
}
