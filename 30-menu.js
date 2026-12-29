// 30-menu.js - Main menu actions
$("solo").onclick = () => practiceView(true);
$("tourney").onclick = $("shop").onclick = () => toast("Not open yet", 1800);
$("quitGame").onclick = () => {
  window.close(); // browsers only allow this for windows the game opened
  setTimeout(() => toast("Close this tab to quit", 2600), 250);
};
