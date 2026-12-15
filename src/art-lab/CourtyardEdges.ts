import {Effect,EffectAttribute} from 'postprocessing';

// MSAA already resolves geometry. Smooth only the residual diagonal steps
// along the edge tangent. Continuous weights keep narrow windows from
// switching between two edge classifications under moving sunlight.
export function courtyardEdges(){
  return new Effect('CourtyardEdges',`
    void mainImage(const in vec4 color,const in vec2 uv,out vec4 result){
      vec3 l=texture2D(inputBuffer,uv-vec2(texelSize.x,0.)).rgb;
      vec3 r=texture2D(inputBuffer,uv+vec2(texelSize.x,0.)).rgb;
      vec3 b=texture2D(inputBuffer,uv-vec2(0.,texelSize.y)).rgb;
      vec3 t=texture2D(inputBuffer,uv+vec2(0.,texelSize.y)).rgb;
      vec2 gradient=vec2(luminance(r-l),luminance(t-b));
      float strength=length(gradient);
      vec2 tangent=vec2(-gradient.y,gradient.x)/max(.001,strength);
      float diagonal=abs(2.*tangent.x*tangent.y);
      float weight=.42*diagonal*smoothstep(.03,.24,strength/(.08+luminance(color.rgb)));
      vec2 stepUV=texelSize*tangent*.62;
      vec3 a=texture2D(inputBuffer,uv+stepUV).rgb;
      vec3 c=texture2D(inputBuffer,uv-stepUV).rgb;
      // Preserve very bright emitters and avoid bleeding into black frames.
      vec3 along=min(.5*(a+c),color.rgb*1.6+.02);
      // A one-pixel ridge flips from bright to dark between samples. Dampen
      // only local extrema across the ridge, reusing the four neighbours.
      vec3 base=mix(color.rgb,along,weight);
      vec3 dx=clamp(base,min(l,r),max(l,r))-base;
      vec3 dy=clamp(base,min(b,t),max(b,t))-base;
      vec3 delta=clamp(dx+dy,-base,base+.02);
      result=vec4(base+.22*delta,color.a);
    }`,{attributes:EffectAttribute.CONVOLUTION});
}
