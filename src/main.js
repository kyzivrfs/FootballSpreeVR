import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { VRButton } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/webxr/VRButton.js';

const status = document.querySelector('#status');
const host = document.querySelector('#vr-button');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87b8d8);
scene.fog = new THREE.Fog(0x87b8d8, 35, 100);

const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 150);
camera.position.set(0, 1.65, 7);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
renderer.shadowMap.enabled = true;
renderer.domElement.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1';
document.body.appendChild(renderer.domElement);

const hemi = new THREE.HemisphereLight(0xffffff, 0x315b36, 2.1);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(-8, 15, 7); sun.castShadow = true; scene.add(sun);

function mat(color, roughness=0.85) { return new THREE.MeshStandardMaterial({color, roughness}); }
const grass = new THREE.Mesh(new THREE.PlaneGeometry(42, 62), mat(0x287b3b));
grass.rotation.x = -Math.PI/2; grass.receiveShadow = true; scene.add(grass);
const stripeMat = mat(0xe8f1e5);
function line(x1,z1,x2,z2) {
  const dx=x2-x1, dz=z2-z1, len=Math.hypot(dx,dz);
  const m=new THREE.Mesh(new THREE.BoxGeometry(len,0.025,0.07), stripeMat);
  m.position.set((x1+x2)/2,0.025,(z1+z2)/2); m.rotation.y=-Math.atan2(dz,dx); scene.add(m);
}
line(-18,-27,18,-27); line(-18,27,18,27); line(-18,-27,-18,27); line(18,-27,18,27);
line(-18,0,18,0);
const circle = new THREE.Mesh(new THREE.RingGeometry(5.95,6.05,64), stripeMat);
circle.rotation.x=-Math.PI/2; circle.position.y=.03; scene.add(circle);

function goal(z, facing) {
  const group = new THREE.Group(); group.position.z=z; scene.add(group);
  const postMat=mat(0xffffff);
  const postGeo=new THREE.CylinderGeometry(.09,.09,2.45,10);
  for (const x of [-3.7,3.7]) { const p=new THREE.Mesh(postGeo,postMat); p.position.set(x,1.22,0); group.add(p); }
  const bar=new THREE.Mesh(new THREE.BoxGeometry(7.5,.15,.15),postMat); bar.position.y=2.45; group.add(bar);
  const net=new THREE.Mesh(new THREE.PlaneGeometry(7.4,2.4),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.13,side:THREE.DoubleSide,wireframe:true}));
  net.position.set(0,1.2,facing*.45); group.add(net);
}
goal(-26,-1); goal(26,1);

for (const side of [-1,1]) {
  for (let row=0; row<5; row++) {
    const stand=new THREE.Mesh(new THREE.BoxGeometry(43,1.1,2.2),mat(row%2?0x183b75:0x214d8a));
    stand.position.set(0,1+row*.72,side*(31+row*1.4)); scene.add(stand);
  }
}
for (const side of [-1,1]) {
  for (let row=0; row<5; row++) {
    const stand=new THREE.Mesh(new THREE.BoxGeometry(2.2,1.1,62),mat(row%2?0x183b75:0x214d8a));
    stand.position.set(side*(22+row*1.4),1+row*.72,0); scene.add(stand);
  }
}

const ball = new THREE.Mesh(new THREE.SphereGeometry(.22,24,16),mat(0xffffff,.45));
ball.position.set(0,.23,1); ball.castShadow=true; scene.add(ball);
const ballVelocity=new THREE.Vector3();
const ballMark=new THREE.Mesh(new THREE.CircleGeometry(.23,24),new THREE.MeshBasicMaterial({color:0x111111,transparent:true,opacity:.15}));
ballMark.rotation.x=-Math.PI/2; ballMark.position.y=.025; scene.add(ballMark);

const keeper=new THREE.Group(); keeper.position.set(0,0,-24.5); scene.add(keeper);
const skin=mat(0xb98260), shirt=mat(0xffd329), shorts=mat(0x202a42), gloves=mat(0xffffff);
function capsule(parent, radius, length, material, x,y,z) {
  const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(radius,length,4,8),material);
  mesh.position.set(x,y,z); mesh.castShadow=true; parent.add(mesh); return mesh;
}
capsule(keeper,.28,.65,shirt,0,1.15,0);
const head=new THREE.Mesh(new THREE.SphereGeometry(.22,16,12),skin); head.position.y=1.9; keeper.add(head);
for (const x of [-.42,.42]) {
  capsule(keeper,.11,.55,shirt,x,1.25,0);
  const gloveMesh=new THREE.Mesh(new THREE.SphereGeometry(.16,12,10),gloves); gloveMesh.position.set(x*1.35,.9,0); keeper.add(gloveMesh);
  capsule(keeper,.12,.55,shorts,x*.55,.45,0);
}

const menuCanvas=document.createElement('canvas'); menuCanvas.width=1024; menuCanvas.height=768;
const ctx=menuCanvas.getContext('2d');
const menuTexture=new THREE.CanvasTexture(menuCanvas);
const menuMat=new THREE.MeshBasicMaterial({map:menuTexture,transparent:true,side:THREE.DoubleSide});
const menu=new THREE.Mesh(new THREE.PlaneGeometry(1.35,1.02),menuMat);
menu.visible=false; scene.add(menu);
let menuPage='main';
let menuItems=[];
function drawMenu() {
  ctx.clearRect(0,0,1024,768);
  ctx.fillStyle='rgba(5,18,31,.94)'; ctx.fillRect(0,0,1024,768);
  ctx.strokeStyle='#49e2a0'; ctx.lineWidth=8; ctx.strokeRect(10,10,1004,748);
  ctx.fillStyle='#fff'; ctx.font='bold 64px sans-serif'; ctx.fillText('FOOTBALL SPREE',55,95);
  ctx.fillStyle='#91f5c8'; ctx.font='30px sans-serif'; ctx.fillText(menuPage==='main'?'PAUSE MENU':menuPage.toUpperCase(),58,145);
  const options=menuPage==='main'?['Return to Game','Choose Map','Recalibrate','Change Boots','Settings','Credits']:
    menuPage==='maps'?['Training Ground','Academy Stadium','City Stadium','Indoor Futsal','Back']:
    menuPage==='boots'?['Black Boots','White Boots','Red Boots','Back']:
    menuPage==='settings'?['Comfort: Standard','Turn: Smooth','Back']:
    ['Football Spree WebXR prototype','Back'];
  menuItems=[];
  options.forEach((label,i)=>{
    const y=190+i*88;
    ctx.fillStyle='#143d3b'; ctx.fillRect(55,y,914,68);
    ctx.strokeStyle='#4ce5a1'; ctx.lineWidth=2; ctx.strokeRect(55,y,914,68);
    ctx.fillStyle='#fff'; ctx.font='bold 32px sans-serif'; ctx.fillText(label,82,y+46);
    menuItems.push({y0:y/768,y1:(y+68)/768,label});
  });
  menuTexture.needsUpdate=true;
}
drawMenu();

const controllers=[];
for(let i=0;i<2;i++){
  const controller=renderer.xr.getController(i); scene.add(controller);
  const ray=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,0,0),new THREE.Vector3(0,0,-5)]),new THREE.LineBasicMaterial({color:0x7dffd0}));
  controller.add(ray); controllers.push(controller);
  controller.addEventListener('selectstart',()=>handleSelect(controller));
}
function toggleMenu() {
  menu.visible=!menu.visible;
  if(menu.visible){ menuPage='main'; drawMenu(); }
}
function handleSelect(controller) {
  if(!menu.visible) return;
  const origin=new THREE.Vector3(); controller.getWorldPosition(origin);
  const direction=new THREE.Vector3(0,0,-1).applyQuaternion(controller.quaternion);
  const raycaster=new THREE.Raycaster(origin,direction,0,10);
  const hit=raycaster.intersectObject(menu)[0];
  if(!hit) return;
  const v=1-hit.uv.y;
  const item=menuItems.find(it=>v>=it.y0&&v<=it.y1);
  if(!item) return;
  const label=item.label;
  if(label==='Return to Game'){menu.visible=false;return;}
  if(label==='Choose Map'){menuPage='maps';drawMenu();return;}
  if(label==='Change Boots'){menuPage='boots';drawMenu();return;}
  if(label==='Settings'){menuPage='settings';drawMenu();return;}
  if(label==='Credits'){menuPage='credits';drawMenu();return;}
  if(label==='Back'){menuPage='main';drawMenu();return;}
  if(menuPage==='maps'){ changeMap(label); menuPage='main'; drawMenu(); }
  if(menuPage==='boots'){ menuPage='main'; drawMenu(); }
  if(label==='Recalibrate'){ camera.position.set(0,1.65,7); }
}
function changeMap(name) {
  scene.background=new THREE.Color(name==='Indoor Futsal'?0x39434c:name==='City Stadium'?0x9bb7cf:name==='Training Ground'?0x8bc6e6:0x87b8d8);
}

let yWasDown=false;
function pollGamepads() {
  const session=renderer.xr.getSession(); if(!session) return;
  const sources=[...session.inputSources];
  const left=sources.find(s=>s.handedness==='left'&&s.gamepad);
  if(!left) return;
  const buttons=left.gamepad.buttons;
  const down=!!buttons[5]?.pressed;
  if(down&&!yWasDown) toggleMenu();
  yWasDown=down;
}

let last=performance.now();
function animate(now) {
  const dt=Math.min((now-last)/1000,.04); last=now;
  pollGamepads();
  if(!menu.visible) {
    ballVelocity.y-=9.81*dt;
    ball.position.addScaledVector(ballVelocity,dt);
    if(ball.position.y<.22){ball.position.y=.22;ballVelocity.y=Math.abs(ballVelocity.y)*.55;ballVelocity.x*=.985;ballVelocity.z*=.985;if(Math.abs(ballVelocity.y)<.35)ballVelocity.y=0;}
    if(Math.abs(ball.position.x)>19) {ball.position.x=Math.sign(ball.position.x)*19;ballVelocity.x*=-.55;}
    if(Math.abs(ball.position.z)>29) {ball.position.z=Math.sign(ball.position.z)*29;ballVelocity.z*=-.55;}
    ballVelocity.x*=Math.pow(.985,dt*60); ballVelocity.z*=Math.pow(.985,dt*60);
    keeper.position.x=THREE.MathUtils.clamp(ball.position.x*.65,-3.1,3.1);
    ballMark.position.x=ball.position.x; ballMark.position.z=ball.position.z;
  }
  if(menu.visible) {
    const cam=renderer.xr.isPresenting?renderer.xr.getCamera(camera):camera;
    const p=new THREE.Vector3(); cam.getWorldPosition(p);
    const q=new THREE.Quaternion(); cam.getWorldQuaternion(q);
    menu.position.copy(p).add(new THREE.Vector3(0,0,-1.7).applyQuaternion(q));
    menu.quaternion.copy(q);
  }
  renderer.render(scene,camera);
}
renderer.setAnimationLoop(animate);

const vrButton=VRButton.createButton(renderer);
host.appendChild(vrButton);
if(navigator.xr) status.textContent='WebXR available. Enter VR to play.';
else status.textContent='WebXR is not available in this browser/device. Try a compatible headset browser over HTTPS.';

addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});
renderer.xr.addEventListener('sessionstart',()=>{status.textContent='VR session active.';});
