import {Game,fresh} from './game.js';
import {Scene} from './scene.js';
import {worlds} from './world.js';
import {helmets,mantles} from './knight.js';
import {CHARACTERS} from './lore/characters.js';
import {LORE_DIALOGUES} from './lore/celestria.js';
import {controls} from './systems/touchControls.js';
import {Sound} from './systems/audio.js';
import {loadSave,writeSave} from './systems/saveSystem.js';
import {icon,seal} from './icons.js';

const $=id=>document.getElementById(id),menu=$('menu'),hud=$('hud'),canvas=$('stage');
const {s,opt}=loadSave(),audio=new Sound(opt);
let scene,game,pad,screen='lobby',previous='lobby',session=false,menuTime=0,overAt=-1,toastTimer;
let res=1,slow=0,fast=0,acc=0,prevTime=0,frameAt=0;
const heroes=Object.values(CHARACTERS);
const hero=()=>CHARACTERS[s.characterId];
const roman=['I','II','III','IV','V','VI','VII','VIII'];
const wallet=()=>icon('gem')+' '+s.fragments;
function toast(message,seconds=2){
  const b=$('toast');b.textContent=message;b.style.opacity=1;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>b.style.opacity=0,seconds*1000);
}
function persist(){if(!writeSave(s,opt))toast('Não foi possível salvar neste aparelho.')}
function emit(k,data){
  if(k==='note')return toast(data);
  if(k==='save')return persist();
  if(k==='rest')return open('grace');
  if(k==='echo')return open('echo');
  if(k==='win'||k==='death'){overAt=game.clock;pad.clear()}
  if(opt.haptics&&navigator.vibrate&&['pain','hit','parry','win'].includes(k))navigator.vibrate(k==='hit'?14:43);
  audio.play(k);
}
function resize(){
  const h=Math.floor(Math.min(innerHeight*devicePixelRatio,[448,648,900][opt.detail])*res);
  const ratio=innerWidth/innerHeight;
  const width=Math.min(2160,Math.round(h*ratio));
  canvas.width=Math.max(1,width);canvas.height=Math.max(1,Math.round(width/ratio));
  pad?.arrange();
}
const button=(key,label,sym='',style='option',disabled=false)=>'<button data-go="'+key+'" class="'+style+'" '+(disabled?'disabled':'')+'>'+(sym?icon(sym):'')+label+'</button>';
const primary=(key,label,sym='')=>button(key,label,sym,'action primary');
const back=(to='back',label='Voltar')=>button(to,label,'back','action');
const row=(k,label,min=0,max=100)=>'<label class="row"><span>'+label+'</span><input type="range" aria-label="'+label+'" data-opt="'+k+'" min="'+min+'" max="'+max+'" value="'+opt[k]+'"><output>'+opt[k]+'%</output></label>';
const toggle=(k,label)=>'<div class="row"><span>'+label+'</span>'+button('toggle-'+k,opt[k]?'Ativado':'Desativado','',opt[k]?'option selected':'option')+'</div>';
const grid=body=>'<div class="grid">'+body+'</div>';
function panel(title,legend,body,foot=back(),extra=''){
  return '<article class="panel '+extra+'"><div class="head"><small>'+legend+'</small></div><h2>'+title+'</h2>'+body+'<footer>'+foot+'</footer></article>';
}
function title(){
  return '<article>'+seal+'<h1>ECLIPSE</h1><div class="subtitle">DE CELESTRIA</div>'+
    primary('start',s.started?'Continuar':'Começar','play')+
    button('custom','Personalizar personagem','hero','entry')+
    button('settings','Configurações','settings','entry')+button('audio','Áudio','sound','entry')+button('graphics','Gráficos','image','entry')+
    '</article><button class="nameplate" data-go="custom"><small>'+game.w.title+' · Nível '+(s.level+1)+'</small>'+hero().name+'</button>';
}
function custom(){
  const a=hero(),p=game.p;
  return '<article><small>Legado de Celestria &nbsp; / &nbsp; '+game.magic.name+'</small><h2>'+a.name+'</h2><p>'+a.role+'</p>'+
    '<div class="attributes"><span>Vida <b>'+p.maxHp+'</b></span><span>Foco <b>'+p.maxMp+'</b></span><span>Vigor <b>'+p.maxSt+'</b></span></div>'+
    '<div class="group">'+heroes.map(c=>button('hero-'+c.id,c.name,'','option '+(c===a?'selected':''))).join('')+'</div>'+
    '<div class="row">'+button('helm-prev','‹','','square')+'<span>Elmo · '+helmets[p.style.helm]+'</span>'+button('helm-next','›','','square')+'</div>'+
    '<div class="line"><small>Capa</small>'+mantles.map((c,i)=>'<button aria-label="Capa '+(i+1)+'" data-go="dye-'+i+'" style="--dye:#'+(c??a.capeHex).toString(16).padStart(6,'0')+'" class="swatch '+(s.dye===i?'selected':'')+'"></button>').join('')+'</div>'+
    '<p>'+({cosmic:'Estrela · Atinge também os inimigos próximos.',rune:'Runa · Abala a postura do inimigo.',blood:'Sangue · Recupera 11 de vida por acerto.',spectral:'Espectro · Devolve 14 de vigor por acerto.'}[a.school])+'</p><footer>'+back('lobby')+primary('start','Jogar','play')+'</footer></article>';
}
function settings(){
  return panel('Configurações','Preferências',grid(button('editor','Editar HUD','hud')+button('help','Como jogar','book'))+
    row('sensitivity','Câmera',15,100)+toggle('autoLock','Mira automática')+toggle('labels','Nomes dos botões')+toggle('hints','Dicas de combate')+toggle('haptics','Vibração'),
    (session?'':button('reset','Nova jornada'))+back());
}
function graphics(){
  return panel('Gráficos','Vídeo e desempenho',
    '<div class="row">Qualidade '+['Leve','Média','Alta'].map((name,i)=>button('detail-'+i,name,'','option '+(i===opt.detail?'selected':''))).join('')+'</div>'+
    '<div class="row">Limite de quadros '+[30,60].map(i=>button('fps-'+i,i+' FPS','','option '+(i===opt.limit?'selected':''))).join('')+'</div>'+
    toggle('shake','Tremor da câmera')+toggle('contrast','Alto contraste')+
    '<p>A resolução se ajusta ao desempenho. O modo leve também reduz a vegetação e as partículas.</p>');
}
function grace(){
  const p=game.p;
  const upgrade=(key,title,lv,info)=>'<div class="row"><span>'+title+' · '+lv+' &nbsp; <em>'+info+'</em></span>'+
    button('up-'+key,'Evoluir','','option',s.fragments<game.cost)+'</div>';
  return panel('Graça de '+game.w.title,'Nível '+(s.level+1)+' &nbsp; • &nbsp; '+s.fragments+' fragmentos',
    '<p>'+LORE_DIALOGUES.grace[0]+'</p><small>Próxima melhoria · '+game.cost+' fragmentos</small>'+
    upgrade('vigor','Vitalidade',s.vigor,'+14 vida, +4 vigor')+upgrade('power','Força',s.power,'+3 corte, +6 forte')+upgrade('spirit','Espírito',s.spirit,'+11 foco, +6 magia')+
    '<p>Descansar ou evoluir restaura seus recursos e traz os inimigos de volta.</p>',
    back('play')+button('travel','Viajar','map')+primary('rest','Descansar','rest'));
}
function content(){
  switch(screen){
    case 'lobby':return title();
    case 'custom':return custom();
    case 'settings':return settings();
    case 'graphics':return graphics();
    case 'audio':return panel('Áudio','Paisagem sonora',row('music','Trilha musical')+row('sfx','Efeitos')+'<p>O ritmo da trilha muda ao enfrentar o guardião de cada região.</p>');
    case 'editor':return '<article class="tools"><div class="line"><small>Arraste os controles</small>'+button('restore','Redefinir')+button('settings','Salvar','','option primary')+'</div><div class="row">'+
      'Tamanho<input aria-label="Tamanho" type="range" data-opt="size" min="75" max="120" value="'+opt.size+'">Opacidade<input aria-label="Opacidade" type="range" data-opt="opacity" min="30" max="100" value="'+opt.opacity+'"></div></article>';
    case 'pause':return panel('Jogo pausado',game.w.title+' · '+game.w.place,
      '<p>'+game.w.verse+'</p>'+grid(button('settings','Configurações','settings')+button('audio','Áudio','sound')+button('graphics','Gráficos','image')+button('editor','Editar HUD','hud')+button('help','Como jogar','book')+button('travel','Regiões','map')),
      button('leave','Voltar ao lobby','home')+primary('play','Retomar','play'));
    case 'help':return panel('Como jogar','Manual de campo',
      '<p><em>Movimento.</em> Use o analógico esquerdo. Arraste uma área livre para olhar ao redor. Toque em Mira para fixar ou soltar um inimigo.</p>'+
      '<p><em>Combate.</em> Combine três cortes ou use o golpe forte para quebrar a postura. O arco no chão indica o alcance do inimigo. Role quando o arco interno chegar à borda.</p>'+
      '<p><em>Defesa.</em> Segure para bloquear ou toque pouco antes do impacto para aparar. Afaste-se das explosões. A barra verde recupera vigor quando você descansa.</p>'+
      '<p><em>Recursos.</em> Magia consome foco azul. Frascos recuperam vida e foco. Na Graça, troque fragmentos por atributos. Após morrer, volte à luz azul antes de cair de novo.</p>',
      back(previous));
    case 'intro':return panel(game.w.place,'I &nbsp; / &nbsp; Barok',
      '<p>'+LORE_DIALOGUES.grace[0]+'</p><p>Avance com o analógico e derrote o Cavaleiro do Eclipse. Arraste a tela para girar a câmera.</p>'+
      '<p>O arco vermelho anuncia o golpe. Role para escapar ou segure Defesa. Descanse junto à chama ou investigue o cristal dourado à direita.</p>',
      button('help','Como jogar','book')+primary('play','Entrar em Barok','play'));
    case 'echo':return panel('Eco de '+game.w.witness,game.w.title+' · Memória '+s.read.length+' / 8','<p>“'+game.w.echo+'”</p><p><em>+65 Fragmentos Estelares</em></p>',primary('play','Prosseguir','gem'),'centered');
    case 'grace':return grace();
    case 'travel':return panel('Regiões','Selos rompidos · '+s.cleared.length+' / 8',grid(worlds.map((w,i)=>button('go-'+i,roman[i]+' · '+w.title,s.cleared.includes(i)?'gem':'','option '+(s.region===i?'selected':''),i>s.unlocked)).join(''))+
      '<p>Viajar reinicia os encontros da região e restaura vida, foco e frascos. Derrote o guardião para abrir o próximo caminho.</p>',back(previous));
    case 'win':return panel(s.cleared.length===8&&s.region===7?'Aurora de Celestria':'Selo rompido',game.w.title+' · '+s.fragments+' fragmentos',
      '<div class="ornament">'+icon('gem')+'</div><p>'+(s.region===0?LORE_DIALOGUES.victory[0]:s.region===7?'As oito correntes cederam. A estrela de Celestria volta a refletir nas marés.':game.w.verse)+'</p>',
      button('lobby','Lobby','home')+button('travel','Regiões','map')+primary('advance',s.region===7?'Retornar a Barok':'Ir a '+game.next.title,'play'),'centered');
    case 'death':return panel('Você caiu',game.w.place,
      '<p>'+(s.lost?s.lost.amount+' fragmentos ficaram nas cinzas. '+LORE_DIALOGUES.death[1]:'A Graça ainda arde. Espere o golpe e role para o lado.')+'</p>',
      button('lobby','Lobby','home')+primary('retry','Renascer','rest'),'centered');
    case 'reset':return panel('Nova jornada','Apagar progresso','<p>O nível, os fragmentos e as regiões liberadas serão apagados. As preferências de áudio, gráficos e HUD serão mantidas.</p>',back('settings','Cancelar')+button('confirm','Apagar e recomeçar'));
    case 'leave':return panel('Voltar ao lobby?','Jornada','<p>O progresso, os atributos e os fragmentos ficarão salvos. Ao voltar, os inimigos reaparecerão e você partirá da Graça.</p>',back('pause','Cancelar')+button('lobby','Voltar ao lobby','home'));
  }
  return '';
}
function open(to){
  const last=screen;
  if(last==='editor')persist();
  if(to==='travel'||to==='help')previous=last;
  if(to==='lobby'){session=false;scene.turn=0;game.spawn();scene.load(game)}
  screen=to;pad.clear();
  if(to!=='play')$('toast').style.opacity=0;
  menu.className=to==='play'?'':(['editor','lobby','custom'].includes(to)?to:'overlay');
  menu.innerHTML=content();
  hud.hidden=to!=='play'&&to!=='editor';
  if(to==='editor'){pad.nodes.rest.hidden=false;pad.arrange()}
  if(to==='play'){session=true;s.started=true;persist();pad.arrange();if(last==='intro'||last==='lobby')toast(game.w.title+'  ·  '+game.w.place,2.5)}
  audio.battle=to==='play'&&game.boss.engaged;
  if(to!=='play')$('hurt').style.opacity=0;
  if(to==='lobby'||to==='custom'||to==='play'||to==='editor')draw(0);
}
function depart(i){
  s.region=i;game.spawn();scene.load(game);overAt=-1;persist();open('play');toast(game.w.title+'  ·  '+game.w.place,2.6);
}
function navigate(key){
  audio.unlock();audio.play('tap');
  const [cmd,val]=key.split('-');
  if(cmd==='start'){
    audio.play('start');game.spawn();scene.load(game);overAt=-1;
    if(!s.started)open('intro');else open('play');return;
  }
  if(cmd==='advance')return depart(game.next.i);
  if(cmd==='go'&&+val<=s.unlocked)return depart(+val);
  if(cmd==='rest'||cmd==='retry'){depart(s.region);audio.play('up');if(cmd==='rest')toast('Vida, foco e frascos restaurados');return}
  if(cmd==='confirm'){Object.assign(s,fresh());persist();open('lobby');return}
  if(cmd==='restore'){opt.layout={};opt.size=100;opt.opacity=82;pad.arrange();persist();menu.innerHTML=content();return}
  if(['hero','helm','dye'].includes(cmd)){
    if(cmd==='hero'){s.characterId=val;s.helm=-1}
    if(cmd==='helm')s.helm=(game.p.style.helm+(val==='prev'?3:1))%4;
    if(cmd==='dye')s.dye=+val;
    game.spawn();scene.load(game);persist();menu.innerHTML=content();return;
  }
  if(['toggle','detail','fps','up'].includes(cmd)){
    if(cmd==='toggle')opt[val]=1-opt[val];
    if(cmd==='detail'){opt.detail=+val;res=1;resize();scene.load(game);draw(0)}
    if(cmd==='fps')opt.limit=+val;
    if(cmd==='up')game.upgrade(val);
    persist();menu.innerHTML=content();return;
  }
  if(cmd==='back')return open(session?'pause':'lobby');
  open(key);
}
menu.addEventListener('click',e=>{const b=e.target.closest('button[data-go]');if(b&&!b.disabled)navigate(b.dataset.go)});
menu.addEventListener('input',e=>{
  const k=e.target.dataset.opt;if(!k)return;
  opt[k]=+e.target.value;
  const value=e.target.parentNode.querySelector('output');
  if(value)value.textContent=opt[k]+'%';
  audio.volumes();pad.arrange();persist();
});
function action(key){
  if(key==='pause'){
    if(screen==='play'&&!game.over)open('pause');
    else if(screen==='pause')open('play');
    else if(['audio','settings','graphics','custom'].includes(screen))navigate('back');
    else if(screen==='editor')open('settings');
  }else if(screen==='play')game.press(key);
}
function updateHUD(cam){
  const p=game.p,b=game.boss;
  $('name').textContent=hero().name+'   '+p.hp+' / '+p.maxHp;$('level').textContent='Nv. '+(s.level+1);
  for(const [id,value] of [['life',p.hp/p.maxHp],['mind',p.mp/p.maxMp],['stamina',p.st/p.maxSt]])$(id).style.transform='scaleX('+value+')';
  if($('wallet').dataset.n!==String(s.fragments)){$('wallet').innerHTML=wallet();$('wallet').dataset.n=s.fragments}
  $('hurt').style.opacity=game.fade;
  pad.nodes.heal.lastElementChild.textContent=p.flasks;
  pad.nodes.lock.classList.toggle('locked',!!game.lock);
  pad.nodes.rest.hidden=screen!=='editor'&&!game.graceNear;
  $('boss').hidden=!b.engaged||!b.hp;
  if(b.engaged){
    $('boss').firstChild.textContent=b.name+(b.phase===2?' · II':'');
    $('boss').querySelector('i').style.transform='scaleX('+b.hp/b.maxHp+')';
  }
  let list='';
  function mark(a,h,body){
    let [x,y,z]=cam.project([a.x,h,a.z]);
    if(z>.1&&x>0&&x<1&&y>0&&y<1)list+='<div style="left:'+x*100+'%;top:'+y*100+'%;position:absolute">'+body+'</div>';
  }
  for(const e of game.enemies)if(e.hp){
    if(e===game.lock)mark(e,1.36*e.scale,'<div id="reticle"></div>');
    if(!e.boss&&(e.engaged||e===game.lock))mark(e,2.27,'<div class="foe life meter"><i style="width:'+e.hp/e.maxHp*100+'%"></i></div>');
  }
  for(const a of game.texts)mark(a,a.y+a.t*1.28,'<b class="number" style="color:'+a.color+';opacity:'+Math.min(1,(.84-a.t)*3)+'">'+a.text+'</b>');
  if(list||$('foes').childNodes.length)$('foes').innerHTML=list;
  let hint='';
  if(opt.hints&&!game.over){
    if(game.graceNear)hint=s.read.includes(s.region)?'Toque em Graça para descansar e evoluir':'Cristal dourado · Eco de '+game.w.witness+(s.region%2?' à esquerda':' à direita');
    else if(game.lock?.act==='burst'&&!game.lock.hit)hint='Explosão · Afaste-se!';
    else if(p.st<18)hint='Recupere vigor';
    else if(p.hp<p.maxHp*.33&&p.flasks)hint='Use o frasco para recuperar vida';
    else if(!game.lock&&!game.boss.engaged)hint='Enfrente '+game.w.boss.split(' —')[0];
  }
  $('hint').textContent=screen==='editor'?'':hint;
}
function draw(dt){
  const playing=screen==='play';
  if(playing){
    acc+=Math.min(.1,dt);
    const input=pad.read();
    while(acc>=1/60&&screen==='play'){game.tick(1/60,input);acc-=1/60}
    if(game.over&&game.clock-overAt>1.83){open(game.over);return}
    audio.battle=game.boss.engaged&&!game.over;
  }else menuTime+=dt;
  canvas.style.filter=opt.contrast?'contrast(1.14) brightness(1.09)':'';
  const preview=!session&&screen!=='editor';
  const cam=scene.render(game,preview?menuTime:game.clock,preview);
  if(!hud.hidden)updateHUD(cam);
}
function frame(t){
  const active=screen==='play',fps=active?opt.limit:24;
  // Static overlays keep the last composed frame without rendering the world again.
  if(!['play','lobby','custom'].includes(screen)){
    prevTime=t;requestAnimationFrame(frame);return;
  }
  if(t-frameAt>=1000/fps-1.5){
    frameAt=t;
    const dt=prevTime?(t-prevTime)/1000:0;prevTime=t;
    if(active||screen==='lobby'){
      slow=dt>(active?.041:.068)?slow+1:0;fast=dt<.035?fast+1:0;
      if(slow>12&&res>.68){res=Math.max(.68,res-.13);slow=0;resize()}
      if(fast>275&&res<1){res=Math.min(1,res+.08);fast=0;resize()}
    }
    draw(dt);
  }
  requestAnimationFrame(frame);
}
function suspend(){
  if(screen==='play'&&!game.over)open('pause');
  persist();pad.clear();audio.ctx?.suspend().catch(()=>{});
}
addEventListener('celestria-back',()=>{
  if(screen==='travel'||screen==='help')open(previous);
  else if(screen==='grace'||screen==='echo')open('play');
  else if(screen==='reset')open('settings');
  else if(screen==='leave')open('pause');
  else if(screen==='intro')open('lobby');
  else action('pause');
});
addEventListener('celestria-pause',suspend);
addEventListener('resize',()=>{resize();if(scene)draw(0)});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('pointerdown',()=>audio.unlock(),{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else prevTime=0});
addEventListener('blur',()=>{if(screen==='play'&&!game.over)open('pause');pad?.clear()});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();suspend();toast('Restaurando gráficos…')});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
try{
  game=new Game(s,opt,emit);
  pad=controls(opt,()=>screen,action,(x,y)=>game.aim(x,y),delta=>scene.turn+=delta);
  resize();scene=new Scene(canvas);open('lobby');
  $('splash').hidden=true;requestAnimationFrame(frame);
}catch(error){
  $('splash').style.cssText='font:16px system-ui;padding:10%;letter-spacing:normal';
  $('splash').textContent='Não foi possível abrir Celestria. '+error.message;
  console.error(error);
}
