// Right-handed world. The hero looks along -Z at yaw zero.
export const {sin,cos,atan2,hypot,abs,min,max,PI,sqrt,pow} = Math, TAU=2*PI;
export const clamp=(a,l=0,h=1)=>min(h,max(l,a)), mix=(a,b,t)=>a+(b-a)*t;
export const smooth=t=>clamp(t)**2*(3-2*clamp(t));
export function random(seed){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul=(a,n)=>[a[0]*n,a[1]*n,a[2]*n];
export const unit=a=>mul(a,1/(hypot(...a)||1));
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const rgb=c=>typeof c==='number'?[(c>>16)/255,(c>>8&255)/255,(c&255)/255]:c;
export const shade=(c,t)=>mul(rgb(c),t);
export const polar=(r,a,y=0)=>[r*sin(a),y,r*cos(a)];
export const I=[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
export function mm(a,b){
  const r=new Array(16);
  for(let j=0;j<16;j+=4)for(let i=0;i<4;i++)
    r[i+j]=a[i]*b[j]+a[i+4]*b[j+1]+a[i+8]*b[j+2]+a[i+12]*b[j+3];
  return r;
}
export function point(m,[x,y,z],w=1){
  return [m[0]*x+m[4]*y+m[8]*z+m[12]*w,m[1]*x+m[5]*y+m[9]*z+m[13]*w,m[2]*x+m[6]*y+m[10]*z+m[14]*w];
}
export function tr(x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1){
  const a=cos(ry),b=sin(ry),c=cos(rx),d=sin(rx),e=cos(rz)*s,f=sin(rz)*s;
  return [a*e+b*d*f,c*f,a*d*f-b*e,0, b*d*e-a*f,c*e,a*d*e+b*f,0,b*c*s,-d*s,a*c*s,0,x,y,z,1];
}
export function view(eye,target,fov,aspect){
  const z=unit(sub(eye,target)),x=unit(cross([0,1,0],z)),y=cross(z,x);
  const v=mm([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,0,0,0,1],tr(...mul(eye,-1)));
  const f=1/Math.tan(fov*.5);
  const vp=mm([f/aspect,0,0,0,0,f,0,0,0,0,-1.001,-1,0,0,-.18009,0],v);
  return {eye,vp,ray:[...mul(x,aspect/f),...mul(y,1/f),...mul(z,-1)],project(p){
    const q=point(v,p);
    return [.5-q[0]*f/(2*aspect*q[2]),.5+q[1]*f/(2*q[2]),-q[2]];
  }};
}

// Faces in a batch share one material program. The last attribute chooses the bone.
export class Mesh {
  constructor(){this.raw=new Float32Array(16384); this.n=0;this.m=I;this.b=0}
  at(m,fn){const old=this.m;this.m=mm(old,m);fn();this.m=old}
  vert(p,n,c,k,b=this.b){
    if(this.n+11>this.raw.length){let a=new Float32Array(this.raw.length*2);a.set(this.raw);this.raw=a}
    const a=this.raw;
    a[this.n++]=p[0];a[this.n++]=p[1];a[this.n++]=p[2];
    a[this.n++]=n[0];a[this.n++]=n[1];a[this.n++]=n[2];
    a[this.n++]=c[0];a[this.n++]=c[1];a[this.n++]=c[2];
    a[this.n++]=k;a[this.n++]=b;
  }
  tri(a,b,c,col,k=0,normal=null){
    if(this.m!==I){a=point(this.m,a);b=point(this.m,b);c=point(this.m,c)}
    const n=normal||unit(cross(sub(b,a),sub(c,a))),v=rgb(col);
    this.vert(a,n,v,k);this.vert(b,n,v,k);this.vert(c,n,v,k);
  }
  quad(a,b,c,d,col,k=0){this.tri(a,b,c,col,k);this.tri(c,d,a,col,k)}
  // Rings are [height, radiusX, radiusZ?, offsetX?, offsetZ?]
  lathe(x,y,z,profile,col,k=0,N=10,phase=PI/N){
    let last;
    for(const [dy,r,w=r,dx=0,dz=0] of profile){
      let next=[];
      for(let i=0;i<=N;i++){
        const a=phase+i*TAU/N,p=[x+dx+r*sin(a),y+dy,z+dz+w*cos(a)];
        next.push(p);
        if(i&&last){
          if(last[i][0]!==last[i-1][0]||last[i][2]!==last[i-1][2])this.tri(last[i-1],last[i],p,col,k);
          if(r||w)this.tri(p,next[i-1],last[i-1],col,k);
        }
      }
      last=next;
    }
  }
  box(x,y,z,w,h,d,col,k=0){
    const v=w*.5,u=h*.5,l=d*.5;
    const a=[x-v,y-u,z-l],b=[x+v,y-u,z-l],c=[x+v,y-u,z+l],e=[x-v,y-u,z+l];
    const t=[0,h,0],A=add(a,t),B=add(b,t),C=add(c,t),E=add(e,t);
    this.quad(a,A,B,b,col,k);this.quad(c,C,E,e,col,k);this.quad(b,B,C,c,col,k);this.quad(e,E,A,a,col,k);
    this.quad(E,C,B,A,col,k);this.quad(a,b,c,e,col,k);
  }
  beam(a,b,r,w,col,k=0,N=6){
    const [x,y,z]=sub(b,a),h=hypot(x,y,z);
    this.at(tr(...a,atan2(x,z),atan2(hypot(x,z),y)),()=>this.lathe(0,0,0,[[0,r],[h,w]],col,k,N));
  }
  gem(x,y,z,w,h,d,col,k=0,N=8){
    this.lathe(x,y,z,[[-h,0],[-h*.48,w*.86,d*.86],[0,w,d],[h*.55,w*.84,d*.84],[h,0]],col,k,N);
  }
  ring(x,y,z,r,width,col,k=0,count=80,start=0,end=TAU){
    for(let i=0;i<count;i++){
      const a=mix(start,end,i/count),b=mix(start,end,(i+1)/count),p=(s,t)=>[x+s*sin(t),y,z+s*cos(t)];
      this.quad(p(r,a),p(r,b),p(r+width,b),p(r+width,a),col,k);
    }
  }
  data(){return this.raw.subarray(0,this.n)}
}
