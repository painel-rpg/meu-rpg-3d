import test from 'node:test';
import assert from 'node:assert/strict';
import {controls} from '../src/systems/touchControls.js';
import {preferences,Game,dist} from '../src/game.js';

test('controle simultâneo, cancelamento de ponteiro e edição',()=>{
  class El{
    constructor(){
      this.style={};this.dataset={};this.classList={add(){},remove(){},toggle(){}};
      this.firstChild={style:{}};
    }
    setPointerCapture(){}
    setAttribute(){}
    append(){}
    closest(){return this}
    getBoundingClientRect(){
      const w=parseFloat(this.style.width);
      return {left:parseFloat(this.style.left)-w/2,top:parseFloat(this.style.top)-w/2,width:w,height:w};
    }
  }
  const events={};
  Object.assign(globalThis,{window:globalThis,innerHeight:400,innerWidth:900,
    getComputedStyle:()=>({fontSize:"4px"}),
    document:{getElementById:()=>new El(),createElement:()=>new El()},
    addEventListener:(key,cb)=>events[key]=cb});
  let mode='play',actions=[];
  let opt=preferences();
  const input=controls(opt,()=>mode,k=>actions.push(k),()=>{},()=>{});
  const fire=(type,k,id,x=108,y=288)=>events['pointer'+type]({target:input.nodes[k],pointerId:id,clientX:x,clientY:y});
  fire('down','stick',5);fire('move','stick',5,108,100);
  fire('down','guard',6);fire('down','light',7);
  assert.deepEqual(actions,['light']);
  assert.deepEqual(input.read(),{x:0,y:-1,guard:true});
  fire('cancel','guard',6);assert.ok(!input.read().guard);
  input.clear();assert.equal(input.read().y,0);
  mode='editor';
  fire('down','roll',8,700,300);fire('move','roll',8,450,300);fire('up','roll',8);
  assert.deepEqual(opt.layout.roll,[.5,.75]);
  globalThis.innerWidth=800;input.arrange();
  assert.equal(input.nodes.roll.style.left,'400px');
  assert.deepEqual(actions,['light']);
});

test('o cristal dourado guarda uma única recompensa por região',()=>{
  let seen=0;
  const g=new Game(undefined,undefined,k=>{if(k==='echo')seen++});
  for(let n=0;n<8;n++){
    g.s.region=n;
    for(let attempt=0;attempt<2;attempt++){
      g.spawn();Object.assign(g.p,g.w.relic);g.tick(1/60);
    }
    assert.equal(seen,n+1);
    assert.equal(g.s.fragments,(n+1)*65);
  }
});

test('o jogador permanece no piso, inclusive após 40 rolamentos na borda',()=>{
  let g=new Game();
  for(let i=0;i<40;i++){
    g.press('roll');
    for(let n=0;n<90;n++){
      g.tick(1/60,{x:0,y:1});
      assert.ok(dist(g.p,{x:0,z:0})<=15.0001);
    }
  }
  assert.ok(g.p.z>14);
});
