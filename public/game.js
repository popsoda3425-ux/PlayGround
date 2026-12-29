const c=document.getElementById('game'),ctx=c.getContext('2d');
let W,H,dpr,playing=false,ammo=24,reserve=72,scoreA=0,scoreB=0,time=158,last=performance.now(),shots=[],pops=[],keys={},mouse={x:0,y:0},recoil=0;
const menu=document.getElementById('menu'),feed=document.getElementById('feed'),ammoText=document.getElementById('ammoText'),hit=document.getElementById('hit'),damage=document.getElementById('damage');
function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;c.width=W*dpr;c.height=H*dpr;c.style.width=W+'px';c.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0)}addEventListener('resize',resize);resize();
const enemies=[{x:.18,y:.42,hp:100,side:'red',spd:.025,phase:0},{x:.78,y:.36,hp:100,side:'red',spd:.018,phase:2},{x:.65,y:.61,hp:100,side:'red',spd:.03,phase:4},{x:.28,y:.68,hp:100,side:'blue',spd:.022,phase:1}];
function project(e){let drift=Math.sin(performance.now()/900+e.phase)*38;let bob=Math.cos(performance.now()/550+e.phase)*14;return{x:e.x*W+drift,y:e.y*H+bob,z:.3+Math.abs(e.x-.5)}}
function line(x1,y1,x2,y2,w,col){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()}
function rect(x,y,w,h,col){ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
function draw(){
 ctx.setTransform(dpr,0,0,dpr,0,0);
 // industrial sky and ground
 let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#8db7cf');g.addColorStop(.55,'#d4c8a4');g.addColorStop(.551,'#7d765f');g.addColorStop(1,'#4b493c');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // distant warehouse
 rect(0,H*.48,W,H*.52,'#777151');rect(0,H*.47,W,H*.025,'#464740');
 for(let i=0;i<7;i++){let x=i*W/6-W*.08;rect(x,H*.50,W*.14,H*.22,'#9a9275');rect(x+8,H*.54,W*.09,H*.12,'#5f5d50');line(x,H*.50,x+W*.07,H*.30,7,'#5e5a49');line(x+W*.14,H*.50,x+W*.07,H*.30,7,'#5e5a49')}
 // central lane
 ctx.fillStyle='#aaa485';ctx.beginPath();ctx.moveTo(W*.38,H*.55);ctx.lineTo(W*.62,H*.55);ctx.lineTo(W*.86,H);ctx.lineTo(W*.14,H);ctx.fill();
 // control point
 let cx=W*.5,cy=H*.58;ctx.fillStyle='#4d4b40';ctx.beginPath();ctx.ellipse(cx,cy,W*.14,W*.055,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#c8a74c';ctx.lineWidth=10;ctx.beginPath();ctx.ellipse(cx,cy,W*.105,W*.04,0,0,Math.PI*2);ctx.stroke();rect(cx-12,cy-70,24,72,'#bfb58a');ctx.fillStyle='#d0a63f';ctx.beginPath();ctx.arc(cx,cy-78,18,0,7);ctx.fill();ctx.fillStyle='#4b4b42';ctx.font='bold 24px Impact';ctx.textAlign='center';ctx.fillText('A',cx,cy-70);
 // barrel obstacles
 [[.08,.64],[.92,.65],[.29,.83],[.71,.82]].forEach((q,i)=>{let x=q[0]*W,y=q[1]*H;ctx.fillStyle=i<2?'#b64d3d':'#3d6687';ctx.fillRect(x-28,y-35,56,70);ctx.strokeStyle='#ddd1a0';ctx.lineWidth=4;ctx.strokeRect(x-28,y-35,56,70);line(x-28,y-14,x+28,y-14,3,'#ddd1a0')});
 // enemies
 enemies.forEach((e,i)=>{if(e.hp<=0)return;let p=project(e),size=Math.max(22,H*.055*(1+e.y*.35));let side=e.side==='red'? '#a94a3d':'#4b79a3';ctx.fillStyle=side;ctx.beginPath();ctx.ellipse(p.x,p.y,size*.55,size*.78,0,0,7);ctx.fill();ctx.fillStyle='#d0a57e';ctx.beginPath();ctx.arc(p.x,p.y-size*.95,size*.38,0,7);ctx.fill();ctx.fillStyle='#2b2a27';ctx.fillRect(p.x-size*.85,p.y-size*.1,size*1.7,size*.25);ctx.fillStyle='rgba(30,30,25,.8)';ctx.fillRect(p.x-size*.6,p.y-size*1.35,size*1.2,5)});
 // weapon
 let sx=W*.68,sy=H*.93,recoilNow=recoil*18;ctx.save();ctx.translate(-recoilNow,recoilNow*.4);ctx.fillStyle='#6f3f2a';ctx.beginPath();ctx.moveTo(sx-70,sy+20);ctx.lineTo(sx+10,H);ctx.lineTo(sx+210,H);ctx.lineTo(sx+120,sy-10);ctx.fill();ctx.fillStyle='#544b3d';ctx.beginPath();ctx.moveTo(sx-20,sy);ctx.lineTo(sx+180,sy-42);ctx.lineTo(sx+270,sy-28);ctx.lineTo(sx+95,sy+25);ctx.fill();ctx.fillStyle='#9b8d72';ctx.fillRect(sx+100,sy-22,240,18);ctx.restore();
 // shots
 shots.forEach(s=>{ctx.globalAlpha=1-s.a/20;line(s.x,s.y,W*.69,H*.76,3,'#ffd98a');ctx.globalAlpha=1});shots=shots.filter(s=>++s.a<20);
 pops.forEach(p=>{ctx.globalAlpha=1-p.a/25;ctx.fillStyle='#d9c56a';ctx.beginPath();ctx.arc(p.x,p.y,16+p.a,0,7);ctx.fill();ctx.globalAlpha=1});pops=pops.filter(p=>++p.a<25);
}
function shoot(){if(!playing||ammo<=0)return;ammo--;ammoText.textContent=ammo;recoil=1;setTimeout(()=>recoil=0,60);shots.push({x:W*.68,y:H*.76,a:0});let mx=mouse.x||W*.5,my=mouse.y||H*.5;let killed=false;for(let e of enemies){if(e.hp<=0)continue;let p=project(e),scale=55*(1+e.y*.35);if(Math.hypot(mx-p.x,my-p.y)<scale){e.hp-=34;pops.push({x:p.x,y:p.y,a:0});hit.style.opacity=1;setTimeout(()=>hit.style.opacity=0,80);if(e.hp<=0){killed=true;scoreA++;feedKill(e.side==='red'?'Soldier':'Scout',e.side==='red'?'You':'Enemy')}}}if(killed&&ammo<8){}
if(ammo===0)setTimeout(reload,700)}
function reload(){if(reserve>0){let n=Math.min(24-ammo,reserve);ammo+=n;reserve-=n;ammoText.textContent=ammo}}
function feedKill(a,b){let d=document.createElement('div');d.textContent='YOU  ◆  '+a;feed.prepend(d);setTimeout(()=>d.remove(),3500)}
function update(dt){if(!playing)return;time-=dt/1000;if(time<=0){time=158;scoreA=0;scoreB=0}enemies.forEach(e=>{e.x+=Math.sin(performance.now()/1400+e.phase)*e.spd*dt/1000;if(e.x<.05)e.x=.05;if(e.x>.95)e.x=.95});document.querySelector('.timer').textContent=`${Math.floor(time/60)}:${String(Math.floor(time%60)).padStart(2,'0')}`}
function loop(now){let dt=Math.min(40,now-last);last=now;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
c.addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY});c.addEventListener('mousedown',shoot);addEventListener('keydown',e=>{keys[e.key]=true;if(e.key==='r'||e.key==='R')reload()});addEventListener('keyup',e=>keys[e.key]=false);document.getElementById('play').onclick=()=>{menu.style.display='none';playing=true;c.requestPointerLock&&c.requestPointerLock()};
