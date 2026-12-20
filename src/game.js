import {abs,min,max,atan2,PI,cos,sin,clamp,hypot,smooth,random} from './geometry.js';
import {costume,foeStyle} from './knight.js';
import {worlds,radius,grace} from './world.js';
import {CHARACTERS} from './lore/characters.js';
import {MAGIC_SCHOOLS} from './lore/magicSchools.js';
export const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z),heading=(a,b)=>atan2(a.x-b.x,a.z-b.z);
const diff=(a,b)=>atan2(sin(a-b),cos(a-b));
const turn=(a,b,v)=>a+diff(b,a)*clamp(v);
const actions={
  // duration, impact, stamina, damage, reach
  light:[.54,.245,18,30,2.52],heavy:[1.04,.594,33,61,2.95],roll:[.666,0,23],
  heal:[1.14,.732,0],magic:[.86,.48,18],hurt:[.295,0,0],stun:[1.27,0,0],dead:[1.35,0,0],
  sweep:[1.49,.81,0,23,2.35],smash:[1.91,1.19,0,35,2.49],stab:[1.37,.773,0,26,2.94],burst:[2.28,1.42,0,32,4.2]
};
const patterns=[
  ['sweep','smash','stab'],['stab','burst','sweep'],['smash','sweep','smash','stab'],
  ['stab','stab','sweep','burst'],['burst','sweep','stab','burst'],['sweep','stab','sweep','smash'],
  ['smash','burst','stab','smash'],['burst','stab','smash','sweep','stab']
];
export const fresh=()=>({characterId:'vandaya',helm:-1,dye:0,fragments:0,level:0,vigor:0,power:0,spirit:0,region:0,unlocked:0,cleared:[],lost:null,started:false,read:[]});
export const preferences=()=>({music:44,sfx:76,sensitivity:55,shake:1,haptics:1,detail:1,autoLock:1,
  layout:{},opacity:82,size:100,labels:1,hints:1,contrast:0,limit:60});
export function actor(x,z,scale,style,hp,seed){
  return {x,z,style,scale,hp,maxHp:hp,seed,yaw:PI,walk:0,stride:0,act:'idle',dur:1,t:0,at:0,combo:0,
    block:0,flash:0,cool:.25,poise:0,engaged:false,index:0,phase:1,inv:0,trail:[],hit:false};
}
function begin(a,act,speed=1){
  a.act=act;a.t=0;a.hit=false;
  const [duration,at]=actions[act]||[1,0];
  a.dur=duration/speed;a.at=at/speed;
  a.trail.length=0;
}
function move(a,yaw,d){
  a.x-=sin(yaw)*d;a.z-=cos(yaw)*d;
}
function constrain(a){
  const l=hypot(a.x,a.z);
  if(l>radius){a.x*=radius/l;a.z*=radius/l}
  const d=dist(a,grace);
  if(d<.8)move(a,heading(grace,a),.8-d);
}
export class Game{
  constructor(save=fresh(),opt=preferences(),emit=()=>{}){
    this.s=save;this.opt=opt;this.emit=emit;this.clock=0;this.rand=random(16);this.spawn();
  }
  spawn(){
    const s=this.s,w=this.w=worlds[s.region],hero=CHARACTERS[s.characterId];
    this.school=hero.school;this.magic=MAGIC_SCHOOLS[this.school];
    this.p=actor(0,11.75,1,costume(s.characterId,s.helm,s.dye),hero.hp+14*s.vigor,0);
    const p=this.p;
    p.yaw=0;p.mp=p.maxMp=hero.fp+11*s.spirit;p.st=p.maxSt=hero.stamina+4*s.vigor;
    p.flasks=3+Math.floor(s.unlocked/3);p.combo=-1;
    this.yaw=0;this.pitch=.205;this.lock=null;this.manual=0;this.preventLock=false;
    this.guardTime=0;this.regen=0;this.chain=0;this.freeze=0;this.shake=0;this.fade=0;
    this.over='';this.queue=null;this.fx=[];this.shots=[];this.texts=[];
    const hp=340+w.i*69;
    this.boss=actor(0,-6,1.48+(w.i===7?.16:0),foeStyle(w,true),hp,4);
    this.boss.boss=true;this.boss.name=w.boss;
    this.enemies=[];
    for(let i=0;i<2;i++){
      const e=actor(i?4:-2.8,i?-.7:4.55,1.02,foeStyle(w,false),72+14*w.i,i+1);
      e.name=i?'Vigia do selo':'Sentinela';e.index=i;
      this.enemies.push(e);
    }
    this.enemies.push(this.boss);
    this.actors=[p,...this.enemies];
  }
  get cost(){return 90+this.s.level*25}
  upgrade(stat){
    if(!['vigor','power','spirit'].includes(stat)||this.s.fragments<this.cost)return false;
    this.s.fragments-=this.cost;this.s.level++;this.s[stat]++;
    this.spawn();this.emit('save');this.emit('up');return true;
  }
  get graceNear(){return dist(this.p,grace)<2.92&&!this.enemies.some(e=>e.hp>0&&e.engaged&&dist(this.p,e)<6)}
  get next(){return worlds[(this.s.region+1)%8]}
  target(range=20){
    let best,score=Infinity;
    for(const e of this.enemies){
      const d=dist(this.p,e);
      if(e.hp<=0||d>range)continue;
      let q=d+.75*abs(diff(heading(this.p,e),this.yaw));
      if(q<score){score=q;best=e}
    }
    return best;
  }
  aim(dx,dy){
    this.yaw-=dx*this.opt.sensitivity*.022;this.pitch=clamp(this.pitch+dy*.9,-.18,.69);
    if(abs(dx)>.002){this.manual=1.1;this.lock=null}
  }
  press(key){
    if(this.over||this.p.hp<=0)return;
    if(key==='lock'){
      if(this.lock){this.lock=null;this.preventLock=true;this.emit('note','Mira livre')}
      else{this.lock=this.target();this.manual=0;this.preventLock=false;this.emit('note',this.lock?.name||'Nenhum alvo')}
    }else if(key==='rest'){
      if(this.graceNear)this.emit('rest');
    }else if(['heavy','light','roll','heal','magic'].includes(key))this.queue={key,until:this.clock+.31};
  }
  burst(a,color,count=13,h=1,force=1){
    for(let i=0;i<count;i++){
      const v=this.rand()*6.28,d=(1+this.rand()*3)*force;
      this.fx.push({x:a.x,y:h,z:a.z,vx:cos(v)*d,vz:sin(v)*d,vy:this.rand()*5*force,dur:.23+this.rand()*.44,t:0,color});
    }
  }
  number(a,text,color){
    this.texts.push({x:a.x,y:1.89*a.scale,z:a.z,t:0,text,color});
  }
  tryAction(dir,amount){
    const p=this.p,q=this.queue;
    if(!q)return;
    if(this.clock>q.until){this.queue=null;return}
    const k=q.key;
    if(p.act!=='idle'&&!(k==='roll'&&p.hit&&p.t>p.at+.135&&['heavy','light','magic'].includes(p.act)))return;
    this.queue=null;
    const cost=actions[k][2];
    if(cost>p.st){this.emit('note','Sem vigor');return}
    if(k==='magic'&&p.mp<this.magic.fpCost){this.emit('note','Foco insuficiente');return}
    if(k==='heal'&&(!p.flasks||p.hp===p.maxHp&&p.mp===p.maxMp)){
      this.emit('note',!p.flasks?'Frascos vazios':'Vida e foco completos');return;
    }
    p.st-=cost;this.regen=.55;p.block=0;
    let target=this.lock||this.target(k==='magic'?22:4.7);
    if(k==='roll'){
      p.yaw=amount>.1?dir:(this.lock?p.yaw+PI:this.yaw);this.emit('roll');
    }else if(k!=='heal'){
      if(target&&target.hp>0){
        p.yaw=heading(p,target);
        if(!this.preventLock&&this.opt.autoLock)this.lock=target;
      }else p.yaw=amount>.1?dir:this.yaw;
    }
    if(k==='light'){p.combo=this.chain>0?(p.combo+1)%3:0;this.chain=.96}
    else{p.combo=-1;this.chain=0}
    begin(p,k);
    if(k==='magic'){p.mp-=this.magic.fpCost;this.emit('cast')}
    if(k==='heal')this.emit('flask');
  }
  kill(a){
    begin(a,'dead');
    const s=this.s;
    if(a===this.p){
      s.lost=s.fragments?{x:a.x,z:a.z,amount:s.fragments,region:s.region}:null;
      s.fragments=0;this.over='death';this.emit('death');
    }else{
      const reward=a.boss?250+this.w.i*65:40+this.w.i*12;
      s.fragments+=reward;this.number(a,'+'+reward,'#ffe096');
      if(a===this.lock)this.lock=null;
      this.burst(a,0xffbb55,26,1.2,1.5);
      if(a.boss){
        if(!s.cleared.includes(s.region))s.cleared.push(s.region);
        s.unlocked=max(s.unlocked,min(7,s.region+1));
        this.over='win';this.emit('win');
      }
    }
    this.emit('save');
  }
  damage(e,amount,poise,source=this.p){
    if(e.hp<=0||this.over)return;
    const p=this.p;
    if(e===p){
      if(p.inv>0||p.act==='roll'&&p.t>.042&&p.t<.478)return;
      const block=this.guarding&&p.act==='idle'&&abs(diff(p.yaw,heading(p,source)))<1.57;
      if(block&&this.guardTime<=.205&&source.act!=='burst'){
        begin(source,'stun');source.poise=0;p.st=min(p.maxSt,p.st+21);
        this.burst(source,0xffe49c,31);this.emit('parry');this.emit('note','Aparo perfeito');
        this.shake=.11;this.freeze=.088;return;
      }
      if(block&&p.st>=amount*.86){
        p.st-=amount*.86;this.regen=.64;amount*=.12;this.burst(p,0xffd965);
        this.emit('block');this.shake=.06;
      }else{
        if(block){p.st=0;this.regen=1;this.emit('note','Guarda quebrada')}
        if(p.act!=='heavy'||p.t<.26)begin(p,block?'stun':'hurt');
        this.shake=.175;this.emit('pain');this.burst(p,0xeb322c);this.fade=.47;
        move(p,heading(source,p),.34);
      }
      p.inv=.39;
    }else{
      e.engaged=true;
      if(e.act==='stun')amount*=1.56;
      if(!e.boss&&cos(e.yaw-heading(e,p))<-.5)amount*=1.34;
      e.poise+=poise;
      if(e.poise>=(e.boss?104:38)){
        begin(e,e.boss?'stun':'hurt');e.poise=0;
      }
      move(e,heading(p,e),e.boss?.07:.23);
      this.burst(e,this.magic.color,13,e.scale);
      this.freeze=poise>=45?.074:.045;this.shake=.066;this.emit('hit');
    }
    amount=Math.round(amount);
    this.number(e,'−'+amount,e===p?'#ff8e76':'#fff2ce');
    e.hp=max(0,e.hp-amount);e.flash=.16;
    if(!e.hp)this.kill(e);
  }
  impact(a){
    const p=this.p,k=a.act,s=this.s;
    a.hit=true;
    if(k==='heal'){
      p.flasks--;p.hp=min(p.hp+Math.ceil(.52*p.maxHp),p.maxHp);p.mp=min(p.mp+35,p.maxMp);
      this.burst(p,0xffcf55,24,.54,.6);this.emit('up');
    }else if(k==='magic'){
      this.shots.push({x:p.x,z:p.z,yaw:p.yaw,life:1.48,owner:p,to:this.lock||this.target(),color:this.magic.color});
      this.emit('spell');
    }else if(a===p){
      this.emit('swing');
      for(const e of this.enemies){
        if(e.hp<=0||dist(p,e)>actions[k][4]+(e.scale-1)*.6)continue;
        if(abs(diff(p.yaw,heading(p,e)))<(k==='heavy'?1.05:1.48))
          this.damage(e,(actions[k][3]+s.power*(k==='heavy'?6:3))*(p.combo===2?1.41:1),k==='heavy'?54:19);
      }
    }else{
      this.emit(k==='burst'||k==='smash'?'slam':'swing');
      if(k==='burst'||k==='smash'){this.burst(a,this.w.fire,35,.17,1.64);this.shake=.12}
      if(k==='burst'&&a.boss){
        const count=a.phase===2?12:8;
        for(let i=0;i<count;i++)this.shots.push({x:a.x,z:a.z,yaw:a.yaw+i*PI*2/count,life:2.8,owner:a,color:this.w.fire});
      }
      if(dist(a,p)<this.reach(a)&&abs(diff(a.yaw,heading(a,p)))<this.arc(a))
        this.damage(p,(actions[k][3]+this.w.i*2.65)*(a.boss?1:.57),0,a);
    }
  }
  reach(e){return actions[e.act][4]*(e.boss?1.22:.96)}
  arc(e){return {sweep:1.88,smash:.883,stab:.54,burst:PI+.01}[e.act]}
  control(dt,input){
    const p=this.p;
    const amount=min(1,hypot(input.x,input.y)),dir=this.yaw+atan2(-input.x,-input.y);
    this.tryAction(dir,amount);
    this.guarding=!!(input.guard&&p.act==='idle'&&p.st>1);
    this.guardTime=this.guarding?this.guardTime+dt:0;
    p.block+=(+this.guarding-p.block)*min(1,dt*18);
    this.chain-=dt;this.regen-=dt;this.manual-=dt;
    if(this.regen<=0&&p.act==='idle')p.st=min(p.maxSt,p.st+dt*(this.guarding?12:33));
    const close=this.target(7.7);
    if(!this.preventLock&&this.opt.autoLock&&this.manual<=0&&!this.lock&&close?.engaged)this.lock=close;
    if(this.lock){
      if(this.lock.hp<=0||dist(p,this.lock)>23)this.lock=null;
      else this.yaw=turn(this.yaw,heading(p,this.lock),dt*6.8);
    }
    let moving=0;
    if(p.act==='idle'){
      if(this.lock||amount>.08||this.guarding)
        p.yaw=turn(p.yaw,this.lock?heading(p,this.lock):this.guarding?this.yaw:dir,dt*16);
      if(amount>.08){moving=amount;move(p,dir,amount*dt*(this.guarding?2.05:4.67))}
    }else if(p.act==='roll'){
      move(p,p.yaw,dt*9.45*sin(PI*p.t/p.dur));
    }else if(['light','heavy'].includes(p.act)&&abs(p.t-p.at)<.147&&(!this.lock||dist(p,this.lock)>1.35)){
      move(p,p.yaw,dt*2.46);
    }
    if(this.s.lost?.region===this.s.region&&dist(this.s.lost,p)<1.46){
      this.s.fragments+=this.s.lost.amount;this.s.lost=null;
      this.emit('save');this.emit('note','Fragmentos recuperados');this.emit('up');this.burst(p,0xffcb65);
    }
    if(!this.s.read.includes(this.w.i)&&dist(this.p,this.w.relic)<1.65){
      this.s.read.push(this.w.i);this.s.fragments+=65;this.emit('save');this.emit('up');this.emit('echo');
    }
    return moving;
  }
  ai(e,dt){
    const p=this.p,d=dist(p,e),boss=e.boss;
    if(!e.engaged&&d<(boss?9.4:7.3)){
      e.engaged=true;this.emit('note',e.name);
    }
    if(!e.engaged||e.hp<=0)return 0;
    const to=heading(e,p);
    e.cool-=dt;
    if(e.act==='idle'){
      e.yaw=turn(e.yaw,to,dt*9);
      if(boss&&e.phase===1&&e.hp<=e.maxHp*.52){
        e.phase=2;
        this.emit('note','O selo se rompeu');this.emit('rage');begin(e,'burst');return 0;
      }
      const sprint=boss&&e.phase===2;
      const list=boss?patterns[this.w.i]:['sweep','stab','smash'];
      const k=list[e.index%list.length];
      if(e.cool<=0&&(d<(boss?2.77:2.07)||(k==='stab'&&d<4.57)||(k==='burst'&&d<7.4))){
        e.index++;e.yaw=to;
        begin(e,k,(sprint?1.19:1)*(1+this.w.i*.018));
        e.cool=e.dur+(sprint?.16:boss?.48:.78);this.emit('wind');return 0;
      }
      if(d>(boss?2.12:1.58)){
        move(e,e.yaw,dt*(sprint?3.35:boss?2.34:1.95));return .84;
      }
      if(e.cool>.3){move(e,e.yaw+PI*.62,dt*.78);return .32}
    }else if(e.at){
      if(e.t<e.at-.285)e.yaw=turn(e.yaw,to,dt*5);
      if(abs(e.t-e.at)<.148&&d>1.33)move(e,e.yaw,dt*(e.act==='stab'?8:1.84));
    }
    return 0;
  }
  tick(dt,input={x:0,y:0}){
    if(this.freeze>0){this.freeze-=dt;return}
    this.clock+=dt;
    this.shake=max(0,this.shake-dt*.64);this.fade=max(0,this.fade-dt*1.15);
    for(const f of this.fx){f.t+=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy-=dt*10;f.z+=f.vz*dt}
    this.fx=this.fx.filter(f=>f.t<f.dur&&f.y>0);
    for(const f of this.texts)f.t+=dt;
    this.texts=this.texts.filter(f=>f.t<.84);
    for(const a of this.actors){
      a.inv-=dt;a.flash=max(0,a.flash-dt);a.poise=max(0,a.poise-6*dt);
      a.t+=dt;
      if(a.hp<=0||this.over){a.walk=0;continue}
      if(a.t>=a.dur&&a.act!=='idle')begin(a,'idle');
      const walking=a===this.p?this.control(dt,input):this.ai(a,dt);
      a.walk+=(walking-a.walk)*min(1,dt*11);a.stride+=a.walk*dt*(a===this.p?10.2:6.7);
      if(a.at&&!a.hit&&a.t>=a.at)this.impact(a);
    }
    if(this.over)return;
    for(const a of this.actors){
      if(a.hp<=0)continue;
      for(const b of this.actors){
        if(b===a||b.hp<=0||a.act==='roll'||b.act==='roll')continue;
        const gap=.51*(a.scale+b.scale)-dist(a,b);
        if(gap>0)move(a,heading(b,a),gap*.63);
      }
      constrain(a);
    }
    for(const o of this.shots){
      if(o.to?.hp>0)o.yaw=turn(o.yaw,heading(o,o.to),dt*8);
      const mine=o.owner===this.p;
      move(o,o.yaw,dt*(mine?16:5.9));o.life-=dt;
      for(const e of mine?this.enemies:[this.p])if(e.hp>0&&dist(o,e)<e.scale*.57+.21){
        this.damage(e,mine?this.magic.power+this.s.spirit*6:13+this.w.i*2,mine?(this.school==='rune'?47:25):0,o.owner);
        if(mine){
          const p=this.p;
          if(this.school==='blood')p.hp=min(p.maxHp,p.hp+11);
          if(this.school==='spectral')p.st=min(p.maxSt,p.st+14);
          if(this.school==='cosmic')for(const other of this.enemies){
            if(other!==e&&dist(e,other)<3.1&&other.hp>0)this.damage(other,18,12);
          }
        }
        this.burst(o,o.color);o.life=0;break;
      }
    }
    this.shots=this.shots.filter(o=>o.life>0);
  }
}
