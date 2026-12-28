import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { VRButton } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/webxr/VRButton.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

const status=document.querySelector('#status'), host=document.querySelector('#vr-button');
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x82b6d5); scene.fog=new THREE.Fog(0x82b6d5,45,120);
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.1,180); camera.position.set(0,1.65,7);
const renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(innerWidth,innerHeight); renderer.xr.enabled=true; renderer.shadowMap.enabled=true; renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.domElement.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:-1'; document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x315b36,2));
const sun=new THREE.DirectionalLight(0xffffff,2.5); sun.position.set(-9,18,8); sun.castShadow=true; scene.add(sun);
const mat=(c,r=.82)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const pitch=new THREE.Mesh(new THREE.PlaneGeometry(42,62),mat(0x287b3b)); pitch.rotation.x=-Math.PI/2; pitch.receiveShadow=true; scene.add(pitch);
const white=mat(0xf2f5e9);
function line(x1,z1,x2,z2,w=.07){const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),m=new THREE.Mesh(new THREE.BoxGeometry(len,.025,w),white);m.position.set((x1+x2)/2,.025,(z1+z2)/2);m.rotation.y=-Math.atan2(dz,dx);scene.add(m);}
line(-18,-27,18,-27);line(-18,27,18,27);line(-18,-27,-18,27);line(18,-27,18,27);line(-18,0,18,0);
const ring=new THREE.Mesh(new THREE.RingGeometry(5.95,6.05,64),white);ring.rotation.x=-Math.PI/2;ring.position.y=.03;scene.add(ring);
function makeGoal(z){const g=new THREE.Group();g.position.z=z;scene.add(g);const post=mat(0xffffff);for(const x of [-3.7,3.7]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,2.45,12),post);p.position.set(x,1.22,0);p.castShadow=true;g.add(p);}const bar=new THREE.Mesh(new THREE.BoxGeometry(7.5,.15,.15),post);bar.position.y=2.45;g.add(bar);const net=new THREE.Mesh(new THREE.PlaneGeometry(7.4,2.4),new THREE.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.12,side:THREE.DoubleSide}));net.position.set(0,1.2,-.4);g.add(net);}
makeGoal(-26);makeGoal(26);
const stands=[];
for(const side of [-1,1])for(let row=0;row<6;row++){const s=new THREE.Mesh(new THREE.BoxGeometry(43,1.05,2.3),mat(row%2?0x173a72:0x24518e));s.position.set(0,1+row*.72,side*(31+row*1.35));scene.add(s);stands.push(s);}
for(const side of [-1,1])for(let row=0;row<6;row++){const s=new THREE.Mesh(new THREE.BoxGeometry(2.3,1.05,62),mat(row%2?0x173a72:0x24518e));s.position.set(side*(22+row*1.35),1+row*.72,0);scene.add(s);}
const ball=new THREE.Mesh(new THREE.SphereGeometry(.22,32,24),mat(0xffffff,.38));ball.position.set(0,.23,1);ball.castShadow=true;scene.add(ball);
const ballVelocity=new THREE.Vector3();
const ballMark=new THREE.Mesh(new THREE.CircleGeometry(.24,24),new THREE.MeshBasicMaterial({color:0x101010,transparent:true,opacity:.16}));ballMark.rotation.x=-Math.PI/2;ballMark.position.y=.025;scene.add(ballMark);
const loader=new GLTFLoader();
function fallbackPlayer(parent,keeper=false){const group=new THREE.Group();parent.add(group);const skin=mat(0xb98260),shirt=mat(keeper?0xffd329:0x36a9ff),shorts=mat(0x202a42),sock=mat(0xf4f4f4);const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.28,.65,4,10),shirt);torso.position.y=1.15;group.add(torso);const head=new THREE.Mesh(new THREE.SphereGeometry(.22,20,16),skin);head.position.y=1.9;group.add(head);for(const x of [-.4,.4]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.11,.55,4,8),shirt);arm.position.set(x,1.2,0);arm.rotation.z=-x*.5;group.add(arm);const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.55,4,8),shorts);leg.position.set(x*.55,.43,0);group.add(leg);const boot=new THREE.Mesh(new THREE.BoxGeometry(.22,.12,.38),mat(0x111111));boot.position.set(x*.55,.12,-.09);group.add(boot);}return group;}
function loadAvatar(path,parent,keeper=false){const fallback=fallbackPlayer(parent,keeper);loader.load(path,g=>{parent.remove(fallback);const model=g.scene;model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3());const scale=1.9/Math.max(size.y,.01);model.scale.setScalar(scale);const b=new THREE.Box3().setFromObject(model);model.position.y=-b.min.y;parent.add(model);},undefined,()=>{});return fallback;}
const player=new THREE.Group();player.position.set(0,0,4.8);scene.add(player);loadAvatar('./assets/Football-Spree-mannequin-v2.glb',player,false);
const keeper=new THREE.Group();keeper.position.set(0,0,-24.5);scene.add(keeper);loadAvatar('./assets/Football-Spree-AI-mannequin.glb',keeper,true);
let keeperDive=0,keeperHomeX=0;
const menuCanvas=document.createElement('canvas');menuCanvas.width=1024;menuCanvas.height=768;const ctx=menuCanvas.getContext('2d');const menuTexture=new THREE.CanvasTexture(menuCanvas);
const menu=new THREE.Mesh(new THREE.PlaneGeometry(1.35,1.02),new THREE.MeshBasicMaterial({map:menuTexture,transparent:true,side:THREE.DoubleSide}));menu.visible=false;scene.add(menu);
let menuPage='main',menuItems=[];
function drawMenu(){ctx.clearRect(0,0,1024,768);ctx.fillStyle='rgba(5,18,31,.96)';ctx.fillRect(0,0,1024,768);ctx.strokeStyle='#49e2a0';ctx.lineWidth=8;ctx.strokeRect(10,10,1004,748);ctx.fillStyle='#fff';ctx.font='bold 64px sans-serif';ctx.fillText('FOOTBALL SPREE',55,95);ctx.fillStyle='#91f5c8';ctx.font='30px sans-serif';ctx.fillText(menuPage==='main'?'PAUSE MENU':menuPage.toUpperCase(),58,145);
const options=menuPage==='main'?['Return to Game','Choose Map','Recalibrate','Change Boots','Settings','Credits']:menuPage==='maps'?['Training Ground','Academy Stadium','City Stadium','Indoor Futsal','Back']:menuPage==='boots'?['Black Boots','White Boots','Red Boots','Back']:menuPage==='settings'?['Comfort: Standard','Turn: Smooth','Back']:['Football Spree','WebXR VR prototype','Back'];
menuItems=[];options.forEach((label,i)=>{const y=190+i*88;ctx.fillStyle='#143d3b';ctx.fillRect(55,y,914,68);ctx.strokeStyle='#4ce5a1';ctx.lineWidth=2;ctx.strokeRect(55,y,914,68);ctx.fillStyle='#fff';ctx.font='bold 32px sans-serif';ctx.fillText(label,82,y+46);menuItems.push({y0:y/768,y1:(y+68)/768,label});});menuTexture.needsUpdate=true;}drawMenu();
function changeMap(name){const colors={'Training Ground':0x91c9df,'Academy Stadium':0x82b6d5,'City Stadium':0x9daebd,'Indoor Futsal':0x3c444c};scene.background=new THREE.Color(colors[name]??0x82b6d5);pitch.material.color.set(name==='Indoor Futsal'?0x3d4645:name==='Training Ground'?0x3b9145:0x287b3b);scene.fog.color.copy(scene.background);}
function toggleMenu(){menu.visible=!menu.visible;if(menu.visible){menuPage='main';drawMenu();}}
const controllers=[];
for(let i=0;i<2;i++){const c=renderer.xr.getController(i);scene.add(c);const ray=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(0,0,-5)]),new THREE.LineBasicMaterial({color:0x7dffd0}));c.add(ray);controllers.push(c);c.addEventListener('selectstart',()=>{if(menu.visible){selectMenu(c);return;}kickFromController(c);});}
function selectMenu(c){const o=new THREE.Vector3();c.getWorldPosition(o);const d=new THREE.Vector3(0,0,-1).applyQuaternion(c.quaternion);const hit=new THREE.Raycaster(o,d,0,10).intersectObject(menu)[0];if(!hit)return;const v=1-hit.uv.y,item=menuItems.find(x=>v>=x.y0&&v<=x.y1);if(!item)return;const label=item.label;
if(label==='Return to Game'){menu.visible=false;return;}if(label==='Choose Map'){menuPage='maps';drawMenu();return;}if(label==='Change Boots'){menuPage='boots';drawMenu();return;}if(label==='Settings'){menuPage='settings';drawMenu();return;}if(label==='Credits'){menuPage='credits';drawMenu();return;}if(label==='Back'){menuPage='main';drawMenu();return;}if(menuPage==='maps'){changeMap(label);menuPage='main';drawMenu();}else if(menuPage==='boots'){menuPage='main';drawMenu();}}
function kickFromController(c){const p=new THREE.Vector3();c.getWorldPosition(p);const delta=ball.position.clone().sub(p);if(delta.length()<1.45){const dir=delta.lengthSq()>.001?delta.normalize():new THREE.Vector3(0,.2,-1);ballVelocity.add(dir.multiplyScalar(8.5));ballVelocity.y=Math.max(ballVelocity.y,2.1);}}
let yWasDown=false;
function pollGamepads(){const s=renderer.xr.getSession();if(!s)return;const left=[...s.inputSources].find(x=>x.handedness==='left'&&x.gamepad);if(!left)return;const down=!!left.gamepad.buttons[5]?.pressed;if(down&&!yWasDown)toggleMenu();yWasDown=down;}
function updateBall(dt){ballVelocity.y-=9.81*dt;ball.position.addScaledVector(ballVelocity,dt);if(ball.position.y<.22){ball.position.y=.22;ballVelocity.y=Math.abs(ballVelocity.y)*.48;ballVelocity.x*=.985;ballVelocity.z*=.985;if(Math.abs(ballVelocity.y)<.3)ballVelocity.y=0;}if(Math.abs(ball.position.x)>19){ball.position.x=Math.sign(ball.position.x)*19;ballVelocity.x*=-.5;}if(Math.abs(ball.position.z)>29){ball.position.z=Math.sign(ball.position.z)*29;ballVelocity.z*=-.5;}ballVelocity.x*=Math.pow(.985,dt*60);ballVelocity.z*=Math.pow(.985,dt*60);ballMark.position.x=ball.position.x;ballMark.position.z=ball.position.z;}
let last=performance.now();
function animate(now){const dt=Math.min((now-last)/1000,.04);last=now;pollGamepads();if(!menu.visible)updateBall(dt);
const targetX=THREE.MathUtils.clamp(ball.position.x*.72,-3.15,3.15);keeper.position.x=THREE.MathUtils.damp(keeper.position.x,targetX,4.2,dt);
if(ball.position.z<-15&&Math.abs(ball.position.x-keeper.position.x)<1.25&&ball.position.y<2.4&&ballVelocity.z<-.1){ballVelocity.z=Math.abs(ballVelocity.z)*.72;ballVelocity.x+=(ball.position.x-keeper.position.x)*1.2;keeperDive=.35;}
if(keeperDive>0){keeper.rotation.z=Math.sin(keeperDive/.35*Math.PI)*.5;keeperDive-=dt;}else keeper.rotation.z=THREE.MathUtils.damp(keeper.rotation.z,0,8,dt);
if(menu.visible){const cam=renderer.xr.isPresenting?renderer.xr.getCamera(camera):camera,p=new THREE.Vector3(),q=new THREE.Quaternion();cam.getWorldPosition(p);cam.getWorldQuaternion(q);menu.position.copy(p).add(new THREE.Vector3(0,0,-1.65).applyQuaternion(q));menu.quaternion.copy(q);}
renderer.render(scene,camera);}
renderer.setAnimationLoop(animate);
host.appendChild(VRButton.createButton(renderer));
status.textContent=navigator.xr?'WebXR ready — put on your headset and enter VR.':'Open this page in a compatible VR headset browser over HTTPS.';
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
renderer.xr.addEventListener('sessionstart',()=>status.textContent='VR session active — enjoy the pitch!');
