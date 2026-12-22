// GLSL do jogo. O bloco ONDA repete src/onda.js; testes/paridade.html confere os dois.
import { MAX_ONDAS } from './onda.js';

const CAB = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform mat4 uVP; uniform vec3 uCam; uniform float uT;
uniform vec3 uSol, uSolCor, uZenite, uHoriz, uAmb, uNeblina;
uniform float uNuvens, uEscuro, uClarao, uChuva, uNoite, uNebD;
uniform vec2 uVento, uDesl, uEixo, uCeu; uniform sampler2D uRuido, uEsp;
float bolhas(vec4 e){return e.r*.46+e.g*.32+e.b*.22;}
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
    float b=(k2.x-(sqrt(k*k+9.)-3.)/k2.y)/k2.w+.13*sin(x*.83+o.z*7.)+.07*sin(x*2.1+o.z*3.);
    float cav=k2.z*(1.+.22*sin(x*.47+o.z*5.)+.10*sin(x*1.7+o.z*2.));
    float h=prof(o.x),env=.86+.14*cos(2.*PI*(x-o.w)/o.z),cresce=mix(.5,1.,smoothstep(-26.,-1.,b))*smoothstep(uIni,uIni+50.,o.x);
    float post=smoothstep(.95,1.7,b);
    float H=mix(min(o.y*env*cresce,1.05*h+.12),min(o.y*env*.62,.5*h+.06)*(1.-smoothstep(-10.,8.,o.x)),post);
    float arma=smoothstep(-7.,.4,b);
    float wf=mix(2.6*H+5.,.85*H+.12,arma),wb=mix(3.4*H+6.,2.3*H+.8,arma),w=d>0.?wf:wb;
    float ch=cosh(clamp(d/w,-12.,12.)),e=1./(ch*ch);
    float joga=smoothstep(-.7,.75,b)*(1.-post)*cav,cai=smoothstep(.40,1.10,b)*(1.-post);
    float m=(d-.3*wf)/(.24*wf),ponta=exp(-m*m),v=(d-2.1*wf)/(1.3*wf);
    y+=H*(e-.13*arma*exp(-v*v)-ponta*cai*.86);
    dz+=H*(1.1*joga*e*e*e+ponta*cai*.85*cav);
    float idade=max(-d,0.)/6.5;
    float rastro=smoothstep(.9,1.3,b-idade/k2.w)*exp(-idade/4.0)*smoothstep(1.4*H+.5,.4*H,d);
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
uniform sampler2D uGrade;uniform vec4 uSurf;layout(location=0)out vec4 a;layout(location=1)out vec4 b;
void main(){ivec2 i=ivec2(gl_FragCoord.xy);float x=texelFetch(uGrade,ivec2(i.x,0),0).r,q=texelFetch(uGrade,ivec2(i.y,1),0).r;
  Pt c=ponto(x,q);float y=c.p.y;
  y+=c.branco*(texture(uRuido,vec2(x*.09,q*.09-uT*.35)).r-.35)*.75*smoothstep(.0,.6,y+.25)*smoothstep(4.,-3.,q)/(1.+length(c.p-uCam)*.03)*mix(1.,.12,uSurf.w*smoothstep(3.2,.9,length(c.p.xz-uSurf.xz))); // espuma tem volume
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

// ---------- corpo em capsulas: so para a sombra e o reflexo ----------
const OSSATURA = `
uniform vec4 uOA[18],uOB[18];uniform vec4 uCentro;
float osso(vec3 p,int i,out float h){vec3 a=uOA[i].xyz,b=uOB[i].xyz-a;h=clamp(dot(p-a,b)/max(dot(b,b),1e-6),0.,1.);
  float r=mix(uOA[i].w,uOB[i].w,h);if(i==7||i==8)r+=.013*sin(PI*pow(h,.62));if(i==13||i==14)r+=.006*sin(PI*pow(h,.6));if(i==5||i==6)r+=.007*sin(PI*h);return length(p-a-b*h)-r;}
float sombraCorpo(vec3 p,vec3 l){vec3 o=p-uCentro.xyz;float b=dot(o,l),e=dot(o,o)-b*b;if(e>1.7||b>1.4)return 1.;
  float t=max(.03,-b-1.35),s=1.;for(int i=0;i<12;i++){vec3 q=p+l*t;float d=1e3,h;for(int j=0;j<18;j++)d=min(d,osso(q,j,h));s=min(s,.5+.5*d/(.035*(1.+t)));if(s<0.)break;t+=clamp(d,.05,.4);if(t>-b+1.5)break;}
  s=clamp(s,0.,1.);return s*s*(3.-2.*s);}
`;
export const MAR_F = CAB + FUNDO + OSSATURA + `
uniform float uIni;
in vec3 vP,vN;in vec2 vQ;in vec4 vE;out vec4 cor;
uniform vec3 uAgua,uAmbar,uEspumaCor;uniform vec4 uBate[8];uniform vec4 uSurf;uniform float uVf,uDet,uLeve;uniform vec3 uLuaDir;
vec2 onduleta(vec2 p,float e){ // gradiente da textura de ruido
  float a=1./256.;vec2 u=p*e;float c=texture(uRuido,u).r;
  return vec2(texture(uRuido,u+vec2(a,0)).r-c,texture(uRuido,u+vec2(0,a)).r-c);
}
void main(){
  vec3 V=uCam-vP;float dist=length(V);V/=dist;
  vec3 N=normalize(vN);bool dentro=!gl_FrontFacing;if(dot(N,V)<0.)N=mix(N,reflect(N,V),.0)*sign(dot(N,V));
  float f1=1./(1.+dist*.012),f2=1./(1.+dist*.07),va=clamp(uVf/7.,.25,2.);
  vec2 dv=uDesl; // caminho que o vento ja andou; vento*tempo daria saltos a cada rajada. Os fatores fecham a volta em 1000 m
  vec2 g=onduleta(vQ-dv*.2380952,.021)*.9*f1+onduleta(vQ.yx+dv*.1818182,.055)*.75*f1;if(uLeve<.5)g+=onduleta(vQ-dv*.4,.19)*.5*f2;
  float f3=1./(1.+dist*.22);g+=onduleta(vQ*vec2(.9,.6)-dv*.5,.53)*.42*f2;if(uLeve<.5)g+=onduleta(vQ.yx*vec2(.8,1.)+dv*.6,1.37)*.34*f3;
  if(uDet>.5)g+=onduleta(vQ-dv*.8,3.1)*.30*f3+onduleta(vQ.yx+dv*.9,7.3)*.20*f3*f3;
  g*=va*3.1;if(uChuva>.02)g+=uChuva*f2*onduleta(vQ+floor(uT*11.)*vec2(3.7,9.1),.9)*2.6;
  // agua sugada parede acima: sulcos compridos no sentido da subida
  float par=max(vE.z,vE.y)*f2;vec2 sv=vec2(vQ.x*.16,vP.y*.05+vQ.y*.012-uT*.03);
  g.x+=par*((texture(uRuido,sv+vec2(.004,0.)).r-texture(uRuido,sv).r)*7.+(texture(uRuido,sv*3.1+vec2(.004,0.)).r-texture(uRuido,sv*3.1).r)*3.);
  float bate=0.;if(uSurf.w>.5&&length(vP.xz-uSurf.xz)<7.)for(int i=0;i<8;i++){vec4 k=uBate[i];if(k.w<.02)continue;vec2 o=vQ-k.xy;float r=length(o)+1e-3,an=r-.12-1.15*k.z,f=k.w*exp(-k.z*1.7);
    g+=o/r*sin(an*17.)*exp(-an*an*(26./(1.+3.*k.z)))*f*1.5;bate=max(bate,k.w*exp(-k.z*1.25)*smoothstep(.17+.42*k.z,.02,r+(texture(uRuido,vQ*.9+k.xy).b-.5)*.30));}
  N=normalize(N+vec3(-g.x,0.,-g.y)*(1.-.35*vE.y));
  float nv=clamp(dot(N,V),0.,1.),F=.02+.98*pow(1.-nv,5.);F*=mix(1.,.55,clamp(uVf/12.,0.,1.));
  vec3 R=reflect(-V,N);float baixo=smoothstep(.25,-.35,R.y);R.y=abs(R.y);
  vec3 refl=ceuBase(normalize(R));refl=mix(refl,uAgua*uAmb*1.1,baixo*.7);refl=mix(refl,dot(refl,vec3(.3,.55,.15))*vec3(1.03,1.,.93),.34);
  // agua turva: devolve luz difusa; longe da praia fica mais azul-acinzentada
  float fundo=smoothstep(uIni+130.,uIni-170.,vQ.y); // alem da arrebentacao, onde a areia nao levanta
  vec3 ag=mix(uAgua,uAgua*vec3(.55,.85,1.05)+vec3(.0,.012,.02),fundo);
  float dif=max(dot(N,uSol),0.);
  vec3 c=ag*(uAmb*(.95+.40*N.y)+uSolCor*(dif*.60+.10));
  c*=1.-.40*vE.z;refl*=1.-.45*vE.z;c+=ag*uAmb*.35*vE.z;
  // luz do sol atravessando a crista
  float contra=pow(clamp(dot(-V,normalize(uSol+vec3(0.,.12,0.)))*.5+.5,0.,1.),2.);
  float fino=smoothstep(.45,1.,vE.y),est=texture(uRuido,vec2(vQ.x*.10,vP.y*.035+vQ.y*.01)).r; // estrias da agua subindo a parede
  c+=uAmbar*(vE.y*vE.y*.10+fino*fino*.42)*(.25+1.5*est*est)*(uSolCor*(.05+.70*contra)*step(-.08,uSol.y)+uAmb*.20);c*=1.-.30*vE.y*smoothstep(.62,.35,est);
  c=mix(c,refl,clamp(F,0.,1.));
  // brilho do sol e da lua
  vec3 Hs=normalize(V+uSol);float rug=mix(900.,260.,clamp(uVf/12.,0.,1.))/(1.+dist*.012);
  float seco=(1.-uNuvens*.85)*(1.-.7*vE.z),liso=uLeve>.5?.5:texture(uRuido,vQ*.07-dv*.004).b; // manchas lisas e asperas
  c+=uSolCor*pow(max(dot(N,Hs),0.),rug*mix(.45,1.5,liso))*mix(2.6,1.1,uDet)*seco;
  if(uDet>.5){vec2 fa=(texture(uRuido,vQ*.71-dv*.3).rb-.5)*.30+(texture(uRuido,vQ.yx*2.3+dv*.5).br-.5)*.34*f2; // facetas que piscam
    c+=uSolCor*pow(max(dot(normalize(N+vec3(fa.x,0.,fa.y)*va),Hs),0.),700.)*7.*seco;}
  c+=vec3(.5,.6,.8)*uNoite*(1.-uNuvens)*(pow(max(dot(N,normalize(V+uLuaDir)),0.),160.)*1.3+vE.y*.05*(.4+est));
  if(uNoite>.05&&R.z>0.){float lz=R.x/max(R.z,.05)*7.,lf=abs(fract(lz)-.5);c+=vec3(1.,.66,.30)*uNoite*F*smoothstep(.14,.0,R.y)*smoothstep(.40,.0,lf)*h11(floor(lz)+3.)*.16;} // luzes da orla no mar
  // espuma: cheia na quebra, em renda quando envelhece
  vec4 r2=texture(uRuido,vQ*.17+.3);
  vec2 fq=vec2(vQ.x,vQ.y-vP.y*1.3)+(texture(uRuido,vQ*.031+uT*.0015).rb-.5)*.75+(texture(uRuido,vQ.yx*.13).rb-.5)*.30;
  vec4 e1=texture(uEsp,fq*.125),e2=uLeve>.5?e1:texture(uEsp,mat2(.8,.6,-.6,.8)*fq*.345+.37);
  float zona=smoothstep(uIni+150.,uIni+240.,vQ.y)*.10+smoothstep(-30.,-4.,vQ.y)*.13;
  float mancha=uLeve>.5?e1.a:texture(uEsp,vQ*vec2(.021,.034)+.2).a*.6+e1.a*.4;
  float cobre=max(vE.x,zona)*(.30+1.06*mancha),bo=mix(bolhas(e1),bolhas(e2),.38),lim=1.-cobre*.93;
  float esp=smoothstep(lim-.05,lim+.17,bo*.72+mancha*.28)*(.45+.55*smoothstep(.12,.75,cobre));
  esp=max(esp,smoothstep(.10,.60,vE.w*(.62+.55*bo+.35*(mancha-.5))));
  esp=max(esp,smoothstep(.25,.8,bate*(.55+.9*bo)));
  // cristinhas quebradas pelo vento e, no temporal, riscos de espuma arrastados por ele
  float vf=min(uVf,17.);
  esp=max(esp,smoothstep(.95-.024*vf,1.10-.024*vf,texture(uRuido,vec2(vQ.x*.012,vQ.y*.03)-dv*.005).r)*smoothstep(6.,12.,uVf)*smoothstep(.45,.75,bo)*(1.-.6*smoothstep(-120.,-60.,vQ.y))*.8);
  if(uVf>9.){vec2 w=uEixo,rv=vec2(dot(vQ,vec2(-w.y,w.x))*.95+(texture(uRuido,vQ*.013).r-.5)*.8,dot(vQ,w)*.030-uT*.012);esp=max(esp,smoothstep(.62,.84,texture(uRuido,rv).r*.6+bo*.4)*smoothstep(9.,16.,uVf)*smoothstep(.45,.75,texture(uRuido,vQ*.031+.6).r)*.20);}
  // beira: lamina fina e linha de espuma na areia
  float pf=prof(vQ.y)+vP.y;
  esp=max(esp,smoothstep(.16,.02,pf)*smoothstep(.35,.62,bo));
  // relevo: a espuma velha e um filme fino; a da quebra tem gomos
  vec2 w3=fq-vec2(0.,uT*.5);vec4 r3=texture(uRuido,w3*.11),r4=uLeve>.5?e1:texture(uRuido,w3*.43+.2);float rugo=mix(.35,1.,vE.w);
  vec3 ne=normalize(N+vec3(r3.r-.5+(r4.b-.5)*.8+(e2.g-e1.g)*.35,.25,r3.b-.5+(r4.r-.5)*.8+(e1.b-e2.b)*.3)*2.1*rugo);
  vec3 ambE=mix(vec3(dot(uAmb,vec3(.3,.5,.2))),uAmb,.5);
  vec3 ec=uEspumaCor*(ambE*(.82+.35*ne.y)+uSolCor*(max(dot(ne,uSol),0.)*.72+.07)+uNoite*(1.-uNuvens*.6)*vec3(.045,.055,.075))*(1.-.30*vE.z)*mix(.70+.38*bo,.50+.45*r3.r+.25*r4.b+.22*e1.g,vE.w);
  ec*=vec3(1.03,1.,.95)*(.80+.16*bo-.10*(1.-mancha));c=mix(c,ec,clamp(esp,0.,1.)*.96);
  // sombra do surfista: o proprio corpo tapa o sol
  if(uSurf.w>.5&&uNuvens<.93){vec3 l=normalize(uSol+vec3(0.,.02,0.));float sm=1.;
    if(uLeve>.5){vec3 s=vP-uSurf.xyz;sm=smoothstep(.10,.55,length(s+l*clamp(-dot(s,l),0.,2.2)));}else if(uSol.y>.02)sm=sombraCorpo(vP+vec3(0.,.02,0.),l);
    c*=mix(1.,.40+.60*sm,(1.-uNuvens*.7)*smoothstep(-.02,.08,uSol.y));}
  c=nevoa(c,vP);
  float al=smoothstep(.0,.14,pf+esp*.05);
  cor=vec4(tom(c),al);
}`;

export const CEU_V = `#version 300 es
out vec2 vU;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vU=p;gl_Position=vec4(p*2.-1.,.99999,1.);}`;

export const CEU_F = CAB + `
in vec2 vU;out vec4 cor;uniform mat4 uIVP;uniform vec3 uLuaDir;uniform float uDet,uLeve;
float cum(vec2 p){return texture(uRuido,p).r*.50+texture(uRuido,p*3.).b*.30+texture(uRuido,p*9.).b*.20;}
vec4 banco(vec3 d,float n0,float e0,float alt,float sem){ // cumulos vistos de lado; n0 inteiro para fechar a volta
  float az=atan(d.x,-d.z)/6.2831853,el=asin(clamp(d.y,-1.,1.));if(el<e0-.01||el>e0+alt*1.5)return vec4(0.);
  vec2 k=vec2(n0,n0*.24),p=vec2(az*n0+sem+uT*.00004,(el-e0)*k.y+sem);
  float topo=alt*smoothstep(.36,.70,texture(uRuido,vec2(az*n0*2.+sem*3.,sem)).r),n=cum(p),q=n-.30-(el-e0)/max(topo,.004)*.34;
  float m=smoothstep(.0,.045,q)*smoothstep(e0-.002,e0+.010+.012*n,el);if(m<.004)return vec4(0.);
  float as=atan(uSol.x,-uSol.z)/6.2831853,la=fract(as-az+.5)-.5;vec2 ls=normalize(vec2(la*8.,.35+uSol.y))*.020;
  float n2=cum(p+ls)-.34*ls.y/k.y/max(topo,.004)*.35,luz=clamp(.50+(n-n2)*4.2+(el-e0)/max(topo,.01)*.30,0.,1.);
  vec3 c=mix(vec3(dot(uAmb,vec3(.3,.5,.2))),uAmb,.6)*(.62+.30*luz)+uSolCor*luz*.66;
  float s=max(dot(d,uSol),0.);c+=uSolCor*pow(s,14.)*(1.-smoothstep(.0,.16,q))*.8;
  return vec4(mix(c,mix(uNeblina,ceuBase(vec3(d.x,.02,d.z)),.6),smoothstep(.10,.0,el)*.45),m);}
float nuv(vec2 p){vec2 d=uCeu;float a=texture(uRuido,p*.055+d*.22).r*.62+texture(uRuido,p*.17+d*.4).b*.27;
  a+=(uDet>.5?texture(uRuido,p*.61+d*.7).r:.5)*.13;return a;}
void main(){
  vec4 a=uIVP*vec4(vU*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uCam);
  vec3 c=ceuBase(d);
  float s=dot(d,uSol);c+=uSolCor*smoothstep(.99985,.99996,s)*14.*(1.-uNuvens*.96)*step(-.02,d.y);
  if(uNoite>.01&&d.y>0.){
    vec3 g=floor(d*190.);float e=h21(g.xy+g.z*7.3);vec3 fr=fract(d*190.)-.5;
    c+=uNoite*(1.-uNuvens)*step(.9965,e)*smoothstep(.45,.05,length(fr))*(.4+.6*h11(e*991.))*smoothstep(0.,.15,d.y)*.8;
    float l=dot(d,uLuaDir);c+=uNoite*(1.-uNuvens*.9)*(vec3(.9,.92,.85)*smoothstep(.99955,.9997,l)*1.4+vec3(.10,.13,.18)*pow(max(l,0.),90.));
  }
  if(d.y>.0&&uNuvens<.9){float f=(1.-smoothstep(.55,.9,uNuvens))*.95;
    vec4 b1=banco(d,5.,.022,.085,.13);c=mix(c,b1.rgb,b1.a*f*.85);if(uLeve<.5){vec4 b2=banco(d,3.,.050,.15,.61);c=mix(c,b2.rgb,b2.a*f);}}
  if(d.y>.004){ // duas camadas: cumulos baixos e veu alto
    vec2 p=d.xz/(d.y+.075);float alto=texture(uRuido,(d.xz/(d.y+.2))*vec2(.05,.16)+uT*.00006).r;
    float veu=smoothstep(.5,.85,alto)*.32*(1.-uNuvens);c=mix(c,uAmb*.9+uSolCor*.35,veu*smoothstep(0.,.2,d.y));
    float lim=mix(.77,.20,uNuvens),n=nuv(p),m=smoothstep(lim,lim+.13,n);
    if(m>.001){
      vec2 ls=normalize(uSol.xz+1e-4)*.55;float n2=nuv(p+ls),dens=clamp((n-lim)*3.4,0.,1.);
      float luz=clamp(.62+(n-n2)*3.6-dens*.42,0.,1.);
      vec3 som=mix(uAmb*.62,uAmb*.50,uEscuro),cl=som+uSolCor*luz*mix(.95,.12,uNuvens)*(1.-uEscuro)+uAmb*.35*(1.-uEscuro);
      cl+=uSolCor*pow(max(s,0.),18.)*(1.-dens)*.9*(1.-uNuvens*.8);cl+=uClarao*vec3(.8,.85,1.)*(.4+n);
      c=mix(c,cl,m*smoothstep(.0,.09,d.y)*.97);
    }
  }
  c=mix(c,mix(uNeblina,ceuBase(vec3(d.x,.02,d.z)),.6),smoothstep(mix(.035,.16,uChuva),.0,abs(d.y)));
  cor=vec4(tom(c),1.);
}`;

export const COISA_V = CAB + `
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;
uniform mat4 uM;out vec3 vP,vN,vL;out vec4 vC;
void main(){vec4 p=uM*vec4(aP,1.);vP=p.xyz;vL=aP;mat3 m=mat3(uM);vN=m*(aN/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));vC=aC;gl_Position=uVP*p;}`;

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
    float lado=abs(N.x)>abs(N.z)?vP.z:vP.x;vec2 u=vec2(lado,vP.y);
    float r=texture(uRuido,u*vec2(.090,.021)).r,q=texture(uRuido,vP.xz*.05+vP.y*.09).b,f=texture(uRuido,u*vec2(.31,.13)).b,fina=texture(uRuido,u*vec2(.95,.10)+.4).b;
    b*=.58+.55*r+.30*f+.18*fina;b*=1.-.55*smoothstep(.60,.72,fina)*smoothstep(.35,.6,r); // fendas entre as colunas
    b=mix(b,b*vec3(.62,.58,.50),smoothstep(.55,.75,texture(uRuido,u*vec2(.05,.008)+.7).r)*.6); // escorridos escuros
    float base=smoothstep(5.5,2.5,vP.y+(q-.5)*5.)*smoothstep(.38,.56,texture(uRuido,vP.xz*.013+.2).r+.10);
    b=mix(b,vec3(.33,.155,.105)*(.55+.55*f+.3*r),base*.85);
    b=mix(b,vec3(.085,.135,.035)*(.55+.9*q),smoothstep(.40,.66,N.y+(q-.5)*.6+(r-.5)*.35)*smoothstep(3.5,7.,vP.y));
    b*=mix(.42,1.,smoothstep(.5,2.0,vP.y));
  }else if(t>2.5&&t<3.5){
    float r=texture(uRuido,vP.xz*.05).r,q=texture(uRuido,vP.xz*.9).b;b*=.86+.2*r+.12*q;
    float mo=max(smoothstep(1.15,.25,vP.y+r*.3),uMolhado*.75);b*=mix(1.,.55,mo);
    vec3 V=normalize(uCam-vP),R=reflect(-V,vec3(0.,1.,0.));
    b=mix(b,b,1.);luzNoite+=ceuBase(R)*mo*pow(1.-max(V.y,0.),4.)*.5;
  }else if(t>3.5&&t<4.5){b*=.45+.45*texture(uRuido,vP.xz*.23+vP.y*.2).r+.6*texture(uRuido,vP.xz*.017).r;}
  else if(t>4.5)luzNoite=vC.rgb*uNoite*4.;
  float w=max(dot(N,uSol),0.);
  vec3 am=mix(vec3(dot(uAmb,vec3(.3,.5,.2)))*vec3(1.04,1.,.92),uAmb,.45);
  vec3 c=b*(am*(.66+.34*N.y)+uSolCor*(w*.95+.09*(1.-abs(N.y)))); // a areia clara devolve luz para a pedra
  c+=t>2.5&&t<3.5?luzNoite:luzNoite*max(uNoite,uEscuro*.5);
  cor=vec4(tom(nevoa(c,vP)),1.);
}`;

// Corpo em malha. vR e o ponto no corpo em descanso, e e nele que a roupa e o rosto sao pintados
export const CORPO_V = CAB + `
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in uvec4 aO;layout(location=3)in vec4 aW;layout(location=4)in vec4 aT;
uniform vec4 uOs[69];uniform float uFio,uCamadas,uGola;out vec3 vP,vN,vR;out vec4 vT;out float vK;
void main(){vec4 a=vec4(0.),b=a,c=a;for(int i=0;i<4;i++){int k=int(aO[i])*3;a+=uOs[k]*aW[i];b+=uOs[k+1]*aW[i];c+=uOs[k+2]*aW[i];}
  vR=aP*2.;vT=vec4(aT.x,aT.y*3.,aT.z*3.,aT.w);vK=uCamadas>0.?(float(gl_InstanceID)+.5)/uCamadas:0.;
  float veste=smoothstep(.70,.66,vT.y)*smoothstep(.90,.87,vT.z)*smoothstep(uGola+.012,uGola,vR.y);
  vec3 q=vR+aN*(veste*.0035+vK*uFio)+vec3(0.,-.35,-.55)*vK*vK*uFio;vec4 h=vec4(q,1.);
  vP=vec3(dot(a,h),dot(b,h),dot(c,h));vN=vec3(dot(a.xyz,aN),dot(b.xyz,aN),dot(c.xyz,aN));gl_Position=uVP*vec4(vP,1.);}`;
export const CORPO_F = CAB + OSSATURA + `
in vec3 vP,vN,vR;in vec4 vT;in float vK;out vec4 cor;uniform float uLeve,uCamadas,uGola;uniform vec3 uOlhoM;uniform vec4 uOlhoR; // meio dos olhos; olho direito e raio
float linhaCabelo(vec3 q){ // >0 onde nasce cabelo; q parte do meio dos olhos, x sem lado
  float frente=q.y-.066+.010*smoothstep(.02,.055,q.x),lado=max(-q.z-.052-.25*max(.03-q.y,0.),frente);
  return min(lado,q.y+.070+.35*max(q.z+.12,0.))-.03*smoothstep(.008,.0,length((q.yz-vec2(-.012,-.088))*vec2(.55,1.))-.021)*step(.070,q.x);}
void main(){
  vec3 N=normalize(vN),V=normalize(uCam-vP),l=uSol,q=vR-uOlhoM;float lx=q.x;q.x=abs(q.x);
  vec3 pele=vec3(.43,.225,.135),b=pele;float br=.35,duro=38.,sang=1.,ao=vT.x;
  float gr=texture(uRuido,vR.xy*2.3+vR.z).r,fi=texture(uRuido,vec2(lx*7.+q.z*5.,q.y*1.3+q.z*2.)).b;
  if(vK>0.){ // fios: cada camada corta mais
    float m=linhaCabelo(q)+(gr-.5)*.012;vec3 d=normalize(q+vec3(0.,-.02,.09));vec2 g=vec2(atan(lx,-d.z+1.2)*46.,d.y*17.+d.z*15.);g.x+=sin(g.y*.7)*.8;
    float f=texture(uRuido,g*.105).b*.6+texture(uRuido,g*vec2(.33,.09)).b*.4;if(m<.0||f*smoothstep(.0,.016,m)<.18+vK*.34)discard;
    b=mix(vec3(.012,.007,.004),vec3(.085,.047,.024),vK*.7+f*.3);br=.5;duro=16.;sang=0.;ao=mix(.35,1.,vK);
  }else if(vT.w>.5){ // olho
    vec3 c=uOlhoR.xyz;c.x*=sign(lx*uOlhoR.x);vec3 d=normalize(vR-c);float r=length(d.xy-vec2(0.,-.03))+step(d.z,0.);
    b=mix(vec3(.60,.56,.52),mix(vec3(.13,.065,.028),vec3(.035,.016,.008),smoothstep(.34,.47,r)+.4*gr),smoothstep(.50,.46,r));b=mix(b,vec3(.004),smoothstep(.20,.17,r));
    b*=mix(.35,1.,smoothstep(.62,.15,d.y))*mix(.6,1.,smoothstep(.95,.5,abs(d.x)));br=2.2;duro=260.;sang=0.;ao=1.;
  }else{
    bool roupa=vT.y<.68&&vT.z<.88&&vR.y<uGola;
    if(roupa){b=vec3(.014,.016,.020);br=.9;duro=22.;sang=0.;
      float fx=max(smoothstep(.625,.635,vT.y),smoothstep(.835,.842,vT.z));b=mix(b,vec3(.34,.022,.016),fx);
      float pan=smoothstep(.004,.0,abs(vR.y-uGola+.155+.10*q.x*q.x*8.))*step(vT.y,.02);b=mix(b,vec3(.30,.020,.016),pan*step(vR.z,.3));b*=mix(.75,1.15,gr);
      ao=mix(1.,ao,.5);
    }else{
      float fr=smoothstep(-.045,-.02,q.z)*step(uGola,vR.y),cara=fr;
      b*=.90+.20*gr;b=mix(b,b*vec3(1.10,.80,.74),cara*(exp(-dot(q.xy-vec2(.036,-.040),q.xy-vec2(.036,-.040))/.00045)*.7+exp(-dot(q.xy-vec2(0.,-.034),q.xy-vec2(0.,-.034))/.00016)*.5));
      float barba=cara*smoothstep(-.050,-.066,q.y)*smoothstep(-.125,-.10,q.y);b=mix(b,b*vec3(.74,.76,.80),barba*(.45+.5*gr));
      float ys=q.y-.0205-.10*(q.x-.022)+1.9*(q.x-.034)*(q.x-.034),sob=cara*smoothstep(.0050,.0012,abs(ys)+.0016*smoothstep(.030,.055,q.x))*smoothstep(.010,.019,q.x)*smoothstep(.058,.040,q.x);b=mix(b,vec3(.036,.021,.013),sob*(.55+.45*fi));
      float by=q.y+.0690-4.5*q.x*q.x,labio=cara*smoothstep(.0265,.0215,q.x+abs(by)*.6)*smoothstep(.0105,.0070,abs(by+.0012));b=mix(b,vec3(.33,.120,.090)*(.85+.25*gr),labio*.65);
      b*=1.-.80*cara*smoothstep(.0250,.0205,q.x)*smoothstep(.0022,.0008,abs(by));
      vec2 e=q.xy-vec2(abs(uOlhoR.x),0.);float pal=length(e*vec2(1.,1.75));b*=1.-.55*cara*smoothstep(.0215,.0150,pal);
      float cab=smoothstep(-.003,.007,linhaCabelo(q)+(gr-.5)*.012)*step(uGola+.03,vR.y);b=mix(b,vec3(.020,.012,.008),cab*.92);
      b=mix(b,b*vec3(1.05,.86,.82),smoothstep(2.05,2.6,max(vT.y,vT.z))*.6);
    }
    float gola=smoothstep(.0,.0015,abs(vR.y-uGola)-.0035);if(vT.y<.05)b=mix(vec3(.010,.011,.014),b,gola);
    b*=mix(.55,1.,ao);
  }
  float nl=dot(N,l),w=max(nl,0.),so=1.;
  if(w>0.&&uLeve<.5){float tt=.07;for(int i=0;i<9;i++){float d=1e3,h2;vec3 p=vP+N*.02+l*tt;for(int j=min(int(uT),0);j<17;j++)d=min(d,osso(p,j,h2));d+=.018;so=min(so,d/(tt*.14+.006));if(so<.02)break;tt+=clamp(d,.02,.16);}so=clamp(so,0.,1.);}
  vec3 am=mix(vec3(dot(uAmb,vec3(.3,.5,.2)))*vec3(1.05,1.,.92),uAmb,.4);
  vec3 c=b*((am*(.80+.30*N.y)+uSolCor*uSol.y*.16*(.6-.4*N.y))*ao+uSolCor*w*so*.95+uSolCor*sang*so*vec3(.050,.016,.009)*smoothstep(-.30,.10,nl)*smoothstep(.50,.05,nl));
  vec3 H=normalize(V+l);float fr=pow(1.-max(dot(N,V),0.),5.),es=pow(max(dot(N,H),0.),duro)*(duro+8.)/46.;
  c+=uSolCor*so*step(0.,nl)*es*.07*br+ceuBase(reflect(-V,N))*(.02+.22*fr)*br*ao;
  cor=vec4(tom(nevoa(c,vP)),1.);
}`;

export const PART_V = CAB + `
layout(location=0)in vec4 aP;layout(location=1)in vec4 aI;uniform float uAlt;out float vA;out vec3 vP;out float vS,vG;
void main(){vP=aP.xyz;vA=aI.x;vS=aI.y;vG=aI.z;gl_Position=uVP*vec4(aP.xyz,1.);vA*=smoothstep(.7,3.2,gl_Position.w);gl_PointSize=clamp(aP.w*uAlt/max(gl_Position.w,.1),1.,uAlt*.25);}`;
export const PART_F = CAB + `
in float vA;in vec3 vP;in float vS,vG;out vec4 cor;uniform vec3 uEspumaCor;
void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);
  float n=texture(uRuido,gl_PointCoord*.22+vS).r;float n1=texture(uRuido,gl_PointCoord*.6+vS*3.).b,a=vA*mix(smoothstep(1.,.15,r+(n-.5)*.8+(n1-.5)*.7)*(1.-smoothstep(.62,1.,r)),1.-smoothstep(.45,1.,r),vG);if(a<.01)discard;
  vec3 c=uEspumaCor*(mix(vec3(dot(uAmb,vec3(.3,.5,.2))),uAmb,.5)+uSolCor*(.62*(.6+.4*n)+.5*pow(max(dot(normalize(vP-uCam),uSol),0.),8.)));cor=vec4(tom(nevoa(c,vP)),a);}`;

export const CHUVA_V = CAB + `
out float vA;void main(){
  int i=gl_VertexID/2;float f=float(gl_VertexID&1),k=float(i);vec3 h=vec3(h11(k+.1),h11(k+7.7),h11(k+3.3));
  vec3 cx=vec3(26.,16.,26.);vec3 v=vec3(uVento.x*.55,-9.5-3.*h.y,uVento.y*.55);
  vec3 p=mod(h*cx+vec3(uDesl.x*.55,v.y*uT,uDesl.y*.55)-uCam,cx)-cx*.5+uCam;p-=v*.042*f;
  vA=.30*step(h11(k*1.7),uChuva)*smoothstep(13.,5.,length(p-uCam));gl_Position=uVP*vec4(p,1.);
}`;
export const CHUVA_F = CAB + `in float vA;out vec4 cor;void main(){if(vA<.01)discard;cor=vec4(tom(uAmb*1.2+.03),vA);}`;

export const FITA_V = CAB + `
layout(location=0)in vec4 aP;layout(location=1)in vec4 aI;out vec3 vP;out vec4 vI;
void main(){vP=aP.xyz;vI=aI;gl_Position=uVP*vec4(aP.xyz,1.);gl_Position.z-=.0006*gl_Position.w;}`;
export const FITA_F = CAB + `
in vec3 vP;in vec4 vI;out vec4 cor;uniform vec3 uEspumaCor;
void main(){float l=abs(vI.x),k=vI.y;vec4 e=texture(uEsp,vI.zw*.21);float bo=bolhas(e)*.75+e.a*.25;
  float cobre=k*(.95*smoothstep(.75,.0,l)+.75*smoothstep(.45,.80,l)*smoothstep(1.,.86,l)),lim=1.-cobre;
  float a=smoothstep(lim-.08,lim+.18,bo)*smoothstep(.02,.25,k)*(1.-smoothstep(.9,1.,l));if(a<.01)discard;
  cor=vec4(tom(nevoa(uEspumaCor*(mix(vec3(dot(uAmb,vec3(.3,.5,.2))),uAmb,.5)+uSolCor*.5)*(.75+.35*bo),vP)),a*.92);}`;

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

// ---------- pessoas da praia: mesma malha do surfista, poses prontas em textura ----------
export const GENTE_V = CAB + `
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in uvec4 aO;layout(location=3)in vec4 aW;layout(location=4)in vec4 aT;
layout(location=5)in vec4 i0;layout(location=6)in vec4 i1;layout(location=7)in vec4 i2;layout(location=8)in vec4 i3; // lugar e rumo; quadros e tamanho; pele, cabelo, roupa, sorte; cor
uniform highp sampler2D uPoses;uniform vec4 uCorpo,uOlhoR;uniform vec3 uOlhoM;out vec3 vP,vN,vR;out vec4 vT;flat out vec4 vI;flat out vec3 vC;
vec4 osso(int k,int l){return mix(texelFetch(uPoses,ivec2(k,int(i1.x)),0),texelFetch(uPoses,ivec2(k,int(i1.y)),0),i1.z);}
void main(){vec4 a=vec4(0.),b=a,c=a;for(int i=0;i<4;i++){if(aW[i]<.02)continue;int k=int(aO[i])*3;a+=osso(k,0)*aW[i];b+=osso(k+1,0)*aW[i];c+=osso(k+2,0)*aW[i];}
  vR=aP*2.;vT=vec4(aT.x,aT.y*3.,aT.z*3.,aT.w);vI=i2;vC=i3.rgb;vec3 q=(vR-uOlhoM)*(.0297/abs(uOlhoR.x));
  float topo=smoothstep(.030,.075,q.y)+smoothstep(-.03,-.07,q.z)*smoothstep(-.09,-.04,q.y),comp=i2.z>.5&&i2.z<1.5||i2.z>4.5||i2.z>2.5&&i2.y>.6?1.:0.;topo=clamp(topo,0.,1.)*step(-.10,q.y)*(1.-step(.5,vT.w));
  vec3 e=vR+aN*(topo*mix(.012,.026,comp)+(q.y>-.16?0.:i2.z>4.5?.003:i2.z>.5&&i2.z<1.5||i2.z>3.5?.006:vT.z<.02&&vR.y>uCorpo.z?(i2.z<.5?0.:.014*step(vT.y,.6)):.020*smoothstep(uCorpo.z+.05,uCorpo.w,vR.y)*step(vT.y,.02)));e.y-=comp*smoothstep(-.02,-.085,q.y)*smoothstep(-.06,-.09,q.z)*step(-.10,q.y)*.05;
  vec4 h=vec4(e,1.);vec3 p=vec3(dot(a,h),dot(b,h),dot(c,h))*i1.w,n=vec3(dot(a.xyz,aN),dot(b.xyz,aN),dot(c.xyz,aN));float s=sin(i0.w),k=cos(i0.w);
  vP=vec3(p.x*k+p.z*s,p.y,-p.x*s+p.z*k)+i0.xyz;vN=vec3(n.x*k+n.z*s,n.y,-n.x*s+n.z*k);gl_Position=uVP*vec4(vP,1.);}`;
export const GENTE_F = CAB + `
in vec3 vP,vN,vR;in vec4 vT;flat in vec4 vI;flat in vec3 vC;out vec4 cor;uniform vec4 uCorpo,uOlhoR;uniform vec3 uOlhoM; // uCorpo: gola, busto, cintura, quadril
void main(){
  vec3 N=normalize(vN),V=normalize(uCam-vP),b=vec3(.43,.225,.135)*vI.x,q=(vR-uOlhoM)*(.0297/abs(uOlhoR.x));q.x=abs(q.x);float br=.35,duro=30.,tp=vI.z,y=vR.y,pano=0.;
  if(vT.w>.5){float r=length(vR.xy-vec2(sign(vR.x)*abs(uOlhoR.x),uOlhoR.y))/uOlhoR.w;b=mix(vec3(.55,.52,.48),vec3(.03,.016,.01),smoothstep(.52,.44,r));}
  else{
    float bermuda=step(vT.y,.02)*step(y,uCorpo.z+.03)*step(vT.z,.62+.25*vI.w),veste=0.;vec3 c=vC;
    if(tp<.5)veste=bermuda;
    else if(tp<1.5)veste=step(vT.y,.10)*step(vT.z,.13-.25*abs(vR.x)*0.)*step(y,uCorpo.y+.035+.16*smoothstep(.055,.085,abs(vR.x))*step(abs(vR.x),.115));
    else if(tp>4.5){ // biquini
      float lado=smoothstep(.09,-.03,vR.z),x=abs(vR.x),cima=step(vT.y,.16)*step(abs(y-uCorpo.y+.012+.012*lado),mix(.058,.017,lado)),alca=step(abs(x-.075+.10*max(y-uCorpo.y-.05,0.)),.007)*step(uCorpo.y,y)*step(y,uCorpo.x)*step(vT.y,.35);
      veste=max(max(cima,alca),step(vT.y,.02)*step(vT.z,.13)*step(y,uCorpo.w+.050));}
    else if(tp<3.5){float cam=step(vT.y,.55)*step(y,uCorpo.x-.01)*step(uCorpo.z-.06,y);veste=max(cam,bermuda);if(cam<.5||y<uCorpo.z-.02&&tp<2.5)c=c.brg*.6+.02;}
    else{veste=step(vT.y,1.93)*step(vT.z,1.88)*step(y,uCorpo.x+.01);}
    if(vT.y<.02&&tp<3.5&&tp>.5&&tp<1.5)c*=1.+.0*y;
    float cab=step(.0,q.y-.060)+step(q.z,-.052)*step(-.085,q.y);
    if(q.y<-.13){if(veste>.5){b=c*(.9+.2*texture(uRuido,vR.xy*1.7+vI.w).r);br=.2;duro=12.;pano=1.;}}
    else{float fr=smoothstep(-.045,-.02,q.z);b=mix(b,vec3(.035,.020,.012),fr*.75*smoothstep(.0045,.0015,abs(q.y-.0225+.08*max(q.x-.034,0.)))*step(.014,q.x)*step(q.x,.052));b=mix(b,vec3(.30,.09,.07),fr*.6*smoothstep(.024,.020,q.x)*smoothstep(.008,.005,abs(q.y+.069)));b*=1.-.35*fr*smoothstep(.022,.014,length((q.xy-vec2(.0297,0.))*vec2(1.,1.6)));
      if(cab>.5){b=vI.y<.45?vec3(.014,.009,.006):vI.y<.80?vec3(.055,.028,.014):vI.y<.92?vec3(.24,.14,.055):vec3(.20,.19,.18);b*=.7+.6*texture(uRuido,vec2(vR.x*6.,vR.y*2.+vR.z*3.)).b;br=.6;duro=14.;}}
    b*=mix(pano>.5?.93:.55,1.,vT.x);
  }
  float nl=dot(N,uSol),w=max(nl,0.);vec3 am=mix(vec3(dot(uAmb,vec3(.3,.5,.2)))*vec3(1.05,1.,.92),uAmb,.4);
  vec3 c=b*((am*(.80+.30*N.y)+uSolCor*uSol.y*.16*(.6-.4*N.y))*mix(vT.x,1.,pano*.8)+uSolCor*w*.92);
  c+=uSolCor*step(0.,nl)*pow(max(dot(N,normalize(V+uSol)),0.),duro)*(duro+8.)/46.*.05*br+ceuBase(reflect(-V,N))*(.02+.16*pow(1.-max(dot(N,V),0.),5.))*br;
  cor=vec4(tom(nevoa(c,vP)),1.);}`;
export const SOMBRA_V = CAB + `
layout(location=0)in vec4 aI;layout(location=1)in float aB;uniform vec2 uRumoS;out vec2 vU;
void main(){vU=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:-1.);vec2 d=uRumoS*vU.x*aI.w+vec2(-uRumoS.y,uRumoS.x)*vU.y*aB;gl_Position=uVP*vec4(aI.x+d.x,aI.y+d.y*.028+.02,aI.z+d.y,1.);gl_Position.z-=.0004*gl_Position.w;}`;
export const SOMBRA_F = CAB + `in vec2 vU;out vec4 cor;uniform float uForca;void main(){float r=length(vU);cor=vec4(.03,.03,.045,uForca*smoothstep(1.,.45,r));}`;
