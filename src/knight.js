import {Mesh,tr,mm,PI,TAU,sin,cos,mix,clamp,smooth,shade,point,add,polar,abs} from './geometry.js';
import {CHARACTERS} from './lore/characters.js';
import {MAGIC_SCHOOLS} from './lore/magicSchools.js';

export const mantles=[null,0x7d182a,0x17515b,0x30344b,0xd1b789,0x381522];
export const helmets=['Coroa solar','Asas de aço','Chifres','Capuz'];
export function costume(id,helm,dye){
  const a=CHARACTERS[id];
  return {metal:a.armorHex,gold:a.trimHex,cloth:mantles[dye]||a.capeHex,
    blade:a.bladeHex,glow:MAGIC_SCHOOLS[a.school].color,helm:helm<0?['vandaya','zimmer','prolok','krammus'].indexOf(id):helm,
    broad:id==='prolok'?1.17:id==='zimmer'?.91:1};
}
export function foeStyle(w,boss){
  return {metal:boss?0x383646:0x524952,gold:boss?0xcd9053:0x92816d,cloth:boss?w.banner:0x483338,
    blade:boss?0xa69784:0x9297a0,glow:boss?w.fire:0xff6939,helm:boss?[2,3,0,1,3,2,1,0][w.i]:1,boss,broad:boss?1.16:.94};
}
export function knight(style){
  const m=new Mesh();
  const {metal,gold,cloth,blade,glow,helm,boss,broad}=style;
  const steel=shade(metal,1.53),dark=0x191725,leather=0x37252a;
  const plate=(x,y,z,rows,c=steel,N=10)=>m.lathe(x,y,z,rows,c,1,N);
  const line=(p,q,r=.009,c=gold)=>m.beam(p,q,r,r,c,1,5);
  const jewel=(x,y,z,r,c=glow)=>m.gem(x,y,z,r,.021+r,r*.65,c,4,6);
  const band=(y,r,w,c=gold,h=.024)=>plate(0,y,0,[[0,r,w],[h,r,w]],c,12);
  // Cuirass, gorget and fauld
  m.b=0;
  plate(0,0,0,[[-.09,.2,.16],[.17,.187,.145],[.39,.298*broad,.204],[.54,.316*broad,.169],[.64,.15,.124],[.65,0]],metal,12);
  for(let i=0;i<4;i++){
    const y=.04+i*.064,r=.205+i*.017;
    plate(0,y,0,[[-.04,r,.175],[0,r+.009,.18],[.07,r,.175]],steel);
    band(y,r+.012,.182,i===0?gold:metal,.012);
  }
  for(let s of [-1,1]){
    for(let i=0;i<3;i++){
      let a=[0,.26+i*.074,-.192-i*.012],b=[s*(.259+.024*i)*broad,.36+i*.072,-.096],c=[0,.38+i*.075,-.228];
      m.tri(a,b,c,steel,1);line(a,b,.011);
    }
    line([0,.46,-.223],[s*.205,.608,-.106],.018);
    m.gem(s*.224,.56,-.134,.057,.055,.038,gold,1);
    jewel(s*.224,.56,-.167,.019);
  }
  m.gem(0,.44,-.229,.076,.126,.037,gold,1);jewel(0,.445,-.26,.042);
  band(.6,.223,.185,cloth,.085);band(.666,.231,.186);
  band(-.02,.236,.19,leather,.081);band(.057,.238,.192);band(-.018,.239,.193);
  m.box(0,.02,-.19,.104,.091,.036,gold,1);m.box(0,.02,-.207,.072,.057,.008,dark);
  for(let i=0;i<12;i++){
    const a=i*PI/6;
    m.at(tr(0,-.033,0,a),()=>{
      let h=i===6?.39:.22+.052*(i%2);
      m.quad([-.063,0,.175],[.063,0,.175],[.084,-h,.277],[-.084,-h,.277],i===6?cloth:metal,2);
      line([-.081,-h+.021,.274],[.081,-h+.021,.274],.009);
      jewel(0,-.057,.205,.009,gold);
    });
  }
  // Helmet and blackened visor
  m.b=1;
  plate(0,0,0,[[-.065,.109,.121],[.04,.14,.151],[.19,.162,.173],[.286,.122,.139],[.348,0]],helm===3?cloth:steel,12);
  plate(0,.135,-.04,[[-.086,.14,.15],[.069,.16,.164]],dark);
  if(helm===3)plate(0,0,.035,[[-.075,.197,.163],[.214,.19,.19],[.32,.139,.159],[.414,0,0,0,.13]],cloth);
  for(let s of [-1,1]){
    m.tri([0,.126,-.216],[.145*s,.165,-.122],[0,.064,-.214],dark,1);
    line([0,.134,-.221],[.139*s,.181,-.136],.012);
    line([.026*s,.117,-.218],[.104*s,.144,-.174],.011,glow);
    m.beam([.019*s,.116,-.223],[.119*s,.146,-.164],.011,.004,glow,4,5);
    m.tri([0,.095,-.228],[s*.143,.126,-.135],[0,-.041,-.176],steel,1);
    m.tri([s*.143,.126,-.135],[0,-.041,-.176],[s*.137,-.028,-.092],metal,1);
    line([0,-.041,-.178],[s*.137,-.028,-.1]);
    for(let j=1;j<=3;j++)line([s*.023*j,.077,-.234+j*.016],[s*.023*j,.014,-.206+j*.014],.006,dark);
    if(helm===2){
      const v=[[s*.106,.18,0],[s*.249,.194,.036],[s*.33,.29,.052],[s*.354,.43,.015],[s*.301,.624,-.043]];
      for(let j=0;j<4;j++)m.beam(v[j],v[j+1],.082-j*.019,j===3?0:.067-j*.019,j===0?gold:steel,1,8);
    }else if(helm===1){
      for(let j=0;j<4;j++)m.beam([s*.145,.095+j*.034,-.034],[s*(.185+.023*j),.234+j*.064,.222-j*.027],.038,0,j%2?gold:blade,1,5);
    }else if(helm===0){
      for(let j=0;j<3;j++)m.beam([s*j*.047,.176,-.182+j*.019],[s*j*.086,.51-.061*j,.059],.039,0,gold,1,5);
      for(let j=0;j<8;j++)m.beam([0,.24,.059],[.028*sin(j),.53-j*.075,.18+j*.028],.062,.024,cloth,2,6);
    }
  }
  line([0,-.039,-.18],[0,.16,-.232],.012);
  line([0,.162,-.231],[0,.312,-.12],.015);
  jewel(0,.175,-.217,.025);
  if(boss){
    m.at(tr(0,.171,.284,0,PI/2),()=>{
      m.ring(0,0,0,.38,.015,gold,1,48);
      m.ring(0,.01,0,.414,.006,glow,4,48);
      for(let i=-5;i<=5;i++){
        const a=(i+10)*PI/10;
        m.beam(polar(.409,a),polar(.49+.075*(i%2===0),a),.025,0,gold,1);
      }
    });
  }
  for(let s=0;s<2;s++){
    const sign=2*s-1;
    m.b=2+s*2;
    plate(0,0,0,[[-.32,.077],[-.09,.101],[.045,.106],[.094,0]],leather);
    for(let i=0;i<3;i++){
      const y=.01-i*.057,r=.186*broad-.018*i;
      plate(sign*.03,y,0,[[-.069,r,r*.95],[.005,r*.93,r*.89],[.09,r*.57,r*.66],[.119,0]],i===0?steel:metal);
      plate(sign*.03,y,0,[[-.073,r*1.013,r*.98],[-.051,r*1.013,r*.98]],gold);
    }
    if(boss||broad>1.1)for(let j=-1;j<=1;j++)m.beam([.091*sign,.024,.092*j],[sign*(.233-.033*abs(j)),.294-.093*abs(j),.136*j],.062,0,gold,1,7);
    m.b++;
    plate(0,0,0,[[.059,0],[.012,.104],[-.179,.084],[-.285,.062]],steel,8);
    for(let j=0;j<3;j++)band(-.085-j*.089,.102-j*.013,.102-j*.013,j===1?metal:gold);
    m.gem(0,-.32,0,.075,.107,.086,leather,1);
    for(let j=0;j<4;j++)m.box(.049*sign,-.28-j*.028,-.02,.056,.023,.115,metal,1);
    m.b=6+s*3;
    plate(0,0,0,[[0,.125,.147],[-.31,.105,.096],[-.45,.09]],dark);
    for(let j=0;j<3;j++){
      plate(.021*sign,-.112-j*.067,0,[[-.086,.132,.139],[.034,.121,.133]],steel);
      band(-.19-j*.067,.142,.144,j===2?gold:metal,.017);
    }
    m.b++;
    plate(0,0,0,[[.038,.098],[-.121,.116],[-.32,.076],[-.4,.078]],steel);
    m.gem(0,-.028,-.079,.103,.129,.077,metal,1);
    line([0,.081,-.127],[0,-.049,-.164],.012);
    line([0,-.049,-.164],[0,-.338,-.083],.01);
    band(-.34,.083,.087);band(-.127,.12,.12,metal);
    m.b++;
    plate(0,0,-.048,[[-.085,.101,.187,0,-.016],[-.041,.106,.201,0,-.021],[.027,.093,.133],[.078,.078,.084,0,.04]],steel);
    m.box(0,-.089,-.059,.173,.034,.316,dark);
    for(let j=0;j<3;j++)m.box(0,.012-j*.017,-.129-j*.039,.152,.021,.022,j===2?gold:metal,1);
  }
  // Kite shield, set forward of the left gauntlet.
  m.b=12;
  const shield=[[0,.44,-.04],[.282,.309,0],[.271,.014,0],[.18,-.234,.012],[0,-.442,-.03],[-.18,-.234,.012],[-.271,.014,0],[-.282,.309,0]];
  for(let i=0;i<8;i++){
    let p=shield[i],q=shield[(i+1)%8];
    m.tri([0,.045,-.135],p,q,i%2?metal:cloth,1);line(p,q,.021);
    if(i%2===0)line([0,.045,-.137],p,.011);
    m.gem(...p,.025,.025,.025,gold,1,5);
  }
  m.gem(0,.044,-.138,.084,.108,.05,gold,1);jewel(0,.044,-.18,.046);
  // Longsword, diamond cross-section, fuller, swept cross guard.
  m.b=13;
  m.beam([0,0,.244],[0,0,-.21],.031,.031,leather,1,8);
  for(let j=0;j<7;j++)line([0,0,.181-j*.054],[0,0,.168-j*.054],.034);
  m.gem(0,0,.247,.071,.065,.084,gold,1);
  for(const s of [-1,1]){
    m.beam([0,0,-.174],[s*.206,0,-.14],.046,.029,gold,1,7);
    m.beam([s*.188,0,-.14],[s*.284,0,-.226],.036,0,gold,1,6);
    const w=boss?.113:.069;
    for(const side of [-1,1]){
      const p=[0,.027*side,-.192],q=[s*w,0,-.192],u=[s*w*.58,0,-1.25],v=[0,.016*side,-1.25];
      m.quad(p,q,u,v,s===1?blade:shade(blade,.76),1);
      m.tri(u,v,[0,0,-1.52],blade,1);
      m.beam(p,v,.01,.003,glow,4,4);
    }
  }
  jewel(0,.04,-.181,.042);
  // Each row follows a different cloth joint.
  const row=(i,j)=>[(([0,.025,.14,.26,.38,.5,.62,.74,.86,.975,1][j])-.5)*(.49+i*.049),i===9?.05*sin(j*8)+.027*(j%3):0,.032*cos(j*2.1+i*.29)-.033*abs(j-5)];
  for(let i=0;i<9;i++)for(let j=0;j<10;j++){
    for(const [a,b] of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]){
      let col=i===8||j===0||j===9?shade(gold,.63):shade(cloth,.70+.21*cos(j*2)+i*.04);
      m.vert(row(i+a,j+b),[.42*sin((j+b)*2.1),.14,1],shade(col,1),2,14+i+a);
    }
  }
  // Embroidered star. The thread shares the cloth's joints, including in a roll.
  const thread=(x,y)=>{
    const i=Math.floor(y),u=y-i,j=Math.floor(x),v=x-j;
    const at=k=>row(k,j).map((q,n)=>mix(q,row(k,j+1)[n],v));
    const a=at(i),b=at(i+1);
    const p=a.map((q,n)=>mix(q,b[n],u));
    p[1]-=.149*u;p[2]+=.044;
    m.vert(p,[.07,0,1],shade(gold,1.24),1,14+i);
  };
  function embroider(a,b,c,d,w){
    const steps=12,L=Math.hypot(c-a,d-b),ox=(d-b)*w/L,oy=(a-c)*w/L*.54;
    for(let i=0;i<steps;i++){
      for(const [t,s] of [[0,1],[1,1],[1,-1],[1,-1],[0,-1],[0,1]]){
        thread(mix(a,c,(i+t)/steps)+s*ox,mix(b,d,(i+t)/steps)+s*oy);
      }
    }
  }
  for(let j=0;j<16;j++){
    const a=j*PI/8,b=a+PI/8;
    embroider(5+1.84*sin(a),3.24+1.18*cos(a),5+1.84*sin(b),3.24+1.18*cos(b),.059);
  }
  for(let z of [-1,1]){
    embroider(5,1.3,5+z*.48,3.22,.075);embroider(5+z*.48,3.22,5,6.66,.075);
    embroider(5+z*2.53,3.22,5,2.92,.072);embroider(5+z*2.53,3.22,5,3.49,.072);
  }
  return m.data();
}

export function pose(a,clock,preview=false){
  const act=a.act,t=a.t,u=clamp(t/a.dur),walk=a.walk,phase=a.stride;
  const breath=sin(clock*2.42+a.seed),bob=abs(sin(phase))*.057*walk;
  const roll=act==='roll'?smooth(u):0,tuck=sin(roll*PI),fall=act==='dead'?smooth(u):0;
  const hurt=act==='hurt'||act==='stun'?sin(PI*sqrtTime(u)):0;
  const attack=['light','heavy','sweep','smash','stab','burst'].includes(act);
  const heavy=act==='heavy'||act==='smash'||act==='burst';
  const guard=a.block,heal=act==='heal'?sin(PI*u):0,magic=act==='magic'?sin(PI*u):0;
  const side=a.combo===1||act==='sweep'?-1:1;
  let wind=0,cut=0,release=0;
  if(attack){
    wind=smooth(t/(a.at*.76));
    cut=smooth((t-a.at+.125)/.24);
    release=smooth((t-a.at-.135)/Math.max(.08,a.dur-a.at-.135));
  }
  const strength=wind*(1-release),twist=side*(cut*1.76-.86)*strength;
  const lean=(.12+walk*.17+guard*.15+strength*(cut*.61-.17)-hurt*.56+tuck*.41);
  const root=tr(a.x,(.95+bob+.011*breath-.35*tuck-.69*fall-.095*hurt-.115*strength*cut)*a.scale,a.z,a.yaw,-roll*TAU+fall*1.49,fall*.18,a.scale);
  const bones=[mm(root,tr(0,0,0,twist+.105*sin(phase)*walk-.14*guard,-lean,-.13*hurt))];
  bones[1]=mm(bones[0],tr(0,.66,-.01,-twist*.57+.054*breath,lean*.71-.036+.25*heal));
  for(let j=0;j<2;j++){
    const s=j*2-1,step=sin(phase)*s*walk,lift=max0(-cos(phase)*s)*walk;
    const bend=.22+.76*lift+.84*tuck+.25*hurt+.14*guard;
    const hip=.08+step*.69+.39*lift-s*.135+.61*tuck+.12*guard+.31*strength*cut;
    const b=6+j*3;
    bones[b]=mm(root,tr(s*.132,0,0,-s*.09,hip,s*.096));
    bones[b+1]=mm(bones[b],tr(0,-.43,0,0,-bend));
    bones[b+2]=mm(bones[b+1],tr(0,-.406,0,0,bend-hip-lift*.4));
    let swing=-step*.41+.045+.13*tuck,spread=s*(.161+.021*breath),yaw=0,elbow=.37+.38*walk+tuck;
    if(j===1){
      swing+=strength*(heavy?1.91-cut*.89:.38+cut*.73)+heal*.9;
      spread+=strength*(heavy?.18:.86-.67*cut);
      yaw+=strength*side*(cut*1.95-1.03);
      elbow+=strength*(heavy?.84-.99*cut:.38-.52*cut)+heal*1.24;
    }else{
      swing+=.07+.54*guard+magic*.83-.45*strength;
      elbow+=.18+.55*guard+.21*magic;
      yaw-=guard*.69;
    }
    const i=2+j*2;
    bones[i]=mm(bones[0],tr(s*.316*a.style.broad,.513,0,yaw,swing,spread));
    bones[i+1]=mm(bones[i],tr(0,-.317,0,0,elbow,0));
    const hand=point(bones[i+1],[0,-.32,0]);
    if(j===0){
      bones[12]=tr(...hand,a.yaw+.83*(1-guard),-.19-.64*tuck,.09,a.scale);
      bones[12]=mm(bones[12],tr(0,0,-.119));
    }else{
      const idle=preview?-.49:-.24-.15*walk;
      let pitch=mix(idle,heavy?1.94-2.47*cut:.48-.77*cut,strength)+.051*breath+.89*guard;
      let turn=mix(preview?-.67:-.41,heavy?-.23+.38*cut:side*(cut*3.58-1.8),strength);
      if(act==='stab'){pitch=mix(idle,0,strength);turn=mix(-.41,0,strength)}
      bones[13]=tr(...hand,a.yaw+turn,pitch-roll*TAU+fall*1.38,1.1-.91*strength,a.scale*(1-.61*heal));
    }
  }
  for(let i=0;i<10;i++){
    const f=(i===9?1:i*.121);
    bones[14+i]=mm(bones[0],tr(.089*sin(clock*2.33-f*4)*f,.597-f*(1.25-.27*walk-.56*tuck),
      .203+sin(f*2.26)*(.21+.06*breath)+f*(walk*.63+.18*strength+tuck*.5)+.041*sin(clock*3-f*5),.13*sin(clock*2-f*2)*f));
  }
  return bones;
}
const max0=t=>Math.max(0,t),sqrtTime=t=>Math.sqrt(t);
