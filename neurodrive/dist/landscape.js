/* Static backdrop. Render once onto the same world-space surface as the track. */
(function(){
  "use strict";
  const TAU=Math.PI*2;
  function surface(w,h){
    const el=typeof OffscreenCanvas!=="undefined" ? new OffscreenCanvas(w,h) : document.createElement("canvas");
    el.width=w;el.height=h;return el;
  }
  function disk(c,x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();
  }
  function halo(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,"transparent");disk(c,x,y,r,g);
  }
  // Build the tree canopies and broad cast shadows just once, never per frame.
  function canopy(rand,index){
    const sprite=surface(112,112),c=sprite.getContext("2d");
    c.translate(56,56);
    const tone=index%3;
    const dark=["#0c1917","#0b1718","#111b1a"][tone];
    const mid=["#1c3029","#182b2b","#24312b"][tone];
    const light=["#31483a","#2b4140","#3b4737"][tone];
    function tuft(x,y,r,fill){
      c.beginPath();
      for(let j=0;j<15;j++){
        const a=TAU*j/15, size=r*(.7+rand()*.45);
        c.lineTo(x+Math.cos(a)*size,y+Math.sin(a)*size);
      }
      c.closePath();c.fillStyle=fill;c.fill();
    }
    halo(c,9,13,43,"#02070aea");
    tuft(10,14,31,"#01050785");
    tuft(4,7,29,"#030708bd");
    tuft(0,0,30,dark);
    for(let ring=0;ring<3;ring++){
      const count=10-4*ring;
      for(let j=0;j<count;j++){
        const a=TAU*(j+.3*ring+rand()*.36)/count,d=20-9*ring+rand()*4;
        const x=d*Math.cos(a),y=d*Math.sin(a),r=8+rand()*5;
        tuft(x+1,y+2,r,"#071011cc");
        tuft(x,y,r,dark);
        const sunny=(x+y)<(rand()-.3)*32;
        tuft(x-2,y-2,r*.81,sunny?mid:"#15231f");
        if(sunny)tuft(x-3,y-4,r*.51,light);
        for(let k=0;k<6;k++)disk(c,x-6+rand()*10,y-6+rand()*10,rand()*1.7+.4,rand()>.55?"#99bc9026":"#04100c55");
      }
    }
    return sprite;
  }
  let kit;
  function textureKit(){
    let s=91314;
    const rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
    const grain=surface(223,223),g=grain.getContext("2d");
    const p=g.createImageData(223,223);
    for(let j=0;j<p.data.length;j+=4){
      const value=rand()>.5?182:0;
      p.data[j]=p.data[j+1]=p.data[j+2]=value;
      p.data[j+3]=rand()*(value?10:53);
    }
    g.putImageData(p,0,0);
    return {grain,trees:Array.from({length:10},(_,i)=>canopy(rand,i))};
  }
  globalThis.drawLandscape=function(c,track){
    const path=track.path,edge=track.width/2;
    const assets=kit||(kit=textureKit());
    let seed=12397+(track.length*100|0);
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
    const pts=[];
    let area=0;
    for(let i=0;i<path.length;i++){
      const p=path[i],q=path[(i+1)%path.length],b=pts[pts.length-1];
      if(!b||(p.x-b.x)**2+(p.y-b.y)**2>=36)pts.push(p);
      area+=p.x*q.y-p.y*q.x;
    }
    const inward=area>0?1:-1;
    // Signed clearance to the nearest centerline sample. Positive faces infield.
    function clearance(x,y){
      if(x<0||x>1000||y<0||y>650)return -200;
      let k=0,dist2=Infinity;
      for(let i=0;i<pts.length;i++){
        const dx=x-pts[i].x,dy=y-pts[i].y,d=dx*dx+dy*dy;
        if(d<dist2){k=i;dist2=d}
      }
      const p=pts[k],q=pts[(k+1)%pts.length];
      const inner=((q.x-p.x)*(y-p.y)-(q.y-p.y)*(x-p.x))*inward>0;
      return (inner?1:-1)*Math.sqrt(dist2);
    }
    c.save();
    const ground=c.createRadialGradient(460,300,45,500,310,720);
    ground.addColorStop(0,"#1b2926");ground.addColorStop(.62,"#172321");ground.addColorStop(1,"#0d1518");
    rect(-300,-250,1600,1150,ground);
    c.save();c.translate(500,325);c.rotate(-.53);
    for(let i=-1000;i<1000;i+=48)rect(i,-1000,24,2000,"#050c1116");
    c.restore();
    c.beginPath();
    for(const p of path)c.lineTo(p.x,p.y);
    c.closePath();c.lineJoin="round";
    function corridor(extra,col){c.lineWidth=track.width+2*extra;c.strokeStyle=col;c.stroke()}
    corridor(23,"#0c141759");corridor(21,"#25302f");corridor(16,"#121d1d");
    corridor(14,"#24302e");corridor(12,"#1b2425");
    rect(-300,-250,1600,1150,c.createPattern(assets.grain,"repeat"));

    // Find a straight with adequate setbacks for a pit building or grandstand.
    const buildings=[];
    for(const len of [156,95]){
      let best=-Infinity,winner=null;
      for(let k=0;k<pts.length;k+=4){
        const p=pts[k],a=p.angle,co=Math.cos(a),si=Math.sin(a);
        for(const sign of [-1,1]){
          const x=p.x-si*sign*(edge+49),y=p.y+co*sign*(edge+49);
          if(x<65||x>935||y<62||y>588)continue;
          if(Math.abs(x-500)<132+len*.5&&Math.abs(y-325)<78+Math.abs(si)*len*.5)continue;
          if(buildings.some(b=>Math.hypot(x-b.x,y-b.y)<325))continue;
          let score=(len===156?y:650-y)*.17-20*Math.abs(si);
          for(let d=-len*.5;d<=len*.5;d+=len/6){
            const u=x+d*co,v=y+d*si,h=Math.abs(clearance(u,v))-edge;
            if(u<20||u>980||v<26||v>624||h<42){score=-Infinity;break}
            score-=1.5*Math.abs(h-49);
          }
          if(score>best){best=score;winner={x,y,a,co,si,sign,len}}
        }
      }
      if(winner)buildings.push(winner);
    }
    function occupied(x,y,r){
      for(const b of buildings){
        const dx=x-b.x,dy=y-b.y;
        if(Math.abs(dx*b.co+dy*b.si)<b.len/2+r+7&&Math.abs(dy*b.co-dx*b.si)<r+22)return true;
      }
      return false;
    }
    // Uneven stands of trees, with larger clearings in the infield.
    for(let j=-268;j<920;j+=15){
      for(let i=-320;i<1320;i+=16){
        const x=i+rand()*16,y=j+rand()*15;
        const d=clearance(x,y),r=6+rand()*11;
        if(Math.abs(d)<edge+23+r||occupied(x,y,r))continue;
        if(d>0&&Math.abs(x-500)<155&&Math.abs(y-360)<97)continue;
        const patch=Math.sin(x*.023+y*.013)+Math.cos(y*.031-x*.014)+.5*Math.sin(.049*(x-y));
        if(patch+rand()*1.4<(d>0?1.82:-.44))continue;
        const sz=r*3.6;
        c.drawImage(assets.trees[(rand()*10)|0],x-sz/2,y-sz/2,sz,sz);
      }
    }
    for(const {x,y,a,sign,len} of buildings){
      c.save();c.translate(x,y);c.rotate(a);c.scale(1,sign);c.translate(-len/2,0);
      rect(-5,-21,len+10,42,"#20282a");
      rect(-5,-21,len+10,.9,"#596461");rect(-5,20,len+10,1,"#414946");
      rect(2,-9,len+3,26,"#090d10");rect(0,-13,len,24,"#101619");
      for(let n=0;n<len;n+=8)rect(n,-20,.7,5,"#63716e");
      const count=Math.round(len/18),w=len/count;
      for(let n=0;n<count;n++){
        const u=n*w;
        rect(u,-13,w-.8,19,"#374145");rect(u,-12,w-.8,6,"#475254");
        rect(u,-13,w-.8,1,"#69716d");rect(u,5,w-.8,1,"#1d2629");
        for(let z=1;z<w;z+=2)rect(u+z,-11,.5,16,"#0a111442");
        rect(u+2,7,w-3,1.5,n%3===0?"#95ae45":"#505b5f");
        if(n%2===0){
          rect(u+6,-3,7,6,"#232b30");rect(u+5,-4,7,5,"#525b5b");
          disk(c,u+8.5,-1.5,1.8,"#283437");
        }
      }
      for(let n=0;n<3;n++)rect(len*.5+n*3-6,-12,1.4,18,"#b3ca5b");
      c.restore();
    }
    // A few modest lamps, with a cool pool of light falling over the service path.
    for(let k=5;k<pts.length;k+=27){
      const p=pts[k],a=p.angle,side=(k%2?1:-1);
      const x=p.x-Math.sin(a)*side*(edge+18),y=p.y+Math.cos(a)*side*(edge+18);
      if(Math.abs(clearance(x,y))<edge+15)continue;
      c.save();c.translate(x,y);c.rotate(a);
      halo(c,0,-side*6,32,"#c3e7ff23");halo(c,0,0,9,"#a6d2ff29");
      rect(-3,-1.5,7,4,"#0f171d");rect(-3,-1.5,6,1.7,"#d4e6e9");c.restore();
    }
    c.restore();
  };
})();
