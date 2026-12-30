function finishSummary(last){
 const p=P[0],rank=rankedRows(P);
 const title=last&&P.length>1?'<div class="podium">'+rank.slice(0,3).map(r=>'<b>#'+r.rank+' '+esc(r.name)+' · '+r.tot+'</b>').join("")+'</div>':"";
 const delta=comparison&&p.outcome==="holed"?" · "+(p.st===comparison.length?"Tied ghost":(p.st>comparison.length?"+":"")+(p.st-comparison.length)+" vs ghost"):"";
 const info=last&&!singleHole?' · '+tally(p.sc).tot+' strokes · '+p.sc.filter(x=>x===1).length+' aces':'';
 const summary=(info+delta).replace(/^ · /,"");
 $("pc").insertAdjacentHTML("afterbegin",title+(summary?'<div class="ribbon">'+summary+'</div>':""));
}
function filmControls(){
 const bar=document.createElement("div");bar.id="filmControls";
 bar.innerHTML='<button>½×</button><button>Play</button><button>2×</button><button>Pause</button><button>Restart</button>';
 document.body.append(bar);[...bar.children].forEach((b,i)=>b.onclick=()=>{if(i===4){playback.index=playback.t=0;playback.rate=1}else playback.rate=[.5,1,2,0][i]});
}
function lesson(i=0){
 const stages=[["Find the line","Drag sideways to turn. Try pointing straight at the first flag.","aim"],["Choose power","Hold the yellow button and release near 50%. Slide up to cancel. In Pull mode drag down instead.","50%"],["Read the map","Open the folded map or press M. Tap a target, change power and inspect the predicted bounce. Fine aim gives smaller adjustments.","map"]];
 const [title,copy,type]=stages[i];
 panel('<h2>'+title+'</h2><p>'+copy+'</p><div class="lesson" data-stage="'+i+'"><i></i></div><input aria-label="Practice '+type+'" id="demo" type="range" min="0" max="100" value="0"><p id="demoText">Move to the gold center to continue</p><button id="learnNext" class="go" disabled>'+(i===2?"Play the first hole":"Next")+'</button><button id="practice12">Practice a hole</button><button id="x">Close</button>');
 $("practice12").onclick=()=>{$("panel").hidden=true;openPractice()};
 $("demo").oninput=e=>{const n=+e.target.value;document.querySelector(".lesson i").style.left=n+"%";$("learnNext").disabled=Math.abs(n-50)>6;$("demoText").textContent=i===1?n+"% power":(n-50)+"°"};
 $("learnNext").onclick=()=>{if(i<2)return lesson(i+1);$("panel").hidden=true;chosen=picked=0;openPractice();$("single").click()};
}
$("guide10").onclick=()=>lesson();
