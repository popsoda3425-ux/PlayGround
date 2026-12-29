import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $=s=>document.querySelector(s), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), rand=(a,b)=>a+Math.random()*(b-a);
const CLASS_DATA=[
 {name:'SCOUT',role:'FAST FLANKER',hp:125,speed:8.7,weapon:'Scattergun',ammo:6,reserve:32,damage:18,rate:.47,color:'#59b9db',ability:'BONK! SPRINT'},
 {name:'SOLDIER',role:'ROCKET SPECIALIST',hp:200,speed:5.25,weapon:'Rocket Launcher',ammo:4,reserve:20,damage:56,rate:.86,color:'#b25c4d',ability:'ROCKET JUMP'},
 {name:'PYRO',role:'AREA DENIAL',hp:175,speed:6,weapon:'Flame Thrower',ammo:100,reserve:0,damage:11,rate:.09,color:'#e57c42',ability:'AFTERBURN'},
 {name:'DEMOMAN',role:'BLAST EXPERT',hp:175,speed:5.7,weapon:'Grenade Launcher',ammo:4,reserve:20,damage:49,rate:.75,color:'#c69b42',ability:'STICKY TRAP'},
 {name:'HEAVY',role:'TANK',hp:300,speed:4.2,weapon:'Minigun',ammo:200,reserve:0,damage:9,rate:.09,color:'#d17b52',ability:'POWER UP'},
 {name:'ENGINEER',role:'SUPPORT BUILDER',hp:125,speed:5.8,weapon:'Shotgun',ammo:6,reserve:32,damage:16,rate:.55,color:'#c8a05a',ability:'SENTRY BURST'},
 {name:'MEDIC',role:'COMBAT HEALER',hp:150,speed:6.5,weapon:'Syringe Gun',ammo:40,reserve:120,damage:8,rate:.12,color:'#d8d1b4',ability:'UBER CHARGE'},
 {name:'SNIPER',role:'LONG-RANGE PICK',hp:125,speed:5.7,weapon:'Sniper Rifle',ammo:1,reserve:20,damage:95,rate:1.05,color:'#7cae83',ability:'ZOOM SHOT'},
 {name:'SPY',role:'SILENT INFILTRATOR',hp:125,speed:6.2,weapon:'Revolver',ammo:6,reserve:24,damage:34,rate:.56,color:'#9b8cb0',ability:'CLOAK'}
];
let selectedClass=8,team='blue',started=false,paused=false,gameOver=false,playerHP=125,ammo=6,reserve=24,scoreBlue=0,scoreRed=0,remaining=480,capture=0,shootHeld=false,fireCooldown=0,abilityTime=0,reloadTime=0,mouseLocked=false,gameTime=0,respawnTime=0;
const keys={};
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9ca9a5);scene.fog=new THREE.Fog(0x9ca9a5,45,115);
const camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.1,180);camera.position.set(0,1.65,20);camera.rotation.order='YXZ';
const renderer=new THREE.WebGLRenderer({canvas:$('#game'),antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
scene.add(new THREE.HemisphereLight(0xc9dce2,0x55463c,2.1));const sun=new THREE.DirectionalLight(0xffdfae,3.2);sun.position.set(-25,38,22);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-55;sun.shadow.camera.right=55;sun.shadow.camera.top=55;sun.shadow.camera.bottom=-55;scene.add(sun);
const mats={ground:new THREE.MeshStandardMaterial({color:0x77766b,roughness:.93}),concrete:new THREE.MeshStandardMaterial({color:0x85877e,roughness:.85}),dark:new THREE.MeshStandardMaterial({color:0x383c3b,roughness:.8}),rust:new THREE.MeshStandardMaterial({color:0x875b45,roughness:.83}),wood:new THREE.MeshStandardMaterial({color:0x765741,roughness:.9}),metal:new THREE.MeshStandardMaterial({color:0x59615e,metalness:.55,roughness:.55}),yellow:new THREE.MeshStandardMaterial({color:0xd9a944,roughness:.75}),red:new THREE.MeshStandardMaterial({color:0xa94e40,roughness:.75}),blue:new THREE.MeshStandardMaterial({color:0x417d91,roughness:.75})};
const mat=(color,rough=.8,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
function box(parent,x,y,z,w,h,d,m,cast=true){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;parent.add(o);return o}
function cylinder(parent,x,y,z,rt,rb,h,m,seg=12){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function label(text,x,y,z,scale=1){const c=document.createElement('canvas'),ctx=c.getContext('2d');c.width=512;c.height=128;ctx.fillStyle='#252b29';ctx.fillRect(0,0,512,128);ctx.fillStyle='#e7d8b7';ctx.font='bold 54px Arial';ctx.textAlign='center';ctx.fillText(text,256,83);const tex=new THREE.CanvasTexture(c);const mesh=new THREE.Mesh(new THREE.PlaneGeometry(5*scale,1.25*scale),new THREE.MeshBasicMaterial({map:tex}));mesh.position.set(x,y,z);scene.add(mesh);return mesh}
// Dustline's industrial depot: open central yard, flanking warehouses, rail-side cover.
const floor=box(scene,0,-.35,0,100,.7,100,mats.ground,false);floor.receiveShadow=true;
for(let i=-48;i<=48;i+=4){box(scene,i,-.005,0,.035,.01,98,mat(i%8===0?0x89887a:0x6a6b60),false);box(scene,0,-.004,i,98,.01,.035,mat(i%8===0?0x89887a:0x6a6b60),false)}
// Yard boundary and industrial silhouettes
for(const s of [-1,1]){
 box(scene,s*39,5,0,8,10,90,mats.dark);box(scene,s*34,3.4,0,1.2,6.8,86,s===-1?mats.rust:mats.concrete);
 for(let z=-36;z<=36;z+=12){box(scene,s*33.25,7,z,.35,.4,8,mats.yellow);box(scene,s*34,1.5,z,1.35,3.4,1,mats.dark)}
 box(scene,s*24,7,-29,19,14,24,s===-1?mats.rust:mats.concrete);box(scene,s*24,14,-29,20,1,25,mats.dark);
 box(scene,s*24,7,30,19,14,24,s===1?mats.rust:mats.concrete);box(scene,s*24,14,30,20,1,25,mats.dark);
 for(const z of [-35,-23,23,35]){box(scene,s*19.1,5.5,z,.5,11,.5,mats.yellow);box(scene,s*29,5.5,z,.5,11,.5,mats.yellow)}
}
// Backdrop mountains / stacks
for(let i=0;i<16;i++){const x=rand(-45,45),z=rand(-47,47);if(Math.abs(x)<34)continue;const h=rand(7,22);const b=new THREE.Mesh(new THREE.ConeGeometry(rand(5,11),h,5),mat(i%2?0x707b78:0x78827b));b.position.set(x,h/2-1,z);b.rotation.y=rand(0,6);scene.add(b)}
// Shipping containers and hard cover
function container(x,z,color,w=8,d=3){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);box(g,0,1.35,0,w,2.7,d,color);for(let xx=-w/2+.5;xx<w/2;xx+=.7)box(g,xx,1.35,d/2+.03,.045,2.45,.06,mats.dark,false);box(g,0,2.62,0,w+.12,.14,d+.12,mats.dark);for(let xx of [-w/2+.15,w/2-.15])for(let zz of [-d/2-.08,d/2+.08])box(g,xx,1.3,zz,.2,2.55,.18,mats.yellow);return g}
container(-13,-12,mats.blue,10,3.5);container(13,13,mats.red,10,3.5);container(-23,9,mats.rust,7,3);container(23,-10,mats.concrete,7,3);
for(const [x,z,r] of [[-7,17,0],[8,-18,1],[-28,-7,0],[29,7,0],[0,-27,1],[0,28,1]]){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);box(g,0,.8,0,4,1.6,3,mats.wood);box(g,0,1.65,0,4.2,.15,3.2,mats.yellow);for(let j=-1.5;j<=1.5;j+=1.5)box(g,j,.8,1.56,.07,1.4,.04,mats.dark)}
// Depot landmark, gantry, signage and point
box(scene,0,5,-39,38,1,2,mats.metal);for(let x of [-18,18]){box(scene,x,3,-39,.8,6,.8,mats.metal);box(scene,x,6.2,-39,1.8,.25,1.4,mats.yellow)}label('D U S T L I N E',0,8,-37,1.25);label('CONTROL POINT',0,4.5,-4,.8);
// Rails and point ring
for(const z of [-3.1,3.1])box(scene,0,.04,z,30,.12,.17,mats.metal,false);for(let x=-14;x<=14;x+=2)box(scene,x,.06,0,.18,.13,7,mats.wood,false);
const pointRing=new THREE.Mesh(new THREE.TorusGeometry(5,.12,8,64),mat(0xe9b74d,.45,.2));pointRing.rotation.x=Math.PI/2;pointRing.position.set(0,.1,0);scene.add(pointRing);
const pointGlow=new THREE.Mesh(new THREE.CircleGeometry(4.8,40),new THREE.MeshBasicMaterial({color:0xd6ad58,transparent:true,opacity:.08,side:THREE.DoubleSide}));pointGlow.rotation.x=-Math.PI/2;pointGlow.position.y=.02;scene.add(pointGlow);
const beacon=cylinder(scene,0,3.3,0,.12,.12,6,mat(0xe8c66c,.3,.2));const beaconTop=new THREE.Mesh(new THREE.OctahedronGeometry(.42),mat(0xf4d785,.3,.2));beaconTop.position.set(0,6.6,0);scene.add(beaconTop);
for(let i=0;i<4;i++){const lamp=new THREE.PointLight(0xe8b84e,1.3,9);lamp.position.set(Math.cos(i*Math.PI/2)*4,1.1,Math.sin(i*Math.PI/2)*4);scene.add(lamp)}
const obstacleRects=[[-13,-12,6.5,3], [13,13,6.5,3],[-23,9,5,2.5],[23,-10,5,2.5],[-7,17,2.5,2],[8,-18,2.5,2],[-28,-7,2.5,2],[29,7,2.5,2],[0,-27,2.5,2],[0,28,2.5,2]];

const agents=[];const projectiles=[];const effects=[];
function makeCharacter(classId,teamName,isPlayer=false){const data=CLASS_DATA[classId],group=new THREE.Group();const teamColor=teamName==='blue'?0x528da0:0xa95245;const coat=mat(teamColor,.83),skin=mat(classId===5?0xc58a5b:0xc9a17c),pants=mat(classId===4?0x383b3a:0x46433e),black=mat(0x252928,.65,.1),accent=mat(data.color,.65,.12);group.userData={classId,teamName,isPlayer};
 const body= new THREE.Group();group.add(body);box(body,0,1.02,0,.66,classId===4?1.18:.93,.38,coat);box(body,0,.38,0,.52,.62,.34,pants);cylinder(body,0,1.72,0,.29,.26,.4,skin,14);
 // silhouette-specific class read: cap, helmet, goggles, scarf, tank, wrench apron, medic coat, sniper hat, spy mask.
 if(classId===0){box(body,0,1.97,0,.47,.12,.45,mat(0x746347));box(body,0,1.86,.19,.4,.06,.22,mat(0x5a4a35))}
 if(classId===1){const h=new THREE.Mesh(new THREE.SphereGeometry(.32,12,8),black);h.position.y=1.95;body.add(h);box(body,0,1.85,.28,.62,.1,.42,mats.red)}
 if(classId===2){const m=new THREE.Mesh(new THREE.SphereGeometry(.34,12,10),mat(0x353b39));m.position.y=1.75;body.add(m);box(body,0,2.02,0,.58,.13,.52,mat(0xc77636))}
 if(classId===3){box(body,0,1.98,0,.58,.16,.5,black);const ey=cylinder(body,0,1.79,.27,.15,.15,.08,mat(0xcfc393,.2,.4));}
 if(classId===4){box(body,0,1.84,0,.6,.35,.48,mat(0x453e37));box(body,0,1.98,0,.73,.11,.5,mat(0x51483e));}
 if(classId===5){box(body,0,1.96,0,.55,.15,.49,mat(0x8c704a));box(body,.18,.73,.22,.28,.38,.07,mat(0x9a7849))}
 if(classId===6){box(body,0,1.99,0,.55,.18,.52,mat(0xe0d5bd));box(body,0,.84,0,.78,.62,.45,coat)}
 if(classId===7){box(body,0,2.03,0,.64,.12,.52,mat(0x485649));box(body,0,1.89,.12,.46,.05,.22,mat(0x6d765f))}
 if(classId===8){box(body,0,1.76,.27,.42,.18,.05,mat(0x282b30));box(body,0,2,0,.52,.12,.49,mat(0x373a40));}
 // neck scarf / shoulder gear and class backpack
 box(body,-.39,1.1,0,.17,.48,.44,accent);box(body,.39,1.1,0,.17,.48,.44,coat);
 const pack=box(body,0,1.18,-.27,.39,.56,.2,classId===6?mat(0xd8d1bd):black);
 if(classId===4){cylinder(body,-.42,1.15,0,.18,.18,.48,black,10);cylinder(body,.42,1.15,0,.18,.18,.48,black,10)}
 // arm and hand; gun points forward (+Z in character local)
 box(body,-.42,.97,.15,.19,.67,.2,coat);box(body,.42,.97,.15,.19,.67,.2,coat);box(body,.42,.65,.28,.2,.16,.2,skin);
 const gun=new THREE.Group();gun.position.set(.35,.76,.53);body.add(gun);const gunMat=mat(classId===4?0x333632:0x3c3e3a,.45,.35);box(gun,0,0,.12,.2,.2,.65,gunMat);box(gun,0,-.14,.06,.1,.23,.13,black);cylinder(gun,0,.01,.48,.045,.045,.42,black,8);
 if(classId===0||classId===5){box(gun,0,-.11,.12,.14,.12,.22,mat(0x8c704a))}if(classId===1){cylinder(gun,0,-.02,.31,.14,.12,.26,mat(0x593e34),10);box(gun,0,.17,.11,.3,.08,.2,mat(0x544d42))}if(classId===4){for(let i=-1;i<=1;i++)cylinder(gun,i*.055,.01,.29,.026,.026,.35,black,7)}if(classId===7){box(gun,0,.13,.08,.1,.1,.48,mat(0x69705d))}
 group.userData.body=body;group.userData.gun=gun;group.userData.hp=data.hp;group.userData.maxHp=data.hp;group.userData.attackTimer=rand(.3,1.8);group.userData.moveSeed=rand(0,100);group.userData.dead=false;group.userData.respawn=0;group.userData.speed=data.speed;
 scene.add(group);return group;}

let player=makeCharacter(0,'blue',true);player.visible=false;player.position.set(0,0,20);agents.push(player);
const botNames=['M. LANCE','RED RIVER','PATCHES','TIN CAN','SUNDOWN','BOLT','DOC BURNS','CROWBAR','NIGHT SHIFT','WRENCH'];
function spawnBots(){for(let i=0;i<10;i++){const side=i<5?'blue':'red',classId=i%9;const bot=makeCharacter(classId,side);bot.userData.name=botNames[i];bot.userData.isBot=true;bot.position.set(rand(-26,26),0,side==='blue'?rand(15,35):rand(-35,-15));bot.userData.strafe=rand(-1,1);bot.userData.strafeTimer=rand(1,3);agents.push(bot)}}
spawnBots();
function isBlocked(x,z,r=.55){for(const [cx,cz,hw,hd] of obstacleRects)if(Math.abs(x-cx)<hw+r&&Math.abs(z-cz)<hd+r)return true;return Math.abs(x)>35||Math.abs(z)>37}
function addTracer(start,end,color=0xffd18a){const g=new THREE.BufferGeometry().setFromPoints([start.clone(),end.clone()]);const l=new THREE.Line(g,new THREE.LineBasicMaterial({color,transparent:true,opacity:.88}));scene.add(l);effects.push({object:l,life:.09})}
function spark(position,color=0xf0c46b){const m=new THREE.Mesh(new THREE.SphereGeometry(.12,7,6),new THREE.MeshBasicMaterial({color}));m.position.copy(position);scene.add(m);effects.push({object:m,life:.18})}
function muzzle(group){const gun=group.userData.gun;if(!gun)return;const p=new THREE.Vector3(.35,.76,.9);group.localToWorld(p);spark(p,0xffd184)}
function targetPoint(bot){const body=bot.userData.body;const p=new THREE.Vector3(0,1.08,0);body.localToWorld(p);return p}
function applyDamage(target,amount,attacker){if(!target||target.userData.dead)return;target.userData.hp-=amount;target.userData.hitFlash=.12;if(target===player){playerHP=Math.max(0,Math.ceil(target.userData.hp));updateHealth();if(playerHP<=0)diePlayer(attacker)}else if(target.userData.hp<=0){killBot(target,attacker)}}
function diePlayer(attacker){if(respawnTime>0)return;respawnTime=3.5;$('#center-message').textContent='YOU WERE ELIMINATED';$('#center-message').style.color='#f0806b';toast('Respawning in 3 seconds…');if(attacker&&attacker.userData)feed(attacker.userData.name||'ENEMY', 'YOU');setTimeout(()=>{if(!started)return;playerHP=CLASS_DATA[selectedClass].hp;player.userData.hp=playerHP;player.position.set(0,0,team==='blue'?25:-25);respawnTime=0;updateHealth();$('#center-message').textContent='';},3500)}
function killBot(bot,attacker){bot.userData.dead=true;bot.visible=false;bot.userData.respawn=4.2;if(attacker===player){if(team==='blue')scoreBlue++;else scoreRed++;updateScore();feed('YOU',bot.userData.name)}else if(attacker){feed(attacker.userData.name||'SQUAD',bot.userData.name)} }
function feed(a,b){const el=document.createElement('div');el.className='kill-entry';el.innerHTML=`<b>${a}</b> &nbsp;✕&nbsp; ${b}`;$('#kill-feed').prepend(el);setTimeout(()=>el.remove(),4800)}
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),1900)}
function updateScore(){$('#blue-score').textContent=scoreBlue;$('#red-score').textContent=scoreRed}
function updateHealth(){const max=CLASS_DATA[selectedClass].hp;$('#health-value').textContent=Math.max(0,playerHP);$('#health-fill').style.width=`${clamp(playerHP/max*100,0,100)}%`;$('#health-fill').style.background=playerHP/max<.28?'#e26f5f':'#75c8a9'}
function updateAmmo(){const c=CLASS_DATA[selectedClass];$('#ammo-value').textContent=ammo;$('#ammo-reserve').textContent=`/ ${reserve}`}
function configureClass(id){selectedClass=id;const d=CLASS_DATA[id];player.userData.classId=id;player.userData.hp=d.hp;player.userData.maxHp=d.hp;player.userData.speed=d.speed;playerHP=d.hp;ammo=d.ammo;reserve=d.reserve;$('#weapon-name').textContent=d.weapon.toUpperCase();$('#weapon-hint').innerHTML='TAP / LMB FIRE <span>·</span> R RELOAD';$('#ability-btn').querySelector('span').innerHTML=d.ability.split(' ').join('<br>');const oldPosition=player.position.clone();scene.remove(player);const replacement=makeCharacter(id,team,true);replacement.visible=false;replacement.position.copy(oldPosition);player=replacement;agents[0]=player;updateHealth();updateAmmo();document.querySelectorAll('.class-option').forEach(el=>el.classList.toggle('selected',Number(el.dataset.id)===id))}
// Cards are generated from the same nine class definitions for initial and respawn menus.
function renderClassGrid(container){container.innerHTML='';CLASS_DATA.forEach((c,i)=>{const b=document.createElement('button');b.className='class-option'+(i===selectedClass?' selected':'');b.dataset.id=i;b.style.setProperty('--class-accent',c.color);b.innerHTML=`<span class="class-icon"></span><strong>${c.name}</strong><small>${c.role}</small><em>${c.hp} HP</em>`;b.addEventListener('click',()=>{configureClass(i);renderClassGrid($('#class-grid'));renderClassGrid($('#class-grid-respawn'))});container.appendChild(b)})}
renderClassGrid($('#class-grid'));renderClassGrid($('#class-grid-respawn'));
document.querySelectorAll('.team-choice').forEach(b=>b.addEventListener('click',()=>{team=b.dataset.team;document.querySelectorAll('.team-choice').forEach(x=>x.classList.toggle('selected',x===b));player.userData.teamName=team;player.position.set(0,0,team==='blue'?20:-20)}));
function startGame(){started=true;paused=false;$('#welcome').classList.add('hidden');$('#pause-screen').classList.add('hidden');$('#class-screen').classList.add('hidden');player.position.set(0,0,team==='blue'?20:-20);camera.position.set(player.position.x,1.65,player.position.z);if(innerWidth>700)$('#game').requestPointerLock?.();toast(`DEPLOYED AS ${CLASS_DATA[selectedClass].name}`);$('#center-message').textContent='CAPTURE THE POINT';setTimeout(()=>$('#center-message').textContent='',1900)}
$('#start-btn').addEventListener('click',startGame);$('#resume-btn').addEventListener('click',()=>{paused=false;$('#pause-screen').classList.add('hidden');if(innerWidth>700)$('#game').requestPointerLock?.()});$('#change-class-btn').addEventListener('click',()=>{$('#pause-screen').classList.add('hidden');$('#class-screen').classList.remove('hidden')});$('#close-class').addEventListener('click',()=>{$('#class-screen').classList.add('hidden');$('#pause-screen').classList.remove('hidden')});
$('#game').addEventListener('click',()=>{if(started&&!paused&&innerWidth>700&&!mouseLocked)$('#game').requestPointerLock?.()});document.addEventListener('pointerlockchange',()=>mouseLocked=document.pointerLockElement===$('#game'));
document.addEventListener('mousemove',e=>{if(mouseLocked&&started&&!paused){yaw-=e.movementX*.0022;pitch=clamp(pitch-e.movementY*.0018,-1.15,1.15)}});
let yaw=0,pitch=0;document.addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Escape'&&started){if($('#class-screen').classList.contains('hidden')){paused=!paused;$('#pause-screen').classList.toggle('hidden',!paused);if(paused&&document.pointerLockElement)document.exitPointerLock();else if(!paused&&innerWidth>700)$('#game').requestPointerLock?.()}}if(e.code==='KeyR')reload();if(e.code==='KeyQ')useAbility();if(e.code.startsWith('Digit')&&Number(e.code.slice(5))>=1&&Number(e.code.slice(5))<=9&&started){configureClass(Number(e.code.slice(5))-1);toast(`CLASS: ${CLASS_DATA[selectedClass].name}`)}});document.addEventListener('keyup',e=>keys[e.code]=false);
document.addEventListener('mousedown',e=>{if(e.button===0&&started&&!paused)shootHeld=true});document.addEventListener('mouseup',e=>{if(e.button===0)shootHeld=false});
$('#reload-btn').addEventListener('click',reload);$('#mobile-reload').addEventListener('click',reload);$('#ability-btn').addEventListener('click',useAbility);$('#jump-btn').addEventListener('pointerdown',e=>{e.preventDefault();keys.Space=true});$('#jump-btn').addEventListener('pointerup',()=>keys.Space=false);
$('#sound-btn').addEventListener('click',e=>{e.currentTarget.textContent=e.currentTarget.textContent==='♫'?'♪':'♫';toast('SOUND EFFECTS '+(e.currentTarget.textContent==='♫'?'ON':'OFF'))});
function reload(){const d=CLASS_DATA[selectedClass];if(reloadTime>0||ammo>=d.ammo||reserve<=0||!started)return;reloadTime=selectedClass===4?1.7:1.35;toast('RELOADING…')}
function useAbility(){if(!started||paused||abilityTime>0)return;abilityTime=10;const d=CLASS_DATA[selectedClass];if(selectedClass===0){player.userData.abilityBoost=3.5;toast('BONK! SPEED BOOST')}else if(selectedClass===6){playerHP=Math.min(CLASS_DATA[selectedClass].hp,playerHP+55);player.userData.hp=playerHP;updateHealth();toast('MEDIC! +55 HEALTH')}else if(selectedClass===1||selectedClass===3){for(const b of agents)if(b!==player&&!b.userData.dead&&b.userData.teamName!==team&&b.position.distanceTo(player.position)<12)applyDamage(b,42,player);toast('BLAST WAVE!')}else{const nearest=agents.filter(b=>b!==player&&b.userData.teamName!==team&&!b.userData.dead).sort((a,b)=>a.position.distanceTo(player.position)-b.position.distanceTo(player.position))[0];if(nearest&&nearest.position.distanceTo(player.position)<22)applyDamage(nearest,selectedClass===7?105:45,player);toast(d.ability+'!')}setTimeout(()=>abilityTime=0,10000)}

const raycaster=new THREE.Raycaster();raycaster.far=90;
function firePlayer(){const d=CLASS_DATA[selectedClass];if(fireCooldown>0||reloadTime>0||!started||paused)return;if(ammo<=0){reload();return}ammo--;updateAmmo();fireCooldown=d.rate;const origin=camera.position.clone();const direction=new THREE.Vector3();camera.getWorldDirection(direction);const pellets=selectedClass===0||selectedClass===5?7:(selectedClass===2?3:1);let hitAnything=false;
 for(let p=0;p<pellets;p++){const spread=selectedClass===0||selectedClass===5?.048:(selectedClass===4?.025:(selectedClass===2?.085:.009));const dir=direction.clone().add(new THREE.Vector3(rand(-spread,spread),rand(-spread,spread),rand(-spread,spread))).normalize();raycaster.set(origin,dir);const enemies=agents.filter(a=>a!==player&&a.userData.teamName!==team&&!a.userData.dead&&a.visible);const hits=raycaster.intersectObjects(enemies,true);let hit=hits.find(h=>{let o=h.object;while(o&&o!==scene){if(o.userData?.isBot)return true;o=o.parent}return false});let endpoint=origin.clone().addScaledVector(dir,48);if(hit){let victim=hit.object;while(victim&&!victim.userData?.isBot)victim=victim.parent;if(victim){const dist=origin.distanceTo(hit.point);const falloff=selectedClass===7?1:clamp(1-dist/75,.28,1);applyDamage(victim,d.damage*falloff/pellets,player);endpoint.copy(hit.point);hitAnything=true;}}
 addTracer(origin.clone().addScaledVector(dir,.6),endpoint,selectedClass===2?0xff8a43:0xffd18a)}
 if(hitAnything)$('#crosshair').classList.add('hit');muzzle(player);if(ammo===0)setTimeout(reload,300)}
function botFire(bot,target,dt){const d=CLASS_DATA[bot.userData.classId];bot.userData.attackTimer-=dt;if(bot.userData.attackTimer>0)return;bot.userData.attackTimer=d.rate*rand(.9,1.35);const distance=bot.position.distanceTo(target.position);if(distance>32||distance<2)return;const aimAt=target===player?camera.position.clone().add(new THREE.Vector3(0,-.35,0)):targetPoint(target);const from=bot.position.clone().add(new THREE.Vector3(0,1.2,0));const to=aimAt.clone().sub(from);const desired=Math.atan2(to.x,to.z);let delta=Math.atan2(Math.sin(desired-bot.rotation.y),Math.cos(desired-bot.rotation.y));if(Math.abs(delta)>.38)return;
 const accuracy=clamp(.65-distance/52,.16,.53);if(Math.random()<accuracy){const dmg=d.damage*(target===player?.55:1)*rand(.72,1.13);applyDamage(target,dmg,bot);addTracer(from,aimAt,bot.userData.teamName==='blue'?0x75d4f0:0xff7662)}else{const miss=aimAt.clone().add(new THREE.Vector3(rand(-2,2),rand(-1,1),rand(-2,2)));addTracer(from,miss,bot.userData.teamName==='blue'?0x75d4f0:0xff7662)}muzzle(bot)}
function nearestEnemy(agent){let best=null,bestDist=Infinity;for(const b of agents){if(b===agent||b.userData.dead||!b.visible||b.userData.teamName===agent.userData.teamName)continue;const d=agent.position.distanceTo(b.position);if(d<bestDist){best=b;bestDist=d}}return best}
function moveAgent(agent,dx,dz){const nx=clamp(agent.position.x+dx,-34,34),nz=clamp(agent.position.z+dz,-36,36);if(!isBlocked(nx,agent.position.z))agent.position.x=nx;if(!isBlocked(agent.position.x,nz))agent.position.z=nz}
function updateBots(dt){for(const bot of agents){if(bot===player)continue;if(bot.userData.dead){bot.userData.respawn-=dt;if(bot.userData.respawn<=0){bot.userData.dead=false;bot.userData.hp=bot.userData.maxHp;bot.visible=true;bot.position.set(rand(-26,26),0,bot.userData.teamName==='blue'?rand(15,34):rand(-34,-15))}continue}
 const enemy=nearestEnemy(bot);const point=new THREE.Vector3(0,0,bot.userData.teamName==='blue'?-1:1);const target=enemy&&bot.position.distanceTo(enemy.position)<26?enemy:null;const tx=target?target.position.x:point.x,tz=target?target.position.z:point.z;const dx=tx-bot.position.x,dz=tz-bot.position.z,dist=Math.hypot(dx,dz)||1;bot.userData.strafeTimer-=dt;if(bot.userData.strafeTimer<0){bot.userData.strafe=rand(-1,1);bot.userData.strafeTimer=rand(1,2.4)}
 const desired=Math.atan2(dx,dz);let turn=Math.atan2(Math.sin(desired-bot.rotation.y),Math.cos(desired-bot.rotation.y));bot.rotation.y+=clamp(turn,-dt*2.7,dt*2.7);
 let speed=bot.userData.speed*(target&&dist<11?.35:1);if(dist>6||!target){let mx=(dx/dist)*speed*dt,mz=(dz/dist)*speed*dt;if(target){mx+=(-dz/dist)*bot.userData.strafe*speed*.4*dt;mz+=(dx/dist)*bot.userData.strafe*speed*.4*dt}moveAgent(bot,mx,mz)}else if(target){moveAgent(bot,(-dz/dist)*bot.userData.strafe*speed*.4*dt,(dx/dist)*bot.userData.strafe*speed*.4*dt)}
 bot.userData.body.position.y=Math.sin(gameTime*7+bot.userData.moveSeed)*.025;
 if(target)botFire(bot,target,dt);
 // Medics provide a little battlefield sustain to wounded squadmates.
 if(bot.userData.classId===6&&Math.random()<dt*.55){const ally=agents.filter(a=>a.userData.teamName===bot.userData.teamName&&!a.userData.dead&&a.userData.hp<a.userData.maxHp&&a.position.distanceTo(bot.position)<9).sort((a,b)=>a.userData.hp/b.userData.maxHp-a.userData.hp/b.userData.maxHp)[0];if(ally)ally.userData.hp=Math.min(ally.userData.maxHp,ally.userData.hp+2)}
 }}
function updateCapture(dt){let blue=0,red=0;for(const a of agents){if(a.userData.dead)continue;if(a.position.x*a.position.x+a.position.z*a.position.z<68){if(a.userData.teamName==='blue')blue++;else red++}}const fill=$('#capture-fill');let status='NEUTRAL';if(blue&&red)status='CONTESTED';else if(blue){capture=clamp(capture+blue*dt*4,-100,100);status=capture>=100?'BLU CONTROL':'BLU CAPTURING'}else if(red){capture=clamp(capture-red*dt*4,-100,100);status=capture<=-100?'RED CONTROL':'RED CAPTURING'}else if(capture>0)status='BLU CONTROL';else if(capture<0)status='RED CONTROL';$('#objective-status').textContent=status;fill.style.left=`${50+Math.min(0,capture)/2}%`;fill.style.width=`${Math.abs(capture)/2}%`;fill.style.background=capture>=0?'#58b7d5':'#da5e4d';pointRing.material.color.set(capture>=0?0x69bfd5:0xe06b59);beaconTop.material.color.set(capture>=0?0x69bfd5:0xe06b59);
 if(Math.abs(capture)>=100&&Math.floor(gameTime/7)!==Math.floor((gameTime-dt)/7)){if(capture>0)scoreBlue++;else scoreRed++;updateScore()}}
function finishGame(winner){gameOver=true;paused=true;$('#center-message').textContent=`${winner.toUpperCase()} CREW WINS`;$('#pause-screen').classList.remove('hidden');$('#pause-screen h1').textContent='MATCH OVER';$('#pause-screen p').textContent=`Final score  ${scoreBlue} — ${scoreRed}`;$('#resume-btn').textContent='PLAY AGAIN';$('#resume-btn').onclick=()=>location.reload()}

let verticalSpeed=0,grounded=true,stickInput={x:0,y:0},lookTouch=null,lastSecond=0;
const joy=$('#joystick'),stick=$('#stick');let joyPointer=null;
joy.addEventListener('pointerdown',e=>{joyPointer=e.pointerId;joy.setPointerCapture(e.pointerId);moveStick(e)});
joy.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer)moveStick(e)});
function moveStick(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),max=r.width*.34,len=Math.hypot(dx,dy),scale=len>max?max/len:1;stick.style.left=`calc(50% + ${dx*scale}px)`;stick.style.top=`calc(50% + ${dy*scale}px)`;stickInput={x:dx*scale/max,y:dy*scale/max}}
function releaseStick(){joyPointer=null;stick.style.left='50%';stick.style.top='50%';stickInput={x:0,y:0}}
joy.addEventListener('pointerup',releaseStick);joy.addEventListener('pointercancel',releaseStick);
const lookZone=$('#look-zone');lookZone.addEventListener('pointerdown',e=>{lookTouch={id:e.pointerId,x:e.clientX,y:e.clientY};lookZone.setPointerCapture(e.pointerId)});lookZone.addEventListener('pointermove',e=>{if(lookTouch?.id===e.pointerId){yaw-=((e.clientX-lookTouch.x)*.006);pitch=clamp(pitch-(e.clientY-lookTouch.y)*.005,-1.15,1.15);lookTouch.x=e.clientX;lookTouch.y=e.clientY}});lookZone.addEventListener('pointerup',()=>lookTouch=null);lookZone.addEventListener('pointercancel',()=>lookTouch=null);
const fireButton=$('#fire-btn');fireButton.addEventListener('pointerdown',e=>{e.preventDefault();shootHeld=true;fireButton.setPointerCapture(e.pointerId)});fireButton.addEventListener('pointerup',()=>shootHeld=false);fireButton.addEventListener('pointercancel',()=>shootHeld=false);fireButton.addEventListener('lostpointercapture',()=>shootHeld=false);
function updatePlayer(dt){const forward=(keys.KeyW||keys.ArrowUp?-1:0)+(keys.KeyS||keys.ArrowDown?1:0)-stickInput.y;const side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+stickInput.x;const len=Math.hypot(forward,side)||1;const boost=player.userData.abilityBoost>0?1.65:1;if(player.userData.abilityBoost>0)player.userData.abilityBoost-=dt;const speed=player.userData.speed*boost;const fx=Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=Math.sin(yaw);let mx=(fx*forward+rx*side)/len*speed*dt,mz=(fz*forward+rz*side)/len*speed*dt;moveAgent(player,mx,mz);
 if((keys.Space||keys.KeyE)&&grounded){verticalSpeed=5.5;grounded=false;keys.Space=false;keys.KeyE=false}verticalSpeed-=16*dt;camera.position.y+=verticalSpeed*dt;if(camera.position.y<1.65){camera.position.y=1.65;verticalSpeed=0;grounded=true}
 camera.position.x=player.position.x;camera.position.z=player.position.z;camera.rotation.set(pitch,yaw,0,'YXZ');const moving=Math.hypot(forward,side)>.1;const bob=moving&&grounded?Math.sin(gameTime*11)*.035:0;camera.position.y+=bob;
 if(shootHeld)firePlayer();if(fireCooldown>0)fireCooldown-=dt;if(reloadTime>0){reloadTime-=dt;if(reloadTime<=0){const d=CLASS_DATA[selectedClass],load=Math.min(d.ammo-ammo,reserve);ammo+=load;reserve-=load;updateAmmo();toast('READY')}}if(abilityTime>0)abilityTime-=dt;
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(.04,clock.getDelta());gameTime+=dt;if(started&&!paused&&!gameOver){remaining-=dt;updatePlayer(dt);updateBots(dt);updateCapture(dt);if(remaining<=0)finishGame(scoreBlue>=scoreRed?'BLU':'RED');if(scoreBlue>=12||scoreRed>=12)finishGame(scoreBlue>scoreRed?'BLU':'RED');if(Math.floor(remaining)!==lastSecond){lastSecond=Math.floor(remaining);const mm=Math.floor(Math.max(0,remaining)/60),ss=Math.floor(Math.max(0,remaining)%60);$('#match-clock').textContent=`${String(mm).padStart(2,'0')}:${String(ss).padStart(2,'0')}`}}
 for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.life-=dt;if(e.life<=0){scene.remove(e.object);e.object.geometry?.dispose();e.object.material?.dispose();effects.splice(i,1)}}
 // In-world bot name tags are replaced by readable squad callouts in the kill feed.
 renderer.render(scene,camera)}
const clock=new THREE.Clock();
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))}window.addEventListener('resize',resize);
// Set initial weapon, class vitals and team-facing direction.
configureClass(8);yaw=0;camera.position.set(player.position.x,1.65,player.position.z);updateScore();animate();


