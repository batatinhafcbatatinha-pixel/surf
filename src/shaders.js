// GLSL do jogo. O bloco ONDA repete src/onda.js; testes/paridade.html confere os dois.
import { MAX_ONDAS } from './onda.js';
import { MAX_ESPR } from './beira.js';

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
  float y=max(d.y,0.),s=max(dot(d,uSol),0.),limpo=1.-uNuvens*.75; vec3 c=mix(uHoriz,uZenite*mix(vec3(1.),vec3(.80,.90,1.08),limpo*smoothstep(.1,.7,y)),1.-exp(-y*3.6)); // zenite mais fundo no ceu limpo
  c+=uSolCor*exp(-y*14.)*(.05+.10*pow(s,3.))*limpo; // bruma quente rente ao horizonte, mais forte do lado do sol
  c+=uSolCor*(pow(s,6.)*.10+pow(s,48.)*.22)*limpo;
  return c+uClarao*vec3(.55,.6,.75);
}
vec3 nevoa(vec3 c,vec3 p){
  float d=length(p-uCam); vec3 v=(p-uCam)/max(d,.01);
  return mix(c,mix(uNeblina,ceuBase(vec3(v.x,.02,v.z)),.6),1.-exp(-d*uNebD));
}
`;

const FUNDO = `
uniform float uA,uNivel; uniform vec3 uBancos[2];
float prof(float z){float d=max(0.,-z),h=uA*pow(d+1e-6,.6666667);
  for(int i=0;i<2;i++){float k=(d-uBancos[i].x)/uBancos[i].z;h-=uBancos[i].y*exp(-k*k);}return max(h,.02);}`;

// Espraiado (src/beira.js anota as ondas que chegam). Cada lingua sobe a areia freando (gravidade e atrito) e escorre de volta
// mais devagar; a frente tem lobulos arredondados com pontas entre eles. Usado pela malha, pela agua e pela areia molhada.
const ESPRAIA = `
uniform vec4 uEspr[${MAX_ESPR}];uniform float uL0; // linguas: (idade s, velocidade m/s, -, semente); uL0: onde a agua parada encontra a areia
float areiaY(float q){return q<0.?max(-3.,q*.03):q*.028;} // o mesmo perfil de soloDe (mundo.js)
float forca(vec4 e,float x){return e.y*(.70+.6*texture(uRuido,vec2(x*.0071+e.w,e.w*.61)).r)*(1.+.12*sin(x*.2244+e.w*6.2832));} // a crista nao chega igual: cuspides de ~28 m
float lingua(vec4 e,float x,out float v){float U=forca(e,x),tm=U/.62,t=e.x;if(t<tm){v=U-.62*t;return U*t-.31*t*t;}float s=t-tm;v=-.40*s;return U*U/1.24-.20*s*s;}
float recorte(vec4 e,float x,float X){float r=texture(uRuido,vec2(x*.052+e.w*3.1,e.w*1.9+uT*.003)).r*.7+texture(uRuido,vec2(x*.19+e.w*5.3,e.w+uT*.008)).b*.3;
  return (.22+.07*clamp(X,0.,12.))*(abs(2.*r-1.)*2.-.6);} // abs: lobulo redondo na frente, ponta fina entre dois
float frente(float x,out float v,out float x0){float f=.12+.8*recorte(vec4(0.,0.,0.,.37),x,0.);v=0.;x0=0.; // ate a agua parada tem borda recortada; x0: a mesma frente sem o recorte (para a renda andar com a agua)
  for(int i=0;i<${MAX_ESPR};i++){vec4 e=uEspr[i];if(e.y<.01)continue;float w,X=lingua(e,x,w);if(X<-.3)continue;float Xr=X+recorte(e,x,X);if(Xr>f){f=Xr;v=w;x0=X;}}return f;}
float frenteMax(float x){float f=.5;for(int i=0;i<${MAX_ESPR};i++){vec4 e=uEspr[i];if(e.y<.01)continue;float w,X=lingua(e,x,w);f=max(f,X+.25+.075*max(X,0.));}return f;}
`;

export const ONDA = FUNDO + `
uniform vec4 uO1[${MAX_ONDAS}], uO2[${MAX_ONDAS}]; uniform int uNO; uniform vec4 uM1[7]; uniform float uM2[7];
uniform float uIni;
uniform vec4 uCurva;uniform vec2 uCurvaL;uniform vec2 uBeira[10];
float beira(float x){if(x<=uBeira[0].x)return uBeira[0].y;for(int i=0;i<9;i++){vec2 a=uBeira[i],b=uBeira[i+1];if(x<b.x)return mix(a.y,b.y,smoothstep(a.x,b.x,x));}return uBeira[9].y;}
float curva(float x){float q=clamp(x/1000.,uCurvaL.x,uCurvaL.y);return 5.*sin(x/140.)+2.*sin(x/53.+1.)+q*(uCurva.x+q*(uCurva.y+q*(uCurva.z+q*uCurva.w)))+beira(x);}
struct Pt{vec3 p;float espuma,crista,sombra,branco,lam;};
Pt ponto(float x,float q){
  Pt r;float y=0.,dz=0.;r.espuma=0.;r.crista=0.;r.sombra=0.;r.branco=0.;r.lam=0.;
  for(int i=0;i<uNO;i++){
    vec4 o=uO1[i],k2=uO2[i];float d=q-o.x;if(d<-70.||d>45.)continue; // o=(z,H,S,x0) k2=(tq,cp,cav,tb)
    float rr=x-o.w,k=rr-o.z*floor(rr/o.z+.5);
    float b=(k2.x-(sqrt(k*k+9.)-3.)/k2.y)/k2.w+.10*sin(x*.83+o.z*7.)+.03*sin(x*2.1+o.z*3.); // variacao lenta ao longo da onda: os trechos quebrados nao viram dentes retangulares
    float cav=k2.z*(1.+.22*sin(x*.47+o.z*5.)+.10*sin(x*1.7+o.z*2.));
    float h=prof(o.x)+uNivel,env=.86+.14*cos(2.*PI*(x-o.w)/o.z),cresce=mix(.5,1.,smoothstep(-26.,-1.,b))*smoothstep(uIni,uIni+50.,o.x);
    float post=smoothstep(.9,2.1,b); // a secao quebrada desce aos poucos: sem degrau de placa entre a parede em pe e a espuma
    float H=mix(min(o.y*env*cresce,1.05*h+.12),min(o.y*env*.62,.5*h+.06)*(1.-smoothstep(-10.,8.,o.x)),post);
    float arma=smoothstep(-7.,.4,b);
    float wf=mix(mix(2.6*H+5.,.85*H+.12,arma),1.55*H+.40,post),wb=mix(3.4*H+6.,2.3*H+.8,arma),w=d>0.?wf:wb;
    float ch=cosh(clamp(d/w,-12.,12.)),e=1./(ch*ch);
    float joga=smoothstep(-.7,.75,b)*(1.-smoothstep(.95,1.50,b))*cav,cai=smoothstep(.35,.95,b)*(1.-smoothstep(.95,1.50,b)); // o labio so existe enquanto e jogado: quando bate embaixo, desmancha (nao escorrega como almofada por cima da parede)
    float c0=.3*wf,m=(d-c0)/((d<c0?.07:.05)*wf),ponta=exp(-m*m),v=(d-2.1*wf)/(1.3*wf),pico=exp(-abs(d)/(.2*w));
    float pend=.5*min(1.,.5+.5*cav); // labio curto pende menos: a ponta nao entra na parede
    y+=H*(e+.1*arma*(1.-post)*(pico-e)-.13*arma*exp(-v*v)-ponta*cai*pend); // pico: a crista faz quina, nao lombada
    float e3=e*e*e,e6=e3*e3;dz+=H*(.9*joga*(e6+(.5874-e6)*ponta*.25)+ponta*cai*.45*cav); // dentro da ponta as duas peles recebem quase o mesmo arremesso: a lamina afina ate a borda
    r.lam=max(r.lam,ponta*cai);
    float idade=max(-d,0.)/6.5;
    float rastro=smoothstep(.9,1.3,b-idade/k2.w)*exp(-idade/mix(.5,4.,smoothstep(.8,2.5,H)))*smoothstep(1.4*H+.5,.4*H,d);
    float frente=post*smoothstep(-2.6*H-1.,-.15*H,d)*smoothstep(2.2*H+.5,.7*H,d); // topo arredondado, sem prateleira reta
    r.branco=max(r.branco,frente);
    float nasce=e*smoothstep(.95,1.35,b)*(1.-post)*smoothstep(-.6*wf,.15*wf,d); // a crista so espuma quando o labio ja bateu embaixo; antes e lamina de agua // a crista ja espuma quando comeca a quebrar
    r.espuma=max(r.espuma,max(max(rastro*.95,nasce*.85),max(frente,ponta*smoothstep(.5,1.1,b)*(1.-post)*.8)));
    r.crista=max(r.crista,e*arma*(1.-post)*smoothstep(.25,.9,e));
    r.sombra=max(r.sombra,arma*(1.-post)*smoothstep(.45*wf,1.3*wf,d)*smoothstep(3.2*wf,1.2*wf,d)*(.35+.65*smoothstep(-.3,.6,b)));
  }
  float f=1.-smoothstep(-25.,2.,q),lg=q<-600.?smoothstep(-600.,-1300.,q):0.;
  for(int i=0;i<7;i++)y+=(i<5?f:lg)*uM1[i].z*sin(uM1[i].x*x+uM1[i].y*q-uM1[i].w*uT+uM2[i]);
  r.p=vec3(x,y+uNivel,q+dz+curva(x));return r;
}`;

// 1a passada: cada ponto da malha do mar e calculado uma vez e guardado em textura
export const FORMA_V = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
export const FORMA_F = CAB + ONDA + ESPRAIA + `
uniform sampler2D uGrade;uniform vec4 uSurf;layout(location=0)out vec4 a;layout(location=1)out vec4 b;
void main(){ivec2 i=ivec2(gl_FragCoord.xy);float x=texelFetch(uGrade,ivec2(i.x,0),0).r,q=texelFetch(uGrade,ivec2(i.y,1),0).r;
  Pt c=ponto(x,q);float y=c.p.y;float dxg0=max(abs(texelFetch(uGrade,ivec2(i.x+1,0),0).r-texelFetch(uGrade,ivec2(max(i.x-1,0),0),0).r)*.5,.05);
  float rg=(texture(uRuido,vec2(x*.09,q*.09-uT*.18)).r-.5)*.55+(texture(uRuido,vec2(x*.31,q*.27-uT*.45)).b-.5)*.55+(textureLod(uRuido,vec2(x*.75,q*.65-uT*.75),log2(max(dxg0*128.*.75,1.))).r-.5)*.35; // centrado: o relevo da espuma sobe e desce, nao estufa uma camada por cima da agua
  y+=max(c.branco,c.espuma*.8)*rg*.24*smoothstep(.0,.6,y+.25)*smoothstep(4.,-3.,q)/(1.+length(c.p-uCam)*.03)*mix(1.,.12,uSurf.w*smoothstep(3.2,.9,length(c.p.xz-uSurf.xz))); // espuma tem volume
  float ch2=(texture(uRuido,vec2(x*.043,q*.061)+uT*vec2(.011,-.017)).r-.5)+(textureLod(uRuido,vec2(x*.11,q*.08)-uT*vec2(.02,.01),log2(max(dxg0*128.*.11,1.))).r-.5)*.5;
  y+=ch2*(.05+.16*c.crista)*smoothstep(-.3,.4,y)*smoothstep(3.,9.,length(c.p.xz-uSurf.xz)); // a crista nao e uma regua: ondulacao cruzada mexe a silhueta (longe da prancha, para o contato nao descolar)
  float dzv=c.p.z-q-curva(x),lab=smoothstep(.05,.5,dzv)*smoothstep(.2,.8,c.crista+c.espuma*.5)*(1.-c.branco); // so a lamina que ja esta sendo jogada
  float xa=texelFetch(uGrade,ivec2(max(i.x-1,0),0),0).r,xb=texelFetch(uGrade,ivec2(i.x+1,0),0).r,dxg=max(abs(xb-xa)*.5,.05); // passo da malha nesta coluna: recorte menor que ele vira degrau
  float rec=(textureLod(uRuido,vec2(x/28.,uT*.03),log2(max(dxg*128./28.,1.))).r-.5)*.9
    +(textureLod(uRuido,vec2(x/9.+.37,q*.05+uT*.11),log2(max(dxg*128./9.,1.))).r-.5)*.6*smoothstep(2.*dxg,4.*dxg,2.25)
    +(textureLod(uRuido,vec2(x/3.2+.71,q*.13+uT*.37),log2(max(dxg*128./3.2,1.))).r-.5)*.45*smoothstep(2.*dxg,4.*dxg,.8); // recortes de ~7 m, ~2 m e ~0,8 m, cada um so onde a malha aguenta
  dzv+=lab*rec*min(dzv,1.6)*.55;y+=lab*rec*min(dzv,1.6)*.22; // a borda do labio e rasgada, nao uma regua
  float dl=q-uL0;if(dl>-8.){float dc=length(c.p-uCam),fm=frenteMax(x),sh=areiaY(q); // beira: a lamina do espraiado deita na areia
    if(dl<fm+2.+.015*dc)y=max(y,sh+.008+.0002*dc+clamp((fm-dl)*.02,0.,.10));else y=min(y,sh-.4);} // alem da lingua a malha passa por baixo da areia: sem briga de profundidade
  a=vec4(y,dzv,c.lam,1.);b=vec4(c.espuma,c.crista,c.sombra,c.branco);}`;

export const MAR_V = CAB + `
uniform sampler2D uGrade,uForma,uTinta; uniform int uNX,uNZ;
out vec3 vP,vN;out vec2 vQ;out vec4 vE;out float vDz,vLam;
uniform vec4 uCurva;uniform vec2 uCurvaL;uniform vec2 uBeira[10];
float beira(float x){if(x<=uBeira[0].x)return uBeira[0].y;for(int i=0;i<9;i++){vec2 a=uBeira[i],b=uBeira[i+1];if(x<b.x)return mix(a.y,b.y,smoothstep(a.x,b.x,x));}return uBeira[9].y;}
float curva(float x){float q=clamp(x/1000.,uCurvaL.x,uCurvaL.y);return 5.*sin(x/140.)+2.*sin(x/53.+1.)+q*(uCurva.x+q*(uCurva.y+q*(uCurva.z+q*uCurva.w)))+beira(x);}
vec2 g;vec3 pt(int i,int j){i=clamp(i,0,uNX-1);j=clamp(j,0,uNZ-1);
  float x=texelFetch(uGrade,ivec2(i,0),0).r,q=texelFetch(uGrade,ivec2(j,1),0).r;vec2 f=texelFetch(uForma,ivec2(i,j),0).rg;g=vec2(x,q);return vec3(x,f.x,q+f.y+curva(x));}
void main(){
  int i=gl_VertexID%uNX,j=gl_VertexID/uNX;
  vec3 tx=pt(i+1,j)-pt(i-1,j),tz=pt(i,j+1)-pt(i,j-1);vN=cross(tz,tx);float l=length(vN);vN=l>1e-5?vN/l:vec3(0.,1.,0.);
  vP=pt(i,j);vQ=g;vDz=vP.z-g.y-curva(g.x);vLam=texelFetch(uForma,ivec2(i,j),0).b;vE=texelFetch(uTinta,ivec2(i,j),0);gl_Position=uVP*vec4(vP,1.);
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
export const MAR_F = CAB + FUNDO + ESPRAIA + OSSATURA + `
uniform float uIni;uniform vec4 uIlha,uIlhaR;uniform sampler2D uIlhaT; // ilha: centro; area do mapa; altura da pedra e distancia ate a linha da agua
in vec3 vP,vN;in vec2 vQ;in vec4 vE;in float vDz,vLam;out vec4 cor;
uniform vec3 uAgua,uAmbar,uEspumaCor,uTurq;uniform float uClara,uMexe;uniform vec4 uBate[8];uniform vec4 uSurf;uniform float uVf,uDet,uLeve;uniform vec3 uLuaDir;
vec2 onduleta(vec2 p,float e){ // gradiente da textura de ruido
  float a=1./256.;vec2 u=p*e;float c=texture(uRuido,u).r;
  return vec2(texture(uRuido,u+vec2(a,0)).r-c,texture(uRuido,u+vec2(0,a)).r-c);
}
void main(){
  float dl=vQ.y-uL0,vfr=0.,x0=0.,fr=dl>-8.?frente(vQ.x,vfr,x0):99.;if(dl>fr){cor=vec4(0.);return;} // alem da borda do espraiado: areia seca
  vec3 V=uCam-vP;float dist=length(V);V/=dist;
  vec3 N=normalize(vN);bool dentro=!gl_FrontFacing;if(dot(N,V)<0.)N=mix(N,reflect(N,V),.0)*sign(dot(N,V));
  float f1=1./(1.+dist*.012),f2=1./(1.+dist*.07),va=clamp(uVf/7.,.25,2.);
  vec2 qr=vec2(vQ.x,vQ.y+vDz*.7-vP.y*1.2); // na parede a altura conta como distancia: a marolinha nao estica em riscos (parecia agua grossa)
  vec2 dv=uDesl; // caminho que o vento ja andou; vento*tempo daria saltos a cada rajada. Os fatores fecham a volta em 1000 m
  vec2 g=onduleta(qr-dv*.2380952,.021)*.9*f1+onduleta(qr.yx+dv*.1818182,.055)*.75*f1;if(uLeve<.5)g+=onduleta(qr-dv*.4,.19)*.5*f2;
  float f3=1./(1.+dist*.22);g+=onduleta(qr*vec2(.9,.6)-dv*.5,.53)*.42*f2;if(uLeve<.5)g+=onduleta(qr.yx*vec2(.8,1.)+dv*.6,1.37)*.34*f3;
  if(uDet>.5)g+=onduleta(qr-dv*.8,3.1)*.30*f3+onduleta(qr.yx+dv*.9,7.3)*.20*f3*f3;
  float fd=1./(1.+dist*.03); // detalhe fino que nao some logo: e ele que faz a agua parecer liquida
  if(uLeve<.5)g+=(onduleta(qr*vec2(1.,.7)-dv*.6,1.9)*.80+onduleta(mat2(.8,.6,-.6,.8)*qr+dv*.7,3.7)*.70+onduleta(qr.yx*1.3-dv*.9,7.9)*.50)*fd;
  if(uLeve<.5){float cm=.55+.9*texture(uRuido,qr*.017+uT*.002).r;g+=(onduleta(mat2(.6,-.8,.8,.6)*qr-dv*.35,.33)*.55+onduleta(mat2(.92,.39,-.39,.92)*qr+dv*.3,.71)*.40)*f1*cm;} // ondulacao media cruzada, entre a onda e a marolinha
  g*=va*3.1;if(uChuva>.02)g+=uChuva*f2*onduleta(qr+floor(uT*11.)*vec2(3.7,9.1),.9)*2.6;
  // agua sugada parede acima: sulcos compridos no sentido da subida
  float pm=smoothstep(.30,.72,texture(uRuido,qr*vec2(.035,.06)+vec2(uT*.004,-uT*.007)).b*.75+texture(uRuido,qr*.11-uT*.01).g*.35); // a parede tem trechos lisos e trechos crespos, nao um tecido uniforme
  float par=max(vE.z,vE.y)*f2*mix(.35,1.15,pm);vec2 sv=vec2(qr.x*.16,vP.y*.05+qr.y*.012-uT*.03);
  g.x+=par*((texture(uRuido,sv+vec2(.004,0.)).r-texture(uRuido,sv).r)*3.2+(texture(uRuido,sv*3.1+vec2(.004,0.)).r-texture(uRuido,sv*3.1).r)*2.);
  g+=par*(onduleta(qr*vec2(1.,.8)-dv*.7,2.2)*.9+onduleta(qr.yx-dv*.5,4.7)*.6); // a face da onda e aspera de perto, nao um creme liso
  float pa2=max(smoothstep(.15,.7,vE.z),smoothstep(.3,.8,vE.y)*smoothstep(-.1,.35,N.z))*smoothstep(.25,.75,texture(uRuido,vec2(qr.x*.035,uT*.01)).g);pa2*=mix(.15,1.2,pm);vec2 sv2=vec2(qr.x*1.1+(texture(uRuido,qr*.05+uT*.003).r-.5)*2.4+(texture(uRuido,vec2(qr.x*.21,vP.y*.11-uT*.05)).g-.5)*1.1,vP.y*.06-uT*.06); // riscos verticais: a agua sendo puxada parede acima
  g.x+=pa2*fd*((texture(uRuido,sv2+vec2(.004,0.)).r-texture(uRuido,sv2).r)*10.+(texture(uRuido,sv2*vec2(2.7,1.8)+vec2(.004,0.)).r-texture(uRuido,sv2*vec2(2.7,1.8)).r)*6.);
  float bate=0.;if(uSurf.w>.5&&length(vP.xz-uSurf.xz)<7.)for(int i=0;i<8;i++){vec4 k=uBate[i];if(k.w<.02)continue;vec2 o=vQ-k.xy;float r=length(o)+1e-3,an=r-.12-1.15*k.z,f=k.w*exp(-k.z*1.7);
    g+=o/r*sin(an*17.)*exp(-an*an*(26./(1.+3.*k.z)))*f*1.5;bate=max(bate,k.w*exp(-k.z*1.25)*smoothstep(.17+.42*k.z,.02,r+(texture(uRuido,vQ*.9+k.xy).b-.5)*.30));}
  float lam=smoothstep(.15,.95,vLam),cort=max(lam,smoothstep(.1,.8,vDz)*.6); // lam: 1 bem na ponta do labio, que e a parte mais fina
  if(uLeve<.5&&cort>.01)g+=cort*f1*(onduleta(vec2(qr.x,vDz*1.4-uT*1.1),.11)*1.3+onduleta(vec2(qr.x*1.3,vDz*2.-uT*1.7),.37)*.9)+lam*f2*(onduleta(qr*vec2(1.6,.9)-vec2(0.,uT*.9),2.9)*1.6+onduleta(qr.yx*2.3+uT*.7,5.3)*1.1); // relevo de palmo a metros na cortina, e de dedo na ponta
  vec3 tx0=abs(N.x)<.9?vec3(1.,0.,0.):vec3(0.,0.,1.),T=normalize(tx0-N*dot(tx0,N)),B=cross(T,N); // base tangente: na parede e embaixo da dobra a marola tambem mexe a normal (antes sumia e a dobra ficava lisa)
  N=normalize(N+(-g.x*T-g.y*B)*(1.-.10*vE.y)*mix(1.,.22,smoothstep(-2.,1.,dl))); // a lamina do espraiado e quase lisa: copia o chao
  float fino=max(smoothstep(.6,1.,vE.y)*.35,lam); // a translucidez fica na ponta fina, nao no topo inteiro da crista
  float nv=clamp(dot(N,V),0.,1.),F=.02+.98*pow(1.-nv,5.);F*=mix(1.,.82,clamp(uVf/12.,0.,1.));F=min(1.,F*(1.+.45*vE.y)*(1.-.45*fino)); // a lamina que cai e agua mexida: espelho fosco, nao cromo
  vec3 R=reflect(-V,N);float baixo=smoothstep(.25,-.35,R.y);R.y=abs(R.y);
  vec3 refl=ceuBase(normalize(R));float estR=texture(uRuido,vec2(qr.x*.22,vP.y*.09+qr.y*.04)).r;
  refl=mix(refl,uAgua*uAmb*(.85+.7*estR)+uHoriz*.06,baixo*(.65-.45*fino)); // embaixo da dobra a luz varia: nao e um plano cinza chapado
  float turvo=smoothstep(.0,.25,uAmbar.r-uAmbar.g); // mar barrento do RS: o ceu refletido chega mais acinzentado e quente, a cor de dentro aparece mais
  refl=mix(refl,dot(refl,vec3(.3,.55,.15))*vec3(1.05+.06*turvo,1.,.88-.10*turvo),(.34+.36*turvo)*(1.-.45*fino));
  // agua turva: devolve luz difusa; longe da praia fica mais azul-acinzentada
  float fundo=smoothstep(uIni+130.,uIni-170.,vQ.y); // alem da arrebentacao, onde a areia nao levanta
  float calmo=1.-.85*uMexe; // ressaca: o mar inteiro fica revolto e barrento, ate a Ilha dos Lobos; nao clareia para azul alem da arrebentacao
  vec3 ag=mix(uAgua,uAgua*vec3(.55,.85,1.05)+vec3(.0,.012,.02),fundo*calmo);
  if(uClara<0.){float pr=prof(vQ.y);ag=mix(uTurq,uAgua,max(fundo,smoothstep(1.2,4.,pr)));ag=mix(ag,vec3(.010,.034,.068),smoothstep(3.5,8.,pr)*.6*calmo);} // RS em dia limpo: turva na arrebentacao, verde-azulada alem dela
  // agua limpa (Santa Catarina): no raso a areia do fundo aparece, verde-esmeralda; no fundo fica azul
  if(uClara>0.){float pr=prof(vQ.y),rs=exp(-pr*.45);ag=mix(ag,uTurq,clamp(rs*uClara*1.15,0.,1.));ag=mix(ag,vec3(.010,.034,.068),smoothstep(2.5,6.5,pr)*uClara*.8*calmo);}
  float il=0.;if(uIlha.z>0.){vec2 iu=(vP.xz-uIlhaR.xy)*uIlhaR.zw,ip=clamp(iu,0.,1.);vec2 tx=texture(uIlhaT,ip).rg;float d=tx.g+length((iu-ip)/uIlhaR.zw);
    if(d<150.){float n=texture(uRuido,vP.xz*.0065).r-.5,m=texture(uRuido,vP.xz*.027+uT*.002).b,ex=smoothstep(.6,-.7,(vP.z-uIlha.y)/max(length(vP.xz-uIlha.xy),1.)),alc=mix(11.,34.,ex);
      float o=fract((d+n*22.+(m-.5)*5.)/13.+uT*.115),frente=smoothstep(.0,.07,o)*exp(-o*2.7)*smoothstep(alc,alc*.15,d); // linhas de espuma que correm para a pedra
      float sobra=smoothstep(alc*1.7,0.,d)*(.22+.42*m)*mix(.6,1.,ex),raso=smoothstep(.32,.02,vP.y-tx.r)*smoothstep(.45,.95,m+n*.5)*.4; // so a lamina bem rasa sobre a laje espuma, em manchas; o resto mostra a pedra por baixo // renda que fica boiando e agua rasa por cima da pedra
      il=clamp(max(max(frente*mix(.7,1.1,ex),sobra),raso),0.,1.);ag=mix(ag,ag*vec3(.62,1.12,1.02)+vec3(0.,.02,.014),smoothstep(120.,4.,d)*.55);}}
  float dif=max(dot(N,uSol),0.);
  vec3 c=ag*(uAmb*(1.05+.18*N.y)+uSolCor*(dif*(.16+.20*turvo)+.22+.16*turvo)); // agua nao e tinta: pouca luz difusa, a cor vem de dentro (difusa forte dava cara de iogurte)
  c*=1.+(.35+.9*max(uClara,0.))*dot(N.xz,normalize(uSol.xz+vec2(1e-3)))*fd; // a marola desvia a luz que vem de dentro: agua limpa ganha relevo
  c*=1.-.40*vE.z*(1.-.7*fino);refl*=1.-.45*vE.z*(1.-.6*fino);c+=ag*uAmb*.35*vE.z;
  // luz do sol atravessando a crista
  float contra=pow(clamp(dot(-V,normalize(uSol+vec3(0.,.12,0.)))*.5+.5,0.,1.),2.);
  float est=texture(uRuido,vec2(qr.x*.26,vP.y*.07+qr.y*.02)).r,est2=texture(uRuido,vec2(qr.x*.85,vP.y*.28+qr.y*.09-uT*.12)).b,estF=est*.6+est2*.4; // estrias finas da agua subindo a parede
  // so a ponta fina da crista deixa a luz passar, e so contra o sol; o resto da parede e agua escura que reflete o ceu
  float tr=pow(clamp(dot(-V,normalize(uSol+N*.55)),0.,1.),3.); // luz que atravessa depende da marola da superficie: a crista ganha textura, nao fica uma placa
  float bordaRas=lam*smoothstep(.65,-.15,N.y);vec3 corFina=mix(ceuBase(normalize(-V+N*.25)),uAmbar*(uAmb*1.1+uSolCor*.9),.45+.30*turvo); // a ponta fina deixa passar o ceu de tras, tingido pelo mar
  c+=uAmbar*fino*fino*(.15+1.2*estF*estF)*(uSolCor*(.04+1.4*tr)*step(-.08,uSol.y)+uAmb*.12)*.7;c*=1.-.10*vE.y*smoothstep(.62,.35,estF);c+=ag*vec3(.85,1.05,1.)*uAmb*fino*(.5+.9*est)*.6; // agua fina: a luz do ceu atravessa
  c=mix(c,corFina,bordaRas*(.10+.30*pow(1.-nv,1.8))*(.35+.65*estF));
  c=mix(c,refl,clamp(F*(1.-.38*turvo),0.,1.));
  // brilho do sol e da lua
  vec3 Hs=normalize(V+uSol);float rug=mix(900.,260.,clamp(uVf/12.,0.,1.))/(1.+dist*.012);
  float seco=(1.-uNuvens*.85)*(1.-.7*vE.z),liso=uLeve>.5?.5:texture(uRuido,vQ*.07-dv*.004).b; // manchas lisas e asperas
  c+=uSolCor*pow(max(dot(N,Hs),0.),rug*mix(.45,1.5,liso))*mix(2.6,1.1,uDet)*seco;
  if(uDet>.5){vec2 fa=(texture(uRuido,vQ*.71-dv*.3).rb-.5)*.30+(texture(uRuido,vQ.yx*2.3+dv*.5).br-.5)*.34*f2; // facetas que piscam
    c+=uSolCor*pow(max(dot(normalize(N+vec3(fa.x,0.,fa.y)*va),Hs),0.),320.)*5.*seco;}
  if(uLeve<.5){float lobo=pow(max(dot(N,Hs),0.),mix(14.,60.,clamp(uSol.y*2.2,0.,1.))),pt=texture(uRuido,qr*3.3+dv*.9).r*texture(uRuido,qr.yx*5.9-dv*.7).g; // campo de faiscas: cada marolinha vira um espelhinho do sol
    c+=uSolCor*lobo*smoothstep(.24,.52,pt)*(.35+.65*fd)*seco*mix(4.2,2.2,clamp(uSol.y*2.5,0.,1.));} // caminho do sol largo e picado ate o horizonte
  c+=vec3(.5,.6,.8)*uNoite*(1.-uNuvens)*(pow(max(dot(N,normalize(V+uLuaDir)),0.),160.)*1.3+vE.y*.05*(.4+est));
  if(uNoite>.05&&R.z>0.){float lz=R.x/max(R.z,.05)*7.,lf=abs(fract(lz)-.5);c+=vec3(1.,.66,.30)*uNoite*F*smoothstep(.14,.0,R.y)*smoothstep(.40,.0,lf)*h11(floor(lz)+3.)*.16;} // luzes da orla no mar
  // espuma: cheia na quebra, em renda quando envelhece
  vec4 r2=texture(uRuido,vQ*.17+.3);
  vec2 fq=vec2(vQ.x,vQ.y-vP.y*1.3)+(texture(uRuido,vQ*.031+uT*.0015).rb-.5)*.75+(texture(uRuido,vQ.yx*.13).rb-.5)*.30;
  vec4 e1=texture(uEsp,fq*.125),e2=uLeve>.5?e1:texture(uEsp,mat2(.8,.6,-.6,.8)*fq*.345+.37);
  float zona=smoothstep(uIni+150.,uIni+240.,vQ.y)*.10+smoothstep(-30.,-4.,vQ.y)*.13;
  float mancha=uLeve>.5?e1.a:texture(uEsp,vQ*vec2(.008,.034)+.2).a*.6+e1.a*.4;
  float cobre=max(max(vE.x,zona),il*.95)*(.30+1.06*mancha),bo=mix(bolhas(e1),bolhas(e2),.38),lim=1.-cobre*.93;
  float esp=smoothstep(lim-.05,lim+.17,bo*.72+mancha*.28)*(.45+.55*smoothstep(.12,.75,cobre));
  float rasga=texture(uRuido,fq*.14+vec2(0.,uT*.03)).r*.45+texture(uRuido,fq*.37-vec2(0.,uT*.05)).g*.2+bo*.35; // espuma da quebra tem buracos e fiapos: agua escura aparecendo entre as bolhas
  float borda=texture(uRuido,vec2(vQ.x*.07,vQ.y*.05)+uT*vec2(.003,.01)).g-.5; // a frente da espuma e recortada, nao uma bainha reta
  esp=max(esp,smoothstep(.10,.60,vE.w*(.62+.55*bo+.35*(mancha-.5))+borda*.55*smoothstep(.02,.35,vE.w)*smoothstep(.95,.5,vE.w))*mix(1.,smoothstep(.18,.55,rasga+vE.w*.25),.85));
  esp=max(esp,smoothstep(.40,.85,il*(.62+.55*bo+.5*(mancha-.5))));esp=max(esp,smoothstep(.25,.8,bate*(.55+.9*bo)));
  // cristinhas quebradas pelo vento e, no temporal, riscos de espuma arrastados por ele
  float vf=min(uVf,17.);
  esp=max(esp,smoothstep(.95-.024*vf,1.10-.024*vf,texture(uRuido,vec2(vQ.x*.012,vQ.y*.03)-dv*.005).r)*smoothstep(6.,12.,uVf)*smoothstep(.45,.75,bo)*(1.-.6*smoothstep(-120.,-60.,vQ.y))*.8);
  if(uVf>9.){vec2 w=uEixo,rv=vec2(dot(vQ,vec2(-w.y,w.x))*.95+(texture(uRuido,vQ*.013).r-.5)*.8,dot(vQ,w)*.030-uT*.012);esp=max(esp,smoothstep(.62,.84,texture(uRuido,rv).r*.6+bo*.4)*smoothstep(9.,16.,uVf)*smoothstep(.45,.75,texture(uRuido,vQ*.031+.6).r)*.20);}
  esp=max(esp,smoothstep(.93,1.,vE.y)*smoothstep(.55,.85,bo*.7+est*.5)*.6); // so a beirada do labio se desfaz em fiapos
  esp*=mix(1.,.15+.85*smoothstep(-.35,.55,N.y),(1.-vE.w)*smoothstep(.2,.7,vE.y)); // a cortina que cai e agua, nao massa branca: so a espuma ja assentada fica por cima
  esp*=1.-.55*smoothstep(.05,.45,max(vE.x,vE.w))*(1.-smoothstep(.20,.50,rasga)); // os buracos por ultimo: antes o max() acima ja enchia a quebra e eles nunca apareciam
  float rasg=0.;if(lam>.01){vec2 ul=vec2(vQ.x,vDz*1.3-uT*2.2); // a ponta se rasga em dedos alongados no sentido da queda
    float fr=texture(uRuido,ul*vec2(.09,.035)).r*.5+texture(uRuido,ul*vec2(.3,.12)+.31).r*.3+(uLeve>.5?.1:texture(uRuido,ul*vec2(1.,.4)+.67).r*.2);
    rasg=smoothstep(.62,.80,fr+lam*lam*.55-.25)*lam;esp=max(esp,rasg);}
  // beira: a agua rasa deixa ver a areia; o espraiado sobe e desce com renda de espuma na borda
  float atras=fr-dl,dw=vP.y-areiaY(vQ.y);if(dl>-1.)dw=min(dw,.006+atras*.022); // metros ate a borda; lamina fina sobre a areia
  float ab=max(1.-exp(-max(dw,0.)/(uClara>0.?mix(.12,.30,uClara):uClara<0.?.15:.10)),smoothstep(-30.,-45.,vQ.y)); // barrenta some em palmos; a de SC deixa ver o fundo
  esp*=mix(1.,smoothstep(.04,.30,max(vE.x,vE.w)),smoothstep(-10.,-1.,dl))*smoothstep(1.2,-.4,dl); // no raso so fica a espuma que a onda traz (a mancha esticada virava estria reta); na areia, so a do espraiado
  if(dl>-8.){float sobe=smoothstep(-.3,.8,vfr),te=texture(uRuido,vec2(vQ.x*.31,(dl-x0*.7)*.42)).g,te2=texture(uRuido,vec2(vQ.x*.83+.4,(dl-x0*.9)*1.1)).g;
    float bd=smoothstep(.25+.6*sobe,.0,atras)*smoothstep(.30,.65,bo*.65+te*.55)*mix(.3,.75,sobe); // a lingua e agua lisa com um cordao de bolhas na frente, nao um tapete branco // a lingua que sobe empurra uma faixa de espuma; na volta ela se desfaz
    float fio=smoothstep(.13,.0,atras)*(.45+.4*bo); // filete branco bem na ponta
    float renda=smoothstep(.78,.97,te*.75+te2*.35+bo*.15)*exp(-atras*.55)*mix(.25,.6,sobe)*smoothstep(-3.,.5,dl); // renda que fica boiando na lamina
    esp=max(esp,max(max(bd,fio),renda)*smoothstep(-6.,-1.,dl));}
  // relevo: a espuma velha e um filme fino; a da quebra tem gomos
  vec2 w3=fq-vec2(0.,uT*1.1);vec4 r3=texture(uRuido,w3*.55),r4=uLeve>.5?e1:texture(uRuido,w3*1.7+.2);float rugo=mix(.55,1.,max(vE.w,vE.x)); // gomos de palmo, que fervem: na escala de metros parecia glace
  vec3 ne=normalize(N+(T*(r3.r-.5+(r4.b-.5)*1.1+(e2.g-e1.g)*.5)+B*(r3.b-.5+(r4.r-.5)*1.1+(e1.b-e2.b)*.45))*1.5*rugo);
  vec3 ambE=mix(vec3(dot(uAmb,vec3(.3,.5,.2))),uAmb,.5);
  vec3 ec=uEspumaCor*(ambE*(.84+.32*ne.y)+uSolCor*(max(dot(ne,uSol),0.)*.72+.09)+uNoite*(1.-uNuvens*.6)*vec3(.045,.055,.075))*(1.-.28*vE.z)*mix(.76+.30*bo,.64+.12*r3.r+.26*r4.b+.18*e1.g,vE.w)*(.78+.22*smoothstep(-.2,.6,ne.y+dot(ne,uSol)*.5)); // espuma que nao pega sol fica cinza: tem volume
  ec*=vec3(1.03,1.,.95)*(uLeve>.5?.84+.14*bo-.08*(1.-mancha):.76+.30*bo-.12*(1.-mancha)); // bolhas e buracos: espuma com relevo, nao chantili liso
  if(uLeve<.5)ec+=uSolCor*pow(max(dot(ne,Hs),0.),60.)*.35*vE.w; // bolha molhada brilha
  ec+=uSolCor*rasg*(.12+1.3*pow(max(dot(-V,uSol),0.),5.))*step(-.05,uSol.y); // borrifo da ponta acende contra o sol
  c*=1.-.18*smoothstep(.02,.3,esp)*(1.-smoothstep(.3,.8,esp)); // sombra de contato na borda da espuma
  float em=clamp(esp,0.,1.)*mix(.6,.92,smoothstep(.3,.9,esp)),al0=1.-(1.-ab)*(1.-clamp(F*(1.-.40*turvo),0.,1.)),al=al0+(1.-al0)*em; // a lamina reflete o ceu e deixa ver a areia; a espuma por cima e opaca
  c=(ec*em+c*al0*(1.-em))/max(al,1e-3);
  // sombra do surfista: o proprio corpo tapa o sol
  if(uSurf.w>.5&&uNuvens<.93){vec3 l=normalize(uSol+vec3(0.,.02,0.));float sm=1.;
    if(uLeve>.5){vec3 s=vP-uSurf.xyz;sm=smoothstep(.10,.55,length(s+l*clamp(-dot(s,l),0.,2.2)));}else if(uSol.y>.02)sm=sombraCorpo(vP+vec3(0.,.02,0.),l);
    c*=mix(1.,.48+.52*sm,(1.-uNuvens*.7)*smoothstep(.03,.28,uSol.y));} // sol baixo: sombra longa e fraca, sem meia-lua dura
  c=nevoa(c,vP);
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
vec2 liso(vec2 u){u=u*256.+.5;vec2 i=floor(u),f=fract(u);f=f*f*(3.-2.*f);return (i+f-.5)/256.;} // sem os losangos da interpolacao linear quando o ceu amplia a textura
float nuv(vec2 p){vec2 d=uCeu;float a=texture(uRuido,liso(p*.055+d*.22)).r*.62+texture(uRuido,liso(p*.17+d*.4)).b*.27;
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

// aC.a diz o material: 0 liso, 1 predio, 2 rocha, 3 areia, 4 mato, 5 luz acesa a noite, 6 basalto, 7 calcada, 8 mosaico
export const COISA_F = CAB + ESPRAIA + `
uniform vec4 uCurva;uniform vec2 uCurvaL;uniform vec2 uBeira[10];
float beira(float x){if(x<=uBeira[0].x)return uBeira[0].y;for(int i=0;i<9;i++){vec2 a=uBeira[i],b=uBeira[i+1];if(x<b.x)return mix(a.y,b.y,smoothstep(a.x,b.x,x));}return uBeira[9].y;}
float curva(float x){float q=clamp(x/1000.,uCurvaL.x,uCurvaL.y);return 5.*sin(x/140.)+2.*sin(x/53.+1.)+q*(uCurva.x+q*(uCurva.y+q*(uCurva.z+q*uCurva.w)))+beira(x);}
// areia molhada pelo espraiado: wet escurece e seca devagar; film e a agua que acabou de escorrer e ainda espelha o ceu
void molhado(float x,float s,float r,out float wet,out float film){wet=smoothstep(.6,-.6,s);film=wet;float xm=0.;
  for(int i=0;i<${MAX_ESPR};i++){vec4 e=uEspr[i];if(e.y<.01)continue;float U=forca(e,x),tm=U/.62,Xm=U*U/1.24;xm=max(xm,Xm);Xm+=recorte(e,x,Xm);if(s>Xm+.3)continue;
    if(e.x<tm){float X=U*e.x-.31*e.x*e.x;X+=recorte(e,x,X);if(s<X){wet=1.;film=1.;}continue;}
    float ag=e.x-tm-sqrt(2.*max(Xm-s,0.)/.40);if(ag<0.){wet=1.;film=1.;continue;}float bm=smoothstep(.3,-.3,s-Xm);film=max(film,exp(-ag/2.8)*bm);wet=max(wet,(.35+.65*exp(-ag/40.))*bm);}
  wet=max(wet,.5*smoothstep(xm+1.5,xm*.3,s+(r-.5)*2.));} // a faixa que as linguas sempre alcancam fica umida

in vec3 vP,vN,vL;in vec4 vC;out vec4 cor;uniform float uMolhado;uniform vec4 uLg[2];uniform vec2 uLgF; // ondulacao que sobe nas pedras
void main(){
  vec3 N=normalize(vN),b=vC.rgb;float t=vC.a*10.;vec3 luzNoite=vec3(0.);
  if(!gl_FrontFacing)N=-N;
  if(t>5.5&&t<6.5){float r=texture(uRuido,vP.xz*.021).r,f=texture(uRuido,vP.xz*.083).b,q=texture(uRuido,vP.xz*.31).r,fi=texture(uRuido,vP.xz*1.7+vP.y).b;
   vec3 Nf=normalize(cross(dFdx(vP),dFdy(vP)));Nf*=sign(Nf.y+1e-4);N=normalize(mix(N,Nf,.85)); // basalto quebra em faces
   vec2 a=vec2(1./256.,0.),ga=vec2(texture(uRuido,vP.xz*.31+a).r-q,texture(uRuido,vP.xz*.31+a.yx).r-q)*2.6+vec2(texture(uRuido,vP.xz*1.7+vP.y+a).b-fi,texture(uRuido,vP.xz*1.7+vP.y+a.yx).b-fi)*1.5;N=normalize(N-vec3(ga.x,0.,ga.y));
   float d1=9.,d2=9.,qual=0.;vec2 u=(vP.xz+(vec2(f,q)-.5)*.5)*vec2(.62,.95),g=floor(u);for(int i=-1;i<2;i++)for(int k=-1;k<2;k++){vec2 o=g+vec2(i,k),w=o+vec2(h21(o),h21(o+7.3))-u;float d=dot(w,w);if(d<d1){d2=d1;d1=d;qual=h21(o+3.1);}else d2=min(d2,d);}
    float fd=sqrt(d2)-sqrt(d1),lado=texture(uRuido,vec2(vP.x+vP.z,vP.y*3.)*.09).r; // basalto da Ilha dos Lobos: cinza-chumbo quase preto, blocos e fendas fundas, veios nas paredes
    // pedra das fotos: manchas fortes de claro e escuro, camadas finas na parede, rachaduras tortas de largura variada (nao uma rede de linhas iguais)
    float man=texture(uRuido,vP.xz*.11+.3).g*.5+texture(uRuido,vP.xz*.47).r*.3+fi*.2;
    float cam=fract(vP.y*2.6+(texture(uRuido,vP.xz*.04).r-.5)*1.6),estrato=smoothstep(.10,.0,cam)*smoothstep(.85,.3,abs(N.y)); // camadas da laje vistas de lado
    float rc=texture(uRuido,vP.xz*.065+vec2(f,q)*.08).r,rach=smoothstep(.022+.03*q,.0,abs(rc-.5))*smoothstep(.3,.7,texture(uRuido,vP.xz*.02+.5).b); // rachadura que some e volta
    b*=(.55+.75*man)*(.86+.20*qual)*mix(1.,.6+.6*lado,1.-abs(N.y))*mix(.55,1.,smoothstep(.0,.6,N.y))*(1.-.45*estrato)*(1.-.12*rach);
    N=normalize(N+vec3(man-.5,0.,fi-.5)*.35);
   float w0=uLg[0].z*sin(dot(uLg[0].xy,vP.xz)-uLg[0].w*uT+uLgF.x)+uLg[1].z*sin(dot(uLg[1].xy,vP.xz)-uLg[1].w*uT+uLgF.y),am2=uLg[0].z+uLg[1].z;
   float topo=w0*1.25+.10+(.25+am2)*(f*.9+q*.5-.35),alto_=vP.y-topo,mo=smoothstep(1.25,.15,vP.y-am2*1.1-f*.5); // a agua lambe a pedra e escorre
   b*=mix(1.,.62,mo*smoothstep(.6,.0,alto_));vec4 e=texture(uEsp,vP.xz*.21+vec2(0.,uT*.02));float ren=bolhas(e),fr=smoothstep(.06,.0,abs(alto_))*smoothstep(.58,.78,ren)*smoothstep(.85,.55,N.y),fio=smoothstep(.12,.0,alto_)*smoothstep(.70,.86,ren+(q-.5)*.25)*mo*smoothstep(.2,.5,1.-N.y); // so a borda da agua espuma; o resto escorre em fios finos
   b=mix(b,vec3(.66,.66,.62),clamp(fr,0.,1.)*.8); // espuma so na linha onde a agua encosta
   vec3 Vv=normalize(uCam-vP),R=reflect(-Vv,normalize(N+vec3(f-.5,0.,q-.5)*.5));R.y=abs(R.y);luzNoite=(ceuBase(R)*(.02+.22*pow(1.-max(dot(N,Vv),0.),4.))+uSolCor*pow(max(dot(R,uSol),0.),60.)*.35)*max(mo,uMolhado*.6)*(1.-fr);}
  else if(t>.5&&t<1.5){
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
    float s=vP.z-curva(vP.x)-uL0,wet=s<-.6?1.:0.,film=wet;if(s>-.6&&s<16.)molhado(vP.x,s,r,wet,film); // so a faixa que o espraiado alcanca faz a conta
    float mo=max(wet,uMolhado*.75);b*=mix(vec3(1.),vec3(.47,.43,.37),mo);b=mix(b,b*vec3(.92,.96,1.04),film*.5); // molhada fica escura; a lamina que escorre puxa para o ceu
    vec3 V=normalize(uCam-vP),Nm=normalize(vec3((q-.5)*.06*film,1.,(texture(uRuido,vP.xz*.37).r-.5)*.06*film)),R=reflect(-V,Nm);float fr=pow(1.-max(dot(V,Nm),0.),4.);
    luzNoite+=ceuBase(R)*(mo*.12+film*.8)*mix(fr,1.,.08*film)+uSolCor*pow(max(dot(R,uSol),0.),mix(40.,400.,film))*(film*2.5+mo*.15)*step(0.,uSol.y);
  }else if(t>3.5&&t<4.5){b*=.45+.45*texture(uRuido,vP.xz*.23+vP.y*.2).r+.6*texture(uRuido,vP.xz*.017).r;}
  else if(t>6.5&&t<7.5){b*=.72+.34*texture(uRuido,vP.xz*.018).r+.14*texture(uRuido,vP.xz*.35).r+.08*texture(uRuido,vP.xz*2.3).b;luzNoite=b*uNoite*.6;} // calcada, asfalto e ciclovia: liso, com pouca mancha; iluminado pelos postes
  else if(t>7.5){float o=sin((vP.z-curva(vP.x))*2.1+1.7*sin(vP.x*.62));b=mix(vec3(.07,.07,.075),vec3(.80,.78,.74),smoothstep(-.12,.12,o))*(.92+.16*texture(uRuido,vP.xz*.6).r);luzNoite=b*uNoite*.6;} // calcadao de Camboriu: ondas pretas e brancas paralelas a praia
  else if(abs(t-5.)<.06)luzNoite=vC.rgb*uNoite*4.; // so a luz de verdade: a mistura da areia com a calcada passa por 5 sem acender
  float w=max(dot(N,uSol),0.);
  vec3 am=mix(vec3(dot(uAmb,vec3(.3,.5,.2)))*vec3(1.04,1.,.92),uAmb,.45);
  vec3 c=b*(am*(.66+.34*N.y)+uSolCor*(w*.95+.09*(1.-abs(N.y)))); // a areia clara devolve luz para a pedra
  c+=t>2.5&&t<3.5||t>5.5?luzNoite:luzNoite*max(uNoite,uEscuro*.5);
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
  }else if(vT.w>.25&&vT.w<.45){ // cabelo em mechas (feito no Blender): raiz escura, ponta queimada de sol e sal
    float tt=clamp(vT.y,0.,1.),sp=texture(uRuido,vec2(vT.z*17.+tt*.4,tt*3.1)).b,fios=texture(uRuido,vec2(vT.z*9.+lx*30.,tt*9.)).r;
    b=mix(vec3(.016,.009,.005),vec3(.075,.044,.022),smoothstep(.0,.8,tt));b=mix(b,vec3(.20,.13,.07),smoothstep(.62,1.,tt)*(.35+.4*sp));b*=.75+.5*fios;
    br=.45;duro=14.;sang=0.;ao=mix(.55,1.,vT.x);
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
  // no escuro o surfista ganha um contorno fraco, para nao sumir na agua
  float esc=1.-smoothstep(.06,.30,dot(uAmb,vec3(.33)));c+=vec3(.09,.11,.15)*pow(1.-max(dot(N,V),0.),2.5)*esc;c=max(c,b*vec3(.030,.034,.044)*esc);
  cor=vec4(tom(nevoa(c,vP)),1.);
}`;

export const PART_V = CAB + `
layout(location=0)in vec4 aP;layout(location=1)in vec4 aI;uniform float uAlt;out float vA;out vec3 vP;out float vS,vG;
void main(){vP=aP.xyz;vA=aI.x;vS=aI.y;vG=aI.z;gl_Position=uVP*vec4(aP.xyz,1.);vA*=smoothstep(.7,3.2,gl_Position.w);gl_PointSize=clamp(aP.w*uAlt/max(gl_Position.w,.1),1.,uAlt*.25);}`;
export const PART_F = CAB + `
in float vA;in vec3 vP;in float vS,vG;out vec4 cor;uniform vec3 uEspumaCor;
void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);
  float n=texture(uRuido,gl_PointCoord*.22+vS).r;float n1=texture(uRuido,gl_PointCoord*.6+vS*3.).b,a=vA*mix(smoothstep(1.,.15,r+(n-.5)*.8+(n1-.5)*.7)*(1.-smoothstep(.62,1.,r)),1.-smoothstep(.45,1.,r),vG);if(a<.01)discard;
  vec3 c=uEspumaCor*(mix(vec3(dot(uAmb,vec3(.3,.5,.2))),uAmb,.5)+uSolCor*(.62*(.6+.4*n)+.5*pow(max(dot(normalize(vP-uCam),uSol),0.),8.)));float cs=max(dot(normalize(vP-uCam),uSol),0.),pisca=step(.8,fract(vS*53.17+uT*(2.+3.*vS)));c+=uSolCor*vG*step(-.05,uSol.y)*(.45+3.*pow(cs,6.)+2.2*pisca*(.3+.7*cs))*(1.-smoothstep(.0,.75,r)); // gota contra o sol acende, e algumas piscam como faisca
  cor=vec4(tom(nevoa(c,vP)),a);}`;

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
  float cobre=k*(.85*smoothstep(.95,.0,l)+.30*smoothstep(.50,.80,l)*smoothstep(1.,.85,l)),lim=1.-cobre;
  float a=smoothstep(lim-.12,lim+.26,bo)*smoothstep(.02,.25,k)*(1.-smoothstep(.75,1.,l));if(a<.01)discard;
  cor=vec4(tom(nevoa(uEspumaCor*(mix(vec3(dot(uAmb,vec3(.3,.5,.2))),uAmb,.5)+uSolCor*.5)*(.75+.35*bo),vP)),a*.88);}`;

export const POS_F = `#version 300 es
precision highp float;in vec2 vU;out vec4 cor;uniform sampler2D uImg,uRuido;uniform float uT,uBorra,uGotas,uDet,uLeve,uClarao;uniform vec2 uFoco;uniform float uAsp;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
#define smoothstep ss
float lu(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 fxaa(vec2 u){ // borda serrilhada da onda contra o ceu: a media e a baixa nao tem MSAA
  vec2 px=1./vec2(textureSize(uImg,0));vec3 m=texture(uImg,u).rgb;
  float lm=lu(m),ln=lu(texture(uImg,u+vec2(0.,-px.y)).rgb),ls=lu(texture(uImg,u+vec2(0.,px.y)).rgb),le=lu(texture(uImg,u+vec2(px.x,0.)).rgb),lw=lu(texture(uImg,u+vec2(-px.x,0.)).rgb);
  float lo=min(lm,min(min(ln,ls),min(le,lw))),hi=max(lm,max(max(ln,ls),max(le,lw)));if(hi-lo<max(.03,hi*.10))return m;
  float lnw=lu(texture(uImg,u-px).rgb),lse=lu(texture(uImg,u+px).rgb),lne=lu(texture(uImg,u+vec2(px.x,-px.y)).rgb),lsw=lu(texture(uImg,u+vec2(-px.x,px.y)).rgb);
  vec2 d=vec2(-((lnw+lne)-(lsw+lse)),(lnw+lsw)-(lne+lse));float r=1./(min(abs(d.x),abs(d.y))+max((lnw+lne+lsw+lse)*.03,.002));d=clamp(d*r,-6.,6.)*px;
  vec3 a=.5*(texture(uImg,u+d*(-1./6.)).rgb+texture(uImg,u+d*(1./6.)).rgb),b=a*.5+.25*(texture(uImg,u-d*.5).rgb+texture(uImg,u+d*.5).rgb);
  float lb=lu(b);return (lb<lo||lb>hi)?a:b;}
void main(){
  vec2 u=vU;
  if(uGotas>.01){for(int c=0;c<(uLeve>.5?1:2);c++){ // gotas na lente: cada celula pode ter uma, que escorre
    vec2 n=vec2(uAsp,1.)*(c==0?7.:13.);vec2 q=vU*n;float col=floor(q.x);q.y+=uT*.12*h21(vec2(col,3.));vec2 g=floor(q),f=fract(q)-.5;
    float h=h21(g+float(c)*17.);vec2 o=(vec2(h21(g+1.3),h21(g+5.1))-.5)*.6;float r=mix(.05,.17,h21(g+9.));
    vec2 d=f-o;float m=smoothstep(r,r*.55,length(d))*step(1.-uGotas*.42,h);u-=d*m*.35/n*4.;}}
  vec3 c=fxaa(u);
  vec2 dir=(u-uFoco);float k=uBorra*smoothstep(.12,.75,length(dir*vec2(uAsp,1.)));
  if(k>.002){int n=uDet>.5?8:4;float j=h21(gl_FragCoord.xy+fract(uT)*61.);vec3 s=c;
    for(int i=1;i<=n;i++)s+=texture(uImg,u-dir*k*(float(i)-j)/float(n)).rgb;c=s/float(n+1);}
  if(uDet>.5){vec3 b=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.785;b+=max(textureLod(uImg,u+vec2(cos(a)/uAsp,sin(a))*.012*(1.+float(i&1)),2.).rgb-.78,0.);}c+=b*.10;}
  vec2 v=vU-.5;c*=1.-dot(v,v)*.42;c+=(h21(gl_FragCoord.xy+fract(uT)*99.)-.5)*.018;
  cor=vec4(c,1.);
}`;

// ---------- pessoas da praia: mesma malha do surfista, poses prontas em textura ----------
export const GENTE_V = CAB + `
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in uvec4 aO;layout(location=3)in vec4 aW;layout(location=4)in vec4 aT;layout(location=9)in vec3 aR;
layout(location=5)in vec4 i0;layout(location=6)in vec4 i1;layout(location=7)in vec4 i2;layout(location=8)in vec4 i3; // lugar e rumo; quadros e tamanho; pele, cabelo, roupa, sorte; cor e corte

#ifdef PELE_
layout(location=10)in vec2 aU;out vec2 vU;
#endif
uniform highp sampler2D uPoses;uniform int uLonge;uniform vec4 uCorpo,uOlhoR;uniform vec3 uOlhoM;out vec3 vP,vN,vR;out vec4 vT;flat out vec4 vI,vC; // uCorpo: pescoco, altura e meia distancia do peito, quadril
vec4 linha(int f,int l){return texelFetch(uPoses,ivec2(l+69*(f/768),f%768),0);}
vec4 osso(int l){if(uLonge==1)return linha(int(i1.x),l);return mix(linha(int(i1.x),l),linha(int(i1.y),l),i1.z);}
void main(){vec4 a=vec4(0.),b=a,c=a;for(int i=0;i<4;i++){if(uLonge==1&&i>0)break;if(aW[i]<.02)continue;int k=int(aO[i])*3;a+=osso(k)*aW[i];b+=osso(k+1)*aW[i];c+=osso(k+2)*aW[i];}if(uLonge==1){a/=aW[0];b/=aW[0];c/=aW[0];}
  vR=aR*2.;vT=vec4(aT.x,aT.y*3.,aT.z*3.,aT.w);vI=i2;vC=i3;vec3 q=(vR-uOlhoM)*(.0297/abs(uOlhoR.x)),e=aP*2.;
  float est=floor(i2.y/8.),rp=i2.z,y=vR.y;
#ifdef PELE_
  vU=aU;if(est>.5&&est<4.5)est=0.; // o cabelo e outra malha
#endif
  if(aT.w<.3){ // cabelo colado na cabeca e folga do pano; a malha de cabelo comprido entra pronta
    float topo=clamp(smoothstep(.030,.075,q.y)+smoothstep(-.03,-.07,q.z)*smoothstep(-.09,-.04,q.y),0.,1.)*step(-.10,q.y),d=topo*(est<.5?.003:est<1.5?.014:est<2.5?.036:est<3.5?.010:est<4.5?.012:est<5.5?0.:.017);if(est>5.5){float aba=smoothstep(.052,.062,q.y)*smoothstep(.082,.070,q.y)*smoothstep(-.012,.0,q.z);e.z+=aba*.062*sqrt(max(0.,1.-pow(q.x/.075,2.)));e.y-=aba*.012;}
    if(est>3.5&&est<4.5)d+=.055*smoothstep(.045,.0,length(vec2(q.x,q.y-.045)))*smoothstep(-.09,-.13,q.z);
    if(q.y<-.16){bool saia=vT.z<.02&&vT.y<.02;float solto=rp<.5?smoothstep(.3,.6,i3.w):rp>1.5&&rp<3.5?1.:0.;
      if(vT.y<.6&&vT.z<1.2)d+=rp>3.5&&rp<4.5?.006:solto>0.&&y<uCorpo.w+.10&&vT.y<.02?solto*mix(.006,.022,smoothstep(uCorpo.w+.09,uCorpo.w-.12,y)):(rp>1.5&&rp<3.5&&y>uCorpo.w+.05)?.014:.002;}
    e+=aN*d;}
  vec4 h=vec4(e,1.);vec3 p=vec3(dot(a,h),dot(b,h),dot(c,h))*i1.w,n=vec3(dot(a.xyz,aN),dot(b.xyz,aN),dot(c.xyz,aN));float s=sin(i0.w),k=cos(i0.w);
  vP=vec3(p.x*k+p.z*s,p.y,-p.x*s+p.z*k)+i0.xyz;vN=vec3(n.x*k+n.z*s,n.y,-n.x*s+n.z*k);gl_Position=uVP*vec4(vP,1.);}`;
export const GENTE_F = CAB + `

#ifdef PELE_
in vec2 vU;uniform sampler2D uPele;
#endif
in vec3 vP,vN,vR;in vec4 vT;flat in vec4 vI,vC;out vec4 cor;uniform vec4 uCorpo,uOlhoR;uniform vec3 uOlhoM;
const vec3 PELE[7]=vec3[7](vec3(.56,.345,.255),vec3(.49,.285,.195),vec3(.42,.225,.135),vec3(.33,.145,.066),vec3(.225,.112,.062),vec3(.115,.056,.034),vec3(.060,.031,.021));
const vec3 CAB_[7]=vec3[7](vec3(.012,.009,.008),vec3(.032,.018,.011),vec3(.085,.043,.020),vec3(.26,.155,.060),vec3(.52,.43,.26),vec3(.27,.265,.26),vec3(.17,.035,.016));
const vec3 PAR[6]=vec3[6](vec3(.62,.60,.56),vec3(.02,.02,.025),vec3(.60,.36,.03),vec3(.03,.20,.30),vec3(.45,.06,.14),vec3(.05,.22,.09));
float lim(float d){return clamp(d/max(fwidth(d),1e-5)+.5,0.,1.);} // borda sem serrilhado
float faixa(float d,float w){return lim(w-abs(d));}
// parte de baixo: k 0 = cavada, 1 = larga
float calcinha(float k,float x,float y,float z){float tr=smoothstep(.03,-.05,z),s=mix(mix(.72,.22,k),mix(.50,.12,k),tr);return lim(y-(uCorpo.w-.115)-x*s)*lim(uCorpo.w+mix(.045,.11,k)-y)*step(vT.y,.02);}
void main(){
  vec3 N=normalize(vN),V=normalize(uCam-vP),pele=PELE[int(vI.x)],b,q=(vR-uOlhoM)*(.0297/abs(uOlhoR.x));q.x=abs(q.x);
  float br=.35,duro=30.,rp=vI.z,y=vR.y,x=abs(vR.x),z=vR.z,pano=0.,k=vC.w,so=vI.w,est=floor(vI.y/8.),ruido=texture(uRuido,vR.xy*1.7+so).r,ao=vT.x;vec3 cc=CAB_[int(mod(vI.y,8.))];
  if(vI.x<1.5)pele=mix(pele,vec3(.55,.20,.14),.45*step(.5,fract(so*7.))*smoothstep(uCorpo.x-.16,uCorpo.x,y)*smoothstep(.3,.7,ruido)); // queimadinho de sol
  b=pele;float temPele=0.;
#ifdef PELE_
  temPele=1.;if(vT.w<.3)b*=pow(texture(uPele,vU).rgb,vec3(2.2))/.42;
#endif
  if(vT.w>.8){float r=length(vR.xy-vec2(sign(vR.x)*abs(uOlhoR.x),uOlhoR.y))/uOlhoR.w;b=mix(vec3(.55,.52,.48),mix(vec3(.008),vec3(.05,.024,.012),smoothstep(.16,.24,r)),smoothstep(.52,.44,r))*mix(1.,.45,smoothstep(.1,.6,(vR.y-uOlhoR.y)/uOlhoR.w));br=1.2;duro=90.;}
  else if(vT.w>.3){if(q.z>-.035&&q.y<.055&&q.x<.075||q.z>.03)discard; // o rosto fica livre
    b=cc*(.6+.8*texture(uRuido,vec2(vR.x*9.+vR.z*5.,vR.y*.8)).b);br=.7;duro=14.;pano=.5;}
  else{
    // ---- roupa, desenhada no corpo de referencia: cai no lugar certo em qualquer corpo
    float veste=0.,sx=x-uCorpo.z,sy=y-uCorpo.y,fr=smoothstep(-.10,-.02,z),est2=fract(so*5.3),tronco=lim(.13-vT.y);vec3 c=vC.rgb;
    float calcao=lim(uCorpo.w+.085-y)*lim(mix(.20,1.05,smoothstep(.25,1.,k))-vT.z)*step(vT.y,.02);
    if(rp<.5)veste=k<.25?calcinha(.55+k,x,y,z):calcao;
    else if(rp>6.5){veste=max(lim(.12-vT.y)*lim(uCorpo.x-.03-.35*smoothstep(.16,.08,x)*.25-y)*lim(y-uCorpo.w-.05),calcao);if(y<uCorpo.w+.075)c=vec3(.50,.025,.02);} // salva-vidas
    else if(rp<1.5||rp>4.5){
      float w=.058+.030*k,cima;
      if(est2<.45){float u=clamp((sy+.055)/.15,0.,1.);cima=max(lim(w*(1.-u*.92)-abs(sx+.012*u))*step(-.055,sy)*lim(.095-sy)*fr,faixa(sy+.055,.006)*tronco);cima=max(cima,faixa(x-mix(uCorpo.z-.012,.045,clamp((sy-.08)/max(uCorpo.x-uCorpo.y-.08,.01),0.,1.)),.0045)*step(.07,sy)*lim(uCorpo.x-y)*step(vT.y,.5));}
      else if(est2<.65)cima=faixa(sy,mix(.020,.050+.012*k,fr))*tronco;
      else{cima=faixa(sy+.004,mix(.018,.060+.014*k,fr))*tronco;cima=max(cima,faixa(x-.085,.009+.007*k)*step(0.,sy)*step(vT.y,.55)*lim(uCorpo.x+.02-y));}
      if(rp<1.5){float costas=lim(mix(sy+.02,uCorpo.w+.17-y,step(.35,fract(so*3.1))*(1.-fr))),corpo=lim(sy<.02?1.:.02-sy)*lim(y-uCorpo.w)*tronco*mix(costas,1.,fr);
        if(fract(so*11.)<.3)corpo*=1.-lim(.055-abs(y-uCorpo.w-.17))*lim(x-.085); // recorte do lado
        veste=max(max(corpo,calcinha(.25+.6*k,x,y,z)),max(cima,faixa(x-.085,.012)*step(0.,sy)*step(vT.y,.55)*lim(uCorpo.x+.02-y)));}
      else{float jeans=rp>5.5?lim(uCorpo.w+.09-y)*lim(.21-vT.z)*step(vT.y,.02):0.;veste=max(cima,max(calcinha(k,x,y,z),jeans));if(jeans>.5)c=vec3(.10,.17,.27)*(.8+.5*ruido);}
    }
    else if(rp<3.5){float cam=lim(.55-vT.y)*lim(uCorpo.x-.01-y)*lim(y-uCorpo.w-.05);veste=max(cam,calcao);if(cam<.5)c=c.brg*.6+.02;}
    else veste=step(vT.y,1.93)*step(vT.z,1.88)*step(y,uCorpo.x+.01);
    if(rp<3.5||rp>4.5&&rp<5.5){ // estampas
      float e=fract(so*17.);vec3 c2=PAR[int(fract(so*29.)*6.)];
      if(e<.16)c=mix(c,c2,step(.5,fract(y*22.)));
      else if(e<.36)c=mix(c,c2,smoothstep(.50,.56,texture(uRuido,vec2(vR.x+z*.6,y)*3.1+so).g));
      else if(e<.50)c=mix(c,c2,lim(x-.135)*step(y,uCorpo.w+.09));
      else if(e<.58)c=mix(c,c2,smoothstep(-.10,.12,y-uCorpo.w));}
    if(temPele>.5&&(rp<.5&&k>.3||rp>1.5&&rp<3.5)){float dobra=texture(uRuido,vec2(vR.x*2.6+vR.z*2.2,vR.y*.7)+so).b-.5;N=normalize(N+vec3(dobra,-.2*dobra,dobra*.6)*.55*veste);} // pano solto faz dobra
    if(q.y<-.13){b=mix(b,c*(.88+.24*ruido),veste);br=mix(.35,.2,veste);duro=mix(30.,12.,veste);pano=veste;}
    else{float f=smoothstep(-.045,-.02,q.z);
      b=mix(b,cc*.8+.004,f*.75*smoothstep(.0045,.0015,abs(q.y-.0225+.11*abs(q.x-.039)))*step(.014,q.x)*step(q.x,.052));
      b=mix(b,mix(pele*vec3(.75,.45,.42),vec3(.42,.05,.06),step(.5,rp)*step(rp,1.5)*step(.6,est2)),f*.6*(1.-temPele*(1.-step(.5,rp)*step(rp,1.5)*step(.6,est2)))*smoothstep(.024,.020,q.x)*smoothstep(.008,.005,abs(q.y+.069)));b*=1.-.35*(1.-temPele)*f*smoothstep(.022,.014,length((q.xy-vec2(.0297,0.))*vec2(1.,1.6)));
      if(rp<.5&&fract(so*13.)<.45){float barba=smoothstep(-.040,-.056,q.y-.35*max(q.x-.03,0.))*smoothstep(-.075,-.045,q.z)*(1.-smoothstep(.026,.021,q.x)*smoothstep(.011,.007,abs(q.y+.069)));b=mix(b,cc,barba*mix(.30,.75,fract(so*23.))*(1.-temPele*.35*smoothstep(.35,.65,texture(uRuido,vR.xy*9.).b)));}
      float cab=clamp(lim(q.y-.060)+lim(-.052-q.z)*lim(q.y+.085),0.,1.);if(est>4.5&&est<5.5)cab*=lim(.045-q.y);
      vec3 h=cc*(.7+.6*texture(uRuido,vec2(vR.x*6.,vR.y*2.+vR.z*3.)*(est>1.5&&est<2.5?4.:1.)).b);if(est<.5){h=mix(pele,h,.62);if(temPele>.5)cab*=max(smoothstep(.055,.078,q.y+.012*ruido),lim(-.052-q.z)*smoothstep(-.085,-.06,q.y));}if(temPele>.5&&est>.5&&est<4.5)cab=max(smoothstep(.060,.082,q.y),lim(-.058-q.z)*lim(q.y+.07));
      if(est>5.5&&q.y>.050)h=mix(vC.brg*.9+.02,PAR[int(fract(so*41.)*6.)],step(.4,fract(so*37.)));
      if(rp!=2.&&fract(so*19.)<.30){float oc=f*smoothstep(.0185,.0165,length((q.xy-vec2(.030,-.002))*vec2(.85,1.15)))+f*step(abs(q.y-.004),.003)*step(q.x,.055);b=mix(b,vec3(.008),clamp(oc,0.,1.));br=mix(br,1.6,clamp(oc,0.,1.));}
      b=mix(b,h,cab);br=mix(br,.6,cab);duro=mix(duro,14.,cab);pano=cab*.6;}
    ao=mix(ao,1.,pano*.8);b*=mix(mix(.55,.93,pano),1.,vT.x);
  }
  float nl=dot(N,uSol),w=max(nl,0.);vec3 am=mix(vec3(dot(uAmb,vec3(.3,.5,.2)))*vec3(1.05,1.,.92),uAmb,.4);
  vec3 c=b*((am*(.80+.30*N.y)+uSolCor*uSol.y*.16*(.6-.4*N.y))*ao+uSolCor*w*.92);
  c+=uSolCor*step(0.,nl)*pow(max(dot(N,normalize(V+uSol)),0.),duro)*(duro+8.)/46.*.05*br+ceuBase(reflect(-V,N))*(.02+.16*pow(1.-max(dot(N,V),0.),5.))*br;
  cor=vec4(tom(nevoa(c,vP)),1.);}`;
const comPele=s=>s.replace(CAB,CAB+'#define PELE_\n');
export const PELE_V=comPele(GENTE_V),PELE_F=comPele(GENTE_F);
// Cabelo em malha: segue a cabeca e, no comprido, tambem as costas
export const CABELO_V = CAB + `
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=5)in vec4 i0;layout(location=6)in vec4 i1;layout(location=7)in vec4 i2;
uniform highp sampler2D uPoses;uniform vec4 uAj[3];uniform float uNuca;out vec3 vP,vN;out vec2 vU;flat out vec2 vI;
vec4 linha(int f,int l){return texelFetch(uPoses,ivec2(l+69*(f/768),f%768),0);}
vec4 osso(int l){return mix(linha(int(i1.x),l),linha(int(i1.y),l),i1.z);}
void main(){vec4 h=vec4(aP*2.,1.);h.xyz=vec3(dot(uAj[0],h),dot(uAj[1],h),dot(uAj[2],h));float w=smoothstep(uNuca-.10,uNuca+.05,h.y);
  vec4 a=mix(osso(6),osso(12),w),b=mix(osso(7),osso(13),w),c=mix(osso(8),osso(14),w);vec3 p=vec3(dot(a,h),dot(b,h),dot(c,h))*i1.w,n=vec3(dot(a.xyz,aN),dot(b.xyz,aN),dot(c.xyz,aN));float s=sin(i0.w),k=cos(i0.w);
  vU=aU;vI=i2.yw;vP=vec3(p.x*k+p.z*s,p.y,-p.x*s+p.z*k)+i0.xyz;vN=vec3(n.x*k+n.z*s,n.y,-n.x*s+n.z*k);gl_Position=uVP*vec4(vP,1.);}`;
export const CABELO_F = CAB + `
in vec3 vP,vN;in vec2 vU;flat in vec2 vI;out vec4 cor;uniform sampler2D uPele;
const vec3 CAB_[7]=vec3[7](vec3(.012,.009,.008),vec3(.032,.018,.011),vec3(.085,.043,.020),vec3(.26,.155,.060),vec3(.52,.43,.26),vec3(.27,.265,.26),vec3(.17,.035,.016));
void main(){vec4 t=texture(uPele,vU);if(t.a<.42)discard;vec3 N=normalize(vN),V=normalize(uCam-vP);if(dot(N,V)<0.)N=-N;
  vec3 b=CAB_[int(mod(vI.x,8.))]*(.25+1.7*t.r*t.r*1.6);float nl=dot(N,uSol),w=max(nl*.8+.2,0.);vec3 am=mix(vec3(dot(uAmb,vec3(.3,.5,.2)))*vec3(1.05,1.,.92),uAmb,.4);
  vec3 c=b*(am*(.72+.35*N.y)+uSolCor*w*.85);c+=uSolCor*step(0.,nl)*pow(max(dot(N,normalize(V+uSol)),0.),16.)*.05*t.r*(.3+b);
  cor=vec4(tom(nevoa(c,vP)),1.);}`;
// Pessoa com textura: mesmos ossos e poses da multidao
export const PESSOA_V = CAB + `
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in uvec4 aO;layout(location=3)in vec4 aW;layout(location=4)in vec2 aU;layout(location=5)in vec4 i0;layout(location=6)in vec4 i1;
uniform highp sampler2D uPoses;uniform vec4 uFoto[69];out vec3 vP,vN;out vec2 vU; // uFoto: da pose da foto para a de descanso, por osso
vec4 linha(int f,int l){return texelFetch(uPoses,ivec2(l+69*(f/768),f%768),0);}
void main(){vec4 h=vec4(aP*2.,1.);vec3 p=vec3(0.),n=p;for(int i=0;i<4;i++){if(aW[i]<.01)continue;int k=int(aO[i])*3;
    vec4 a=mix(linha(int(i1.x),k),linha(int(i1.y),k),i1.z),b=mix(linha(int(i1.x),k+1),linha(int(i1.y),k+1),i1.z),c=mix(linha(int(i1.x),k+2),linha(int(i1.y),k+2),i1.z);
    vec4 q=vec4(dot(uFoto[k],h),dot(uFoto[k+1],h),dot(uFoto[k+2],h),1.);vec3 m=vec3(dot(uFoto[k].xyz,aN),dot(uFoto[k+1].xyz,aN),dot(uFoto[k+2].xyz,aN));p+=aW[i]*vec3(dot(a,q),dot(b,q),dot(c,q));n+=aW[i]*vec3(dot(a.xyz,m),dot(b.xyz,m),dot(c.xyz,m));}
  p*=i1.w;float s=sin(i0.w),k=cos(i0.w);vU=aU;
  vP=vec3(p.x*k+p.z*s,p.y,-p.x*s+p.z*k)+i0.xyz;vN=vec3(n.x*k+n.z*s,n.y,-n.x*s+n.z*k);gl_Position=uVP*vec4(vP,1.);}`;
export const PESSOA_F = CAB + `
in vec3 vP,vN;in vec2 vU;out vec4 cor;uniform sampler2D uPele;
void main(){vec3 N=normalize(vN),V=normalize(uCam-vP),b=pow(texture(uPele,vU).rgb,vec3(2.2))*.86;float nl=dot(N,uSol),w=max(nl,0.);vec3 am=mix(vec3(dot(uAmb,vec3(.3,.5,.2)))*vec3(1.05,1.,.92),uAmb,.4);
  vec3 c=b*(am*(.80+.30*N.y)+uSolCor*uSol.y*.16*(.6-.4*N.y)+uSolCor*w*.92);
  c+=uSolCor*step(0.,nl)*pow(max(dot(N,normalize(V+uSol)),0.),24.)*.035*.35+ceuBase(reflect(-V,N))*(.02+.16*pow(1.-max(dot(N,V),0.),5.))*.3;
  cor=vec4(tom(nevoa(c,vP)),1.);}`;
export const SOMBRA_V = CAB + `
layout(location=0)in vec4 aI;layout(location=1)in float aB;uniform vec2 uRumoS;out vec2 vU;
void main(){vU=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:-1.);vec2 d=uRumoS*vU.x*aI.w+vec2(-uRumoS.y,uRumoS.x)*vU.y*aB;gl_Position=uVP*vec4(aI.x+d.x,aI.y+d.y*.028+.02,aI.z+d.y,1.);gl_Position.z-=.0004*gl_Position.w;}`;
export const SOMBRA_F = CAB + `in vec2 vU;out vec4 cor;uniform float uForca;void main(){float r=length(vU);cor=vec4(.03,.03,.045,uForca*smoothstep(1.,.45,r));}`;
