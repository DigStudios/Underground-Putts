// Most props are assembled in model space into one coloured buffer per
// moving part. Groups live under world and are released by disposeTree.
function propBuilder(parent) {
  const positions=[],colors=[];
  const cube=new THREE.BoxGeometry(), wheel=new THREE.CylinderGeometry(1,1,1,12);
  function part(x,y,z,w,h,d,tint,angle=0,g=cube){
    const color=new THREE.Color(tint), c=Math.cos(angle),s=Math.sin(angle);
    const a=g.attributes.position,n=g.attributes.normal,ix=g.index;
    for(let j=0;j<ix.count;j++) {
      const k=ix.getX(j),u=w*a.getX(k),v=h*a.getY(k);
      const light=.85+.27*(n.getY(k)*c+n.getX(k)*s)+.13*n.getZ(k)-.1*n.getX(k);
      positions.push(x+u*c-v*s,y+u*s+v*c,z+d*a.getZ(k));
      colors.push(color.r*light,color.g*light,color.b*light);
    }
  }
  function finish(){
    cube.dispose();wheel.dispose();
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
    parent.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true})));
  }
  return {part,wheel,finish};
}
function obstacleTile(parent,kind,w,d,y=.006){
  const map=paint("tile-"+kind,256,(ctx,S)=>{
    const colors={rough:"#236549",sand:"#dea251",fair:"#79ba5a",tunnel:"#132037",exit:"#243d50"};
    const random=rng(514),purple=kind==="tunnel";
    ctx.fillStyle=colors[kind]||"#183449";
    ctx.fillRect(0,0,S,S);
    if(purple||kind==="exit"){
      ctx.translate(128,128);
      for(let i=7;i>0;i--){
        ctx.rotate(Math.PI/14);
        ctx.strokeStyle=purple?"#c998ff":"#5bfadd";
        ctx.lineWidth=i*1.15;
        ctx.beginPath();
        for(let j=0;j<=6;j++)ctx.lineTo(Math.cos(j*Math.PI/3)*i*17,Math.sin(j*Math.PI/3)*i*17);
        ctx.stroke();
      }
    }else{
      for(let i=0;i<3200;i++){
        ctx.fillStyle=i%2?"#33261f42":"#fffde959";
        ctx.fillRect(random()*S,random()*S,2,kind==="sand"?2:5);
      }
      ctx.strokeStyle="#f7edb28c";ctx.lineWidth=4;ctx.setLineDash([12,8]);
      ctx.strokeRect(4,4,248,248);
    }
  });
  const m=add(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map}),0,y,0,parent,false);
  m.rotation.x=-Math.PI/2;
  return m;
}
function decorateMechanism(parent,o,theme){
  const {part:b,finish,wheel}=propBuilder(parent);
  const {kind,w,d,height:h}=o, gold=0xffc15a,dark=0x303048;
  const stone=theme===2?0xb9996e:theme===3?0x674559:0x70688b;
  if(kind==="cart"){
    // Iron chassis, wooden panels, brass rims, a load of blue ore.
    wheel.rotateX(Math.PI/2);
    b(0,.205,0,w,.106,d*.93,dark);
    b(0,.405,0,w-.035,.349,d-.058,0x995239);
    for(const s of [-1,1]){
      b(s*.311,.42,0,.066,.425,d,dark);
      for(const side of [-1,1]){
        const tire=(z,r,t)=>b(s*.26,.132,side*z,r,r,.069,t,0,wheel);
        tire(.264,.127,0x323044);tire(.271,.084,0x9eabb2);tire(.28,.042,gold);
        for(const y of [.366,.51])b(s*.311,y,side*.307,.025,.025,.02,gold);
      }
      b(0,.404,s*.282,.644,.074,.02,gold);
    }
    for(let j=0;j<6;j++)b((j%3-1)*.195,.579,Math.floor(j/3)*.166-.088,.181,.147,.157,
      j%2?0x58a6b3:0x36506a,j*.27);
    b(0,.579,0,w,.073,d,dark);
  }else if(kind==="gate"){
    b(0,h*.5,0,w,h,d*.7,theme===1?0x9f472b:stone);
    for(let j=-3;j<=3;j++){
      b(j*.437,h*.55,0,.362,h*.61,d*.84,theme===2?0x826041:dark);
      b(j*.437,h*.55,0,.18,.19,d*.87,gold,Math.PI/4);
      b(j*.437,h*.55,0,.064,.064,d*.9,0xfff5a6,Math.PI/4);
    }
    b(0,h-.062,0,w,.124,d,dark);b(0,.073,0,w,.146,d,gold);
    for(let i=-7;i<=7;i++)b(i*.208,.073,0,.106,.135,d+.004,dark,-.5);
  }else if(kind==="rotor"){
    b(0,h*.5,0,w,h*.88,d*.9,dark);
    for(const side of [-1,1]) {
      b(side*(w/2-.17),h*.5,0,.34,h,d,theme===3?0xff7442:gold);
      for(const x of [.33,.5,.67])b(side*x,h*.5,0,.075,h*.8,d,stone,-.34*side);
    }
    b(0,h*.5,0,.18,h,.18,gold,0,wheel);
    b(0,h*.75,0,.127,h*.57,.127,stone,0,wheel);
  }else if(o.span){
    const width=o.span,depth=d+.07;
    b(0,-.11,0,width,.172,depth,dark);
    const count=kind==="turntable"?5:10;
    for(let j=0;j<count;j++) b(0,-.022,depth*((j+.5)/count-.5),width-.068,.065,
      depth/count-.011,kind==="turntable"?(j%2?0xc6ac7f:0xb29673):
      kind==="lift"?(j%2?0x547386:0x68868c):j%2?0xa55c35:0xc77b42);
    for(const s of [-1,1]){
      b(s*(width/2-.028),-.021,0,.055,.069,depth,gold);
      if(kind==="lift")b(s*1.22,-.73,0,.24,1.25,1.66,0x4e4051);
    }
    if(kind==="turntable"){
      b(0,.012,0,.35,.004,.35,dark,0,wheel);
      b(0,.016,0,.24,.004,.24,gold,Math.PI/4);
    }
  }else{
    b(0,h*.5,0,w,h,d,stone);
    b(0,h*.19,0,w+.005,.036,d+.005,gold);
    b(0,h*.82,0,w+.005,.055,d+.005,dark);
    b(0,h+.001,0,w*.65,.005,d*.5,gold);
  }
  finish();
}
function cutChannel(g,o){
  // Same stencil aperture as the cup. The liquid and deck below use
  // independent materials, so a crossing is visible from oblique angles.
  const {w,d,lava}=o;
  const mask=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,stencilWrite:true,
    stencilRef:1,stencilZPass:THREE.ReplaceStencilOp});
  const aperture=add(new THREE.PlaneGeometry(w,d),mask,0,0,0,g,false);
  aperture.rotation.x=-Math.PI/2;aperture.renderOrder=-10;
  const map=paint(lava?"channel-lava":"channel-water",128,(ctx,S)=>{
    ctx.fillStyle=lava?"#e7481b":"#0e718f";ctx.fillRect(0,0,S,S);
    const r=rng(713);
    for(let j=0;j<108;j++){
      const x=r()*S,y=r()*S;
      ctx.fillStyle=lava?(j%2?"#ffb631":"#6b1624"):(j%2?"#54b8c9":"#1b577b");
      const len=3+r()*10;
      for(const a of [0,-S])ctx.fillRect(x+a,y,len,r()*2+.9);
    }
  },w/1.5,d/1.5);
  const water=add(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map}),0,-.19,0,g,false);
  water.rotation.x=-Math.PI/2;
  const {part:b,finish}=propBuilder(g);
  for(const s of [-1,1]){
    b(0,-.101,s*(d/2+.017),w,.208,.05,0x353049);
    b(s*(w/2+.017),-.101,0,.05,.208,d,0x353049);
    b(0,.005,s*(d/2+.032),w,.006,.062,lava?0xffb640:0x7ddfee);
  }
  finish();
  return map;
}
function mechanismTracks(g,o,hw){
  const {part:b,finish}=propBuilder(g);
  const dark=0x3b3142,steel=0xa8a2a2;
  if(o.kind==="cart"){
    for(let j=-5;j<=5;j++)b(j*.297,.004,0,.121,.012,.74,0x7d4733);
    for(const side of [-1,1])b(0,.011,side*.264,hw*2,.012,.068,steel);
  }else{
    for(const s of [-1,1]){
      b(s*(hw+.15),1.38,0,.29,2.83,.53,dark);
      b(s*(hw+.15),1.42,0,.071,2.6,.55,steel);
      b(s*(hw-.22),2.47,0,.06,.66,.062,dark);
    }
    b(0,2.72,0,hw*2+.83,.31,.61,0x976141);
    b(0,2.72,0,hw*1.41,.16,.624,dark);
    for(let j=-4;j<=4;j++)b(j*.226,2.72,0,.079,.162,.642,0xffb746,.52);
  }
  finish();
}
function forceTile(parent,o) {
  const {kind,w,d}=o;
  const map=paint("force-"+kind,256,(ctx,S)=>{
    const tint={boost:"#ffd249",steam:"#faac70",wind:"#87e8ff",belt:"#d7eddb"}[kind];
    ctx.fillStyle="#28314a";ctx.fillRect(0,0,S,S);
    for(let i=0;i<16;i++){
      ctx.fillStyle=i%2?"#445265":"#3b4555";ctx.fillRect(0,i*16,S,14);
    }
    ctx.strokeStyle=tint;ctx.lineWidth=12;
    for(const x of [10,246]){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,S);ctx.stroke();}
    if(kind==="steam"){
      for(let i=0;i<11;i++){
        ctx.fillStyle=i%2?tint:"#141c2d";ctx.fillRect(32+i*18,19,11,218);
      }
    }else for(let i=0;i<2;i++) {
      ctx.beginPath();ctx.moveTo(52,i*128+92);ctx.lineTo(128,i*128+35);
      ctx.lineTo(204,i*128+92);ctx.lineWidth=21;ctx.stroke();
    }
  },1,kind==="belt"?3:1);
  const sideways=kind==="wind";
  const m=add(new THREE.PlaneGeometry(sideways?d:w,sideways?w:d),new THREE.MeshBasicMaterial({map}),0,.006,0,parent,false);
  m.rotation.order="YXZ";m.rotation.x=-Math.PI/2;m.rotation.y=-o.a;
  return map;
}
function buildObstacles(h) {
  h.actors=[];
  for(const o of h.hz){
    const g=new THREE.Group();
    world.add(g);g.position.set(o.x,0,o.z);
    const {w,d,kind}=o;
    if(kind==="cart"||kind==="gate")mechanismTracks(g,o,h.hw);
    if(kind==="water"||kind==="lava"||o.span)h.actors.push({fluid:cutChannel(g,o)});
    if(o.height||o.span) {
      const moving=new THREE.Group();
      world.add(moving);
      decorateMechanism(moving,o,h.course);
      h.actors.push({o,g:moving});
    }else if(kind==="tunnel"){
      obstacleTile(g,kind,w,d);
      const exit=new THREE.Group();world.add(exit);
      exit.position.set(o.toX,0,o.toZ);
      obstacleTile(exit,"exit",w,d);
    }else if(["sand","rough","fair"].includes(kind))obstacleTile(g,kind,w,d);
    else if(["steam","wind","boost","belt"].includes(kind)){
      const map=forceTile(g,o);
      let jets;
      if(kind==="steam"){
        const geo=new THREE.BufferGeometry();
        geo.setAttribute("position",new THREE.Float32BufferAttribute(new Float32Array(60*3),3));
        jets=new THREE.Points(geo,new THREE.PointsMaterial({color:0xffefd3,size:.085,transparent:true,
          opacity:.56,depthWrite:false,blending:THREE.AdditiveBlending}));
        jets.frustumCulled=false;g.add(jets);
      }
      h.actors.push({o,map,jets});
    }
  }
  animateObstacles(h);
}
function animateObstacles(h=hole){
  const t=h.elapsed;
  for(const {o,g,map,jets,fluid} of h.actors||[]){
    if(fluid){fluid.offset.x=SET.calm?0:t*.16;continue;}
    if(map){
      map.offset.y=SET.calm||jets?0:-t*.86;
      if(jets){
        const pos=jets.geometry.attributes.position;
        for(let j=0;j<pos.count;j++){
          const f=(j*.387+(SET.calm?0:t*1.7))%1;
          pos.setXYZ(j,(j%12-5.5)*o.w/12+Math.sin(j)*f*.12,.034+.59*f,Math.cos(j)*o.d*.4);
        }
        pos.needsUpdate=true;
      }
      continue;
    }
    const {x,y,z,angle}=obstaclePose(o,t);
    g.position.set(x,y,z);g.rotation.y=angle;
  }
}

