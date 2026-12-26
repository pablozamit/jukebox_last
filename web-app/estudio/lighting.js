import * as T from 'three'
import {grain,paint} from './art.js'

// Linear-space PBR-ish pipeline for the merged room batches: GGX-like analytic
// light rig, captured cube environment for reflections, detail normals and
// baked floor occlusion. Tone mapping / output encoding is delegated to Three.
const woodGrain=grain()
woodGrain.wrapS=woodGrain.wrapT=T.RepeatWrapping
let aniso=4
export function setAnisotropy(n){aniso=Math.max(1,n|0);woodGrain.anisotropy=aniso}
let brush
const occlW=640,occlH=3328
const occlusion=paint(occlW,occlH,(c,w,h)=>{
  c.fillStyle='white';c.fillRect(0,0,w,h)
  brush=c
})
occlusion.flipY=false
occlusion.anisotropy=aniso
export function shadow(x,z,width,length,strength=.65){
  const c=brush,k=occlW/6
  c.save()
  c.translate((x+3)*k,(z+10.5)*k)
  c.scale(width*k*.82,length*(occlH/31.2)*.82)
  // Two-layer contact shadow: tight core plus a wider penumbra.
  let g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,'rgba(0,0,0,'+strength+')')
  g.addColorStop(.52,'rgba(0,0,0,'+strength*.72+')')
  g.addColorStop(1,'rgba(0,0,0,0)')
  c.fillStyle=g;c.fillRect(-1,-1,2,2)
  g=c.createRadialGradient(0,0,0,0,0,1.6)
  const soft=strength*.34
  g.addColorStop(0,'rgba(0,0,0,'+soft+')')
  g.addColorStop(.6,'rgba(0,0,0,'+soft*.5+')')
  g.addColorStop(1,'rgba(0,0,0,0)')
  c.fillStyle=g;c.fillRect(-1.6,-1.6,3.2,3.2)
  c.restore()
}
let brushReady=false
const blankCube=(()=>{
  const c=document.createElement('canvas');c.width=c.height=2
  const g=c.getContext('2d');g.fillStyle='#1a1622';g.fillRect(0,0,2,2)
  const t=new T.CubeTexture([c,c,c,c,c,c])
  t.needsUpdate=true
  return t
})()
export const envUniform={value:blankCube}
export const envLodUniform={value:5}
export const envIntensityUniform={value:1}
export function captureEnvironment(renderer,scene,{size=128,x=0,y=1.78,z=9.4}={}){
  const rt=new T.WebGLCubeRenderTarget(size,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter})
  const cam=new T.CubeCamera(.1,40,rt)
  cam.position.set(x,y,z)
  scene.updateMatrixWorld()
  cam.update(renderer,scene)
  envUniform.value=rt.texture
  envLodUniform.value=Math.log2(size)
  return rt
}
// Per-art emissive gain (linear) so neon signs and screens read as light sources
// while the printed street view and mural stay at wall-picture brightness.
function artGain(tex){
  const w=tex?.image?.width||0,h=tex?.image?.height||0
  if(w===1024&&h===450)return 1.18
  if(w===1024&&h===576)return 1.15
  if(w===1024&&h===214)return 1.12
  if(w===1536&&h===768)return .9
  if(w===768&&h===848)return .96
  if(w===800&&h===660)return 1.0
  if(w===680&&h===820)return 1.0
  return 1.05
}
const vert=`
  attribute vec3 tint;
  attribute float kind;
  varying vec2 tc;
  varying vec3 p,N,base;
  varying float mode;
  void main(){
    p=position;N=normal;base=pow(max(tint,vec3(0.)),vec3(2.2));tc=uv;mode=kind;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
  }`
const frag=`
  uniform sampler2D grainMap,shadowMap2,art;
  uniform samplerCube envMap;
  uniform float envLod,envIntensity,artGain;
  varying vec2 tc;
  varying vec3 p,N,base;
  varying float mode;
  const float PI=3.14159265;
  float hash21(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
  void addLight(vec3 lp,vec3 c,float r,vec3 n,vec3 v,vec3 R,vec3 f0,float ex,float sb,float doSpec,inout vec3 dif,inout vec3 spc){
    vec3 d=lp-p;
    float dd=dot(d,d);
    vec3 L=d*inversesqrt(max(dd,1e-4));
    float NoL=max(dot(n,L),0.);
    float w=1./(1.+dd/r);
    dif+=c*(w*(.2+.8*NoL));
    if(doSpec>.5){
      float NoR=max(dot(R,L),0.);
      float vl=max(dot(v,L),0.);
      vec3 F=f0+(1.-f0)*pow(1.-vl,5.);
      spc+=c*(w*pow(NoR,ex)*sb)*F;
    }
  }
  void main(){
    vec3 n=normalize(N),v=normalize(cameraPosition-p);
    float x=p.x,y=p.y,z=p.z;
    float d=distance(cameraPosition,p);
    int m=int(mode+.5);
    #ifdef ART
      if(m==9){
        vec4 a=texture2D(art,tc);
        vec3 col=a.rgb*artGain;
        float fog=1.-exp(-.008*d);
        col=mix(col,vec3(.02,.012,.018),fog*.55);
        gl_FragColor=vec4(col,1.);
        // Signage and screens skip ACES so neon stays saturated like a light source.
        #include <colorspace_fragment>
        return;
      }
    #endif
    // Planar triplanar-ish lookup that follows the original mapping.
    vec2 uv=abs(n.y)>.58?p.xz:(abs(n.z)>.58?p.xy:p.zy);
    vec3 grime=texture2D(grainMap,uv*.84).rgb;
    float noise=grime.r-.5;
    float wood=texture2D(grainMap,uv.yx*vec2(.55,1.3)).g-.5;
    vec3 albedo=base*(1.+.11*noise);
    float rough=.55,metal=0.,specK=1.,envK=.5,metalDiff=1.;
    vec3 f0=vec3(.04);
    float tileAO=1.;
    if(m==1){
      // Varnished wood: horizontal tops are polished, vertical faces satin.
      float varnish=smoothstep(.55,.85,abs(n.y));
      float plank=hash21(floor(uv/vec2(1.9,.46)+.5));
      albedo*=1.+wood*.78+noise*.22;
      albedo*=1.+(plank-.5)*.1;
      rough=clamp(mix(.38,.155,varnish)+wood*.2+(grime.b-.5)*.06,.07,.92);
      envK=mix(.48,.92,varnish);
      n=normalize(n+vec3(noise*.5,wood*.35,wood*.5)*.06);
    }else if(m==2){
      vec2 cell=uv/vec2(.48)+vec2(.51,0.);
      vec2 tid=floor(cell),f=fract(cell);
      vec2 bevel=min(f,1.-f);
      float gap=min(bevel.x,bevel.y);
      vec2 filterWidth=max(vec2(.003),.6*fwidth(cell));
      vec2 line=1.-smoothstep(.006-filterWidth,.006+filterWidth,bevel);
      line*=min(vec2(1.),.012/filterWidth);
      float gr=1.-max(line.x,line.y);
      gr=mix(gr,1.,smoothstep(5.,15.,d));
      float h=hash21(tid),h2=hash21(tid+vec2(17.3,9.1));
      albedo*=mix(.92,1.05,h)*(1.+noise*.36+.027*sin(dot(tid,vec2(69.7,31.))));
      albedo*=mix(vec3(.97,.963,.955),vec3(1.02,1.01,1.),h);
      albedo*=vec3(1.+.07*(h2-.5),1.,1.-.07*(h2-.5));
      float grout=1.-gr;
      float wear=smoothstep(.3,.78,grime.r*.62+grime.b*.2+.15*noise);
      rough=mix(.88,.28+.15*wear+.1*(grime.b-.5),gr);
      rough=clamp(rough,.06,.92);
      envK=gr;
      f0=vec3(.05);
      tileAO=mix(.52,1.,gr);
      // Convex bevel: tilt the normal toward the grout gap, plus worn undulation.
      vec2 dir=(step(vec2(.5),f)*2.-1.)*grout*max(0.,.055-gap)*24.;
      if(abs(n.y)>.5)n=normalize(n+vec3(dir.x+noise*.06,0.,dir.y+(grime.g-.5)*.05));
      if(z>11.94||z<0.){
        albedo=vec3(.102,.098,.094)*(1.+noise*.66+(grime.b-.5)*.43);
        tileAO=1.;rough=.61;envK=.4;n=vec3(0.,1.,0.);
      }
    }else if(m==3){
      if(y>3.46&&n.y<-.5){
        // Ceiling slab shares the metal batch: shade it as matte painted plaster.
        albedo=base*(.66+noise*.5+.12*(grime.b-.5));
        rough=.8;specK=.25;envK=.2;
      }else{
        albedo=base*(.86+.3*grime.b)*(1.+noise*.16);
        metal=1.;f0=albedo;
        rough=clamp(.2+.2*grime.b+noise*.14,.08,.6);
        specK=1.25;envK=1.05;
      }
    }else if(m==4){
      albedo*=1.+noise*.66+.16*(grime.b-.5);
      albedo*=1.+.07*sin(uv.y*1.7+noise*5.);
      rough=.82;specK=.3;envK=.26;
      if(x< -2.91&&z>7.93&&z<19.98&&n.x>.9){
        float rib=sin(uv.x*116.);
        albedo*=.92+.48*rib;
        n=normalize(n+vec3(0.,0.,.39*cos(uv.x*116.)));
        rough=.58;
      }
    }else if(m==5){
      float felt=step(base.r*3.,base.b);
      albedo*=1.+.27*(grime.b-.5);
      rough=mix(.56,.94,felt);
      specK=mix(.55,.18,felt);envK=mix(.42,.1,felt);
      // subtle nap bump for felt
      n=normalize(n+vec3(noise,grime.b-.5,wood)*.07*(.3+.7*felt));
    }else if(m==6){
      albedo*=1.+.16*(grime.b-.5);
      float fres=pow(1.-max(dot(n,v),0.),3.);
      albedo+=vec3(.07,.07,.06)*fres;
      rough=clamp(.055+.07*grime.b,.03,.16);
      f0=vec3(.085);specK=1.3;envK=1.4;metalDiff=.72;
    }else if(m==10){
      // Bordeaux leather: fibrous grain, broad soft sheen, no mirror whites.
      vec2 lp=vec2(x-.17,mod(z-14.03+.63,1.26)-.63);
      float rr=length(lp);
      float fib=texture2D(grainMap,uv*vec2(6.8,6.8)+vec2(.17,.43)).g-.5;
      float cell=texture2D(grainMap,uv.yx*vec2(15.,12.)+vec2(.55,.21)).r-.5;
      albedo*=1.+noise*.22+fib*.44+cell*.28;
      albedo*=mix(.52,1.,smoothstep(.0,.085,rr));
      rough=clamp(.63+fib*.18+cell*.12+noise*.1,.4,.86);
      envK=.19;specK=.32;f0=vec3(.026);
      n=normalize(n+vec3(fib+cell*.6,noise*.3,cell-fib*.5)*.14);
    }else if(m==11){
      // Studded rubber bar mat: raised dot relief on horizontal faces.
      vec2 q=vec2(x-1.235,z-14.53),g=q/.034,f=fract(g)-.5;
      float bump=smoothstep(.36,.13,length(f))*step(.5,abs(n.y));
      albedo*=(.74+.4*bump)*(1.+noise*.24);
      rough=clamp(.8-.16*bump+noise*.08,.45,.92);
      specK=.3;envK=.2;
      vec2 dir=(f/.034)*bump*3.6;
      n=normalize(n+vec3(-dir.x,0.,-dir.y));
    }else if(m==12){
      // Dark cast iron: rough foundry metal for stool bases and spiders.
      albedo=base*(.82+.34*grime.b)*(1.+noise*.28);
      metal=.92;f0=min(albedo*1.25,vec3(.95));
      rough=clamp(.44+.22*grime.b+noise*.18,.28,.78);
      specK=.9;envK=.5;
      n=normalize(n+vec3(noise,grime.b-.5,wood)*.14);
    }else if(m==7){
      // Lamps and neon strips bypass ACES to keep their hue fully saturated.
      vec3 e=base*(1.15+noise*.1);
      e+=vec3(.5,.38,.22)*pow(max(base.r,max(base.g,base.b)),3.)*.16;
      float fog=1.-exp(-.008*d);
      e=mix(e,e*.5+vec3(.02,.012,.018),fog*.4);
      gl_FragColor=vec4(e,1.);
      #include <colorspace_fragment>
      return;
    }
    #ifdef ART
      if(m==8){
        vec4 a=texture2D(art,tc);
        albedo=a.rgb*.86;
        rough=.58;specK=.5;envK=.38;
      }else if(m==14){
        // Satin black counter with faint grain.
        vec3 w=texture2D(art,tc).rgb;
        albedo=vec3(.016,.017,.019)+w*.043+grime.b*.006;
        rough=clamp(.27+wood*.2+noise*.08,.12,.52);
        envK=.55;specK=.78;f0=vec3(.05);
        n=normalize(n+vec3(noise*.5,wood*.4,noise*.4)*.035);
      }
    #endif
    rough=clamp(rough,.04,.96);
    float NoV=max(dot(n,v),1e-4);
    vec3 R=reflect(-v,n);
    // Specular lobe sharpness and energy from roughness.
    float a=rough*rough;
    float ex=clamp(2./(a*a)-2.,2.,320.);
    float sb=specK*(.42+ex*.018);
    vec3 dif=vec3(0.),spc=vec3(0.);
    vec3 warm=vec3(1.,.69,.38);
    // 1 warm ceiling track nearest on the point's side
    float kz=clamp(2.45+3.68*floor((z-.61)/3.68),2.45,17.17);
    addLight(vec3(sign(x)*2.59,2.77,kz+clamp(z-kz,-.83,.83)),vec3(1.,.73,.46)*2.55,1.14,n,v,R,f0,ex,sb,1.,dif,spc);
    // 2 cool pool table lamps
    addLight(vec3(0.,2.15,clamp(z,5.25,6.95)),vec3(.82,.9,1.)*1.95,1.34,n,v,R,f0,ex,sb,1.,dif,spc);
    // Blue foosball LEDs, gallery wash and TV spill
    addLight(vec3(1.46,1.36,2.45),vec3(.07,.42,1.)*2.25,1.37,n,v,R,f0,ex,sb,1.,dif,spc);
    addLight(vec3(2.57,2.32,2.14),vec3(.1,.45,1.)*1.25,1.08,n,v,R,f0,ex,sb,1.,dif,spc);
    addLight(vec3(2.71,2.,5.91),vec3(1.,.79,.61)*1.12,.79,n,v,R,f0,ex,sb,1.,dif,spc);
    addLight(vec3(-.33,2.159,19.65),vec3(.95,.25,.48)*1.9,2.,n,v,R,f0,ex,sb,1.,dif,spc);
    // 7 back-bar bottle shelves, 8 bar pendants
    float pz=clamp(14.03+1.26*floor((z-13.4)/1.26),14.03,17.81);
    addLight(vec3(2.61,1.84,clamp(z,13.43,18.55)),vec3(.93,.955,1.)*3.,1.02,n,v,R,f0,ex,sb,1.,dif,spc);
    addLight(vec3(1.,2.18,pz),warm*2.5,1.2,n,v,R,f0,ex,sb,1.,dif,spc);
    // 9 entrance blue, 10 mural wash, 11 exit teal
    addLight(vec3(0.,2.61,-1.34),vec3(1.,.826,.624)*2.32,2.42,n,v,R,f0,ex,sb,0.,dif,spc);
    addLight(vec3(-2.3,1.6,-1.35),warm*2.15,2.25,n,v,R,f0,ex,sb,0.,dif,spc);
    addLight(vec3(.96,1.75,-2.62),vec3(.54,.65,1.)*1.4,1.4,n,v,R,f0,ex,sb,0.,dif,spc);
    // 12-13 practical spill from the jukebox (warm marquee + sea-green grille)
    if(z<0.)addLight(vec3(0.,3.45,-4.43),vec3(.83,.88,1.)*2.87,3.54,n,v,R,f0,ex,sb,0.,dif,spc);
    addLight(vec3(1.95,1.7,10.35),vec3(1.,.62,.3)*1.5,.95,n,v,R,f0,ex,sb,1.,dif,spc);
    addLight(vec3(1.9,.55,10.25),vec3(.05,.85,.72)*1.1,.85,n,v,R,f0,ex,sb,1.,dif,spc);
    if(z>19.95){
      addLight(vec3(1.7,2.38,21.58),vec3(.95,.92,1.)*2.7,1.81,n,v,R,f0,ex,sb,1.,dif,spc);
      addLight(vec3(1.38,2.51,25.27),vec3(1.,.81,.68)*3.1,2.56,n,v,R,f0,ex,sb,1.,dif,spc);
      addLight(vec3(2.55,1.66,26.48),vec3(.18,.92,.82)*1.76,1.46,n,v,R,f0,ex,sb,1.,dif,spc);
    }
    dif+=vec3(.04,.036,.052)+vec3(.016,.012,.012)*n.y;
    vec3 env=textureCubeLodEXT(envMap,R,clamp(rough*envLod*.96,0.,envLod)).rgb;
    float Fp=pow(1.-NoV,5.);
    vec3 Fenv=f0+(max(vec3(1.-rough),f0)-f0)*Fp;
    vec3 envSpec=env*Fenv*envK*envIntensity;
    // Ambient occlusion: room corners plus baked floor contact map.
    float edge=z>23.1?min(2.42-abs(x-1.42),27.17-z):max(0.,2.96-abs(x));
    float ao=(.5+.5*smoothstep(0.,.46,y+max(0.,edge-.13)))*(.72+.28*smoothstep(0.,.52,3.54-y+edge));
    if(y<.022&&z>23.1){
      vec2 bowl=(p.xz-vec2(.52,26.61))*vec2(3.2,2.4);
      vec2 sink=(p.xz-vec2(2.33,26.93))*vec2(1.34,2.3);
      ao*=tileAO*(1.-.78*exp(-dot(bowl,bowl)))*(1.-.66*exp(-dot(sink,sink)));
      ao*=1.-.58*exp(-abs(x-1.19)*10.)*smoothstep(25.57,26.14,z);
    }
    if(y<.022&&abs(x)<3.&&z<20.5)ao*=texture2D(shadowMap2,vec2((x+3.)/6.,(z+10.5)/31.2)).r*tileAO;
    #ifdef ART
      if(m==8){
        // Printed poster: matte paper with a hint of ink contrast.
        albedo*=mix(.92,1.08,smoothstep(.2,.8,albedo.g));
      }
    #endif
    vec3 color=albedo*metalDiff*(1.-metal)*dif+spc+envSpec;
    color*=ao;
    // Warm bounce pools under pendant row + jukebox floor spill.
    if(y<.03&&z>13.4&&z<18.6)color+=warm*exp(-abs(x-.62)*4.6)*.16*ao;
    if(y<.03)color+=vec3(.08,.62,.52)*exp(-((x-1.82)*(x-1.82)+(z-10.1)*(z-10.1))*1.5)*.38*ao;
    // Distance haze tinted plum to match the room background.
    color=mix(color,vec3(.032,.02,.028),1.-exp(-.0095*d));
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
export function surface(map){
  if(map){
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=aniso
  }
  return new T.ShaderMaterial({
    vertexShader:vert,fragmentShader:frag,defines:map?{ART:1}:{},
    uniforms:{
      grainMap:{value:woodGrain},shadowMap2:{value:occlusion},art:{value:map||null},
      envMap:envUniform,envLod:envLodUniform,envIntensity:envIntensityUniform,
      artGain:{value:map?artGain(map):1},
    },
  })
}
// Soft radial sprite built as raw RGBA data: canvas backing stores are
// premultiplied, which turns faint halo tails into visible RGB noise once
// tone mapping and sRGB encoding lift them. DataTexture keeps RGB pure white.
export const glowTexture=(()=>{
  const size=128,data=new Uint8Array(size*size*4)
  const stops=[[0,1],[.05,.8],[.16,.42],[.34,.16],[.58,.05],[.82,.014],[1,0]]
  const fall=t=>{
    for(let i=1;i<stops.length;i++){
      if(t<=stops[i][0]){
        const [a,va]=stops[i-1],[b,vb]=stops[i]
        const k=(t-a)/(b-a),u=k*k*(3-2*k)
        return va+(vb-va)*u
      }
    }
    return 0
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(x+.5)/size*2-1,dy=(y+.5)/size*2-1,r=Math.sqrt(dx*dx+dy*dy)
    const i=(x+y*size)*4
    data[i]=data[i+1]=data[i+2]=255
    data[i+3]=Math.round(255*fall(Math.min(1,r)))
  }
  const t=new T.DataTexture(data,size,size,T.RGBAFormat)
  t.magFilter=t.minFilter=T.LinearFilter
  t.needsUpdate=true
  return t
})()
