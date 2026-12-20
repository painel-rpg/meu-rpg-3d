import {icon,seal} from '../icons.js';
import {clamp} from '../geometry.js';
const items={
  // Horizontal position in height units from nearest edge, vertical %, diameter
  stick:[27,72,29,'Mover'],pause:[-11,9,11,'Pausa'],lock:[-13,30,12,'Mira'],
  heavy:[-28,44,14.5,'Forte'],light:[-14.9,62,19,'Corte'],roll:[-30,82,16,'Rolar'],
  guard:[-46,65,15,'Defesa'],magic:[-44,40,14,'Magia'],heal:[-55,85,13,'Frasco'],rest:[49,45,14,'Graça']
};
const keys={KeyJ:'light',KeyK:'heavy',Space:'roll',KeyL:'magic',KeyF:'heal',KeyQ:'lock',KeyE:'rest',Escape:'pause'};
export function controls(opt,mode,action,aim,turn){
  const pad=document.getElementById('pad'),nodes={},held=new Map(),keyboard=new Set();
  const stick={x:0,y:0};
  const editor=()=>mode()==='editor';
  document.getElementById('crest').innerHTML=seal;
  for(const [key,[x,y,d,title]] of Object.entries(items)){
    const b=nodes[key]=document.createElement('button');
    b.className='control';b.dataset.key=key;b.setAttribute('aria-label',title);
    b.innerHTML=key==='stick'?'<i id="knob"></i>':icon(key)+(key==='pause'?'':'<span>'+title+'</span>')+(key==='heal'?'<b>3</b>':'');
    pad.append(b);
  }
  const knob=nodes.stick.firstChild;
  function arrange(){
    let unit=parseFloat(getComputedStyle(document.documentElement).fontSize);
    for(const [key,[x,y,d]] of Object.entries(items)){
      const b=nodes[key],custom=opt.layout[key];
      const diameter=d*unit*opt.size/100,r=diameter/2;
      const cx=custom?custom[0]*innerWidth:x*unit+(x<0?innerWidth:0);
      const cy=custom?custom[1]*innerHeight:y*innerHeight/100;
      const margin=r+Math.max(3,innerWidth*.012);
      const style=b.style;
      style.width=style.height=diameter+'px';style.left=clamp(cx,margin,innerWidth-margin)+'px';
      style.top=clamp(cy,r+3,innerHeight-r-3)+'px';
      style.opacity=editor()?1:opt.opacity/100;
      b.classList.toggle('nolabel',!opt.labels);
    }
  }
  function update(e){
    const cur=held.get(e.pointerId);if(!cur)return;
    const k=cur.key,b=nodes[k],x=e.clientX,y=e.clientY;
    if(k==='camera')aim((x-cur.x)/innerHeight,(y-cur.y)/innerHeight);
    else if(k==='spin')turn((x-cur.x)/innerHeight*3);
    else if(editor()){
      opt.layout[k]=[x/innerWidth,y/innerHeight];arrange();
    }else if(k==='stick'){
      const box=b.getBoundingClientRect(),r=box.width*.345,dx=x-box.left-box.width/2,dy=y-box.top-box.height/2;
      const f=Math.max(r,Math.hypot(dx,dy));
      stick.x=dx/f;stick.y=dy/f;
      knob.style.transform='translate('+stick.x*r+'px,'+stick.y*r+'px)';
    }
    cur.x=x;cur.y=y;
  }
  function release(id){
    const cur=held.get(id);if(!cur)return;
    if(cur.key==='stick'){stick.x=stick.y=0;knob.style.transform=''}
    nodes[cur.key]?.classList.remove('pressed');held.delete(id);
  }
  function clear(){for(const key of held.keys())release(key);keyboard.clear()}
  window.addEventListener('pointerdown',e=>{
    const el=e.target.closest('.control');
    let key=el?.dataset.key;
    if(mode()==='custom'&&!e.target.closest('article,button'))key='spin';
    else if(!editor()&&mode()!=='play')return;
    if(editor()&&!key)return;
    if(!key)key='camera';
    if([...held.values()].some(p=>p.key===key))return;
    if(el)el.setPointerCapture(e.pointerId);
    held.set(e.pointerId,{key,x:e.clientX,y:e.clientY});
    el?.classList.add('pressed');
    if(key==='stick'&&!editor())update(e);
    if(!editor()&&el&&key!=='stick'&&key!=='guard')action(key);
  });
  window.addEventListener('pointermove',update);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,e=>release(e.pointerId));
  addEventListener('keydown',e=>{
    if(e.repeat)return;
    if(mode()==='play'||e.code==='Escape'){
      keyboard.add(e.code);if(keys[e.code]){e.preventDefault();action(keys[e.code])}
    }
  });
  addEventListener('keyup',e=>keyboard.delete(e.code));
  addEventListener('resize',arrange);arrange();
  const down=k=>+keyboard.has(k);
  return {arrange,clear,nodes,read(){
    return {x:stick.x+down('KeyD')-down('KeyA'),y:stick.y+down('KeyS')-down('KeyW'),
      guard:keyboard.has('KeyG')||[...held.values()].some(a=>a.key==='guard')};
  }};
}
