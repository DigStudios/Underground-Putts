// 19-settings.js - Accessibility and performance settings, menu buttons
function applySettings() {
  document.body.classList.toggle("contrast", SET.contrast);
  document.body.classList.toggle("big", SET.big);
  document.body.classList.toggle("calm",SET.calm);
  if(renderer)fit();
  sv("bg_set", SET);
}
function settings(back) {
  const inGame=typeof back==="function";
  const slider=(k,label)=>`<label class="soundRow">${label}<input type="range" min="0" max="1" step="0.1" data-k="${k}" value="${SET[k]}"></label>`;
  const check=(k,label)=>`<label class="optRow">${label}<input type="checkbox" data-k="${k}" ${SET[k]?"checked":""}></label>`;
  const choice=(k,title,values)=>`<label>${title}<select data-k="${k}">${values.map(([v,t])=>`<option value="${v}" ${v===SET[k]?"selected":""}>${t}</option>`).join("")}</select></label>`;
  panel(`<div class="gameSettings"><h2>Settings</h2>
    ${slider("sfx","Sound effects")}${slider("music","Music")}${slider("ambience","Ambience")}
    ${choice("quality","Quality",[["low","Low"],["medium","Medium"],["high","High"]])}
    ${choice("resolution","Render scale",[[.6,"60%"],[.75,"75%"],[.9,"90%"],[1,"100%"]])}
    ${inGame?"<p>Scenery detail updates on the next hole.</p>":""}
    ${check("sharp","High pixel density")}${check("contrast","High contrast")}
    ${check("big","Large text")}${check("calm","Reduce motion")}
    <button class="go" id="x">${inGame?"Back to menu":"Done"}</button></div>`,inGame?back:null);
  $("pc").querySelectorAll("[data-k]").forEach(e=>e.oninput=()=>{
    SET[e.dataset.k]=e.type==="checkbox"?e.checked:e.dataset.k==="quality"?e.value:+e.value;
    if(e.dataset.k==="quality"&&state==="menu")previewCourse(courseIndex);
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
    <button id="gameSettings">Settings</button>
    <button id="exitMatch">Leave to main menu</button>
  </div>`);
  updateSound();
  $("resume").onclick=()=>{$("panel").hidden=true; resetControls();};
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
