import * as T from 'three'

// Screen-facing local coordinates, in metres. Inspired by tapered shapes in
// shader-art-coding's SDF examples. No fullscreen pass, textures or history.
export function flameSprite(){
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{seconds:{value:0}},
    vertexShader:`
      varying vec2 vUV;
      void main(){
        vUV=uv;
        vec4 eye=modelViewMatrix*vec4(0.,0.,0.,1.);
        eye.xy+=position.xy;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec2 vUV;
      uniform float seconds;
      void main(){
        float t=seconds;
        vec2 p=(vUV-vec2(.5,.22))*vec2(1.7,1.52);
        float h=clamp(p.y,0.,1.);
        p.x-=h*h*(.13*sin(15.*t-4.*h)+.075*sin(29.*t-2.*h));
        float taper=.235*(1.-h*h)*sqrt(max(.0,1.-h));
        float base=length(vec2(p.x,min(p.y,0.)))-taper;
        float d=max(base,p.y-1.);
        float aa=max(.02,fwidth(d)*.62);
        float edge=1.-smoothstep(-aa,aa,d);
        float core=1.-smoothstep(-.19,-.03,d+h*.13);
        float haze=.48*exp(-5.4*max(.0,d));
        vec3 col=mix(vec3(1.,.112,.004),vec3(1.,.64,.045),edge);
        col=mix(col,vec3(1.,.98,.70),core);
        col=mix(col,vec3(.22,.69,1.),smoothstep(.0,.18,-p.y)*edge);
        gl_FragColor=vec4(col,max(edge,haze));
        #include <colorspace_fragment>
      }`
  })
  const sprite=new T.Mesh(new T.PlaneGeometry(.204,.206),mat)
  sprite.position.set(0,-.139,0)
  return sprite
}
export function waterMaterial(){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 vNormalEye;
      void main(){
        vNormalEye=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 vNormalEye;
      void main(){
        vec3 n=normalize(vNormalEye);
        float rim=1.-clamp(n.z,0.,1.);
        float sparkle=smoothstep(.72,.975,dot(n,vec3(-.44,.55,.71)));
        vec3 col=mix(vec3(.045,.5,.88),vec3(.93,1.,1.),min(1.,sparkle+rim));
        gl_FragColor=vec4(col,clamp(.53+.7*rim+sparkle,0.,1.));
        #include <colorspace_fragment>
      }`
  })
}
