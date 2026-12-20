import assert from 'node:assert/strict';
import test from 'node:test';
import {Game,fresh,preferences,heading,dist} from '../src/game.js';
import {CHARACTERS} from '../src/lore/characters.js';
import {scenery,worlds} from '../src/world.js';
import {knight,pose} from '../src/knight.js';
import {writeSave,loadSave} from '../src/systems/saveSystem.js';
const wait=(g,n,input)=>{while(n-->0)g.tick(1/60,input)};
test('quatro heróis, atributos de lore e geometria finita',()=>{
  for(const a of Object.values(CHARACTERS)){
    const g=new Game({...fresh(),characterId:a.id});
    assert.equal(g.p.hp,a.hp);assert.equal(g.p.mp,a.fp);assert.equal(g.p.st,a.stamina);
    assert.ok(knight(g.p.style).every(Number.isFinite));
    for(const k of ['light','roll','heavy','magic','heal']){
      if(k==='heal')g.p.hp--;
      g.p.st=g.p.maxSt;g.press(k);wait(g,1);
      assert.equal(g.p.act,k);
      for(let i=0;i<85;i++){wait(g,1);assert.ok(pose(g.p,g.clock).flat().every(Number.isFinite))}
    }
  }
  for(const w of worlds)assert.ok(scenery(w,0).every(Number.isFinite));
});
test('esquiva consome vigor e evita dano apenas na janela ativa',()=>{
  const g=new Game(),{p,boss}=g;
  g.press('roll');wait(g,11);assert.equal(p.st,p.maxSt-23);
  g.damage(p,30,0,boss);assert.equal(p.hp,p.maxHp);
  wait(g,30);g.damage(p,30,0,boss);assert.equal(p.hp,p.maxHp-30);
  wait(g,66);assert.equal(p.st,p.maxSt);
});
test('aparo, defesa sustentada, magia e frasco',()=>{
  const g=new Game(),{p,boss}=g;
  const hold={guard:true,x:0,y:0};
  wait(g,3,hold);g.damage(p,36,0,boss);
  assert.equal(boss.act,'stun');assert.equal(p.hp,p.maxHp);
  wait(g,17,hold);g.damage(p,36,0,boss);
  assert.ok(p.st<p.maxSt);assert.equal(p.hp,p.maxHp-4);
  g.press('magic');wait(g,60);
  assert.equal(p.mp,p.maxMp-g.magic.fpCost);assert.ok(g.enemies[0].hp<g.enemies[0].maxHp);
  g.press('heal');wait(g,70);assert.equal(p.hp,p.maxHp);assert.equal(p.flasks,2);
});
test('a queda deixa fragmentos e outro tombo antes do resgate os substitui',()=>{
  const g=new Game();
  g.s.fragments=212;g.p.z=5;g.damage(g.p,290,0,g.boss);
  assert.equal(g.s.fragments,0);assert.equal(g.s.lost.amount,212);
  g.spawn();g.p.z=5;wait(g,1);assert.equal(g.s.fragments,212);assert.equal(g.s.lost,null);
  g.damage(g.p,300,0,g.boss);g.spawn();g.damage(g.p,300,0,g.boss);assert.equal(g.s.lost,null);
});
test('persistência da jornada e do HUD',()=>{
  const s=fresh(),opt=preferences();
  const data={};globalThis.localStorage={setItem:(k,v)=>data[k]=v,getItem:k=>data[k]??null};
  opt.layout.roll=[.4,.65];opt.music=28;s.region=3;s.unlocked=4;s.level=5;s.dye=4;
  assert.ok(writeSave(s,opt));assert.deepEqual(loadSave(),{s,opt});
});
test('posição inicial segura, acúmulo e compra de melhorias',()=>{
  const g=new Game();
  wait(g,360);assert.ok(g.graceNear);assert.equal(g.p.hp,g.p.maxHp);
  assert.equal(g.upgrade('power'),false);g.s.fragments=90;
  assert.equal(g.upgrade('power'),true);assert.equal(g.s.level,1);assert.equal(g.s.fragments,0);
});
test('combate no passo fixo, segunda fase, oito selos e final',()=>{
  const g=new Game();
  for(let n=0;n<8;n++){
    assert.equal(g.s.unlocked,n);g.s.region=n;g.spawn();
    for(let step=0;step<60*130&&!g.over;step++){
      const e=g.lock||g.target(32),p=g.p,d=dist(p,e);
      const a=heading(p,e)-g.yaw;
      const input={x:0,y:0,guard:false};
      const threat=g.enemies.find(o=>o.hp>0&&o.at&&o.t<o.at&&o.at-o.t<.16&&dist(p,o)<g.reach(o)+1);
      if(threat){
        if(threat.act==='burst')g.press('roll');
        else input.guard=true;
      }else if(p.act==='idle'){
        if(p.hp<p.maxHp*.48&&p.flasks)g.press('heal');
        else if(d>3.05&&p.mp>=g.magic.fpCost&&p.st>=20)g.press('magic');
        else if(d>2.29){input.x=-Math.sin(a);input.y=-Math.cos(a)}
        else if(p.st>34&&(!e.at||e.hit||e.at-e.t>.75))g.press('heavy');
        else if(p.st>18&&(!e.at||e.hit||e.at-e.t>.51))g.press('light');
      }
      g.tick(1/60,input);
    }
    assert.equal(g.over,'win','Região '+n+' HP chefe '+g.boss.hp+' HP herói '+g.p.hp);
    assert.equal(g.s.cleared.length,n+1);
    while(g.s.fragments>=g.cost)g.upgrade(['power','vigor','spirit','power'][g.s.level%4]);
  }
});
