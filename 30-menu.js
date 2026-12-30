// Practice is available through Learn. The sidebar never creates a local group.
function openPractice(){
 takeName();showSetup();practiceView(true);
}
$("un").addEventListener("change",takeName);
$("un").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();e.target.blur()}});
