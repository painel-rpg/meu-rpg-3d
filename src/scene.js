import {Mesh,view,random,point,add,mul,sub,polar,hypot,clamp,max,min,sin,cos,PI,TAU,shade,abs,tr} from './geometry.js';
import {Renderer} from './renderer.js';
import {knight,pose} from './knight.js';
import {scenery,grace} from './world.js';
import {dist} from './game.js';

function glow(mesh,p,r,col){
  const c=shade(col,1);
  for(let [x,y] of [[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]])mesh.vert(p,[x,y,r],c,8);
}
export class Scene{
  constructor(canvas){
    this.canvas=canvas;this.r=new Renderer(canvas);this.effects=new Mesh();
    const rand=random(799);
    this.ash=Array.from({length:240},()=>[rand()*41-20,rand()*11,rand()*35-16,rand()]);
    this.turn=0;this.zoom=0;this.preview=false;this.models=[];
  }
  load(game){
    const r=this.r;
    if(this.w!==game.w||this.detail!==game.opt.detail){
      this.w=game.w;this.detail=game.opt.detail;
      r.drop(this.stage);this.stage=r.upload(scenery(this.w,this.detail));
    }
    for(let i=0;i<4;i++){
      const style=game.actors[i].style,key=JSON.stringify(style);
      if(this.models[i]?.key===key)continue;
      r.drop(this.models[i]);const mesh=r.upload(knight(style));
      mesh.key=key;this.models[i]=mesh;
    }
  }
  camera(g,t,preview){
    const {width,height}=this.canvas,aspect=width/height,p=g.p;
    if(preview){
      const x=1.435*aspect/2;
      const hero={...p,x,z:11.3,yaw:2.68+.07*sin(t*.45)+this.turn};
      return [view([0,1.15,14.68],[0,1.13,11],.81,aspect),[hero]];
    }
    const punch=g.opt.shake?g.shake:0;
    const close=g.lock?clamp((5.1-dist(g.lock,p))/3):0;
    this.zoom+=(close-this.zoom)*.13;
    const pitch=g.pitch+this.zoom*.123;
    const len=5.06+this.zoom*.66;
    const focus=[p.x,1.19+.16*this.zoom,p.z];
    const offset=polar(len*cos(pitch),g.yaw,len*sin(pitch));
    const eye=add(focus,offset);
    eye[1]=max(.64,eye[1]);eye[0]+=punch*sin(t*173);eye[1]+=punch*cos(t*156);
    const aim=add(focus,polar(-1.2,g.yaw,-.13));
    // Keep the camera inside the colonnade when the player retreats to the edge.
    let d=hypot(eye[0],eye[2]);
    if(d>16.43){
      let f=16.43/d;
      eye[0]*=f;eye[2]*=f;
      eye[1]+=min(1.5,(d-16.43)*.59);
    }
    const center=polar(.34,g.yaw+PI/2);
    return [view(add(eye,center),add(aim,center),.947,aspect),g.actors];
  }
  combat(g,a,b,t){
    const fx=this.effects,w=g.w,enemy=a!==g.p;
    const tone=enemy?w.fire:g.magic.color;
    const grip=point(b[13],[0,0,-.24]),tip=point(b[13],[0,0,-1.5]);
    if(enemy&&a.at&&a.t<a.at&&a.hp>0){
      const u=clamp(a.t/a.at),red=shade(0xff4c28,.24+.72*u);
      const arc=g.arc(a),r=g.reach(a),from=a.yaw+PI-arc;
      fx.ring(a.x,.024,a.z,r-.075,.078,red,7,48,from,from+arc*2);
      fx.ring(a.x,.022,a.z,r*u,.026,red,7,42,from,from+arc*2);
      if(arc<PI)for(const angle of [from,from+arc*2]){
        const pos=[a.x,.023,a.z];
        fx.tri(pos,add(pos,polar(r,angle)),add(pos,polar(r,angle+.018)),red,7);
      }
      glow(fx,tip,.5+u*.76,red);glow(fx,tip,.16,0xffdc89);
    }
    if(a.at&&abs(a.t-a.at)<.217&&!['heal','magic'].includes(a.act)){
      const last=a.trail[a.trail.length-1];
      if(!last||last.t!==a.t)a.trail.push({tip,grip,t:a.t});
      while(a.trail[0]&&a.t-a.trail[0].t>.116)a.trail.shift();
      for(let i=1;i<a.trail.length;i++){
        const s=a.trail[i-1],e=a.trail[i],f=i/a.trail.length;
        fx.quad(s.grip,s.tip,e.tip,e.grip,shade(tone,.32*f),7);
        fx.beam(s.tip,e.tip,.015,.017,shade(tone,.91*f),7,4);
      }
      glow(fx,tip,.52,shade(tone,.61));
    }
    if(!enemy&&['heal','magic'].includes(a.act)){
      const color=a.act==='heal'?0xffbe4b:tone;
      for(let i=0;i<16;i++){
        let v=t*5+i*.72;
        glow(fx,[a.x+.49*sin(v),.16+(i/10+t*2)%1.72,a.z+.49*cos(v)],.097,color);
      }
      glow(fx,point(b[3],[0,-.31,-.19]),.88,color);
    }
    if(a.phase===2)glow(fx,point(b[1],[0,.1,-.21]),1,shade(tone,.57));
  }
  render(g,t,preview){
    const w=g.w,r=this.r,fx=this.effects;
    fx.n=0;
    const [cam,actors]=this.camera(g,t,preview);this.cam=cam;
    const shadows=Array(16).fill(0);
    actors.forEach((a,i)=>shadows.splice(i*4,4,a.x,a.z,a.scale,clamp(a.hp?1:2-a.t)));
    const hero=actors[0],lamp=[grace.x,1.31,grace.z,2.31+.28*sin(t*7)+.16*sin(t*13)];
    let orb=[hero.x+1.3,2,hero.z+1.5,preview?1.17:0],color=0xffce92;
    if(!preview){
      if(g.shots.length){const o=g.shots[0];orb=[o.x,1,o.z,2];color=o.color}
      else if(g.boss.phase===2){orb=[g.boss.x,2,g.boss.z,2.34];color=w.fire}
    }
    r.start(cam,w,t,shadows,lamp,orb,color);
    r.draw(this.stage);
    actors.forEach((a,i)=>{
      if(!a.hp&&a.t>2.1)return;
      const bones=pose(a,t,preview);
      r.draw(this.models[i],bones,a.flash*3.8);
      if(!preview)this.combat(g,a,bones,t);
    });
    for(let i=0;i<(this.detail?210:81);i++){
      const [x,y,z,u]=this.ash[i],snow=w.i===6;
      let h=(y+t*(snow?-.86:.34)*(.6+u)+110000)%11;
      glow(fx,[x+.4*sin(t+u*23),h,z+cos(x+t*.34)],.024+.045*u,shade(snow?0xcedfff:w.fire,.69+.28*sin(t*4+x)));
    }
    const center=[grace.x,1.22,grace.z];
    glow(fx,center,1.29,0xff862a);
    for(let i=0;i<37;i++){
      const u=(t*1.2+i/37)%1;
      const p=add(center,polar(.18*(1-u),u*4+i*2,u*.98-.34));
      glow(fx,p,(1-u)*.215,shade(0xffbb38,.63));
    }
    if(!preview){
      if(!g.s.read.includes(w.i)){
        const o=w.relic,h=1.38+.15*sin(2*t),c=0xffecac;
        glow(fx,[o.x,h,o.z],.85,shade(c,.55));
        fx.at(tr(o.x,h,o.z,t),()=>{
          fx.lathe(0,0,0,[[-.56,0],[0,.17],[.56,0]],c,7,4);
          fx.at(tr(0,0,0,0,PI*.5),()=>fx.ring(0,0,0,.48,.018,c,7,24));
        });
        fx.ring(o.x,.023,o.z,.61,.024,c,7,28);
      }
      if(g.s.lost?.region===g.s.region){
        const o=g.s.lost;
        fx.ring(o.x,.026,o.z,.42,.037,0x9cffff,7,27);
        for(let i=0;i<17;i++)glow(fx,add([o.x,0,o.z],polar(.14,i*2+t,(i*.09+t)%1.58)),.31,0x289cda);
      }
      for(const o of g.shots){
        const p=[o.x,1.03,o.z];
        glow(fx,p,1.25,o.color);glow(fx,p,.44,0xffffff);
        for(let j=1;j<=6;j++)glow(fx,add(p,polar(.18*j,o.yaw)),.32-j*.026,shade(o.color,1-j*.14));
      }
      for(const o of g.fx){
        const p=[o.x,o.y,o.z];
        fx.beam(p,sub(p,mul([o.vx,o.vy,o.vz],.056)),.022,0,o.color,7,4);
        glow(fx,p,.197,shade(o.color,.7*(1-o.t/o.dur)));
      }
    }
    r.particles(fx);
    return cam;
  }
}
