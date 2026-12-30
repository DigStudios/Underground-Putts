// These buttons only open a notice. No round or save is created.
for(const button of document.querySelectorAll("[data-locked]")){
 button.onclick=()=>{
   panel('<div class="soon12">'+button.querySelector("svg").outerHTML+'<p>'+esc(button.dataset.locked)+'</p><h2>Opening Soon</h2><button class="go" id="x">Back</button></div>',()=>button.focus({preventScroll:true}));
   $("x").focus({preventScroll:true});
 };
}
addEventListener("keydown",e=>{
 if(e.key==="Escape"&&!$("panel").hidden&&$("pc").querySelector(".soon12"))$("x").click();
});
const originalLoad12=load;
load=function(){
 originalLoad12();side11=brake11=0;
 const next=daily?.list[daily.index+1]||(!singleHole&&H<8?[COURSE,H+1]:null);
 if(next) setTimeout(()=>{if(state!=="menu"){loadTrack11(next[0]);const img=new Image();img.src="art-"+next[0]+".jpg"}},500)
};
