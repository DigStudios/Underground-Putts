let autoRatio=1,frames10=0,elapsed10=0,sceneFx,reflection;
function resolution(){
 const r={low:.75,medium:1,high:Math.min(1.5,devicePixelRatio),ultra:Math.min(2,devicePixelRatio),auto:autoRatio}[SET.quality]||1;
 if(renderer&&renderer.getPixelRatio()!==r)renderer.setPixelRatio(r);
 if(renderer?.shadowMap){
   const enabled=SET.quality==="high"||SET.quality==="ultra";
   if(renderer.shadowMap.enabled!==enabled){renderer.shadowMap.enabled=enabled;scene.traverse(m=>{if(m.material)m.material.needsUpdate=true})}
 }
}
function applyV10(){
 const b=document.body;b.dataset.palette=SET.palette;b.classList.toggle("southpaw",SET.left);
 b.style.setProperty("--inset",(SET.left?1:-1)*Math.min(innerWidth-150,SET.horizontal*innerWidth/100)+"px");b.style.setProperty("--hitSize",SET.size);b.style.setProperty("--lift",SET.offset+"dvh");
 resolution()
}
function v10Frame(dt){
 filmPad();
 if(SET.quality==="auto"&&state!=="menu"&&$("panel").hidden&&dt>0){
  elapsed10+=dt;frames10++;
  if(elapsed10>3){
    let fps=frames10/elapsed10;autoRatio=clamp(autoRatio+(fps<32?-.15:fps>55?.1:0),.7,Math.min(1.5,devicePixelRatio));frames10=elapsed10=0;resolution();
  }
 }
 if(state!=="menu"&&sceneFx&&sceneFx.world===world)sceneFx.step(dt);
}
function studioMap(){
 if(reflection)return reflection;
 reflection=new THREE.CubeTexture(Array.from({length:6},(_,i)=>{
   const c=document.createElement("canvas");c.width=c.height=64;
   const g=c.getContext("2d"),gradient=g.createLinearGradient(0,0,0,64);
   gradient.addColorStop(0,"#22253a");gradient.addColorStop(.46,"#d4efff");gradient.addColorStop(.53,"#244534");gradient.addColorStop(1,"#0a1d2c");
   g.fillStyle=gradient;g.fillRect(0,0,64,64);g.fillStyle="#fff";g.fillRect(i*7,10,8,16);return c;
 }));reflection.needsUpdate=true;return reflection;
}
const beforeBall10=ball;
ball=function(...args){
 const g=beforeBall10(...args),m=g.children[0].material;
 m.envMap=studioMap();m.reflectivity=.18;m.combine=THREE.MixOperation;return g;
}
const beforeBuild10=build;
build=function(h){
 beforeBuild10(h);
 const color=[0x42caff,0xffae51,0x66ffd4,0xff5b20][COURSE],rand=rng(871+COURSE*101+H);
 const lamps=[],decor=new THREE.Group();world.add(decor);
 for(const t of [.18,.58]){
  const k=h.way[Math.floor((t+H*.009)*h.way.length)],side=t<.5?1:-1;
  const x=k.x+side*1.96*Math.cos(k.a),z=k.z+side*1.96*Math.sin(k.a),y=H0(k.x,k.z)+.87;
  const lamp=new THREE.PointLight(color,1.3,5,1.5);lamp.position.set(x,y,z);decor.add(lamp);lamps.push(lamp);
  const beacon=new THREE.Mesh(new THREE.OctahedronGeometry(.23),new THREE.MeshPhongMaterial({color,emissive:color,emissiveIntensity:.64,flatShading:true}));
  beacon.scale.y=1.3+rand();beacon.position.copy(lamp.position);decor.add(beacon);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.48,.027,5,3+H),new THREE.MeshBasicMaterial({color:0xffcf78}));
  ring.position.copy(beacon.position);ring.rotation.y=-k.a;decor.add(ring);
 }
 const count=96,pos=new Float32Array(count*3),speeds=[];
 for(let i=0;i<count;i++){
  const q=h.way[Math.floor(h.way.length*rand())],r=(i%2?1:-1)*(1.9+rand()*1.4);
  pos[i*3]=q.x+r*Math.cos(q.a);pos[i*3+1]=rand()*4;pos[i*3+2]=q.z+r*Math.sin(q.a);speeds.push(.15+rand()*.5);
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
 const dust=new THREE.Points(geo,new THREE.PointsMaterial({size:.042,transparent:true,opacity:.6,color,depthWrite:false}));decor.add(dust);
 const shadowPairs=bars.map(([o,m])=>[m,add(new THREE.PlaneGeometry(o.k==="P"?1.6:1.1,.48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x102034,transparent:true,opacity:.33,depthWrite:false}),0,0,0,decor,false)]);
 const trail=new THREE.BufferGeometry(),trailPos=new Float32Array(45);trail.setAttribute("position",new THREE.BufferAttribute(trailPos,3));
 const sparks10=new THREE.Points(trail,new THREE.PointsMaterial({size:.051,color:0xffde6e,transparent:true,opacity:.75}));sparks10.frustumCulled=false;decor.add(sparks10);
 let prev=null;
 sceneFx={world,step(dt){
  const low=SET.quality==="low"||SET.quality==="auto"&&autoRatio<.85;
  dust.visible=!low&&!SET.calm;
  lamps.forEach((l,i)=>l.intensity=low?0:1.12+(SET.calm?0:.36*Math.sin(clock*2+i*4)));
  if(dust.visible){for(let i=0;i<count;i++)pos[i*3+1]=(4+pos[i*3+1]+dt*speeds[i]*(COURSE===1?-1:1))%4;geo.attributes.position.needsUpdate=true}
  for(const [m,s] of shadowPairs){s.visible=!low;s.position.set(m.position.x+.06,H0(m.position.x,m.position.z)+.009,m.position.z+.1);s.rotation.y=m.rotation.y}
  const p=P[turn],v=p?.g.position;
  if(renderer.shadowMap.enabled&&v){
    const light=renderer.userData10;
    light.target.position.copy(v);light.position.set(v.x+15,v.y+25,v.z+10)
  }
  sparks10.visible=!!(club.trail&&v&&state==="roll"&&!SET.calm&&!net.on&&turn===0);
  if(sparks10.visible){
   if(!prev||prev.distanceTo(v)>1)for(let j=0;j<45;j+=3)v.toArray(trailPos,j);
   trailPos.copyWithin(3,0,42);v.toArray(trailPos);trail.attributes.position.needsUpdate=true;prev=v.clone()
  }else prev=null
 }};
};
addEventListener("load",()=>{$("loading10").remove();applyV10()});
addEventListener("resize",()=>setTimeout(applyV10,520));
if(location.protocol.startsWith("http")&&"serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});
