(()=>{'use strict';
const $=id=>document.getElementById(id),canvas=$('world'),ctx=canvas.getContext('2d');
const WORLD={w:960,h:720,shore:{x:385,y:357,rx:321,ry:267},dock:{x:735,y:405},workshop:{x:245,y:275},market:{x:435,y:275}};
let vw=0,vh=0,dpr=1,last=0,toastTimer=0,active=null,lastPrompt='',lastDockState=false,elapsed=0,walkPhase=0,faceX=0,faceY=1;
const saveKey='oceanQuestIslandSave';
const s={x:385,y:430,mode:'land',coins:120,level:1,xp:0,caught:0,boat:1,rod:1,inventory:{}};
const move={x:0,y:0};
const fish=[['Sardinha','🐟',8],['Dourada','🐠',16],['Peixe-balão','🐡',23],['Atum','🐟',35],['Pérola','🦪',60]];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function resize(){dpr=Math.min(devicePixelRatio||1,2);vw=innerWidth;vh=innerHeight;canvas.width=vw*dpr;canvas.height=vh*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}addEventListener('resize',resize);resize();
function load(){try{const raw=localStorage.getItem(saveKey);const data=JSON.parse(raw||'{}');Object.assign(s,data);if(raw&&!Object.prototype.hasOwnProperty.call(data,'started'))s.started=true}catch(e){}}
function save(){try{localStorage.setItem(saveKey,JSON.stringify(s))}catch(e){}}
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');toastTimer=2}
function distance(x,y,p){return Math.hypot(x-p.x,y-p.y)}
function nearDock(){return distance(s.x,s.y,WORLD.dock)<88}
function onIsland(x,y){const dx=(x-385)/315,dy=(y-365)/260;return dx*dx+dy*dy<.91||(x>565&&x<815&&y>370&&y<450)}
function onWater(x,y){const dx=(x-385)/321,dy=(y-357)/267;return dx*dx+dy*dy>1.16&&x>45&&x<930&&y>55&&y<675}
function landTarget(){if(distance(s.x,s.y,WORLD.dock)<112)return 'dock';if(distance(s.x,s.y,WORLD.workshop)<77)return 'workshop';if(distance(s.x,s.y,WORLD.market)<77)return 'market';return 'none'}
function sync(){ $('coins').textContent=s.coins;$('level').textContent=s.level;$('place').textContent=s.mode==='land'?'SUNSHORE ISLAND':'BAÍA DE SUNSHORE';let prompt='';if(s.mode==='land'){const target=landTarget();if(target==='dock'){prompt='⚓<small>EMBARCAR</small>';$('quest').textContent='O barco espera por ti no cais.'}else if(target==='workshop'){prompt='🔧<small>MELHORAR</small>';$('quest').textContent='A oficina está aberta para melhorias.'}else if(target==='market'){prompt='🐟<small>VENDER PEIXE</small>';$('quest').textContent='Leva as tuas capturas à peixaria.'}else{prompt='👋<small>INTERAGIR</small>';$('quest').textContent='Explora a ilha, visita a peixaria e a oficina.'}}else if(nearDock()){prompt='🏝️<small>ATRACAR</small>';$('quest').textContent='Estás junto ao cais. Regressa à ilha.'}else{prompt='🎣<small>PESCAR</small>';$('quest').textContent='Pesca nas águas à volta da ilha. O cais está sempre por perto.'}if(prompt!==lastPrompt){$('action').innerHTML=prompt;lastPrompt=prompt}}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function line(points,color,width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke()}
function tree(x,y){rect(x-5,y+7,10,19,'#785037');rect(x-17,y-11,34,25,'#28634b');rect(x-13,y-20,26,18,'#438653');rect(x-7,y-14,7,5,'#77ad65');rect(x+5,y-4,5,5,'#57975a');rect(x-17,y+9,34,5,'#214f42')}
function rock(x,y){rect(x-9,y-5,18,11,'#89958a');rect(x-5,y-9,11,6,'#aab0a0');rect(x-6,y+3,12,3,'#657c73')}
function building(x,y,type){const market=type==='market',wall=market?'#d7b777':'#e6c88e',roof=market?'#a95343':'#65443d';rect(x-58,y-2,116,76,'#684d3c');rect(x-62,y-8,124,70,wall);rect(x-69,y-18,138,28,roof);rect(x-60,y-23,120,10,market?'#d17a55':'#b67b50');rect(x-46,y+8,22,20,'#7fc4bd');rect(x+25,y+8,22,20,'#7fc4bd');rect(x-10,y+28,20,34,'#74503a');rect(x-13,y+57,26,6,'#d7b97e');rect(x-4,y-30,8,12,'#76503d');rect(x+43,y+37,21,15,market?'#d9a24e':'#8abf75');rect(x+46,y+40,15,9,'#f1dfaa');ctx.fillStyle='#f7edc4';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText(market?'PEIXARIA':'OFICINA',x,y-35)}
function house(){const x=355,y=510;rect(x-53,y-5,106,65,'#75513a');rect(x-58,y-12,116,56,'#e4c78e');rect(x-64,y-24,128,26,'#6d4a3e');rect(x-48,y-29,96,9,'#a96b4a');rect(x-39,y+4,22,18,'#8bc9c0');rect(x+17,y+4,22,18,'#8bc9c0');rect(x-9,y+18,18,26,'#76513b');rect(x-4,y-42,8,18,'#76513b');ctx.fillStyle='#f8edc8';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText('CASA',x,y-47)}
function fishShop(){building(435,275,'market')}
function island(){ctx.fillStyle='#174e5b';ctx.beginPath();ctx.ellipse(385,365,333,278,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d9bd82';ctx.beginPath();ctx.ellipse(385,357,321,267,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#70a86a';ctx.beginPath();ctx.ellipse(385,349,302,249,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#57945f';ctx.beginPath();ctx.ellipse(390,347,258,208,0,0,Math.PI*2);ctx.fill();
line([[285,385],[350,390],[415,405],[485,405],[550,410],[612,410]],'#c8a878',27);line([[285,385],[350,390],[415,405],[485,405],[550,410],[612,410]],'#e4cb98',20);
line([[320,320],[350,355],[400,390],[455,400]],'#d6bd8b',13);line([[300,460],[365,445],[430,438],[495,430]],'#d6bd8b',12);
building(245,275,'workshop');fishShop();house();
[[180,300],[205,380],[215,475],[280,520],[360,560],[455,535],[520,500],[550,300],[485,190],[410,170],[320,170],[180,410],[570,360],[250,190],[370,470],[505,320],[535,465]].forEach((p,i)=>{tree(...p);if(i%3===0){rect(p[0]-19,p[1]+24,9,3,'#e8d39b');rect(p[0]+12,p[1]+26,8,3,'#e8d39b')}});
[[150,360],[190,520],[330,580],[470,585],[575,480],[580,280],[455,145],[265,145],[600,325]].forEach(p=>rock(...p));
rect(263,348,84,20,'#b77c50');rect(279,353,52,10,'#d8aa6d');rect(281,367,48,5,'#80533c');
line([[584,400],[620,400],[650,400],[680,400],[710,400],[745,400]],'#76513a',48);line([[584,400],[620,400],[650,400],[680,400],[710,400],[745,400]],'#b47d4c',39);
for(let x=594;x<=738;x+=19){rect(x,382,5,36,'#805438');rect(x,383,2,34,'#d6a46a')}
rect(600,373,9,9,'#e8c27d');rect(727,373,9,9,'#e8c27d');rect(735,360,3,80,'#8c6844');
}
function boat(x,y){rect(x-25,y-6,50,20,'#66452f');rect(x-19,y-11,38,10,'#b87a47');rect(x-2,y-35,4,30,'#624a37');ctx.fillStyle='#f6e8bd';ctx.beginPath();ctx.moveTo(x+2,y-32);ctx.lineTo(x+2,y-9);ctx.lineTo(x+20,y-9);ctx.closePath();ctx.fill();rect(x+5,y-17,7,6,'#86bfb1');rect(x-24,y+12,48,3,'#e2c47f')}
function player(x,y){const step=(Math.abs(move.x)+Math.abs(move.y))>.08?Math.sin(walkPhase)*3:0;ctx.fillStyle='#173c43aa';ctx.beginPath();ctx.ellipse(x,y+17,15,6,0,0,Math.PI*2);ctx.fill();rect(x-9,y+8+step,7,10,'#344e5b');rect(x+2,y+8-step,7,10,'#344e5b');rect(x-11,y-8,22,18,'#d96f55');rect(x-9,y-20,18,15,'#edc28a');rect(x-11,y-23,22,8,'#654638');rect(x-9,y-17,18,3,'#8a5a3d');const eyeX=faceX<-.2?-5:faceX>.2?3:-5,eyeY=faceY<-.2?-17:-14;rect(x+eyeX,y+eyeY,3,3,'#263b42');rect(x-15,y-4+step,5,12,'#edc28a');rect(x+10,y-4-step,5,12,'#edc28a');rect(x-7,y+11+step,5,3,'#f1d29a');rect(x+2,y+11-step,5,3,'#f1d29a')}
function npc(x,y){rect(x-6,y+7,5,8,'#3b4e56');rect(x+2,y+7,5,8,'#3b4e56');rect(x-8,y-7,16,15,'#527f9a');rect(x-7,y-17,14,12,'#d8ad7e');rect(x-9,y-20,18,6,'#e6d5aa');rect(x-4,y-12,2,2,'#263b42');rect(x+3,y-12,2,2,'#263b42')}
function draw(){rect(0,0,vw,vh,'#287f91');for(let y=0;y<vh;y+=42)for(let x=0;x<vw;x+=42){let q=(x*13+y*7)%13;if(q<3)rect(x+7+Math.sin(elapsed*1.4+x*.03)*3,y+16,12,2,'#b3e4d077')}
const scale=s.mode==='sea'?Math.min(vw/610,vh/560,.82):Math.min(vw/590,vh/560,.88),viewW=vw/scale,viewH=vh/scale;const focusX=s.x,focusY=s.y;const camX=clamp(focusX-viewW/2,0,Math.max(0,WORLD.w-viewW)),camY=clamp(focusY-viewH/2,0,Math.max(0,WORLD.h-viewH));
ctx.save();ctx.scale(scale,scale);ctx.translate(-camX,-camY);island();if(s.mode==='land'){boat(750,405);player(s.x,s.y);npc(500,365)}else{boat(s.x,s.y+8);player(s.x,s.y-8)}
ctx.fillStyle='#f7edc4';ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillText('CAIS',666,365);ctx.fillStyle='#f0d7a0';ctx.fillText('OFICINA',245,232);ctx.fillText('PEIXARIA',435,232);ctx.restore()}
function fishNow(){const roll=Math.random(),idx=roll<.42?0:roll<.68?1:roll<.86?2:roll<.97?3:4;const f=fish[Math.min(fish.length-1,idx+(s.rod>1&&roll>.72?1:0))];s.inventory[f[0]]=(s.inventory[f[0]]||0)+1;s.caught++;s.xp+=12;if(s.xp>=60){s.level++;s.xp-=60;toast('Subiste para o nível '+s.level+'!')}else toast('Apanhaste '+f[0]+'!');save()}
function panel(title,body){$('content').innerHTML='<h2>'+title+'</h2>'+body;$('modal').classList.remove('hidden')}
function close(){ $('modal').classList.add('hidden')}
function workshop(){const boatCost=s.boat*100,rodCost=s.rod*80;panel('Oficina da ilha','<p>O velho mestre ajuda-te a preparar novas aventuras.</p><p>⛵ <b>Barco · nível '+s.boat+'</b><br>Mais velocidade na baía. Custo: '+boatCost+' moedas.</p><button class="action" id="upgradeBoat" '+(s.coins<boatCost?'disabled':'')+'>MELHORAR BARCO · 🪙 '+boatCost+'</button><p>🎣 <b>Cana · nível '+s.rod+'</b><br>Melhora as hipóteses de capturar peixes raros. Custo: '+rodCost+' moedas.</p><button class="action" id="upgradeRod" '+(s.coins<rodCost?'disabled':'')+'>MELHORAR CANA · 🪙 '+rodCost+'</button>');$('upgradeBoat').onclick=()=>{if(s.coins>=boatCost){s.coins-=boatCost;s.boat++;save();sync();close();toast('Barco melhorado!')}};$('upgradeRod').onclick=()=>{if(s.coins>=rodCost){s.coins-=rodCost;s.rod++;save();sync();close();toast('Cana melhorada!')}}}
function market(){const rows=Object.entries(s.inventory),total=rows.reduce((sum,[n,c])=>sum+fish.find(f=>f[0]===n)[2]*c,0);const list=rows.length?rows.map(([n,c])=>'<p>'+n+' ×'+c+'</p>').join(''):'<p>Ainda não tens peixe para vender. Vai dar uma volta de barco!</p>';panel('Peixaria',list+'<p><b>Total da venda: '+total+' moedas</b></p><button class="action" id="sellAll" '+(total?'':'disabled')+'>VENDER TUDO</button>');$('sellAll').onclick=()=>{s.coins+=total;s.inventory={};save();sync();close();toast('Peixe vendido: +'+total+' moedas')}}
function bag(){const rows=Object.entries(s.inventory);const html=rows.length?rows.map(([n,c])=>'<p>🐟 <b>'+n+'</b> ×'+c+'</p>').join(''):'<p>A mochila está vazia. Pesca na baía para encontrar peixes.</p>';panel('Mochila',html)}
function interact(){if(s.mode==='land'){const target=landTarget();if(target==='dock'){s.mode='sea';s.x=835;s.y=405;lastDockState=false;toast('Embarcaste! Pesca à volta da ilha.')}else if(target==='workshop'){workshop()}else if(target==='market'){market()}else toast('Aproxima-te do cais, da oficina ou da peixaria.')}else if(nearDock()){s.mode='land';s.x=570;s.y=405;toast('Atracaste. Bem-vindo de volta à ilha!')}else fishNow();save();sync()}
function blocked(x,y){const buildings=[{x:245,y:275,rx:70,ry:45},{x:435,y:275,rx:70,ry:45},{x:355,y:510,rx:60,ry:42}];if(buildings.some(b=>Math.abs(x-b.x)<b.rx&&Math.abs(y-b.y)<b.ry))return true;const trees=[[180,300],[205,380],[215,475],[280,520],[360,560],[455,535],[520,500],[550,300],[485,190],[410,170],[320,170],[180,410],[570,360],[250,190],[370,470],[505,320],[535,465]];return trees.some(p=>Math.hypot(x-p[0],y-(p[1]+13))<15)}
function tick(t){let dt=Math.min((t-last)/1000||0,.04);last=t;elapsed+=dt;const speed=s.mode==='land'?125:165+(s.boat-1)*18;let nx=s.x+move.x*speed*dt,ny=s.y+move.y*speed*dt;if(Math.abs(move.x)+Math.abs(move.y)>.08){faceX=move.x;faceY=move.y;walkPhase+=dt*13}else walkPhase=0;if(s.mode==='land'){
const stuck=blocked(s.x,s.y);
if(onIsland(nx,s.y)&&(!blocked(nx,s.y)||stuck))s.x=clamp(nx,55,900);
if(onIsland(s.x,ny)&&(!blocked(s.x,ny)||stuck))s.y=clamp(ny,55,665);
}else{
if(onWater(nx,ny)||nearDock()){s.x=clamp(nx,45,930);s.y=clamp(ny,55,675)}
const dockNow=nearDock();if(dockNow!==lastDockState){lastDockState=dockNow;sync()}
}draw();if(toastTimer>0&&(toastTimer-=dt)<=0)$('toast').classList.remove('show');requestAnimationFrame(tick)}
$('play').onclick=()=>{$('intro').classList.add('gone');load();s.started=true;sync();toast('Bem-vindo a Sunshore Island!');save()};$('action').onclick=interact;$('bag').onclick=bag;$('close').onclick=close;$('modal').onclick=e=>{if(e.target===$('modal'))close()};
const joy=$('joystick'),knob=$('knob');
function joyMove(e){if(active!==e.pointerId)return;const r=joy.getBoundingClientRect();let dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;const len=Math.hypot(dx,dy),k=len>32?32/len:1;dx*=k;dy*=k;knob.style.transform='translate('+dx+'px,'+dy+'px)';move.x=dx/32;move.y=dy/32}
joy.addEventListener('pointerdown',e=>{e.preventDefault();active=e.pointerId;joy.setPointerCapture(active);joyMove(e)});
joy.addEventListener('pointermove',joyMove);
function end(e){if(active===e.pointerId){active=null;move.x=0;move.y=0;knob.style.transform=''}}
joy.addEventListener('pointerup',end);joy.addEventListener('pointercancel',end);joy.addEventListener('lostpointercapture',end);
const keys={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};
const pressed=new Set();
addEventListener('keydown',e=>{if(keys[e.key]){e.preventDefault();pressed.add(e.key);if(active===null){move.x=0;move.y=0;for(const k of pressed){move.x+=keys[k][0];move.y+=keys[k][1]}const len=Math.hypot(move.x,move.y)||1;move.x/=len;move.y/=len}}});
addEventListener('keyup',e=>{if(keys[e.key]){pressed.delete(e.key);if(active===null){move.x=0;move.y=0;for(const k of pressed){move.x+=keys[k][0];move.y+=keys[k][1]}const len=Math.hypot(move.x,move.y)||1;move.x/=len;move.y/=len}}});
addEventListener('blur',()=>{pressed.clear();if(active===null){move.x=0;move.y=0}});
load();
if(!Number.isFinite(Number(s.x))||!Number.isFinite(Number(s.y))){s.x=385;s.y=430}
s.x=Number(s.x);s.y=Number(s.y);
if(s.mode==='land'&&(!onIsland(s.x,s.y)||blocked(s.x,s.y))){s.x=385;s.y=430;save()}
if(s.mode==='land'&&s.x===555&&s.y===405){s.x=385;s.y=430}
if(!Number.isFinite(s.rod))s.rod=1;
if(s.started)$('intro').classList.add('gone');
sync();requestAnimationFrame(tick);
})();