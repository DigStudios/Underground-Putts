// Server-specific, key-based account. Local career stats never set a ranked result.
function showTier11(div){
 $("tier11").textContent=new Date().toISOString().slice(0,7)+" UTC · "+["Bronze","Silver","Gold","Platinum","Diamond"][div]+" · Last 12 qualifying rounds";
}
function profile11(){
 netView('<h2>Sync golfer</h2><p>Private account on this server. Upload replaces the cloud copy of your name and best scores. Replays stay on this device. Keep your key secret. Anyone with it can use this account.</p><button id="send11">Upload progress</button><button id="copy11">Show my key</button><input id="secret11" type="password" aria-label="Private golfer key" autocomplete="off" placeholder="Paste key from another device"><button id="pull11">Restore and link golfer</button><p id="syncState" role="status"></p><button data-a="home">Back</button>');
 $("copy11").onclick=()=>{const input=$("secret11");input.type="text";input.value=leagueKey();input.select()};
 $("send11").onclick=()=>{
   const data={bg_name:onlineName()};
   for(const k of Object.keys(localStorage)){if(k.startsWith(recordPrefix)&&/^best\.[0-3]\.[0-8]$/.test(k.slice(recordPrefix.length)))data[k.slice(recordPrefix.length)]=ls(k,null)}
   const payload=JSON.stringify({version:12,data});
   if(new Blob([payload]).size>65000)return $("syncState").textContent="Profile too large to sync.";
   connect({t:"profile",action:"store",data:payload})
 };
 $("pull11").onclick=()=>{
   const key=$("secret11").value.trim();
   if(!/^[a-f0-9]{48}$/.test(key))return $("syncState").textContent="Enter your 48-character golfer key.";
   const status=$("syncState");status.textContent="Checking profile…";
   const sock=new WebSocket(URL_WS);
   sock.onopen=()=>{sock.send(JSON.stringify({t:"identity",key}));sock.send(JSON.stringify({t:"profile",action:"load"}))};
   sock.onerror=()=>status.textContent="Could not reach server.";
   sock.onmessage=async e=>{
    const m=JSON.parse(e.data);sock.close();if(!status.isConnected)return;
    if(!m.data)return status.textContent="Profile not found. Upload from the original device first.";
    if(restoreScores12(m.data)){sv("league.v10."+golferSlot,key);quit();toast("Golfer linked")}
    else status.textContent="Import cancelled or invalid."
   }
 }
}
const msg11=leagueMessage;
leagueMessage=function(m){
 if(m.t==="saved11"){if($("syncState"))$("syncState").textContent="Progress saved on this server.";return true}
 return msg11(m)
};

function restoreScores12(raw){
 try{
  const {version,data}=JSON.parse(raw);
  if(version!==12||typeof data.bg_name!=="string"||data.bg_name.length>14)return false;
  const rows=Object.entries(data).filter(([k])=>k!=="bg_name");
  if(!rows.every(([k,v])=>/^best\.[0-3]\.[0-8]$/.test(k)&&Number.isInteger(v)&&v>=1&&v<=8))return false;
  if(!confirm("Link this golfer, restore the name and merge best scores?"))return false;
  for(const [key,value] of rows)sv(recordPrefix+key,Math.min(value,ls(recordPrefix+key,9)));
  $("un").value=data.bg_name;takeName();return true
 }catch{return false}
}
