"use strict";
const container = document.querySelector("#faucet-screen");
const nav = document.querySelector("#faucet-nav");
const status = document.querySelector("#faucet-status");
const back = document.querySelector("#back");
const title = document.querySelector("#title");
const storageKey = "taply-faucet-demo-v1";
const initial = {name:"Kitchen Sink",paired:true,waterOn:true,leak:false,shutoff:true,alerts:true,battery:true,claimed:false};
let saved;
try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch { saved = null; }
const state = {...initial,...saved};
let screen = "faucet";
let period = "Daily";
let returnScreen = "faucet";
let toast;
const glyphs = {faucet:'<path d="M3 11V7h11a5 5 0 0 1 5 5v2h-4v-2H3ZM6 7V4m-2 0h8m7 12s2 2 2 3a2 2 0 0 1-4 0c0-1 2-3 2-3Z"/>',usage:'<path d="M3 3v17h18M7 15l4-5 4 2 5-6M8 18v-2m5 2v-4m5 4v-6"/>',quests:'<rect x="5" y="4" width="14" height="17" rx="3"/><path d="m8 11 2 2 4-4m-6 8h8M9 4V2m6 2V2"/>',settings:'<path d="m10 2-1 3-3 1-3 1 1 4-1 3 3 3 3 1 1 4h4l1-4 3-1 3-3-1-3 1-4-3-1-3-1-1-3Z"/><circle cx="12" cy="12" r="3"/>',drop:'<path d="M12 2s7 9 7 13a7 7 0 0 1-14 0c0-4 7-13 7-13Z"/>',check:'<circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/>'};
const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true">'+glyphs[name]+'</svg>';
const esc = value => String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const button = (label,action,kind="") => '<button type="button" class="button '+kind+'" data-action="'+action+'">'+label+'</button>';
const section = (heading,body,kind="") => '<section class="card stack '+kind+'"><h2>'+heading+'</h2>'+body+'</section>';
const toggle = (label,key) => '<label class="toggle">'+label+'<input type="checkbox" name="'+key+'" '+(state[key]?"checked":"")+'></label>';
function persist(){try {localStorage.setItem(storageKey,JSON.stringify(state));} catch {}}
function message(text){clearTimeout(toast);status.textContent=text;status.hidden=false;toast=setTimeout(()=>status.hidden=true,2400);}
function go(next){screen=next;render();window.scrollTo(0,0);container.focus({preventScroll:true});}
const views = {
 faucet:()=>'<div class="stack"><p class="demo">Faucet-connected prototype · Sample data</p><h1>Faucet Dashboard</h1>'+section(esc(state.name),'<div class="hero-status"><span class="event-icon">'+icon("faucet")+'</span><div><strong>'+(state.paired?"Connected":"Not paired")+'</strong><p class="muted">'+(state.waterOn?"Valve open":"Valve closed")+'</p></div></div>'+button(state.waterOn?"Turn water off":"Turn water on","valve","wide")+(state.leak?'<p role="alert">Leak detected. Check the faucet before reopening.</p>':""),"dark")+section("Today’s usage",'<strong class="value">8.6 L</strong><p class="muted">1.4 L below your daily baseline</p>'+button("View water usage","usage","secondary wide"))+section("Battery backup status",'<div class="row spread"><strong>'+(state.battery?"Ready":"Unavailable")+'</strong><span class="chip">'+(state.battery?"85%":"Off")+'</span></div><p class="muted">Backup power keeps monitoring active during outages.</p>')+button("Manage faucets","devices","secondary wide")+'</div>',
 usage:()=>{
   const grouped=period==="Monthly";
   const labels=grouped?["Week 1","Week 2","Week 3","Week 4"]:["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
   const values=grouped?[86,78,74,72]:[70,62,55,64,50,42,53];
   return '<div class="stack"><h1>Water Usage</h1><div class="tabs three">'+["Daily","Weekly","Monthly"].map(value=>'<button type="button" class="tab" data-action="period-'+value+'" aria-pressed="'+(period===value)+'">'+value+'</button>').join("")+'</div>'+section(period+" water usage",'<strong class="value">'+({Daily:"8.6 L",Weekly:"−18%",Monthly:"−12%"}[period])+'</strong><p class="muted">Compared with your household baseline</p>',"dark")+section(grouped?"Water use over 4 weeks":"Water use over 7 days",'<div class="chart">'+values.map((value,i)=>'<div class="column"><i style="height:'+value+'px"></i><span>'+labels[i]+'</span></div>').join("")+'</div>')+section("Insight",'<p>You’re using less water when washing dishes in the evening.</p>')+button("See today’s quests","quests","wide")+'</div>';
 },
 quests:()=>'<div class="stack"><h1>Quests</h1><section class="card stack dark"><div class="hero-status"><span class="event-icon">'+icon("drop")+'</span><div><h2>6-day streak</h2><p>At or below your daily baseline</p></div></div><div class="days">'+["T","F","S","S","M","T","W"].map(day=>'<span>'+day+'</span>').join("")+'</div></section>'+section("Rain Collector",'<p>Collect rainwater for suitable non-drinking uses.</p><p class="muted">+20 L Virtual Water</p>'+(state.claimed?'<span class="chip">Completed</span>':button("Log activity","log","wide")))+section("Smart Washing",'<p>Turn off the faucet while soaping your hands.</p><p class="muted">Faucet-verified quest · Sample data</p>')+'</div>',
 settings:()=>'<div class="stack"><h1>Settings</h1>'+[["Manage faucets","devices"],["Alert settings","alerts"],["Battery backup status","battery"],["Leak alert and automatic shutoff","leaks"]].map(([label,key])=>button(label+'<span aria-hidden="true">›</span>',key,"setting secondary")).join("")+'<a class="button wide switch-game" href="index.html">Open the aquarium</a></div>',
 devices:()=>'<div class="stack"><h1>Manage faucets</h1>'+section(esc(state.name),'<p>'+(state.paired?"Connected":"Not paired")+'</p><p class="muted">Home Wi-Fi · Demo device</p>')+button("Pair a faucet","pair","wide")+'</div>',
 pair:()=>'<div class="stack"><h1>Pair a faucet</h1><p class="muted">Name the faucet you want to add to this demo.</p><div class="art">'+icon("faucet")+'</div><label for="device-name">Faucet name</label><input type="text" id="device-name" maxlength="40" value="'+esc(state.name)+'">'+button("Pair faucet","connect","wide")+'</div>',
 paired:()=>'<div class="stack"><h1>'+esc(state.name)+' Is Ready</h1><p>Your faucet is paired to your Taply household demo.</p><div class="art">'+icon("faucet")+'</div>'+section("Learning your baseline",'<p class="muted">Taply will use your readings to learn your usual water consumption.</p>')+button("Open faucet dashboard","faucet","wide")+button("Manage faucets","devices","secondary wide")+'</div>',
 alerts:()=>'<div class="stack"><h1>Alert Settings</h1>'+section("Notifications",toggle("Leak alerts","alerts")+toggle("Automatic shutoff","shutoff"))+button("Save alert settings","save-alerts","wide")+'</div>',
 battery:()=>'<div class="stack"><h1>Battery Backup</h1>'+section("Battery backup status",'<strong class="value">'+(state.battery?"85%":"Off")+'</strong><p>Backup power keeps the faucet monitoring active during outages.</p>'+toggle("Battery backup available","battery"),"dark")+'</div>',
 leaks:()=>'<div class="stack"><h1>Leak Protection</h1>'+section("Automatic shutoff",toggle("Close valve when a leak is detected","shutoff"))+section(state.leak?"Leak detected":"No leak detected",'<p>'+(state.leak?(state.waterOn?"Valve remains open.":"Valve is closed."):"Run a simulated alert to try the shutoff flow.")+'</p>',state.leak?"notice":"")+button(state.leak?"Clear simulated leak":"Simulate leak","simulate","wide")+'</div>',
 log:()=>'<div class="stack"><h1>Rain Collector</h1><p>Collect rainwater for suitable non-drinking uses.</p><div class="art">'+icon("drop")+'</div>'+section("Manual quest",'<p>Confirm when you’ve done the activity. You can claim it once today.</p>')+button("Complete activity","claim","wide")+button("Back to quests","quests","secondary wide")+'</div>',
 reward:()=>'<div class="stack"><h1>Water earned</h1><p>Your real-world activity supports your Taply aquarium.</p><div class="art">'+icon("check")+'</div>'+section("Rain Collector",'<strong>+20 L Virtual Water</strong>')+'<a href="index.html" class="button wide switch-game">Open the aquarium</a>'+button("Back to quests","quests","secondary wide")+'</div>'
};
const parents = {devices:"settings",pair:"devices",paired:"devices",alerts:"settings",battery:"settings",leaks:"settings",log:"quests",reward:"quests"};
const labels = {faucet:"Faucet",usage:"Usage",quests:"Quests",settings:"Settings"};
const headers = {devices:"Manage faucets",pair:"Pair faucet",paired:"Faucet paired",alerts:"Alert settings",battery:"Battery backup",leaks:"Leak protection",log:"Log activity",reward:"Quest complete"};
function render(){
  title.textContent=headers[screen]||"Taply";
  back.hidden=!parents[screen];
  nav.innerHTML=Object.entries(labels).map(([key,label])=>'<button type="button" data-action="'+key+'" '+((screen===key||parents[screen]===key)?'aria-current="page"':'')+'>'+icon(key)+label+'</button>').join("");
  container.innerHTML=views[screen]();
}
back.addEventListener("click",()=>go(parents[screen]||returnScreen));
document.addEventListener("change",event=>{
  const key = event.target.name;
  if(!["alerts","shutoff","battery"].includes(key))return;
  state[key]=event.target.checked;
  if(key==="shutoff"&&state[key]&&state.leak)state.waterOn=false;
  persist();
  if(screen==="battery"||screen==="leaks")render();
});
document.addEventListener("click",event=>{
  const action=event.target.closest("[data-action]")?.dataset.action;
  if(!action)return;
  if(Object.hasOwn(views,action)){returnScreen=screen;go(action);return;}
  if(action.startsWith("period-")){period=action.slice(7);render();return;}
  if(action==="valve"){
    if(!state.paired){go("pair");return;}
    if(state.leak&&!state.waterOn){message("Clear the simulated leak before opening the valve.");return;}
    state.waterOn=!state.waterOn;
  }
  if(action==="connect"){
    state.name=document.querySelector("#device-name").value.trim()||"Kitchen Sink";state.paired=true;
    persist();go("paired");return;
  }
  if(action==="simulate"){
    state.leak=!state.leak;
    if(state.leak&&state.shutoff)state.waterOn=false;
    if(state.leak&&state.alerts)message("Leak alert received.");
  }
  if(action==="claim"&&!state.claimed){
    state.claimed=true;
    try {
      const game = JSON.parse(localStorage.getItem("taply-web-v1"));
      if (!game?.claimed?.includes("Rain Collector")) localStorage.setItem("taply-faucet-water","20");
    } catch {}
    persist();go("reward");return;
  }
  if(action==="save-alerts"){message("Alert settings saved.");go("settings");return;}
  persist();render();
});
render();
