import {Mesh,PI,TAU,random,tr,add,mul,sin,cos,shade,polar,abs,max} from './geometry.js';
import {REGIONS} from './lore/regions.js';

const echoes=[
  ['Cristhian','Encontrei a espada de Vandaya entre as cinzas. A lâmina ainda apontava para o céu. Quem mais senão Celestria teria guardado sua luz?'],
  ['Borman','O rei mandou cortar a árvore que escondia o santuário. Ao amanhecer, cada machado havia criado raízes.'],
  ['Brust','Passei quarenta noites nesta muralha. Na última, percebi que todas as ameias olhavam para dentro.'],
  ['Bela','Segui as pegadas de minha irmã até o deserto. O vento apagou as dela primeiro. Agora, leva as minhas.'],
  ['Truman','Desenhei o mapa do templo com os olhos cobertos. Foi a única vez que encontrei a saída.'],
  ['Wivi','Os faróis não orientam os barcos desde o eclipse. Acendo as fogueiras para que o mar encontre a costa.'],
  ['Maahara','Escutei, sob o gelo, as batidas de um coração. Cobri a superfície com meu manto. Hoje nasceu uma flor.'],
  ['Zingas','Morvathis prometeu deter o tempo. Na praia sem ondas, entendi por que Celestria escolheu o movimento.']
];
const realms=[
  ['Campos de Cinza',REGIONS.barok.boss.name,0x182541,0xf8b692,0xff9d48,0x383744,0x842733,'Cinza alguma apagará o nome de quem acendeu a primeira estrela.'],
  ['Santuário das Raízes','Oráculo das Raízes',0x142938,0x8abbb3,0x9afecc,0x394842,0x21766b,'Nas raízes do velho santuário, o sangue da terra pulsa em verde.'],
  ['Baluarte do Poente','Marechal de Ferro',0x29273e,0xc5a2a0,0xff8956,0x47404a,0x663386,'A muralha foi erguida para conter o que despertava dentro dela.'],
  ['Mar de Areia','Arauto das Dunas',0x50293c,0xfbd69c,0xffb949,0x865644,0x98301a,'Ouça a areia. Cada grão já foi uma pedra do palácio.'],
  ['Templo Velado','Vigia dos Mil Olhos',0x17112d,0xb69bd8,0xf39bff,0x413550,0x8c3377,'O templo se oculta de quem o procura à luz do dia.'],
  ['Farol de Sal','Almirante da Névoa',0x102036,0x92bacc,0x6cdafa,0x364658,0x175889,'De farol em farol, o último navio seguiu as estrelas até o abismo.'],
  ['Inverno Eterno','Rainha da Geada',0x202c58,0xe1edff,0xb6eaff,0x65768f,0x374c9a,'Sob o gelo, uma chama espera pelo fim da noite.'],
  ['Trono das Marés','Sombra de Morvathis',0x1e0e25,0xd67376,0xfb4246,0x372532,0x871133,'Quando a oitava corrente partir, Celestria voltará a brilhar.']
];
export const worlds=Object.values(REGIONS).map((r,i)=>{
  const [place,boss,zenith,haze,fire,rock,banner,verse]=realms[i];
  const [witness,echo]=echoes[i];
  return {...r,i,witness,echo,relic:{x:i%2?-8.25:8.25,z:6.1},title:r.name.split(' —')[0],place,boss,zenith,haze,fire,rock,banner,verse};
});
export const grace={x:-1.8,z:11.25},radius=15;
export function scenery(w,detail=1){
  const g=new Mesh(),rand=random(1893+w.i*11),stone=w.rock,light=shade(stone,1.34),black=shade(stone,.62);
  const gold=0xae8048,marble=w.i===6?0x9aabbc:light,sea=[5,7].includes(w.i),sand=w.i===3;
  const post=(x,z,y,h,r,c=stone,N=8)=>g.lathe(x,y,z,[[0,r],[h,r],[h,0]],c,0,N);
  function spire(x,z,y,r,h,c){
    g.lathe(x,y,z,[[0,r],[.08*h,r*1.06],[h*.73,r*.16],[h*.78,r*.21],[h,0]],c,0,7);
  }
  function arch(x,y,z,r,h,width,c=light){
    for(const side of [-1,1]){
      const center=x-side*r*.65;
      let a=[x+side*r,y,z],b=[x+side*(r+width),y,z];
      for(let j=1;j<=9;j++){
        const phi=j/9*1.165,px=center+side*1.65*r*cos(phi),py=y+h*sin(phi);
        const A=[px,py,z],B=[px+side*width*cos(phi),py+width*sin(phi),z];
        const back=v=>[v[0],v[1],v[2]-.39];
        g.quad(a,b,B,A,shade(c,j%2?.89:1));g.quad(a,A,back(A),back(a),black);
        g.quad(b,back(b),back(B),B,c);g.quad(back(a),back(b),back(B),back(A),c);a=A;b=B;
      }
    }
  }
  function tower(x,z,y,r,h,lit=false){
    const t=y+h;
    post(x,z,y,h,r,stone);
    for(const f of [.58,.89,1])post(x,z,y+h*f,.13*r,r*1.1,light);
    spire(x,z,t,r*1.22,r*(3+rand()*2),black);
    for(let j=0;j<6;j++){
      let a=TAU*j/6,b=x+sin(a)*r,d=z+cos(a)*r;
      post(b,d,y,.99*h,.12*r,light,5);spire(b,d,t,.17*r,r,light);
      if(lit)g.at(tr(x,y+h*.65,z,a+PI/6),()=>g.box(0,0,.99*r,.085*r,.28*h,.09,w.fire,4));
    }
  }
  // Layered mountain ridges and the distant capital.
  for(let j=0;j<3;j++){
    let ring=[];
    for(let i=0;i<130;i++){
      const a=i/130*TAU,h=4+j*3+rand()*5+sin(a*11+j)*3.1+cos(a*8)*2;
      ring.push(polar(41+23*j+rand()*8,a,h));
    }
    for(let i=0;i<ring.length;i++){
      let a=ring[i],b=ring[(i+1)%ring.length],p=mul(a,.73),q=mul(b,.73);
      p[1]=q[1]=-7;g.quad(a,b,q,p,black);
      if(w.i===6){g.quad(a,b,add(b,mul([b[0],28,b[2]],-.075)),add(a,mul([a[0],27,a[2]],-.075)),marble)}
    }
  }
  for(let i=0;i<48;i++){
    const a=rand()*TAU,[x,,z]=polar(33+rand()*19,a);
    if(i%4===0||w.i===2)tower(x,z,-5,1+rand()*2,10+rand()*12,i%3===0);
    else g.box(x,0,z,6,rand()*18+2,6,black);
  }
  if(sea)g.box(0,-1.8,0,110,1,110,0x205678,10);
  else for(let i=0;i<64;i++){
    let [x,,z]=polar(23+rand()*9,i*TAU/64);
    g.gem(x,-3,z,7,sand?3+rand()*4:2+rand()*4,6,stone,0,6);
  }
  // Three aisles, rose window, flanking pinnacles.
  if(w.i===1){
    // The inner grove. Each branch forks into amber leaf clusters.
    const limb=(p,h,dir,n)=>{
      let end=add(p,polar((n===5?.08:.63+rand()*.75)*h,dir,h));
      g.beam(p,end,h*.22,h*.135,0x42272c,0,7);
      if(n){
        for(const s of [-1,1])limb(end,h*(.58+.14*rand()),dir+s*(.35+rand()*.96),n-1);
      }else{
        g.gem(...end,2.7,.94,2.45,rand()>.46?0x597752:0xabb457,0,7);
        g.beam(end,add(end,[.13,-2-rand()*5,.12]),.079,0,0x78a454);
        g.gem(end[0],end[1]-1,end[2],.14,.2,.14,w.fire,4);
      }
    };
    limb([-2,-4,-25],8,.8,5);
    for(let i=0;i<9;i++)g.beam([-2,3,-25],add([-2,-1,-25],polar(7,i*.7)),1,.24,0x42272c);
  }
  if(w.i===2){
    for(const dir of [0,PI]){
      g.at(tr(0,0,0,dir),()=>{
        for(let i=-6;i<=6;i++){
          const x=i*5;
          g.box(x,2,-24,4.97,14,3,stone);
          g.box(x,9,-24,5,1,3.5,light);
          for(let j=-1;j<=1;j++)g.box(x+1.65*j,10,-23,.89,1.55,1.53,light);
          if(i%3===0)tower(x,-21,-1,2.5,15,true);
          else{
            g.box(x,5,-22.3,1.95,6,.1,w.banner,9);
            g.quad([x,7,-22],[x-.55,5,-22],[x,3,-22],[x+.55,5,-22],gold,1);
          }
        }
        arch(0,6,-17,3.91,4,.69);
      });
    }
  }
  if(w.i===3){
    for(let i=-1;i<=1;i++){
      const x=i*19,z=-33+abs(i)*9,h=19-abs(i)*7;
      g.lathe(x,-2,z,[[0,16],[h,1.38]],light,0,4,PI/4);
      g.lathe(x,h-2,z,[[0,1.39],[2,0]],w.fire,4,4,PI/4);
      for(let j=0;j<6;j++){
        g.lathe(x,j*2,z,[[0,16-(j*2+2)/h*14.62+.15],[.28,16-(j*2+2.24)/h*14.62+.15]],gold,1,4,PI/4);
      }
    }
  }
  if(w.i===4){
    for(let i=0;i<5;i++){
      const r=7-i*.95,y=i*3.5;
      g.lathe(-5,y,-26,[[-.9,r],[2.6,r]],w.banner,0,8);
      g.lathe(-5,y,-26,[[2.56,r*1.44],[2.92,r*1.11],[4.2,r*.62]],black,1,8);
      for(let j=0;j<8;j++){
        let [x,,z]=polar(r,j*PI/4);
        post(x-5,z-26,y,2.7,.17,gold);
        g.gem(x*1.21-5,y+1.8,z*1.21-26,.269,.55,.269,0xff7165,4);
        g.beam([x-5,y+3,z-26],[x*1.52-5,y+3.7,z*1.52-26],.25,0,gold,1);
      }
    }
    spire(-5,-26,18,1.1,5,gold);
  }
  if(w.i===5){
    for(const a of [3.28,1.78,-1.96,.12]){
      const [x,,z]=polar(26,a);
      const h=15+4*cos(a*2);
      g.lathe(x,-3,z,[[0,3.8],[h,1.4],[h+.45,2.42],[h+1,2.43],[h+1.1,0]],marble,0,14);
      g.gem(x,h-.54,z,1.14,1.76,1.14,w.fire,4);
      spire(x,z,h+.89,2.53,4,black);
      for(let j=0;j<8;j++){
        const [px,,pz]=polar(1.81,j*PI/4);
        post(x+px,z+pz,h-2,3,.12,black);
      }
    }
  }
  if(w.i===6){
    for(let i=0;i<35;i++){
      const x=(rand()-.5)*42,z=-24-rand()*9,h=5+rand()*13;
      g.beam([x,-4,z],[x+rand()*7-3,h,z+rand()*4],2.44,0,i%3?0x779fd2:0xc1defc,1,5);
    }
    for(let i=-1;i<=1;i++)arch(i*12,3,-20,5.9,6,1,marble);
  }
  if(w.i===7){
    for(let i=0;i<20;i++){
      let a=i*TAU/20;
      g.at(tr(...polar(23,a),a),()=>{
        const h=4+rand()*12;
        g.lathe(0,0,0,[[h-4,0],[h,1.21],[h+5,1.08],[h+7,0]],black,0,5);
        g.gem(0,h+1.4,-1,.21,2.31,.15,w.fire,4,5);
      });
    }
  }
  if(w.i===0||w.i===7)g.at(tr(-5,0,-26,-.1),()=>{
    g.box(0,3,0,11,15,4,black);
    for(let side of [-1,1]){
      tower(5.3*side,0,-2,1.7,16+side*2,true);
      tower(8*side,2,-1,1.1,9,true);
      for(let i=1;i<5;i++){
        g.beam([side*i,12-i*.81,2.1],[side*i,16-i*.81,2.1],.34,0,light);
        g.beam([side*i,0,2.1],[side*i,12-i*.81,2.1],.18,.19,light);
      }
      g.tri([0,15,2.03],[0,10,2.03],[side*5.6,10,2.03],stone);
      g.beam([0,15,2.2],[side*5.8,10,2.2],.18,.17,light);
    }
    arch(0,3,2.5,1.8,3,.33);
    g.box(0,1.65,2.16,3.54,3.3,.2,0x100d16);
    g.at(tr(0,8.94,2.56,0,PI/2),()=>{
      g.ring(0,0,0,1.7,.25,light);g.ring(0,0,0,.49,.09,gold);
      for(let i=0;i<12;i++){
        const p=polar(1.12,i*PI/6);
        g.ring(p[0],0,p[2],.48,.08,gold,1,12);g.ring(p[0],0,p[2],.03,.44,shade(w.fire,.76),4,12);
      }
    });
  });
  // Interlocking ashlar courses and inlaid compass.
  g.lathe(0,0,0,[[-5,15.9],[-.065,16.1],[-.065,0]],black,0,64);
  for(let n=0;n<17;n++){
    const r=n*.94+.008,R=r+.92,N=max(6,Math.floor(R*4.2));
    for(let i=0;i<N;i++){
      const a=(i+.5*(n%2))*TAU/N,b=a+TAU/N-.018/R;
      let y=-rand()*.013;
      const p=polar(r,a,y),q=polar(r,b,y),u=polar(R,b,y),v=polar(R,a,y);
      const c=shade(marble,.68+rand()*.37);
      g.quad(p,q,u,v,c,5);
      g.quad(v,u,add(u,[0,-.07,0]),add(v,[0,-.07,0]),black);
    }
  }
  for(let r of [1.9,2.78,6.56,6.61,10.34,14.91,15.1])g.ring(0,.006,0,r,.029,gold,1,120);
  for(let i=0;i<32;i++){
    g.at(tr(0,.009,0,i*PI/16),()=>{
      g.tri([-.16,0,2],[.16,0,2],[0,0,i%4===0?6.21:2.7],gold,1);
      g.quad([0,0,9.6],[.09,0,10],[0,0,10.27],[-.09,0,10],gold,1);
      if(i%2===0)g.ring(0,.003,5,.26,.024,gold,1,16);
    });
  }
  function tree(a,h,b,depth){
    const p=add(a,[b*h,h,(rand()-.5)*h]);
    g.beam(a,p,h*.093,h*.052,0x302630,0,5);
    if(depth>0){
      tree(p,h*.75,b*.44+rand()*.46-.22,depth-1);
      tree(p,h*.62,(rand()<.5?-1:1)*(.8+rand()),depth-1);
    }else if([1,4].includes(w.i))g.gem(...p,1.2,.58,1,w.i===1?0x36685a:0x813762,0,6);
  }
  function pillar(x,z,h,r){
    g.lathe(x,0,z,[[0,r*1.62],[.27,r*1.62],[.43,r*1.24],[.61,r*1.3],[.77,r],
      [h-.57,r*.92],[h-.32,r*1.22],[h-.18,r*1.14],[h,r*1.43],[h,0]],stone,0,9);
    for(const f of [.42,.8,h-.45])post(x,z,f,.055,r*1.25,gold);
    if(h>4)spire(x,z,h,r*.73,1.78,light);
  }
  for(let i=0;i<24;i++){
    const a=i*TAU/24;
    g.at(tr(...polar(18.55,a),a),()=>{
      const high=(i+w.i)%4===0||[2,4].includes(w.i)&&i%3!==0;
      if(high){
        pillar(-2.36,0,5,.41);pillar(2.36,0,5,.41);
        arch(0,4.8,.2,2.36,3.18,.36);
        if(i!==12){
          const x=1.51;
          g.beam([.81,5.3,-.21],[2.5,5.3,-.21],.04,.04,gold);
          g.quad([x-.57,5.3,-.23],[x+.57,5.3,-.23],[x+.57,2,-.23],[x-.57,2,-.23],w.banner,9);
          g.tri([x-.57,2,-.23],[x+.57,2,-.23],[x,1.23,-.23],w.banner,9);
          g.quad([x,4.9,-.25],[x-.31,4,-.25],[x,2.56,-.25],[x+.31,4,-.25],gold,9);
        }
      }else if(i%3===1||w.i===1)tree([0,-1,1],2.1+rand()*1.9,.14,detail?4:3);
      else pillar(0,0,1.1+rand()*3,.49);
      if(w.i===3||w.i===6||w.i===4)for(let j=0;j<4;j++){
        let h=2+rand()*6;g.beam([j,-2,2],[j+rand()*3,h,4],1.1,0,marble,1,5);
      }
    });
    for(let j=0;j<11;j++){
      const [x,,z]=polar(15.68+rand()*1.23,a+rand()*.26);
      g.gem(x,-.22,z,.44+rand(),.34+rand()*.85,1,shade(stone,.65+rand()*.65),0,5);
    }
  }
  // Windblown vegetation grows between cracks and along the verge.
  for(let j=0;j<(detail?480:145);j++){
    const r=rand()<.82?12.5+rand()*3.2:Math.ceil(2+rand()*10)*.94;
    const [x,,z]=polar(r,rand()*TAU);
    for(let i=0;i<9;i++){
      const a=x+rand()*.52,b=z+rand()*.39,h=(rand()*.61+.1)*(r>12?.87:.32);
      const tip=[a+rand()*.33-.16,h,b+rand()*.21];
      g.tri([a-.04,-.02,b],[a+.04,-.02,b+.038],tip,shade(w.i===6?0xcfddee:w.i===1?0x648146:0xb49a69,.46+rand()*.6),3);
      if(i===0&&j%3===0)g.gem(...tip,.06,.05,.06,w.banner,0,4);
    }
  }
  for(let i=0;i<(detail?400:150);i++){
    const p=polar(rand()*15,TAU*rand()),s=.02+rand()**3*.145;
    g.gem(...p,s,s*.53,s*.89,stone,0,4);
  }
  g.at(tr(grace.x,0,grace.z),()=>{
    for(let i=0;i<3;i++)post(0,0,.105*i,.1,.64-.103*i,i===1?gold:stone,12);
    g.lathe(0,.31,0,[[0,.31],[.4,.13],[.56,.4],[.59,.38],[.45,0]],gold,1,10);
    for(let i=0;i<6;i++)g.beam(polar(.31,i*PI/3,.79),polar(.51,i*PI/3,1.13),.059,0,gold,1);
    g.ring(0,.021,0,.76,.035,0xffcc73,4);
  });
  return g.data();
}
