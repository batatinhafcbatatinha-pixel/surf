// GLSL do jogo. O bloco ONDA repete src/onda.js; testes/paridade.html confere os dois.
import { MAX_ONDAS } from './onda.js';

const CAB = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform mat4 uVP; uniform vec3 uCam; uniform float uT;
uniform vec3 uSol, uSolCor, uZenite, uHoriz, uAmb, uNeblina;
uniform float uNuvens, uEscuro, uClarao, uChuva, uNoite, uNebD;
uniform vec2 uVento; uniform sampler2D uRuido, uEsp;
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
  y+=c.branco*(texture(uRuido,vec2(x*.09,q*.09-uT*.35)).r-.35)*.75*smoothstep(.0,.6,y+.25)/(1.+length(c.p-uCam)*.03)*mix(1.,.12,uSurf.w*smoothstep(3.2,.9,length(c.p.xz-uSurf.xz))); // espuma tem volume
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

// ---------- corpo: distancia ate a pele, com as partes fundidas ----------
const OSSATURA = `
uniform vec4 uOA[18],uOB[18];uniform vec4 uCentro;
float funde(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float osso(vec3 p,int i,out float h){vec3 a=uOA[i].xyz,b=uOB[i].xyz-a;h=clamp(dot(p-a,b)/max(dot(b,b),1e-6),0.,1.);
  float r=mix(uOA[i].w,uOB[i].w,h);if(i==7||i==8)r+=.013*sin(PI*pow(h,.62));if(i==13||i==14)r+=.006*sin(PI*pow(h,.6));if(i==5||i==6)r+=.007*sin(PI*h);return length(p-a-b*h)-r;}
float corpo(vec3 p){float d=1e3,h;for(int i=0;i<17;i++)d=funde(d,osso(p,i,h),i<3?.085:i<5?.03:i<9?.045:.035);return d;}
float sombraCorpo(vec3 p,vec3 l){vec3 o=p-uCentro.xyz;float b=dot(o,l),e=dot(o,o)-b*b;if(e>1.7||b>1.4)return 1.;
  float t=max(.03,-b-1.35),s=1.;for(int i=0;i<12;i++){vec3 q=p+l*t;float d=1e3,h;for(int j=0;j<18;j++)d=min(d,osso(q,j,h));s=min(s,.5+.5*d/(.035*(1.+t)));if(s<0.)break;t+=clamp(d,.05,.4);if(t>-b+1.5)break;}
  s=clamp(s,0.,1.);return s*s*(3.-2.*s);}
`;
export const MAR_F = CAB + FUNDO + OSSATURA + `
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
  if(uDet>.5)g+=onduleta(vQ-dv*.8,3.1)*.30*f3+onduleta(vQ.yx+dv*.9,7.3)*.20*f3*f3;
  g*=va*3.1;if(uChuva>.02)g+=uChuva*f2*onduleta(vQ+floor(uT*11.)*vec2(3.7,9.1),.9)*2.6;
  // agua sugada parede acima: sulcos compridos no sentido da subida
  float par=max(vE.z,vE.y)*f2;vec2 sv=vec2(vQ.x*.16,vP.y*.05+vQ.y*.012-uT*.03);
  g.x+=par*((texture(uRuido,sv+vec2(.004,0.)).r-texture(uRuido,sv).r)*7.+(texture(uRuido,sv*3.1+vec2(.004,0.)).r-texture(uRuido,sv*3.1).r)*3.);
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
  float seco=(1.-uNuvens*.85)*(1.-.7*vE.z),liso=uLeve>.5?.5:texture(uRuido,vQ*.07-dv*.05).b; // manchas lisas e asperas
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
  // cristinhas quebradas pelo vento e, no temporal, riscos de espuma arrastados por ele
  float vf=min(uVf,17.);
  esp=max(esp,smoothstep(.95-.024*vf,1.10-.024*vf,texture(uRuido,vec2(vQ.x*.012,vQ.y*.03)-dv*.012).r)*smoothstep(6.,12.,uVf)*smoothstep(.45,.75,bo)*(1.-.6*smoothstep(-120.,-60.,vQ.y))*.8);
  if(uVf>9.){vec2 w=normalize(uVento+1e-4),rv=vec2(dot(vQ,vec2(-w.y,w.x))*.95+(texture(uRuido,vQ*.013).r-.5)*.8,dot(vQ,w)*.030-uT*.012);esp=max(esp,smoothstep(.62,.84,texture(uRuido,rv).r*.6+bo*.4)*smoothstep(9.,16.,uVf)*smoothstep(.45,.75,texture(uRuido,vQ*.031+.6).r)*.20);}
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

export const CORPO_V = CAB + `
uniform vec4 uCentro;out vec3 vP;void main(){vec3 d=uCentro.xyz-uCam;float l=length(d);d/=l;vec3 r=normalize(cross(d,vec3(0.,1.,0.))),u=cross(r,d);
  vec2 q=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:-1.);float n=max(l-uCentro.w,.3);
  vP=uCam+d*n+(r*q.x+u*q.y)*uCentro.w*1.12*n/l*(l/max(n,.01)>3.?2.:1.12);gl_Position=uVP*vec4(vP,1.);}`;
export const CORPO_F = CAB + OSSATURA + `
in vec3 vP;out vec4 cor;uniform vec3 uOlha,uTopo;uniform float uPix,uLeve,uMolhado;
vec3 nor(vec3 p){vec2 e=vec2(.0022,-.0022);return normalize(e.xyy*corpo(p+e.xyy)+e.yyx*corpo(p+e.yyx)+e.yxy*corpo(p+e.yxy)+e.xxx*corpo(p+e.xxx));}
void main(){
  vec3 rd=normalize(vP-uCam),o=uCam-uCentro.xyz;float b=dot(o,rd),c=dot(o,o)-uCentro.w*uCentro.w,D=b*b-c;if(D<0.)discard;D=sqrt(D);
  float t=max(-b-D,.05),fim=-b+D,mn=1e3,tm=t;int N=uLeve>.5?26:48;
  for(int i=0;i<N;i++){float d=corpo(uCam+rd*t),w=t*uPix;if(d/w<mn){mn=d/w;tm=t;}if(d<w*.35)break;t+=d*.92;if(t>fim)break;}
  float a=clamp(1.-mn*.8+.28,0.,1.);if(a<.02)discard;
  vec3 p=uCam+rd*tm,N0=nor(p);if(dot(N0,rd)>0.)N0=normalize(N0-rd*dot(N0,rd)*1.02);
  float m=1e3,hh=0.,h;int id=0;for(int i=0;i<17;i++){float d=osso(p,i,h);if(d<m){m=d;id=i;hh=h;}}
  // short john preto de manga curta: pele nos antebracos, pernas do joelho para baixo e cabeca
  vec3 pele=vec3(.40,.205,.120),neo=vec3(.016,.018,.022),b0=pele;float brilho=.25;
  bool roupa=id<3||(id==3&&hh<.30)||((id==5||id==6)&&hh<.80)||((id==11||id==12)&&hh<.72);
  if(roupa){b0=neo;brilho=1.;if((id==11||id==12)&&hh>.63||(id==5||id==6)&&hh>.73)b0=vec3(.30,.02,.016);if(id==2)b0=mix(neo,vec3(.05,.052,.06),.6);}
  if(id==4){vec3 q=p-mix(uOA[4].xyz,uOB[4].xyz,.55);float f=dot(q,uOlha),v=dot(q,uTopo),n=texture(uRuido,q.xy*3.+q.zz).r;
    float cab=smoothstep(.052,.030,f-v*.35+(n-.5)*.03)*smoothstep(-.075,-.045,v+(n-.5)*.02);b0=mix(b0,vec3(.030,.019,.012)*(.6+n),cab);brilho=mix(.25,.6,cab);
    vec3 lado=normalize(cross(uOlha,uTopo));vec2 ol=vec2(abs(dot(q,lado))-.030,v-.006);b0=mix(b0,b0*.25,(1.-cab)*smoothstep(.013,.006,length(ol*vec2(.8,1.3)))*step(.03,f));}
  vec3 l=uSol;float w=max(dot(N0,l),0.),so=1.;if(w>0.&&uLeve<.5){float tt=.05;for(int i=0;i<10;i++){float d=corpo(p+l*tt);so=min(so,d/(tt*.16+.004));if(so<.02)break;tt+=clamp(d,.02,.16);}so=clamp(so,0.,1.);}
  float ao=clamp(corpo(p+N0*.07)/.07,0.,1.)*.55+.45;
  vec3 c0=b0*(uAmb*(.60+.40*N0.y)*ao+uSolCor*w*so*.95+uSolCor*(roupa?0.:.05)*smoothstep(-.4,.3,dot(N0,l))*vec3(1.,.45,.3));
  vec3 V=-rd,H=normalize(V+l);float fr=pow(1.-max(dot(N0,V),0.),5.);
  c0+=uSolCor*so*pow(max(dot(N0,H),0.),42.)*.09*brilho+ceuBase(reflect(rd,N0))*(.02+.25*fr)*brilho*ao;
  c0=nevoa(c0,p);vec4 cp=uVP*vec4(p,1.);gl_FragDepth=cp.z/cp.w*.5+.5;cor=vec4(tom(c0),a);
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
  vec3 p=mod(h*cx+v*uT-uCam,cx)-cx*.5+uCam;p-=v*.042*f;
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
