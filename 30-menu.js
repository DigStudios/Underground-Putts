// 30-menu.js - Main menu actions
function chooseMode(local){
  takeName();
  if(!local)setupList=setupList.slice(0,1);
  sharedDevice=local;
  $("friends").open=local;
  $("gn").value="";
  showSetup();practiceView(true);
}
$("solo").onclick=$("soloOnly").onclick=()=>chooseMode(false);
$("local").onclick=()=>chooseMode(true);
$("today").onclick=()=>startDay();
$("quitGame").onclick = () => {
  window.close(); // browsers only allow this for windows the game opened
  setTimeout(() => toast("Close this tab to quit", 2600), 250);
};
