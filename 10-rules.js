// Shared by browser practice, prediction, and the authoritative simulation.
const DEFAULT_LIMIT = 8;
let strokeLimit = DEFAULT_LIMIT;
function strokeScore(player, limit = strokeLimit) {
  return player.outcome === "holed" ? player.st : limit + 1;
}
function launchSpeed(power) {
  return power<=0?0:power<.14?.12+15.7*power:1.1+8.7*power; // short holds still roll forward
}
function chargePower(seconds) {
  return 1 - Math.abs((seconds / 1.0) % 2 - 1); // steady, even fill
}
function barrierOffset(time, phase) {
  return Math.sin(time * 1.3 + phase) * 1.05;
}
function barrierSpeed(time, phase) {
  return Math.cos(time * 1.3 + phase) * 1.365;
}
const GAP_DEPTH=.55, DECK_HALF=.8, ARM_HALF=1, ARM_RADIUS=.09;
const rotorAngle=(o,t)=>t*1.1+o.phase;
const CART={halfWidth:.49,halfDepth:.29,travel:.87,rate:1.68};
function obstacleMotion(o,time){
  if(o.k==="m"){
    const phase=time*CART.rate+o.phase;
    return {offset:CART.travel*Math.sin(phase),speed:CART.travel*CART.rate*Math.cos(phase)};
  }
  return {offset:barrierOffset(time,o.phase),speed:barrierSpeed(time,o.phase)};
}

// Same normal restitution and tangential grip in the planner and rail solver.
const cushionBounce=(r,vn)=>r.backstop?.34:.84-Math.min(.12,-vn*.015)-Math.max(0,.16+vn)*.5;
const cushionSlip=vn=>1-Math.min(.025,-vn*.004);
