import * as T from 'three'

// Joint pivots live on the model, so custom clothes move with the limbs.
export function rig(model){
  const joints=[]
  for(const side of [-1,1]){
    for(const arm of [false,true]){
      const pivot=new T.Group()
      pivot.position.set(side*(arm ? .22:.1),arm ? .79:.37,0)
      const parts=model.children.filter(({isMesh,position:{x,y}})=>isMesh&&side*x>0&&
        (arm?Math.abs(x)>=.22&&y>.38&&y<.7:Math.abs(x)<=.12&&y<.31))
      for(const mesh of parts){mesh.position.sub(pivot.position);pivot.add(mesh)}
      model.add(pivot)
      joints.push({pivot,side,arm})
    }
  }
  return joints
}

export function rest(body,joints){
  body.position.set(0,0,0)
  body.rotation.set(0,0,0)
  for(const {pivot} of joints)pivot.rotation.set(0,0,0)
}

// Four counts at 112 bpm. Shift the weight onto the planted foot before
// lifting the opposite knee. The arms trade the overhead accent every two beats.
export function dancePose(body,joints,t,y=0,facing=0){
  const beat=t*Math.PI*112/60
  const sideStep=Math.sin(beat),pulse=sideStep*sideStep
  body.position.set(.085*sideStep,y+.054*pulse,.018*Math.sin(beat*2))
  body.rotation.set(.075*(1-pulse),facing+.215*Math.cos(beat),-.078*sideStep)
  for(const {pivot,arm,side} of joints){
    const lift=Math.max(0,-side*sideStep)
    if(arm){
      const high=.5+.5*side*Math.sin(beat*.5)
      pivot.rotation.set(-.42-.35*pulse,0,side*(.45+high*1.94+.23*sideStep))
    }else{
      pivot.rotation.set(-.64*lift,0,-.17*sideStep+side*.12*lift)
    }
  }
}

export function crown(){
  const ring=new T.Group(),vertices=[]
  const edge=(i,top)=>{
    const a=i*Math.PI/6,r=top?.212:.165
    return [Math.sin(a)*r,top?(i%2?.085:.205):0,Math.cos(a)*r]
  }
  for(let i=0;i<12;i++){
    const a=edge(i),b=edge(i+1),c=edge(i,true),d=edge(i+1,true)
    vertices.push(...a,...b,...c,...c,...b,...d)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.computeVertexNormals()
  const gold=new T.MeshStandardMaterial({color:0xffcf48,emissive:0xa85a05,side:T.DoubleSide,metalness:.4,roughness:.32})
  ring.add(new T.Mesh(geo,gold))
  const jewel=new T.MeshBasicMaterial({color:0x5dfff1})
  for(let i=0;i<12;i+=2){
    const tip=new T.Mesh(new T.OctahedronGeometry(.029),jewel)
    tip.position.set(...edge(i,true))
    ring.add(tip)
  }
  ring.position.y=1.57
  return ring
}
