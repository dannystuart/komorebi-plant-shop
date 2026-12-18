// Short-range contact visibility for the moving pieces. The world-space light
// tables carry the large-scale indirect light. This fills in sub-triangle
// cavities and foot shadows when the viewer leans in.
export const contactFrag = `
varying vec2 vUV;
uniform highp sampler2D zBuffer;
uniform vec2 texel;
uniform vec3 lens;
uniform float reach;
float eyeZ(float z){
  return lens.x*lens.y/(lens.y-(lens.y-lens.x)*z);
}
vec3 at(vec2 pixel){
  float z=eyeZ(texture2D(zBuffer,pixel*texel).x);
  vec2 p=(pixel-.5/texel)*lens.z;
  return vec3(z*p,-z);
}
void main(){
  vec2 pixel=floor(vUV/texel)+.5;
  float depth=texture2D(zBuffer,pixel*texel).x;
  if(depth>=.9999997){gl_FragColor=vec4(0.,lens.y,0.,1.);return;}
  vec3 p=at(pixel);
  vec3 left=p-at(pixel-vec2(1.,0.)),right=at(pixel+vec2(1.,0.))-p;
  vec3 bottom=p-at(pixel-vec2(0.,1.)),top=at(pixel+vec2(0.,1.))-p;
  vec3 n=normalize(cross(abs(left.z)<abs(right.z)?left:right,abs(bottom.z)<abs(top.z)?bottom:top));
  float jitter=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  float theta=jitter*6.28318;
  vec2 d=vec2(cos(theta),sin(theta));
  mat2 turn=mat2(-.7373689,.6754903,-.6754903,-.7373689);
  float worldPixel=-p.z*lens.z;
  float radius=clamp(reach/worldPixel,4.,84.);
  float nearBias=.00032+worldPixel*.147;
  float sum=0.;
  const int count=18;
  for(int i=0;i<count;i++){
    float s=(float(i)+.41+.59*jitter)/float(count);
    vec2 uv=pixel+floor(d*(1.66+radius*s*s)+.5);
    vec3 delta=at(uv)-p;
    float sq=max(.0000001,dot(delta,delta));
    float facing=(dot(n,delta)-nearBias)*inversesqrt(sq);
    float w=max(0.,1.-sq/(reach*reach));
    sum+=max(0.,facing-.058)*w*w;
    d=turn*d;
  }
  gl_FragColor=vec4(sum/float(count),-p.z,0.,1.);
}
`
export const contacts = `
uniform sampler2D aoField;
uniform highp sampler2D zBuffer;
uniform vec3 lens;
uniform float contactPower;
float contactVisibility(vec2 uv){
  if(contactPower<.001)return 1.;
  float d=texture2D(zBuffer,uv).r;
  if(d>=.9999998)return 1.;
  float z=lens.x*lens.y/(lens.y-(lens.y-lens.x)*d);
  float decline=1./(.0028+z*(lens.z*3.2+.00054));
  vec2 pos=uv*.5/texel-.5;
  vec2 cell=fract(pos);
  ivec2 centre=ivec2(floor(pos));
  vec2 sum=vec2(0.,.001);
  for(int i=0;i<4;i++){
      ivec2 offset=ivec2(i%2,i/2);
      vec2 g=texelFetch(aoField,centre+offset,0).rg;
      float h=abs(g.y-z)*decline;
      vec2 k=mix(1.-cell,cell,vec2(offset));
      float w=(k.x*k.y+.021)/(1.+h*h);
      sum+=vec2(g.x,1.)*w;
  }
  return max(.33,exp(-contactPower*sum.x/sum.y));
}
`
