import * as T from 'three'

// Small procedural geometry kit for the bar pass: profile lathes, superellipse
// lofts (square bottles), UV-range remapping for the shared atlas and tubes.
export const TAU=Math.PI*2

export function lathe(pts,seg=24){
  return new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(Math.max(r,.0001),y)),seg)
}
// Split a bottom-to-top lathe profile at yf, inserting an interpolated ring.
export function splitProfile(pts,yf){
  const lo=[],hi=[]
  for(let i=0;i<pts.length;i++){
    const p=pts[i]
    if(p[1]<=yf)lo.push(p)
    if(p[1]>=yf)hi.push(p)
    if(i<pts.length-1){
      const q=pts[i+1]
      if((p[1]<yf&&q[1]>yf)||(p[1]>yf&&q[1]<yf)){
        const k=(yf-p[1])/(q[1]-p[1]),m=[p[0]+(q[0]-p[0])*k,yf]
        lo.push(m);hi.unshift(m)
      }
    }
  }
  if(!lo.length||!hi.length)return [pts,pts]
  return [lo,hi]
}
export function superR(th,n){
  const c=Math.abs(Math.cos(th)),s=Math.abs(Math.sin(th))
  return 1/Math.pow(Math.pow(c,n)+Math.pow(s,n),1/n)
}
// Lofted superellipse stack: rings = [{y,a,n}] bottom to top. Indexed -> smooth normals.
export function loft(rings,seg=20){
  const pos=[],uv=[],idx=[]
  for(let i=0;i<rings.length;i++){
    const {y,a,n=2}=rings[i]
    for(let j=0;j<=seg;j++){
      const th=j/seg*TAU,f=superR(th,n)
      pos.push(a*Math.cos(th)*f,y,a*Math.sin(th)*f)
      uv.push(j/seg,i/(rings.length-1))
    }
  }
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<seg;j++){
    const a=i*(seg+1)+j,b=a+seg+1,c=b+1,d=a+1
    idx.push(a,b,d, b,c,d)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
// Split ring stack at yf (both bounding rings must share a and n, as in bottle bodies).
export function splitRings(rings,yf){
  const lo=[],hi=[]
  for(let i=0;i<rings.length;i++){
    const p=rings[i]
    if(p.y<=yf)lo.push(p)
    if(p.y>=yf)hi.push(p)
    if(i<rings.length-1){
      const q=rings[i+1]
      if((p.y<yf&&q.y>yf)||(p.y>yf&&q.y<yf)){
        const k=(yf-p.y)/(q.y-p.y)
        const m={y:yf,a:p.a+(q.a-p.a)*k,n:(p.n||2)+((q.n||2)-(p.n||2))*k}
        lo.push(m);hi.unshift(m)
      }
    }
  }
  return [lo,hi]
}
export function remapUV(geo,rect){
  const [u0,v0,u1,v1]=rect,uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++){
    uv.setXY(i,u0+(u1-u0)*uv.getX(i),v0+(v1-v0)*uv.getY(i))
  }
  uv.needsUpdate=true
  return geo
}
export function tube(points,radius,radialSeg=6,tubularSeg=10){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(p[0],p[1],p[2])))
  return new T.TubeGeometry(curve,tubularSeg,radius,radialSeg,false)
}
// Round the ends of a profile a little: helper to append a smooth dome cap.
export function dome(pts,rTop,yTop,steps=3){
  for(let i=1;i<=steps;i++){
    const a=i/steps*Math.PI/2
    pts.push([Math.max(.0001,rTop*Math.cos(a)),yTop+rTop*Math.sin(a)])
  }
  return pts
}
// Closed profile (ordered CCW seen from +z, [x,y,v]) swept along z with flat
// end caps. Vertices wrap around the loop so normals stay smooth on rounds.
export function sweepProfile(prof,z0,z1,u0=0,u1=1){
  const n=prof.length,pos=[],uv=[],idx=[]
  for(let s=0;s<2;s++){
    const zz=s?z1:z0,u=u0+(u1-u0)*s
    for(const [px,py,v] of prof){pos.push(px,py,zz);uv.push(u,v)}
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    const a=i,b=j,d=n+i,c=n+j
    idx.push(a,b,d, b,c,d)
  }
  // end caps as a fan around the profile centre
  const ci=pos.length/3
  for(let s=0;s<2;s++){
    pos.push(1.1,1.06,s?z1:z0);uv.push(.5,.995)
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    idx.push(ci, j, i)          // z0 (outward -z)
    idx.push(ci+1, n+i, n+j)    // z1 (outward +z)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
