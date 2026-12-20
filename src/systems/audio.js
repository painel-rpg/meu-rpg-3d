// A small polyphonic score with an eight-bar harmonic cycle, bells and war drums.
export class Sound{
  constructor(opt){
    this.opt=opt;this.step=0;this.battle=false;
  }
  unlock(){
    if(!window.AudioContext)return;
    if(!this.ctx){
      const c=this.ctx=new AudioContext();
      const out=c.createDynamicsCompressor();out.connect(c.destination);
      this.score=c.createGain();this.bus=c.createGain();this.score.connect(out);this.bus.connect(out);
      const echo=c.createDelay(),repeat=c.createGain();
      echo.delayTime.value=.39;repeat.gain.value=.27;this.score.connect(echo);echo.connect(repeat);repeat.connect(echo);repeat.connect(out);
      this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate);
      const data=this.noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      this.next=c.currentTime;this.volumes();
      this.timer=setInterval(()=>this.schedule(),100);
    }
    if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
  }
  volumes(){
    if(!this.ctx)return;
    const t=this.ctx.currentTime;
    this.score.gain.setTargetAtTime(this.opt.music*.0065,t,.05);
    this.bus.gain.setTargetAtTime(this.opt.sfx*.008,t,.05);
  }
  tone(start,freq,end,dur,amp,type='sine',attack=.009,bus=this.bus){
    const c=this.ctx,v=c.createGain();
    let o,output;
    if(type==='air'){
      o=c.createBufferSource();o.buffer=this.noise;
      output=c.createBiquadFilter();output.type='bandpass';output.Q.value=.85;o.connect(output);
    }else{o=c.createOscillator();o.type=type;output=o}
    output.frequency.setValueAtTime(freq,start);output.frequency.exponentialRampToValueAtTime(end,start+dur);
    v.gain.setValueAtTime(.0001,start);v.gain.linearRampToValueAtTime(amp,start+attack);
    v.gain.exponentialRampToValueAtTime(.0001,start+dur);
    output.connect(v);v.connect(bus);o.start(start);o.stop(start+dur+.03);
  }
  schedule(){
    const c=this.ctx;if(c.state!=='running')return;
    if(this.next<c.currentTime)this.next=c.currentTime;
    if(this.next>c.currentTime+.24)return;
    const t=this.next,n=this.step++,f=this.battle?.356:.55;
    this.next+=f;
    if(!this.opt.music)return;
    const chord=[[38,45,53,64],[34,41,50,60],[36,43,52,62],[33,40,48,55],[38,45,53,57],[41,48,55,60],[34,41,50,57],[33,40,49,55]][Math.floor(n/8)%8];
    const hz=m=>440*2**((m-69)/12);
    if(!(n%8)){
      chord.forEach((m,j)=>{
        const p=hz(m);
        this.tone(t,p,p*.996,14*f,.19/(1+j*.35),'triangle',f*1.4,this.score);
        this.tone(t,p*2.006,p*2,15*f,.07,'sine',2*f,this.score);
      });
    }
    if([1,3,6].includes(n%8)){
      let p=hz(chord[[2,3,1,2,1,3,2][n%7]]+12);
      this.tone(t,p,p*.999,3,.112,'sine',.027,this.score);
      this.tone(t,p*3,p*3,.82,.024,'sine',.012,this.score);
    }
    if(this.battle){
      this.tone(t,112,41,n%4?.36:1,n%4?.21:.54,'sine',.012,this.score);
      this.tone(t,1080,85,.41,.13,'air',.01,this.score);
    }
  }
  play(k){
    if(!this.ctx||!this.opt.sfx)return;
    const t=this.ctx.currentTime;
    const ring=(f,v=.19,d=.77)=>[1,2.01,3.54].forEach((r,i)=>this.tone(t,f*r,f*r*.992,d/(1+i*.52),v/(1+i),'sine'));
    const noise=(a,b,d,v)=>this.tone(t,a,b,d,v,'air',d*.19);
    switch(k){
      case 'tap':ring(667,.097,.36);noise(810,270,.14,.21);break;
      case 'wind':noise(164,795,.57,.32);break;
      case 'roll':noise(891,136,.52,.63);break;
      case 'swing':noise(4180,160,.38,.66);break;
      case 'hit':noise(3580,170,.29,.8);ring(415,.24,.64);this.tone(t,166,44,.42,.61);break;
      case 'pain':noise(2058,83,.42,.82);this.tone(t,122,28,.66,.58,'triangle');break;
      case 'block':case 'parry':noise(4150,490,.3,.7);ring(k==='parry'?1120:750,.28,1.45);break;
      case 'cast':case 'flask':this.tone(t,210,1093,.82,.2,'triangle',.32);break;
      case 'spell':noise(3070,578,.65,.51);ring(962,.12);break;
      case 'slam':case 'death':case 'rage':noise(1390,51,1.79,.82);this.tone(t,135,25,2,.86,'triangle');break;
      case 'win':case 'up':case 'start':
        [293.66,440,587.33,698.46,880].forEach((p,i)=>this.tone(t+i*.105,p,p,2.55,.115,'sine',.026));break;
    }
  }
}
