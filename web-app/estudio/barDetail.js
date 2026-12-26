import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {lathe,splitProfile,loft,splitRings,remapUV,tube,TAU,sweepProfile} from './barGeo.js'
import {rng,labelUV,emblemUV,barAtlas} from './barArt.js'
import {barWood} from './barWood.js'

// Level-3 bar pass. Everything here is deterministic (private PRNGs), synchronous
// and grouped through the room's existing add()/flush() batches.
const PI=Math.PI
const black=0x18161c, steel=0xaaa6a4, brass=0xd2974d, oak=0x865434, wall=0x393336

function profileR(pts,y){
  for(let i=0;i<pts.length-1;i++){
    const a=pts[i],b=pts[i+1]
    if((a[1]<=y&&b[1]>=y)||(a[1]>=y&&b[1]<=y)){
      const k=(y-a[1])/((b[1]-a[1])||1e-6)
      return a[0]+(b[0]-a[0])*k
    }
  }
  return pts[pts.length-1][0]
}
function rod(add,a,b,r,col,m,sides=8){
  const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),len=d.length()
  const g=new T.CylinderGeometry(r,r,len,sides)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()))
  g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)
  add(g,0,0,0,col,m)
}

// ---------- countertop: moulded bullnose profile swept along z ----------
function counterProfile(){
  const R=.014,xF=.658,yT=1.116,yB=1.004,yC=1.060,rb=.056,prof=[]
  for(const x of [1.584,1.12,xF])prof.push([x,yT,.60*(1.584-x)/(1.584-xF)])
  for(let i=1;i<=8;i++){
    const k=i/8,a=PI/2+k*PI
    prof.push([xF+rb*Math.cos(a),yC+rb*Math.sin(a),.60+.32*k])
  }
  for(const x of [.96,1.32,1.584])prof.push([x,yB,.92+.08*(x-xF)/(1.584-xF)])
  for(let i=1;i<=3;i++){
    const a=-PI/2+i/3*PI/2
    prof.push([1.584+R*Math.cos(a),1.018+R*Math.sin(a),1])
  }
  prof.push([1.598,1.06,1])
  for(let i=1;i<3;i++){
    const a=i/3*PI/2
    prof.push([1.584+R*Math.cos(a),1.102+R*Math.sin(a),1])
  }
  return prof
}

// ---------- bottles ----------
const PAL=[
  [[0x2a4734,0x8f4c15],[0x1e3c3e,0x703a12],[0x33401f,0xc17a24]],
  [[0x6b2a1e,0x3a140c],[0x2a3b52,0x8f5a1a],[0x3d2c1a,0xc79832],[0x1c3a34,0x4c6a32]],
  [[0x7a5a22,0xc9952c],[0x4a5a26,0xd8b24a],[0x2f4c4a,0x7aa090],[0x6a2f22,0xa04a1c]],
  [[0x8fa9ad,0xb8d2cc],[0x6d8a94,0x8fb8c0],[0x9aa890,0xc8d2a8],[0x5a6f7a,0x9a8a6a]],
  [[0x3c2a18,0x7a3a12],[0x233a30,0x3f6a2c],[0x4a1d28,0x9a3a3a]],
]
const V=[
  { // 0 - tall long-neck
    pts:[[.001,0],[.036,0],[.042,.006],[.045,.022],[.045,.175],[.043,.204],[.036,.232],[.025,.262],[.018,.29],[.0155,.322],[.0145,.372],[.017,.378],[.0185,.387],[.001,.387]],
  },
  { // 1 - square, low shoulders
    rings:[{y:0,a:.043,n:5.5},{y:.006,a:.05,n:5.5},{y:.028,a:.051,n:5.5},{y:.235,a:.051,n:5.5},{y:.254,a:.049,n:5.5},{y:.274,a:.037,n:5},{y:.289,a:.024,n:3.2},{y:.328,a:.019,n:2},{y:.342,a:.021,n:2}],
  },
  { // 2 - round and bulbous
    pts:[[.001,0],[.028,0],[.044,.008],[.056,.032],[.062,.072],[.062,.115],[.056,.155],[.043,.188],[.03,.212],[.022,.228],[.018,.246],[.017,.272],[.0195,.28],[.0205,.288],[.001,.288]],
  },
  { // 3 - slender
    pts:[[.001,0],[.022,0],[.027,.006],[.0295,.024],[.0295,.215],[.0275,.252],[.021,.286],[.016,.318],[.0135,.348],[.0125,.372],[.0155,.377],[.0165,.383],[.001,.383]],
  },
  { // 4 - thick base, squat
    pts:[[.001,0],[.04,0],[.054,.006],[.06,.026],[.06,.108],[.056,.128],[.046,.15],[.035,.17],[.026,.186],[.022,.206],[.021,.252],[.024,.262],[.025,.27],[.001,.27]],
  },
]

function lathePiece(pts,seg,s,col,m,x,y,z,add){
  const g=lathe(pts,seg)
  g.scale(s,s,s)
  add(g,x,y,z,col,m)
}
function wrapPatch(rFn,y0,y1,thC,thLen,segT,segY,cell,s,extra=.0016){
  const [u0,v0,u1,v1]=labelUV(cell)
  const pos=[],uv=[],idx=[],cols=segT+1,rows=segY+1
  for(let j=0;j<=segY;j++){
    const y=y0+(y1-y0)*j/segY,r=(rFn(y)+extra)*s
    for(let i=0;i<=segT;i++){
      const th=thC-thLen/2+thLen*i/segT
      pos.push(r*Math.cos(th),y*s,r*Math.sin(th))
      uv.push(u1-(u1-u0)*i/segT,v0+(v1-v0)*j/segY)
    }
  }
  for(let j=0;j<segY;j++)for(let i=0;i<segT;i++){
    const a=j*cols+i,b=(j+1)*cols+i,c=b+1,d=a+1
    idx.push(a,b,d, b,c,d)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
function placeBottle(add,atlas,x,y,z,v,s,rot,labelShift,cell,palI,fill){
  const def=V[v],pal=PAL[v][palI%PAL[v].length],glass=pal[0],liquid=pal[1]
  const seg=12
  if(v===1){
    const RINGS=def.rings,yf=.022+fill*(.23-.022)
    const base=splitRings(RINGS,.022)[0]
    const [lo,hi]=splitRings(RINGS,yf)
    for(const [rings,col] of [[base,glass],[lo,liquid],[hi,glass]]){
      const g=loft(rings,14)
      g.scale(s,s,s);g.rotateY(rot)
      add(g,x,y,z,col,6)
    }
    // labels on three faces (mapped to shared atlas cells)
    const face=(theta,c2,yc,w,h)=>{
      const g=new T.PlaneGeometry(w*s,h*s)
      remapUV(g,labelUV(c2))
      g.rotateY(theta+rot)
      const nx=Math.sin(theta+rot),nz=Math.cos(theta+rot),rr=(.051+.0014)*s
      g.translate(x+nx*rr,y+yc*s,z+nz*rr)
      add(g,0,0,0,0xffffff,8,0,0,0,atlas)
    }
    face(-PI/2,cell,.128,.068,.096)
    face(PI/2,(cell+7)%32,.128,.068,.096)
    face(0,(cell+13)%32,.128,.068,.096)
    // turned wood stopper with brass band
    add(new T.CylinderGeometry(.0225*s,.0215*s,.03*s,12),x,y+.350*s,z,0x3f2718,1)
    add(new T.TorusGeometry(.0228*s,.0026*s,5,16),x,y+.336*s,z,0xb98a4c,3,PI/2)
  }else if(v===0){
    const pts=def.pts,yf=fill*.23
    const [lo,hi]=splitProfile(pts,yf)
    lathePiece(lo,seg,s,liquid,6,x,y,z,add)
    lathePiece(hi,seg,s,glass,6,x,y,z,add)
    const rm=(profileR(pts,yf)+.0012)*s
    add(new T.TorusGeometry(rm,.003*s,5,14),x,y+yf*s,z,0xe2d3a8,6,PI/2)
    const g=wrapPatch(yv=>profileR(pts,yv),.052,.168,PI+labelShift,2.05,7,4,cell,s)
    add(g,x,y,z,0xffffff,8,0,0,0,atlas)
    add(new T.CylinderGeometry(.0205*s,.0185*s,.034*s,10),x,y+.376*s,z,0xb0895c,0)
  }else if(v===2){
    const pts=def.pts,yf=.02+fill*(.195-.02)
    const [lo,hi]=splitProfile(pts,yf)
    const [base,liq]=splitProfile(lo,.02)
    lathePiece(base,14,s,glass,6,x,y,z,add)
    lathePiece(liq,14,s,liquid,6,x,y,z,add)
    lathePiece(hi,14,s,glass,6,x,y,z,add)
    const rm=(profileR(pts,yf)+.0012)*s
    add(new T.TorusGeometry(rm,.0032*s,5,16),x,y+yf*s,z,0xe6d7b0,6,PI/2)
    const g=wrapPatch(yv=>profileR(pts,yv),.052,.18,PI+labelShift,1.55,7,4,cell,s)
    add(g,x,y,z,0xffffff,8,0,0,0,atlas)
    add(new T.TorusGeometry(.0192*s,.0035*s,6,16),x,y+.277*s,z,0xb98a4c,3,PI/2)
    add(new T.SphereGeometry(.027*s,12,9),x,y+.305*s,z,0xd9c8a4,0)
  }else if(v===3){
    const pts=def.pts,yf=fill*.27
    const [lo,hi]=splitProfile(pts,yf)
    lathePiece(lo,seg,s,liquid,6,x,y,z,add)
    lathePiece(hi,seg,s,glass,6,x,y,z,add)
    const rm=(profileR(pts,yf)+.0011)*s
    add(new T.TorusGeometry(rm,.0027*s,5,14),x,y+yf*s,z,0xe4ecdf,6,PI/2)
    const g=wrapPatch(yv=>profileR(pts,yv),.06,.215,PI+labelShift,2.35,7,6,cell,s)
    add(g,x,y,z,0xffffff,8,0,0,0,atlas)
    // neck foil band + brushed metal cap
    add(new T.CylinderGeometry(.0155*s,.0152*s,.034*s,12),x,y+.333*s,z,palI%2?0x8f2a20:0x24395a,0)
    add(new T.CylinderGeometry(.0185*s,.017*s,.03*s,12),x,y+.380*s,z,0xc9ccd0,3)
    add(new T.TorusGeometry(.0187*s,.0022*s,5,16),x,y+.368*s,z,0xb98a4c,3,PI/2)
  }else{
    const pts=def.pts,yf=.03+fill*(.135-.03)
    const [lo,hi]=splitProfile(pts,yf)
    const [base,liq]=splitProfile(lo,.03)
    lathePiece(base,14,s,glass,6,x,y,z,add)
    lathePiece(liq,14,s,liquid,6,x,y,z,add)
    lathePiece(hi,14,s,glass,6,x,y,z,add)
    const rm=(profileR(pts,yf)+.0012)*s
    add(new T.TorusGeometry(rm,.0032*s,5,16),x,y+yf*s,z,0xe6d7b0,6,PI/2)
    const g=wrapPatch(yv=>profileR(pts,yv),.036,.122,PI+labelShift,1.65,7,4,cell,s)
    add(g,x,y,z,0xffffff,8,0,0,0,atlas)
    const capCols=[0x9e2b22,0x1d1a1f,0xb98a4c,0x26364a]
    add(new T.CylinderGeometry(.0285*s,.027*s,.032*s,14),x,y+.271*s,z,capCols[palI%capCols.length],0)
    add(new T.TorusGeometry(.0287*s,.0024*s,5,18),x,y+.284*s,z,0xb98a4c,3,PI/2)
  }
}

function bottleWall(ctx,atlas){
  const {add}=ctx
  const r=rng(0x0BA71E)
  const perms=[[0,2,1,4,3],[3,0,4,2,1],[1,4,2,0,3]]
  for(let k=0;k<3;k++){
    const y=1.02+k*.48+.028
    let placed=0
    for(let i=0;i<32;i++){
      if(r()<.14)continue
      const v=perms[k][placed%5]
      const pr=r(),palI=Math.floor(pr*PAL[v].length)
      const s=Math.min(1,v===1?.86+r()*.11:v===3?.84+r()*.13:.84+r()*.16)
      const px=2.447+r()*.05
      const pz=13.692+i*.149+(r()-.5)*.01
      const rot=v===1?.30+r()*.14:r()*6.28
      const labelShift=(r()-.5)*.36
      const cell=(v*5+placed*3+k*7)%32
      const fill=.38+r()*.47
      placeBottle(add,atlas,px,y,pz,v,s,rot,labelShift,cell,palI,fill)
      placed++
    }
  }
  // Top shelf: a few display bottles breaking the lower-row rhythm.
  const top=1.02+3*.48+.028
  const disp=[[2,14.04,1.0,0,.72,1],[0,14.34,.97,-.2,.66,2],[4,15.23,.98,.1,.7,3],[1,15.56,.93,.34,.75,4],[3,16.72,.96,-.1,.62,5],[2,17.02,.97,.25,.8,6],[0,17.47,.95,0,.7,7],[4,17.83,.93,-.15,.6,8],[1,18.14,.9,.4,.68,9]]
  for(const [v,pz,s,rot,fill,ci] of disp)placeBottle(add,atlas,2.468,top,pz,v,s,rot,0,(ci*5+2)%32,ci%4,fill)
}

// ---------- stools ----------
function taps(ctx,atlas){
  const {add,cyl}=ctx
  const zt=14.53
  // turned brass tower
  add(lathe([[.001,1.129],[.112,1.129],[.118,1.136],[.118,1.148],[.108,1.16],[.094,1.168],[.088,1.185],[.084,1.26],[.08,1.48],[.088,1.55],[.096,1.575],[.096,1.6],[.084,1.622],[.064,1.64],[.052,1.69],[.058,1.708],[.064,1.72],[.062,1.732],[.042,1.746],[.025,1.754],[.019,1.78],[.016,1.795],[.001,1.802]],24),1.17,0,zt,0xc7934a,3)
  add(new T.TorusGeometry(.084,.005,6,24),1.17,1.30,zt,0xa97a3c,3,PI/2)
  add(new T.TorusGeometry(.083,.005,6,24),1.17,1.44,zt,0xa97a3c,3,PI/2)
  // manifold
  cyl(1.17,1.635,zt,.035,.78,steel,3,.035,'z',16)
  for(const s of [-1,1])cyl(1.17,1.635,zt+s*.398,.044,.03,0xc7934a,3,.04,'z',16)
  for(let i=0;i<4;i++){
    const p=14.24+i*.193
    // saddle collar, shank and hex nut
    cyl(1.17,1.635,p,.043,.026,0xc7934a,3,.043,'z',16)
    cyl(1.255,1.635,p,.023,.17,steel,3,.023,'x',12)
    add(new T.CylinderGeometry(.033,.033,.028,6),1.30,1.635,p,0xb9b5b0,3,0,0,PI/2)
    // faucet body, bonnet and stem
    add(lathe([[.001,1.556],[.017,1.556],[.024,1.565],[.024,1.618],[.03,1.626],[.03,1.648],[.022,1.656],[.022,1.674],[.016,1.682],[.001,1.684]],18),1.342,0,p,0xb2aeaa,3)
    cyl(1.342,1.697,p,.03,.026,0xc7934a,3,.026,'y',14)
    cyl(1.342,1.728,p,.011,.042,steel,3,.011,'y',10)
    // curved spout with brass collar and dark outlet
    add(tube([[1.342,1.60,p],[1.342,1.556,p],[1.347,1.523,p],[1.369,1.508,p]],.015,8,10),0,0,0,0xb2aeaa,3)
    cyl(1.369,1.498,p,.0185,.028,0xc7934a,3,.0165,'y',14)
    cyl(1.369,1.481,p,.012,.004,0x12100f,0,.012,'y',12)
    // turned handle (oak / black) with brass ferrule
    add(lathe([[.001,1.748],[.018,1.748],[.023,1.756],[.023,1.764],[.017,1.772],[.02,1.784],[.024,1.792],[.022,1.80],[.001,1.80]],14),1.342,0,p,0xc7934a,3)
    add(lathe([[.001,1.798],[.02,1.798],[.027,1.812],[.029,1.836],[.024,1.856],[.017,1.872],[.016,1.892],[.024,1.912],[.033,1.928],[.03,1.94],[.018,1.948],[.001,1.95]],16),1.342,0,p,i%2?0x1c191f:0x6d3e22,i%2?0:1)
    // medallion plaque facing the customer
    cyl(1.106,1.635,p,.062,.038,0xc7934a,3,.062,'x',20)
    add(new T.TorusGeometry(.052,.0085,8,26),1.09,1.635,p,0xd6a55a,3,0,PI/2,0)
    const cg=new T.CircleGeometry(.047,24)
    remapUV(cg,emblemUV(i))
    cg.rotateY(-PI/2)
    add(cg,1.0865,1.635,p,0xffffff,8,0,0,0,atlas)
  }
}

// ---------- pendants ----------
function pendants(ctx){
  const {add,cyl,halo,shadow}=ctx
  for(let k=0;k<4;k++){
    const p=14.03+k*1.26
    cyl(1,2.94,p,.012,1.03,black)
    // ceiling rose
    add(lathe([[.001,3.43],[.026,3.43],[.036,3.442],[.06,3.46],[.07,3.472],[.07,3.49],[.001,3.49]],20),1,0,p,0x201b21,0)
    add(new T.TorusGeometry(.032,.006,6,20),1,3.434,p,0xb98a4c,3,PI/2)
    // ribbed strain relief above the turned cap
    add(lathe([[.011,2.515],[.02,2.522],[.026,2.54],[.024,2.56],[.018,2.576],[.014,2.60],[.012,2.625]],12),1,0,p,0x1c181d,0)
    // turned brass cap
    add(lathe([[.001,2.398],[.058,2.398],[.064,2.406],[.064,2.418],[.048,2.438],[.034,2.452],[.03,2.478],[.024,2.50],[.02,2.516],[.016,2.522],[.001,2.522]],24),1,0,p,0xc7934a,3)
    // Repurposed amber whisky bottles with a paper band.
    cyl(1,2.35,p,.047,.12,0xa66023,6,.037)
    ctx.box(1,2.194,p,.188,.258,.188,0xffac41,7,.032)
    ctx.box(1,2.192,p,.19,.142,.19,0x211c1b,0,.015)
    for(const y of [2.137,2.247])ctx.box(1,y,p,.193,.007,.193,0xecc88d)
    for(const y of [2.171,2.19,2.209])ctx.box(.902,y,p,.003,.008,y===2.19?.112:.072,0xecc88d)
    cyl(1,2.062,p,.083,.012,0xffdc90,7)
    halo(1,2.27,p,0xff9925,1.52,.62)
    shadow(.19,p,.53,.55,.3)
  }
}

// ---------- bar mat, coasters and counter bottles ----------
function counterDressing(ctx,atlas,wood,add){
  const {add:ad,cyl,box}=ctx
  // rubber service mat with raised border and stud relief (mode 11)
  add(new RoundedBoxGeometry(.355,.014,.96,2,.007),1.235,1.123,14.53,0x262123,11)
  for(const s of [-1,1]){
    add(new RoundedBoxGeometry(.022,.011,.94,1,.004),1.235+s*.168,1.131,14.53,0x2e282a,11)
    add(new RoundedBoxGeometry(.31,.011,.022,1,.004),1.235,1.131,14.53+s*.47,0x2e282a,11)
  }
  // coasters with La Catrina emblems
  for(const [cx,cz,cell,rot] of [[.77,16.20,0,.3],[.90,16.9,3,-.4]]){
    cyl(cx,1.122,cz,.056,.012,0x2a2022,0,.056,'y',24)
    add(new T.TorusGeometry(.0515,.005,6,26),cx,1.129,cz,0x7a2228,0,PI/2)
    const g=new T.CircleGeometry(.048,26)
    remapUV(g,emblemUV(cell))
    g.rotateX(-PI/2);g.rotateY(rot)
    add(g,cx,1.1295,cz,0xffffff,8,0,0,0,atlas)
  }
  // Yellow tin, snack cup and black service tray by the near end.
  box(1.185,1.218,13.787,.201,.198,.237,0xf2bc1a,0,.016)
  box(1.185,1.318,13.787,.203,.016,.239,0xbfb8a4,3)
  box(1.185,1.225,13.665,.143,.062,.007,0xa32a20)
  cyl(.916,1.184,13.782,.062,.131,0xc0ad8e,6,.086)
  for(let i=0;i<24;i++)ctx.ball(.916+Math.sin(i*2.4)*i*.0027,1.255-i*.001,13.782+Math.cos(i*2.4)*i*.0027,.014,0xd18d47)
  cyl(1.132,1.135,17.432,.197,.028,0x27232a)
  cyl(1.132,1.151,17.432,.183,.005,0x131014)
  placeBottle(add,atlas,1.13,1.12,15.47,0,.98,0,-.12,1,0,.72)
  placeBottle(add,atlas,1.13,1.12,17.99,1,.9,.28,.08,14,2,.64)
}

export function barSection(ctx){
  const {add,box,cyl,ball,drink,data}=ctx
  const [x,,z]=data['bar-counter']
  const atlas=barAtlas(),wood=barWood()
  ctx.obstacle(x,z,.92,4.78)
  box(x,.545,z,.78,1.08,4.62,0x1d1c20,0)
  for(let i=0;i<42;i++)box(.704,.528,13.756+i*.109,.032,.88,.094,0x252327,0)
  box(.647,.982,z,.014,.021,4.69,0x8e8c85,3)
  cyl(.545,.214,z,.027,4.64,brass,3,.027,'z')
  for(let i=0;i<5;i++)cyl(.652,.214,13.8+i*1.1,.019,.21,brass,3,.019,'x')
  box(2.78,1.4,z,.31,2.77,4.97,0x24171a,1)
  box(2.585,.48,z,.634,.96,4.935,0x352325,1)
  for(let i=0;i<4;i++){
    box(2.26,.49,14.18+i*1.22,.018,.8,1.15,0x24202b,6)
    cyl(2.221,.72,14.59+i*1.22,.014,.21,steel,3)
  }
  // Moulded graphite countertop (mode 14)
  add(sweepProfile(counterProfile(),13.58,18.42),0,0,0,0xffffff,14,0,0,0,wood)
  // shelves, LED strips, dividers, hood
  for(let k=0;k<4;k++){
    const y=1.02+k*.48
    box(2.57,y,z,.54,.049,4.87,0x363439,0)
    box(2.491,y-.031,z,.058,.015,4.78,0xf3f6ff,7)
  }
  for(let k=0;k<5;k++)box(2.53,1.78,13.59+1.204*k,.48,1.54,.035,oak,1)
  bottleWall(ctx,atlas)
  box(2.53,2.911,z,.496,.43,1.84,0xcac5b9,0,.044)
  for(let i=0;i<4;i++)box(2.279,2.76+i*.027,z,.01,.014,1.72,black)
  // stools, drinks on the counter
  for(let k=0;k<4;k++){
    const p=14.03+k*1.26
    ctx.highStool(ctx,.17,p)
    ctx.obstacle(.17,p,.42,.42)
    drink(.83,1.12,p)
  }
  taps(ctx,atlas)
  pendants(ctx)
  counterDressing(ctx,atlas,wood,add)
}
