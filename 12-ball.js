// Pearl enamel with a player-colour band. The dimples are shaded in the
// texture rather than modelled, so a full lobby still uses one draw per shell.
function ball(col = "#23d3d7") {
  const g = new THREE.Group();
  const ink = new THREE.Color(col);
  if (ink.r + ink.g + ink.b > 2.8) ink.setHex(0x19cdd2);
  const key = ink.getHexString();
  const map = paint("enamel-" + key, 256, (ctx, s) => {
    ctx.fillStyle = "#fafaff";
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = "#183251";
    ctx.fillRect(0, 102, s, 52);
    ctx.fillStyle = "#" + key;
    ctx.fillRect(0, 107, s, 42);
    ctx.fillStyle = "#ffffffb8";
    ctx.fillRect(0, 111, s, 3);
    for (let row = 1; row < 17; row++) {
      const y = row * 15 + 1;
      const n = Math.round(31 * Math.sin(y * Math.PI / s));
      ctx.save();
      ctx.translate(0, y);
      ctx.scale(s / n, 16);
      const shade = ctx.createLinearGradient(0, -.38, 0, .38);
      shade.addColorStop(0, "#38426058");
      shade.addColorStop(.6, "#49567f0b");
      shade.addColorStop(1, "#ffffffa6");
      ctx.fillStyle = shade;
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const x = i + (row % 2) * .5;
        ctx.moveTo(x + .39, 0);
        ctx.arc(x, 0, .39, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.restore();
    }
    for (const x of [64, 192]) {
      ctx.save();
      ctx.translate(x, 128);
      ctx.scale(1, 2);
      ctx.rotate(Math.PI / 4);
      for (const [r, color] of [[10, "#182744"], [6, "#fff5ce"], [3, "#ffbc47"]]) {
        ctx.fillStyle = color;
        ctx.fillRect(-r, -r, r * 2, r * 2);
      }
      ctx.restore();
    }
  });
  map.anisotropy = 2;
  const low = SET.quality === "low";
  const shell = new THREE.Mesh(new THREE.SphereGeometry(BALL, low ? 20 : 32, low ? 14 : 22),
    new THREE.MeshPhongMaterial({ map, shininess: 32, specular: 0x808aab, emissive: 0x080811 }));
  shell.castShadow = true;
  g.add(shell);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(.142, 16),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false,
      stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc }));
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = .004 - BALL;
  g.add(sh);
  g.userData.sh = sh;
  g.userData.spin = new THREE.Quaternion();
  g.userData.last = null;
  return g;
}
