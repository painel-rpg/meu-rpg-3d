import {I,random,rgb} from './geometry.js';
const common=`#version 300 es
precision highp float;
uniform sampler2D noiseMap;
uniform vec3 eye, haze, zenith, fire;
uniform float time, quality;
uniform mat3 ray;
const vec3 sun=vec3(.162,.214,-.963);
float noise(vec2 p){return texture(noiseMap,(p+.5)/256.).r;}
float clouds(vec2 p){
  mat2 r=mat2(.8,.6,-.6,.8);
  float a=.49*noise(p);
  p=r*p*2.1;
  a+=.27*noise(p);
  p=r*p*2.2;
  a+=.14*noise(p);
  return a+.07*noise(r*p*2.3)+.03*noise(p*4.7);
}
`;
const skyV=common+`
out vec3 dir;
void main(){
  vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  dir=ray*vec3(p,1.);
  gl_Position=vec4(p,.99999,1.);
}`;
const skyF=common+`
in vec3 dir;
out vec4 result;
void main(){
  vec3 d=normalize(dir);
  float altitude=max(.0,d.y);
  float dist=length(d-normalize(sun));
  vec2 plane=d.xz/(altitude+.13)*2.5;
  float n=clouds(plane+time*.033);
  float m=clouds(plane*3.3-time*.045);
  float veil=smoothstep(.30,.69,.76*n+.24*m);
  vec3 col=mix(haze,zenith,smoothstep(-.09,.69,altitude));
  col=mix(col,zenith*.67,veil*.86);
  col+=fire*(.20+.6*m)*exp(-3.4*dist)*(1.-veil*.89);
  col+=haze*.19*smoothstep(.48,.65,m)*smoothstep(.44,.61,n);
  vec2 uv=vec2(dot(d,normalize(vec3(.963,0,.162))),d.y-.214);
  float angle=atan(uv.y,uv.x);
  float corona=noise(vec2(angle*21.,time*.25))*.45+.55;
  float delta=abs(dist-.088);
  col+=fire*(.34*exp(-delta*17.)+1.85*exp(-delta*123.*corona)+1.35*exp(-delta*590.))*corona;
  col+=fire*max(0.,1.-dist*3.)*pow(abs(cos(angle*23.+m*4.)),16.)*.065;
  col=mix(vec3(.048,.029,.049)+fire*.027*(n+.5),col,smoothstep(.082,.089,dist));
  col+=vec3(1.,.94,.76)*.97*exp(-delta*580.);
  col+=fire*.09*exp(-abs(uv.y)*160.-dist*3.);
  col+=.44*step(.994,noise(floor(d.xy*580.)))*smoothstep(.27,.59,altitude)*(1.-veil);
  col=mix(mix(haze,zenith,.34),col,smoothstep(-.08,.115,d.y));
  result=vec4(col,1.);
}`;
const meshV=common+`
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 tint;
layout(location=3) in float kind;
layout(location=4) in float bone;
uniform mat4 vp, bones[32];
uniform int skinned;
out vec3 p,n,c;
out vec2 uv;
flat out int k;
void main(){
  p=pos;n=normal;c=tint;k=int(kind+.1);uv=normal.xy;
  if(skinned==1){
    mat4 m=bones[int(bone+.1)];
    p=(m*vec4(pos,1.)).xyz;
    n=mat3(m)*normal;
  }
  if(k==3){
    p.x+=sin(p.z*1.9+time*2.6+p.x)*.16*max(0.,p.y);
    c*=.32+min(1.,p.y*2.);
  }
  if(k==9)p.z+=.17*sin(time*2.5+p.x+p.y*1.8);
  if(k==8){
    p+=normalize(ray[0])*normal.x*normal.z+normalize(ray[1])*normal.y*normal.z;
  }
  gl_Position=vp*vec4(p,1.);
}`;
const meshF=common+`
in vec3 p,n,c;
in vec2 uv;
flat in int k;
uniform vec4 shadow[4],lamp,orb;
uniform vec3 aura;
uniform float hit;
out vec4 result;
void main(){
  if(k==8){
    float r=dot(uv,uv);
    result=vec4(c*max(0.,exp(-r*4.6)-.011),1.);
    return;
  }
  if(k==7){result=vec4(c,1.);return;}
  vec3 v=eye-p;
  float l=length(v);
  v/=max(.001,l);
  vec3 N=normalize(n);
  if(dot(v,N)<0.)N=-N;
  vec3 col=c;
  float facing=max(0.,dot(N,v)),rim=1.-facing;
  float light=max(.0,dot(N,normalize(vec3(.47,.63,-.62))));
  float spec=max(0.,dot(N,normalize(v+vec3(.47,.63,-.62))));
  vec3 albedo=col;
  float ao=1.;
  if(k==5||k==0||k==10){
    vec2 q=p.xz+vec2(.5,1.)*p.y;
    float rough=noise(q*3.)*.43+noise(q*11.)*.31+noise(q*47.)*.26;
    albedo*=.51+.88*rough+.32*(noise(q*.45)-.5);
    if(k==5||k==10){
      float pool=smoothstep(.52,.72,noise(q*.64)*.7+rough*.3);
      vec3 refl=reflect(-v,N);
      albedo+=mix(haze,fire,.6)*pow(max(dot(refl,sun)+.035*(rough-.54),0.),32.)*(.11+pool*.52);
      albedo+=haze*rim*rim*(.065+.32*pool);
      if(k==10)albedo+=haze*.12*sin(p.z*22.+time*2.+rough*4.);
    }
    if(p.y<.16){
      for(int i=0;i<4;i++){
        vec4 s=shadow[i];
        vec2 d=(p.xz-s.xy)/max(.1,s.z);
        float x=dot(d,d),y=length((d+vec2(.45,-.7))*vec2(1.,.54));
        ao*=1.-s.w*(.56*exp(-x*3.)+.38*exp(-y*y*2.));
      }
    }
  }
  vec3 ambient=vec3(.321,.396,.55)+.21*N.y+haze*.11;
  vec3 key=mix(vec3(1.,.86,.66),fire,.5);
  col=albedo*(ambient+key*light*.73+vec3(.21,.23,.28)*max(0.,dot(N,vec3(-.69,.51,.49))));
  if(k==1){
    float scratches=noise(vec2(dot(p,vec3(8.,-98.,4.)),p.z*30.));
    col*=.85+scratches*.24;
    col+=key*pow(spec,19.)*.8+vec3(.43,.52,.7)*pow(max(0.,dot(N,normalize(v+vec3(-.7,.66,.2)))),35.)*.57;
    col+=key*rim*rim*(.13+light*.55)+vec3(.075,.09,.12)*smoothstep(.4,.55,N.y);
  }
  if(k==2||k==9)col+=col*(.44*rim+.13*noise(p.xy*142.));
  col+=key*pow(rim,3.)*.22*light;
  if(k==4)col=c*1.19;
  else{
    vec3 a=lamp.xyz-p,b=orb.xyz-p;
    col+=(vec3(1.,.46,.09)*lamp.w/(.65+dot(a,a))+aura*orb.w/(.72+dot(b,b)))*(.12+albedo)*.46;
  }
  col*=ao;
  if(k!=4){
    col*=vec3(.86,.90,1.);
    col=col/(vec3(.89)+col*.39);
    col=pow(max(col,vec3(.0)),vec3(1.15));
  }
  col+=vec3(1.,.57,.31)*hit;
  float fog=1.-exp(-max(0.,l-4.)*(.019+.013*exp(-max(p.y,0.)*.23)));
  vec3 air=mix(haze,zenith,.58+smoothstep(0.,31.,p.y)*.33);
  air+=fire*.18*pow(max(0.,dot(-v,sun)),9.);
  col=mix(col,air,fog);
  result=vec4(col,1.);
}`;

export class Renderer{
  constructor(canvas){
    const g=this.gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
    if(!g)throw Error('WebGL 2 indisponível. Atualize o Android System WebView.');
    const program=(vs,fs)=>{
      const p=g.createProgram();
      for(const [type,src] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){
        let h=g.createShader(type);
        g.shaderSource(h,src);g.compileShader(h);
        if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(h));
        g.attachShader(p,h);g.deleteShader(h);
      }
      g.linkProgram(p);
      if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
      return {p,loc:{}};
    };
    this.sky=program(skyV,skyF);this.main=program(meshV,meshF);
    const rand=random(9367);
    g.bindTexture(g.TEXTURE_2D,g.createTexture());
    g.texImage2D(g.TEXTURE_2D,0,g.R8,256,256,0,g.RED,g.UNSIGNED_BYTE,Uint8Array.from({length:65536},()=>rand()*256));
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
    this.fx=this.upload(new Float32Array(0));
    this.matrices=new Float32Array(32*16);
  }
  upload(data,target){
    const g=this.gl,o=target||{vao:g.createVertexArray(),buf:g.createBuffer()};
    g.bindVertexArray(o.vao);g.bindBuffer(g.ARRAY_BUFFER,o.buf);
    g.bufferData(g.ARRAY_BUFFER,data,target?g.DYNAMIC_DRAW:g.STATIC_DRAW);
    if(!target)[3,3,3,1,1].forEach((s,i)=>{
      g.enableVertexAttribArray(i);g.vertexAttribPointer(i,s,g.FLOAT,false,44,[0,12,24,36,40][i]);
    });
    o.n=data.length/11;return o;
  }
  drop(o){if(o){this.gl.deleteBuffer(o.buf);this.gl.deleteVertexArray(o.vao)}}
  loc(name){
    const {loc,p}=this.pass;
    if(!(name in loc))loc[name]=this.gl.getUniformLocation(p,name);
    return loc[name];
  }
  start(camera,theme,t,shadows,lamp,orb,aura){
    const g=this.gl;
    g.viewport(0,0,g.drawingBufferWidth,g.drawingBufferHeight);
    g.clear(g.DEPTH_BUFFER_BIT);g.disable(g.DEPTH_TEST);
    for(const pass of [this.sky,this.main]){
      this.pass=pass;g.useProgram(pass.p);
      g.uniformMatrix3fv(this.loc('ray'),false,camera.ray);
      g.uniform1f(this.loc('time'),t);
      for(const key of ['zenith','fire','haze'])g.uniform3fv(this.loc(key),rgb(theme[key]));
      if(pass===this.sky){g.bindVertexArray(null);g.drawArrays(g.TRIANGLES,0,3)}
    }
    g.enable(g.DEPTH_TEST);
    g.uniformMatrix4fv(this.loc('vp'),false,camera.vp);
    g.uniform3fv(this.loc('eye'),camera.eye);
    g.uniform4fv(this.loc('shadow[0]'),shadows);
    g.uniform4fv(this.loc('lamp'),lamp);g.uniform4fv(this.loc('orb'),orb);
    g.uniform3fv(this.loc('aura'),rgb(aura));
  }
  draw(o,bones,flash=0){
    const g=this.gl;
    g.uniform1f(this.loc('hit'),flash);g.uniform1i(this.loc('skinned'),bones?1:0);
    if(bones){
      for(let i=0;i<bones.length;i++)this.matrices.set(bones[i]||I,i*16);
      g.uniformMatrix4fv(this.loc('bones[0]'),false,this.matrices);
    }
    g.bindVertexArray(o.vao);g.drawArrays(g.TRIANGLES,0,o.n);
  }
  particles(batch){
    const g=this.gl;
    g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.depthMask(false);
    this.draw(this.upload(batch.data(),this.fx));
    g.depthMask(true);g.disable(g.BLEND);
  }
}
