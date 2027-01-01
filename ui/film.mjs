import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'

// The static stage only redraws after a change. Resolve its depth alongside
// the colour buffer, leaving the transport and other HTML controls untouched.
export function film(renderer,stage,camera,beams){
  if(!renderer.extensions.has('EXT_color_buffer_float'))return ()=>renderer.render(stage,camera)
  const target=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,samples:Math.min(4,renderer.capabilities.maxSamples),
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
  })
  // Build a bright-pass pyramid once for the still frame. Threshold in
  // linear space so the ivory keys do not glow along with the neon.
  const flares=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
  })
  const scatter=new FullScreenQuad(new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{picture:{value:target.texture}},
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 st;
      uniform sampler2D picture;
      void main(){
        vec3 raw=texture2D(picture,st).rgb;
        gl_FragColor=vec4(max(vec3(0.),min(raw,vec3(9.))-1.04),1.);
      }`
  }))
  const pixels=new T.Vector2()
  const quad=new FullScreenQuad(new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{
      cone:{value:0},lightMap:{value:flares.texture},
      eye:{value:camera.matrixWorld},
      origins:{value:beams.map(b=>b.from)},axes:{value:beams.map(b=>b.axis)},
      picture:{value:target.texture},zMap:{value:target.depthTexture},
      projectionInverse:{value:camera.projectionMatrixInverse},pixels:{value:pixels}
    },
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D picture,zMap;
      uniform mat4 projectionInverse,eye;
      uniform sampler2D lightMap;
      uniform float cone;
      uniform vec3 origins[2],axes[2];
      uniform vec2 pixels;
      float noise(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      vec3 viewPos(vec2 uv){
        vec4 p=projectionInverse*vec4(vec3(uv,texture2D(zMap,uv).x)*2.-1.,1.);
        return p.xyz/p.w;
      }
      float occlusion(vec3 p){
        vec2 stepUV=1./pixels;
        vec3 a=p-viewPos(st-vec2(stepUV.x,0.)),b=viewPos(st+vec2(stepUV.x,0.))-p;
        vec3 c=p-viewPos(st-vec2(0.,stepUV.y)),d=viewPos(st+vec2(0.,stepUV.y))-p;
        vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
        float ao=0.,angle=noise(gl_FragCoord.xy)*6.283185;
        vec2 dir=vec2(cos(angle),sin(angle));
        float reach=.35/(-p.z*2.*projectionInverse[1][1]);
        for(int i=0;i<20;i++){
          float f=(float(i)+.5)/20.;
          vec2 off=dir*(1.5/pixels.y+reach*f*f)*vec2(pixels.y/pixels.x,1.);
          vec3 delta=viewPos(st+off)-p;
          float dist=length(delta);
          ao+=max(0.,dot(n,delta)/max(dist,.0001)-.09)*(1.-smoothstep(.05,.47,dist));
          dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
        }
        return clamp(1.-ao*.102,.40,1.);
      }
      vec3 diffuseLight(float mip){
        vec2 span=vec2(exp2(mip)/pixels);
        return .25*(textureLod(lightMap,st+span,mip).rgb+
                      textureLod(lightMap,st-span,mip).rgb+
                      textureLod(lightMap,st+vec2(span.x,-span.y),mip).rgb+
                      textureLod(lightMap,st-vec2(span.x,-span.y),mip).rgb);
      }
      vec3 beam(vec3 surface){
        // Integrate backwards from the first opaque surface. The shaft
        // terminates at the piano, curtain or deck, even at shallow angles.
        vec3 ray=normalize(surface-eye[3].xyz);
        vec3 glow=vec3(0.);
        float jitter=noise(gl_FragCoord.xy);
        for(int i=0;i<24;i++){
          vec3 point=surface-ray*(float(i)+jitter)*.31;
          for(int k=0;k<2;k++){
            if(cone>0.&&k==1)break;
            vec3 v=point-origins[k];
            float len=dot(v,axes[k]);
            float radius=cone>0.?.035+max(0.,len)*cone:.094+max(0.,len)*.312;
            float d=length(v-len*axes[k]);
            float falloff=smoothstep(.17,.29,len)*(1.-smoothstep(2.,5.3,len));
            if(cone>0.){
              float mist=smoothstep(.1,.6,len)*(1.-smoothstep(4.1,6.9,len));
              glow+=vec3(1.,.71,.39)*mist*(1.-smoothstep(.48,1.,d/radius))*(cone>.25?.088:.18);
              continue;
            }
            glow+=(k==0?vec3(1.,.52,.19):vec3(.24,.46,1.))*(1.-smoothstep(.08,1.,d/radius))*falloff/(.26+len*len*.48);
          }
        }
        return glow*.067;
      }
      void main(){
        vec3 col=texture2D(picture,st).rgb;
        vec3 view=viewPos(st);
        col*=occlusion(view);
        col+=beam((eye*vec4(view,1.)).xyz);
        col+=diffuseLight(1.)*.17+diffuseLight(2.7)*.22+diffuseLight(4.3)*.23+diffuseLight(5.6)*.3;
        vec2 edge=st*2.-1.;
        col*=1.-.48*smoothstep(.40,1.86,dot(edge,edge));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float luma=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
        float grain=noise(gl_FragCoord.xy+8.)+noise(gl_FragCoord.yx+193.)-1.;
        gl_FragColor.rgb+=grain*(.007+.017*sqrt(luma*(1.-min(luma,1.))));
      }`
  }))
  return (cone=0)=>{
    quad.material.uniforms.cone.value=cone
    renderer.getDrawingBufferSize(pixels)
    target.setSize(pixels.x,pixels.y)
    renderer.setRenderTarget(target)
    renderer.render(stage,camera)
    flares.setSize(Math.ceil(pixels.x/2),Math.ceil(pixels.y/2))
    renderer.setRenderTarget(flares)
    scatter.render(renderer)
    renderer.setRenderTarget(null)
    quad.render(renderer)
  }
}

// Cache the tone-mapped stills on the GPU. A fade costs a single screen
// triangle, without rebuilding the shadows, floor mirror or picking buffer.
export function dissolve(renderer,render){
 const frames=new Map()
 const u={a:{value:null},b:{value:null},t:{value:1}}
 const quad=new FullScreenQuad(new T.ShaderMaterial({
   depthWrite:false,depthTest:false,uniforms:u,
   vertexShader:`varying vec2 st;
   void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`varying vec2 st;
   uniform sampler2D a,b;
   uniform float t;
   void main(){gl_FragColor=mix(texture2D(a,st),texture2D(b,st),smoothstep(0.,1.,t));}`
 }))
 let raf=0,scratch
 function snapshot(){
   const {width,height}=renderer.domElement
   const texture=new T.FramebufferTexture(width,height)
   renderer.copyFramebufferToTexture(texture)
   return texture
 }
 return (item,ms,reset=false)=>{
   cancelAnimationFrame(raf)
   if(reset){
     for(const frame of frames.values())frame.dispose()
     frames.clear()
     u.b.value=null
   }
   let previous=u.b.value
   if(previous&&ms&&u.t.value<1){
     quad.render(renderer)
     previous=snapshot()
   }
   scratch?.dispose()
   scratch=previous!==u.b.value?previous:null
   const key=item?.id??'house'
   if(!frames.has(key)){
     render(item)
     frames.set(key,snapshot())
   }
   u.b.value=frames.get(key)
   u.a.value=previous||u.b.value
   const start=performance.now()
   function fade(){
     u.t.value=previous&&ms?Math.min(1,(performance.now()-start)/ms):1
     quad.render(renderer)
     if(u.t.value<1)raf=requestAnimationFrame(fade)
   }
   fade()
 }
}
