// Original set dressing. The walls, lamps, foliage and landmarks join the
// static colour batch. Only the two water textures need to move each frame.
const CAVERN_PALETTES = [
  {fog:0x1f2246, ceiling:0x191735, rock:[0x292650,0x383361,0x423762,0x27305a,0x56517c], rim:0x4c7095, light:0x3ce6ef},
  {fog:0x34253b, ceiling:0x1b1927, rock:[0x3d3245,0x68464c,0x47374b,0x55404d,0x775056], rim:0xbc7655, light:0xffb32e},
  {fog:0x143f49, ceiling:0x142836, rock:[0x254652,0x326063,0x315063,0x183643,0x537c74], rim:0x68aa86, light:0x57ffce},
  {fog:0x491728, ceiling:0x240f24, rock:[0x2c192d,0x542537,0x341c31,0x602636,0x3b2137], rim:0xd74c26, light:0xff731f},
];

function cavernWater(cx,cz,w,d,lava,falls,lights,way) {
  // Paint seamless tiles once, including wrapped strokes at their edges.
  const tile = paint(lava?"magma":"lake",256,(ctx,s)=>{
    const rand=rng(93745);
    ctx.fillStyle=lava?"#ff9b20":"#104166";
    ctx.fillRect(0,0,s,s);
    if(lava) {
      // Tile the cooling plates by clipping each region to the perpendicular
      // bisectors of the other centres, including neighbours across the seam.
      const centres=Array.from({length:33},()=>[rand()*s,rand()*s]);
      for(const [x,y] of centres){
        let outline=[[-s,-s],[s,-s],[s,s],[-s,s]];
        for(const [a,b] of centres)for(const i of [-s,0,s])for(const j of [-s,0,s]){
          const dx=a+i-x,dy=b+j-y,r2=dx*dx+dy*dy;
          if(!r2 || r2>s*s)continue;
          const cut=[],dist=([u,v])=>u*dx+v*dy-r2*.5;
          outline.forEach((p,k)=>{
            const q=outline[(k+1)%outline.length],m=dist(p),n=dist(q);
            if(m<=0)cut.push(p);
            if((m>0)!==(n>0))cut.push(p.map((v,t)=>v+(q[t]-v)*m/(m-n)));
          });
          outline=cut;
        }
        const fill=rand()<.5?"#c42f1e":"#891c23";
        for(const i of [-s,0,s])for(const j of [-s,0,s]){
          ctx.beginPath();
          for(const [a,b] of outline)ctx.lineTo(x+i+a*.94,y+j+b*.94);
          ctx.closePath();ctx.fillStyle=fill;ctx.fill();
          ctx.lineJoin="round";
          for(const [width,color] of [[11,"#ff500c77"],[5,"#ff9818bb"],[1,"#ffdc5a"]]){
            ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
          }
        }
      }
    }
    for(let i=0;i<125;i++){
      const x=rand()*s,y=rand()*s,w=8+rand()*37,t=.6+rand()*2.4;
      ctx.fillStyle=lava?"#ffda483d":i%9?"#35bbce35":"#88f5ea82";
      for(const dx of [0,-s]) for(const dy of [0,-s]){
        ctx.beginPath();ctx.moveTo(x+dx,y+dy);ctx.lineTo(x+dx+w*.58,y+dy+t*2);
        ctx.lineTo(x+dx+w,y+dy);ctx.lineTo(x+dx+w*.6,y+dy+t);ctx.fill();
      }
    }
  },w/4,d/4);
  tile.anisotropy=2;
  const res=SET.quality==="low" ? .44 : .85;
  const pool = new THREE.PlaneGeometry(w,d,Math.ceil(w*res),Math.ceil(d*res)).rotateX(-Math.PI/2);
  const surface=pool.attributes.position, tint=[];
  for(let i=0;i<surface.count;i++){
    const x=cx+surface.getX(i),z=cz+surface.getZ(i);
    let nearest=20;
    for(const p of way)nearest=Math.min(nearest,(p.x-x)**2+(p.z-z)**2);
    const shade=Math.min(.98,.38+nearest*.052);
    let r=shade,g=shade,b=shade;
    for(const [a,y,c,col] of lights){
      const strength=.6/((a-x)**2+(c-z)**2+.52+y*y*.12);
      r+=strength*((col>>16)&255)/255;g+=strength*((col>>8)&255)/255;b+=strength*(col&255)/255;
    }
    tint.push(r,g,b);
  }
  pool.setAttribute("color",new THREE.Float32BufferAttribute(tint,3));
  add(pool,new THREE.MeshBasicMaterial({map:tile,vertexColors:true}),cx,-.67,cz,world,false);
  world.userData.pool=tile;

  if(!falls.length) return;
  const sheet=paint(lava?"firefall":"spring",128,(ctx,s)=>{
    const rand=rng(912);
    ctx.fillStyle=lava?"#ff871a":"#4ec3d2";ctx.fillRect(0,0,s,s);
    for(let i=0;i<80;i++){
      ctx.fillStyle=lava?(i%2?"#ffdc4c88":"#ff421280"):(i%2?"#c8fffb85":"#1b7aaf5e");
      const x=rand()*s,y=rand()*s,w=rand()*9+1,h=rand()*82+20;
      ctx.fillRect(x,y,w,h);ctx.fillRect(x,y-s,w,h);
    }
  },1,2);
  sheet.anisotropy=1;
  const pos=[],uv=[],color=[];
  for(const [x,z,y,w,angle] of falls){
    const rows=[[0,-.72,1.1,.61],[.12,-.36,1,1],[.86,y-.49,.81,.8],[1,y,.78,.92]];
    const vertex=(side,k)=>{
      const [v,h,spread,c]=rows[k],dx=(side-.5)*spread*w;
      pos.push(x+Math.cos(angle)*dx,h,z+Math.sin(angle)*dx);
      uv.push(side,v); color.push(c,c,c);
    };
    for(let i=1;i<rows.length;i++){
      vertex(0,i-1);vertex(1,i-1);vertex(1,i);
      vertex(1,i);vertex(0,i);vertex(0,i-1);
    }
  }
  const stream=new THREE.BufferGeometry();
  for(const [key,arr,n] of [["position",pos,3],["uv",uv,2],["color",color,3]])
    stream.setAttribute(key,new THREE.Float32BufferAttribute(arr,n));
  add(stream,new THREE.MeshBasicMaterial({map:sheet,side:THREE.DoubleSide,vertexColors:true}),0,0,0,world,false);
  world.userData.cascade=sheet;
}
function animateScenery(t){
  const {pool,cascade}=world.userData;
  if(SET.calm)t=0;
  if(pool)pool.offset.set(.015*t,.027*t);
  if(cascade)cascade.offset.y=.76*t;
}

function dressCavern(h,cave,lights) {
  const course=h.course||0, palette=CAVERN_PALETTES[course], low=SET.quality==="low";
  const kingdom=course===2, mine=course===1, lava=course===3, caves=course===0;
  const serial=typeof H==="number"?H:0;
  const rand=rng(19381+417*serial+course*391);
  const cube=new THREE.BoxGeometry(), rock=new THREE.DodecahedronGeometry(), post=new THREE.CylinderGeometry(1,1,1,8);
  const tip=new THREE.ConeGeometry(1,1,6), drum=new THREE.CylinderGeometry(1,1,1,10).rotateX(Math.PI/2);
  const box=(x,y,z,w,t,d,color,ry=0,rz=0,lit=true)=>cave.solid(cube,x,y,z,0,ry,rz,w,t,d,color,lit);
  const stone=(x,y,z,w,t,d,col)=>cave.solid(rock,x,y,z,rand()*.46,rand()*5,rand()*.4,w,t,d,col);
  const colour=()=>palette.rock[Math.floor(rand()*5)];
  const point=(q,u,f=0)=>[q.x+u*Math.cos(q.a)+f*Math.sin(q.a), q.z+u*Math.sin(q.a)-f*Math.cos(q.a)];
  const place=q=>(u,y,f,w,t,d,col,tilt=0,lit=true)=>{
    const [x,z]=point(q,u,f);box(x,y,z,w,t,d,col,-q.a,tilt,lit);
  };
  const glow=(x,y,z,c)=>lights.push([x,y,z,c]);
  const hw=h.hw, margin=hw+1.24;
  const gap=(x,z)=>Math.min(...h.way.map(q=>Math.hypot(x-q.x,z-q.z)),Math.hypot(h.line.at(-1)[0]-x,h.line.at(-1)[1]-z));
  const cx=(h.xmin+h.xmax)/2, cz=(h.zmin+h.zmax)/2,W=h.xmax-h.xmin+15,D=h.zmax-h.zmin+17;
  scene.fog.color.set(palette.fog);scene.background.set(palette.fog);
  const falls=[];
  // Ceiling spikes don't descend into lob trajectories or establishing views.
  box(cx,10.2,cz,W+8,1,D+8,palette.ceiling);
  function pillar(x,z,r,y,rot){
    // Tilted facets, strata along the foot and a cool cap.
    const ring=(i,k)=>{
      const a=rot+i*Math.PI/3, s=[1.14,1,.95,.69][k]*r;
      return [x+s*Math.cos(a),[-1,y*.25,y*.84,y][k]+.16*Math.cos(2*a+k),z+s*Math.sin(a)];
    };
    const base=new THREE.Color(colour()),lip=new THREE.Color(palette.rim);
    for(let i=0;i<6;i++){
      const facet=.82+.16*Math.cos(i*Math.PI/3+rot);
      const c=k=>[lava?lip:base,base,base,lip][k].clone().multiplyScalar(facet*[1.03,1.1,.72,.55][k]);
      for(let k=0;k<3;k++){
        const a=ring(i,k),b=ring(i+1,k),d=ring(i,k+1),e=ring(i+1,k+1);
        cave.tri(a,b,e,c(k),c(k),c(k+1));cave.tri(e,d,a,c(k+1),c(k+1),c(k));
      }
      cave.tri(ring(i,3),ring(i+1,3),[x,y+.1,z],base);
    }
  }
  const wall=(x,z)=>{
    pillar(x,z,1.7+rand()*.85,11.5,rand()*5);
    const dx=Math.sign(cx-x),dz=Math.sign(cz-z);
    pillar(x+dx*1.4,z+dz*1.4,.75+rand()*.85,1+rand()*5,rand()*5);
    stone(x,7,z,2+rand(),2+rand(),2.6,colour());
  };
  for(let x=cx-W/2;x<=cx+W/2+1;x+=2.25){wall(x,cz-D/2);wall(x,cz+D/2);}
  for(let z=cz-D/2;z<=cz+D/2+1;z+=2.25){wall(cx-W/2,z);wall(cx+W/2,z);}
  for(let i=0;i<(low?30:76);i++) {
    const x=cx+(rand()-.5)*W,z=cz+(rand()-.5)*D;
    cave.solid(tip,x,8.1+rand(),z,Math.PI,rand(),rand()*.15,.4+rand(),2+rand()*3,.36+rand(),colour());
  }

  function cluster(x,y,z,size,violet=false) {
    const colors=violet?[0xa887ff,0xffbdfe,0x875dfd,0x6448b5,0xc584ff]:[0x41cadd,0xd6fff9,0x3ff7ee,0x1686ca,0x74f0ff];
    for(const k of [-1,0,1]){
      const r=size*(k?.10:.16),height=size*(k?.43+rand()*.37:1);
      const bx=x+k*size*.15,bz=z+size*(k?.09:0);
      const facet=(i,t,s)=>{
        const a=i*Math.PI*.4+1.2;
        return [bx+Math.cos(a)*r*s+t*k*height*.32,y+t*height,bz+Math.sin(a)*r*s+t*.06];
      };
      for(let i=0;i<5;i++){
        const a=facet(i,0,.7),b=facet(i+1,0,.7),c=facet(i+1,.73,1),d=facet(i,.73,1);
        const bright=new THREE.Color(colors[i]),dark=bright.clone().multiplyScalar(.32);
        cave.tri(a,b,c,dark,dark,bright);cave.tri(a,c,d,dark,bright,bright);
        cave.tri(d,c,facet(0,1,0),bright,bright,new THREE.Color(0xf4ffff));
      }
    }
    glow(x,y+size*.55,z+.17,violet?0xaf55ff:0x00caff);
  }
  function lantern(x,y,z){
    for(const offset of [-.18,.18]) box(x,y+offset,z,.29,.075,.29,0x4d3547);
    box(x,y,z,.21,.32,.21,0xffef95,0,0,false);
    box(x,y-.072,z,.235,.037,.235,0xffb642,0,0,false);
    cave.solid(tip,x,y+.28,z,0,0,0,.18,.17,.18,0xc27b43);
    glow(x,y,z+.13,0xff9234);
  }

  // Patinaed chain, timber and brass fittings frame the crystal caverns.
  function scaffold(q) {
    const X=hw+1.54, B=place(q);
    if([-1,1].some(s=>gap(...point(q,s*X))<X-.3))return;
    for(const side of [-1,1]){
      B(side*X,2.06,0,.42,5.62,.57,mine?0x9f5133:0x854637);
      B(side*X,1.75,-.29,.18,4.5,.015,0xb96b43);
      for(const y of [.48,.69,3.94,4.49])B(side*X,y,0,.51,.125,.64,0x38405c);
      B(side*(X-.71),4.05,0,.29,2.06,.38,0xb46e43,side*.85);
      const [x,z]=point(q,side*(X-.54),-.46);
      B(side*(X-.54),3.52,-.46,.035,1.91,.035,0xffbe6c);
      lantern(x,2.33,z);
    }
    B(0,4.84,0,2*X+.86,.44,.65,mine?0x634654:0x854331);
    B(0,5.06,0,2*X+.97,.09,.78,0xc47d47);
    for(let j=0;j<=12;j++){
      const a=(j/12-.5)*2, y=4.6-.64*(1-a*a);
      B(a*X,y,-.35,.54,.024,.024,0x342946,a*.35);
      if(j%2!==0)B(a*X,y-.09,-.35,.104,.159,.104,mine?0xffab4a:0xffdd78,0,false);
    }
  }
  function trestle(x,z,side) {
    const q={x,z,a:side*Math.PI/2}, B=place(q);
    for(const s of [-1,1]){
      B(0,.82,s*.51,9,.27,.22,0x713933);
      B(0,1.11,s*.4,9,.1,.09,0x898396);
      for(const u of [-4,-1.33,1.33,4]){
        B(u,0,s*.51,.22,1.91,.22,0x884935);
        B(u,.24,s*.51,.29,.135,.29,0x383446);
        if(s===-1 && u!==4)B(u+1.33,-.04,-.65,2.92,.14,.1,0xa86d49,.51);
      }
    }
    for(let i=-10;i<=10;i++)B(.434*i,.997,0,.31,.14,1.44,i%2?0xc17d43:0xac673f);
    const cart=u=>{
      for(const sign of [-1,1]) for(const side of [-1,1]){
        const [x,z]=point(q,u+sign*.48,side*.41);
        cave.solid(drum,x,1.35,z,0,-q.a,0,.22,.22,.18,0x373044);
        cave.solid(drum,x,1.35,z,0,-q.a,0,.09,.09,.19,0xffbf60);
      }
      B(u,1.54,0,1.38,.22,.94,0x3c354a);
      B(u,1.85,0,1.55,.59,.93,0x746275);
      B(u,2.17,0,1.78,.12,1.08,0x383447);
      for(const s of [-1,1]){
        B(u+s*.68,1.87,0,.13,.68,1,0xcc7541,-s*.15);
        B(u+s*.66,1.82,-.505,.088,.088,.044,0xffbd66);
      }
      const [x,z]=point(q,u);
      if(caves) cluster(x,2.12,z,.84,serial%2===1);
      else for(let i=-1;i<=1;i++){
        const [a,b]=point(q,u+i*.41);stone(a,2.19,b,.34,.24+rand()*.24,.35,i?0x403549:0xf99735);
      }
    };
    cart(-.45);
    if(mine)cart(1.45);
    B(-3.7,1.74,-.6,.11,1.6,.11,0x695146);
    const [a,b]=point(q,-3.7,-.6);lantern(a,2.74,b);
  }
  // Stepped owl monuments guard the flooded galleries.
  function guardian(q) {
    const B=place(q);
    for(let i=0;i<4;i++)B(0,-.53+i*.32,0,3.44-i*.39,.33,3.32-i*.33,i%2?0x415d60:0x577977);
    B(0,1.61,0,1.68,2.25,1.43,0x456060);
    B(0,2.29,-.72,1.68,.14,.091,0xd5933d);
    for(let i=0;i<3;i++)B(0,1.93-.25*i,-.74,.5-.10*i,.42-.1*i,.125,0xe8b753,.785);
    B(0,3.17,0,2.28,1.4,1.68,0x70857c);
    B(0,3.89,0,2.43,.28,1.81,0x325256);
    B(0,4.09,0,2,.15,1.43,0xffbd53);
    B(0,3.02,-.92,.41,.41,.31,0xf6ab43,.785);
    for(const s of [-1,1]){
      B(s*.99,1.52,0,.53,1.87,1.73,0x577378,s*.12);
      B(s*.52,3.24,-.85,.73,.54,.15,0x142e3a);
      B(s*.52,3.21,-.94,.37,.15,.04,0x75ffca,0,false);
      B(s*.54,3.63,-.96,1.21,.25,.39,0xbac38d,s*.34);
      B(s*1.05,4.07,0,.39,.99,1.38,0x637972,-s*.26);
      const [x,z]=point(q,s*.52,-1.06);glow(x,3.21,z,0x37efbd);
    }
  }
  function cascade(q,width,height) {
    const B=place(q);
    for(const side of [-1,1]){
      const [x,z]=point(q,side*(width*.52+.43),.38);
      pillar(x,z,.89,height+.77,rand());
      if(kingdom) {
        B(side*(width*.52+.43),height*.5,.05,.85,height+1.3,1.31,0x426860);
        B(side*(width*.52+.43),height,.05,1,.26,1.51,0xf3ae48);
      }
    }
    B(0,height+.05,.68,width+1,.53,1.52,kingdom?0x73897f:colour());
    B(0,height-.13,.03,width*.88,.28,.45,lava?0xffac15:0x78f0fd);
    const [xx,zz]=point(q,0,-.18);
    falls.push([xx,zz,height,width,q.a]);
    for(let i=0;i<10;i++){
      const [x,z]=point(q,(rand()-.5)*width,-.23-rand()*.4);
      stone(x,-.56,z,.32,.12+rand()*.24,.34,lava?0xff9e27:0x95fff0);
    }
    for(const y of [height-.36,-.24]) glow(xx,y,zz,palette.light);
  }
  const exterior=serial%2?-1:1;
  const flank=(s,distance)=>s<0?h.xmin-distance:h.xmax+distance;
  // A cut through the old freight line. Place landmarks outside the entire
  // track bounding box, even where the route folds back on itself.
  if(caves||mine){
    trestle(flank(exterior,3.47),-4.8,exterior);
    if(mine) {
      for(let i=0;i<4;i++){
        const s=-exterior,x=flank(s,3.65+.22*i),z=-3-i*2.15,y=2.6+rand()*2.8;
        cave.solid(post,x,y*.5-.5,z,0,0,0,.75,y+1,.75,0x693d3a);
        for(const f of [.12,.5,.84,.99])cave.solid(post,x,y*f,z,0,0,0,.82,.17,.82,0x36344c);
        cave.solid(post,x,y*.94,z,0,0,0,.78,.14,.78,0xffba2f,false);
        glow(x,y*.94,z,palette.light);
      }
    }
  }
  if(kingdom) for(const s of [-1,1]){
    guardian({x:flank(s,2.79),z:-4.34,a:s*.96});
    for(let z=-9.1;z>h.zmin;z-=4){
      const x=flank(s,2.8),height=3+rand()*3;
      cave.solid(post,x,height*.5-.4,z,0,0,0,.78,height+.8,.78,0x69867b);
      for(const y of [height-.44,height,.3])box(x,y,z,1.95,.36,1.95,0x445959);
      box(x,height-.25,z,1.77,.08,1.77,0xe4a540);
    }
  }
  if(lava) for(const s of [-1,1]){
    for(let z=-1.54;z>h.zmin;z-=1.21){
      const x=flank(s,1.69+rand()*1.13);
      const fallsZ=s===-exterior?-5.1:h.zmin+2;
      const y=Math.abs(z-fallsZ-1.25)<2.4 ? .24+rand()*.32 : .6+rand()*3.5;
      pillar(x,z,.65+rand()*.4,y,rand());
      if(z< -4 && rand()>.46)glow(x-s*.85,.12,z,0xff4720);
    }
  }
  if(!mine){
    const s=-exterior;
    cascade({x:flank(s,4.41),z:kingdom?-8:-5.1,a:s*1.19},kingdom?3.2:2.28,kingdom?6.75:4.72);
    if(kingdom||lava) cascade({x:flank(-s,4),z:h.zmin+2,a:-s*1.39},1.91,5.27);
  }

  if(caves||mine)for(let i=11;i<h.way.length-4;i+=18)scaffold(h.way[i]);

  // Clusters sit on islands rather than on the playing surface. Leave open
  // water at intervals so the silhouettes don't merge into one continuous bank.
  for(const s of [-1,1]){
    for(let i=s<0?5:7;i<h.way.length-1;i+=low?9:6){
      const q=h.way[i],[x,z]=point(q,s*(margin+rand()*.31));
      if(gap(x,z)<margin-.01)continue;
      const tint=caves?0x305872:kingdom?0x275961:colour();
      stone(x,-.29,z,.85,.62,.8,tint);
      stone(x+.23*s,.01,z+.22,.66,.36,.48,colour());
      if(caves){
        const violet=(i+serial)%4===1;
        if(i<8 || (i+serial)%5!==0)
          cluster(x,.07,z,i<8?(s<0?2.55:2.06):.77+rand()*1.37,violet);
      } else if(lava){
        pillar(x,z,.42+rand()*.3,.29+rand()*.6,rand());
      } else if(mine) {
        if((i+serial)%4===1){
          box(x,.35,z,.66,.68,.66,0xac5c32);
          for(const j of [-1,1])box(x,.35,z,.08,.87,.69,0xe3994b,0,j*.75);
          lantern(x,.91,z);
        }else{
          for(const j of [-1,1]){
            const t=.77+rand()*.65;
            cave.solid(post,x,t*.5,z+j*.23,0,0,0,.17,t,.17,0x854535);
            cave.solid(post,x,t-.15,z+j*.23,0,0,0,.19,.12,.19,0x464157);
          }
        }
      }
      if(!low && (kingdom||caves)) {
        const [sx,sz]=point(q,s*(margin-.23),-.35);
        for(let j=-2;j<=2;j++)cave.solid(tip,sx+.12*j,.48,sz,0,0,-.42*j,.08,.54+rand()*.36,.046,j%2?0x43b799:0x78ca85);
        for(let j=0;j<2;j++){
          const t=.3+rand()*.32, [xx,zz]=point(q,s*(margin-.42),.16+j*.22);
          box(xx,.18+t*.5,zz,.05,t,.05,0xffdeb3);
          stone(xx,.18+t,zz,t*.32,t*.19,t*.34,0xff6b68);
        }
      }
    }
  }
  const end={x:h.line.at(-1)[0],z:h.line.at(-1)[1],a:h.way.at(-1).a};
  const arch=place(end);
  arch(0,1.54,2.35,4.4,4.25,.35,palette.ceiling);
  for(let i=0;i<9;i++){
    const a=i*Math.PI/8;
    arch(2*Math.cos(a),1.22+2*Math.sin(a),1.95,.78,.51,.68,
      i===4?palette.light:palette.rock[i%2?2:4],a-Math.PI/2);
  }
  for(const s of [-1,1]){
    arch(2*s,.4,1.95,.55,1.65,.66,palette.rock[2]);
    const [x,z]=point(end,1.52*s,.85);
    if(caves)cluster(x,-.34,z,1.53,s===1);
    else pillar(x,z,.4,1.57,rand());
    const [a,b]=point(end,1.89*s,1.4);
    if(caves||mine)lantern(a,1.63,b);
    else {
      arch(1.89*s,1.73,1.39,.31,.31,.29,palette.light,.785,false);
      glow(a,1.73,b,palette.light);
    }
  }
  cavernWater(cx,cz,W+9,D+9,lava,falls,lights,h.way);
  for(const g of [cube,rock,post,tip,drum])g.dispose();
  return {end,at:point};
}



