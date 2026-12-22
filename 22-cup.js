// 22-cup.js - A real hole in the ground, and the ball dropping into it
const flatBuild = build;
build = function (h) {
  flatBuild(h);
  const { x, z } = h.cup;
  world.children.slice().forEach((m) => {
    if (m.material?.color?.getHex() === 0x111111) world.remove(m); // old painted-on black circle
    // stop every ground layer drawing where the cup mouth is
    else if (Math.abs(m.rotation.x + Math.PI / 2) < 0.01 && /Plane|Circle/.test(m.geometry.type))
      Object.assign(m.material, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc });
  });
  const put = (geo, opts, y, order = 0) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial(opts));
    m.position.set(x, y, z);
    m.renderOrder = order;
    world.add(m);
  };
  const mouth = () => new THREE.CircleGeometry(CR, 32).rotateX(-Math.PI / 2);
  put(mouth(), { colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }, 0, -10);
  const liner = new THREE.CylinderGeometry(CR, CR, DEPTH, 64, 10, true);
  const colors = [], a = liner.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const fraction = .5 + a.getY(i) / DEPTH;
    const sunlit = .75 + a.getX(i) * .55;
    const v = fraction ** 3 * sunlit;
    colors.push(.04 + v*.27, .065 + v*.28, .09 + v*.25);
  }
  liner.setAttribute("color", new THREE.Float32BufferAttribute(colors,3));
  put(liner, { vertexColors: true, side: THREE.BackSide }, -DEPTH / 2);
  put(mouth(), { color: 0x0d0906 }, -DEPTH);
  put(new THREE.TorusGeometry(CR+.008, .009, 8, 64).rotateX(Math.PI / 2), { color: 0xf4f4f4 }, 0.001); // white rim
};


const cupTick=tick;
tick=function(dt){
  const b=P[turn];
  if(flag && b && hole){
    const near=state!=="menu" && dist(b)<3.5;
    const pole=world.children[world.children.indexOf(flag)-1];
    pole.position.y+=((near?4.5:1.2)-pole.position.y)*(1-Math.exp(-dt*10));
    flag.position.y=pole.position.y+.9;
  }
  cupTick(dt);
};
