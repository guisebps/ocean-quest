(()=>{'use strict';
const $=id=>document.getElementById(id),canvas=$('world'),ctx=canvas.getContext('2d');
const WORLD={w:960,h:720,dock:{x:735,y:405}};let vw=0,vh=0,dpr=1,last=0,toastTimer=0,active=null,lastDockState=null;
const saveKey='oceanQuestIslandSave';
const s={x:555,y:405,mode:'land',coins:120,level:1,xp:0,caught:0,boat:1,inventory:{}};
const move={x:0,y:0};const fish=[['Sardinha','🐟',8],['Dourada','🐠',16],['Peixe-balão','🐡',23],['Atum','🐟',35],['Pérola','🦪',60]];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function resize(){dpr=Math.min(devicePixelRatio||1,2);vw=innerWidth;vh=innerHeight;canvas.width=vw*dpr;canvas.height=vh*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}addEventListener('resize',resize);resize();
function load(){try{Object.assign(s,JSON.parse(localStorage.getItem(saveKey)||'{}'))}catch(e){}}
function save(){try{localStorage.setItem(saveKey,JSON.stringify(s))}catch(e){}}
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');toastTimer=2}
function nearDock(){return Math.hypot(s.x-WORLD.dock.x,s.y-WORLD.dock.y)<105}
function onIsland(x,y){const dx=(x-385)/315,dy=(y-365)/260;return dx*dx+dy*dy<.91||(x>565&&x<815&&y>370&&y<450)}
function sync(){$('coins').textContent=s.coins;$('level').textContent=s.level;$('place').textContent=s.mode==='land'?'SUNSHORE ISLAND':'BAÍA DE SUNSHORE';if(s.mode==='land'){$('quest').textContent='Explora a ilha e segue o caminho até ao cais.';$('action').innerHTML='⚓<small>EMBARCAR</small>'}else if(nearDock()){$('quest').textContent='Estás junto ao cais. Podes regressar à ilha.';$('action').innerHTML='🏝️<small>ATRACAR</small>'}else{$('quest').textContent='Pesca um pouco e mantém o cais à vista.';$('action').innerHTML='🎣<small>PESCAR</small>'}}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function line(points,color,width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke()}
function tree(x,y){rect(x-5,y+7,10,19,'#785037');rect(x-17,y-11,34,25,'#28634b');rect(x-13,y-20,26,18,'#438653');rect(x-7,y-14,7,5,'#77ad65');rect(x+5,y-4,5,5,'#57975a')}
function rock(x,y){rect(x-9,y-5,18,11,'#89958a');rect(x-5,y-9,11,6,'#aab0a0');rect(x-6,y+3,12,3,'#657c73')}
function house(){rect(240,236,132,100,'#9b6548');rect(226,224,160,29,'#65443d');rect(238,220,136,18,'#b67b50');rect(252,258,108,68,'#e6c88e');rect(294,286,27,40,'#74503a');rect(260,267,20,19,'#7fc4bd');rect(333,267,20,19,'#7fc4bd');rect(302,216,9,10,'#7a5141');rect(290,328,36,8,'#d7b97e')}
function island(){ctx.fillStyle='#174e5b';ctx.beginPath();ctx.ellipse(385,365,333,278,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d9bd82';ctx.beginPath();ctx.ellipse(385,357,321,267,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#70a86a';ctx.beginPath();ctx.ellipse(385,349,302,249,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#57945f';ctx.beginPath();ctx.ellipse(390,347,258,208,0,0,Math.PI*2);ctx.fill();
line([[285,385],[350,390],[415,405],[485,405],[550,410],[612,410]],'#c8a878',27);line([[285,385],[350,390],[415,405],[485,405],[550,410],[612,410]],'#e4cb98',20);
line([[320,320],[350,355],[400,390],[455,400]],'#d6bd8b',13);line([[300,460],[365,445],[430,438],[495,430]],'#d6bd8b',12);
house();
[[180,300],[205,380],[215,475],[280,520],[360,560],[455,535],[520,500],[550,300],[485,250],[410,190],[320,170],[180,410],[470,315],[570,360],[250,285],[370,470]].forEach(p=>tree(...p));
[[150,360],[190,520],[330,580],[470,585],[575,480],[580,280],[455,175],[265,190]].forEach(p=>rock(...p));
rect(263,348,84,20,'#b77c50');rect(279,353,52,10,'#d8aa6d');rect(281,367,48,5,'#80533c');
line([[584,400],[620,400],[650,400],[680,400],[710,400],[745,400]],'#76513a',48);line([[584,400],[620,400],[650,400],[680,400],[710,400],[745,400]],'#b47d4c',39);
for(let x=594;x<=738;x+=19){rect(x,382,5,36,'#805438');rect(x,383,2,34,'#d6a46a')}
rect(600,373,9,9,'#e8c27d');rect(727,373,9,9,'#e8c27d');
}
function boat(x,y){rect(x-25,y-6,50,20,'#66452f');rect(x-19,y-11,38,10,'#b87a47');rect(x-2,y-35,4,30,'#624a37');ctx.fillStyle='#f6e8bd';ctx.beginPath();ctx.moveTo(x+2,y-32);ctx.lineTo(x+2,y-9);ctx.lineTo(x+20,y-9);ctx.closePath();ctx.fill();rect(x+5,y-17,7,6,'#86bfb1');rect(x-24,y+12,48,3,'#e2c47f')}
function player(x,y){rect(x-8,y+8,7,8,'#344e5b');rect(x+2,y+8,7,8,'#344e5b');rect(x-8,y-7,16,17,'#d96f55');rect(x-7,y-17,14,12,'#edc28a');rect(x-9,y-20,18,7,'#654638');rect(x-4,y-12,2,2,'#263b42');rect(x+3,y-12,2,2,'#263b42')}
function draw(){rect(0,0,vw,vh,'#287f91');for(let y=0;y<vh;y+=42)for(let x=0;x<vw;x+=42){let q=(x*13+y*7)%13;if(q<3)rect(x+7,y+16,12,2,'#72c6c055')}
const scale=Math.min(vw/520,vh/460,1.15),viewW=vw/scale,viewH=vh/scale;let cx=s.x,cy=s.y;if(s.mode==='land'){cx=s.x;cy=s.y}else{cx=s.x;cy=s.y}const camX=clamp(cx-viewW/2,0,WORLD.w-viewW),camY=clamp(cy-viewH/2,0,WORLD.h-viewH);
ctx.save();ctx.scale(scale,scale);ctx.translate(-camX,-camY);island();if(s.mode==='land'){player(s.x,s.y)}else{boat(s.x,s.y)}
ctx.fillStyle='#f7edc4';ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillText('CAIS',666,365);ctx.restore()}
function interact(){if(s.mode==='land'){if(Math.hypot(s.x-665,s.y-400)<115){s.mode='sea';s.x=770;s.y=405;toast('Embarcaste! A ilha continua mesmo aqui ao lado.')}else toast('Segue o caminho até ao cais para embarcar.')}else if(nearDock()){s.mode='land';s.x=570;s.y=405;toast('Atracaste. Bem-vindo de volta à ilha!')}else{const f=fish[Math.floor(Math.random()*fish.length)];s.inventory[f[0]]=(s.inventory[f[0]]||0)+1;s.caught++;s.xp+=12;if(s.xp>=60){s.level++;s.xp-=60;toast('Subiste para o nível '+s.level+'!')}else toast('Apanhaste '+f[0]+'!')}save();sync()}
function panel(title,body){$('content').innerHTML='<h2>'+title+'</h2>'+body;$('modal').classList.remove('hidden')}
function close(){$('modal').classList.add('hidden')}
function bag(){let rows=Object.entries(s.inventory),html=rows.length?rows.map(([n,c])=>{let f=fish.find(z=>z[0]===n);return '<p>'+f[0]+' ×'+c+' · '+f[2]+' moedas</p>'}).join(''):'<p>A mochila está vazia. Vai pescar na baía!</p>';html+='<button class="action" id="sell" '+(rows.length?'':'disabled')+'>VENDER PEIXE</button>';if(s.mode==='sea')html+='<button class="action" id="return">REGRESSAR AO CAIS</button>';panel('Mochila',html);$('sell').onclick=()=>{let total=0;for(let [n,c] of Object.entries(s.inventory))total+=fish.find(z=>z[0]===n)[2]*c;s.coins+=total;s.inventory={};save();sync();close();toast('Venda concluída: +'+total+' moedas')};if($('return'))$('return').onclick=()=>{s.mode='land';s.x=570;s.y=405;save();sync();close();toast('Atracaste. Bem-vindo de volta!')}}
function tick(t){let dt=Math.min((t-last)/1000||0,.04);last=t;const speed=s.mode==='land'?105:145;let nx=s.x+move.x*speed*dt,ny=s.y+move.y*speed*dt;if(s.mode==='land'){if(onIsland(nx,ny)){s.x=clamp(nx,55,900);s.y=clamp(ny,55,665)}}else{s.x=clamp(nx,650,925);s.y=clamp(ny,120,650);const dockNow=nearDock();if(dockNow!==lastDockState){lastDockState=dockNow;sync()}}draw();if(toastTimer>0&&(toastTimer-=dt)<=0)$('toast').classList.remove('show');requestAnimationFrame(tick)}
$('play').onclick=()=>{$('intro').classList.add('gone');load();sync();toast('Bem-vindo a Sunshore Island!');save()};$('action').onclick=interact;$('bag').onclick=bag;$('close').onclick=close;$('modal').onclick=e=>{if(e.target===$('modal'))close()};
const joy=$('joystick'),knob=$('knob');function joyMove(e){if(active!==e.pointerId)return;let r=joy.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,len=Math.hypot(dx,dy),k=len>32?32/len:1;dx*=k;dy*=k;knob.style.transform='translate('+dx+'px,'+dy+'px)';move.x=dx/32;move.y=dy/32}joy.onpointerdown=e=>{active=e.pointerId;joy.setPointerCapture(active);joyMove(e)};joy.onpointermove=joyMove;function end(e){if(active===e.pointerId){active=null;move.x=move.y=0;knob.style.transform=''}}joy.onpointerup=end;joy.onpointercancel=end;
load();sync();requestAnimationFrame(tick);
})();