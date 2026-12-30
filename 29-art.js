// Painted surfaces and batched geometry. No external textures or shaders.
let spinning=[], titleBall, titleWorld, menuElapsed=0, menuFrame=0;
function golfFinish(b){
  const map=paint("porcelain",512,(g,n)=>{
    g.fillStyle="#faffff";g.fillRect(0,0,n,n);
    for(let j=0;j<16;j++){
      const y=(j+.5)*32, scale=Math.sin(y/n*Math.PI), count=Math.round(30*scale);
      for(let k=0;k<count;k++){
        const x=(k+(j%2?.63:.13))*n/count;
        g.save();g.translate(x,y);g.scale(.97/scale,1);
        const grad=g.createRadialGradient(-3,6,0,0,0,14);
        [[0,"#fffffc"],[.35,"#f9feff"],[.78,"#bccad9"],[1,"white"]].forEach(p=>grad.addColorStop(...p));
        g.fillStyle=grad;g.beginPath();g.arc(0,0,11.4,0,2*Math.PI);g.fill();g.restore();
      }
    }
  });
  b.material.dispose();
  b.material=new THREE.MeshPhongMaterial({map,color:0xedf4ff,specular:0x67788c,shininess:36});
}
function floorDetail(g,h,light,rand){
  const pool=["#67e6ff69","#ffc46d61","#61ffd467","#ff78325f"][COURSE];
  // Side falloff and small pools of reflected light.
  for(const r of h.rails){
    g.save();g.translate(r.x,r.z);g.rotate(Math.atan2(r.tz,r.tx));
    const shade=g.createLinearGradient(0,0,0,.9);
    shade.addColorStop(0,"#07173272");shade.addColorStop(1,"#0a183800");
    g.fillStyle=shade;g.fillRect(0,0,r.len,.9);
    g.restore();
  }
  for(let i=1;i<h.way.length;i+=13){
    const p=h.way[i],u=i%2?1.53:-1.53;
    light(p.x+u*Math.cos(p.a),p.z+u*Math.sin(p.a),2.2,pool);
  }
  // Warm recovery arc on the green and a striped tee.
  const a=h.way.at(-1).a;
  g.save();g.translate(h.cup.x,h.cup.z);g.rotate(a);
  for(const r of [.8,.89]){
    g.strokeStyle="#fcffc585";g.lineWidth=.021;
    g.beginPath();g.arc(0,0,r,Math.PI*.82,Math.PI*2.18);g.stroke();
  }
  g.restore();
  g.fillStyle="#e9ffcda1";
  for(let j=0;j<20;j++){
    const a=j*Math.PI/10;
    g.save();g.rotate(a);g.fillRect(-.01,.424,.02,j%5?.035:.085);g.restore();
  }
  for(const o of h.obs){
    if(o.k==="spring"){
      light(o.x+.035,o.z+.07,.78,"#151530ee");
      light(o.x,o.z,1.25,"#ff925881");
    }
    if(o.k==="rift"){
      for(const point of [o,o.exit])light(point.x,point.z,1.35,point===o?"#50ebff9a":"#ce69ff95");
    }
    if(o.k==="ramp"){
      g.save();g.translate(o.x,o.z);g.rotate(Math.atan2(o.rz,o.rx));g.fillStyle="#162433";g.fillRect(-o.half,0,o.half*2,1.23);
      for(const x of [-o.half,o.half-.045]){g.fillStyle="#ffad38";g.fillRect(x,0,.045,1.22);}
      for(let j=0;j<3;j++){
        g.fillStyle=["#fff5a4","#ffd548","#ff922a"][j];g.translate(0,.36);
        g.beginPath();g.moveTo(-.38,-.095);g.lineTo(0,-.3);g.lineTo(.38,-.095);
        g.lineTo(.38,.035);g.lineTo(0,-.17);g.lineTo(-.38,.035);g.fill();
      }
      g.restore();
    }
  }
}
function featureArt(h,cave,cube,lights){
  spinning=[];
  const drum=new THREE.CylinderGeometry(1,1,1,32);
  for(const o of h.obs){
    const y=H0(o.x,o.z);
    const slab=(w,t,d,col,up)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,t,d),new THREE.MeshBasicMaterial({color:col}));
      m.position.set(o.x,y+up,o.z);m.rotation.y=Math.atan2(-o.rz,o.rx);world.add(m);return m;};
    if(o.k==="X"||o.k==="P"){
      slab(HW*2,.012,GAP_DEPTH*2,0x140405,.012);
      for(const s of [-1,1]){const e=slab(3.36,.025,.07,0xff6a14,.02);e.position.x+=o.fx*s*.55;e.position.z+=o.fz*s*.55;}
      if(o.k==="P"){const deck=slab(DECK_HALF*2,.03,GAP_DEPTH*2+.04,0xb9a58a,.035);bars.push([o,deck]);}
    }
    if(o.k==="R"){
      const arm=slab(ARM_HALF*2,.17,ARM_RADIUS*2,0xffc23d,.11);
      arm.onBeforeRender=()=>{arm.rotation.y=-rotorAngle(o,obsNow);};
      slab(.2,.3,.2,0x442336,.15);
    }
    if(o.k==="spring"){
      for(const [u,r,t,c] of [[.04,.36,.08,0x2c2143],[.12,.31,.09,0xf54765],[.19,.34,.053,0xffd366],[.245,.32,.055,0x85285c],[.298,.345,.048,0xff653e],[.34,.28,.042,0xffeabc],[.371,.2,.03,0xa83540]]){
        cave.solid(drum,o.x,y+u,o.z,0,0,0,r,t,r,c);
      }
      cave.solid(cube,o.x,y+.39,o.z,0,.78,0,.165,.012,.165,0xfff971);
      lights.push([o.x,y+.36,o.z+.07,0xff6324]);
    }
    if(o.k==="ramp"){
      for(const s of [-1,1]){
        const width=s*(o.half-.024),x=o.x+o.rx*width-o.fx*.38,z=o.z+o.rz*width-o.fz*.38;
        cave.solid(cube,x,H0(x,z)+.046,z,.095,-Math.atan2(o.rz,o.rx),0,.048,.037,.75,0xffbe48);
        lights.push([x,H0(x,z)+.09,z,0xff7c00]);
      }
    }
    if(o.k==="rift")for(const p of [o,o.exit]){
      const rise=H0(p.x,p.z), color=p===o?0x35faff:0xff7aff,fx=batch(),group=new THREE.Group();
      cave.solid(drum,p.x,rise+.009,p.z,0,0,0,.464,.019,.464,0x1c1746);
      for(let j=0;j<20;j++){
        const a=j*Math.PI/10;
        for(const r of [.45,.275]){
          fx.solid(cube,r*Math.sin(a),.022,r*Math.cos(a),0,a,0,r*.29,.023,r===.45?.05:.029,color,false);
        }
        if(j%4===0)fx.solid(cube,.39*Math.sin(a),.092,.39*Math.cos(a),0,a,0,.027,.14,.027,0xf4ffff);
      }
      group.position.set(p.x,rise,p.z);world.add(group);fx.mesh(group);
      spinning.push({group,axis:"y",speed:p===o?1.28:-1.28});
      lights.push([p.x,rise+.13,p.z,color]);
    }
  }
  drum.dispose();
}
// A different landmark at each finish. The rings sit behind the flag.
function landmark(end,at,cave,cube,lights){
  const [x,z]=at(end,0,1.51), mast=new THREE.Group(), dial=new THREE.Group(),b=batch();
  const col=[0x56efff,0xffb53a,0x53ffce,0xff5521][COURSE];
  const metal=[0x684dbe,0x974732,0xd09b4b,0x772742][COURSE];
  mast.position.set(x,1.32,z);mast.rotation.y=-end.a;mast.add(dial);world.add(mast);
  const poly=new THREE.OctahedronGeometry(1,0);
  for(let j=0;j<36;j++){
    const a=j*Math.PI/18, u=Math.sin(a),v=Math.cos(a);
    b.solid(cube,1.46*u,1.46*v,0,0,0,-a,.231,.095,.09,metal);
    b.solid(cube,1.33*u,1.33*v,.02,0,0,-a,.188,.036,.04,col,false);
    if(j%3===0){
      if(COURSE===1)b.solid(cube,u*.75,v*.75,0,0,0,-a,.07,1.36,.06,0xe28a44);
      else b.solid(poly,u*1.08,v*1.08,.03,0,.4,-a,.123,COURSE===2?.34:.225,.12,col);
      b.solid(cube,u*1.46,v*1.46,.08,0,0,-a,.072,.072,.065,0xffefbd,false);
    }
  }
  // A distinct crown silhouette for each hole, using the course material.
  for(let j=0;j<H+3;j++){
    const a=j*Math.PI*2/(H+3),r=1.67+.12*(j%2);
    b.solid(COURSE%2?cube:poly,r*Math.sin(a),r*Math.cos(a),0,0,.4,-a,.11,.19+.024*H,.14,col,false)
  }
  poly.dispose();b.mesh(dial);spinning.push({group:dial,axis:"z",speed:COURSE===1?.28:.085});
  for(const s of [-1,1]){
    const [u,v]=at(end,s*1.21,1.42);
    lights.push([u,1.64,v,col]);
  }
}
function menuScene(dt){
  const onlineMenu=!box.hidden&&box.classList.contains("onlineHome");
  if(!renderer||!$("setup")||($("setup").hidden&&!onlineMenu)||!$("panel").hidden)return;
  if(titleWorld!==world||!titleWorld){
    for(const p of P)if(p.g)p.g.visible=false;
    for(const obj of bits)disposeTree(obj.m);bits=[];
    if(ghostMesh)ghostMesh.visible=false;
    const course=COURSE;setCourse(0);hole=mkHole(0);build(hole);titleWorld=world;
    setCourse(course);
    titleBall=ball();world.add(titleBall);updateBall({g:titleBall,x:0,z:0,y:0,h:0},false);
    arrow.visible=false;if(powerBar)powerBar.visible=false;
  }
  menuFrame+=dt;
  if(menuFrame<1/30&&menuElapsed)return;
  menuElapsed+=SET.calm?0:menuFrame;clock+=menuFrame;menuFrame=0;
  const w=innerWidth,h=innerHeight,aspect=w/h;
  const sidebar=!onlineMenu&&!$("hub").hidden&&$("careerTours").hidden;
  const tall=aspect<=1.1;
  const sway=(sidebar ? .045 : .12)*Math.sin(menuElapsed*.25);
  const scale=sidebar&&!tall?1.55:1;
  titleBall.scale.setScalar(scale);titleBall.position.y=BALL*scale;
  const zoom=camera.zoom;
  if(sidebar){
    // Keep the flag above the buttons in portrait and beside the sidebar in landscape.
    camera.zoom=tall ? .74 : Math.min(1,1.95/aspect);
    camera.position.set(-.25+sway,.54+sway*.26,1.05);
    camera.lookAt(.09,.29,-2.1);
    camera.setViewOffset(w,h,-w*(tall ? .065 : .2),h*(tall ? .012 : .04),w,h);
  }else{
    camera.position.set(-.21+sway,.57+sway*.26,.98);
    camera.lookAt(.09,.33,-2.1);
    camera.setViewOffset(w,h,0,0,w,h);
  }
  titleBall.children[0].rotation.set(-.09,menuElapsed*.15,.48);
  animateCavern();renderer.render(scene,camera);camera.zoom=zoom;camera.clearViewOffset();
}
