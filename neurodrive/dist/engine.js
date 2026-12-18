/* NeuroDrive simulation. No dependencies, renderer or wall-clock inputs. */
(() => {
  "use strict";
  const HZ=30, RANGE=170, MAX_SPEED=215, POP=100, DT=1/HZ;
  const RAYS=[-90,-55,-25,0,25,55,90];
  const directions=RAYS.map(d=>[Math.cos(d*Math.PI/180),Math.sin(d*Math.PI/180)]);
  const courses=[
    {name:"루키 서킷",width:76,points:[
      [305,567],[465,567],[680,567],[825,535],[916,425],[914,324],
      [844,230],[804,135],[727,78],[625,107],[544,199],[450,232],
      [354,169],[273,96],[181,83],[103,140],[76,234],[111,325],
      [154,393],[143,492],[179,551],[232,567]
    ]},
    {name:"헤어핀 밸리",width:72,points:[
      [242,564],[480,564],[779,563],[899,521],[924,447],[885,380],
      [741,356],[686,300],[744,253],[847,237],[905,181],[889,110],
      [809,78],[553,77],[471,131],[483,231],[536,311],[515,383],
      [432,405],[340,361],[309,264],[310,153],[255,85],[164,91],
      [92,166],[76,307],[91,461],[145,541]
    ]},
    {name:"스위치백",width:66,points:[
      [245,570],[385,559],[465,492],[522,417],[588,419],[659,499],
      [770,559],[870,531],[919,443],[885,352],[754,298],[653,263],
      [649,192],[741,169],[839,195],[902,164],[890,99],[806,71],
      [554,78],[448,139],[350,172],[235,91],[145,89],[77,163],
      [111,242],[248,275],[322,301],[332,360],[270,402],[149,390],
      [85,421],[79,500],[138,557]
    ]}
  ];
  function randomStream(seed){
    let x=seed>>>0;
    return ()=>{
      x=(x+0x6d2b79f5)|0;
      let t=Math.imul(x^(x>>>15),1|x);
      t^=t+Math.imul(t^(t>>>7),61|t);
      return ((t^(t>>>14))>>>0)/4294967296;
    };
  }
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function spline(points){
    // Centripetal Catmull-Rom; resample by arc length for an unbiased progress score.
    const dense=[],n=points.length;
    const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    let length=0;
    function append(x,y){
      const prev=dense[dense.length-1];
      if(prev)length+=Math.hypot(x-prev.x,y-prev.y);
      dense.push({x,y,s:length});
    }
    for(let i=0;i<n;i++){
      const a=points[(i+n-1)%n],b=points[i],c=points[(i+1)%n],d=points[(i+2)%n];
      const l=Math.sqrt(dist(a,b)),m=Math.sqrt(dist(b,c)),r=Math.sqrt(dist(c,d));
      const u=[0,1].map(j=>m*((b[j]-a[j])/l-(c[j]-a[j])/(l+m)+(c[j]-b[j])/m));
      const v=[0,1].map(j=>m*((c[j]-b[j])/m-(d[j]-b[j])/(m+r)+(d[j]-c[j])/r));
      const steps=Math.ceil(m*m);
      for(let k=0;k<steps;k++){
        const t=k/steps,f=t*t*(3-2*t),g=t*(1-t)*(1-t),h=t*t*(t-1);
        append(b[0]+(c[0]-b[0])*f+u[0]*g+v[0]*h,b[1]+(c[1]-b[1])*f+u[1]*g+v[1]*h);
      }
    }
    append(points[0][0],points[0][1]);
    const path=[],N=Math.ceil(length/2);
    for(let i=0,j=1;i<N;i++){
      const s=i*length/N;
      while(dense[j].s<s)j++;
      const a=dense[j-1],b=dense[j],f=(s-a.s)/(b.s-a.s);
      path.push({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,angle:0});
    }
    for(let i=0;i<N;i++){
      const a=path[(i+N-1)%N],b=path[(i+1)%N];
      path[i].angle=Math.atan2(b.y-a.y,b.x-a.x);
    }
    return {path,length};
  }
  function validate(course){
    const points=course?.points,w=course?.width??76;
    if(!Array.isArray(points)||points.length<4)return "점을 4개 이상 찍어 주세요.";
    if(points.length>100)return "점은 100개까지만 찍을 수 있어요.";
    if(!Number.isFinite(w)||w<48||w>110)return "트랙 폭이 범위를 벗어났어요.";
    for(let i=0;i<points.length;i++){
      const p=points[i];
      if(!Array.isArray(p)||p.length<2||!Number.isFinite(p[0])||!Number.isFinite(p[1])||p[0]<0||p[0]>1000||p[1]<0||p[1]>650)return "트랙 영역 안에 점을 찍어 주세요.";
    }
    for(let i=0;i<points.length;i++){
      const p=points[i],q=points[(i+1)%points.length];
      if(Math.hypot(p[0]-q[0],p[1]-q[1])<32)return "서로 붙어 있는 점을 조금 더 벌려 주세요. 마지막 점은 자동으로 연결돼요.";
    }
    const {path,length}=spline(points),n=path.length;
    if(length<480)return "코스를 조금 더 크게 그려 주세요.";
    const margin=w/2+5, gap=w+8, skip=Math.ceil(gap*.78);
    for(let i=0;i<n;i+=2){
      const a=path[i];
      if(a.x<margin||a.y<margin||1000-a.x<margin||650-a.y<margin)return "가장자리의 점을 안쪽으로 옮겨 주세요.";
      const b=path[(i+12)%n];
      if(Math.cos(a.angle-b.angle)<0.38)return "너무 뾰족한 코너가 있어요. 커브를 완만하게 만들어 주세요.";
      for(let j=i+skip;j<i+n-skip;j+=3){
        const c=path[j%n];
        if((a.x-c.x)**2+(a.y-c.y)**2<gap*gap)return "코스가 겹치거나 너무 가까워요. 간격을 벌려 주세요.";
      }
    }
    return "";
  }
  const STRIDE=501, CELLS=STRIDE*326;
  const cell=(x,y)=>((x*.5+.5)|0)+(((y*.5+.5)|0)*STRIDE);
  class Track{
    constructor(course){
      const error=validate(course);
      if(error)throw new Error(error);
      const curve=spline(course.points);
      this.width=course.width??76;
      this.name=course.name;
      this.path=curve.path;
      this.length=curve.length;
      const nearest=this.nearest=new Uint16Array(CELLS);
      const free=this.free=new Float32Array(CELLS);
      free.fill(Infinity);
      const radius=this.width/2;
      this.path.forEach(({x,y},i)=>{
        const y1=Math.floor((y+radius+3)/2),x1=Math.floor((x+radius+3)/2);
        for(let j=Math.ceil((y-radius-3)/2);j<=y1;j++){
          const dy=(j*2-y)**2;
          for(let k=Math.ceil((x-radius-3)/2);k<=x1;k++){
            const d=dy+(k*2-x)**2, idx=j*STRIDE+k;
            if(d<free[idx]){free[idx]=d;nearest[idx]=i}
          }
        }
      });
      for(let i=0;i<CELLS;i++)free[i]=radius-Math.sqrt(free[i]);
    }
    sense(car){
      // Distance-field ray marching, 2 world units per cell.
      const cos=Math.cos(car.angle),sin=Math.sin(car.angle);
      for(let j=0;j<7;j++){
        const v=directions[j],dx=cos*v[0]-sin*v[1],dy=sin*v[0]+cos*v[1];
        let r=0;
        while(r<RANGE){
          const margin=this.free[cell(car.x+r*dx,car.y+r*dy)];
          if(margin<=.45)break;
          r+=Math.max(1.65,margin*.93);
        }
        r=Math.min(r,RANGE);
        car.inputs[j]=r/RANGE;
        car.rays[j].x=car.x+dx*r;car.rays[j].y=car.y+dy*r;
      }
      car.inputs[7]=car.speed/MAX_SPEED;
    }
  }
  function brain(rand){
    const matrix=(n,m)=>Array.from({length:n},()=>Array.from({length:m},()=>(rand()*2-1)*.25));
    return {w1:matrix(6,9),w2:matrix(2,7)};
  }
  function apply(inputs,layer,out){
    for(let i=0;i<out.length;i++){
      const row=layer[i];
      let sum=row[inputs.length];
      for(let k=0;k<inputs.length;k++)sum+=row[k]*inputs[k];
      out[i]=Math.tanh(sum);
    }
  }
  function child(a,b,rand,mutation){
    const blend=rand()<.45?rand()*.55:0;
    const strength=rand()<.55 ? .18 : .75;
    function layer(A,B){
      return A.map((row,j)=>row.map((w,k)=>{
        const mix=w+(B[j][k]-w)*blend;
        return rand()<mutation?clamp(mix+strength*(rand()+rand()+rand()-1.5),-3.5,3.5):mix;
      }));
    }
    return {w1:layer(a.w1,b.w1),w2:layer(a.w2,b.w2)};
  }
  function newCar(track,network,id){
    const {x,y,angle}=track.path[0];
    const car={x,y,angle,id,speed:90,alive:true,finished:false,progress:0,
      brain:network,inputs:Array(8).fill(0),hidden:Array(6).fill(0),outputs:[0,0],
      rays:directions.map(()=>({x,y})),index:0,arc:0,steer:0,stagnant:0,time:null};
    think(track,car);
    return car;
  }
  function think(track,car){
    track.sense(car);
    apply(car.inputs,car.brain.w1,car.hidden);
    apply(car.hidden,car.brain.w2,car.outputs);
  }
  function score(c){
    return c.progress+(c.finished ? .2/(1+c.time) : 0);
  }
  class Simulation{
    constructor(track,{seed=42,mutation=.1}={}){
      this.track=track;
      this.seed=seed>>>0;this.mutation=mutation;
      this.rand=randomStream(this.seed);
      this.gen=1;
      this.history=[];
      this.limit=Math.ceil((track.length/72+2)*HZ);
      this.start(Array.from({length:POP},()=>brain(this.rand)));
    }
    start(brains){
      this.cars=brains.map((b,i)=>newCar(this.track,b,i+1));
      this.alive=POP;this.time=0;this.ticks=0;this.finished=0;
      this.leader=this.cars[0];
    }
    drive(c){
      const t=this.track;
      // A bounded steering response and drag-limited acceleration.
      c.steer+=(c.outputs[0]-c.steer)*.4;
      c.speed=clamp(c.speed+DT*(90+145*c.outputs[1]-.64*c.speed),0,MAX_SPEED);
      c.angle+=c.steer*c.speed*DT/36;
      const dx=Math.cos(c.angle),dy=Math.sin(c.angle);
      c.x+=dx*c.speed*DT;c.y+=dy*c.speed*DT;
      const index=t.nearest[cell(c.x,c.y)],n=t.path.length;
      let delta=index-c.index;
      if(delta>n/2)delta-=n;
      if(delta<-n/2)delta+=n;
      c.arc+=delta;c.index=index;
      const hit=t.free[cell(c.x+dx*5.5,c.y+dy*5.5)]<5.5||t.free[cell(c.x-dx*5.5,c.y-dy*5.5)]<5.5;
      if(!hit && c.arc/n>c.progress){c.progress=Math.min(1,c.arc/n);c.stagnant=0}
      else c.stagnant++;
      if(c.progress>=1){c.finished=true;c.time=this.time;this.finished++}
      if(hit||c.finished||c.stagnant>HZ||c.arc<c.progress*n-18||this.ticks>=this.limit){
        c.alive=false;this.alive--;
      }else think(t,c);
    }
    step(){
      this.time=++this.ticks/HZ;
      let leader=null;
      for(const car of this.cars)if(car.alive){
        this.drive(car);
        if(car.alive&&(!leader||car.progress>leader.progress))leader=car;
      }
      if(leader){this.leader=leader;return}
      const ranked=this.cars.slice().sort((a,b)=>score(b)-score(a));
      const best=ranked[0],record={
        gen:this.gen,best:best.progress,avg:ranked.reduce((v,c)=>v+c.progress,0)/POP,
        finished:this.finished,time:best.time,mutation:this.mutation
      };
      this.history.push(record);
      const rand=this.rand,brains=ranked.slice(0,5).map(c=>c.brain);
      const parent=()=>ranked[Math.floor(rand()**2*15)].brain;
      while(brains.length<POP)brains.push(child(parent(),parent(),rand,this.mutation));
      this.gen++;
      this.start(brains);
      return record;
    }
  }
  globalThis.Drive={courses,Track,Simulation,validate,HZ,MAX_SPEED,RANGE,POP,RAYS};
})();
