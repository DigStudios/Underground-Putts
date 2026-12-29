// 19-settings.js - Phase 10: accessibility and performance settings, menu buttons
function applySettings() {
  document.body.classList.toggle("contrast", SET.contrast);
  document.body.classList.toggle("big", SET.big);
  if (renderer) {
    renderer.setPixelRatio(SET.sharp ? Math.min(devicePixelRatio, mobileGPU?1.5:2) : 1);
    renderer.setSize(innerWidth, innerHeight, false);
  }
  sv("bg_set", SET);
}
function settings(back) {
  const inGame=typeof back==="function";
  const slider=(k,label)=>`<label class="soundRow">${label}<input type="range" min="0" max="1" step="0.1" data-k="${k}" value="${SET[k]}"></label>`;
  const check=(k,label)=>`<label class="optRow">${label}<input type="checkbox" data-k="${k}" ${SET[k]?"checked":""}></label>`;
  panel(`<div class="gameSettings"><h2>Settings</h2>
    <label>Shot control<select data-k="control" style="width:auto"><option value="hold" ${SET.control==="pull"?"":"selected"}>Hold & release</option><option value="pull" ${SET.control==="pull"?"selected":""}>Pull back</option></select></label>
    ${check("guide","Aim dots")}${check("haptics","Vibration")}
    ${slider("sfx","Sound effects")}${slider("music","Music")}${slider("ambience","Cave ambience")}
    ${check("sharp","Sharp graphics")}${check("contrast","High contrast")}
    ${check("big","Large text")}${check("calm","Reduce motion")}
    <button class="go" id="x">${inGame?"Back to menu":"Done"}</button></div>`,inGame?back:null);
  $("pc").querySelectorAll("[data-k]").forEach(e=>e.oninput=()=>{
    SET[e.dataset.k]=e.type==="checkbox"?e.checked:e.tagName==="SELECT"?e.value:+e.value;
    applySettings();
  });
}
function matchMenu(){
  if(state==="menu" || state==="between" || (net.on && net.room.phase!=="play"))return;
  resetControls();
  panel(`<div class="pauseMenu">
    <div class="menuKicker"><i></i> ${net.on?"ONLINE MATCH":"LOCAL PLAY"}</div>
    <h2>${hole.name}</h2>
    <p>${net.on?"The match timer keeps running.":"Game paused"}</p>
    <button id="resume" class="go">Resume</button>
    ${hole.fork && state==="aim"?'<button id="survey">Review both routes</button>':""}
    ${net.on?"":'<button id="restartHole">Restart hole</button>'}
    ${!net.on&&P.length===1?'<button id="ghostToggle">Best ghost · '+(SET.ghost?'On':'Off')+(comparison?' ('+comparison.length+' shots)':'')+'</button>':""}
    <button id="gameSettings">Settings</button>
    <button id="exitMatch">Leave to main menu</button>
  </div>`);
  $("resume").onclick=()=>{$("panel").hidden=true; resetControls();};
  if($("survey"))$("survey").onclick=()=>{
    $("resume").click();intro=1;toast(hole.fork.tip,2100);
  };
  if(!net.on) $("restartHole").onclick=restartHole;
  if($("ghostToggle"))$("ghostToggle").onclick=()=>{
    SET.ghost=!SET.ghost;applySettings();matchMenu();
  };
  $("gameSettings").onclick=()=>settings(matchMenu);
  $("exitMatch").onclick=()=>{
    $("panel").hidden=true;
    resetControls();
    if(net.on){out({t:"leave"}); quit();}
    else showSetup();
  };
}
addEventListener("keydown",e=>{
  if(e.key!=="Escape" || state==="menu")return;
  if($("panel").hidden)matchMenu();
  else if($("resume"))$("resume").click();
  else if($("x"))$("x").click();
});

$("set").onclick=()=>settings();
addEventListener("load", applySettings);
