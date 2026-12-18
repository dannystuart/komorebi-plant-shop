import { contacts } from './contact'
import { nTiles, tiles } from '../world/art'
const flowerStamp = tiles.indexOf('hana')
const stampCentre = [
  ((flowerStamp % nTiles) + 0.5) / nTiles,
  1 - (Math.floor(flowerStamp / nTiles) + 0.5) / nTiles,
]
// World space throughout. Three supplies the camera, buffers and draw calls.
// All light integration, reflectance, penumbrae and display transforms are ours.
const motion = `
attribute vec3 aJoint;
uniform highp sampler2D uPose;
#ifdef FAVOURITE
uniform mat4 uDisplay;
#endif
mat4 loadJoint(highp sampler2D poses){
 #ifdef FAVOURITE
 return uDisplay;
 #else
 if(aJoint.x<.5)return mat4(1.);
 int row=int(aJoint.x+.5);
 return mat4(texelFetch(poses,ivec2(0,row),0),texelFetch(poses,ivec2(1,row),0),
             texelFetch(poses,ivec2(2,row),0),texelFetch(poses,ivec2(3,row),0));
 #endif
}
`
export const depthVertex =
  motion +
  `
void main(){gl_Position=projectionMatrix*viewMatrix*loadJoint(uPose)*vec4(position,1.);}
`
export const depthFrag = `void main(){gl_FragColor=vec4(1.);}`
const bridge = `
varying vec3 vP,vN,vBase,vDiffuse,vDirect,vObject,vCaster;
uniform float uDivide;
varying vec2 vUV;
varying float vCavity;
flat varying float vKind;
uniform vec3 uSunDir,uSun,uSky,uWeights,uHorizon,uPaperLight;
uniform float uShelf,uLampLevel;
uniform float uLamps,uDay,uTime,uInside,uBounce,uShadows;
uniform sampler2D uFields;
`
export const worldVertex =
  motion +
  bridge +
  `
attribute vec4 aBase;
attribute vec4 aSky,aFill,aSun,aWest,aDome,aBulb,aGarden,aDawn,aDusk,aGlobe;
uniform float uLightCache;
uniform highp sampler2D uShadowPose;
uniform highp sampler2D uGardenLight;
uniform float uDoorLight;
vec4 daylight(vec4 shut,ivec2 coord,int offset){
 vec4 opened=texelFetch(uGardenLight,coord+ivec2(offset,0),0);
 return sqrt(mix(shut*shut,opened*opened,uDoorLight));
}
void main(){
 mat4 T=loadJoint(uPose);
 vP=(T*vec4(position,1.)).xyz;
 vObject=position;
 // Evaluate visibility in the pose that generated the shadow, but shade
 // with the current inverse-transpose, including on squash and stretch.
 vCaster=(loadJoint(uShadowPose)*vec4(position,1.)).xyz;
 vec3 x=T[0].xyz,y=T[1].xyz,z=T[2].xyz;
 vN=normalize(mat3(cross(y,z),cross(z,x),cross(x,y))*normal);
 vKind=floor(aBase.w+.5);
 vBase=pow(aBase.rgb*(1./255.),vec3(2.2));
 vUV=uv*(vKind>=18.&&vKind<=21.?1./30000.:1./6144.);
 vec4 a=aSky,b=aFill,c=aSun,d=aWest,e=aDome,f=aBulb,g=aGarden,h=aDawn,i=aDusk,j=aGlobe;
 #ifndef FAVOURITE
 if(aJoint.z>.5 && uDoorLight>.0001){
   ivec2 uvDoor=ivec2(aJoint.y,aJoint.z-1.);
   a=daylight(a,uvDoor,0); b=daylight(b,uvDoor,1);
   c=daylight(c,uvDoor,2); d=daylight(d,uvDoor,3);
   e=daylight(e,uvDoor,4); f=daylight(f,uvDoor,5);
   g=daylight(g,uvDoor,6); h=daylight(h,uvDoor,7);
   i=daylight(i,uvDoor,8); j=daylight(j,uvDoor,9);
 }
 #endif
 vec3 sky=a.rgb;
 vec3 lamps=vec3(a.a,b.xy);
 vec3 east=vec3(b.zw,c.x);
 vec3 mid=c.yzw;
 vec3 west=d.xyz;
 vCavity=d.a;
 float dome=e.r;
 float pendant=e.g;
 vec3 dawn=h.rgb;
 vec3 dusk=vec3(h.a,i.xy);
 vec3 moon=vec3(i.zw,j.r);
 vec3 paper=j.gba;
 vec3 lampDir=vec3(e.a,f.xy);
 vec3 garden=vec3(f.zw,g.x);
 vec3 gardenDir=g.yzw;
 float lanterns=(1.-uDay)*uLamps;
 float shelf=uShelf*(.28+.72*uLampLevel);
 vec3 ceiling=8.*uPaperLight*uLampLevel;
 vec3 direct=dome*dome*1.5*uSky+lampDir*lampDir*8.*shelf+gardenDir*gardenDir*4.*lanterns;
 direct+=ceiling*vec3(1.,.748,.511)*pendant*pendant;
 vec3 indirect=sky*sky*1.5*uSky+garden*garden*4.*lanterns;
 indirect+=lamps*lamps*8.*shelf+paper*paper*ceiling;
 indirect+=uSun*(dawn*dawn*uHorizon.x+dusk*dusk*uHorizon.y+moon*moon*uHorizon.z)*.92;
 indirect+=uSun*(east*east*uWeights.x+mid*mid*uWeights.y+west*west*uWeights.z)*.92;
 vDiffuse=mix(uSky*(.57+.29*vN.y),mix(direct,indirect,uBounce),uLightCache);
 vDirect=direct;
 #ifdef FAVOURITE
 vDiffuse=(uSky*(.64+.31*normalize(vN).y)+vec3(.33,.157,.068)*lanterns)*(.56+.44*vCavity);
 vDirect=vDiffuse;
 #endif
 if(uLightCache<.5)vCavity=1.;
 gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}
`
const shade = `
uniform mat4 uSunMatrix;
uniform highp sampler2D uOccluders;
uniform vec2 uShadowSize;
float hash(vec2 p){
 return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
}
float depthAt(vec2 p){return texture2D(uOccluders,p).x;}
float sunVisibility(vec3 p,vec3 n,float ndl){
 if(max(max(uSun.r,uSun.g),uSun.b)<.002||ndl<-.06)return 0.;
 if(uShadows<.01)return 1.;
 float gf=clamp(ndl,0.,1.);
 float slope=sqrt(max(.0,1.-gf*gf));
 vec4 pos=uSunMatrix*vec4(p+n*(.0014+.0039*slope),1.);
 vec3 q=pos.xyz*.5+.5;
 if(any(greaterThan(abs(q.xy-.5),vec2(.499))))return 1.;
 float z=q.z-(.0017+.0021*slope)*uShadowSize.y;
 vec2 uv0=q.xy;
 float jitter=hash(floor(gl_FragCoord.xy));
 float theta=jitter*6.28318;
 vec2 d=vec2(cos(theta),sin(theta));
 mat2 turn=mat2(-.7373689,.6754903,-.6754903,-.7373689);
 float depth=0.,samples=0.;
 float centre=z-depthAt(uv0);
 float spread=.041;
 for(int i=0;i<7;i++){
    float r=(float(i)+.11)*spread/7.;
    float h=z-depthAt(uv0+d*r*uShadowSize.x);
    if(h>r*slope*uShadowSize.y*.68){
        depth+=h;
        samples+=1.;
    }
    d=turn*d;
 }
 if(samples<.5&&centre<0.)return 1.;
 float penumbra=clamp((depth+max(.0,centre))/((samples+step(0.,centre)+.001)*uShadowSize.y)*.077,.0042,.117);
 if(samples>=7.&&centre>.0&&penumbra<.026)return 0.;
 float lit=0.;
 for(int i=0;i<20;i++){
   float r=sqrt((float(i)+jitter)/20.)*penumbra;
   float h=depthAt(uv0+d*(r*uShadowSize.x))-z;
   lit+=smoothstep(-.00019,.00019,h+min(.016,r*slope)*uShadowSize.y*.71);
   d=turn*d;
 }
 return lit*.05;
}
`
export const worldFrag =
  bridge +
  shade +
  `
uniform sampler2D uPaper;
uniform vec3 uLo,uHi;
uniform float uIsolated,uPattern,uFirefly,uKeepsake;
uniform vec3 uPotColor;
uniform float uPotRatio;
float sat(float x){return clamp(x,0.,1.);}
float pow5(float x){float a=x*x;return a*a*x;}
vec3 fineNormal(vec3 n,float h){
 vec3 a=dFdx(vP),b=dFdy(vP);
 vec3 x=cross(b,n),y=cross(n,a);
 float d=dot(a,x);
 vec3 g=(x*dFdx(h)+y*dFdy(h))*sign(d);
 return normalize(n-g/max(abs(d),.000000001));
}
vec3 lights(vec3 base,vec3 n,float rough,float metal,float coat,float translucence,vec3 view){
 vec3 l=uSunDir;
 vec3 h=normalize(view+l);
 float nl=dot(n,l),nh=sat(dot(n,h)),nv=max(.006,dot(view,n)),vh=sat(dot(view,h));
 vec3 r=reflect(-view,n);
 float ao=clamp(vCavity,.04,1.);
 float ss=uIsolated>.5?1.:sunVisibility(vCaster,n,nl);
 float sun=ss*sat(nl);
 // Diffuse lobes are cosine-integrated in the cache. A very small wrap
 // simulates the light transmitted through petals and fleshy leaves.
 float transmit=translucence*(.397*max(-nl,0.)*ao+.244*sat(nl+.3)*smoothstep(-.06,.08,nl)*ss);
 // One draw and one camera for the two sides of the light comparison.
 vec3 bounce=gl_FragCoord.x<uDivide?vDirect:vDiffuse;
 if(uIsolated>.5)bounce=vec3(.91,.804,.71)*(.45+.55*ao);
 vec3 diff=bounce+uSun*(sun+transmit);
 // Deep creases keep their colour, with extra light passing through the
 // thin shell of the flower clusters and the paper lanterns.
 diff*=mix(vec3(.416,.359,.336),vec3(1.08),smoothstep(.0,.942,ao));
 if(vKind==10.){
    float top=smoothstep(1.91,3.56,vP.y);
    if(vObject.z<-2.7&&vObject.x<.7){
       // The overlapping layers in a crown act like a large diffuser.
       // Keep a rose coloured transmitted component in the interstices.
       float scatter=.132+.423*top+.089*smoothstep(-.32,.62,n.y);
       vec3 inside=vec3(1.,.816,.676)*(uDay*.82)+vec3(.26,.257,.453)*(1.-uDay);
       diff=mix(diff,inside*scatter, .219+.23*(1.-ao));
       diff+=inside*scatter*.247;
    }
    diff+=vec3(1.,.965,.89)*(.047+.397*top)*(.53+.47*n.y)*uDay;
    diff+=vec3(.211,.274,.583)*(.23+top*.83)*(.46+.54*n.y)*(1.-uDay);
    diff+=vec3(1.,.809,.61)*.354*top*pow(1.-sat(nv),1.42)*uDay;
    diff+=vec3(1.,.5,.35)*.25*ao*smoothstep(1.5,2.73,vP.y)*uDay;
 }
 diff+=vec3(.026,.019,.016)*(.24+ao*.76);
 if(vKind==24.||vKind==0.){
   // Soft contours along the felt and skin of the small shopkeeper.
   vec3 q=vP-vec3(3.6,.53,2.4);
   if(dot(q,q)<1.45){
      float key=sat(dot(n,normalize(vec3(-.45,.8,.47))));
      vec3 source=vP-vec3(4.119,.244,2.931);
      float candle=sat(dot(n,normalize(-source))+.11)/(.246+dot(source,source));
      diff+=vec3(.739,.477,.123)*uKeepsake*candle*(1.-uDay);
      diff+=mix(vec3(.23,.116,.054)*uLamps,vec3(.374,.315,.259),uDay)*(key*.73+.27);
   }
 }
 float a=max(.058,rough*rough),a2=a*a;
 float den=(nh*a2-nh)*nh+1.;
 float D=a2/(3.14159*den*den);
 float k=rough*.5+.5;k=k*k*.5;
 float G=1./max(.001,(nv*(1.-k)+k)*(sat(nl)*(1.-k)+k));
 vec3 f0=mix(vec3(.028+coat*.018),base,metal);
 vec3 F=f0+(1.-f0)*pow5(1.-vh);
 vec3 spec=uSun*(sun*.61)*D*G*F;
 // Broad sky and window reflections. Smooth specular surfaces also pick up
 // room lights where the diffuse field records illumination from a lamp.
 float fres=pow5(1.-sat(nv));
 float sky=smoothstep(-.21,.69,r.y);
 float rim=smoothstep(-.15,.16,dot(r,normalize(vec3(-.39,.16,.87)))-.62);
 float panel=smoothstep(.91-rough*.35,.974,dot(r,normalize(vec3(.82,.4,.12))));
 float shopWindow=smoothstep(.89-rough*.3,.96,dot(r,normalize(vec3(-.15,.36,.92))));
 float energy=.14+sky*.8+rim*.24+2.1*panel+1.12*shopWindow;
 vec3 env=energy*(.056+uSky*.764+bounce*.402);
 spec+=env*(f0+(max(vec3(1.-rough),f0)-f0)*(.54*fres))*ao*(.32+.68*coat)*(1.-rough*.64);
 // Small reflections of the paper globe and the mullioned window.
 float shine=pow(sat(dot(r,normalize(vec3(-.26,.84,.52)))),mix(170.,8.,rough));
 if(uInside>.001 || uIsolated>.0){
   bool upstairs=vP.y>2.6;
   vec3 towards=(upstairs?vec3(1.204,4.006,-2.635):vec3(1.598,1.949,-1.749))-vP;
   float clear=1.-rough;
   float lampDisk=pow(sat(dot(r,normalize(towards))),mix(3.,126.,clear*clear));
   float disk=pow(sat(dot(r,normalize(vec3(-.5,.64,.32)))),mix(5.,200.,clear*clear));
   // Project a glossy reflection cone onto the actual window. Its footprint
   // grows with travel and roughness. A razor-thin sample picked out single
   // cedar fibres at the edge of the pane and sparkled as the camera moved.
   vec3 dir=upstairs?r:r.zyx;
   vec3 delta=upstairs?vec3(2.532,3.612,-1.83)-vP:vec3(-1.187,1.422,3.61)-vP.zyx;
   vec2 span=upstairs?vec2(.495,.593):vec2(.713,.624);
   float travel=max(0.,delta.z)/max(.061,dir.z);
   vec2 uv=abs(dir.xy*travel-delta.xy);
   float radius=.037+rough*rough*(.49+1.16*min(9.,travel));
   vec2 blur=1.-smoothstep(max(vec2(.0),span-radius),span+radius,uv);
   float area=blur.x*blur.y*(.28+.72/(1.+1.44*radius*radius));
   area*=smoothstep(.001,.19,dir.z)*smoothstep(.0,.104,delta.z);
   float seam=upstairs?uv.x:min(abs(uv.x-.238),uv.y);
   float mullion=1.-smoothstep(.002,.013+radius,seam);
   area*=1.-.53*mullion*(.11/(.093+radius));
   vec3 reflection=vec3(1.,.76,.51)*(lampDisk*uPaperLight*uLampLevel*1.38+disk*.366)+area*uSky*1.98;
   spec+=reflection*mix(.31,1.,coat)*(.087+.51*clear*clear)*ao*max(uInside,uIsolated);
 }
 spec+=shine*max(bounce-vec3(.18),vec3(0.))*ao*(.061+.156*coat);
 // A hint of internal scattering holds colour in shadow at grazing angles.
 if(vKind==24.)
   spec+=vec3(1.,.932,.768)*(.21+.79*uDay)*(.003+pow(sat(dot(r,normalize(vec3(.21,.73,.625)))),4.1)*.071+fres*.044)*ao;
 vec3 glint=(.053*fres+translucence*.038)*ao*base*uSky;
 return base*diff*(1.-.88*metal)+spec+glint;
}
void main(){
 int kind=int(vKind);
 vec3 v=normalize(cameraPosition-vP);
 vec3 n=normalize(vN);
 if(!gl_FrontFacing)n=-n;
 vec3 body=vBase;
 vec2 uv=vUV;
 vec3 p=vObject;
 float rough=.57,metal=0.,coat=.26,translucence=0.;
 vec3 emission=vec3(0.);
 vec2 xy=vec2(p.x+p.z*.516+p.y*.107,p.y-p.z*.79+p.x*.165);
 vec4 grain=texture2D(uFields,xy*.68);
 vec4 bump=texture2D(uFields,xy*2.16);
 float pores=bump.b-.5,mottle=grain.g-.5;
 if(kind==1||kind==16){
   float wear=(grain.r-.5)*.49+mottle*.3+(bump.g-.5)*.12+pores*.051;
   float chip=smoothstep(.129,.153,wear)+smoothstep(.225,.246,wear)*.46;
   body*=1.+mottle*.136+pores*.102;
   body=mix(body,body*vec3(1.24,1.24,1.17)+vec3(.008),chip*(kind==1?.81:.51));
   body*=1.-.126*smoothstep(.14,.162,-wear);
   n=fineNormal(n,.00021*(bump.r+grain.g+pores*.16)+.000087*chip);
   rough=.82;coat=.07;
 }else if(kind==2||kind==17){
   vec2 f=uv*vec2(.766,1.84);
   vec4 w=texture2D(uFields,f);
   float g=w.a-.5;
   float fibre=texture2D(uFields,f*vec2(2.67,4.76)).a-.5;
   float lined=g*.466+(w.r-.5)*.148+fibre*.171+pores*.091;
   body*=1.+vec3(.79,1.14,1.3)*lined;
   n=fineNormal(n,.000183*g+.000059*fibre+.000028*pores);
   rough=kind==17?.84:.53-.094*g;coat=kind==17?.11:.39;
 }else if(kind==3||kind==5||kind==23){
   float spots=smoothstep(.82,.948,texture2D(uFields,xy*1.41).b);
   body*=1.+(grain.r-.5)*.09+mottle*.071+(kind==3?.16:.041)*pores;
   body*=1.-(kind==3?.087:.122)*spots;
   rough=kind==3?.77:kind==23?.36:.30;
   coat=kind==3?.12:.95;
   n=fineNormal(n,(kind==3?.00023:.000087)*(bump.r+pores*.12));
 }else if(kind==29){
   float x=uv.x, t=uv.y;
   float v=abs(fract(t*7.3-.72*x+.22*x*x)-.5);
   float fade=1.-smoothstep(.019,.144,fwidth(x)+fwidth(t));
   float vein=(1.-smoothstep(.007,.076,x))*(1.-smoothstep(.56,.943,t));
   float rows=(1.-smoothstep(.01,.052,v))*(1.-x)*sin(3.14159*t);
   float sap=smoothstep(.0,.1,t)*(1.-smoothstep(.74,1.,t));
   body*=1.+fade*(vein*.197+rows*.103)+.117*mottle+.078*pores;
   body+=vec3(.037,.042,.008)*sap*fade*(.44*x+.51*rows);
   body+=vec3(.042,.047,.0065)*fade*(vein+.19*rows);
   body*=1.+.076*smoothstep(.661,.983,x);
   n=fineNormal(n,.000233*fade*(vein+.148*rows)+.000035*bump.r);
   rough=.367+pores*.061+mottle*.112;coat=.64;translucence=.632;
 }else if(kind==36){
   float crest=.5-.5*cos(12.5663706*uv.x);
   float fade=1.-smoothstep(.033,.16,fwidth(uv.x));
   float taper=smoothstep(.0,.138,uv.y)*(1.-smoothstep(.849,1.,uv.y));
   float wax=grain.r-.5;
   body*=1.+.106*mottle+.044*pores+.078*(crest-.5)*fade*taper;
   body+=vec3(.041,.041,.009)*pow(crest,8.)*fade*taper*.34;
   rough=.49+.039*wax;coat=.31;translucence=.47;
 }else if(kind==4||kind==22){
   rough=kind==22?.316:.449;
   coat=kind==22?.68:.449;
   translucence=.56;
   body*=1.+.062*mottle+.042*pores;
 }else if(kind==6||kind==7){
   metal=kind==6?.49:.73;rough=kind==6?.395:.338;
   coat=.98;body*=1.+mottle*.12+pores*.06;
 }else if(kind==9){
   rough=.91;coat=.01;body*=.92+pores*.55+mottle*.26;
 }else if(kind==10){
   translucence=1.09;rough=.653;coat=.125;body*=1.+.055*mottle;
 }else if(kind==11||kind==15){
   vec3 ref=reflect(-v,n);
   float edge=pow5(1.-sat(dot(n,v)));
   vec3 sky=mix(uLo,uHi,smoothstep(.02,.63,ref.y));
   float streak=pow(max(.0,.5+.5*sin(7.*ref.x+12.*ref.y+4.*ref.z)),12.);
   vec3 glass=mix(vec3(.084,.134,.109),sky,.22+.52*edge)+.119*streak*uSky;
   if(kind==11){
      float upstairs=smoothstep(2.62,2.663,p.y)*(1.-uInside);
      glass=mix(glass,vec3(.016,.025,.029)+uSky*(.035+.185*streak)+vec3(.43,.14,.027)*(1.-uDay),upstairs);
      float lower=(1.-upstairs)*(1.-uInside);
      vec3 green=vec3(.044,.061,.044)+(.056+.094*streak)*uSky;
      glass=mix(glass,green,lower);
      gl_FragColor=vec4(glass,.015+.098*edge+.026*streak+upstairs*.66+lower*(.106+.056*streak)*(.36+.64*uDay));return;
   }
   body=mix(body,glass,.19);rough=.22;coat=1.;
   emission=vec3(.881,.425,.114)*(.015+.31*pow(1.-uDay,2.));
 }else if(kind==12){rough=.23;coat=.89;}
 else if(kind==27){
    emission=body*uLamps*(1.-uDay)*3.69;
    rough=.64;
 }else if(kind==28){
    float open=smoothstep(.048,.14,length(vP-vObject));
    emission=body*open*vec3(.87,.722,.34)*uLamps;
    rough=.29;coat=1.;metal=.66;
 }
 else if(kind==37||kind==38){
   // Stamp coverage in metres on the corrugated surface, including the ink
   // mask for 花. It shares both the folds and transmission of the paper.
   float radius=length(uv*vec2(.938,1.));
   float edge=max(.00045,.59*fwidth(radius));
   float disk=1.-smoothstep(.104-edge,.104+edge,radius);
   vec2 glyph=clamp(uv/vec2(.142,.146),vec2(-.49),vec2(.49));
   float gold=texture2D(uPaper,vec2(${stampCentre.join(',')})+glyph/${nTiles}.).a;
   vec3 ink=mix(vec3(.709,.039,.021),vec3(1.,.72,.313),kind==37?gold:0.);
   vec2 thread=uv*vec2(2.69,12.);
   float washi=texture2D(uFields,thread).g-.5;
   float rib=smoothstep(.001,.23,abs(fract(uv.y*30.457)-.02));
   body=mix(body,ink,disk)*(1.+.084*pores+.147*washi+.124*mottle)*(.956+.044*rib);
   rough=.87;coat=.076;translucence=.18;
   emission=body*uLamps*(.75+.668*sat(dot(n,v)))*(1.+1.25*(1.-uDay));
 }
 else if(kind==13||kind==14||kind==26){
   emission=body*uLamps*(kind==14?1.72:2.8);
   if(kind==13){
     vec3 amount=p.y>2.65||p.y>1.751&&p.z<-.36&&p.x>1.223&&p.x<1.97?
       uPaperLight*uLampLevel:vec3(uShelf*(.28+.72*uLampLevel));
     emission=body*amount*4.9;
   }
   if(kind==14)emission*=(.41+.41*max(dot(n,v),.0))*(1.+(1.-uDay)*1.296);
 }else if(kind>=18&&kind<=21){
   vec4 art=texture2D(uPaper,uv);
   if(art.a<.432)discard;
   body*=pow(art.rgb,vec3(2.2));
   rough=kind==20?.286:.791;coat=kind==20?1.:.11;
 }
 #if defined(LOFT)
 if(kind==35){
    body*=.95+.18*bump.b+.065*grain.a;
    emission=body*(.165*uLamps+.81*uDay);
    rough=.91;coat=.06;
 }
 if(kind==33||kind==34){
    vec3 axis=pow(abs(normalize(vN)),vec3(4.));
    axis/=max(.0001,dot(axis,vec3(1.)));
    grain=texture2D(uFields,p.yz*1.67)*axis.x+texture2D(uFields,p.zx*1.67)*axis.y+texture2D(uFields,p.xy*1.67)*axis.z;
    bump=texture2D(uFields,xy*3.21);
    pores=bump.b-.5;
    float metalNoise=grain.g-.5;
    float tarnish=smoothstep(.104,.214,metalNoise+pores*.36);
    body*=1.+pores*.157+.33*metalNoise;
    if(kind==34)body=mix(body,vec3(.192,.182,.112),tarnish*.83);
    n=fineNormal(n,kind==33?.000119*grain.g:.000157*grain.g+.000061*pores);
    rough=kind==33?.299:.49;metal=kind==33?.772:.646;coat=.935;
 }
 #endif
 #if defined(CRAFT) || defined(FAVOURITE)
 if(kind==32){
    body=uPotColor;
    float wave=.296+.027*cos(uv.x*94.2478)+.011*grain.g;
    vec3 slip=vec3(.98,.806,.533);
    body=mix(slip,body,smoothstep(-.004,.004,uv.y-wave));
    body+=vec3(.076,.062,.041)*(1.-smoothstep(.002,.015,abs(uv.y-wave)));
    vec2 motif=vec2(fract(uv.x*3.+.0)-.5,uv.y-.612);
    motif.x*=uPotRatio/3.;
    float decoration=0.;
    float w=max(.0035,fwidth(motif.y));
    if(uPattern<.5){
       float angle=atan(motif.x,motif.y);
       float shape=.154+.037*cos(angle*5.);
       float d=length(motif);
       decoration=1.-smoothstep(shape-w,shape+w,d);
       if(d<.023||d<.069&&cos(angle*10.)>.814)decoration=.0;
    }else if(uPattern<1.5){
       // Seigaiha. Offset each successive wave by half a repeat and
       // overlap the fans. The ring width follows the thrown circumference.
       float y=(uv.y-.366)*12./uPotRatio;
       for(int i=0;i<10;i++){
          float row=9.-float(i);
          vec2 arc=vec2(fract(uv.x*12.+row*.5)-.5,y-row*.313+.166);
          float r=length(arc);
          if(arc.y>=0.&&r<.544){
             float stroke=abs(fract(r*6.5+.184)-.5);
             decoration=1.-smoothstep(.068,.152+fwidth(uv.x)*24.,stroke);
          }
       }
       decoration*=smoothstep(.364,.376,uv.y)*(1.-smoothstep(.886,.898,uv.y));
    }else{
       float repeatCount=floor(uPotRatio*6.+.5);
       vec2 spot=vec2(fract(uv.x*repeatCount+floor(uv.y*6.)*.5)-.5,fract(uv.y*6.)-.5);
       spot.x*=uPotRatio*6./repeatCount;
       float star=length(spot);
       decoration=(1.-smoothstep(.147,.176,star))*step(.344,uv.y)*step(uv.y,.868);
    }
    decoration*=mix(.86,1.,grain.g);
    body=mix(body,vec3(1.,.921,.728),decoration);
    body=mix(body,slip,smoothstep(.954,.986,uv.y));
    if(uv.x>1.1)body=mix(mix(uPotColor,slip,.65),slip,smoothstep(.923,.98,uv.y));
    if(uFirefly>.5&&uv.x<1.1){
       // Gold dust under a midnight celadon glaze. Each fleck is tied to the
       // clay as it turns. Phosphorescence becomes visible after sunset.
       float area=smoothstep(.27,.365,uv.y)*(1.-smoothstep(.915,.964,uv.y));
       float pool=1.-smoothstep(.49,.86,uv.y+.069*cos(uv.x*18.84955)+mottle*.37);
       vec2 tiles=vec2(uv.x*20.,uv.y*20./uPotRatio);
       vec2 index=floor(tiles);
       float seed=hash(index+vec2(12.97,5.37));
       vec2 e=fract(tiles)-.5-vec2(.256,.22)*sin(6.28318*vec2(seed,hash(index)));
       float wire=length(e);
       float dust=(1.-smoothstep(.019,.078,wire))*step(.27,seed)*area;
       float twinkle=.635+.365*sin(uTime*(1.12+seed)+seed*31.);
       vec3 gold=vec3(1.,.667,.209);
       body+=vec3(.007,.144,.088)*pool*area*(1.-decoration);
       body=mix(body,gold,min(1.,dust+.49*decoration));
       emission=(1.-uDay)*(vec3(.081,.277,.242)*area*pool+
         gold*(.847*decoration+twinkle*(dust*4.45+.68*area*exp(-9.*wire))));
    }
 }
 #endif
 // Flecked clay under a thin, rippled coat of glaze, with a fired
 // slip line on dipped pots. Clockwise wheel ridges are in object space.
 if(kind==30||kind==31||kind==32||kind==20||kind==5||kind==3){
    vec3 pick=abs(n);
    pick*=pick;pick*=pick;pick/=max(.0001,dot(pick,vec3(1.)));
    vec3 q=p*.821;
    vec4 sand=texture2D(uFields,q.yz)*pick.x+texture2D(uFields,q.zx)*pick.y+texture2D(uFields,q.xy)*pick.z;
    q*=3.169;
    vec4 glaze=texture2D(uFields,q.yz)*pick.x+texture2D(uFields,q.zx)*pick.y+texture2D(uFields,q.xy)*pick.z;
    float spots=smoothstep(.765,.951,sand.b)+.71*smoothstep(.768,.976,glaze.b);
    float salt=smoothstep(.763,.977,1.-sand.b);
    float turn=sin(p.y*416.+.69*glaze.g+.29*bump.r);
    float teeth=1.-smoothstep(.0012,.0046,fwidth(p.y));
    float cloud=(sand.r-.5)*.113+(glaze.r-.5)*.066;
    body*=1.+cloud+turn*teeth*.017+salt*.088-.238*spots;
    if(kind==3){
      // Faint drag from the potter's hands. The relief follows a bouncing
      // pot because the clay coordinates are attached to its resting shape.
      float slip=sin(137.*p.y+1.36*sand.g+.521*grain.r);
      float iron=smoothstep(.697,.851,sand.b);
      body*=1.+teeth*(.022*turn+.034*slip)+.099*salt-.146*iron+.086*(glaze.g-.5);
      body+=vec3(.071,.044,.022)*salt;
      rough+=.077*(glaze.g-.5)-.04*teeth*slip;
      n=fineNormal(n,.000067*teeth*turn+.000146*glaze.g-.000059*iron);
    }
    if(kind==31){
      float slip=uv.y-.711+glaze.g*.026+.241*mottle+.061*grain.r;
      float boundary=1.-smoothstep(.0,.033,abs(slip));
      body=mix(body,body*.592+vec3(.267,.212,.143),smoothstep(.001,.016,slip));
      body+=vec3(.134,.079,.023)*boundary;
      body+=vec3(.082,.046,.02)*(1.-smoothstep(.006,.021,abs(uv.y-.905)));
    }
    if(kind==30||kind==31||kind==32||kind==20){
      vec3 tint=vec3(.99,.866,.614);
      body+=tint*.025*salt;
      rough=.328+.083*(glaze.r-.5)+.02*spots;
      coat=.964;
      n=fineNormal(n,.000062*glaze.r+.000052*teeth*turn+
        .000114*glaze.g-.000018*glaze.b);
    }
 }
 if(kind==8||kind==21||kind==24||kind==25){
    vec2 fabric=vec2(p.x-.74*p.z,p.y+p.z*.886);
    // Slubs in the linen, alternating over-under threads. Fade relief
    // before the weave gets narrower than a pixel.
    vec2 t=fabric*vec2(1297.,1493.)+.42*bump.rg;
    vec2 rate=fwidth(fabric);
    float focus=1.-smoothstep(.00085,.0028,max(rate.x,rate.y));
    float warp=sin(t.x), weft=cos(t.y);
    float threads=(warp*.054+weft*.049+.048*warp*weft)*focus;
    float flax=grain.a-.5;
    body*=1.+pores*.175+mottle*.114+threads+.121*flax;
    n=fineNormal(n,.00016*threads+.000098*(bump.r+.47*flax));
    rough=.89;coat=.036;translucence=.144;
 }
 vec3 reflected=lights(body,n,rough,metal,coat,translucence,v);
 gl_FragColor=vec4(max(vec3(0.),reflected+emission),1.);
}
`
export const fullscreenVert = `
varying vec2 vUV;
void main(){gl_Position=vec4(position.xy,0.,1.);vUV=position.xy*.5+.5;}
`
export const backdropFrag =
  `
varying vec2 vUV;
uniform mat4 uCameraRay;
uniform vec3 uLo,uHi,uSunDir,uSun,uSky;
uniform float uInside,uDay,uExposure,uPortrait,uShadows,uFavourite,uKeepsake;
uniform vec3 uEye,uProduct;
uniform sampler2D uVillage;
uniform vec2 uDimensions;
` +
  shade +
  `
float foot(vec2 p,vec2 b,float penumbra){
  vec2 h=abs(p)-b;
  float d=length(max(h,0.))+min(max(h.x,h.y),0.);
  return 1.-smoothstep(-penumbra*.38,penumbra,d);
}
void main(){
 vec4 ray=uCameraRay*vec4(vUV*2.-1.,1.,1.);
 vec3 d=normalize(ray.xyz/ray.w-uEye);
 float t=(-.172-uEye.y)/min(-.00001,d.y);
 vec3 p=uEye+d*t;
 float side=dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(uSunDir.x,.001,uSunDir.z)));
 vec2 yard=p.xz-vec2(1.61,-2.18);
 vec2 outwards=(p.xz-vec2(1.57,-1.7))/7.;
 float vig=dot(vUV-.5,vUV-.5);
 float transition=smoothstep(-.46,.62,(vUV.y-.49)*.81+side*.05);
 vec3 sweep=mix(uLo,uHi,transition);
 sweep*=1.018-.193*vig+.051*(vUV.x-.5);
 vec2 aura=(vUV-vec2(.51,.456))*vec2(1.4,1.15);
 sweep+=exp(-dot(aura,aura)*5.76)*vec3(.085,.075,.026)*uDay;
 sweep+=exp(-dot(aura,aura)*4.73)*vec3(.081,.062,.153)*(1.-uDay);
 sweep+=exp(-dot(vUV-vec2(.285,.316),vUV-vec2(.285,.316))*73.)*vec3(.093,.057,.018)*uDay;

 float pool=exp(-.49*dot(yard,yard));
 float near=1.-smoothstep(6.,12.,length(yard));
 sweep+=vec3(.14,.081,.012)*near*uDay*.152;
 float ground=1.-smoothstep(-.1,.15,d.y);
 vec3 haze=mix(uLo,uHi,smoothstep(-.07,.78,d.y))*1.32;
 if(uInside>.001){
   float sunGlow=pow(max(0.,dot(d,uSunDir)),8.);
   haze+=uSun*(.223+sunGlow*.66);
   sweep=mix(sweep,haze,uInside*smoothstep(2.,6.,length(yard)));
 }
 if(uInside<.963&&uPortrait<.5&&near>0.&&ground>.01){
   float s=foot(yard,vec2(2.794,2.975),.079)*.52+foot(yard,vec2(2.796,2.975),.362)*.248+
           foot(yard,vec2(2.80,2.97),1.59)*.194;
   vec2 kitty=p.xz-vec2(3.6,2.4);
   s+=exp(-dot(kitty,kitty)*5.6)*.456+exp(-dot(kitty,kitty)*22.)*.305;
   for(int k=-1;k<=1;k+=2){
     vec2 shoe=kitty-vec2(.098,.103)*float(k)-vec2(-.018,.018);
     s+=.68*exp(-dot(shoe,shoe)*78.);
   }
   vec2 souvenir=p.xz-vec2(4.119,2.931);
   s+=uFavourite*(.48*exp(-dot(souvenir,souvenir)*6.3)+.606*exp(-dot(souvenir,souvenir)*41.));
   vec2 between=p.xz-vec2(1.74,-1.63);
   vec2 ellipse=between+uSunDir.xz*2.31;
   float dark=exp(-dot(ellipse,ellipse)*.073)*.645;
   float shadow=foot(ellipse,vec2(1.9,1.92),2.03);
   dark+=shadow*.146;
   vec2 drift=yard+uSunDir.xz*2.5;
   dark+=exp(-.064*dot(drift,drift))*.191;
   vec2 branch=(p.xz-vec2(-.766,-4.28))+uSunDir.xz*1.927;
   dark+=.154*exp(-dot(branch,branch)*.128);
   vec2 tail=kitty+uSunDir.xz*.47;
   dark+=exp(-dot(tail,tail)*2.91)*.5;
   s+=dark*(.41+.407*uDay);
   float cover=min(.95,s*(1.-.193*smoothstep(.47,1.11,s)));
   sweep*=1.-cover*near*ground;
   sweep+=uKeepsake*(1.-uDay)*vec3(.238,.124,.019)*exp(-dot(souvenir,souvenir)*3.7);
   vec2 rim=p.xz-vec2(.63,.73);
   sweep+=vec3(.176,.091,.018)*exp(-.64*dot(rim,rim))*uDay;
   vec2 fromshop=(p.xz-vec2(.87,1.5))*vec2(2.96,1.1);
   sweep+=vec3(.131,.067,.011)*exp(-dot(fromshop,fromshop))*uDay;
   vec2 family=p.xz-vec2(3.14,1.);
   vec2 blossoms=p.xz-vec2(-1.46,-4.);
   sweep+=(vec3(.171,.079,.011)*exp(-.377*dot(family,family))+
           vec3(.172,.058,.036)*exp(-.644*dot(blossoms,blossoms)))*(1.-uDay);
   vec2 lantern=p.xz-vec2(.47,.6);
   sweep+=vec3(.19,.082,.026)*(1.-uDay)*exp(-dot(lantern,lantern)*.44);
 }
 if(uInside>.30){
   float up=smoothstep(2.54,3.04,uEye.y);
   vec2 off=mix(vec2(.00331,.0054),vec2(.0021,.00331),up);
   off*=1.-.49*smoothstep(3.18,4.752,-uEye.z)*(1.-smoothstep(-.271,.14,d.y))*(1.-up);
   vec3 defocus=texture2D(uVillage,vUV).rgb*.16;
   defocus+=texture2D(uVillage,vUV+off).rgb*.09+texture2D(uVillage,vUV-off).rgb*.09;
   off.y*=-1.;
   defocus+=texture2D(uVillage,vUV+off).rgb*.09+texture2D(uVillage,vUV-off).rgb*.09;
   off.x*=1.33;off.y*=1.33;
   defocus+=texture2D(uVillage,vUV+vec2(off.x,0.)).rgb*.12+texture2D(uVillage,vUV-vec2(off.x,0.)).rgb*.12;
   defocus+=texture2D(uVillage,vUV+vec2(0.,off.y)).rgb*.12+texture2D(uVillage,vUV-vec2(0.,off.y)).rgb*.12;
   sweep=mix(sweep,defocus*mix(uExposure,1.054,up*.96),smoothstep(.33,.962,uInside));
 }
 if(uPortrait>.5){
   float yy=(uProduct.y-uEye.y)/min(-.0001,d.y);
   vec2 plane=(uEye+d*yy-uProduct).xz;
   float contact=exp(-dot(plane,plane)*88.);
   vec2 penumbraPoint=plane+uSunDir.xz*.104;
   float circle=exp(-dot(penumbraPoint,penumbraPoint)*39.);
   sweep=mix(uLo,uHi,smoothstep(.14,.932,vUV.y));
   sweep=(sweep+.056)*(1.-min(.813,.55*contact+.31*circle)*smoothstep(.0,.32,-d.y));
 }
 gl_FragColor=vec4(sweep/uExposure,1.);
}
`
export const reduceFrag = `
varying vec2 vUV;
uniform sampler2D src;
uniform vec2 texel;
uniform float first;
void main(){
 vec2 d=texel*.84;
 vec3 sum=texture2D(src,vUV).rgb*4.;
 sum+=texture2D(src,vUV+d).rgb+texture2D(src,vUV-d).rgb;
 d.y*=-1.;
 sum+=texture2D(src,vUV+d).rgb+texture2D(src,vUV-d).rgb;
 sum*=.125;
 if(first>.5){
   float lum=max(sum.r,max(sum.g,sum.b));
   sum*=smoothstep(.592,1.86,lum);
 }
 gl_FragColor=vec4(sum,1.);
}
`
export const film = `vec3 film(vec3 c){
 c=max(vec3(0.),c);
 // Soft highlight rolloff in display-linear space. Preserve the hue of
 // saturated flowers well into the shoulder, add a little paper warmth.
 vec3 x=max(c-.492,vec3(0.));
 vec3 shoulder=.492+.519*(1.-exp(-x*1.928));
 c=mix(c,shoulder,step(.492,c));
 c=pow(c,vec3(1.018));
 c=mix(c*12.92,1.055*pow(max(c,vec3(.0000001)),vec3(.4166667))-.055,step(.0031308,c));
 return c;
}
`
export const outputFrag =
  `
varying vec2 vUV;
uniform sampler2D src,small,mediumBlur,wide;
uniform vec2 texel;
uniform float exposure,compensation,bloom,veil;
#ifdef NEGATIVE
  uniform float bluePair;
#endif
` +
  contacts +
  `
vec3 blur(sampler2D tex,vec2 offset){
 vec3 a=texture2D(tex,vUV+offset).rgb+texture2D(tex,vUV-offset).rgb;
 offset.y=-offset.y;
 return .25*(a+texture2D(tex,vUV+offset).rgb+texture2D(tex,vUV-offset).rgb);
}
${film}
void main(){
 vec3 raw=texture2D(src,vUV).rgb;
 float ao=contactVisibility(vUV);
 raw*=mix(vec3(ao),vec3(1.),.186*smoothstep(.59,2.2,max(raw.r,max(raw.g,raw.b))));
 vec3 halo=blur(small,texel*3.)*.37+blur(mediumBlur,texel*8.)*.342+blur(wide,texel*22.)*.288;
 vec3 linearRGB=(raw+bloom*halo)*exposure*compensation;
 #ifdef NEGATIVE
 vec3 light=clamp(linearRGB,vec3(0.),vec3(65504.));
 uint pair=packHalf2x16(bluePair>.5?vec2(light.b,0.):light.rg);
 uvec4 channels=uvec4(pair,pair>>8u,pair>>16u,pair>>24u)&uvec4(255u);
 gl_FragColor=vec4(channels)*(1./255.);
 #else
 vec3 rgb=film(linearRGB);
 float dust=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
 rgb=mix(rgb,vec3(1.,.958,.871),veil);
 gl_FragColor=vec4(clamp(rgb+dust*.0048,0.,1.),1.);
 #endif
}
`
