import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'

// The static stage only redraws after a change. Resolve its depth alongside
// the colour buffer, leaving the transport and other HTML controls untouched.
export function film(renderer,stage,camera){
  if(!renderer.extensions.has('EXT_color_buffer_float'))return ()=>renderer.render(stage,camera)
  const target=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,samples:Math.min(4,renderer.capabilities.maxSamples),
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
  })
  const pixels=new T.Vector2()
  const quad=new FullScreenQuad(new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{
      picture:{value:target.texture},zMap:{value:target.depthTexture},
      projectionInverse:{value:camera.projectionMatrixInverse},pixels:{value:pixels}
    },
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D picture,zMap;
      uniform mat4 projectionInverse;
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
      void main(){
        vec3 col=texture2D(picture,st).rgb;
        col*=occlusion(viewPos(st));
        vec2 edge=st*2.-1.;
        col*=1.-.48*smoothstep(.40,1.86,dot(edge,edge));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float luma=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
        float grain=noise(gl_FragCoord.xy+8.)+noise(gl_FragCoord.yx+193.)-1.;
        gl_FragColor.rgb+=grain*(.011+.035*sqrt(luma*(1.-min(luma,1.))));
      }`
  }))
  return ()=>{
    renderer.getDrawingBufferSize(pixels)
    target.setSize(pixels.x,pixels.y)
    renderer.setRenderTarget(target)
    renderer.render(stage,camera)
    renderer.setRenderTarget(null)
    quad.render(renderer)
  }
}
