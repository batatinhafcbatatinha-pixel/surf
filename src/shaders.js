// GLSL do jogo. O bloco ONDA repete src/onda.js; testes/paridade.html confere os dois.
import { MAX_ONDAS } from './onda.js';

const CAB = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform mat4 uVP; uniform vec3 uCam; uniform float uT;
uniform vec3 uSol, uSolCor, uZenite, uHoriz, uAmb, uNeblina;
uniform float uNuvens, uEscuro, uClarao, uChuva, uNoite, uNebD;
uniform vec2 uVento; uniform sampler2D uRuido;
const float PI=3.14159265;
float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);} // aceita a>b
#define smoothstep ss
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 tom(vec3 c){c*=.74;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 ceuBase(vec3 d){
  float y=max(d.y,0.); vec3 c=mix(uHoriz,uZenite,1.-exp(-y*3.6));
  float s=max(dot(d,uSol),0.); float limpo=1.-uNuvens*.75;
  c+=uSolCor*(pow(s,6.)*.10+pow(s,48.)*.22)*limpo;
  return c+uClarao*vec3(.55,.6,.75);
}
vec3 nevoa(vec3 c,vec3 p){
  float d=length(p-uCam); vec3 v=(p-uCam)/max(d,.01);
  return mix(c,mix(uNeblina,ceuBase(vec3(v.x,.02,v.z)),.6),1.-exp(-d*uNebD));
}
`;

const FUNDO = `
uniform float uA; uniform vec3 uBancos[2];
float prof(float z){float d=max(0.,-z),h=uA*pow(d+1e-6,.6666667);
  for(int i=0;i<2;i++){float k=(d-uBancos[i].x)/uBancos[i].z;h-=uBancos[i].y*exp(-k*k);}return max(h,.02);}`;

export const ONDA = FUNDO + `
uniform vec4 uO1[${MAX_ONDAS}], uO2[${MAX_ONDAS}]; uniform int uNO; uniform vec4 uM1[5]; uniform float uM2[5];
uniform float uIni;
float curva(float x){return 5.*sin(x/140.)+2.*sin(x/53.+1.);}
struct Pt{vec3 p;float espuma,crista,sombra,branco;};
Pt ponto(float x,float q){
  Pt r;float y=0.,dz=0.;r.espuma=0.;r.crista=0.;r.sombra=0.;r.branco=0.;
  for(int i=0;i<uNO;i++){
    vec4 o=uO1[i],k2=uO2[i];float d=q-o.x;if(d<-70.||d>45.)continue; // o=(z,H,S,x0) k2=(tq,cp,cav,tb)
    float rr=x-o.w,k=rr-o.z*floor(rr/o.z+.5);
    float b=(k2.x-(sqrt(k*k+9.)-3.)/k2.y)/k2.w;
    float h=prof(o.x),env=.86+.14*cos(2.*PI*(x-o.w)/o.z),cresce=mix(.5,1.,smoothstep(-26.,-1.,b))*smoothstep(uIni,uIni+50.,o.x);
    float post=smoothstep(.95,1.7,b);
    float H=mix(min(o.y*env*cresce,1.05*h+.12),min(o.y*env*.62,.5*h+.06)*(1.-smoothstep(-10.,8.,o.x)),post);
    float arma=smoothstep(-7.,.4,b);
    float wf=mix(2.6*H+5.,.85*H+.12,arma),wb=mix(3.4*H+6.,2.3*H+.8,arma),w=d>0.?wf:wb;
    float ch=cosh(clamp(d/w,-12.,12.)),e=1./(ch*ch);
    float joga=smoothstep(-.7,.75,b)*(1.-post)*k2.z,cai=smoothstep(.05,1.,b)*(1.-post);
    float m=(d-.3*wf)/(.24*wf),ponta=exp(-m*m),v=(d-2.1*wf)/(1.3*wf);
    y+=H*(e-.13*arma*exp(-v*v)-ponta*cai*.86);
    dz+=H*(1.1*joga*e*e*e+ponta*cai*.85*k2.z);
    float idade=max(-d,0.)/6.5;
    float rastro=smoothstep(.9,1.3,b-idade/k2.w)*exp(-idade/6.5)*smoothstep(1.4*H+.5,.4*H,d);
    float frente=post*smoothstep(-2.6*H-1.,-.3*H,d)*smoothstep(2.1*H+.4,1.1*H,d);
    r.branco=max(r.branco,frente);
    r.espuma=max(r.espuma,max(rastro*.95,max(frente,ponta*smoothstep(.25,.8,b)*(1.-post)*.9)));
    r.crista=max(r.crista,e*arma*(1.-post)*smoothstep(.25,.9,e));
    r.sombra=max(r.sombra,arma*(1.-post)*smoothstep(0.,1.1*wf,d)*smoothstep(3.2*wf,1.2*wf,d)*(.35+.65*smoothstep(-.3,.6,b)));
  }
  float f=1.-smoothstep(-25.,2.,q);
  for(int i=0;i<5;i++)y+=f*uM1[i].z*sin(uM1[i].x*x+uM1[i].y*q-uM1[i].w*uT+uM2[i]);
  r.p=vec3(x,y,q+dz+curva(x));return r;
}`;

// 1a passada: cada ponto da malha do mar e calculado uma vez e guardado em textura
export const FORMA_V = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
export const FORMA_F = CAB + ONDA + `
uniform sampler2D uGrade;layout(location=0)out vec4 a;layout(location=1)out vec4 b;
void main(){ivec2 i=ivec2(gl_FragCoord.xy);float x=texelFetch(uGrade,ivec2(i.x,0),0).r,q=texelFetch(uGrade,ivec2(i.y,1),0).r;
  Pt c=ponto(x,q);float y=c.p.y;
  y+=c.branco*(texture(uRuido,vec2(x*.09,q*.09-uT*.35)).r-.35)*.75*smoothstep(.0,.6,y+.25)/(1.+length(c.p-uCam)*.03); // espuma tem volume
  a=vec4(y,c.p.z-q-curva(x),0.,1.);b=vec4(c.espuma,c.crista,c.sombra,c.branco);}`;

export const MAR_V = CAB + `
uniform sampler2D uGrade,uForma,uTinta; uniform int uNX,uNZ;
out vec3 vP,vN;out vec2 vQ;out vec4 vE;
float curva(float x){return 5.*sin(x/140.)+2.*sin(x/53.+1.);}
vec2 g;vec3 pt(int i,int j){i=clamp(i,0,uNX-1);j=clamp(j,0,uNZ-1);
  float x=texelFetch(uGrade,ivec2(i,0),0).r,q=texelFetch(uGrade,ivec2(j,1),0).r;vec2 f=texelFetch(uForma,ivec2(i,j),0).rg;g=vec2(x,q);return vec3(x,f.x,q+f.y+curva(x));}
void main(){
  int i=gl_VertexID%uNX,j=gl_VertexID/uNX;
  vec3 tx=pt(i+1,j)-pt(i-1,j),tz=pt(i,j+1)-pt(i,j-1);vN=cross(tz,tx);float l=length(vN);vN=l>1e-5?vN/l:vec3(0.,1.,0.);
  vP=pt(i,j);vQ=g;vE=texelFetch(uTinta,ivec2(i,j),0);gl_Position=uVP*vec4(vP,1.);
}`;

export const MAR_F = CAB + FUNDO + `
uniform float uIni;
in vec3 vP,vN;in vec2 vQ;in vec4 vE;out vec4 cor;
uniform vec3 uAgua,uAmbar,uEspumaCor;uniform vec4 uSurf;uniform float uVf,uDet,uLeve;uniform vec3 uLuaDir;
vec2 onduleta(vec2 p,float e){ // gradiente da textura de ruido
  float a=1./256.;vec2 u=p*e;float c=texture(uRuido,u).r;
  return vec2(texture(uRuido,u+vec2(a,0)).r-c,texture(uRuido,u+vec2(0,a)).r-c);
}
void main(){
  vec3 V=uCam-vP;float dist=length(V);V/=dist;
  vec3 N=normalize(vN);bool dentro=!gl_FrontFacing;if(dot(N,V)<0.)N=mix(N,reflect(N,V),.0)*sign(dot(N,V));
  float f1=1./(1.+dist*.012),f2=1./(1.+dist*.07),va=clamp(uVf/7.,.25,2.);
  vec2 dv=uVento*uT;
  vec2 g=onduleta(vQ-dv*.25,.021)*.9*f1+onduleta(vQ.yx+dv*.18,.055)*.75*f1;if(uLeve<.5)g+=onduleta(vQ-dv*.4,.19)*.5*f2;
  float f3=1./(1.+dist*.22);g+=onduleta(vQ*vec2(.9,.6)-dv*.5,.53)*.42*f2;if(uLeve<.5)g+=onduleta(vQ.yx*vec2(.8,1.)+dv*.6,1.37)*.34*f3;
  if(uDet>.5)g+=onduleta(vQ-dv*.8,3.1)*.24*f3;
  g*=va*3.1;if(uChuva>.02)g+=uChuva*f2*onduleta(vQ+floor(uT*11.)*vec2(3.7,9.1),.9)*2.6;
  // agua sugada parede acima: sulcos compridos no sentido da subida
  float par=max(vE.z,vE.y)*f2;vec2 sv=vec2(vQ.x*.16,vP.y*.05+vQ.y*.012-uT*.03);
  g.x+=par*((texture(uRuido,sv+vec2(.004,0.)).r-texture(uRuido,sv).r)*7.+(texture(uRuido,sv*3.1+vec2(.004,0.)).r-texture(uRuido,sv*3.1).r)*3.);
  N=normalize(N+vec3(-g.x,0.,-g.y)*(1.-.35*vE.y));
  float nv=clamp(dot(N,V),0.,1.),F=.02+.98*pow(1.-nv,5.);F*=mix(1.,.55,clamp(uVf/12.,0.,1.));
  vec3 R=reflect(-V,N);float baixo=smoothstep(.25,-.35,R.y);R.y=abs(R.y);
  vec3 refl=ceuBase(normalize(R));refl=mix(refl,uAgua*uAmb*1.1,baixo*.7);
  // agua turva: devolve luz difusa; longe da praia fica mais azul-acinzentada
  float fundo=smoothstep(-70.,-300.,vQ.y);
  vec3 ag=mix(uAgua,uAgua*vec3(.55,.85,1.05)+vec3(.0,.012,.02),fundo);
  float dif=max(dot(N,uSol),0.);
  vec3 c=ag*(uAmb*(.55+.45*N.y)+uSolCor*dif*.55);
  c*=1.-.62*vE.z;refl*=1.-.55*vE.z;
  // luz do sol atravessando a crista
  float contra=pow(clamp(dot(-V,normalize(uSol+vec3(0.,.12,0.)))*.5+.5,0.,1.),2.);
  float fino=smoothstep(.45,1.,vE.y),est=texture(uRuido,vec2(vQ.x*.10,vP.y*.035+vQ.y*.01)).r; // estrias da agua subindo a parede
  c+=uAmbar*(vE.y*vE.y*.10+fino*fino*.42)*(.25+1.5*est*est)*(uSolCor*(.06+.80*contra)*step(-.08,uSol.y)+uAmb*.20);c*=1.-.30*vE.y*smoothstep(.62,.35,est);
  c=mix(c,refl,clamp(F,0.,1.));
  // brilho do sol e da lua
  vec3 Hs=normalize(V+uSol);float rug=mix(900.,260.,clamp(uVf/12.,0.,1.))/(1.+dist*.012);
  c+=uSolCor*pow(max(dot(N,Hs),0.),rug)*4.5*(1.-uNuvens*.85)*(1.-.7*vE.z);
  c+=vec3(.5,.6,.8)*uNoite*(1.-uNuvens)*pow(max(dot(N,normalize(V+uLuaDir)),0.),220.)*.9;
  // espuma: cheia na quebra, em renda quando envelhece
  vec2 fq=vec2(vQ.x,vQ.y-vP.y*1.3)+(texture(uRuido,vQ*.031+uT*.0015).rb-.5)*4.2+(texture(uRuido,vQ.yx*.13).rb-.5)*.9;
  vec4 r1=texture(uRuido,fq*.045),r2=texture(uRuido,fq*.17+.3);
  float zona=smoothstep(uIni+150.,uIni+240.,vQ.y)*.13+smoothstep(-30.,-4.,vQ.y)*.14;
  float cobre=max(vE.x,zona*(.6+.8*r1.r));
  float renda=(r1.g*.55+r2.g*.45)*(.55+.9*r1.b)+(r2.b-.5)*.22;
  float esp=smoothstep(1.0-cobre,1.0-cobre+.34,renda+cobre*.22)*(.55+.45*smoothstep(.1,.7,cobre));
  esp=max(esp,smoothstep(.12,.75,vE.w*(.75+.6*r2.r)));
  // cristinhas quebradas pelo vento, la fora
  esp=max(esp,smoothstep(.95-.024*min(uVf,14.),1.12-.024*min(uVf,14.),texture(uRuido,vec2(vQ.x*.012,vQ.y*.03)-dv*.012).r)*smoothstep(6.,13.,uVf)*smoothstep(.35,.85,r2.g*.6+r2.b*.5)*(1.-smoothstep(-120.,-60.,vQ.y))*.55);
  // beira: lamina fina e linha de espuma na areia
  float pf=prof(vQ.y)+vP.y;
  esp=max(esp,smoothstep(.16,.02,pf)*smoothstep(.25,.7,r2.r+.2));
  vec2 w3=vec2(vQ.x,vQ.y-vP.y*1.3)-vec2(0.,uT*.5*vE.w);vec4 r3=texture(uRuido,w3*.11),r4=texture(uRuido,w3*.43+.2);float rugo=mix(.35,1.,vE.w);
  vec3 ne=normalize(N+vec3(r3.r-.5+(r4.b-.5)*.8,.25,r3.b-.5+(r4.r-.5)*.8)*2.1*rugo);
  vec3 ec=uEspumaCor*(uAmb*(.75+.35*ne.y)+uSolCor*max(dot(ne,uSol),0.)*.75)*(1.-.35*vE.z)*mix(.72+.4*r2.r,.42+.55*r3.r+.38*r4.b,vE.w);
  ec*=vec3(1.03,1.,.94);c=mix(c,ec,clamp(esp,0.,1.)*.96);
  // sombra do surfista
  vec3 s=vP-uSurf.xyz;vec3 l=uSol.y>.05?uSol:vec3(0.,1.,0.);float k=-dot(s,l);
  float sm=length(s+l*clamp(k,0.,2.2));c*=1.-uSurf.w*.55*smoothstep(.75,.15,sm)*(1.-uNuvens*.6);
  c=nevoa(c,vP);
  float al=smoothstep(.0,.14,pf+esp*.05);
  cor=vec4(tom(c),al);
}`;

export const CEU_V = `#version 300 es
out vec2 vU;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vU=p;gl_Position=vec4(p*2.-1.,.99999,1.);}`;

export const CEU_F = CAB + `
in vec2 vU;out vec4 cor;uniform mat4 uIVP;uniform vec3 uLuaDir;uniform float uDet;
float nuv(vec2 p){vec2 d=uVento*uT;float a=texture(uRuido,p*.055+d*.00022).r*.62+texture(uRuido,p*.17+d*.0004).b*.27;
  a+=(uDet>.5?texture(uRuido,p*.61+d*.0007).r:.5)*.13;return a;}
void main(){
  vec4 a=uIVP*vec4(vU*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uCam);
  vec3 c=ceuBase(d);
  float s=dot(d,uSol);c+=uSolCor*smoothstep(.99985,.99996,s)*14.*(1.-uNuvens*.96)*step(-.02,d.y);
  if(uNoite>.01&&d.y>0.){
    vec3 g=floor(d*190.);float e=h21(g.xy+g.z*7.3);vec3 fr=fract(d*190.)-.5;
    c+=uNoite*(1.-uNuvens)*step(.9965,e)*smoothstep(.45,.05,length(fr))*(.4+.6*h11(e*991.))*smoothstep(0.,.15,d.y)*.8;
    float l=dot(d,uLuaDir);c+=uNoite*(1.-uNuvens*.9)*(vec3(.9,.92,.85)*smoothstep(.99955,.9997,l)*1.4+vec3(.10,.13,.18)*pow(max(l,0.),90.));
  }
  if(d.y>.004){ // duas camadas: cumulos baixos e veu alto
    vec2 p=d.xz/(d.y+.075);float alto=texture(uRuido,(d.xz/(d.y+.2))*vec2(.05,.16)+uT*.00006).r;
    float veu=smoothstep(.5,.85,alto)*.32*(1.-uNuvens);c=mix(c,uAmb*.9+uSolCor*.35,veu*smoothstep(0.,.2,d.y));
    float lim=mix(.70,.20,uNuvens),n=nuv(p),m=smoothstep(lim,lim+.13,n);
    if(m>.001){
      vec2 ls=normalize(uSol.xz+1e-4)*.55;float n2=nuv(p+ls),dens=clamp((n-lim)*3.4,0.,1.);
      float luz=clamp(.62+(n-n2)*3.6-dens*.42,0.,1.);
      vec3 som=mix(uAmb*.62,uAmb*.50,uEscuro),cl=som+uSolCor*luz*mix(.95,.12,uNuvens)*(1.-uEscuro)+uAmb*.35*(1.-uEscuro);
      cl+=uSolCor*pow(max(s,0.),18.)*(1.-dens)*.9*(1.-uNuvens*.8);cl+=uClarao*vec3(.8,.85,1.)*(.4+n);
      c=mix(c,cl,m*smoothstep(.0,.09,d.y)*.97);
    }
  }
  c=mix(c,mix(uNeblina,c,.6),smoothstep(.10,.0,abs(d.y))*(.25+.6*uChuva));
  cor=vec4(tom(c),1.);
}`;

export const COISA_V = CAB + `
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;
uniform mat4 uM;out vec3 vP,vN,vL;out vec4 vC;
void main(){vec4 p=uM*vec4(aP,1.);vP=p.xyz;vL=aP;vN=mat3(uM)*aN;vC=aC;gl_Position=uVP*p;}`;

// aC.a diz o material: 0 liso, 1 predio, 2 rocha, 3 areia, 4 mato, 5 luz acesa a noite
export const COISA_F = CAB + `
in vec3 vP,vN,vL;in vec4 vC;out vec4 cor;uniform float uMolhado;
void main(){
  vec3 N=normalize(vN),b=vC.rgb;float t=vC.a*10.;vec3 luzNoite=vec3(0.);
  if(!gl_FrontFacing)N=-N;
  if(t>.5&&t<1.5){
    vec2 u=vec2(abs(N.x)>.5?vP.z:vP.x,vP.y)/vec2(3.1,3.);vec2 f=fract(u),g=floor(u);
    float j=step(.2,f.x)*step(f.x,.8)*step(.28,f.y)*step(f.y,.78)*step(abs(N.y),.5);
    b=mix(b,vec3(.10,.13,.16),j*.75);luzNoite=vec3(1.,.72,.38)*j*step(.62,h21(g+floor(vC.r*99.)))*1.3;
  }else if(t<2.5&&t>1.5){
    float ang=(vP.z*N.x-vP.x*N.z)*.07;float r=texture(uRuido,vec2(ang*1.3,vP.y*.012)).r,q=texture(uRuido,vP.xz*.05+vP.y*.09).b;
    float fenda=smoothstep(.42,.5,texture(uRuido,vec2(ang*3.1,vP.y*.006)).g);
    b*=.62+.6*r+.25*q;b*=1.-.45*fenda;
    b=mix(b,vec3(.30,.13,.09)*(.7+.6*q),smoothstep(9.,5.,vP.y+q*4.)*.8);
    b=mix(b,vec3(.10,.14,.045)*(.7+.8*q),smoothstep(.42,.72,N.y+q*.35-.1)*smoothstep(5.,9.,vP.y));
    b=mix(b,b*.35,smoothstep(2.2,.6,vP.y));
  }else if(t>2.5&&t<3.5){
    float r=texture(uRuido,vP.xz*.05).r,q=texture(uRuido,vP.xz*.9).b;b*=.86+.2*r+.12*q;
    float mo=max(smoothstep(1.15,.25,vP.y+r*.3),uMolhado*.75);b*=mix(1.,.55,mo);
    vec3 V=normalize(uCam-vP),R=reflect(-V,vec3(0.,1.,0.));
    b=mix(b,b,1.);luzNoite+=ceuBase(R)*mo*pow(1.-max(V.y,0.),4.)*.5;
  }else if(t>3.5&&t<4.5){b*=.45+.45*texture(uRuido,vP.xz*.23+vP.y*.2).r+.6*texture(uRuido,vP.xz*.017).r;}
  else if(t>4.5)luzNoite=vC.rgb*uNoite*4.;
  float w=max(dot(N,uSol),0.);
  vec3 c=b*(uAmb*(.62+.38*N.y)+uSolCor*w*.95);
  c+=t>2.5&&t<3.5?luzNoite:luzNoite*max(uNoite,uEscuro*.5);
  cor=vec4(tom(nevoa(c,vP)),1.);
}`;

export const PART_V = CAB + `
layout(location=0)in vec4 aP;layout(location=1)in vec4 aI;uniform float uAlt;out float vA;out vec3 vP;out float vS;
void main(){vP=aP.xyz;vA=aI.x;vS=aI.y;gl_Position=uVP*vec4(aP.xyz,1.);vA*=smoothstep(.7,3.2,gl_Position.w);gl_PointSize=clamp(aP.w*uAlt/max(gl_Position.w,.1),1.,uAlt*.25);}`;
export const PART_F = CAB + `
in float vA;in vec3 vP;in float vS;out vec4 cor;uniform vec3 uEspumaCor;
void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);
  float n=texture(uRuido,gl_PointCoord*.22+vS).r;float a=vA*smoothstep(1.,.1,r+(n-.5)*.9);if(a<.01)discard;
  vec3 c=uEspumaCor*(uAmb*.95+uSolCor*.62*(.7+.3*n));cor=vec4(tom(nevoa(c,vP)),a);}`;

export const CHUVA_V = CAB + `
out float vA;void main(){
  int i=gl_VertexID/2;float f=float(gl_VertexID&1),k=float(i);vec3 h=vec3(h11(k+.1),h11(k+7.7),h11(k+3.3));
  vec3 cx=vec3(26.,16.,26.);vec3 v=vec3(uVento.x*.55,-9.5-3.*h.y,uVento.y*.55);
  vec3 p=mod(h*cx+v*uT-uCam,cx)-cx*.5+uCam;p-=v*.028*f;
  vA=.5*step(h11(k*1.7),uChuva)*smoothstep(13.,5.,length(p-uCam));gl_Position=uVP*vec4(p,1.);
}`;
export const CHUVA_F = CAB + `in float vA;out vec4 cor;void main(){if(vA<.01)discard;cor=vec4(tom(uAmb*1.2+.03),vA);}`;

export const FITA_V = CAB + `
layout(location=0)in vec4 aP;layout(location=1)in vec4 aI;out vec3 vP;out vec4 vI;
void main(){vP=aP.xyz;vI=aI;gl_Position=uVP*vec4(aP.xyz,1.);gl_Position.z-=.0006*gl_Position.w;}`;
export const FITA_F = CAB + `
in vec3 vP;in vec4 vI;out vec4 cor;uniform vec3 uEspumaCor;
void main(){float b=1.-abs(vI.x),n=texture(uRuido,vP.xz*.33).g*.6+texture(uRuido,vP.xz*.9).r*.5;
  float a=vI.y*smoothstep(1.-vI.y*.9,1.35-vI.y*.7,n+b*.75);if(a<.01)discard;
  cor=vec4(tom(nevoa(uEspumaCor*(uAmb+uSolCor*.5),vP)),a*.9);}`;

export const POS_F = `#version 300 es
precision highp float;in vec2 vU;out vec4 cor;uniform sampler2D uImg,uRuido;uniform float uT,uBorra,uGotas,uDet,uLeve,uClarao;uniform vec2 uFoco;uniform float uAsp;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
#define smoothstep ss
void main(){
  vec2 u=vU;
  if(uGotas>.01){for(int c=0;c<(uLeve>.5?1:2);c++){ // gotas na lente: cada celula pode ter uma, que escorre
    vec2 n=vec2(uAsp,1.)*(c==0?7.:13.);vec2 q=vU*n;float col=floor(q.x);q.y+=uT*.12*h21(vec2(col,3.));vec2 g=floor(q),f=fract(q)-.5;
    float h=h21(g+float(c)*17.);vec2 o=(vec2(h21(g+1.3),h21(g+5.1))-.5)*.6;float r=mix(.05,.17,h21(g+9.));
    vec2 d=f-o;float m=smoothstep(r,r*.55,length(d))*step(1.-uGotas*.42,h);u-=d*m*.35/n*4.;}}
  vec3 c=texture(uImg,u).rgb;
  vec2 dir=(u-uFoco);float k=uBorra*smoothstep(.12,.75,length(dir*vec2(uAsp,1.)));
  if(k>.002){int n=uDet>.5?8:4;float j=h21(gl_FragCoord.xy+fract(uT)*61.);vec3 s=c;
    for(int i=1;i<=n;i++)s+=texture(uImg,u-dir*k*(float(i)-j)/float(n)).rgb;c=s/float(n+1);}
  if(uDet>.5){vec3 b=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.785;b+=max(textureLod(uImg,u+vec2(cos(a)/uAsp,sin(a))*.012*(1.+float(i&1)),2.).rgb-.78,0.);}c+=b*.10;}
  vec2 v=vU-.5;c*=1.-dot(v,v)*.42;c+=(h21(gl_FragCoord.xy+fract(uT)*99.)-.5)*.018;
  cor=vec4(c,1.);
}`;
