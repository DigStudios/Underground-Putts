// Deterministic shot replays. A pickup cannot count as a successful putt.
// Each triple is an aim angle, power fraction and wait before releasing.
// Independently verified routes for both shot restrictions, including the jumps.
const assert=require("node:assert/strict"), sim=require("./sim")();
const routes=[
  [[0,0.5534,1]],
  [[-0.400988,0.7653,2.93]],
  [[-0.169312,0.7915,3.88]],
  [[-0.32932,0.8143,4.53],[1.937114,0.1542,1]],
  [[-0.520213,0.917,4.01]],
  [[-0.256812,0.8244,4.27]],
  [[0.014225,0.9481,1.12],[1.469415,0.241,1]],
  [[0.372315,0.726,2.02]],
  [[-0.033891,0.9341,4.76],[-2.072332,0.2214,1]],
  [[0.653466,0.6333,4.5]],
  [[-0.060063,0.6722,3.35],[1.502906,0.1931,1]],
  [[0.080201,0.8075,0.89]],
  [[0.014225,0.9481,1.12],[1.299486,0.2818,1]],
  [[0.001375,0.8987,3.2],[2.811644,0.25,1]],
  [[-0.107559,0.9286,1.84],[3.00639,0.1608,1]],
  [[-0.517297,0.5764,2.18]],
  [[-0.107733,0.9234,2.15],[0.698385,0.662,4.03]],
  [[0.228932,0.9118,3.96],[1.022567,0.5265,1]],
  [[0.452026,0.9559,3.87],[3.089123,0.2512,1]],
  [[0.039823,0.6554,4.76],[-1.172494,0.3448,1]],
  [[0.558227,0.7931,4.68]],
  [[0.278028,0.7466,3],[-0.081648,0.5462,1]],
  [[-0.379286,0.9675,2.29],[-1.044666,0.5161,1]],
  [[-0.604175,0.9431,4],[1.120986,0.4134,1]],
  [[0.039345,0.3238,3.71],[-0.129393,0.3301,1.93],[0.112774,0.8782,2.24]],
  [[-0.034469,1,1],[0.893732,0.5175,1]],
  [[0.541468,0.9192,0.99],[-0.047933,0.901,4.35],[-1.236981,0.3357,1]],
  [[0,0.738,1]],
  [[-0.087552,0.8076,4.48]],
  [[-0.015593,0.8661,1.66],[-0.085657,0.3237,1]],
  [[-0.150086,0.8754,2.86],[0.618525,0.2473,1]],
  [[0.521861,0.8881,4.5],[0.051589,0.599,1]],
  [[-0.164346,0.9532,0.92],[1.824598,0.4068,1]],
  [[-0.041289,0.8898,2.99],[-0.28869,0.7306,3.91],[-0.36891,0.1554,1]],
  [[0.116307,0.7437,2.22],[2.869486,0.9284,1]],
  [[0.579492,0.9461,4.58],[-0.032831,0.9469,2.86],[-2.990681,0.6367,1]]
];
const lobRoutes=[
  [[0,0.5976,1]],
  [[0.275158,0.7883,3.72],[-0.072248,0.2314,1]],
  [[-0.062027,0.8729,4.38],[-2.097244,0.2411,1]],
  [[-0.210869,0.8933,2.55],[-2.702741,0.2848,1]],
  [[0.305879,0.802,1]],
  [[-0.333902,0.8222,2.37],[2.158886,0.2847,1]],
  [[0,0.8867,1],[0.012756,0.4723,1]],
  [[0.330869,0.6968,3.81]],
  [[0.001375,0.8987,3.2],[-0.720004,0.6431,1]],
  [[0,0.7923,1]],
  [[-0.048195,0.8091,4.7],[1.704844,0.217,1]],
  [[0.027565,0.9133,3.46],[-0.291906,0.3234,1]],
  [[-0.15685,0.883,2.61],[0.787571,0.4681,1]],
  [[-0.024535,0.9073,1.47],[-3.052752,0.4468,1]],
  [[-0.012749,0.9107,4.17],[-0.405573,0.565,4.56],[-2.634427,0.205,1]],
  [[-0.523415,0.6361,4.3]],
  [[-0.027249,0.948,4.39],[-0.098663,0.5017,1]],
  [[0.10077,0.9559,3.87],[0.186873,0.8006,4.73],[-2.186634,0.1992,1]],
  [[-0.098049,0.8444,2.37],[-2.659585,0.1693,1]],
  [[-0.07618,0.8859,3.76],[0.987159,0.2008,1]],
  [[0.340322,0.6567,1.16],[3.141593,0.3187,1]],
  [[0.076406,0.9199,3.72],[-0.178067,0.4023,1]],
  [[-0.364016,0.5929,1.17],[-0.158989,0.9154,3.63],[-3.014656,0.2331,1]],
  [[0.151087,0.8445,1.85],[0.691452,0.6718,1]],
  [[-0.007593,0.7573,3.12],[1.256787,0.7929,1]],
  [[0.15227,0.7341,2.14],[1.009779,0.5001,1]],
  [[-0.148862,0.8536,1.15],[0.22322,0.8652,2.34],[-1.460002,0.4949,3.06]],
  [[0,0.8398,1]],
  [[0.047054,0.901,3.24],[-1.786522,0.2628,1]],
  [[0.123043,0.9262,2.37],[0.022457,0.6401,1]],
  [[-0.174995,0.8332,2.18],[0.892532,0.7707,2.31],[-2.522087,0.2588,1]],
  [[0.060716,0.9186,3.9],[-0.218777,0.7792,4.19],[0.390884,0.305,1]],
  [[0.302119,0.4891,2.32],[-0.215828,0.906,1.39],[2.964255,0.8018,1.26],[0.907788,0.2799,1]],
  [[0,0.9989,1],[0.180056,0.778,2.63],[-0.20926,0.293,1]],
  [[-0.167655,0.8707,4.08],[0.647483,0.6381,2.44],[3.378948,0.9595,2.8]],
  [[0.053813,0.9298,3.93],[0.088093,0.9469,2.69],[-0.738218,0.8351,0.88],[3.127896,0.6743,1]]
];
const fresh=()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,st:0});
function play(p,h,[a,pw,delay],type){
  assert(!p.done && !p.moving);
  const st=p.st;
  h.elapsed+=delay;
  sim.hit(p,a,pw,type);
  assert.equal(p.st,st+1);
  for(let frame=0;p.moving&&frame<1200;frame++){
    sim.step(p);
    assert(Number.isFinite(p.x+p.y+p.z+p.vx+p.vz+p.vy),"nonfinite motion");
    if(!p.cup && !p.done)assert(h.rails.reduce((c,r)=>(r.z>p.z)!==(r.bz>p.z) &&
      p.x<r.x+(p.z-r.z)*(r.bx-r.x)/(r.bz-r.z)?!c:c,false),"escaped "+h.name);
  }
  assert(!p.moving,"did not settle on "+h.name);
}
function replay(n,type="roll"){
  const h=sim.course(n%9,0,Math.floor(n/9),{shots:type}),p=fresh();
  assert.equal(sim.height(0,0),0);
  assert.equal(sim.height(h.cup.x,h.cup.z),0);
  for(const input of (type==="roll"?routes:lobRoutes)[n])play(p,h,input,type);
  assert(p.done && p.y<=-2*sim.BALL && Math.hypot(p.x-h.cup.x,p.z-h.cup.z)<.24,"missed "+h.name);
  console.log(type,"cup",n+1,h.name,p.st,"strokes");
}
function obstacleTests(){
  // Isolate contact behavior with a ball already arriving at each feature.
  function contact(n,kind,{t=0,x=0,z=0,vz=-1,steps=1}={}){
    const h=sim.course(n%9,0,Math.floor(n/9));
    const o=h.hz.find(z=>z.kind===kind);
    assert(o,"missing "+kind);
    const p={...fresh(),x:o.x+x,z:o.z+z,vz,moving:true,st:1,shot:{x:0,z:0},time:0,still:0};
    sim.step(p,steps,t);
    return p;
  }
  for(const [i,kind,t] of [[16,"water",0],[27,"lava",0],[13,"bridge",1.65],[14,"lift",3.8],[19,"turntable",2.66]]){
    const p=contact(i,kind,{t,z:kind==="turntable"?.95:0});
    assert(p.reset && !p.moving && p.x===0 && p.z===0 && p.st===1,kind+" must return to shot");
  }
  for(const [i,kind] of [[13,"bridge"],[14,"lift"],[19,"turntable"]]){
    const p=contact(i,kind,{z:.95});
    assert(p.moving && !p.reset,kind+" must allow crossing");
  }
  assert(contact(10,"cart",{z:.43}).vz>0);
  assert(contact(11,"gate",{t:3.8,z:.3}).vz>0);
  assert(contact(11,"gate",{t:1.2,z:.3}).vz<0);
  assert(contact(12,"rotor",{z:.25}).vz>0);
  assert(contact(18,"block",{z:.47}).vz>0);
  assert(contact(28,"steam").vy>2);
  assert(contact(21,"wind").vx<0);
  assert(contact(9,"belt").vz< -1);
  assert(contact(12,"boost").vz< -1);
  assert(contact(7,"tunnel").x>8);
  assert(contact(5,"sand").vz>contact(3,"rough").vz);
  assert(contact(3,"rough").vz>contact(8,"fair").vz);
  console.log("Moving solids, timed crossings, gaps, surfaces, forces and tunnels passed");
}
if(require.main===module){
  assert.equal(routes.length,sim.courseCount*9);
  assert.equal(lobRoutes.length,routes.length);
  routes.forEach((_,i)=>{replay(i);replay(i,"lob");});
  obstacleTests();
}
module.exports={routes,lobRoutes,replay,obstacleTests};

