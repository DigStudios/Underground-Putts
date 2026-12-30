// 12-ball.js - Ball model: the renderer applies player colors after texturing
function ball() {
  const k = BALL / 0.22, // eyes and shadow shrink with the ball
    g = new THREE.Group(),
    b = new THREE.Mesh(new THREE.SphereGeometry(BALL, 24, 16), mat("#ffffff"));
  g.add(b);
  const sh = flat(new THREE.CircleGeometry(0.24 * k, 16), 0x000000, 0.05);
  sh.material.dispose();
  sh.material=new THREE.MeshBasicMaterial({map:shadowTexture(),transparent:true,depthWrite:false,stencilWrite:true,stencilRef:1,stencilFunc:THREE.NotEqualStencilFunc});
  sh.material.opacity = 0.35;
  g.add(sh);
  sh.position.y = -0.17;
  g.userData.sh = sh;
  return g;
}

