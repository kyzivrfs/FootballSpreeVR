import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { VRButton } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/webxr/VRButton.js';

const status=document.querySelector('#status'),host=document.querySelector('#vr-button');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x82b6d5);scene.fog=new THREE.Fog(0x82b6d5,48,130);
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.1,180);camera.position.set(0,1.65,7);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');renderer.shadowMap.enabled=true;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.domElement.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:-1';document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x315b36,2));const sun=new THREE.DirectionalLight(0xffffff,2.5);sun.position.set(-9,18,8);sun.castShadow=true;scene.add(sun);
const mat=(c,r=.82)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const pitch=new THREE.Mesh(new THREE.PlaneGeometry(42,62),mat(0x287b3b));pitch.rotation.x=-Math.PI/2;pitch.receiveShadow=true;scene.add(pitch);
const white=mat(0xf2f5e9);function line(x1,z1,x2,z2,w=.07){const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),m=new THREE.Mesh(new THREE.BoxGeometry(len,.025,w),white);m.position.set((x1+x2)/2,.025,(z1+z2)/2);m.rotation.y=-Math.atan2(dz,dx);scene.add(m);}
line(-18,-27,18,-27);line(-18,27,18,27);line(-18,-27,-18,27);line(18,-27,18,27);line(-18,0,18,0);const ring=new THREE.Mesh(new THREE.RingGeometry(5.95,6.05,64),white);ring.rotation.x=-Math.PI/2;ring.position.y=.03;scene.add(ring);
function makeGoal(z){const g=new THREE.Group();g.position.z=z;scene.add(g);const post=mat(0xffffff);for(const x of [-3.7,3.7]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,2.45,12),post);p.position.set(x,1.22,0);p.castShadow=true;g.add(p);}const bar=new THREE.Mesh(new THREE.BoxGeometry(7.5,.15,.15),post);bar.position.y=2.45;g.add(bar);const net=new THREE.Mesh(new THREE.PlaneGeometry(7.4,2.4),new THREE.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.12,side:THREE.DoubleSide}));net.position.set(0,1.2,-.4);g.add(net);return g;}makeGoal(-26);makeGoal(26);
for(const side of [-1,1])for(let row=0;row<6;row++){const s=new THREE.Mesh(new THREE.BoxGeometry(43,1.05,2.3),mat(row%2?0x173a72:0x24518e));s.position.set(0,1+row*.72,side*(31+row*1.35));scene.add(s);}
for(const side of [-1,1])for(let row=0;row<6;row++){const s=new THREE.Mesh(new THREE.BoxGeometry(2.3,1.05,62),mat(row%2?0x173a72:0x24518e));s.position.set(side*(22+row*1.35),1+row*.72,0);scene.add(s);}
const ballGroup=new THREE.Group();scene.add(ballGroup);const ball=new THREE.Mesh(new THREE.SphereGeometry(.22,32,24),mat(0xffffff,.32));ball.castShadow=true;ballGroup.add(ball);const ballVelocity=new THREE.Vector3(),ballSpin=new THREE.Vector3();
const ballMark=new THREE.Mesh(new THREE.CircleGeometry(.24,24),new THREE.MeshBasicMaterial({color:0x101010,transparent:true,opacity:.16}));ballMark.rotation.x=-Math.PI/2;ballMark.position.y=.025;scene.add(ballMark);
// Built-in footballer and goalkeeper models, with detailed kit and faces.
function addAvatarMesh(parent,geometry,material,x,y,z,rx=0,ry=0,rz=0){
  const mesh=new THREE.Mesh(geometry,material);
  mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);
  mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function avatarLimb(parent,a,b,radius,material){
  const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start);
  const length=delta.length();
  const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(radius,Math.max(.02,length-radius*2),7,14),material);
  mesh.position.copy(start).add(end).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
  mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function playerBadge(parent){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
  const g=canvas.getContext('2d');
  g.fillStyle='#10264a';g.strokeStyle='#f3ca55';g.lineWidth=12;
  g.beginPath();g.moveTo(128,14);g.lineTo(224,54);g.lineTo(210,174);g.lineTo(128,239);g.lineTo(46,174);g.lineTo(32,54);g.closePath();g.fill();g.stroke();
  g.fillStyle='#f3ca55';g.beginPath();g.moveTo(68,117);g.lineTo(82,69);g.lineTo(112,96);g.lineTo(128,53);g.lineTo(144,96);g.lineTo(174,69);g.lineTo(188,117);g.lineTo(169,137);g.lineTo(87,137);g.closePath();g.fill();
  g.fillStyle='#fff';g.font='bold 24px Arial';g.textAlign='center';g.fillText('FOOTBALL',128,168);g.fillText('SPREE',128,195);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const badge=new THREE.Mesh(new THREE.PlaneGeometry(.19,.205),new THREE.MeshBasicMaterial({map:texture,transparent:true,side:THREE.DoubleSide,depthWrite:false}));
  badge.position.set(.155,1.26,-.337);badge.rotation.y=Math.PI;parent.add(badge);
}
function makeAvatar(parent,keeper=false){
  const group=new THREE.Group();parent.add(group);
  const skin=mat(0xb98260,.68),skinShadow=mat(0x86583e),shirt=mat(keeper?0xf1c62e:0x0879cf,.72);
  const shirtLight=mat(keeper?0xffe36b:0x35b9f5,.66),shorts=mat(keeper?0x202c40:0x172b49,.78);
  const trim=mat(keeper?0x202c40:0xf3cc58,.6),sock=mat(keeper?0xf2f1e9:0xeaf1fa,.8);
  const bootMat=mat(0x151923,.52),soleMat=mat(0x292e38,.8),hair=mat(0x241d1a,.95);
  const glove=mat(keeper?0xf5f4e9:0x282c35,.7),eyeWhite=mat(0xffffff,.4),eyeDark=mat(0x22202a,.45);
  // Tailored shirt body with a shaped waist, chest and shoulders.
  const torsoProfile=[
    new THREE.Vector2(.23,0),new THREE.Vector2(.275,.035),new THREE.Vector2(.30,.16),
    new THREE.Vector2(.325,.39),new THREE.Vector2(.35,.54),new THREE.Vector2(.29,.66),
    new THREE.Vector2(.16,.70),new THREE.Vector2(0,.70)
  ];
  const torso=new THREE.Mesh(new THREE.LatheGeometry(torsoProfile,32),shirt);
  torso.position.y=.79;torso.castShadow=true;torso.receiveShadow=true;group.add(torso);
  // Collar and shoulder piping.
  addAvatarMesh(group,new THREE.TorusGeometry(.115,.025,8,28),trim,0,1.485,0,Math.PI/2,0,0);
  for(const side of [-1,1]){
    addAvatarMesh(group,new THREE.BoxGeometry(.055,.47,.025),trim,side*.285,1.18,-.176,0,0,side*-.04);
    addAvatarMesh(group,new THREE.SphereGeometry(.13,16,12),shirtLight,side*.31,1.40,0);
  }
  // Head, hairline, ears and a readable face facing the goal (-Z).
  addAvatarMesh(group,new THREE.CylinderGeometry(.075,.085,.13,16),skin,0,1.51,0);
  addAvatarMesh(group,new THREE.SphereGeometry(.215,28,22),skin,0,1.77,0);
  addAvatarMesh(group,new THREE.SphereGeometry(.224,28,18,0,Math.PI*2,0,Math.PI*.52),hair,0,1.825,.012);
  for(const side of [-1,1]){
    addAvatarMesh(group,new THREE.SphereGeometry(.042,12,10),skin,side*.211,1.77,0);
    addAvatarMesh(group,new THREE.SphereGeometry(.027,12,10),eyeWhite,side*.077,1.79,-.194);
    addAvatarMesh(group,new THREE.SphereGeometry(.013,10,8),eyeDark,side*.077,1.79,-.218);
    addAvatarMesh(group,new THREE.BoxGeometry(.07,.014,.018),hair,side*.077,1.835,-.196,0,0,side*-.08);
  }
  addAvatarMesh(group,new THREE.SphereGeometry(.033,12,10),skin,0,1.735,-.216);
  addAvatarMesh(group,new THREE.BoxGeometry(.075,.012,.014),skinShadow,0,1.68,-.207);
  // Shorts, shaped legs, socks and boots.
  addAvatarMesh(group,new THREE.CylinderGeometry(.27,.255,.24,24),shorts,0,.72,0);
  addAvatarMesh(group,new THREE.TorusGeometry(.255,.018,8,28),trim,0,.835,0,0,0,0);
  for(const side of [-1,1]){
    const hip=side*.155,knee=side*.17,ankle=side*.185;
    avatarLimb(group,[hip,.65,0],[knee,.36,-.005],.105,shorts);
    avatarLimb(group,[knee,.36,-.005],[ankle,.135,-.015],.082,sock);
    addAvatarMesh(group,new THREE.TorusGeometry(.083,.012,6,18),trim,ankle,.32,-.005,Math.PI/2,0,0);
    if(keeper){
      addAvatarMesh(group,new THREE.BoxGeometry(.205,.105,.34),bootMat,ankle,.085,-.075);
      addAvatarMesh(group,new THREE.BoxGeometry(.208,.025,.34),soleMat,ankle,.037,-.075);
    }
  }
  // Separate upper arms and forearms give the kit a natural silhouette.
  for(const side of [-1,1]){
    avatarLimb(group,[side*.31,1.39,0],[side*.405,1.12,-.01],.092,shirt);
    avatarLimb(group,[side*.405,1.12,-.01],[side*.435,.91,-.035],.075,skin);
    addAvatarMesh(group,new THREE.SphereGeometry(.079,14,12),skin,side*.435,.91,-.035);
    if(keeper){
      addAvatarMesh(group,new THREE.BoxGeometry(.19,.20,.105),glove,side*.445,.82,-.07);
      for(let finger=0;finger<4;finger++){
        addAvatarMesh(group,new THREE.CapsuleGeometry(.022,.105,4,8),glove,side*.445+(finger-1.5)*.043,.69,-.072);
      }
      addAvatarMesh(group,new THREE.CylinderGeometry(.085,.09,.075,16),trim,side*.445,.94,-.035);
    } else {
      addAvatarMesh(group,new THREE.SphereGeometry(.075,14,12),skin,side*.435,.85,-.035);
      addAvatarMesh(group,new THREE.CylinderGeometry(.095,.09,.06,16),shirtLight,side*.405,1.13,-.01);
    }
  }
  if(keeper){
    const numberCanvas=document.createElement('canvas');numberCanvas.width=128;numberCanvas.height=128;
    const n=numberCanvas.getContext('2d');n.fillStyle='#17263c';n.font='bold 100px Arial';n.textAlign='center';n.textBaseline='middle';n.fillText('1',64,65);
    const numberTexture=new THREE.CanvasTexture(numberCanvas);
    const number=new THREE.Mesh(new THREE.PlaneGeometry(.19,.23),new THREE.MeshBasicMaterial({map:numberTexture,transparent:true,side:THREE.DoubleSide}));
    number.position.set(0,1.20,-.333);number.rotation.y=Math.PI;group.add(number);
    // Contrasting side panels and keeper badge.
    addAvatarMesh(group,new THREE.BoxGeometry(.035,.52,.025),trim,-.30,1.16,-.16);
    addAvatarMesh(group,new THREE.BoxGeometry(.035,.52,.025),trim,.30,1.16,-.16);
  } else {
    playerBadge(group);
  }
  return group;
}
function loadAvatar(_path,parent,keeper=false){return makeAvatar(parent,keeper);}
const player=new THREE.Group();player.position.set(0,0,4.8);scene.add(player);
const avatar=loadAvatar('./assets/Football-Spree-mannequin-v2.glb',player,false);
const keeper=new THREE.Group();keeper.position.set(0,0,-24.5);scene.add(keeper);
loadAvatar('./assets/Football-Spree-AI-mannequin.glb',keeper,true);
let keeperDive=0,bootStyle=0,shotPower=1,spinAssist=true,comfortVignette=true,keeperSkill=1,turnMode=0;
const bootColors=[0x171717,0xf4f4f4,0xe32636,0x25b9ff,0xf2d12c];
const boots=new THREE.Group();avatar.add(boots);for(const x of [-.185,.185]){const b=new THREE.Mesh(new THREE.BoxGeometry(.205,.12,.36),mat(bootColors[bootStyle],.48));b.position.set(x,.085,-.075);b.castShadow=true;boots.add(b);const sole=new THREE.Mesh(new THREE.BoxGeometry(.21,.025,.365),mat(0x292e38,.8));sole.position.set(x,.025,-.075);boots.add(sole);}
function setBoots(i){bootStyle=i%bootColors.length;boots.children.forEach((b,index)=>{if(index%2===0)b.material.color.setHex(bootColors[bootStyle]);});}
const menuCanvas=document.createElement('canvas');menuCanvas.width=1024;menuCanvas.height=768;const ctx=menuCanvas.getContext('2d'),menuTexture=new THREE.CanvasTexture(menuCanvas);
const menu=new THREE.Mesh(new THREE.PlaneGeometry(1.35,1.02),new THREE.MeshBasicMaterial({map:menuTexture,transparent:true,side:THREE.DoubleSide}));menu.visible=false;scene.add(menu);
let menuPage='main',menuItems=[];
function drawMenu(){ctx.clearRect(0,0,1024,768);ctx.fillStyle='rgba(5,18,31,.97)';ctx.fillRect(0,0,1024,768);ctx.strokeStyle='#49e2a0';ctx.lineWidth=8;ctx.strokeRect(10,10,1004,748);ctx.fillStyle='#fff';ctx.font='bold 64px sans-serif';ctx.fillText('FOOTBALL SPREE',55,95);ctx.fillStyle='#91f5c8';ctx.font='30px sans-serif';ctx.fillText(menuPage==='main'?'PAUSE MENU':menuPage.toUpperCase(),58,145);
let options=menuPage==='main'?['Return to Game','Choose Map','Recalibrate','Change Boots','Settings','Credits']:menuPage==='maps'?['Training Ground','Academy Stadium','City Stadium','Indoor Futsal','Back']:menuPage==='boots'?['Black Boots','White Boots','Red Boots','Blue Boots','Gold Boots','Back']:menuPage==='settings'?['Shot Power: '+shotPower.toFixed(1)+'x','Spin Assist: '+(spinAssist?'ON':'OFF'),'Keeper Skill: '+['Easy','Normal','Hard'][keeperSkill],'Comfort Vignette: '+(comfortVignette?'ON':'OFF'),'Back']:['Football Spree','WebXR VR prototype','No body tracking mode','Back'];
menuItems=[];options.forEach((label,i)=>{const y=175+i*82;ctx.fillStyle='#143d3b';ctx.fillRect(55,y,914,65);ctx.strokeStyle='#4ce5a1';ctx.lineWidth=2;ctx.strokeRect(55,y,914,65);ctx.fillStyle='#fff';ctx.font='bold 30px sans-serif';ctx.fillText(label,82,y+44);menuItems.push({y0:y/768,y1:(y+65)/768,label});});if(menuPage==='main'){ctx.fillStyle='#91f5c8';ctx.font='24px sans-serif';ctx.fillText('LEFT STICK: MOVE     RIGHT STICK: TURN     LEFT STICK CLICK: RUN',55,722);}menuTexture.needsUpdate=true;}drawMenu();
function changeMap(name){const colors={'Training Ground':0x91c9df,'Academy Stadium':0x82b6d5,'City Stadium':0x9daebd,'Indoor Futsal':0x3c444c};scene.background.setHex(colors[name]??0x82b6d5);pitch.material.color.set(name==='Indoor Futsal'?0x3d4645:name==='Training Ground'?0x3b9145:0x287b3b);scene.fog.color.copy(scene.background);}
function toggleMenu(){menu.visible=!menu.visible;if(menu.visible){menuPage='main';drawMenu();}}
async function recalibrate(){const session=renderer.xr.getSession();if(session){try{const base=await session.requestReferenceSpace('local-floor');await new Promise(resolve=>session.requestAnimationFrame((time,frame)=>{const pose=frame.getViewerPose(base);if(pose){const p=pose.transform.position,q=pose.transform.orientation;const yaw=new THREE.Euler().setFromQuaternion(new THREE.Quaternion(q.x,q.y,q.z,q.w),'YXZ').y;const inverseYaw=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-yaw);const offsetRotation={x:inverseYaw.x,y:inverseYaw.y,z:inverseYaw.z,w:inverseYaw.w};const offset=base.getOffsetReferenceSpace(new XRRigidTransform({x:-p.x,y:0,z:-p.z},offsetRotation));renderer.xr.setReferenceSpace(offset);activeReferenceSpace=offset;}resolve();}));}catch(e){console.warn('Headset recenter unavailable',e);}}ball.position.set(0,.23,1);ballVelocity.set(0,0,0);ballSpin.set(0,0,0);status.textContent='Recalibrated — forward direction and floor origin reset.';}
let activeReferenceSpace=null,turnCooldown=0;
function readThumbstick(gamepad){
  if(!gamepad)return {x:0,y:0};
  const axes=gamepad.axes??[];
  const useStandard=gamepad.mapping==='xr-standard'&&axes.length>=4;
  const x=useStandard?axes[2]:(axes.length>=2?axes[0]:0);
  const y=useStandard?axes[3]:(axes.length>=2?axes[1]:0);
  const deadzone=.16;
  const shape=v=>Math.abs(v)<deadzone?0:Math.sign(v)*(Math.abs(v)-deadzone)/(1-deadzone);
  return {x:shape(x),y:shape(y)};
}
function pollLocomotion(session,dt){
  const left=[...session.inputSources].find(source=>source.handedness==='left'&&source.gamepad);
  const right=[...session.inputSources].find(source=>source.handedness==='right'&&source.gamepad);
  const move=readThumbstick(left?.gamepad),turn=readThumbstick(right?.gamepad);
  let space=renderer.xr.getReferenceSpace()||activeReferenceSpace;
  if(!space)return;
  // Right stick: 30-degree snap turns, centred on the headset so the player does not orbit the pitch.
  if(turnCooldown>0)turnCooldown-=dt;
  if(Math.abs(turn.x)>.72&&turnCooldown<=0){
    const view=renderer.xr.getCamera(camera),viewerPosition=new THREE.Vector3();
    view.getWorldPosition(viewerPosition);
    const angle=Math.sign(turn.x)*Math.PI/6;
    const rotation=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),angle);
    const rotatedViewer=viewerPosition.clone().applyQuaternion(rotation);
    const origin=viewerPosition.clone().sub(rotatedViewer);
    space=space.getOffsetReferenceSpace(new XRRigidTransform(
      {x:origin.x,y:origin.y,z:origin.z},
      {x:rotation.x,y:rotation.y,z:rotation.z,w:rotation.w}
    ));
    renderer.xr.setReferenceSpace(space);activeReferenceSpace=space;turnCooldown=.24;
  }
  // Left stick: smooth head-relative walking. Press the left stick for a faster run.
  const inputLength=Math.hypot(move.x,move.y);
  if(inputLength>.001&&!menu.visible){
    const view=renderer.xr.getCamera(camera),q=new THREE.Quaternion();
    view.getWorldQuaternion(q);
    const forward=new THREE.Vector3(0,0,-1).applyQuaternion(q);forward.y=0;forward.normalize();
    const rightVector=new THREE.Vector3(1,0,0).applyQuaternion(q);rightVector.y=0;rightVector.normalize();
    const direction=rightVector.multiplyScalar(move.x).addScaledVector(forward,-move.y);
    if(direction.lengthSq()>1)direction.normalize();
    const sprint=!!left?.gamepad?.buttons?.[3]?.pressed;
    const speed=sprint?5.0:2.8;
    const delta=direction.multiplyScalar(speed*dt);
    space=(renderer.xr.getReferenceSpace()||space).getOffsetReferenceSpace(
      new XRRigidTransform({x:-delta.x,y:0,z:-delta.z})
    );
    renderer.xr.setReferenceSpace(space);activeReferenceSpace=space;
  }
}
const controllers=[],controllerHistory=new Map();
for(let i=0;i<2;i++){const c=renderer.xr.getController(i);scene.add(c);const ray=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(0,0,-5)]),new THREE.LineBasicMaterial({color:0x7dffd0}));c.add(ray);controllers.push(c);controllerHistory.set(c,{pos:new THREE.Vector3(),time:0,velocity:new THREE.Vector3()});c.addEventListener('selectstart',()=>{if(menu.visible){selectMenu(c);return;}kickFromController(c);});}
function selectMenu(c){const o=new THREE.Vector3();c.getWorldPosition(o);const d=new THREE.Vector3(0,0,-1).applyQuaternion(c.quaternion);const hit=new THREE.Raycaster(o,d,0,10).intersectObject(menu)[0];if(!hit)return;const v=1-hit.uv.y,item=menuItems.find(x=>v>=x.y0&&v<=x.y1);if(!item)return;const label=item.label;if(label==='Return to Game'){menu.visible=false;return;}if(label==='Choose Map'){menuPage='maps';drawMenu();return;}if(label==='Change Boots'){menuPage='boots';drawMenu();return;}if(label==='Settings'){menuPage='settings';drawMenu();return;}if(label==='Credits'){menuPage='credits';drawMenu();return;}if(label==='Back'){menuPage='main';drawMenu();return;}if(label==='Recalibrate'){recalibrate();menu.visible=false;return;}if(menuPage==='maps'){changeMap(label);menuPage='main';drawMenu();return;}if(menuPage==='boots'){setBoots(['Black Boots','White Boots','Red Boots','Blue Boots','Gold Boots'].indexOf(label));menuPage='main';drawMenu();return;}if(menuPage==='settings'){if(label.startsWith('Shot Power'))shotPower=shotPower>=2.5?0.5:Math.round((shotPower+.5)*10)/10;if(label.startsWith('Spin Assist'))spinAssist=!spinAssist;if(label.startsWith('Keeper Skill'))keeperSkill=(keeperSkill+1)%3;if(label.startsWith('Comfort Vignette'))comfortVignette=!comfortVignette;drawMenu();}}
function kickFromController(c){const p=new THREE.Vector3();c.getWorldPosition(p);const delta=ball.position.clone().sub(p);if(delta.length()<1.45){const hist=controllerHistory.get(c),direction=new THREE.Vector3(0,0,-1).applyQuaternion(c.quaternion);const swing=hist?.velocity??new THREE.Vector3();const speed=THREE.MathUtils.clamp(swing.length(),2,14);const power=(5.5+speed*.72)*shotPower;const aim=direction.clone().lerp(delta.clone().normalize(),.28).normalize();ballVelocity.addScaledVector(aim,power);ballVelocity.y=Math.max(ballVelocity.y,2.0+speed*.15);if(spinAssist){ballSpin.add(new THREE.Vector3(-aim.z,0,aim.x).multiplyScalar(speed*.9));}ballVelocity.clampLength(0,28);}}
let yWasDown=false;
function pollGamepads(dt){const s=renderer.xr.getSession();if(!s)return;const left=[...s.inputSources].find(x=>x.handedness==='left'&&x.gamepad);if(left){const down=!!left.gamepad.buttons[5]?.pressed;if(down&&!yWasDown)toggleMenu();yWasDown=down;}pollLocomotion(s,dt);for(const c of controllers){const h=controllerHistory.get(c),p=new THREE.Vector3();c.getWorldPosition(p);if(h.time>0&&dt>0)h.velocity.copy(p).sub(h.pos).divideScalar(dt).clampLength(0,16);h.pos.copy(p);h.time=performance.now();}}
function updateBall(dt){ballVelocity.y-=9.81*dt;ball.position.addScaledVector(ballVelocity,dt);ball.rotation.x+=ballSpin.x*dt;ball.rotation.y+=ballSpin.y*dt;ball.rotation.z+=ballSpin.z*dt;if(ball.position.y<.22){ball.position.y=.22;if(ballVelocity.y<-.4)ballVelocity.y=-ballVelocity.y*.52;else ballVelocity.y=0;ballVelocity.x*=.985;ballVelocity.z*=.985;ballSpin.multiplyScalar(.94);}if(Math.abs(ball.position.x)>19){ball.position.x=Math.sign(ball.position.x)*19;ballVelocity.x*=-.58;ballSpin.z*=-.65;}if(Math.abs(ball.position.z)>29){ball.position.z=Math.sign(ball.position.z)*29;ballVelocity.z*=-.58;ballSpin.x*=-.65;}const friction=Math.pow(.992,dt*60);ballVelocity.x*=friction;ballVelocity.z*=friction;if(spinAssist){ballVelocity.x+=ballSpin.y*dt*.012;ballVelocity.z-=ballSpin.x*dt*.012;}ballSpin.multiplyScalar(Math.pow(.986,dt*60));ballMark.position.x=ball.position.x;ballMark.position.z=ball.position.z;ballVelocity.clampLength(0,32);}
let last=performance.now();
function animate(now){const dt=Math.min((now-last)/1000,.04);last=now;pollGamepads(dt);if(!menu.visible)updateBall(dt);const targetX=THREE.MathUtils.clamp(ball.position.x*.72,-3.15,3.15);keeper.position.x=THREE.MathUtils.damp(keeper.position.x,targetX,2.8+keeperSkill*1.7,dt);if(ball.position.z<-15&&Math.abs(ball.position.x-keeper.position.x)<1.25&&ball.position.y<2.4&&ballVelocity.z<-.1){ballVelocity.z=Math.abs(ballVelocity.z)*(.55+keeperSkill*.12);ballVelocity.x+=(ball.position.x-keeper.position.x)*(.7+keeperSkill*.35);keeperDive=.35;}if(keeperDive>0){keeper.rotation.z=Math.sin(keeperDive/.35*Math.PI)*.5;keeperDive-=dt;}else keeper.rotation.z=THREE.MathUtils.damp(keeper.rotation.z,0,8,dt);if(menu.visible){const cam=renderer.xr.isPresenting?renderer.xr.getCamera(camera):camera,p=new THREE.Vector3(),q=new THREE.Quaternion();cam.getWorldPosition(p);cam.getWorldQuaternion(q);menu.position.copy(p).add(new THREE.Vector3(0,0,-1.65).applyQuaternion(q));menu.quaternion.copy(q);}renderer.render(scene,camera);}
renderer.setAnimationLoop(animate);host.appendChild(VRButton.createButton(renderer));status.textContent=navigator.xr?'WebXR ready — put on your headset and enter VR.':'Open this page in a compatible VR headset browser over HTTPS.';
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});renderer.xr.addEventListener('sessionstart',()=>{activeReferenceSpace=renderer.xr.getReferenceSpace();status.textContent='VR active — left stick moves, right stick turns, click left stick to run, Y opens menu.';});
