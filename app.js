"use strict";

const catalog = {
  spongefin: ["Spongefin", "Ripplekin", "A sunny yellow fish with rounded fins and soft cream spots."],
  starbop: ["Starbop", "Ripplekin", "A rosy pink, star-shaped fish with pale peach highlights."],
  grinfin: ["Grinfin", "Glimmergill", "A mint-green fish with curved mouth markings and bead-like eyes."],
  doodlepop: ["Doodlepop", "Ripplekin", "A pastel fish covered in hand-drawn swirls and tiny hearts."],
  avocuddle: ["Avocuddle", "Ripplekin", ""],
  capeflip: ["Capeflip", "Glimmergill", ""],
  toonwhirl: ["Toonwhirl", "Mythfin", ""],
};
const tiers = [
  ["Starter Tank", 100, 5, 0, 1], ["Standard Tank", 200, 10, 250, 10],
  ["Premium Tank", 350, 18, 500, 15], ["Luxury Tank", 500, 25, 1000, 25],
  ["Ultimate Tank", 750, 40, 1500, 50],
];
const offers = [[25,125],[50,250],[100,500],[250,1250],[500,2500],[750,3750],[1000,5000]];
const quests = [
  ["Rain Collector", "Collect rainwater for non-drinking uses.", "water", 20],
  ["Smart Washing", "Turn off the faucet while soaping your hands.", "water", 3],
  ["Reuse Water", "Reuse suitable leftover water for plants.", "water", 5],
  ["No-Hose Cleaning", "Clean with a bucket or damp cloth.", "coins", 25],
];
const palette = [["Ocean blue","#6bbff2"],["Sea glass","#66c9ad"],["Coral pink","#fc96a3"],["Sun gold","#ffcc66"],["Lavender","#b096e6"],["Ink navy","#121b2a"]];
const tools = [["bucket","Paint Bucket"],["pen","Pen"],["brush","Brush"]];
const nav = [["tanks","Tanks"],["quests","Quests"],["shop","Shop"],["dashboard","Dashboard"],["breeding","Breeding"]];
const [species, odds] = [["Ripplekin","Glimmergill","Mythfin","Astralfin","Abyssborn","Everwave"],[[0,0,"69.99","30","0.01","0","0","0"],[0,1,"40","44.99","15","0.01","0","0"],[1,1,"20","54.99","25","0.01","0","0"],[1,2,"10","35","44.99","10","0.01","0"],[2,2,"0.01","20","54.98","25","0.01","0"],[2,3,"0.01","5","25","49.98","20","0.01"],[3,3,"0","0.01","15","54.99","28","2"],[3,4,"0","0.01","5","25","59.99","10"],[4,4,"0","0","0.01","15","79.99","5"],[4,5,"0","0","0.01","5","64.99","30"],[5,5,"0","0","0","0.01","19.99","80"]]];
const initial = {
  water:10,coins:100,ink:0,level:7,tankWater:44,claimed:[],
  fish:[
    {id:"seed-1",key:"avocuddle",tank:"display"},{id:"seed-2",key:"starbop",tank:"display"},
    {id:"seed-3",key:"capeflip",tank:"display"},{id:"seed-4",key:"toonwhirl",tank:"display"},
    {id:"seed-5",key:"spongefin",tank:"reserve"},{id:"seed-6",key:"grinfin",tank:"reserve"},
  ],
  audio:[50,75,85],
};
const storageKey = "taply-web-v1";
function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && Array.isArray(saved.fish) && Array.isArray(saved.claimed)) return {...initial,...saved};
  } catch { /* The prototype can run with storage disabled. */ }
  return structuredClone(initial);
}
let state = loadState();
try {
  if (localStorage.getItem("taply-faucet-water") === "20") {
    if (!state.claimed.includes("Rain Collector")) {
      state = {...state, water:state.water+20, claimed:[...state.claimed,"Rain Collector"]};
      localStorage.setItem(storageKey,JSON.stringify(state));
    }
    localStorage.removeItem("taply-faucet-water");
  }
} catch { /* Storage can be unavailable in preview mode. */ }
let screen = "tanks", tank = "display", shop = "Fish", period = "Weekly";
let parents = ["",""], hatch = "", breeding = false, drawing = false;
let month = new Date(2026,10,15), selectedDay = 15;
let activeTool = "pen", activeColor = palette[0][1], canvasHistory = [], draft = "";
let artwork = {fills:{},strokes:[]};
const page = document.querySelector("#screen");
const header = document.querySelector("#header");
const navigation = document.querySelector("#navigation");
const dialog = document.querySelector("#dialog");
const status = document.querySelector("#status");
let toastTimer;
const fmt = n => Number(n).toLocaleString("en-US");
const escape = val => String(val).replace(/[&<>"']/g,ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]);
const img = (file, alt = "") => '<img src="assets/'+file+'.png" alt="'+escape(alt)+'">';
const button = (label,action,arg="",classes="",extra="") => '<button type="button" class="button '+classes+'" data-action="'+action+'" data-value="'+escape(arg)+'" '+extra+'>'+escape(label)+'</button>';
const card = (title,copy) => '<section class="card stack"><h2>'+escape(title)+'</h2><p class="muted">'+escape(copy)+'</p></section>';
function fishInfo(fish) { return catalog[fish.key] || ["Doodle fish","Custom fish","Drawn in the Doodle collection."]; }
function fishArt(fish) {
  return typeof fish.art === "string" && /^data:image\/png;base64,[a-z0-9+/=]+$/i.test(fish.art)
    ? '<img src="'+fish.art+'" alt="'+escape(fishInfo(fish)[0])+'">'
    : img(catalog[fish.key] ? fish.key : "doodlepop",fishInfo(fish)[0]);
}
function persist() { try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* Keep the current session playable. */ } }
function toast(message) {
  clearTimeout(toastTimer);
  status.textContent = message;status.hidden = false;
  toastTimer = setTimeout(() => {status.hidden = true;},2500);
}
function addFish(key,tankName,art) {
  const id = globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
  state.fish.push({id,key,tank:tankName,...(art ? {art} : {})});
  return id;
}
function tabs(labels,selected,action,css="") {
  return '<div class="tabs '+css+'">'+labels.map(([key,label]) => '<button class="tab" type="button" data-action="'+action+'" data-value="'+escape(key)+'" aria-pressed="'+(key===selected)+'">'+escape(label)+'</button>').join("")+'</div>';
}
function showDialog(title,body) {
  dialog.innerHTML = '<div class="dialog-head"><h2 id="dialog-title">'+escape(title)+'</h2><button class="close" type="button" data-action="close" aria-label="Close">×</button></div><div class="dialog-body stack">'+body+'</div>';
  if (!dialog.open) dialog.showModal();
}
function closeDialog() {if (dialog.open) dialog.close();}
function changeScreen(name) {closeDialog();drawing=false;screen=name;render();window.scrollTo(0,0);}
function resourceIcon(key,label) {return '<span class="resource">'+img(key)+escape(label)+'</span>';}
function renderHeader() {
  header.innerHTML = drawing
    ? button("‹","stop-drawing","","secondary back","aria-label=\"Back to Shop\"")+'<h1 class="draw-title">Draw a fish</h1>'
    : '<span class="brand">Taply</span><div class="resources" aria-label="Resources">'+resourceIcon("water",fmt(state.water)+" L")+resourceIcon("coin",fmt(state.coins)+" Coins")+resourceIcon("ink",fmt(state.ink)+" Ink")+'<span class="resource">LVL '+state.level+'</span></div><button type="button" class="menu" data-action="settings" aria-label="Settings">'+img("menu")+'</button>';
  navigation.hidden = drawing;
  navigation.innerHTML = '<div class="nav-inner">'+nav.map(([key,label]) => '<button type="button" class="nav-button" data-action="nav" data-value="'+key+'"'+(screen===key?' aria-current="page"':'')+'>'+img("nav-"+key)+label+'</button>').join("")+'</div>';
}
function metric(label,value,ratio,action="") {
  const inner = '<span class="metric-label">'+label+'</span><strong>'+value+'</strong><span class="bar" aria-hidden="true"><span style="width:'+Math.min(100, Math.max(0, ratio*100))+'%"></span></span>';
  return action ? '<button class="card metric" type="button" data-action="'+action+'">'+inner+'</button>' : '<div class="card metric">'+inner+'</div>';
}
function tanksView() {
  const navTabs = tabs([["display","Display Tank"],["sales","Sales Tank"],["reserve","Reserve Tank"],["community","Community"]],tank,"tank");
  if (tank==="community") {
    return navTabs+'<div class="stack"><h1>Community Aquarium</h1><figure class="tank community">'+img("community","Community aquarium exhibit")+'</figure><div class="stack">'+["ReefKeeper","Marisol","Kai"].map(name => button(name+"’s Aquarium","community",name,"secondary wide")).join("")+'</div></div>';
  }
  const cap = tank==="display"?5:10;
  const count = state.fish.filter(f=>f.tank===tank).length;
  const image = '<figure class="tank">'+img(tank,tank+" aquarium")+'</figure>';
  if (tank==="display") return navTabs+image+'<div class="tank-controls">'+button("Fill Tank","fill","","wide")+'<div class="split">'+metric("Water Level",state.tankWater+" / 100 L",state.tankWater/100)+metric("Fish Capacity",count+"/"+cap,count/cap,"inventory")+'</div></div>';
  return navTabs+image+'<div class="stack">'+metric("Fish Capacity",count+"/"+cap,count/cap)+button("Fish Inventory","inventory","","wide")+'</div>';
}
function inventoryView(title="Fish Inventory",filter=()=>true) {
  const fish=state.fish.filter(filter);
  showDialog(title,fish.length?'<div class="inventory">'+fish.map(f=>'<button type="button" class="fish-tile" data-action="fish-detail" data-value="'+escape(f.id)+'">'+fishArt(f)+'<strong>'+escape(fishInfo(f)[0])+'</strong></button>').join("")+'</div>':'<p class="muted">There are no fish here yet.</p>');
}
function viewFish(id) {
  const fish=state.fish.find(f=>f.id===id);
  if (!fish) return;
  const [name,race]=fishInfo(fish);
  showDialog(name,fishArt(fish)+'<p class="muted">'+escape(race)+' · '+escape(fish.tank[0].toUpperCase()+fish.tank.slice(1))+' Tank</p>'+["display","sales","reserve"].filter(x=>x!==fish.tank).map(x=>button("Move to "+x[0].toUpperCase()+x.slice(1)+" Tank","move",id+"|"+x,"secondary wide")).join("")+button("Back to Inventory","inventory","","wide"));
}
function questsView() {
  const year=month.getFullYear(),m=month.getMonth(),days=new Date(year,m+1,0).getDate(),start=new Date(year,m,1).getDay();
  const dateTitle=month.toLocaleString("en-US",{month:"long",year:"numeric"});
  const weekdays=["Su","Mo","Tu","We","Th","Fr","Sa"].map(d=>'<span class="day-label">'+d+'</span>').join("");
  const placeholders='<span></span>'.repeat(start);
  const dates=Array.from({length:days},(_,i)=>{
    const n=i+1,marked=m===10&&year===2026&&n>=10&&n<=15;
    return '<button type="button" data-action="date" data-value="'+n+'" class="'+(marked?'marked':'')+'" aria-label="'+escape(dateTitle+' '+n)+'" aria-pressed="'+(n===selectedDay)+'">'+n+'</button>';
  }).join("");
  return '<div class="stack"><div class="row spread"><h1>Quest Calendar</h1>'+button("Streak history","streak","","secondary")+'</div><div class="card calendar"><div class="month"><button data-action="month" data-value="-1" aria-label="Previous month">‹</button><strong>'+dateTitle+'</strong><button data-action="month" data-value="1" aria-label="Next month">›</button></div><div class="days">'+weekdays+placeholders+dates+'</div></div><h2>Today’s Quests</h2>'+quests.map(([name,desc,res,count],i)=>{
    const claimed=state.claimed.includes(name);
    const reward=res==="water"?"+"+count+" L Water":"+"+count+" Coins";
    return '<section class="card row quest-row"><div class="copy"><h3>'+name+'</h3><p class="small muted">'+desc+'</p><p class="price">'+reward+'</p></div>'+(claimed?'<span class="chip">Claimed</span>':button(name==="Smart Washing"?"Verify":"Details","quest",i))+'</section>';
  }).join("")+'</div>';
}
function shopView() {
  const menu=tabs([["Fish","Fish"],["Tank","Tank"],["Exchange","Exchange"],["Marketplace","Marketplace"]],shop==="Doodle"?"Fish":shop,"shop");
  if (shop==="Exchange") return menu+'<div class="stack"><h1>Coin Exchange</h1><p class="muted">Trade saved Water for Coins.</p>'+offers.map(([water,coins])=>'<section class="card row offer">'+img("coin")+'<div class="copy"><h3>'+fmt(coins)+' Coins</h3><p class="small muted">'+fmt(water)+' L of saved Water</p></div>'+button("Exchange","exchange",water+"|"+coins)+'</section>').join("")+'<hr class="divider"><h2>Ink Exchange</h2><section class="card row offer">'+img("ink")+'<div class="copy"><strong class="small">25 L of saved Water = 1 Ink</strong><p class="small muted">'+state.ink+' Ink</p></div>'+button("Exchange","exchange","25|ink")+'</section></div>';
  if (shop==="Tank") return menu+'<div class="stack"><h1>Tank Shop</h1><p class="muted">Compare capacity, fish limits, and unlock requirements.</p>'+tiers.map(([name,liters,limit,price,level],i)=>'<section class="card row spread '+(i===0?'dark':'')+'"><div><h3>'+name+'</h3><p class="small muted">'+liters+' L capacity · '+limit+' fish</p>'+(price?'<p class="small muted">'+fmt(price)+' Coins</p>':'')+'</div>'+button(price?"Level "+level:"Owned","tier",i,"secondary")+'</section>').join("")+'</div>';
  if (shop==="Marketplace") return menu+'<div class="stack"><h1>Marketplace</h1>'+offerFish("avocuddle",170)+offerFish("toonwhirl",670)+'</div>';
  if (shop==="Doodle") return menu+'<div class="stack">'+tabs([["Fish","Native"],["Doodle","Doodle"]],"Doodle","shop","two")+'<h1>Your Doodle fish</h1>'+button("Draw a fish","draw","","wide")+'<div class="inventory">'+state.fish.filter(f=>f.art).map(f=>'<button type="button" class="fish-tile" data-action="fish-detail" data-value="'+escape(f.id)+'">'+fishArt(f)+'<strong>Doodle fish</strong></button>').join("")+'</div></div>';
  return menu+'<div class="stack">'+tabs([["Fish","Native"],["Doodle","Doodle"]],"Fish","shop","two")+'<p class="muted">New fish go to your Display Tank. From there, move them to Sales or Reserve.</p>'+["spongefin","starbop","grinfin","doodlepop"].map(key=>offerFish(key,50)).join("")+'</div>';
}
function offerFish(key,price) {
  const [name,,desc]=catalog[key];
  return '<section class="card fish-card">'+img(key,name)+'<div class="copy"><h2>'+name+'</h2>'+(desc?'<p class="muted">'+desc+'</p>':'')+'<span class="price">'+img("coin")+fmt(price)+' Coins</span></div>'+button("Buy","buy",key+"|"+price)+'</section>';
}
function dashboardView() {
  const monthly=period==="Monthly",daily=period==="Daily";
  const data=monthly?[86,78,74,72]:[70,62,55,64,50,42,53];
  const labels=monthly?["Week 1","Week 2","Week 3","Week 4"]:["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  const metric=daily?"8.6 L":monthly?"−12%":"−18%";
  const caption=daily?"Used today · 1.4 L below your daily baseline":"Compared with your household baseline this "+(monthly?"month":"week");
  return '<div class="stack"><h1>Water Usage</h1>'+tabs([["Daily","Daily"],["Weekly","Weekly"],["Monthly","Monthly"]],period,"period","three")+'<section class="card dark stack"><p class="muted">'+(daily?"Today’s water use":period+" comparison")+'</p><strong class="big-number">'+metric+'</strong><p class="small muted">'+caption+'</p></section><section class="card"><h2>Water use over '+(monthly?'4 weeks':'7 days')+'</h2><div class="chart" aria-label="'+(monthly?'Liters per week':'Daily water use trend')+'">'+data.map((n,i)=>'<div class="column">'+(monthly?'<strong>'+n+' L</strong>':'')+'<i style="height:'+n+'px"></i><span>'+labels[i]+'</span></div>').join("")+'</div><p class="small muted">'+(monthly?"Liters used per week.":"Today’s faucet run time is 11m 40s, down from 15m 10s.")+'</p></section>'+card("Insight","You used 12% less water than last week, mostly from shorter evening dishwashing.")+'<section class="card stack"><h2>Connected devices</h2><div class="row spread"><strong>Kitchen Sink</strong><span class="chip">Sample data</span></div></section>'+button("See today’s quests","nav","quests","wide")+'</div>';
}
function breedingView() {
  if (breeding) return '<div class="card loading"><span></span><h1>Breeding…</h1></div>';
  if (hatch) {
    const fish=state.fish.find(f=>f.id===hatch);
    return '<div class="stack"><h1>New fish added!</h1><p class="muted">Doodlepop is now in your Fish Inventory.</p><div class="card">'+fishArt(fish)+'<h2>Doodlepop</h2></div>'+button("View Fish Inventory","inventory","","wide")+button("Back to Breeding Lab","clear-hatch","","secondary wide")+'</div>';
  }
  return '<div class="stack"><div class="row"><h1>Breeding Lab</h1><button type="button" class="help" data-action="odds" aria-label="Breeding odds">?</button></div><p class="muted">Choose two different fish from your Reserve Tank.</p><div class="slots">'+parents.map((id,i)=>{
    const fish=state.fish.find(f=>f.id===id);
    return (i?'<span aria-hidden="true">+</span>':'')+'<button type="button" class="slot" data-action="slot" data-value="'+i+'">'+(fish?fishArt(fish):'<span class="add">+</span>')+'<span>'+escape(fish?fishInfo(fish)[0]:"Fish "+(i+1))+'</span><small class="muted">'+(fish?"Change fish":"Select fish")+'</small></button>';
  }).join("")+'</div>'+button("Breed","breed","","wide",parents.every(Boolean)?"":"disabled")+'</div>';
}
function chooseParent(index) {
  const fish=state.fish.filter(f=>f.tank==="reserve"&&f.id!==parents[1-index]);
  showDialog("Choose Fish "+(index+1),fish.length?'<div class="inventory">'+fish.map(f=>'<button type="button" class="fish-tile" data-action="parent" data-value="'+index+'|'+escape(f.id)+'">'+fishArt(f)+'<strong>'+escape(fishInfo(f)[0])+'</strong></button>').join("")+'</div>':'<p class="muted">Move a fish to your Reserve Tank first.</p>');
}
function showOdds() {
  showDialog("Breeding Odds",'<p class="muted">Select a parent pair to view its possible outcomes.</p><select id="pair-odds" aria-label="Parent combination">'+odds.map(([a,b],i)=>'<option value="'+i+'">'+species[a]+' + '+species[b]+'</option>').join("")+'</select><div id="odds-result"></div>');
  renderOdds(0);
}
function renderOdds(index) {
  const row=odds[index].slice(2);
  document.querySelector("#odds-result").innerHTML='<dl class="odds">'+species.map((s,i)=>'<div class="row spread"><dt>'+s+'</dt><dd>'+row[i]+'%</dd></div>').join("")+'</dl>';
}
function settingsView() {
  showDialog("Settings",'<div class="stack settings-list">'+button("Audio","audio","","secondary")+button("Profile","profile","","secondary")+'</div>');
}
function audioView() {
  showDialog("Audio",'<div class="audio">'+["Master volume","Music","Sound effects"].map((title,i)=>'<label>'+title+'<input type="range" min="0" max="100" data-audio="'+i+'" value="'+state.audio[i]+'"><output>'+state.audio[i]+'%</output></label>').join("")+'</div>');
}
function render() {
  renderHeader();
  if (drawing) {drawView();return;}
  page.innerHTML={tanks:tanksView,quests:questsView,shop:shopView,dashboard:dashboardView,breeding:breedingView}[screen]();
}
function drawView() {
  page.innerHTML='<div class="stack"><p class="muted">Choose a tool and color for your fish.</p><div class="canvas-shell"><canvas id="drawing" width="392" height="360" aria-label="Fish drawing canvas"></canvas></div><section class="card stack"><div class="row spread"><h2>Tools</h2>'+button("Undo","undo","","secondary",canvasHistory.length?"":"disabled")+'</div><div class="tool-grid">'+tools.map(([key,title])=>'<button type="button" class="tool" data-action="tool" data-value="'+key+'" aria-pressed="'+(activeTool===key)+'">'+img(key)+title+'</button>').join("")+'</div><h2>Color</h2><div class="palette">'+palette.map(([title,color])=>'<button type="button" class="swatch" style="background:'+color+'" data-action="color" data-value="'+color+'" aria-label="'+title+'" title="'+title+'" aria-pressed="'+(activeColor===color)+'"></button>').join("")+'</div></section><div class="row spread"><p class="small">'+state.ink+' Ink · 1 Ink per saved fish</p>'+button("Get Ink","shop","Exchange","secondary")+'</div>'+button("Save to collection","save-drawing","","wide",draft?"":"disabled")+'</div>';
  const canvas=document.querySelector("#drawing"),ctx=canvas.getContext("2d");
  const body=new Path2D("M 73 180 C 120 93 243 92 296 180 C 243 269 120 267 73 180 Z");
  const tail=new Path2D("M 293 178 L 347 128 Q 358 179 347 233 Z");
  const stroke=(color,width)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap="round";ctx.lineJoin="round";};
  function guide() {
    stroke("#82abc1",3);ctx.stroke(body);ctx.stroke(tail);
    ctx.fillStyle="#527b91";ctx.beginPath();ctx.arc(122,161,4,0,Math.PI*2);ctx.fill();
  }
  function repaint() {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    for(const [key,area] of [["body",body],["tail",tail]]){
      if(artwork.fills[key]){ctx.fillStyle=artwork.fills[key];ctx.fill(area);}
    }
    guide();
    for(const path of artwork.strokes){
      stroke(path.color,path.width);ctx.beginPath();ctx.moveTo(...path.points[0]);
      for(const xy of path.points.slice(1))ctx.lineTo(...xy);
      ctx.stroke();
    }
  }
  repaint();
  let currentStroke=null;
  const point=e=>{const b=canvas.getBoundingClientRect();return [(e.clientX-b.x)*canvas.width/b.width,(e.clientY-b.y)*canvas.height/b.height];};
  const keep=()=>{draft=canvas.toDataURL("image/png");page.querySelector('[data-action="undo"]').disabled=false;page.querySelector('[data-action="save-drawing"]').disabled=false;};
  canvas.addEventListener("pointerdown",e=>{
    if(e.button!==0)return;
    const xy=point(e);
    if(activeTool==="bucket"){
      const region=ctx.isPointInPath(body,...xy)?"body":ctx.isPointInPath(tail,...xy)?"tail":null;
      if(!region)return;
      canvasHistory.push(structuredClone(artwork));artwork.fills[region]=activeColor;
      repaint();keep();return;
    }
    canvasHistory.push(structuredClone(artwork));
    currentStroke={color:activeColor,width:activeTool==="brush"?12:3,points:[xy,[xy[0]+.05,xy[1]]]};
    artwork.strokes.push(currentStroke);canvas.setPointerCapture(e.pointerId);repaint();
  });
  canvas.addEventListener("pointermove",e=>{
    if(!currentStroke)return;
    currentStroke.points.push(point(e));repaint();
  });
  const end=()=>{if(currentStroke){currentStroke=null;keep();}};
  canvas.addEventListener("pointerup",end);canvas.addEventListener("pointercancel",end);
}
function updateSelection(action,value) {
  document.querySelectorAll('[data-action="'+action+'"]').forEach(n=>n.setAttribute("aria-pressed",String(n.dataset.value===value)));
}
function action(name,value) {
  switch(name){
  case "close": closeDialog();break;
  case "nav": changeScreen(value);break;
  case "tank": tank=value;render();break;
  case "shop": shop=value;changeScreen("shop");break;
  case "period": period=value;render();break;
  case "date": selectedDay=Number(value);render();break;
  case "month": month=new Date(month.getFullYear(),month.getMonth()+Number(value),1);selectedDay=1;render();break;
  case "settings": settingsView();break;
  case "audio": audioView();break;
  case "profile": showDialog("Profile",card("Aqua Guardian","Taply aquarium keeper."));break;
  case "streak": showDialog("Streak History",card("6-day streak","Your saved Water stayed at or below the household baseline."));break;
  case "inventory": inventoryView();break;
  case "fish-detail": viewFish(value);break;
  case "move": {
    const [id,target]=value.split("|"),fish=state.fish.find(f=>f.id===id);
    if(!fish)return;
    if(target==="display"&&state.fish.filter(f=>f.tank==="display").length>=5){toast("Display Tank is full.");return;}
    fish.tank=target;parents=parents.map(p=>p===id?"":p);persist();render();inventoryView();toast("Fish moved.");break;
  }
  case "fill": {
    const amount=Math.min(10,state.water,100-state.tankWater);
    showDialog("Fill your Display Tank",'<p class="muted">Water level '+state.tankWater+' / 100 L · Available '+state.water+' L</p>'+(amount>0?button("Add "+amount+" L","apply-fill",amount,"wide"):'<p>Earn more Water in Quests or check your tank’s capacity.</p>'));break;
  }
  case "apply-fill": {
    const amount=Math.min(Number(value),state.water,100-state.tankWater);
    if(amount>0){state.water-=amount;state.tankWater+=amount;persist();}
    closeDialog();render();toast("Tank filled.");break;
  }
  case "quest": {
    const [title,desc,res,n]=quests[Number(value)];
    showDialog(title,'<p>'+desc+'</p><p class="price">Reward · +'+n+(res==="water"?" L Water":" Coins")+'</p>'+button(title==="Smart Washing"?"Verify activity":"Claim reward","claim",value,"wide"));break;
  }
  case "claim": {
    const [title,,res,n]=quests[Number(value)];
    if(!state.claimed.includes(title)){state[res]+=n;state.claimed.push(title);persist();}
    closeDialog();render();toast("Quest reward claimed.");break;
  }
  case "buy": {
    const [key,price]=value.split("|");
    showDialog(catalog[key][0],img(key,catalog[key][0])+'<p>'+escape(catalog[key][2])+'</p>'+button("Buy for "+fmt(price)+" Coins","purchase",value,"wide"));break;
  }
  case "purchase": {
    const [key,price]=value.split("|");
    if(state.coins<Number(price)){toast("Not enough Coins.");return;}
    if(state.fish.filter(f=>f.tank==="display").length>=5){toast("Make space in your Display Tank first.");return;}
    state.coins-=Number(price);addFish(key,"display");persist();closeDialog();render();toast("Fish added to Display Tank.");break;
  }
  case "tier": {
    const [title,liters,limit,price,level]=tiers[Number(value)];
    showDialog(title,'<p>'+liters+' L capacity · '+limit+' fish</p>'+(price?'<p>Level '+level+' · '+fmt(price)+' Coins</p>'+button("Open Quests","nav","quests","wide"):'<p>Owned</p>'));break;
  }
  case "exchange": {
    const [water,reward]=value.split("|"),label=reward==="ink"?"1 Ink":fmt(reward)+" Coins";
    showDialog("Exchange for "+label+'?','<p>Use '+fmt(water)+' L of saved Water.</p><p class="muted">'+fmt(state.water)+' L available</p>'+button("Confirm exchange","apply-exchange",value,"wide"));break;
  }
  case "apply-exchange": {
    const [cost,reward]=value.split("|");
    if(state.water<Number(cost)){showDialog("Not enough Water",'<p>You need '+fmt(cost)+' L of saved Water.</p>'+button("Open Quests","nav","quests","wide"));break;}
    state.water-=Number(cost);
    if(reward==="ink")state.ink+=1;else state.coins+=Number(reward);
    persist();closeDialog();render();toast("Exchange complete.");break;
  }
  case "community": {
    const sample=value==="ReefKeeper"?"avocuddle":value==="Marisol"?"starbop":"grinfin";
    showDialog(value+"’s Aquarium",img("display",value+"'s Display Tank")+'<p class="muted">Display Tank · '+catalog[sample][0]+'</p>');break;
  }
  case "slot": chooseParent(Number(value));break;
  case "parent": {
    const [slot,id]=value.split("|");parents[Number(slot)]=id;closeDialog();render();break;
  }
  case "odds": showOdds();break;
  case "breed":
    if(parents.every(Boolean)&&!breeding){
      breeding=true;render();
      setTimeout(()=>{hatch=addFish("doodlepop","reserve");parents=["",""];breeding=false;persist();if(screen==="breeding"&&!drawing)render();},750);
    }
    break;
  case "clear-hatch": hatch="";render();break;
  case "draw": drawing=true;render();window.scrollTo(0,0);break;
  case "stop-drawing": shop="Doodle";changeScreen("shop");break;
  case "tool": activeTool=value;updateSelection("tool",value);break;
  case "color": activeColor=value;updateSelection("color",value);break;
  case "undo":
    if(canvasHistory.length){
      artwork=canvasHistory.pop();drawView();
      draft=artwork.strokes.length||Object.keys(artwork.fills).length?document.querySelector("#drawing").toDataURL("image/png"):"";
      page.querySelector('[data-action="save-drawing"]').disabled=!draft;
    }
    break;
  case "save-drawing":
    if(!draft)return;
    if(!state.ink){showDialog("Out of Ink",'<p>Saving a fish costs 1 Ink.</p>'+button("Open Exchange","shop","Exchange","wide"));break;}
    state.ink--;addFish("custom","reserve",draft);draft="";canvasHistory=[];artwork={fills:{},strokes:[]};persist();shop="Doodle";changeScreen("shop");toast("Doodle fish saved.");break;
  }
}
document.addEventListener("click",event=>{
  const control=event.target.closest("button[data-action]");
  if(control&&!control.disabled)action(control.dataset.action,control.dataset.value||"");
  else if(event.target===dialog)closeDialog();
});
document.addEventListener("input",event=>{
  const n=event.target;
  if(n.dataset.audio!==undefined){state.audio[Number(n.dataset.audio)]=Number(n.value);n.nextElementSibling.value=n.value+"%";persist();}
  if(n.id==="pair-odds")renderOdds(Number(n.value));
});
render();

