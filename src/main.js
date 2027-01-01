import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
// VR entry is created below with a guarded WebXR session request.
import {createEmbeddedModel} from './models.js';
import {loadPlayerProfile,savePlayerProfile,sanitisePlayerName,getPlayerRating,getPlayerAccuracy} from './player-profile.js';
import {createGameAudio} from './game-audio.js';
const gameAudio=createGameAudio();
// Central SI-unit tuning for the VR football simulation.
const FOOTBALL_PHYSICS={fixedStep:1/120,gravity:9.81,ballMass:.43,ballRadius:.11,ballRestitution:.65,closeControlSpeed:3,closeControlRestitution:.3,footMovementScale:1.5,footSmoothing:90,maxFootReach:.92,hipHeight:.86,hipHalfWidth:.17,footRadius:.065,footImpulseRestitution:.6,footFriction:.4,tangentialImpulseLimit:.6,spinDecay:.45,airDensity:1.2,dragCoefficient:.25,magnusCoefficientMax:.3,rollingResistance:.38,groundFriction:.72,postRadius:.085,debugCapsules:false,maxBallSpeed:40};


const status=document.querySelector('#status'),host=document.querySelector('#vr-button');
status.textContent='Starting 3D engine…';
const scene=new THREE.Scene();scene.background=new THREE.Color(0x82b6d5);scene.fog=new THREE.Fog(0x82b6d5,48,130);
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.1,180);camera.position.set(0,1.65,7);
status.textContent='Creating stadium graphics…';
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');renderer.shadowMap.enabled=true;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.domElement.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:1';document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x315b36,2));const sun=new THREE.DirectionalLight(0xffffff,2.5);sun.position.set(-9,18,8);sun.castShadow=true;scene.add(sun);
const mat=(c,r=.82)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
status.textContent='Building the pitch…';
function makeGrassTexture(){
  const c=document.createElement('canvas');c.width=1024;c.height=1024;
  const g=c.getContext('2d');
  // Dense natural turf base: layered greens, fine blade strokes and restrained
  // frost flecks preserve the winter look without turning the pitch white.
  g.fillStyle='#285d35';g.fillRect(0,0,1024,1024);
  for(let i=0;i<24000;i++){
    const x=Math.random()*1024,y=Math.random()*1024;
    const shade=Math.random();
    g.fillStyle=shade<.34?'rgba(10,38,22,.20)':shade<.68?'rgba(95,143,65,.22)':'rgba(166,190,105,.13)';
    g.fillRect(x,y,1+Math.random()*3,2+Math.random()*8);
  }
  for(let y=0;y<1024;y+=4){
    g.fillStyle=(Math.sin(y*.031)+Math.sin(y*.009)*.5)>0?'rgba(255,255,255,.025)':'rgba(0,0,0,.035)';
    g.fillRect(0,y,1024,1);
  }
  // Fine frost grains and occasional tiny scuffs, never large white islands.
  for(let i=0;i<4200;i++){
    const x=Math.random()*1024,y=Math.random()*1024,r=.25+Math.random()*.8;
    g.fillStyle=Math.random()>.38?'rgba(235,246,239,.30)':'rgba(183,211,197,.14)';
    g.beginPath();g.ellipse(x,y,r,r*.55,-.18,0,Math.PI*2);g.fill();
  }
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,4);
  t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t;
}
function makeSoccerBallTexture(){
  const c=document.createElement('canvas');c.width=1024;c.height=512;
  const g=c.getContext('2d');g.fillStyle='#f7f7ef';g.fillRect(0,0,c.width,c.height);
  const poly=(cx,cy,r,n,rotation,fill)=>{
    g.beginPath();for(let i=0;i<n;i++){const a=rotation+i*Math.PI*2/n,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*(.82+Math.random()*.015);i?g.lineTo(x,y):g.moveTo(x,y);}
    g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle='#30343a';g.lineWidth=5;g.stroke();
  };
  for(let row=0;row<4;row++)for(let col=0;col<7;col++){
    if((row+col)%2===0)poly(col*158+38+(row%2)*65,row*145+50,38,5,-Math.PI/2,'#111820');
  }
  // Add panel seams and a slightly pebbled surface.
  g.globalAlpha=.18;g.strokeStyle='#777';g.lineWidth=1;
  for(let i=0;i<2600;i++){const x=Math.random()*1024,y=Math.random()*512;g.beginPath();g.arc(x,y,Math.random()*1.7,0,Math.PI*2);g.stroke();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t;
}
const grassTexture=makeGrassTexture(),ballTexture=makeSoccerBallTexture();
const pitch=new THREE.Mesh(new THREE.PlaneGeometry(42,62),new THREE.MeshStandardMaterial({map:grassTexture,roughness:.98}));pitch.rotation.x=-Math.PI/2;pitch.receiveShadow=true;scene.add(pitch);
const white=mat(0xf2f5e9);function line(x1,z1,x2,z2,w=.07){const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),m=new THREE.Mesh(new THREE.BoxGeometry(len,.025,w),white);m.position.set((x1+x2)/2,.025,(z1+z2)/2);m.rotation.y=-Math.atan2(dz,dx);scene.add(m);}
line(-18,-27,18,-27);line(-18,27,18,27);line(-18,-27,-18,27);line(18,-27,18,27);line(-18,0,18,0);const ring=new THREE.Mesh(new THREE.RingGeometry(5.95,6.05,64),white);ring.rotation.x=-Math.PI/2;ring.position.y=.03;scene.add(ring);
function makeGoal(z){
  const g=new THREE.Group();g.position.z=z;scene.add(g);const post=mat(0xffffff);
  for(const x of [-3.7,3.7]){
    const p=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,2.45,16),post);
    p.position.set(x,1.22,0);p.castShadow=true;g.add(p);
  }
  const bar=new THREE.Mesh(new THREE.BoxGeometry(7.5,.15,.15),post);bar.position.y=2.45;g.add(bar);
  // Proper three-dimensional goal net: rear panel, roof and both side panels.
  // Net vertices are local to the goal group: the rear panel sits 0.86m
  // behind the goal line rather than being offset by the world-space goal Z.
  const backZ=z<0?-.86:.86,netPositions=[];
  const segment=(ax,ay,az,bx,by,bz)=>{netPositions.push(ax,ay,az,bx,by,bz);};
  const divisionsX=30,divisionsY=10,divisionsZ=4;
  for(let i=0;i<=divisionsX;i++){
    const x=-3.7+7.4*i/divisionsX;
    segment(x,0,backZ,x,2.4,backZ);
    segment(x,2.4,0,x,2.4,backZ);
  }
  for(let i=0;i<=divisionsY;i++){
    const y=2.4*i/divisionsY;
    segment(-3.7,y,backZ,3.7,y,backZ);
    segment(-3.7,y,0,-3.7,y,backZ);
    segment(3.7,y,0,3.7,y,backZ);
  }
  for(let i=0;i<=divisionsZ;i++){
    const depth=backZ*i/divisionsZ;
    segment(-3.7,2.4,depth,3.7,2.4,depth);
    segment(-3.7,0,depth,-3.7,2.4,depth);
    segment(3.7,0,depth,3.7,2.4,depth);
  }
  const netGeometry=new THREE.BufferGeometry();
  netGeometry.setAttribute('position',new THREE.Float32BufferAttribute(netPositions,3));
  const net=new THREE.LineSegments(netGeometry,new THREE.LineBasicMaterial({color:0xf4f8ff,transparent:true,opacity:.62,depthWrite:false}));
  net.renderOrder=2;g.add(net);
  net.userData.basePositions=new Float32Array(netPositions);
  net.userData.backZ=backZ;
  g.userData.net=net;
  g.userData.netImpact={x:0,y:1.1,strength:0,age:10,frequency:17};
  for(const x of [-3.12,3.12])for(const y of [.38,2.02]){
    const face=z<0?0:Math.PI,targetZ=z<0?.025:-.025;
    const redDisk=new THREE.Mesh(new THREE.CircleGeometry(.25,32),mat(0xe52a35,.48));
    redDisk.position.set(x,y,targetZ);redDisk.rotation.y=face;g.add(redDisk);
    const whiteRing=new THREE.Mesh(new THREE.RingGeometry(.16,.21,32),mat(0xffffff,.5));
    whiteRing.position.set(x,y,targetZ+(z<0?.004:-.004));whiteRing.rotation.y=face;g.add(whiteRing);
    const blueCore=new THREE.Mesh(new THREE.CircleGeometry(.075,24),mat(0x164fbd,.45));
    blueCore.position.set(x,y,targetZ+(z<0?.008:-.008));blueCore.rotation.y=face;g.add(blueCore);
  }
  return g;
}
const goalNets=[makeGoal(-26),makeGoal(26)];
function hitGoalNet(goal,x,y,speed){
  const state=goal.userData.netImpact;
  state.x=THREE.MathUtils.clamp(x,-3.5,3.5);
  state.y=THREE.MathUtils.clamp(y,.12,2.3);
  state.strength=THREE.MathUtils.clamp(speed/17,.12,1.65);
  state.age=0;
  state.frequency=12+Math.min(12,speed*.8);
}
function updateGoalNets(dt){
  for(const goal of goalNets){
    const net=goal.userData.net;
    const state=goal.userData.netImpact;
    if(!net||state.age>2.4)continue;
    state.age+=dt;
    const decay=Math.exp(-2.15*state.age);
    const positions=net.geometry.attributes.position;
    const base=net.userData.basePositions;
    const backZ=net.userData.backZ;
    const depthSign=Math.sign(backZ);
    for(let i=0;i<positions.count;i++){
      const x=base[i*3],y=base[i*3+1],z=base[i*3+2];
      const depth=THREE.MathUtils.clamp(Math.abs(z/backZ),0,1);
      const dx=x-state.x,dy=y-state.y;
      const radiusSq=dx*dx+dy*dy;
      const influence=Math.exp(-radiusSq/1.35)*depth;
      const wave=Math.sin(state.age*state.frequency-Math.sqrt(radiusSq)*4.2);
      const sag=state.strength*.30*influence*decay*wave;
      positions.setXYZ(i,x,y,z+depthSign*sag);
    }
    positions.needsUpdate=true;
    net.geometry.computeBoundingSphere();
  }
}
// Large multi-tier stadium seating made from instanced seats rather than solid coloured walls.
function buildStadiumSeats(){
  const seatGeo=new THREE.BoxGeometry(.37,.34,.28);
  const seatMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.82});
  const total=2*(18*108)+2*(15*72);
  const seats=new THREE.InstancedMesh(seatGeo,seatMat,total);seats.castShadow=true;seats.receiveShadow=true;
  const dummy=new THREE.Object3D(),palette=[0x0750bd,0x0861d2,0x0a3d91,0x1477e6,0x06347a];
  let index=0;
  function put(x,y,z,rotation){
    dummy.position.set(x,y,z);dummy.rotation.set(0,rotation,0);dummy.updateMatrix();seats.setMatrixAt(index,dummy.matrix);
    seats.setColorAt(index,new THREE.Color(palette[Math.floor(Math.random()*palette.length)]));index++;
  }
  for(const side of [-1,1]){
    for(let row=0;row<18;row++)for(let col=0;col<108;col++){
      put(-26+col*.49,.68+row*.36,side*(33+row*.56),0);
    }
    for(let row=0;row<15;row++)for(let col=0;col<72;col++){
      put(side*(24+row*.55),.72+row*.37,-31+col*.88,side>0?-Math.PI/2:Math.PI/2);
    }
  }
  seats.instanceMatrix.needsUpdate=true;if(seats.instanceColor)seats.instanceColor.needsUpdate=true;scene.add(seats);
}
buildStadiumSeats();

// Instanced animated supporters. Each fan has a torso, head and two waving
// arms; transforms are updated as a single compact crowd animation each frame.
const fanCrowd=[];
function buildAnimatedFans(){
  const count=300;
  const bodyGeo=new THREE.CapsuleGeometry(.115,.30,3,6);
  const headGeo=new THREE.SphereGeometry(.105,8,6);
  const armGeo=new THREE.CylinderGeometry(.035,.045,.31,6);
  const body=new THREE.InstancedMesh(bodyGeo,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95}),count);
  const head=new THREE.InstancedMesh(headGeo,mat(0xc98e69),count);
  const leftArm=new THREE.InstancedMesh(armGeo,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9}),count);
  const rightArm=new THREE.InstancedMesh(armGeo,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9}),count);
  body.frustumCulled=false;head.frustumCulled=false;leftArm.frustumCulled=false;rightArm.frustumCulled=false;
  const palette=[0x0875c9,0xe8edf2,0xe5b323,0xc52c42,0x172b43,0x2e8b57];
  const dummy=new THREE.Object3D();
  for(let i=0;i<count;i++){
    let x,y,z,rotation;
    if(i<216){
      const side=i%2===0?-1:1,row=Math.floor(i/18)%12,col=Math.floor(i/2)%9;
      x=-22+col*5.45+(Math.random()-.5)*.7;
      y=1.42+row*.36;
      z=side*(33.8+row*.56);
      rotation=side<0?0:Math.PI;
    }else{
      const k=i-216,side=k%2===0?-1:1,row=Math.floor(k/2)%12;
      x=side*(24.7+row*.55);
      y=1.45+(row%8)*.36;
      z=-25+((Math.floor(k/24)*12)+(k%12))*4.1;
      rotation=side>0?-Math.PI/2:Math.PI/2;
    }
    const colour=palette[Math.floor(Math.random()*palette.length)];
    dummy.position.set(x,y,z);dummy.rotation.set(0,rotation,0);dummy.updateMatrix();body.setMatrixAt(i,dummy.matrix);body.setColorAt(i,new THREE.Color(colour));
    dummy.position.set(x,y+.29,z);dummy.rotation.set(0,rotation,0);dummy.updateMatrix();head.setMatrixAt(i,dummy.matrix);
    dummy.position.set(x-.16,y+.08,z);dummy.rotation.set(0,rotation,Math.PI*.28);dummy.updateMatrix();leftArm.setMatrixAt(i,dummy.matrix);leftArm.setColorAt(i,new THREE.Color(colour));
    dummy.position.set(x+.16,y+.08,z);dummy.rotation.set(0,rotation,-Math.PI*.28);dummy.updateMatrix();rightArm.setMatrixAt(i,dummy.matrix);rightArm.setColorAt(i,new THREE.Color(colour));
    fanCrowd.push({x,y,z,rotation,phase:Math.random()*Math.PI*2,energy:.45+Math.random()*.55});
  }
  scene.add(body,head,leftArm,rightArm);
  fanCrowd.meshes={body,head,leftArm,rightArm};
}
function updateAnimatedFans(time){
  const meshes=fanCrowd.meshes;if(!meshes)return;
  const d=new THREE.Object3D();
  for(let i=0;i<fanCrowd.length;i++){
    const f=fanCrowd[i],wave=Math.sin(time*.0018+f.phase),cheer=Math.max(0,Math.sin(time*.0011+f.phase*1.7));
    const bob=Math.abs(wave)*.045*f.energy;
    d.position.set(f.x,f.y+bob,f.z);d.rotation.set(0,f.rotation,0);d.updateMatrix();meshes.body.setMatrixAt(i,d.matrix);
    d.position.set(f.x,f.y+.29+bob,f.z);d.updateMatrix();meshes.head.setMatrixAt(i,d.matrix);
    const raise=cheer*1.05;
    d.position.set(f.x-.16,f.y+.08+bob,f.z);d.rotation.set(0,f.rotation,Math.PI*.28-raise);d.updateMatrix();meshes.leftArm.setMatrixAt(i,d.matrix);
    d.position.set(f.x+.16,f.y+.08+bob,f.z);d.rotation.set(0,f.rotation,-Math.PI*.28+raise);d.updateMatrix();meshes.rightArm.setMatrixAt(i,d.matrix);
  }
  for(const mesh of Object.values(meshes))mesh.instanceMatrix.needsUpdate=true;
}
buildAnimatedFans();

// Stadium architecture, concourse fascia and FootballSpree branded advertising.
function makeBrandTexture(){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
  const g=canvas.getContext('2d');
  const gradient=g.createLinearGradient(0,0,1024,256);
  gradient.addColorStop(0,'#06162b');gradient.addColorStop(.5,'#0b3150');gradient.addColorStop(1,'#06162b');
  g.fillStyle=gradient;g.fillRect(0,0,1024,256);
  g.strokeStyle='#28c7ff';g.lineWidth=10;g.strokeRect(7,7,1010,242);
  // A football crest mark and a clear FootballSpree wordmark until the supplied
  // official logo artwork is available as an image asset in the repository.
  g.beginPath();g.arc(128,128,78,0,Math.PI*2);g.fillStyle='#eaf8ff';g.fill();
  g.beginPath();g.arc(128,128,29,0,Math.PI*2);g.fillStyle='#07182b';g.fill();
  for(let i=0;i<5;i++){
    const a=-Math.PI/2+i*Math.PI*2/5;
    g.beginPath();g.arc(128+Math.cos(a)*49,128+Math.sin(a)*49,13,0,Math.PI*2);g.fill();
  }
  g.fillStyle='#8df6bb';g.font='900 76px Arial';g.textAlign='left';g.fillText('FOOTBALL',245,112);
  g.fillStyle='#ffffff';g.font='900 91px Arial';g.fillText('SPREE',245,205);
  g.fillStyle='#55cfff';g.fillRect(245,222,680,7);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=renderer.capabilities.getMaxAnisotropy();return texture;
}
const brandTexture=makeBrandTexture();
const brandMaterial=new THREE.MeshBasicMaterial({map:brandTexture,side:THREE.DoubleSide});
function addBrandBanner(x,y,z,rotation=0,width=8.2,height=1.9){
  const banner=new THREE.Mesh(new THREE.PlaneGeometry(width,height),brandMaterial);
  banner.position.set(x,y,z);banner.rotation.y=rotation;scene.add(banner);
  return banner;
}
// Repeated pitch-side boards and larger end-stand identity panels.
for(const side of [-1,1]){
  for(const x of [-20,-10,0,10,20])addBrandBanner(x,3.55,side*31.6,side<0?0:Math.PI,7.5,1.45);
  for(const z of [-21,-7,7,21])addBrandBanner(side*22.4,3.55,z,side>0?-Math.PI/2:Math.PI/2,7.5,1.45);
  addBrandBanner(0,9.1,side*43.25,side<0?0:Math.PI,17,3.6);
}
// Concrete tier fronts and continuous illuminated concourse bands give the
// seating bowl depth instead of leaving the seats floating in open space.
const concreteMat=mat(0x687887,.92),darkConcrete=mat(0x263747,.88);
for(const side of [-1,1]){
  for(let tier=0;tier<3;tier++){
    const fascia=new THREE.Mesh(new THREE.BoxGeometry(54,.42,.82),tier===1?darkConcrete:concreteMat);
    fascia.position.set(0,1.0+tier*2.25,side*(33.0+tier*1.55));scene.add(fascia);
    const lightStrip=new THREE.Mesh(new THREE.BoxGeometry(53.5,.075,.9),new THREE.MeshBasicMaterial({color:tier===1?0x23c8ff:0x8deaff}));
    lightStrip.position.set(0,1.24+tier*2.25,side*(32.96+tier*1.55));scene.add(lightStrip);
  }
  const rail=new THREE.Mesh(new THREE.BoxGeometry(53,.055,.055),mat(0xd6e5ec,.38));
  rail.position.set(0,7.35,side*42.7);scene.add(rail);
}
for(const side of [-1,1]){
  for(let i=0;i<8;i++){
    const lamp=new THREE.Mesh(new THREE.BoxGeometry(2.2,.16,.65),new THREE.MeshBasicMaterial({color:0xf4fbff}));
    lamp.position.set(-21+i*6,15.5,side*42);scene.add(lamp);
  }
}

// FootballSpree home changing room and player tunnel.
// The room sits behind the near stand and connects to the pitch through a lit tunnel.
function buildFootballSpreeChangingRoom(){
  const room=new THREE.Group();scene.add(room);
  const roomZ=61;
  const floorMat=mat(0x172634,.72),wallMat=mat(0x253746,.84),panelMat=mat(0x0a1b2c,.62);
  const trimMat=mat(0x36c9ff,.38),seatMat=mat(0x0870b9,.5),lockerMat=mat(0x344b5c,.55);
  const floor=new THREE.Mesh(new THREE.BoxGeometry(16,.22,15),floorMat);
  floor.position.set(0,.0,roomZ);floor.receiveShadow=true;room.add(floor);
  // Rear and side walls; the front is left open to the player tunnel.
  for(const [x,z,w,d] of [[0,68.4,16,.28],[-7.85,61, .28,15],[7.85,61,.28,15]]){
    const wall=new THREE.Mesh(new THREE.BoxGeometry(w,5.2,d),wallMat);
    wall.position.set(x,2.6,z);room.add(wall);
  }
  const ceiling=new THREE.Mesh(new THREE.BoxGeometry(16,.24,15),panelMat);
  ceiling.position.set(0,5.15,61);room.add(ceiling);
  // Dark acoustic wall panels and continuous cyan architectural trim.
  for(let i=0;i<8;i++){
    const panel=new THREE.Mesh(new THREE.BoxGeometry(1.55,3.6,.12),panelMat);
    panel.position.set(-6.2+i*1.77,2.65,68.18);room.add(panel);
  }
  const trim=new THREE.Mesh(new THREE.BoxGeometry(15.5,.09,.16),trimMat);
  trim.position.set(0,4.82,68.18);room.add(trim);
  // Central FootballSpree crest and room identity.
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(5.8,1.75),brandMaterial);
  sign.position.set(0,3.95,68.0);room.add(sign);
  // Individual lockers with vents, handles and name plates.
  for(let side of [-1,1])for(let i=0;i<7;i++){
    const x=side*(2.15+i*.78);
    const locker=new THREE.Mesh(new THREE.BoxGeometry(.68,2.55,.48),lockerMat);
    locker.position.set(x,1.48,66.9);room.add(locker);
    const door=new THREE.Mesh(new THREE.BoxGeometry(.58,2.35,.035),mat(0x40596b,.58));
    door.position.set(x,1.5,66.64);room.add(door);
    const nameplate=new THREE.Mesh(new THREE.BoxGeometry(.42,.16,.035),trimMat);
    nameplate.position.set(x,2.35,66.61);room.add(nameplate);
    for(let v=0;v<4;v++){
      const vent=new THREE.Mesh(new THREE.BoxGeometry(.28,.025,.025),mat(0x132635));
      vent.position.set(x,2.02-v*.11,66.60);room.add(vent);
    }
    const handle=new THREE.Mesh(new THREE.BoxGeometry(.035,.22,.045),mat(0xc6d7e1,.3));
    handle.position.set(x+.2,1.45,66.59);room.add(handle);
  }
  // Perimeter padded benches and blue seat cushions.
  for(const side of [-1,1]){
    const bench=new THREE.Mesh(new THREE.BoxGeometry(12,.18,.72),mat(0x263b4a));
    bench.position.set(0,.62,side===-1?56.0:63.2);room.add(bench);
    const cushion=new THREE.Mesh(new THREE.BoxGeometry(11.8,.16,.68),seatMat);
    cushion.position.set(0,.79,side===-1?56.0:63.2);room.add(cushion);
    for(let i=0;i<9;i++){
      const support=new THREE.Mesh(new THREE.BoxGeometry(.12,.55,.12),mat(0x91a7b5));
      support.position.set(-5.2+i*1.3,.31,side===-1?56.0:63.2);room.add(support);
    }
  }
  // Kit display rails and hanging shirts, kept as stylised 3D kit silhouettes.
  for(let i=0;i<5;i++){
    const x=-4+i*2;
    const rail=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,1.2,10),mat(0xb9cbd5,.3));
    rail.rotation.z=Math.PI/2;rail.position.set(x,3.55,65.95);room.add(rail);
    const shirt=new THREE.Mesh(new THREE.BoxGeometry(.58,.72,.12),mat(i%2?0xf1f6fb:0x0878c9,.55));
    shirt.position.set(x,2.95,65.95);room.add(shirt);
    const neck=new THREE.Mesh(new THREE.TorusGeometry(.105,.025,6,16),mat(0x172634));
    neck.position.set(x,3.34,65.86);room.add(neck);
  }
  // Ceiling light panels and wall-mounted screens.
  for(let i=0;i<4;i++){
    const light=new THREE.Mesh(new THREE.BoxGeometry(2.8,.055,.55),new THREE.MeshBasicMaterial({color:0xe7f8ff}));
    light.position.set(-5+i*3.33,4.98,60.8);room.add(light);
  }
  for(const side of [-1,1]){
    const screen=new THREE.Mesh(new THREE.PlaneGeometry(2.5,1.25),new THREE.MeshBasicMaterial({color:0x061522}));
    screen.position.set(side*7.68,3.25,60.5);screen.rotation.y=side<0?Math.PI/2:-Math.PI/2;room.add(screen);
    const screenGlow=new THREE.Mesh(new THREE.PlaneGeometry(2.25,1.0),new THREE.MeshBasicMaterial({color:0x0b4770}));
    screenGlow.position.set(side*7.64,3.25,60.5);screenGlow.rotation.y=side<0?Math.PI/2:-Math.PI/2;room.add(screenGlow);
  }
  // Tunnel corridor: open at the changing-room end and facing out toward the pitch.
  const tunnel=new THREE.Group();scene.add(tunnel);
  const tunnelFloor=new THREE.Mesh(new THREE.BoxGeometry(5.2,.16,19),mat(0x263744,.8));
  tunnelFloor.position.set(0,-.02,45.2);tunnel.add(tunnelFloor);
  for(const side of [-1,1]){
    const wall=new THREE.Mesh(new THREE.BoxGeometry(.22,3.7,19),wallMat);
    wall.position.set(side*2.6,1.85,45.2);tunnel.add(wall);
    for(let i=0;i<5;i++){
      const rib=new THREE.Mesh(new THREE.BoxGeometry(.06,3.45,.12),trimMat);
      rib.position.set(side*2.47,1.85,37.8+i*3.65);tunnel.add(rib);
    }
    const banner=new THREE.Mesh(new THREE.PlaneGeometry(3.0,.9),brandMaterial);
    banner.position.set(side*2.47,2.75,44.2);banner.rotation.y=side<0?Math.PI/2:-Math.PI/2;tunnel.add(banner);
  }
  const roof=new THREE.Mesh(new THREE.BoxGeometry(5.4,.22,19),panelMat);
  roof.position.set(0,3.75,45.2);tunnel.add(roof);
  for(let i=0;i<6;i++){
    const light=new THREE.Mesh(new THREE.BoxGeometry(3.5,.07,.32),new THREE.MeshBasicMaterial({color:0xeafaff}));
    light.position.set(0,3.61,36.8+i*3.25);tunnel.add(light);
  }
  const tunnelEnd=new THREE.Mesh(new THREE.PlaneGeometry(4.9,3.45),new THREE.MeshBasicMaterial({color:0x0a2639,transparent:true,opacity:.22,side:THREE.DoubleSide}));
  tunnelEnd.position.set(0,1.78,35.7);tunnel.add(tunnelEnd);
  const entranceSign=new THREE.Mesh(new THREE.PlaneGeometry(4.8,1.05),brandMaterial);
  entranceSign.position.set(0,4.05,51.0);tunnel.add(entranceSign);
  // Directional floor strips lead from the room toward the stadium.
  for(const side of [-1,1]){
    const strip=new THREE.Mesh(new THREE.BoxGeometry(.07,.025,18),trimMat);
    strip.position.set(side*2.25,.08,45.2);tunnel.add(strip);
  }
}
buildFootballSpreeChangingRoom();

const snowCount=3200;
const snowGeometry=new THREE.BufferGeometry();
const snowPositions=new Float32Array(snowCount*3);
const snowSpeeds=new Float32Array(snowCount);
const snowDrifts=new Float32Array(snowCount);
for(let i=0;i<snowCount;i++){
  snowPositions[i*3]=(Math.random()-.5)*52;
  snowPositions[i*3+1]=1+Math.random()*18;
  snowPositions[i*3+2]=(Math.random()-.5)*94;
  snowSpeeds[i]=.8+Math.random()*2.0;
  snowDrifts[i]=-.35+Math.random()*.7;
}
snowGeometry.setAttribute('position',new THREE.BufferAttribute(snowPositions,3));
const snowParticles=new THREE.Points(snowGeometry,new THREE.PointsMaterial({
  color:0xf4fbff,size:.052,transparent:true,opacity:.88,depthWrite:false,sizeAttenuation:true
}));
snowParticles.frustumCulled=false;scene.add(snowParticles);
function updateSnowfall(dt,time){
  const position=snowGeometry.attributes.position;
  for(let i=0;i<snowCount;i++){
    const offset=i*3;
    snowPositions[offset]+=snowDrifts[i]*dt+Math.sin(time*.00035+i*.17)*.035;
    snowPositions[offset+1]-=snowSpeeds[i]*dt;
    snowPositions[offset+2]+=.12*dt;
    if(snowPositions[offset+1]<.08){
      snowPositions[offset]=(Math.random()-.5)*52;
      snowPositions[offset+1]=16+Math.random()*5;
      snowPositions[offset+2]=(Math.random()-.5)*94;
    }
    if(snowPositions[offset]>27)snowPositions[offset]=-27;
    if(snowPositions[offset]<-27)snowPositions[offset]=27;
  }
  position.needsUpdate=true;
}
const matchStats={playerGoals:0,keeperGoals:0,keeperSaves:0,shots:0,onTarget:0,targetPoints:0};
const playerProfile=loadPlayerProfile();
let playerHud=null;
function refreshPlayerHud(){
  if(playerHud)playerHud.draw();
}
function addCareerStats(changes){
  for(const [key,value] of Object.entries(changes)){
    if(Object.hasOwn(playerProfile.stats,key)){
      playerProfile.stats[key]=Math.max(0,Math.min(999999,playerProfile.stats[key]+value));
    }
  }
  playerProfile.name=sanitisePlayerName(playerProfile.name);
  savePlayerProfile(playerProfile);
  refreshPlayerHud();
}
let trainingMode='Free Play',penaltyShots=0,penaltyGoals=0,challengeFinished=false,penaltyShotTimer=0,timedChallengeRemaining=60,timedChallengeLastSecond=60;
const targetGroup=new THREE.Group();scene.add(targetGroup);
const targetZones=[];
function buildTargetZones(){
  targetGroup.clear();targetZones.length=0;
  const specs=[[-2.25,1.12,0xffca55],[0,1.82,0x67f5a4],[2.25,1.12,0x55caff]];
  for(const [x,y,color] of specs){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.43,.055,10,40),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.65,roughness:.35}));
    ring.position.set(x,y,-25.68);targetGroup.add(ring);
    const centre=new THREE.Mesh(new THREE.CircleGeometry(.32,32),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.12,side:THREE.DoubleSide}));
    centre.position.set(x,y,-25.675);targetGroup.add(centre);
    targetZones.push({x,y,color});
  }
}
buildTargetZones();targetGroup.visible=false;
let scoreboardContext=null,scoreboardTexture=null,scoreboardStatus='SOLO TRAINING';
function refreshScoreboard(){
  if(!scoreboardContext||!scoreboardTexture)return;
  const g=scoreboardContext;
  g.clearRect(0,0,1024,256);
  const gradient=g.createLinearGradient(0,0,1024,256);
  gradient.addColorStop(0,'#061426');gradient.addColorStop(.5,'#0b2941');gradient.addColorStop(1,'#07172a');
  g.fillStyle=gradient;g.fillRect(0,0,1024,256);
  g.strokeStyle='#25baff';g.lineWidth=8;g.strokeRect(8,8,1008,240);
  g.fillStyle='#f7fbff';g.font='bold 39px Arial';g.textAlign='center';
  g.fillText('FOOTBALL SPREE  •  '+playerProfile.name.toUpperCase(),512,55);
  g.font='bold 76px Arial';
  g.fillStyle='#8df6bb';g.fillText(String(matchStats.playerGoals).padStart(2,'0'),360,153);
  g.fillStyle='#ffffff';g.fillText(':',512,153);
  g.fillStyle='#ff737d';g.fillText(String(matchStats.keeperGoals).padStart(2,'0'),664,153);
  g.font='bold 22px Arial';g.fillStyle='#cce8f5';
  g.fillText('PLAYER',360,190);g.fillText('KEEPER',664,190);
  g.font='bold 22px Arial';g.fillStyle='#65d8ff';
  g.fillText(scoreboardStatus+'  •  SAVES '+matchStats.keeperSaves+'  •  SHOTS '+matchStats.shots,512,229);
  scoreboardTexture.needsUpdate=true;
}
function makeStadiumScoreboard(){
  const c=document.createElement('canvas');c.width=1024;c.height=256;
  scoreboardContext=c.getContext('2d');
  scoreboardTexture=new THREE.CanvasTexture(c);scoreboardTexture.colorSpace=THREE.SRGBColorSpace;
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(8.6,2.15),new THREE.MeshBasicMaterial({map:scoreboardTexture}));
  screen.position.set(0,12.6,-43);scene.add(screen);
  refreshScoreboard();
}
function makeGoalBanner(){
  const c=document.createElement('canvas');c.width=768;c.height=256;
  const g=c.getContext('2d');
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1.75,.58),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:THREE.DoubleSide}));
  mesh.visible=false;scene.add(mesh);
  function show(label,sub){
    g.clearRect(0,0,768,256);
    g.fillStyle='rgba(4,20,34,.92)';g.fillRect(8,8,752,240);
    g.strokeStyle='#59f0a2';g.lineWidth=9;g.strokeRect(10,10,748,236);
    g.textAlign='center';g.fillStyle='#ffffff';g.font='bold 92px Arial';g.fillText(label,384,116);
    g.fillStyle='#8df6bb';g.font='bold 34px Arial';g.fillText(sub,384,183);
    texture.needsUpdate=true;mesh.visible=true;mesh.userData.timer=2.0;
  }
  return {mesh,show};
}
makeStadiumScoreboard();
const goalBanner=makeGoalBanner();
function createPlayerHud(){
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=224;
  const g=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(.96,.336),new THREE.MeshBasicMaterial({
    map:texture,transparent:true,depthTest:false,depthWrite:false,toneMapped:false
  }));
  panel.position.set(-.57,.39,-1.42);panel.renderOrder=20;camera.add(panel);
  function draw(){
    g.clearRect(0,0,640,224);
    g.fillStyle='rgba(4,17,31,.90)';g.fillRect(0,0,640,224);
    g.strokeStyle='#55efaa';g.lineWidth=7;g.strokeRect(4,4,632,216);
    g.fillStyle='#8df6bb';g.font='bold 24px Arial';g.fillText('PLAYER RATING',28,43);
    g.fillStyle='#ffffff';g.font='bold 88px Arial';g.fillText(String(getPlayerRating(playerProfile)),28,143);
    g.fillStyle='#8df6bb';g.font='bold 22px Arial';g.fillText('OVERALL',34,179);
    g.fillStyle='#ffffff';g.font='bold 35px Arial';
    g.fillText(playerProfile.name.toUpperCase(),230,82);
    g.fillStyle='#c7e6f2';g.font='bold 25px Arial';
    g.fillText('GOALS  '+playerProfile.stats.goals+'     SAVES  '+playerProfile.stats.saves,230,134);
    g.fillText('SHOTS  '+playerProfile.stats.shots+'     ACCURACY  '+Math.round(getPlayerAccuracy(playerProfile)*100)+'%',230,178);
    texture.needsUpdate=true;
  }
  return {mesh:panel,draw};
}
playerHud=createPlayerHud();refreshPlayerHud();
let goalResetTimer=0;
const fasciaMat=mat(0x061326,.55),ledBlue=mat(0x04a9ff,.38),ledRed=mat(0xff2525,.38);
function stadiumBoard(x,y,z,w,d,rotation=0,color=0x04a9ff){
  const board=new THREE.Mesh(new THREE.BoxGeometry(w,.72,d),fasciaMat);board.position.set(x,y,z);board.rotation.y=rotation;scene.add(board);
  const strip=new THREE.Mesh(new THREE.BoxGeometry(w,.12,d+.02),mat(color,.4));strip.position.set(x,y-.31,z);strip.rotation.y=rotation;scene.add(strip);
}
for(const side of [-1,1]){
  stadiumBoard(0,7.7,side*43,48,.55,0,0x00b7ff);
  stadiumBoard(0,13.0,side*47,53,.8,0,0x00b7ff);
  stadiumBoard(side*31,7.7,0,.55,64,0,0x00b7ff);
  stadiumBoard(side*35,13.0,0,.8,68,0,0x00b7ff);
}
// Roof ring and trusses visible above the seating bowl.
const roofMat=mat(0x8795a1,.72),beamGeo=new THREE.BoxGeometry(54,.42,.62);
for(const side of [-1,1]){
  const beam=new THREE.Mesh(beamGeo,roofMat);beam.position.set(0,16,side*48);scene.add(beam);
  const endBeam=new THREE.Mesh(new THREE.BoxGeometry(.62,.42,72),roofMat);endBeam.position.set(side*29,16,0);scene.add(endBeam);
  for(let i=0;i<9;i++){
    const support=new THREE.Mesh(new THREE.CylinderGeometry(.055,.075,15,8),roofMat);
    support.position.set(-24+i*6,8.5,side*46);support.rotation.z=(i%2?-.08:.08);scene.add(support);
  }
}
const BALL_RADIUS=.11;
const ballGroup=new THREE.Group();scene.add(ballGroup);const ball=new THREE.Mesh(new THREE.SphereGeometry(BALL_RADIUS,40,32),new THREE.MeshStandardMaterial({map:ballTexture,roughness:.48}));ball.castShadow=true;ball.receiveShadow=true;ballGroup.add(ball);ball.position.set(0,BALL_RADIUS,-.95);const ballVelocity=new THREE.Vector3(),ballSpin=new THREE.Vector3();
const ballMark=new THREE.Mesh(new THREE.CircleGeometry(BALL_RADIUS*1.2,24),new THREE.MeshBasicMaterial({color:0x101010,transparent:true,opacity:.16}));ballMark.rotation.x=-Math.PI/2;ballMark.position.y=.025;scene.add(ballMark);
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
  const skin=mat(0xb98260,.68),skinShadow=mat(0x86583e),shirt=mat(keeper?0x087fda:0x0879cf,.72);
  const shirtLight=mat(keeper?0x45d7f0:0x35b9f5,.66),shorts=mat(keeper?0x14263d:0x172b49,.78);
  const trim=mat(keeper?0x10233b:0xf3cc58,.6),sock=mat(keeper?0x19bbd4:0xeaf1fa,.8);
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
const avatar=loadAvatar('./assets/Football-Spree-mannequin-v2.glb',player,false);avatar.visible=false; // First-person mode: never render the homemade third-person body.
status.textContent='Loading player and goalkeeper models…';
const keeper=new THREE.Group();keeper.position.set(0,0,-24.5);scene.add(keeper);
// Keep a procedural emergency fallback hidden. The live keeper is loaded from
// the user's supplied Football-Spree-AI-mannequin GLB, embedded in model data.
const keeperFallback=loadAvatar('./assets/Football-Spree-AI-mannequin.glb',keeper,true);
keeperFallback.rotation.y=Math.PI;
const keeperBounds=new THREE.Box3().setFromObject(keeperFallback);
const keeperSize=keeperBounds.getSize(new THREE.Vector3());
keeperFallback.scale.setScalar(1.85/Math.max(keeperSize.y,.01));
keeperFallback.position.y=-keeperBounds.min.y*keeperFallback.scale.y;
keeperFallback.visible=false;
keeper.userData.proceduralAvatar=keeperFallback;
createEmbeddedModel('keeper',THREE).then(model=>{
  const bounds=new THREE.Box3().setFromObject(model);
  if(bounds.isEmpty())throw new Error('The embedded goalkeeper model contains no visible geometry.');
  const size=bounds.getSize(new THREE.Vector3());
  const scale=1.85/Math.max(size.y,.001);
  model.scale.setScalar(scale);
  model.position.y=-bounds.min.y*scale;
  model.rotation.y=Math.PI;
  model.traverse(child=>{
    if(child.isMesh){
      child.castShadow=true;
      child.receiveShadow=true;
    }
  });
  keeper.add(model);
  keeperFallback.visible=false;
  keeper.userData.originalAvatar=model;
  keeper.userData.originalModelLoaded=true;
  console.info('Loaded supplied Football Spree goalkeeper model:',model.children.length,'mesh parts');
}).catch(error=>{
  console.error('Supplied goalkeeper model failed to load:',error);
  keeperFallback.visible=true;
  keeper.userData.originalModelLoaded=false;
  status.textContent='Your goalkeeper model could not load: '+error.message;
});
const savedSettings=playerProfile.settings??{};
let keeperDive=0,keeperCatch=0,keeperDiveSide=1,keeperHitCooldown=0,bootStyle=Math.max(0,Math.min(4,Number(savedSettings.bootStyle)||0)),shotPower=Math.max(.5,Math.min(2.5,Number(savedSettings.shotPower)||1)),spinAssist=savedSettings.spinAssist!==false,comfortVignette=savedSettings.comfortVignette!==false,keeperSkill=Math.max(0,Math.min(2,Number(savedSettings.keeperSkill??1))),turnMode=0;
function saveGameSettings(){playerProfile.settings={bootStyle,shotPower,spinAssist,comfortVignette,keeperSkill};savePlayerProfile(playerProfile);}
const bootColors=[0x171717,0xf4f4f4,0xe32636,0x25b9ff,0xf2d12c];
const boots=new THREE.Group();avatar.add(boots);for(const x of [-.185,.185]){const b=new THREE.Mesh(new THREE.BoxGeometry(.205,.12,.36),mat(bootColors[bootStyle],.48));b.position.set(x,.085,-.075);b.castShadow=true;boots.add(b);const sole=new THREE.Mesh(new THREE.BoxGeometry(.21,.025,.365),mat(0x292e38,.8));sole.position.set(x,.025,-.075);boots.add(sole);}
let locomotionAmount=0;
const firstPersonFeet=new THREE.Group();scene.add(firstPersonFeet);
// First-person upper legs and shorts bridge the gap between the hips and the
// supplied lower-leg meshes. The source player asset has no upper-leg rig, so
// these are lightweight kit proxies rather than pretending to be skinned bones.
const firstPersonShortsMaterial=mat(0x172b49,.78);
const firstPersonThighMaterial=mat(0x172b49,.78);
// A compact pelvis replaces the oversized waist cylinder. From the headset
// viewpoint the old cylinder read as one enormous round blob across the screen.
const firstPersonPelvis=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),firstPersonShortsMaterial);
firstPersonPelvis.position.set(0,.735,0);
firstPersonPelvis.scale.set(.185,.105,.135);
firstPersonPelvis.frustumCulled=false;
firstPersonFeet.add(firstPersonPelvis);
// Slim, tapered upper-leg shapes follow the calculated hip-to-knee segment.
const firstPersonThighs=[-1,1].map(side=>{
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(.072,.092,.5,14,1),firstPersonThighMaterial);
  mesh.userData.side=side;
  mesh.frustumCulled=false;
  firstPersonFeet.add(mesh);
  return mesh;
});
const virtualFeet=[],importedPlayerLegMeshes=[];
function createVirtualFoot(){
  const foot=new THREE.Group();
  foot.visible=false;
  foot.frustumCulled=false;
  firstPersonFeet.add(foot);
  return foot;
}
virtualFeet.push(createVirtualFoot(),createVirtualFoot());
function applyImportedBootStyle(){
  const target=new THREE.Color(bootColors[bootStyle]);
  for(const mesh of importedPlayerLegMeshes){
    const positions=mesh.geometry.getAttribute('position');
    const colors=mesh.geometry.getAttribute('color');
    if(!positions||!colors)continue;
    if(!mesh.userData.originalColors)mesh.userData.originalColors=colors.array.slice();
    const original=mesh.userData.originalColors;
    for(let i=0;i<positions.count;i++){
      if(positions.getY(i)<.12){
        const luminance=(original[i*4]+original[i*4+1]+original[i*4+2])/765;
        const shade=.48+luminance*.52;
        colors.setXYZ(i,target.r*shade,target.g*shade,target.b*shade);
      }else{
        colors.setXYZ(i,original[i*4]/255,original[i*4+1]/255,original[i*4+2]/255);
      }
    }
    colors.needsUpdate=true;
  }
}
createEmbeddedModel('player',THREE).then(model=>{
  const bySide=[[],[]];
  for(const mesh of model.children){
    mesh.geometry.computeBoundingBox();
    const bounds=mesh.geometry.boundingBox;
    const centre=(bounds.min.x+bounds.max.x)*.5;
    const side=mesh.name.startsWith('LeftLowerLegMesh')?0:mesh.name.startsWith('RightLowerLegMesh')?1:-1;
    if(side<0)continue;
    mesh.geometry.translate(-centre,0,0);
    mesh.geometry.rotateY(Math.PI);
    mesh.geometry.computeBoundingBox();
    bySide[side].push(mesh);
    importedPlayerLegMeshes.push(mesh);
  }
  if(!bySide[0].length||!bySide[1].length)throw new Error('Player model did not contain both lower legs.');
  bySide.forEach((parts,side)=>{
    const foot=virtualFeet[side];
    parts.forEach(mesh=>foot.add(mesh));
    foot.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(foot);
    if(!bounds.isEmpty()){
      // The embedded lower-leg geometry was authored in player space. Rebase the
      // whole side as one unit so its ankle/boot is centred on the tracked grip,
      // instead of carrying the original avatar's forward/back offset into VR.
      const centre=bounds.getCenter(new THREE.Vector3());
      const soleCorrection=-bounds.min.y;
      foot.children.forEach(mesh=>{
        mesh.position.y+=soleCorrection;
        mesh.position.z-=centre.z;
      });
      foot.userData.solePlane=0;
    }
  });
  applyImportedBootStyle();
}).catch(error=>{console.error('Original player leg model failed to load.',error);status.textContent='Could not load your original player legs: '+error.message;});

function updateFirstPersonFeet(dt){
  if(!renderer.xr.isPresenting){firstPersonFeet.visible=false;return;}
  firstPersonFeet.visible=true;
  const view=renderer.xr.getCamera(camera),p=new THREE.Vector3(),q=new THREE.Quaternion();
  view.getWorldPosition(p);view.getWorldQuaternion(q);
  const yaw=new THREE.Euler().setFromQuaternion(q,'YXZ').y;
  firstPersonFeet.position.set(p.x,0,p.z);
  firstPersonFeet.quaternion.setFromAxisAngle(new THREE.Vector3(0,1,0),yaw);
  firstPersonFeet.position.add(new THREE.Vector3(0,0,-.28).applyQuaternion(firstPersonFeet.quaternion));
  firstPersonFeet.updateMatrixWorld(true);
  const inverseRoot=firstPersonFeet.getWorldQuaternion(new THREE.Quaternion()).invert();
  for(let side=0;side<2;side++){
    const hand=side===0?'left':'right',grip=footControllerBySide[hand]||footControllers[side];
    const history=grip?controllerHistory.get(grip):null,foot=virtualFeet[side];
    if(!grip||!history||!grip.userData.connected){foot.visible=false;continue;}
    foot.visible=true;
    const cp=grip.getWorldPosition(new THREE.Vector3()),cq=grip.getWorldQuaternion(new THREE.Quaternion());
    if(!history.restPosition){
      history.restPosition=cp.clone();history.floorReferenceY=cp.y;history.position.copy(cp);
      history.previousFootPosition.copy(cp);history.previousQuaternion.copy(cq);history.ready=false;
    }
    // Preserve the controller's calibrated position exactly. Scaling controller delta
    // made the virtual boot drift away from the tracked grip as it moved.
    const controllerWorld=cp.clone();
    // In VR football setups the controller is held at the top of the boot,
    // around the start of the sock. The rendered boot therefore hangs below
    // the controller instead of placing the controller at floor level.
    const SOCK_TOP_OFFSET=.22;
    const targetWorld=controllerWorld.clone();
    targetWorld.y=Math.max(.015,controllerWorld.y-SOCK_TOP_OFFSET);
    // Keep horizontal tracking exact; only lower the rendered foot origin so
    // the boot sole can reach the pitch while the controller stays at sock-top.
    const targetLocal=firstPersonFeet.worldToLocal(targetWorld.clone());
    const controllerLocal=firstPersonFeet.worldToLocal(controllerWorld.clone());
    const sgn=side===0?-1:1;
    const hipLocal=new THREE.Vector3(sgn*FOOTBALL_PHYSICS.hipHalfWidth,FOOTBALL_PHYSICS.hipHeight,0);
    const ankleLocal=controllerLocal.clone();
    const kneeLocal=hipLocal.clone().lerp(ankleLocal,.52);
    const thigh=firstPersonThighs[side];
    // Clamp the upper-leg length. Previously it was derived directly from the
    // full hip-to-controller distance, so distant foot movements stretched it.
    const hipToAnkle=ankleLocal.clone().sub(hipLocal);
    const hipDistance=hipToAnkle.length();
    const upperLegLength=THREE.MathUtils.clamp(hipDistance*.52,.18,.46);
    const legDirection=hipDistance>1e-5?hipToAnkle.normalize():new THREE.Vector3(0,-1,0);
    kneeLocal.copy(hipLocal).addScaledVector(legDirection,upperLegLength);
    kneeLocal.z-=.055;
    const thighVector=kneeLocal.clone().sub(hipLocal);
    thigh.position.copy(hipLocal).add(kneeLocal).multiplyScalar(.5);
    thigh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),thighVector.clone().normalize());
    thigh.scale.set(1,thighVector.length()/.5,1);
    const targetQ=inverseRoot.clone().multiply(cq),alpha=1-Math.exp(FOOTBALL_PHYSICS.footSmoothing*dt);
    if(!history.ready){foot.position.copy(targetLocal);foot.quaternion.copy(targetQ);history.ready=true;}
    else{foot.position.lerp(targetLocal,alpha);foot.quaternion.slerp(targetQ,alpha);}
    foot.updateMatrixWorld(true);
    const fw=foot.getWorldPosition(new THREE.Vector3());
    history.footVelocity.lerp(fw.clone().sub(history.previousFootPosition).divideScalar(Math.max(dt,.0001)),1-Math.exp(-30*dt));
    const capsuleLocals=[[new THREE.Vector3(0,.045,.14),new THREE.Vector3(0,.045,.035)],[new THREE.Vector3(0,.055,.035),new THREE.Vector3(0,.055,-.13)],[new THREE.Vector3(0,.045,-.13),new THREE.Vector3(0,.045,-.29)],[new THREE.Vector3(0,.20,0),new THREE.Vector3(0,.65,0)]];
    const currentCapsules=capsuleLocals.map(([la,lb],i)=>({a:foot.localToWorld(la.clone()),b:foot.localToWorld(lb.clone()),radius:i===3?FOOTBALL_PHYSICS.shinRadius:FOOTBALL_PHYSICS.footRadius}));
    if(history.previousCapsules.length===currentCapsules.length){
      for(let i=0;i<currentCapsules.length;i++){
        const prev=history.previousCapsules[i],cur=currentCapsules[i];
        cur.velocity=cur.a.clone().add(cur.b).multiplyScalar(.5).sub(prev.a.clone().add(prev.b).multiplyScalar(.5)).divideScalar(Math.max(dt,.0001));
      }
    }else currentCapsules.forEach(c=>{c.velocity=new THREE.Vector3();});
    history.previousCapsules=currentCapsules.map(c=>({a:c.a.clone(),b:c.b.clone()}));
    history.capsules=currentCapsules;
    history.velocity.copy(history.footVelocity);history.previousFootPosition.copy(fw);history.previousQuaternion.copy(foot.getWorldQuaternion(new THREE.Quaternion()));
    if(history.cooldown>0)history.cooldown=Math.max(0,history.cooldown-dt);
  }
  firstPersonFeet.updateMatrixWorld(true);updateFootDebugGeometry();
}
const footDebugGroup=new THREE.Group();scene.add(footDebugGroup);
const footDebugLines=[];
function updateFootDebugGeometry(){
  footDebugGroup.visible=FOOTBALL_PHYSICS.debugCapsules;
  if(!FOOTBALL_PHYSICS.debugCapsules)return;
  while(footDebugLines.length<8){
    const line=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0x55ffb0}));
    footDebugGroup.add(line);footDebugLines.push(line);
  }
  let index=0;
  for(const foot of virtualFeet){
    if(!foot.visible)continue;
    const parts=[[0,.045,.14,0,.045,.035],[0,.055,.035,0,.055,-.13],[0,.045,-.13,0,.045,-.29],[0,.20,0,0,.65,0]];
    for(const v of parts){
      const line=footDebugLines[index++];
      line.geometry.setFromPoints([foot.localToWorld(new THREE.Vector3(v[0],v[1],v[2])),foot.localToWorld(new THREE.Vector3(v[3],v[4],v[5]))]);line.visible=true;
    }
  }
  for(;index<footDebugLines.length;index++)footDebugLines[index].visible=false;
}
function pulseFootHaptics(handedness,intensity=.25){
  const session=renderer.xr.getSession();if(!session)return;
  const source=[...session.inputSources].find(item=>item.handedness===handedness&&item.gamepad);
  const gamepad=source?.gamepad;
  const actuator=gamepad?.hapticActuators?.[0]||gamepad?.vibrationActuator;
  try{
    const result=actuator?.pulse?.(THREE.MathUtils.clamp(intensity,.08,.7),55);
    if(result&&typeof result.catch==='function')result.catch(()=>{});
  }catch(error){/* Haptics are optional on some headsets. */}
}
function closestPointOnSegment(point,a,b){
  const ab=b.clone().sub(a),den=ab.lengthSq(),t=den>1e-8?THREE.MathUtils.clamp(point.clone().sub(a).dot(ab)/den,0,1):0;
  return a.clone().addScaledVector(ab,t);
}
function closestSegmentPair(p1,q1,p2,q2){
  const d1=q1.clone().sub(p1),d2=q2.clone().sub(p2),r=p1.clone().sub(p2),aa=d1.dot(d1),ee=d2.dot(d2),ff=d2.dot(r);let u=0,v=0;
  if(aa<=1e-8&&ee<=1e-8)return [p1,p2];
  if(aa<=1e-8)v=THREE.MathUtils.clamp(ff/ee,0,1);
  else{const cc=d1.dot(r);if(ee<=1e-8)u=THREE.MathUtils.clamp(-cc/aa,0,1);else{const bb=d1.dot(d2),den=aa*ee-bb*bb;if(den!==0)u=THREE.MathUtils.clamp((bb*ff-cc*ee)/den,0,1);v=(bb*u+ff)/ee;if(v<0){v=0;u=THREE.MathUtils.clamp(-cc/aa,0,1);}else if(v>1){v=1;u=THREE.MathUtils.clamp((bb-cc)/aa,0,1);}}}
  return [p1.clone().addScaledVector(d1,u),p2.clone().addScaledVector(d2,v)];
}
function resolveFootBallContacts(dt){
  if(!renderer.xr.isPresenting||menu.visible||((trainingMode==='Penalty Challenge'&&(challengeFinished||penaltyShots>=5))||(trainingMode==='Timed Challenge'&&challengeFinished)))return;
  const defs=[[new THREE.Vector3(0,.045,.14),new THREE.Vector3(0,.045,.035),.065],[new THREE.Vector3(0,.055,.035),new THREE.Vector3(0,.055,-.13),.075],[new THREE.Vector3(0,.045,-.13),new THREE.Vector3(0,.045,-.29),.065],[new THREE.Vector3(0,.20,0),new THREE.Vector3(0,.65,0),.075]];
  for(let side=0;side<2;side++){
    const hand=side===0?'left':'right',grip=footControllerBySide[hand]||footControllers[side],h=grip?controllerHistory.get(grip):null,foot=virtualFeet[side];
    if(!h?.ready||!foot.visible||h.cooldown>0)continue;
    let best=null,bestGap=Infinity;
    for(let capIndex=0;capIndex<defs.length;capIndex++){
      const [la,lb,rad]=defs[capIndex],a=foot.localToWorld(la.clone()),b=foot.localToWorld(lb.clone()),old=h.previousCapsules[capIndex],capVelocity=h.capsules?.[capIndex]?.velocity??h.footVelocity;
      const prior=old??{a:a.clone().sub(h.footVelocity.clone().multiplyScalar(dt)),b:b.clone().sub(h.footVelocity.clone().multiplyScalar(dt))};
      let candidate=null,gap=Infinity;
      for(const alpha of [0,.5,1]){
        const sa=prior.a.clone().lerp(a,alpha),sb=prior.b.clone().lerp(b,alpha);
        const [fp,bp]=closestSegmentPair(sa,sb,ball.position,ball.position),dist=fp.distanceTo(bp)-rad;
        if(dist<gap) {gap=dist;candidate=[fp,bp,rad,capVelocity];}
      }
      if(gap<bestGap){bestGap=gap;best=candidate;}
    }
    if(!best||bestGap>FOOTBALL_PHYSICS.ballRadius){h.contacting=false;continue;}
    if(h.contacting)continue;
    const contact=best[0],n=ball.position.clone().sub(contact);
    if(n.lengthSq()<1e-8)n.set(0,0,-1);n.normalize();
    // Relative velocity is ball minus foot. This handles both a swinging
    // foot striking a still ball and a moving ball hitting a planted boot.
    const footVelocity=best[3]??h.footVelocity;
    const relativeVelocity=ballVelocity.clone().sub(footVelocity);
    const normalSpeed=relativeVelocity.dot(n);
    if(normalSpeed>=0)continue;
    const restitution=relativeVelocity.length()<FOOTBALL_PHYSICS.closeControlSpeed
      ?FOOTBALL_PHYSICS.closeControlRestitution:FOOTBALL_PHYSICS.footImpulseRestitution;
    const jn=-(1+restitution)*normalSpeed/(1/FOOTBALL_PHYSICS.ballMass+1/1.5);
    const tangent=relativeVelocity.clone().addScaledVector(n,-normalSpeed),slip=tangent.length();
    const jtSize=Math.min(FOOTBALL_PHYSICS.tangentialImpulseLimit*jn,FOOTBALL_PHYSICS.footFriction*.43*slip);
    const jt=slip>1e-6?tangent.multiplyScalar(-jtSize/slip):new THREE.Vector3();
    const impulse=n.clone().multiplyScalar(jn).add(jt);
    ballVelocity.addScaledVector(impulse,1/FOOTBALL_PHYSICS.ballMass);
    const inertia=(2/3)*FOOTBALL_PHYSICS.ballMass*FOOTBALL_PHYSICS.ballRadius**2;
    ballSpin.add(new THREE.Vector3().crossVectors(n.clone().negate().multiplyScalar(FOOTBALL_PHYSICS.ballRadius),jt).multiplyScalar(1/inertia));
    if(bestGap<0)ball.position.addScaledVector(n,Math.min(.04,-bestGap));
    const magnitude=impulse.length();
    if(magnitude>.05){
      matchStats.shots++;addCareerStats({shots:1});
      if(trainingMode==='Penalty Challenge'&&!challengeFinished){penaltyShots=Math.min(5,penaltyShots+1);penaltyShotTimer=8;scoreboardStatus='PENALTY '+penaltyShots+'/5';}
      if(trainingMode==='Timed Challenge'&&!challengeFinished)scoreboardStatus='TIME '+Math.ceil(timedChallengeRemaining)+'S';
      refreshScoreboard();gameAudio.kick(THREE.MathUtils.clamp(magnitude/8,.08,1));pulseFootHaptics(hand,THREE.MathUtils.clamp(magnitude/12,.12,.65));
    }
    h.contacting=true;h.cooldown=.075;
  }
}
function setBoots(i){bootStyle=i%bootColors.length;boots.children.forEach((b,index)=>{if(index%2===0)b.material.color.setHex(bootColors[bootStyle]);});applyImportedBootStyle();saveGameSettings();}
function resetTrainingBall(){
  ball.position.set(0,BALL_RADIUS,-.95);ballVelocity.set(0,0,0);ballSpin.set(0,0,0);ball.rotation.set(0,0,0);
  goalResetTimer=0;penaltyShotTimer=0;keeperDive=0;keeper.rotation.set(0,0,0);keeper.position.x=0;
  scoreboardStatus=challengeFinished?(trainingMode==='Timed Challenge'?'TIME UP':'CHALLENGE COMPLETE'):trainingMode==='Timed Challenge'?'TIME '+Math.ceil(timedChallengeRemaining)+'S':trainingMode.toUpperCase();refreshScoreboard();
}
function setTrainingMode(mode){
  gameAudio.whistle();
  trainingMode=mode;penaltyShots=0;penaltyGoals=0;challengeFinished=false;penaltyShotTimer=0;timedChallengeRemaining=60;timedChallengeLastSecond=60;addCareerStats({games:1});
  targetGroup.visible=mode==='Target Practice';
  scoreboardStatus=mode==='Penalty Challenge'?'PENALTIES 0/5':mode==='Timed Challenge'?'TIME 60S':mode.toUpperCase();
  resetTrainingBall();refreshScoreboard();
  goalBanner.show(mode.toUpperCase(),mode==='Target Practice'?'HIT THE GLOWING TARGETS':mode==='Penalty Challenge'?'SCORE AS MANY AS YOU CAN':mode==='Timed Challenge'?'SCORE AS MANY AS POSSIBLE IN 60 SECONDS':'FREE KICK ABOUT');
}
const menuCanvas=document.createElement('canvas');menuCanvas.width=1024;menuCanvas.height=768;const ctx=menuCanvas.getContext('2d'),menuTexture=new THREE.CanvasTexture(menuCanvas);
const menu=new THREE.Mesh(new THREE.PlaneGeometry(1.35,1.02),new THREE.MeshBasicMaterial({map:menuTexture,transparent:true,side:THREE.DoubleSide}));menu.visible=false;scene.add(menu);
let menuPage='main',menuItems=[],editingPlayerName='';
function drawKeyboardMenu(){
  ctx.fillStyle='#b9d9e8';ctx.font='24px sans-serif';
  ctx.fillText('TYPE YOUR PLAYER NAME  •  MAX 16 CHARACTERS',58,205);
  ctx.fillStyle='#ffffff';ctx.font='bold 42px sans-serif';
  ctx.fillText((editingPlayerName||' ').toUpperCase(),58,246);
  menuItems=[];
  const rows=['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'];
  rows.forEach((letters,row)=>{
    const keyWidth=82,keyHeight=58,gap=8,total=letters.length*keyWidth+(letters.length-1)*gap;
    const left=(1024-total)/2,top=286+row*82;
    [...letters].forEach((letter,index)=>{
      const x=left+index*(keyWidth+gap),y=top;
      ctx.fillStyle='#174c4a';ctx.fillRect(x,y,keyWidth,keyHeight);
      ctx.strokeStyle='#4ce5a1';ctx.lineWidth=2;ctx.strokeRect(x,y,keyWidth,keyHeight);
      ctx.fillStyle='#ffffff';ctx.font='bold 27px sans-serif';ctx.textAlign='center';
      ctx.fillText(letter,x+keyWidth/2,y+38);ctx.textAlign='left';
      menuItems.push({y0:y/768,y1:(y+keyHeight)/768,x0:x/1024,x1:(x+keyWidth)/1024,label:letter});
    });
  });
  const actions=[
    {label:'SPACE',x:90,w:190},
    {label:'DELETE',x:292,w:190},
    {label:'CANCEL',x:494,w:190},
    {label:'SAVE',x:696,w:238}
  ];
  actions.forEach(({label,x,w})=>{
    const y=560,h=70;
    ctx.fillStyle=label==='SAVE'?'#1b8056':'#174c4a';ctx.fillRect(x,y,w,h);
    ctx.strokeStyle='#4ce5a1';ctx.lineWidth=3;ctx.strokeRect(x,y,w,h);
    ctx.fillStyle='#ffffff';ctx.font='bold 23px sans-serif';ctx.textAlign='center';
    ctx.fillText(label,x+w/2,y+44);ctx.textAlign='left';
    menuItems.push({y0:y/768,y1:(y+h)/768,x0:x/1024,x1:(x+w)/1024,label});
  });
}
function drawMenu(){
  ctx.clearRect(0,0,1024,768);ctx.fillStyle='rgba(5,18,31,.98)';ctx.fillRect(0,0,1024,768);
  ctx.strokeStyle='#49e2a0';ctx.lineWidth=8;ctx.strokeRect(10,10,1004,748);
  ctx.fillStyle='#fff';ctx.font='bold 58px sans-serif';ctx.fillText('FOOTBALL SPREE',55,82);
  ctx.fillStyle='#91f5c8';ctx.font='27px sans-serif';ctx.fillText(menuPage==='main'?'TRAINING HUB':menuPage.toUpperCase(),58,126);
  ctx.fillStyle='#b9d9e8';ctx.font='22px sans-serif';
  ctx.fillText('MODE: '+trainingMode.toUpperCase()+'   •   GOALS '+matchStats.playerGoals+'   •   SAVES '+matchStats.keeperSaves,58,158);
  if(menuPage==='keyboard'){
    drawKeyboardMenu();
    menuTexture.needsUpdate=true;
    return;
  }
  let options=menuPage==='main'
    ?['Return to Game','Training Drills','Player Profile','Choose Map','Reset Ball','Recalibrate','Change Boots','Settings','Match Stats','Credits']
    :menuPage==='training'
      ?['Free Play','Target Practice','Penalty Challenge','Timed Challenge','Back']
      :menuPage==='profile'
        ?['Edit Player Name: '+playerProfile.name,'Player Rating: '+getPlayerRating(playerProfile),'Career Goals: '+playerProfile.stats.goals,'Career Saves: '+playerProfile.stats.saves,'Career Shots: '+playerProfile.stats.shots,'Shot Accuracy: '+Math.round(getPlayerAccuracy(playerProfile)*100)+'%','Reset Career Stats','Back']
        :menuPage==='stats'
          ?['Goals: '+matchStats.playerGoals,'Shots: '+matchStats.shots,'On Target: '+matchStats.onTarget,'Saves: '+matchStats.keeperSaves,'Target Points: '+matchStats.targetPoints,'Penalties: '+penaltyGoals+'/'+penaltyShots,'Career Rating: '+getPlayerRating(playerProfile),'Career Accuracy: '+Math.round(getPlayerAccuracy(playerProfile)*100)+'%','Back']
          :menuPage==='maps'
            ?['Training Ground','Academy Stadium','City Stadium','Indoor Futsal','Back']
            :menuPage==='boots'
              ?['Black Boots','White Boots','Red Boots','Blue Boots','Gold Boots','Back']
              :menuPage==='settings'
                ?['Shot Power: '+shotPower.toFixed(1)+'x','Spin Assist: '+(spinAssist?'ON':'OFF'),'Keeper Skill: '+['Easy','Normal','Hard'][keeperSkill],'Comfort Vignette: '+(comfortVignette?'ON':'OFF'),'Debug Foot Capsules: '+(FOOTBALL_PHYSICS.debugCapsules?'ON':'OFF'),'Back']
                :['Football Spree','WebXR VR prototype','No body tracking mode','Back'];
  menuItems=[];
  const rowHeight=(menuPage==='main'||menuPage==='profile'||menuPage==='stats')?54:68;
  options.forEach((label,i)=>{
    const y=177+i*rowHeight;
    ctx.fillStyle='#143d3b';ctx.fillRect(55,y,914,50);
    ctx.strokeStyle='#4ce5a1';ctx.lineWidth=2;ctx.strokeRect(55,y,914,50);
    ctx.fillStyle='#fff';ctx.font='bold 25px sans-serif';ctx.fillText(label,82,y+34);
    menuItems.push({y0:y/768,y1:(y+50)/768,x0:0,x1:1,label});
  });
  if(menuPage==='main'){
    ctx.fillStyle='#91f5c8';ctx.font='18px sans-serif';
    ctx.fillText('LEFT STICK MOVE  •  RIGHT STICK TURN  •  CLICK LEFT STICK TO SPRINT  •  Y TO CLOSE',55,731);
  }
  menuTexture.needsUpdate=true;
}drawMenu();
function changeMap(name){const colors={'Training Ground':0x91c9df,'Academy Stadium':0x82b6d5,'City Stadium':0x9daebd,'Indoor Futsal':0x3c444c};scene.background.setHex(colors[name]??0x82b6d5);pitch.material.color.set(name==='Indoor Futsal'?0x3d4645:name==='Training Ground'?0x3b9145:0x287b3b);scene.fog.color.copy(scene.background);}
function toggleMenu(){menu.visible=!menu.visible;gameAudio.menu();if(menu.visible){menuPage='main';drawMenu();}}
async function recalibrate(){const session=renderer.xr.getSession();if(session){try{const base=await session.requestReferenceSpace('local-floor');await new Promise(resolve=>session.requestAnimationFrame((time,frame)=>{const pose=frame.getViewerPose(base);if(pose){const p=pose.transform.position,q=pose.transform.orientation;const yaw=new THREE.Euler().setFromQuaternion(new THREE.Quaternion(q.x,q.y,q.z,q.w),'YXZ').y;const inverseYaw=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-yaw);const offsetRotation={x:inverseYaw.x,y:inverseYaw.y,z:inverseYaw.z,w:inverseYaw.w};const offset=base.getOffsetReferenceSpace(new XRRigidTransform({x:-p.x,y:0,z:-p.z},offsetRotation));renderer.xr.setReferenceSpace(offset);activeReferenceSpace=offset;}resolve();}));}catch(e){console.warn('Headset recenter unavailable',e);}}for(const grip of footControllers){const history=controllerHistory.get(grip);if(history){history.ready=false;history.restPosition=null;history.floorReferenceY=null;history.velocity.set(0,0,0);history.footVelocity.set(0,0,0);history.contacting=false;history.cooldown=0;}}ball.position.set(0,BALL_RADIUS,-.95);ballVelocity.set(0,0,0);ballSpin.set(0,0,0);status.textContent='Recalibrated — forward direction and floor origin reset.';}
let activeReferenceSpace=null;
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
  // Smooth right-stick turning. Positive stick input rotates the player to the right;
  // the offset is centred on the headset so turning does not orbit around the pitch.
  if(Math.abs(turn.x)>.001&&!menu.visible){
    const view=renderer.xr.getCamera(camera),viewerPosition=new THREE.Vector3();
    view.getWorldPosition(viewerPosition);
    const turnSpeed=2.15;
    const angle=turn.x*turnSpeed*dt;
    const rotation=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),angle);
    const rotatedViewer=viewerPosition.clone().applyQuaternion(rotation);
    const origin=viewerPosition.clone().sub(rotatedViewer);
    space=space.getOffsetReferenceSpace(new XRRigidTransform(
      {x:origin.x,y:origin.y,z:origin.z},
      {x:rotation.x,y:rotation.y,z:rotation.z,w:rotation.w}
    ));
    renderer.xr.setReferenceSpace(space);activeReferenceSpace=space;
  }
  // Left stick: smooth head-relative walking. Press the left stick for a faster run.
  const inputLength=Math.hypot(move.x,move.y);locomotionAmount=inputLength;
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
const controllers=[],footControllers=[],controllerHistory=new Map(),footControllerBySide={left:null,right:null};
for(let i=0;i<2;i++){
  const c=renderer.xr.getController(i);scene.add(c);
  const ray=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(0,0,-5)]),new THREE.LineBasicMaterial({color:0x7dffd0}));
  c.add(ray);controllers.push(c);
  const grip=renderer.xr.getControllerGrip(i);scene.add(grip);footControllers.push(grip);
  const bindInputSource=e=>{
    const handedness=e.data?.handedness;
    if(handedness==='left'||handedness==='right'){
      footControllerBySide[handedness]=grip;
      grip.userData.connected=true;
    }
  };
  c.addEventListener('connected',bindInputSource);
  grip.addEventListener('connected',bindInputSource);
  grip.addEventListener('disconnected',()=>{
    grip.userData.connected=false;
    for(const hand of ['left','right'])if(footControllerBySide[hand]===grip)footControllerBySide[hand]=null;
  });
  controllerHistory.set(grip,{position:new THREE.Vector3(),velocity:new THREE.Vector3(),footVelocity:new THREE.Vector3(),previousFootPosition:new THREE.Vector3(),previousQuaternion:new THREE.Quaternion(),ready:false,restPosition:null,floorReferenceY:null,contacting:false,cooldown:0,previousCapsules:[]});
  c.addEventListener('selectstart',()=>{if(menu.visible)selectMenu(c);});
}
function selectMenu(c){
 const o=new THREE.Vector3();c.getWorldPosition(o);const d=new THREE.Vector3(0,0,-1).applyQuaternion(c.quaternion);
 const hit=new THREE.Raycaster(o,d,0,10).intersectObject(menu)[0];if(!hit)return;
 const v=1-hit.uv.y,u=hit.uv.x,item=menuItems.find(x=>v>=x.y0&&v<=x.y1&&u>=(x.x0??0)&&u<=(x.x1??1));if(!item)return;
 const label=item.label;
 if(menuPage==='keyboard'){
  if(label==='SAVE'){
    playerProfile.name=sanitisePlayerName(editingPlayerName);
    savePlayerProfile(playerProfile);refreshPlayerHud();menuPage='profile';drawMenu();return;
  }
  if(label==='CANCEL'){menuPage='profile';drawMenu();return;}
  if(label==='DELETE'){editingPlayerName=editingPlayerName.slice(0,-1);drawMenu();return;}
  if(label==='SPACE'){if(editingPlayerName.length<16)editingPlayerName+=' ';drawMenu();return;}
  if(/^[A-Z]$/.test(label)&&editingPlayerName.length<16){editingPlayerName+=label;drawMenu();return;}
  return;
 }
 if(label==='Return to Game'){gameAudio.menu();menu.visible=false;return;}
 if(label==='Training Drills'){menuPage='training';drawMenu();return;}
 if(label==='Player Profile'){menuPage='profile';drawMenu();return;}
 if(label==='Choose Map'){menuPage='maps';drawMenu();return;}
 if(label==='Change Boots'){menuPage='boots';drawMenu();return;}
 if(label==='Settings'){menuPage='settings';drawMenu();return;}
 if(label==='Match Stats'){menuPage='stats';drawMenu();return;}
 if(label==='Credits'){menuPage='credits';drawMenu();return;}
 if(menuPage==='profile'){
  if(label.startsWith('Edit Player Name')){
    editingPlayerName=playerProfile.name==='Player'?'':playerProfile.name;
    menuPage='keyboard';drawMenu();return;
  }
  if(label==='Reset Career Stats'){
    playerProfile.stats={goals:0,saves:0,shots:0,onTarget:0,games:0};
    savePlayerProfile(playerProfile);refreshPlayerHud();drawMenu();return;
  }
  if(label==='Back'){gameAudio.menu();menuPage='main';drawMenu();return;}
  return;
 }
 if(label==='Reset Ball'){resetTrainingBall();menu.visible=false;return;}
 if(label==='Back'){menuPage='main';drawMenu();return;}
 if(label==='Recalibrate'){recalibrate();menu.visible=false;return;}
 if(menuPage==='training'&&['Free Play','Target Practice','Penalty Challenge','Timed Challenge'].includes(label)){setTrainingMode(label);menuPage='main';drawMenu();return;}
 if(menuPage==='maps'){changeMap(label);menuPage='main';drawMenu();return;}
 if(menuPage==='boots'){setBoots(['Black Boots','White Boots','Red Boots','Blue Boots','Gold Boots'].indexOf(label));menuPage='main';drawMenu();return;}
 if(menuPage==='settings'){
  if(label.startsWith('Shot Power'))shotPower=shotPower>=2.5?0.5:Math.round((shotPower+.5)*10)/10;
  if(label.startsWith('Spin Assist'))spinAssist=!spinAssist;
  if(label.startsWith('Keeper Skill'))keeperSkill=(keeperSkill+1)%3;
  if(label.startsWith('Comfort Vignette'))comfortVignette=!comfortVignette;
  if(label.startsWith('Debug Foot Capsules')){FOOTBALL_PHYSICS.debugCapsules=!FOOTBALL_PHYSICS.debugCapsules;updateFootDebugGeometry();}
  drawMenu();return;
 }
 if(menuPage==='stats'){if(label==='Back'){menuPage='main';drawMenu();return;}drawMenu();return;}
}
let yWasDown=false;
function pollGamepads(dt){
  const s=renderer.xr.getSession();if(!s)return;
  const left=[...s.inputSources].find(x=>x.handedness==='left'&&x.gamepad);
  if(left){
    const down=!!left.gamepad.buttons[5]?.pressed;
    if(down&&!yWasDown)toggleMenu();
    yWasDown=down;
  }
  pollLocomotion(s,dt);
}
const goalFrameSamples=[];
for(const z of [-26,26]){
  for(const x of [-3.7,3.7])for(let y=.18;y<=2.35;y+=.18)goalFrameSamples.push(new THREE.Vector3(x,y,z));
  for(let x=-3.7;x<=3.7;x+=.18)goalFrameSamples.push(new THREE.Vector3(x,2.45,z));
}
function resolveGoalFrameCollision(previousPosition){
  const movement=ball.position.clone().sub(previousPosition);
  const lengthSq=movement.lengthSq();
  if(lengthSq<.000001)return;
  const collisionRadius=BALL_RADIUS+.095;
  for(const point of goalFrameSamples){
    const t=THREE.MathUtils.clamp(point.clone().sub(previousPosition).dot(movement)/lengthSq,0,1);
    const closest=previousPosition.clone().addScaledVector(movement,t);
    const delta=closest.clone().sub(point);
    if(closest.distanceToSquared(point)>collisionRadius*collisionRadius)continue;
    if(delta.lengthSq()<.0001)delta.set(0,0,1);
    delta.normalize();
    ball.position.copy(closest).addScaledVector(delta,collisionRadius);
    const incoming=ballVelocity.dot(delta);
    if(incoming<0)ballVelocity.addScaledVector(delta,-incoming*1.35);
    ballVelocity.multiplyScalar(.78);
    ballSpin.multiplyScalar(.75);
    return;
  }
}
function registerGoal(team,goalPoint=null){
  if(team==='player'){
    matchStats.playerGoals++;matchStats.onTarget++;addCareerStats({goals:1,onTarget:1});
    if(trainingMode==='Target Practice'&&goalPoint){
      const hit=targetZones.find(zone=>Math.hypot(goalPoint.x-zone.x,goalPoint.y-zone.y)<.48);
      if(hit){matchStats.targetPoints+=100;scoreboardStatus='TARGET +100';goalBanner.show('+100 POINTS','PERFECT TARGET HIT');}
      else{matchStats.targetPoints+=25;scoreboardStatus='GOAL +25';goalBanner.show('GOAL!','ON TARGET +25');}
    }else{
      scoreboardStatus='GOAL!';
      goalBanner.show('GOAL!',trainingMode==='Penalty Challenge'?'PENALTY SCORED':'PLAYER SCORES');
    }
    if(trainingMode==='Penalty Challenge'){penaltyGoals++;if(penaltyShots>=5)challengeFinished=true;}
  }else{
    matchStats.keeperGoals++;scoreboardStatus='OTHER END';goalBanner.show('GOAL!','OTHER END');
  }
  if(team==='player')gameAudio.goal();
  refreshScoreboard();goalResetTimer=challengeFinished?3.5:2.0;
  ballVelocity.set(0,0,0);ballSpin.set(0,0,0);
}
function checkGoalCrossing(previousPosition,currentPosition){
  if(goalResetTimer>0)return;
  const tests=[{z:-26,team:'player',direction:-1},{z:26,team:'keeper',direction:1}];
  for(const goal of tests){
    const crossed=goal.direction<0
      ? previousPosition.z>goal.z&&currentPosition.z<=goal.z
      : previousPosition.z<goal.z&&currentPosition.z>=goal.z;
    if(!crossed)continue;
    const amount=(goal.z-previousPosition.z)/(currentPosition.z-previousPosition.z);
    const x=THREE.MathUtils.lerp(previousPosition.x,currentPosition.x,amount);
    const y=THREE.MathUtils.lerp(previousPosition.y,currentPosition.y,amount);
    if(Math.abs(x)<3.55&&y>BALL_RADIUS&&y<2.34){
      ball.position.set(x,y,goal.z);
      const netGoal=goalNets[goal.team==='player'?0:1];
      hitGoalNet(netGoal,x,y,ballVelocity.length());
      registerGoal(goal.team,new THREE.Vector3(x,y,goal.z));
    }else{
      // A shot outside the frame hits the end barrier and stays in play.
      ball.position.z=goal.z-goal.direction*BALL_RADIUS;
      ballVelocity.z=-Math.abs(ballVelocity.z)*goal.direction*.42;
    }
    return;
  }
}
function resolveBallGroundContact(dt){
  const r=FOOTBALL_PHYSICS.ballRadius;if(ball.position.y>=r)return;ball.position.y=r;
  const normal=new THREE.Vector3(0,1,0),vn=ballVelocity.dot(normal);
  if(vn<0){
    const e=ballVelocity.length()<FOOTBALL_PHYSICS.closeControlSpeed?FOOTBALL_PHYSICS.closeControlRestitution:FOOTBALL_PHYSICS.ballRestitution;
    const jn=-(1+e)*vn;ballVelocity.y+=jn;
    const I=(2/3)*FOOTBALL_PHYSICS.ballMass*r*r;
    // Velocity at the ground contact point (lever arm points down).
    const lever=normal.clone().multiplyScalar(-r);
    const slip=new THREE.Vector3(ballVelocity.x,0,ballVelocity.z).add(new THREE.Vector3().crossVectors(ballSpin,lever));
    const mag=slip.length();
    // Include the support impulse from gravity so a rolling ball has friction
    // even when it is not currently bouncing.
    const supportImpulse=FOOTBALL_PHYSICS.ballMass*FOOTBALL_PHYSICS.gravity*dt;
    const effectiveMass=1/FOOTBALL_PHYSICS.ballMass+r*r/I;
    const desiredImpulse=mag>1e-6?mag/effectiveMass:0;
    const jt=mag>1e-6?slip.multiplyScalar(-Math.min(FOOTBALL_PHYSICS.groundFriction*supportImpulse,desiredImpulse)/mag):new THREE.Vector3();
    ballVelocity.addScaledVector(jt,1/FOOTBALL_PHYSICS.ballMass);
    ballSpin.add(new THREE.Vector3().crossVectors(lever,jt).multiplyScalar(1/I));
  }
  const speed=Math.hypot(ballVelocity.x,ballVelocity.z);
  if(speed>.001){
    const loss=Math.min(speed,FOOTBALL_PHYSICS.rollingResistance*9.81*dt);
    ballVelocity.x*=Math.max(0,(speed-loss)/speed);ballVelocity.z*=Math.max(0,(speed-loss)/speed);
    const axis=new THREE.Vector3(ballVelocity.z,0,-ballVelocity.x).normalize();
    ballSpin.lerp(axis.multiplyScalar(speed/r),.22);
  }
}
function resolveGoalPosts(){
  const radius=FOOTBALL_PHYSICS.ballRadius+FOOTBALL_PHYSICS.postRadius;
  for(const z of [-26,26]){
    const rods=[[new THREE.Vector3(-3.7,0,z),new THREE.Vector3(-3.7,2.45,z)],[new THREE.Vector3(3.7,0,z),new THREE.Vector3(3.7,2.45,z)],[new THREE.Vector3(-3.7,2.45,z),new THREE.Vector3(3.7,2.45,z)]];
    for(const [a,b] of rods){
      const cp=closestPointOnSegment(ball.position,a,b),delta=ball.position.clone().sub(cp),dist=delta.length();
      if(dist>=radius)continue;if(dist<1e-6)delta.set(0,0,1);else delta.divideScalar(dist);
      ball.position.copy(cp).addScaledVector(delta,radius);
      const vn=ballVelocity.dot(delta);if(vn<0)ballVelocity.addScaledVector(delta,-(1+FOOTBALL_PHYSICS.ballRestitution)*vn);
      ballSpin.multiplyScalar(.82);
    }
  }
}
function updateBall(dt){
  const r=FOOTBALL_PHYSICS.ballRadius,previous=ball.position.clone(),speed=ballVelocity.length();
  ballVelocity.y-=FOOTBALL_PHYSICS.gravity*dt;
  if(speed>.001){
    const area=Math.PI*r*r,drag=.5*FOOTBALL_PHYSICS.airDensity*FOOTBALL_PHYSICS.dragCoefficient*area*speed*speed;
    ballVelocity.addScaledVector(ballVelocity.clone().normalize(),-drag/FOOTBALL_PHYSICS.ballMass*dt);
    const spinSpeed=ballSpin.length(),liftDir=new THREE.Vector3().crossVectors(ballSpin,ballVelocity);
    if(spinSpeed>1e-5&&liftDir.lengthSq()>1e-8){
      const cl=Math.min(FOOTBALL_PHYSICS.magnusCoefficientMax,r*spinSpeed/Math.max(speed,.01));
      const lift=.5*FOOTBALL_PHYSICS.airDensity*cl*area*speed*speed;
      ballVelocity.addScaledVector(liftDir.normalize(),lift/FOOTBALL_PHYSICS.ballMass*dt);
    }
  }
  ball.position.addScaledVector(ballVelocity,dt);resolveBallGroundContact(dt);
  ballSpin.multiplyScalar(Math.exp(-FOOTBALL_PHYSICS.spinDecay*dt));resolveGoalPosts();
  if(Math.abs(ball.position.x)>20.6){ball.position.x=Math.sign(ball.position.x)*20.6;ballVelocity.x*=-.55;ballSpin.z*=-.7;}
  if(Math.abs(ball.position.z)>30.6){ball.position.z=Math.sign(ball.position.z)*30.6;ballVelocity.z*=-.55;ballSpin.x*=-.7;}
  resolveGoalFrameCollision(previous);checkGoalCrossing(previous,ball.position.clone());
  ball.rotation.x+=ballSpin.x*dt;ball.rotation.y+=ballSpin.y*dt;ball.rotation.z+=ballSpin.z*dt;
  ballMark.position.x=ball.position.x;ballMark.position.z=ball.position.z;
  ballMark.material.opacity=THREE.MathUtils.clamp(.22-ball.position.y*.045,.035,.18);
  ballVelocity.clampLength(0,FOOTBALL_PHYSICS.maxBallSpeed);
}
function updateKeeper(dt,previousBallPosition){
  const keeperZ=keeper.position.z;
  if(keeperHitCooldown>0)keeperHitCooldown=Math.max(0,keeperHitCooldown-dt);
  // Stay centred while the ball is not an immediate threat; track a shot only
  // when it is travelling towards the goal and will reach the keeper soon.
  let targetX=0;
  if(ballVelocity.z<-.25){
    const eta=(keeperZ-ball.position.z)/ballVelocity.z;
    if(eta>=0&&eta<2.2)targetX=ball.position.x+ballVelocity.x*eta;
  }
  targetX=THREE.MathUtils.clamp(targetX,-2.8,2.8);
  const previousKeeperX=keeper.position.x;
  keeper.position.x=THREE.MathUtils.damp(keeper.position.x,targetX,2.7+keeperSkill*1.6,dt);
  const keeperLateralSpeed=(keeper.position.x-previousKeeperX)/Math.max(dt,.001);
  keeper.userData.animationClock=(keeper.userData.animationClock||0)+dt;
  const idlePhase=keeper.userData.animationClock;
  keeper.position.y=Math.sin(idlePhase*2.1)*.018+(keeperDive>0?Math.sin(keeperDive/.46*Math.PI)*.055:0);
  keeper.rotation.y=THREE.MathUtils.damp(keeper.rotation.y,THREE.MathUtils.clamp(-keeperLateralSpeed*.045,-.2,.2),5,dt);

  if(keeperHitCooldown<=0&&ballVelocity.z<-.12){
    const centre=new THREE.Vector3(keeper.position.x,.92,keeperZ);
    const radii=new THREE.Vector3(.78,1.02,.48);
    const from=new THREE.Vector3(
      (previousBallPosition.x-centre.x)/radii.x,
      (previousBallPosition.y-centre.y)/radii.y,
      (previousBallPosition.z-centre.z)/radii.z
    );
    const to=new THREE.Vector3(
      (ball.position.x-centre.x)/radii.x,
      (ball.position.y-centre.y)/radii.y,
      (ball.position.z-centre.z)/radii.z
    );
    const segment=to.clone().sub(from);
    const t=segment.lengthSq()>.000001?THREE.MathUtils.clamp(-from.dot(segment)/segment.lengthSq(),0,1):0;
    const closest=from.clone().addScaledVector(segment,t);
    if(closest.lengthSq()<=1.02){
      const normal=new THREE.Vector3(closest.x/(radii.x*radii.x),closest.y/(radii.y*radii.y),closest.z/(radii.z*radii.z));
      if(normal.lengthSq()<.0001)normal.set(0,0,1);
      normal.normalize();if(normal.z<.15)normal.z=.15;normal.normalize();
      const impactPoint=previousBallPosition.clone().lerp(ball.position,t);
      ball.position.copy(impactPoint).addScaledVector(normal,BALL_RADIUS+.035);
      if(ball.position.y<BALL_RADIUS)ball.position.y=BALL_RADIUS;
      const incoming=ballVelocity.dot(normal);
      if(incoming<0)ballVelocity.addScaledVector(normal,-incoming*1.18);
      ballVelocity.multiplyScalar(.24);
      ballVelocity.z=Math.max(.65,Math.abs(ballVelocity.z));
      ballVelocity.y=Math.max(.42,ballVelocity.y);
      ballSpin.multiplyScalar(.22);ballVelocity.clampLength(0,12);
      keeperHitCooldown=.34;keeperDive=.46;
      keeperCatch=impactPoint.y>1.12?.46:0;
      keeperDiveSide=Math.sign(normal.x)||1;
      matchStats.keeperSaves++;matchStats.onTarget++;addCareerStats({saves:1,onTarget:1});scoreboardStatus='KEEPER SAVE';refreshScoreboard();gameAudio.save();
      goalBanner.show('SAVED!', 'THE KEEPER GETS THERE');
    }
  }
  if(keeperDive>0){
    const diveAmount=Math.sin(THREE.MathUtils.clamp(keeperDive/.46,0,1)*Math.PI);
    keeper.rotation.z=diveAmount*keeperDiveSide*.78;
    // Lean into a high save to sell the glove-catching pose, then recover.
    keeper.rotation.x=THREE.MathUtils.damp(keeper.rotation.x,keeperCatch>0?-.22*diveAmount:0,12,dt);
    keeper.scale.set(1+diveAmount*.09,1-diveAmount*.055,1);
    keeperDive=Math.max(0,keeperDive-dt);
    if(keeperCatch>0)keeperCatch=Math.max(0,keeperCatch-dt);
  }else{
    keeper.rotation.z=THREE.MathUtils.damp(keeper.rotation.z,0,8,dt);
    keeper.rotation.x=THREE.MathUtils.damp(keeper.rotation.x,0,8,dt);
    keeper.scale.lerp(new THREE.Vector3(1,1,1),1-Math.exp(-9*dt));
  }
}
let last=performance.now(),physicsAccumulator=0;
function animate(now){
  const frameDt=Math.min((now-last)/1000,.05);last=now;
  pollGamepads(frameDt);updateFirstPersonFeet(frameDt);updateSnowfall(frameDt,now);updateGoalNets(frameDt);updateAnimatedFans(now);
  physicsAccumulator=Math.min(physicsAccumulator+frameDt,FOOTBALL_PHYSICS.fixedStep*8);
  while(physicsAccumulator>=FOOTBALL_PHYSICS.fixedStep){
    const dt=FOOTBALL_PHYSICS.fixedStep;
    if(goalResetTimer>0){
      goalResetTimer=Math.max(0,goalResetTimer-dt);
      if(goalResetTimer===0){resetTrainingBall();if(challengeFinished&&trainingMode==='Penalty Challenge')goalBanner.show('DRILL COMPLETE',penaltyGoals+' / 5 PENALTIES SCORED');}
    }else if(!menu.visible){resolveFootBallContacts(dt);const previousBallPosition=ball.position.clone();updateBall(dt);updateKeeper(dt,previousBallPosition);}
    else updateKeeper(dt,ball.position.clone());
    physicsAccumulator-=dt;
  }
  if(trainingMode==='Penalty Challenge'&&penaltyShotTimer>0&&goalResetTimer<=0){
    penaltyShotTimer=Math.max(0,penaltyShotTimer-frameDt);
    if(penaltyShotTimer===0){
      if(penaltyShots>=5){
        challengeFinished=true;scoreboardStatus='CHALLENGE COMPLETE';refreshScoreboard();
        goalBanner.show('DRILL COMPLETE',penaltyGoals+' / 5 PENALTIES SCORED');
      }else{
        resetTrainingBall();goalBanner.show('NEXT PENALTY',(5-penaltyShots)+' SHOTS LEFT');
      }
    }
  }
  if(trainingMode==='Timed Challenge'&&!challengeFinished){
    timedChallengeRemaining=Math.max(0,timedChallengeRemaining-frameDt);
    const shown=Math.ceil(timedChallengeRemaining);
    if(shown!==timedChallengeLastSecond){
      timedChallengeLastSecond=shown;
      scoreboardStatus='TIME '+shown+'S';refreshScoreboard();
    }
    if(timedChallengeRemaining===0){
      challengeFinished=true;scoreboardStatus='TIME UP';
      ballVelocity.set(0,0,0);ballSpin.set(0,0,0);
      refreshScoreboard();
      goalBanner.show('TIME UP',matchStats.playerGoals+' GOALS  •  '+matchStats.keeperSaves+' SAVES');
    }
  }
  if(goalBanner.mesh.visible){
    goalBanner.mesh.userData.timer=Math.max(0,(goalBanner.mesh.userData.timer||0)-frameDt);
    goalBanner.mesh.visible=goalBanner.mesh.userData.timer>0;
    const cam=renderer.xr.isPresenting?renderer.xr.getCamera(camera):camera;
    const p=new THREE.Vector3(),q=new THREE.Quaternion();
    cam.getWorldPosition(p);cam.getWorldQuaternion(q);
    const forward=new THREE.Vector3(0,0,-1).applyQuaternion(q);
    const up=new THREE.Vector3(0,1,0).applyQuaternion(q);
    goalBanner.mesh.position.copy(p).addScaledVector(forward,2.25).addScaledVector(up,-.12);
    goalBanner.mesh.quaternion.copy(q);
  }
  if(playerHud)playerHud.mesh.visible=!menu.visible;
  if(menu.visible){
    const cam=renderer.xr.isPresenting?renderer.xr.getCamera(camera):camera;
    const p=new THREE.Vector3(),q=new THREE.Quaternion();
    cam.getWorldPosition(p);cam.getWorldQuaternion(q);
    menu.position.copy(p).add(new THREE.Vector3(0,0,-1.65).applyQuaternion(q));
    menu.quaternion.copy(q);
  }
  renderer.render(scene,camera);
}

// A visible in-headset diagnostic panel prevents render-loop exceptions from
// silently appearing as a black screen.
const runtimeErrorCanvas=document.createElement('canvas');
runtimeErrorCanvas.width=1024;runtimeErrorCanvas.height=640;
const runtimeErrorContext=runtimeErrorCanvas.getContext('2d');
const runtimeErrorTexture=new THREE.CanvasTexture(runtimeErrorCanvas);
runtimeErrorTexture.colorSpace=THREE.SRGBColorSpace;
const runtimeErrorPanel=new THREE.Mesh(
  new THREE.PlaneGeometry(1.25,.78),
  new THREE.MeshBasicMaterial({map:runtimeErrorTexture,depthTest:false,depthWrite:false,toneMapped:false})
);
runtimeErrorPanel.position.set(0,0,-1.55);
runtimeErrorPanel.renderOrder=10000;
runtimeErrorPanel.frustumCulled=false;
runtimeErrorPanel.visible=false;
// Put the diagnostics in the world scene rather than under the camera. In an
// XR ArrayCamera render, camera children can otherwise be omitted from traversal.
scene.add(runtimeErrorPanel);
function placeRuntimePanel(){
  const view=renderer.xr.isPresenting?renderer.xr.getCamera(camera):camera;
  view.updateWorldMatrix(true,false);
  const p=new THREE.Vector3(),q=new THREE.Quaternion();
  view.getWorldPosition(p);view.getWorldQuaternion(q);
  runtimeErrorPanel.position.copy(p).add(new THREE.Vector3(0,0,-1.55).applyQuaternion(q));
  runtimeErrorPanel.quaternion.copy(q);
}
function showRuntimeError(error){
  const g=runtimeErrorContext;
  if(!g)return;
  g.clearRect(0,0,1024,640);
  g.fillStyle='#170b12';g.fillRect(0,0,1024,640);
  g.strokeStyle='#ff657a';g.lineWidth=12;g.strokeRect(8,8,1008,624);
  g.fillStyle='#ff8998';g.font='bold 54px Arial';g.fillText('FOOTBALL SPREE — GAME ERROR',42,84);
  g.fillStyle='#ffffff';g.font='bold 34px Arial';
  const details=(error?.stack||error?.message||String(error||'Unknown error')).split('\n').slice(0,9);
  let y=154;
  for(const line of details){
    let remaining=String(line);
    while(remaining.length>54){
      g.fillText(remaining.slice(0,54),44,y);remaining=remaining.slice(54);y+=48;
      if(y>570)break;
    }
    if(y>570)break;
    g.fillText(remaining,44,y);y+=48;
  }
  g.fillStyle='#ffc5cd';g.font='26px Arial';
  g.fillText('Please report the error text shown above.',44,598);
  runtimeErrorTexture.needsUpdate=true;
  runtimeErrorPanel.visible=true;
  try{placeRuntimePanel();}catch(panelError){console.error('Could not position VR error panel:',panelError);}
  console.error('FootballSpree animation loop stopped:',error);
}
let animationError=null,vrDiagnosticUntil=0,vrDiagnosticFrames=0;
renderer.setAnimationLoop(now=>{
  if(animationError){
    try{placeRuntimePanel();renderer.render(scene,camera);}catch(renderError){console.error('Diagnostic render failed:',renderError);}
    return;
  }
  try{
    animate(now);
    if(renderer.xr.isPresenting&&now<vrDiagnosticUntil){
      vrDiagnosticFrames++;
      runtimeErrorContext.clearRect(0,0,1024,640);
      runtimeErrorContext.fillStyle='#08251b';runtimeErrorContext.fillRect(0,0,1024,640);
      runtimeErrorContext.strokeStyle='#65ffc0';runtimeErrorContext.lineWidth=12;runtimeErrorContext.strokeRect(8,8,1008,624);
      runtimeErrorContext.fillStyle='#a4ffd2';runtimeErrorContext.font='bold 56px Arial';
      runtimeErrorContext.fillText('VR RENDER LOOP RUNNING',44,112);
      runtimeErrorContext.fillStyle='#ffffff';runtimeErrorContext.font='34px Arial';
      runtimeErrorContext.fillText('If you can read this, the headset is',44,210);
      runtimeErrorContext.fillText('receiving 3D frames from the game.',44,260);
      runtimeErrorContext.fillText('Frames: '+vrDiagnosticFrames,44,340);
      runtimeErrorContext.fillText('This test disappears after 8 seconds.',44,410);
      runtimeErrorTexture.needsUpdate=true;
      runtimeErrorPanel.visible=true;placeRuntimePanel();
    }else if(!animationError&&runtimeErrorPanel.visible){
      runtimeErrorPanel.visible=false;
    }
  }catch(error){
    animationError=error;
    showRuntimeError(error);
    try{placeRuntimePanel();renderer.render(scene,camera);}catch(renderError){console.error('Could not render the in-headset error panel:',renderError);}
  }
});

const enterVRButton=document.createElement('button');
enterVRButton.type='button';
enterVRButton.textContent='ENTER VR';
enterVRButton.setAttribute('aria-label','Enter immersive VR');
enterVRButton.style.cssText='display:inline-flex;align-items:center;justify-content:center;min-width:180px;padding:15px 28px;border:0;border-radius:8px;background:#b8ff45;color:#07130c;font:800 16px/1.1 system-ui,sans-serif;letter-spacing:.08em;cursor:pointer;box-shadow:0 8px 24px #0006;';
host.replaceChildren(enterVRButton);
const explainXRError=e=>{const name=e?.name||'Error';const message=e?.message||'The headset browser did not provide more details.';status.textContent='VR could not start ('+name+'): '+message+' Check that this page is open in the Meta Quest Browser and allow VR access.';console.error('FootballSpree WebXR requestSession failed:',e);};
if(!navigator.xr){enterVRButton.disabled=true;enterVRButton.textContent='VR NOT AVAILABLE';enterVRButton.style.opacity='.55';status.textContent='WebXR is unavailable in this browser. Open FootballSpree in the Meta Quest Browser over HTTPS.';}
else{
  status.textContent='Checking headset VR support…';
  navigator.xr.isSessionSupported('immersive-vr').then(supported=>{
    if(!supported){enterVRButton.disabled=true;enterVRButton.textContent='VR NOT SUPPORTED';enterVRButton.style.opacity='.55';status.textContent='This browser or device does not support immersive VR. Open the game in the Meta Quest Browser.';}
    else status.textContent='Headset ready — press ENTER VR.';
  }).catch(explainXRError);
  enterVRButton.addEventListener('click',async()=>{
    if(enterVRButton.disabled||renderer.xr.isPresenting)return;
    enterVRButton.disabled=true;enterVRButton.textContent='STARTING VR…';status.textContent='Requesting VR session from the headset…';
    let session=null;
    try{
      session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor','hand-tracking']});
      // Determine the usable reference space by requesting it directly.
      // This avoids relying on browser-specific enabledFeatures collection types.
      let referenceSpaceType='local';
      try{
        await session.requestReferenceSpace('local-floor');
        referenceSpaceType='local-floor';
      }catch(referenceSpaceError){
        console.warn('local-floor unavailable; using local reference space:',referenceSpaceError);
      }
      renderer.xr.setReferenceSpaceType(referenceSpaceType);
      status.textContent='VR session ready — attaching 3D renderer ('+referenceSpaceType+')…';
      await renderer.xr.setSession(session);
      session.addEventListener('end',()=>{enterVRButton.disabled=false;enterVRButton.textContent='ENTER VR';},{once:true});
    }catch(e){
      // Do not leave the headset inside a session that Three.js failed to own.
      if(session){
        try{await session.end();}catch(endError){console.warn('Could not close the failed WebXR session:',endError);}
      }
      enterVRButton.disabled=false;enterVRButton.textContent='TRY ENTERING VR AGAIN';explainXRError(e);
    }
  });
}
addEventListener('keydown',event=>{if(event.code==='KeyD'){FOOTBALL_PHYSICS.debugCapsules=!FOOTBALL_PHYSICS.debugCapsules;updateFootDebugGeometry();}});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});renderer.xr.addEventListener('sessionstart',()=>{gameAudio.unlock();activeReferenceSpace=renderer.xr.getReferenceSpace();vrDiagnosticFrames=0;vrDiagnosticUntil=performance.now()+8000;runtimeErrorPanel.visible=true;document.querySelector('#launcher')?.classList.add('vr-entered');status.textContent='VR active — your controllers are your feet; touch the ball to kick. Left stick moves, right stick turns, Y opens menu.';});
renderer.xr.addEventListener('sessionend',()=>{document.querySelector('#launcher')?.classList.remove('vr-entered');status.textContent='Stadium ready — press Enter VR to play.';});
