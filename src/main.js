import './style.css';
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const $ = (id) => document.getElementById(id);
const ui = { rings:$('rings'), speed:$('speed'), boost:$('boost-meter'), intro:$('intro'), start:$('start'), duoStart:$('duo-start'), pause:$('pause-panel'), resume:$('resume'), finish:$('finish-panel'), final:$('final-score'), toast:$('toast'), status:$('status'), sound:$('sound-toggle'), loading:$('loading-note'), settings:$('settings-panel'), settingsDevice:$('settings-device'), settingsDescription:$('settings-description'), duoHud:$('duo-hud'), splitDivider:$('split-divider'), p1Speed:$('p1-speed'),p2Speed:$('p2-speed'),p1Rings:$('p1-rings'),p2Rings:$('p2-rings'),challengeHud:$('challenge-hud'),comboMeter:$('combo-meter'),ghostDelta:$('ghost-delta') };
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x3fa8d8);
scene.fog = new THREE.FogExp2(0x6fc7dc, 0.00135);
const camera = new THREE.PerspectiveCamera(62, innerWidth/innerHeight, .1, 1500);
camera.position.set(0,8,18);
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance', alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = .9;
renderer.useLegacyLights = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.info.autoReset = false;
$('viewport').appendChild(renderer.domElement);

// Cinematic post stack. A spatial SMAA resolve is deliberately used instead of
// accumulating TAA: this game has a fast-moving camera, where temporal history
// can leave visible trails on mobile GPUs.
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,camera));
// Bloom only catches true highlights (sun glints, emissive accents):
// a low threshold turned the whole toy track into a white flare.
const bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.16,.28,1.05);
composer.addPass(bloomPass);
const velocityBlurPass = new ShaderPass({
 uniforms:{tDiffuse:{value:null},velocity:{value:new THREE.Vector2(0,0)},strength:{value:.55}},
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
 fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 velocity;uniform float strength;varying vec2 vUv;void main(){vec2 v=velocity*strength;vec4 c=texture2D(tDiffuse,vUv)*.28;c+=texture2D(tDiffuse,vUv-v*.5)*.24;c+=texture2D(tDiffuse,vUv+v*.5)*.24;c+=texture2D(tDiffuse,vUv-v)*.12;c+=texture2D(tDiffuse,vUv+v)*.12;gl_FragColor=c;}`
});
composer.addPass(velocityBlurPass);
// OutputPass applies ACES tone mapping + sRGB conversion at the end of
// the composer chain. Without it the post stack displayed linear HDR
// values directly: washed sky/sea and a blown-out white track centre.
composer.addPass(new OutputPass());
const smaaPass = new SMAAPass(innerWidth*renderer.getPixelRatio(),innerHeight*renderer.getPixelRatio());
composer.addPass(smaaPass);
let postEnabled=true,previousCameraPosition=camera.position.clone(),previousCameraTime=performance.now();
const pmremGenerator=new THREE.PMREMGenerator(renderer);pmremGenerator.compileEquirectangularShader();
const fallbackEnv=pmremGenerator.fromScene(new RoomEnvironment(),.04);
scene.environment=fallbackEnv.texture;
scene.environmentIntensity=.45;
new RGBELoader().setDataType(THREE.HalfFloatType).load(
 import.meta.env.BASE_URL+'assets/hdri/studio_small_09_1k.hdr',
 hdr=>{hdr.mapping=THREE.EquirectangularReflectionMapping;const env=pmremGenerator.fromEquirectangular(hdr);scene.environment=env.texture;hdr.dispose();fallbackEnv.texture.dispose();fallbackEnv.dispose();},
 undefined,()=>{console.warn('HDRI indisponible : environnement studio procédural conservé.')}
);
scene.add(new THREE.HemisphereLight(0xc9f7ff,0x35636a,.75));
const sun = new THREE.DirectionalLight(0xfff1d0,2.0);
sun.position.set(-80,130,50); sun.castShadow=true;
sun.shadow.mapSize.set(1536,1536);
sun.shadow.camera.left=-90; sun.shadow.camera.right=90; sun.shadow.camera.top=90; sun.shadow.camera.bottom=-90;
sun.shadow.bias=-0.00015; scene.add(sun);
const fill = new THREE.DirectionalLight(0x5de9e2,.35); fill.position.set(80,35,-90); scene.add(fill);

// Real-time sky dome: no image plate or static background.
const skyGeo=new THREE.SphereGeometry(980,32,20);
const skyMat=new THREE.ShaderMaterial({
 side:THREE.BackSide,depthWrite:false,
 uniforms:{sunDir:{value:new THREE.Vector3(-.55,.62,-.55).normalize()},horizon:{value:new THREE.Color(0x8fd8e8)},zenith:{value:new THREE.Color(0x147fc4)}},
 vertexShader:`varying vec3 vDir; void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
 fragmentShader:`varying vec3 vDir;uniform vec3 sunDir;uniform vec3 horizon;uniform vec3 zenith;void main(){float h=max(vDir.y,0.0);vec3 c=mix(horizon,zenith,smoothstep(0.0,.82,h));float glow=pow(max(dot(normalize(vDir),normalize(sunDir)),0.0),48.0);c+=vec3(1.0,.72,.42)*glow*.18;gl_FragColor=vec4(c,1.0);}`
});
const sky=new THREE.Mesh(skyGeo,skyMat);sky.renderOrder=-10;scene.add(sky);

const sunBall = new THREE.Mesh(new THREE.SphereGeometry(8,24,16),new THREE.MeshBasicMaterial({color:0xffd27a}));
sunBall.position.set(-145,105,-260); scene.add(sunBall);

const mat = (color,roughness=.7,metalness=0,extra={}) => new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});
const materials = {
  road:new THREE.MeshPhysicalMaterial({color:0xf45f00,roughness:.42,metalness:.02,clearcoat:.35,clearcoatRoughness:.38}), edge:mat(0x9bd5ca,.52,.22), rail:mat(0xffb35e,.3,.68),
  rock:mat(0x547f78,.94,.02), rockDark:mat(0x315e61,.98,.02), foliage:mat(0x32a98d,.88,0), leaf:mat(0x78d5a5,.84,0),
  coral:mat(0xff765f,.38,.12), white:mat(0xf1f0df,.3,.12), dark:mat(0x102e3e,.28,.2),
  gold:mat(0xffc64f,.24,.68), cyan:mat(0x61ffe7,.22,.28,{emissive:0x0b9e91,emissiveIntensity:.9}),
  water:null
};

const waterGeo=new THREE.PlaneGeometry(8200,8200,1,1);
const waterMat=new THREE.ShaderMaterial({
  uniforms:{time:{value:0},waterA:{value:new THREE.Color(0x043f50)},waterB:{value:new THREE.Color(0x14c7c1)}},
  vertexShader:`varying vec2 vUv; varying vec3 vWorld; void main(){vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform float time;uniform vec3 waterA;uniform vec3 waterB; varying vec2 vUv; varying vec3 vWorld; void main(){float a=sin(vWorld.x*.035+time*.65)*.035+sin(vWorld.z*.04-time*.4)*.025; float wave=sin(vWorld.x*.12+vWorld.z*.08+time*1.5)*.018; vec3 c=mix(waterA,waterB,clamp(.42+a+wave,0.0,1.0)); float glint=pow(max(0.0,sin(vWorld.x*.23+vWorld.z*.19+time*2.0)),18.0)*.08; gl_FragColor=vec4(c+glint,1.0);}`,
});
const water=new THREE.Mesh(waterGeo,waterMat); water.rotation.x=-Math.PI/2; water.position.y=-20; scene.add(water);

// A 3x longer route with four vertical loopings and broad alternating banked turns.
const COURSE_END=-7350;
const routeX=z=>{const f=Math.abs(z)/Math.abs(COURSE_END);return Math.sin(f*12.5)*27+Math.sin(f*4.1+1.1)*12+Math.sin(f*1.65)*8;};
const routeY=z=>{const f=Math.abs(z)/Math.abs(COURSE_END);return 4+Math.sin(f*17.5)*3.4+Math.sin(f*6.2)*2.4;};
const trackPoints=[];
for(let z=0;z>=-145;z-=8)trackPoints.push(new THREE.Vector3(routeX(z),routeY(z),z));
// Loop bottom sits exactly on the route height at its z: a fixed centre
// height left loops 2-4 starting 2-4 units above the road (visible step).
const loopSpecs=[-169,-2200,-4400,-6600].map(z=>({x:routeX(z),z,y:routeY(z)+23,r:23}));
const smooth01=q=>{q=clamp(q,0,1);return q*q*(3-2*q);};
// Approach points blend from the wandering route into the loop entry
// (position and flat tangent) over the last 120 units, so there is no
// kink where the dense loop samples take over from the 10-unit route steps.
function loopApproachPoint(loop,z){
 const blend=smooth01((120-(z-loop.z))/120);
 return new THREE.Vector3(
  THREE.MathUtils.lerp(routeX(z),loop.x,blend),
  THREE.MathUtils.lerp(routeY(z),loop.y-loop.r,blend),
  z
 );
}
const LOOP_EXIT_LATERAL=22;
function appendLoop(loop){
 // A vertical loop with a lateral (X) exit offset. Keeping forward progress
 // in Z avoids stretching the loop along the driving direction.
 for(let i=0;i<=192;i++){
  const progress=i/192,a=progress*Math.PI*2;
  trackPoints.push(new THREE.Vector3(loop.x+LOOP_EXIT_LATERAL*progress,loop.y-loop.r*Math.cos(a),loop.z-loop.r*Math.sin(a)));
 }
}
function appendLoopExit(loop){
 // Blend the offset exit back into the normal route over a broad, smooth
 // lead-out (smoothstep, so the tangent is flat at both ends of the blend).
 const exitX=loop.x+LOOP_EXIT_LATERAL,exitY=loop.y-loop.r;
 for(let k=1;k<=16;k++){
  const q=k/16,z=loop.z-80*q,blend=smooth01(q);
  trackPoints.push(new THREE.Vector3(
   THREE.MathUtils.lerp(exitX,routeX(z),blend),
   THREE.MathUtils.lerp(exitY,routeY(z),blend),
   z
  ));
 }
}
let previousZ=-145;
for(const loop of loopSpecs){
 let lastApproachZ=previousZ;
 for(let z=previousZ-10;z>loop.z;z-=10){trackPoints.push(loopApproachPoint(loop,z));lastApproachZ=z;}
 // Denser samples near the entry match the loop's own sample spacing.
 for(const d of [48,32,20,12,6])if(lastApproachZ>loop.z+d)trackPoints.push(loopApproachPoint(loop,loop.z+d));
 appendLoop(loop);
 appendLoopExit(loop);
 previousZ=loop.z-80;
}
for(let z=previousZ-10;z>=COURSE_END;z-=10)trackPoints.push(new THREE.Vector3(routeX(z),routeY(z),z));
const curve=new THREE.CatmullRomCurve3(trackPoints,false,'centripetal',.5);
const trackLength=curve.getLength(), segs=5400, frames=curve.computeFrenetFrames(segs,false);
const centers=[], normals=[], binormals=[];
const frameSign=frames.normals[0].y<0?-1:1;
const loopFrameSamples=loopSpecs.map(loop=>Array.from({length:193},(_,i)=>{
 const progress=i/192,a=progress*Math.PI*2;
 return {
  progress,
  point:new THREE.Vector3(loop.x+LOOP_EXIT_LATERAL*progress,loop.y-loop.r*Math.cos(a),loop.z-loop.r*Math.sin(a)),
  inward:new THREE.Vector3(0,Math.cos(a),Math.sin(a))
 };
}));
for(let i=0;i<=segs;i++){
 const u=i/segs,p=curve.getPointAt(u),t=curve.getTangentAt(u).normalize();
 // Keep the roadway upright outside the vertical loopings. The raw
 // Frenet frame can retain accumulated roll after a full 360° loop, which
 // made every following section look permanently banked on the camera.
 const worldUp=new THREE.Vector3(0,1,0);
 let n=worldUp.clone().addScaledVector(t,-worldUp.dot(t));
 if(n.lengthSq()<.04)n=frames.normals[i].clone().multiplyScalar(frameSign);
 else n.normalize();
 let b=new THREE.Vector3().crossVectors(t,n).normalize();
 n.crossVectors(b,t).normalize();
 // Find the closest authored point on each helical loop. Using the nearest
 // sample preserves the 0..2π phase at the exit; deriving the phase from
 // atan2(z,y) wrapped the final sample back to the entrance angle.
 let bestDistanceSq=16,bestLoop=null,bestSample=null;
 for(let li=0;li<loopFrameSamples.length;li++){
  const samples=loopFrameSamples[li];
  for(let j=0;j<samples.length;j++){
   const sample=samples[j],d=p.distanceToSquared(sample.point);
   if(d<bestDistanceSq){bestDistanceSq=d;bestLoop=loopSpecs[li];bestSample=sample;}
  }
 }
 if(bestLoop&&bestSample){
  const radial=bestSample.inward.clone();
  radial.addScaledVector(t,-radial.dot(t)).normalize();
  n.copy(radial);
  b.crossVectors(t,n).normalize();
  n.crossVectors(b,t).normalize();
 }
 centers.push(p);
 normals.push(n);
 binormals.push(b);
}
function makeRibbon(half=5.8,normalOffset=.02){
 const positions=[],uvs=[],indices=[];
 for(let i=0;i<=segs;i++){const c=centers[i],b=binormals[i],n=normals[i]; for(let j=0;j<=4;j++){const v=j/4*2-1; const p=c.clone().addScaledVector(b,v*half).addScaledVector(n,normalOffset); positions.push(p.x,p.y,p.z); uvs.push(v*.5+.5,i/28);}}
 for(let i=0;i<segs;i++)for(let j=0;j<4;j++){const a=i*5+j,b=a+5;indices.push(a,a+1,b,b,a+1,b+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
const road=new THREE.Mesh(makeRibbon(),materials.road);road.receiveShadow=true;road.castShadow=true;scene.add(road);
/* v0.4.0 toy-track lot (original, no brand asset): cream centre guide stripe,
   glossy orange loop rings and plastic support pillars so the suspended
   course reads as a miniature toy set. Visual only, gameplay unchanged. */
const toyStripe=new THREE.Mesh(makeRibbon(.55,.07),mat(0xfff3d6,.32,.08));toyStripe.receiveShadow=true;scene.add(toyStripe);
function makeSideBand(offset,half,normalOffset,material){
 const positions=[],indices=[];
 for(let i=0;i<=segs;i++){const c=centers[i],b=binormals[i],n=normals[i];
  for(const v of [-half,half]){const q=c.clone().addScaledVector(b,offset+v).addScaledVector(n,normalOffset);positions.push(q.x,q.y,q.z);}}
 for(let i=0;i<segs;i++){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();
 const m=new THREE.Mesh(g,material);m.receiveShadow=true;scene.add(m);return m;
}
const toyBandMat=mat(0xff6a00,.26,.15);
makeSideBand(-4.85,.85,.06,toyBandMat);makeSideBand(4.85,.85,.06,toyBandMat);
const toyOrange=mat(0xff6a00,.24,.18),toyBlue=mat(0x1464d2,.3,.14);
for(const loop of loopSpecs){
 const ring=new THREE.Mesh(new THREE.TorusGeometry(loop.r+.7,.42,10,72),toyOrange);
 ring.position.set(loop.x+LOOP_EXIT_LATERAL/2,loop.y,loop.z);ring.rotation.y=Math.PI/2;ring.castShadow=true;scene.add(ring);
 const inner=new THREE.Mesh(new THREE.TorusGeometry(loop.r-.55,.16,8,72),mat(0xffe9c9,.3,.1));
 inner.position.copy(ring.position);inner.rotation.y=Math.PI/2;scene.add(inner);
}
{
 const pillarGeo=new THREE.CylinderGeometry(.85,1.25,1,10);
 const spots=[];
 for(let i=120;i<segs-80;i+=150){
  const c=centers[i];
  if(loopSpecs.some(loop=>Math.abs(c.z-loop.z)<70))continue;
  if(c.y<-2)continue;
  spots.push(c);
 }
 const pillars=new THREE.InstancedMesh(pillarGeo,toyBlue,spots.length);
 const caps=new THREE.InstancedMesh(new THREE.CylinderGeometry(2.4,2.4,.55,12),toyOrange,spots.length);
 const d=new THREE.Object3D();
 spots.forEach((c,i)=>{
  const h=c.y+20;
  d.position.set(c.x,c.y-h/2,c.z);d.scale.set(1,h,1);d.rotation.set(0,0,0);d.updateMatrix();pillars.setMatrixAt(i,d.matrix);
  d.position.set(c.x,c.y-.45,c.z);d.scale.set(1,1,1);d.updateMatrix();caps.setMatrixAt(i,d.matrix);
 });
 pillars.instanceMatrix.needsUpdate=true;caps.instanceMatrix.needsUpdate=true;
 pillars.castShadow=true;scene.add(pillars,caps);
}
function tubeAlong(offset,width,material){
 const radial=8,positions=[],indices=[];
 // Build rails directly from the road's sampled frames. A second spline here
 // used to cut across loop entrances/exits instead of following the roadway.
 for(let i=0;i<=segs;i++){
  const c=centers[i].clone().addScaledVector(binormals[i],offset).addScaledVector(normals[i],.38);
  for(let j=0;j<radial;j++){
   const a=j/radial*Math.PI*2;
   const p=c.clone().addScaledVector(binormals[i],Math.cos(a)*width).addScaledVector(normals[i],Math.sin(a)*width);
   positions.push(p.x,p.y,p.z);
  }
 }
 for(let i=0;i<segs;i++)for(let j=0;j<radial;j++){
  const a=i*radial+j,b=i*radial+(j+1)%radial,c=(i+1)*radial+j,d=(i+1)*radial+(j+1)%radial;
  indices.push(a,b,c,b,d,c);
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 g.setIndex(indices);g.computeVertexNormals();
 const m=new THREE.Mesh(g,material);m.castShadow=true;scene.add(m);return m;
}
tubeAlong(-5.82,.42,mat(0xffd34e,.22,.12));tubeAlong(5.82,.42,mat(0xffd34e,.22,.12));
/* v0.5.0 full toy-track set (original): raised orange side walls, yellow
   top rails, visible segment connectors and giant playroom props. */
function makeToyWall(offset){
 const positions=[],indices=[];
 for(let i=0;i<=segs;i++){const c=centers[i],b=binormals[i],n=normals[i];
  const base=c.clone().addScaledVector(b,offset).addScaledVector(n,.02);
  const top=c.clone().addScaledVector(b,offset).addScaledVector(n,1.05);
  positions.push(base.x,base.y,base.z,top.x,top.y,top.z);}
 for(let i=0;i<segs;i++){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();
 const m=new THREE.Mesh(g,new THREE.MeshPhysicalMaterial({color:0xf45f00,roughness:.4,metalness:.02,clearcoat:.35,clearcoatRoughness:.36,side:THREE.DoubleSide}));
 m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;
}
makeToyWall(-5.82);makeToyWall(5.82);
{
 const jointGeo=new THREE.BoxGeometry(11.9,.18,.72);
 const jointMats=[mat(0xffe45e,.28,.08),mat(0xfff6df,.3,.05),mat(0x1464d2,.28,.1),mat(0xff315f,.28,.08)];
 const joints=[];
 for(let i=90;i<segs-40;i+=135)joints.push(i);
 joints.forEach((idx,k)=>{
  const u=idx/segs,f={p:centers[idx],n:normals[idx],b:binormals[idx],t:curve.getTangentAt(u).normalize()};
  const joint=new THREE.Mesh(jointGeo,jointMats[k%jointMats.length]);
  joint.position.copy(f.p).addScaledVector(f.n,.13);
  joint.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.b,f.n,f.t.clone().negate()));
  joint.castShadow=true;joint.receiveShadow=true;scene.add(joint);
 });
 const blockGeo=new THREE.BoxGeometry(1,1,1);
 const blockMats=[0xff315f,0x1464d2,0xffd34e,0x19c37d,0xb66bff,0xff7a1a].map(c=>mat(c,.3,.05));
 const blocks=new THREE.InstancedMesh(blockGeo,blockMats[0],90);
 const bd=new THREE.Object3D(),bc=new THREE.Color();
 for(let i=0;i<90;i++){
  const z=-80-i*82,side=i%2?1:-1,s=5+(i%4)*1.7;
  bd.position.set(routeX(z)+side*(24+(i%5)*4),-8+s*.32,z);
  bd.scale.set(s,s*.72,s);bd.rotation.set(0,i*.37,(i%3-1)*.06);bd.updateMatrix();
  blocks.setMatrixAt(i,bd.matrix);blocks.setColorAt(i,bc.setHex([0xff315f,0x1464d2,0xffd34e,0x19c37d,0xb66bff,0xff7a1a][i%6]));
 }
 blocks.instanceMatrix.needsUpdate=true;if(blocks.instanceColor)blocks.instanceColor.needsUpdate=true;
 blocks.castShadow=true;blocks.receiveShadow=true;scene.add(blocks);
 const pencilBody=new THREE.CylinderGeometry(.9,.9,24,12),pencilTip=new THREE.ConeGeometry(.9,3.2,12);
 const pencils=new THREE.InstancedMesh(pencilBody,mat(0xffc21c,.34,.04),36);
 const tips=new THREE.InstancedMesh(pencilTip,mat(0xf2d2a0,.55,0),36);
 for(let i=0;i<36;i++){
  const z=-180-i*205,side=i%2?1:-1,x=routeX(z)+side*31;
  bd.position.set(x,-2,z);bd.scale.set(1,1,1);bd.rotation.set(.5,i*.4,side*.72);bd.updateMatrix();pencils.setMatrixAt(i,bd.matrix);
  bd.position.set(x+side*8.2,3.8,z-5.5);bd.rotation.set(.5,i*.4,side*.72-Math.PI);bd.updateMatrix();tips.setMatrixAt(i,bd.matrix);
 }
 pencils.instanceMatrix.needsUpdate=true;tips.instanceMatrix.needsUpdate=true;
 pencils.castShadow=true;tips.castShadow=true;scene.add(pencils,tips);
}


// Ground-level arcade-style left/right forks. The elevated decorative
// bridges are removed: these lanes stay on the road plane and can be driven.
const forkZones=[-1120,-3280,-5480];
function findTrackUAtZ(targetZ){
 let bestU=0,best=Infinity;
 for(let i=0;i<=segs;i++){
  const u=i/segs,d=Math.abs(curve.getPointAt(u).z-targetZ);
  if(d<best){best=d;bestU=u;}
 }
 return bestU;
}
function buildGroundFork(centerU,side){
 const span=.0145,steps=112,half=5.45,positions=[],uvs=[],indices=[],edgePoints=[];
 for(let i=0;i<=steps;i++){
  const q=i/steps,u=clamp(centerU-span+2*span*q,0,1);
  const f=at(u);
  const smooth=Math.sin(Math.PI*q);
  const offset=side*10.2*smooth;
  const center=f.p.clone().addScaledVector(f.b,offset).addScaledVector(f.n,.055);
  edgePoints.push(center.clone().addScaledVector(f.b,side*half).addScaledVector(f.n,.34));
  for(let j=0;j<=4;j++){
   const v=j/4*2-1,p=center.clone().addScaledVector(f.b,v*half);
   positions.push(p.x,p.y,p.z);uvs.push(j/4,i/10);
  }
 }
 for(let i=0;i<steps;i++)for(let j=0;j<4;j++){
  const a=i*5+j,b=a+5;indices.push(a,a+1,b,b,a+1,b+1);
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
 geo.setIndex(indices);geo.computeVertexNormals();
 const deck=new THREE.Mesh(geo,materials.road);deck.receiveShadow=true;deck.castShadow=true;scene.add(deck);
 const edgePath=new THREE.CatmullRomCurve3(edgePoints,false,'centripetal',.5);
 const rail=new THREE.Mesh(new THREE.TubeGeometry(edgePath,steps,.16,7,false),materials.rail);
 rail.castShadow=true;scene.add(rail);
}
const forkCenterUs=[];
for(const z of forkZones){
 const u=findTrackUAtZ(z);forkCenterUs.push(u);
 buildGroundFork(u,-1);
 buildGroundFork(u,1);
}
// The drivable width follows the visible roadway: the main deck alone
// outside fork zones, widening smoothly only where a fork deck exists.
// Vehicle half-width is about 1.15, road half-width 5.8, fork outer edge 15.65.
function lateralLimitAt(u){
 let limit=4.65;
 for(const centerU of forkCenterUs){
  const q=(u-(centerU-.0145))/(2*.0145);
  if(q>0&&q<1)limit=Math.max(limit,4.65+9.85*Math.sin(Math.PI*q));
 }
 return limit;
}

function at(u){const v=clamp(u,0,1),x=v*segs,i=Math.min(segs-1,Math.floor(x)),a=x-i,t=curve.getTangentAt(v).normalize(),p=curve.getPointAt(v),n=normals[i].clone().lerp(normals[i+1],a);n.addScaledVector(t,-n.dot(t)).normalize();const b=new THREE.Vector3().crossVectors(t,n).normalize();n.crossVectors(b,t).normalize();return {p,n,b,t};}
function placeOnTrack(u,lateral=0,normalOffset=0){const f=at(u);return f.p.addScaledVector(f.b,lateral).addScaledVector(f.n,normalOffset);}

const islandMat=materials.rock;
const islandGeo=new THREE.IcosahedronGeometry(1,2), islandPos=islandGeo.attributes.position;
for(let i=0;i<islandPos.count;i++){const v=new THREE.Vector3().fromBufferAttribute(islandPos,i);const n=Math.sin(v.x*8)*Math.cos(v.z*7)*.075;v.multiplyScalar(1+n);islandPos.setXYZ(i,v.x,v.y,v.z);}
islandGeo.computeVertexNormals();
const islandCount=185,islandMesh=new THREE.InstancedMesh(islandGeo,islandMat,islandCount);
const capMesh=new THREE.InstancedMesh(new THREE.CylinderGeometry(8.5,10,1.1,10),materials.foliage,islandCount);
const bushMesh=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),materials.leaf,islandCount*5);
const islandDummy=new THREE.Object3D();
for(let i=0;i<islandCount;i++){
 const z=-25-i*39,side=i%2?1:-1,s=.75+(i%4)*.24,x=routeX(z)+side*(44+Math.abs(Math.sin(i*3))*14),y=-8+Math.sin(i*2)*4;
 islandDummy.position.set(x,y,z);islandDummy.scale.set(12*s,7*s,10*s);islandDummy.rotation.set(0,Math.sin(i)*.12,0);islandDummy.updateMatrix();islandMesh.setMatrixAt(i,islandDummy.matrix);
 islandDummy.position.set(x,y+6.2*s,z);islandDummy.scale.set(s,.5*s,s);islandDummy.rotation.set(0,0,0);islandDummy.updateMatrix();capMesh.setMatrixAt(i,islandDummy.matrix);
 for(let j=0;j<5;j++){islandDummy.position.set(x+Math.sin(j*8+i)*6*s,y+(7+Math.sin(j*2)*.7)*s,z+Math.cos(j*7+i)*5*s);islandDummy.scale.set(2.6*s,1.4*s,2.4*s);islandDummy.rotation.set(j*.18,j*.7,0);islandDummy.updateMatrix();bushMesh.setMatrixAt(i*5+j,islandDummy.matrix);}
}
islandMesh.instanceMatrix.needsUpdate=true;capMesh.instanceMatrix.needsUpdate=true;bushMesh.instanceMatrix.needsUpdate=true;
islandMesh.castShadow=true;islandMesh.receiveShadow=true;scene.add(islandMesh,capMesh,bushMesh);
const rockGeo=new THREE.IcosahedronGeometry(1,1);
const rocks=new THREE.InstancedMesh(rockGeo,materials.rockDark,760);
const dummy=new THREE.Object3D();
for(let i=0;i<760;i++){const z=-Math.random()*Math.abs(COURSE_END)-10,side=Math.random()<.5?-1:1;dummy.position.set(routeX(z)+side*(30+Math.random()*72),-7+Math.random()*5,z);dummy.scale.set(2+Math.random()*8,3+Math.random()*13,2+Math.random()*9);dummy.rotation.set(Math.random(),Math.random()*6,Math.random());dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);}
rocks.instanceMatrix.needsUpdate=true;rocks.castShadow=true;scene.add(rocks);

// Soft 3D cloud clusters: instanced, fully dynamic scene geometry.
const cloudGeo=new THREE.SphereGeometry(1,10,7);
const cloudMat=new THREE.MeshBasicMaterial({color:0xf2fcff,transparent:true,opacity:.48,depthWrite:false});
const cloudCount=430,clouds=new THREE.InstancedMesh(cloudGeo,cloudMat,cloudCount);
for(let i=0;i<cloudCount;i++){const z=-Math.random()*Math.abs(COURSE_END)-25;dummy.position.set((Math.random()-.5)*300,45+Math.random()*62,z);const s=3+Math.random()*9;dummy.scale.set(s*1.8,s*.55,s*.8);dummy.rotation.set(Math.random()*.15,Math.random()*6,Math.random()*.15);dummy.updateMatrix();clouds.setMatrixAt(i,dummy.matrix);}
clouds.instanceMatrix.needsUpdate=true;scene.add(clouds);


// Wind palms and bright coastal plants, instanced to keep draw calls low.
const palmTrunk=new THREE.CylinderGeometry(.12,.32,7,7), leafGeo=new THREE.ConeGeometry(.42,5.4,5);
const palmCount=220,palmTrunks=new THREE.InstancedMesh(palmTrunk,mat(0x8c7151),palmCount);
const palmLeaves=new THREE.InstancedMesh(leafGeo,materials.foliage,palmCount*6);
const palmDummy=new THREE.Object3D();
for(let i=0;i<palmCount;i++){
 const z=-Math.random()*Math.abs(COURSE_END),side=Math.random()<.5?-1:1,x=routeX(z)+side*(25+Math.random()*38),lean=(Math.random()-.5)*.14;
 palmDummy.position.set(x,1.5,z);palmDummy.rotation.set(0,0,lean);palmDummy.scale.set(1,1,1);palmDummy.updateMatrix();palmTrunks.setMatrixAt(i,palmDummy.matrix);
 for(let k=0;k<6;k++){palmDummy.position.set(x,5,z);palmDummy.rotation.set(.25,0,Math.PI/2+k*Math.PI/3);palmDummy.scale.set(.7,.85,.7);palmDummy.updateMatrix();palmLeaves.setMatrixAt(i*6+k,palmDummy.matrix);}
}
palmTrunks.instanceMatrix.needsUpdate=true;palmLeaves.instanceMatrix.needsUpdate=true;scene.add(palmTrunks,palmLeaves);

// Original hero: PIP, a compact coral-and-ivory crawler bot with expressive cyan visor.
const hero=new THREE.Group();
const torso=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),materials.white);torso.scale.set(1.25,1.05,.82);torso.position.y=1.35;torso.castShadow=true;hero.add(torso);
const crown=new THREE.Mesh(new THREE.SphereGeometry(1,32,24,0,Math.PI*2,0,Math.PI*.52),materials.coral);crown.scale.set(1.24,.62,.83);crown.position.set(0,1.92,0);hero.add(crown);
const visor=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),materials.dark);visor.scale.set(.92,.48,.17);visor.position.set(0,1.52,.76);hero.add(visor);
function eye(x){const e=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.29,5,10),materials.cyan);e.position.set(x,1.55,.91);e.rotation.z=x<0?-.12:.12;hero.add(e);}
eye(-.34);eye(.34);
const cheek=new THREE.Mesh(new THREE.SphereGeometry(.22,16,12),materials.coral);cheek.scale.set(1,.48,.45);cheek.position.set(0,.92,.72);hero.add(cheek);
const antenna=new THREE.Group();antenna.position.set(.2,2.38,0);const stalk=new THREE.Mesh(new THREE.CylinderGeometry(.055,.075,.65,10),materials.dark);stalk.position.y=.28;stalk.rotation.z=-.2;antenna.add(stalk);const orb=new THREE.Mesh(new THREE.SphereGeometry(.19,20,16),new THREE.MeshStandardMaterial({color:0xffb344,emissive:0xff6a16,emissiveIntensity:1.4,roughness:.2}));orb.position.set(-.06,.62,0);antenna.add(orb);hero.add(antenna);
const scarf=new THREE.Mesh(new THREE.PlaneGeometry(1.9,.65,12,4),new THREE.MeshStandardMaterial({color:0x16b9ad,side:THREE.DoubleSide,roughness:.62}));scarf.position.set(-1.25,1.95,-.2);scarf.rotation.y=-.3;scarf.rotation.x=-.25;hero.add(scarf);
const treadMat=mat(0x1d303b,.82,.22), wheelMat=mat(0xc27d4b,.38,.65);
const treads=[];
for(const side of [-1,1]){const tread=new THREE.Mesh(new THREE.CapsuleGeometry(.43,.75,5,12),treadMat);tread.rotation.z=Math.PI/2;tread.scale.set(1.1,.78,.8);tread.position.set(side*1.0,.48,0);tread.castShadow=true;hero.add(tread);treads.push(tread);
 for(let w=0;w<3;w++){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.23,.23,.17,16),wheelMat);wheel.rotation.z=Math.PI/2;wheel.position.set(side*1.05,.45,(w-1)*.43);hero.add(wheel);}}
hero.scale.setScalar(.92);scene.add(hero);
const hero2=hero.clone(true);hero2.traverse(o=>{if(o.isMesh){o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;o.visible=true;}});hero2.scale.setScalar(.92);hero2.renderOrder=1;scene.add(hero2);hero2.visible=false;

/* Collectible-style miniature racer: glossy toy body, cockpit, stripes and chunky wheels. */
function buildToyCar(color=0xff263f){
 const car=new THREE.Group();
 const shell=mat(color,.3,.35,{clearcoat:.55,clearcoatRoughness:.28});
 const glass=mat(0x102b42,.14,.42,{metalness:.28});
 const rubber=mat(0x101820,.86,.05);
 const alloy=mat(0xdce9ef,.2,.82);
 const gold=mat(0xffd34e,.24,.68,{emissive:0x5b3100,emissiveIntensity:.22});
 const add=(geo,material,x,y,z,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;car.add(o);return o;};
 add(new THREE.BoxGeometry(1.95,.48,3.55),shell,0,.68,0);
 add(new THREE.BoxGeometry(1.72,.34,1.35),shell,0,.99,-.48);
 add(new THREE.BoxGeometry(1.38,.55,1.18),glass,0,1.16,.22,.98,1,1);
 add(new THREE.BoxGeometry(1.82,.12,.58),shell,0,.94,1.28);
 add(new THREE.BoxGeometry(1.78,.13,.5),shell,0,.91,-1.47);
 add(new THREE.BoxGeometry(2.18,.12,.16),gold,0,.93,-1.63);
 add(new THREE.BoxGeometry(.16,.08,2.2),gold,-.53,.94,-.02);
 add(new THREE.BoxGeometry(.16,.08,2.2),gold,.53,.94,-.02);
 for(const side of [-1,1]){
  add(new THREE.BoxGeometry(.12,.2,1.95),gold,side*.91,.72,0);
  for(const z of [-1.12,1.12]){
   const rear=z<0,r=rear?.56:.4;
   const tire=add(new THREE.CylinderGeometry(r,r,.34,22),rubber,side*1.04,r,z);
   tire.rotation.z=Math.PI/2;
   const hub=add(new THREE.CylinderGeometry(r*.52,r*.52,.355,16),alloy,side*1.04,r,z);
   hub.rotation.z=Math.PI/2;
   const cap=add(new THREE.CylinderGeometry(.1,.1,.37,12),gold,side*1.04,r,z);
   cap.rotation.z=Math.PI/2;
  }
  const exhaust=add(new THREE.CylinderGeometry(.09,.11,.55,12),alloy,side*.62,.42,-1.95);
  exhaust.rotation.x=Math.PI/2;
 }
 for(const x of [-.62,.62])add(new THREE.BoxGeometry(.34,.15,.12),mat(0xfff1b1,.2,.15,{emissive:0xff9b32,emissiveIntensity:.8}),x,.72,1.79);
 add(new THREE.BoxGeometry(.46,.13,.12),mat(0xff243b,.25,.1,{emissive:0xc90022,emissiveIntensity:.8}),0,.72,-1.81);
 car.scale.setScalar(.92);
 return car;
}
const toyCar=buildToyCar(0xff263f);scene.add(toyCar);toyCar.visible=false;
const toyCar2=toyCar.clone(true);toyCar2.traverse(o=>{if(o.isMesh&&o.material?.color){o.material=o.material.clone();o.material.color.set(0x167bff);}});scene.add(toyCar2);toyCar2.visible=false;
function recolorCar(source,color){const clone=source.clone(true);clone.traverse(o=>{if(o.isMesh&&o.material?.color){o.material=o.material.clone();o.material.color.set(color);}});scene.add(clone);clone.visible=false;return clone;}
const neonCar=recolorCar(toyCar,0x12d9ff),neonCar2=recolorCar(toyCar2,0x12d9ff),frostCar=recolorCar(toyCar,0xa9eaff),frostCar2=recolorCar(toyCar2,0xa9eaff);
const vehicleSets=[[toyCar,neonCar,frostCar],[toyCar2,neonCar2,frostCar2]];
const ghostActor=buildToyCar(0x55f4ff);ghostActor.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.28;o.material.depthWrite=false;o.material.emissive?.setHex(0x087d91);}});scene.add(ghostActor);ghostActor.visible=false;
const GHOST_SAMPLE_STEP=.12;let ghostSamples=[],ghostPlayback=[],ghostSampleClock=0,ghostBestTime=Infinity;
let selectedVehicle='car';
function vehicleFor(player){return selectedVehicle==='pip'?(player===0?hero:hero2):vehicleSets[player][({car:0,neon:1,frost:2})[selectedVehicle]??0];}
function syncVehicleVisibility(p1=true,p2=false){
 hero.visible=selectedVehicle==='pip'&&p1;hero2.visible=selectedVehicle==='pip'&&p2;if(hero2.visible)hero2.traverse(o=>{if(o.isMesh)o.visible=true;});
 for(let i=0;i<3;i++){vehicleSets[0][i].visible=selectedVehicle!=='pip'&&i===({car:0,neon:1,frost:2})[selectedVehicle]&&p1;vehicleSets[1][i].visible=selectedVehicle!=='pip'&&i===({car:0,neon:1,frost:2})[selectedVehicle]&&p2;}
}
function setVehicle(kind){
 selectedVehicle=['pip','car','neon','frost'].includes(kind)?kind:'pip';syncVehicleVisibility(true,gameMode==='duo');
 document.querySelectorAll('[data-vehicle]').forEach(b=>{b.classList.toggle('active',b.dataset.vehicle===selectedVehicle);b.setAttribute('aria-pressed',String(b.dataset.vehicle===selectedVehicle));});
 try{$('identity-summary').textContent='👤 '+identityLabel();}catch(e){}
}
document.querySelectorAll('[data-vehicle]').forEach(b=>b.addEventListener('click',()=>setVehicle(b.dataset.vehicle)));

const camera2=new THREE.PerspectiveCamera(62,Math.max(.5,innerWidth/2)/innerHeight,.1,1500);camera2.position.set(0,8,18);

function isLoopZone(u){
 const p=at(u).p;
 return loopSpecs.some(loop=>Math.abs(p.z-loop.z)<35&&p.x>loop.x-30&&p.x<loop.x+58);
}
const rings=[];
const ringGeo=new THREE.TorusGeometry(.48,.105,10,24);
const ringMat=new THREE.MeshStandardMaterial({color:0xffd05a,metalness:.8,roughness:.22,emissive:0x7d4300,emissiveIntensity:.3});
for(let i=0;i<160;i++){
 const u=.012+i*.00605,lateral=Math.sin(i*1.37)*2.2;
 if(isLoopZone(u))continue;
 const elevated=i%5===2;
 const mesh=new THREE.Mesh(ringGeo,ringMat),f=at(u);
 mesh.position.copy(placeOnTrack(u,lateral,elevated?2.55:1.25));
 // Upright collectible-style ring: the ring plane spans the road direction and
 // the road normal, while its axis points across the track.
 // TorusGeometry lies in local XY: orient its normal along the track tangent,
 // so the ring faces the approaching racer instead of lying alongside the road.
 mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.b,f.n,f.t));
 mesh.castShadow=false;scene.add(mesh);rings.push({mesh,u,lateral,elevated,active:true,phase:i*.4});
}
const obstacles=[];
// Low-profile rock clusters replace the old red block obstacles. Shared geometry
// and materials keep the extra silhouettes inexpensive to render.
const obstacleRockGeo=new THREE.IcosahedronGeometry(1,1);
const obstacleRockMats=[
 new THREE.MeshStandardMaterial({color:0x777b80,roughness:.94,metalness:.02}),
 new THREE.MeshStandardMaterial({color:0x62686e,roughness:.97,metalness:.01}),
 new THREE.MeshStandardMaterial({color:0x92908a,roughness:.92,metalness:.01})
];
// Sparse, single-lane obstacle placements: always leave a clear route around each cluster.
const obstacleLanes=[-3.65,3.65,0,3.65,-3.65,0];
for(let i=0;i<34;i++){
 const u=.055+i*.0265,lane=obstacleLanes[i%obstacleLanes.length],cluster=new THREE.Group();
 if(isLoopZone(u))continue;
 cluster.position.copy(placeOnTrack(u,lane,.08));
 cluster.rotation.y=Math.sin(i)*.28;
 const count=2+(i%2);
 for(let j=0;j<count;j++){
  const rock=new THREE.Mesh(obstacleRockGeo,obstacleRockMats[(i+j)%obstacleRockMats.length]);
  const angle=(j/count)*Math.PI*2+i*.73;
  const radius=j===0?0:.22+(j%2)*.06;
  rock.position.set(Math.cos(angle)*radius,.25+(j===0?.06:0),Math.sin(angle)*radius*.68);
  const sx=.3+((i*7+j*3)%5)*.035,sy=.27+((i*5+j*2)%4)*.04,sz=.29+((i*3+j*4)%5)*.035;
  rock.scale.set(sx,sy,sz);
  rock.rotation.set((i+j)*.31,(i*2+j)*.47,(i-j)*.22);
  rock.castShadow=true;rock.receiveShadow=true;cluster.add(rock);
 }
 cluster.scale.setScalar(1.18);
 scene.add(cluster);
 obstacles.push({mesh:cluster,u,lane,hit:false,hit1:false,hit2:false});
}
const boosts=[];
// Double-chevron turbo pads: two forward-pointing chevrons read instantly
// as "accelerate", unlike the old plain glowing rectangle.
const chevronShape=new THREE.Shape();
chevronShape.moveTo(0,1.05);chevronShape.lineTo(1.85,-.55);chevronShape.lineTo(1.85,-1.25);chevronShape.lineTo(0,-.35);chevronShape.lineTo(-1.85,-1.25);chevronShape.lineTo(-1.85,-.55);chevronShape.closePath();
const chevronGeo=new THREE.ExtrudeGeometry(chevronShape,{depth:.16,bevelEnabled:false});
chevronGeo.rotateX(-Math.PI/2); // shape +Y becomes forward (-Z), extrusion becomes up
const chevronMat=new THREE.MeshStandardMaterial({color:0xffd34e,emissive:0xcc7a00,emissiveIntensity:1.2,metalness:.25,roughness:.3});
function makeChevronPad(scale=1){
 const pad=new THREE.Group();
 for(const dz of[-1.05,.95]){const c=new THREE.Mesh(chevronGeo,chevronMat);c.position.z=dz;pad.add(c);}
 pad.scale.setScalar(scale);
 return pad;
}
for(let i=0;i<24;i++){const u=.035+i*.039;if(isLoopZone(u))continue;const pad=makeChevronPad();const f=at(u);pad.position.copy(placeOnTrack(u,0,.16));pad.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.b,f.n,f.t.clone().negate()));scene.add(pad);boosts.push({mesh:pad,u,used:false,used1:false,used2:false});}
/* v0.5.0 mechanical booster gates: blue frame, red/yellow side wheels. */
const boosterWheels=[];
for(const b of boosts){
 const f=at(b.u),gate=new THREE.Group();
 gate.position.copy(placeOnTrack(b.u,0,0));
 gate.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.b,f.n,f.t.clone().negate()));
 const blue=mat(0x1464d2,.26,.12),yellow=mat(0xffd34e,.24,.1),red=mat(0xff263f,.24,.1);
 for(const side of[-1,1]){
  const post=new THREE.Mesh(new THREE.BoxGeometry(.75,5.8,.75),blue);post.position.set(side*6.25,2.9,0);post.castShadow=true;gate.add(post);
  const wheel=new THREE.Mesh(new THREE.TorusGeometry(1.45,.34,10,28),side<0?red:yellow);
  wheel.position.set(side*5.35,2.25,0);wheel.rotation.y=Math.PI/2;wheel.castShadow=true;gate.add(wheel);boosterWheels.push(wheel);
  for(let s=0;s<3;s++){const spoke=new THREE.Mesh(new THREE.BoxGeometry(.18,2.55,.18),yellow);spoke.position.copy(wheel.position);spoke.rotation.x=s*Math.PI/3;gate.add(spoke);boosterWheels.push(spoke);}
 }
 const bar=new THREE.Mesh(new THREE.BoxGeometry(13.3,.85,.85),yellow);bar.position.y=5.85;bar.castShadow=true;gate.add(bar);
 const sign=new THREE.Mesh(new THREE.BoxGeometry(4.8,1.15,.35),red);sign.position.set(0,5.85,-.55);gate.add(sign);
 scene.add(gate);b.gate=gate;
}

// Track-aligned launch ramps: each gives a real upward impulse when crossed.
const ramps=[];
const rampMaterial=new THREE.MeshStandardMaterial({color:0x1ce8dc,emissive:0x087d82,emissiveIntensity:.8,metalness:.35,roughness:.28});
for(let i=0;i<12;i++){
 const u=.075+i*.075,lane=i%3===0?0:(i%2?2.4:-2.4),f=at(u);
  if(isLoopZone(u))continue;
 const ramp=new THREE.Mesh(new THREE.BoxGeometry(11.45,.62,10),rampMaterial);
 ramp.position.copy(placeOnTrack(u,lane,.58));
 ramp.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.b,f.n,f.t.clone().negate()));
 ramp.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),.22));
 ramp.castShadow=true;ramp.receiveShadow=true;scene.add(ramp);
 const rampChevrons=makeChevronPad(1.15);
 rampChevrons.position.set(0,.34,.4);ramp.add(rampChevrons);
 ramps.push({mesh:ramp,u,lane,used:false,used1:false,used2:false});
}

// Finish line: checkered strip across the road plus a gantry arch, so the
// end of the stage reads from far away instead of stopping abruptly.
const FINISH_U=.985;
{
 const f=at(FINISH_U),gantry=new THREE.Group();
 gantry.position.copy(placeOnTrack(FINISH_U,0,0));
 gantry.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.b,f.n,f.t.clone().negate()));
 const black=new THREE.MeshStandardMaterial({color:0x10151c,roughness:.6});
 const white=new THREE.MeshStandardMaterial({color:0xf6fbff,roughness:.5});
 const gold=new THREE.MeshStandardMaterial({color:0xffc64f,emissive:0x8a5200,emissiveIntensity:.9,metalness:.7,roughness:.25});
 for(let i=0;i<12;i++)for(let j=0;j<2;j++){
  const sq=new THREE.Mesh(new THREE.BoxGeometry(.97,.07,.97),(i+j)%2?black:white);
  sq.position.set(-5.35+i*.97,.1,-.5+j);gantry.add(sq);
 }
 for(const side of[-1,1]){
  for(let k=0;k<6;k++){
   const seg=new THREE.Mesh(new THREE.BoxGeometry(.85,1.55,.85),k%2?white:materials.cyan);
   seg.position.set(side*6.7,.8+k*1.55,0);seg.castShadow=true;gantry.add(seg);
  }
  const flag=new THREE.Mesh(new THREE.ConeGeometry(.85,2.4,4),gold);
  flag.scale.z=.18;flag.rotation.z=side*-Math.PI/2;flag.position.set(side*7.9,9.9,0);gantry.add(flag);
 }
 const banner=new THREE.Mesh(new THREE.BoxGeometry(14.6,1.7,.45),new THREE.MeshStandardMaterial({color:0x0a2e42,emissive:0x0b5e63,emissiveIntensity:.55,roughness:.4}));
 banner.position.y=9.6;banner.castShadow=true;gantry.add(banner);
 for(let i=0;i<16;i++){
  const sq=new THREE.Mesh(new THREE.BoxGeometry(.9,.42,.5),i%2?black:white);
  sq.position.set(-6.75+i*.9,8.62,0);gantry.add(sq);
 }
 const medallion=new THREE.Mesh(new THREE.TorusGeometry(1.05,.22,10,28),gold);
 medallion.position.set(0,9.6,-.35);gantry.add(medallion);
 const pad=makeChevronPad(.8);pad.position.set(0,.16,4.6);gantry.add(pad);
 scene.add(gantry);
}

// Track power-ups: shield, magnet and turbo.
const powerups=[];
const powerColors={shield:0x63eaff,magnet:0xff5fe0,turbo:0xffd34e};
for(let i=0;i<9;i++){const type=['shield','magnet','turbo'][i%3],u=.13+i*.091;if(isLoopZone(u))continue;const orb=new THREE.Mesh(new THREE.IcosahedronGeometry(.82,1),new THREE.MeshStandardMaterial({color:powerColors[type],emissive:powerColors[type],emissiveIntensity:1.1,metalness:.45,roughness:.2}));const halo=new THREE.Mesh(new THREE.TorusGeometry(1.15,.09,8,24),new THREE.MeshBasicMaterial({color:powerColors[type]}));orb.add(halo);orb.position.copy(placeOnTrack(u,i%2?2.8:-2.8,2.1));scene.add(orb);powerups.push({mesh:orb,u,lane:i%2?2.8:-2.8,type,used:false,used1:false,used2:false,phase:i*.8});}
// Ambient particles: sunlit sea spray and speed motes.
const particleCount=850, pArray=new Float32Array(particleCount*3);
for(let i=0;i<particleCount;i++){pArray[i*3]=(Math.random()-.5)*130;pArray[i*3+1]=Math.random()*42-5;pArray[i*3+2]=-Math.random()*700;}
const particleGeo=new THREE.BufferGeometry();particleGeo.setAttribute('position',new THREE.BufferAttribute(pArray,3));
const particles=new THREE.Points(particleGeo,new THREE.PointsMaterial({color:0xe8ffff,size:.34,transparent:true,opacity:.72,depthWrite:false}));scene.add(particles);

// Subtle hyperspace streaks, kept in camera space for stable mobile rendering.
let boostEffectIntensity=0;
const boostStreakCount=120,boostStreakLocal=[];
const boostStreakPositions=new Float32Array(boostStreakCount*2*3);
for(let i=0;i<boostStreakCount;i++){
 const x=(Math.random()-.5)*34,y=(Math.random()-.5)*21,z=-12-Math.random()*72,len=2.2+Math.random()*7.5;
 boostStreakLocal.push({x,y,z,len});
}
const boostStreakGeo=new THREE.BufferGeometry();
boostStreakGeo.setAttribute('position',new THREE.BufferAttribute(boostStreakPositions,3));
const boostStreakMaterial=new THREE.LineBasicMaterial({color:0x9efff5,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
const boostStreaks=new THREE.LineSegments(boostStreakGeo,boostStreakMaterial);
boostStreaks.frustumCulled=false;scene.add(boostStreaks);
function updateBoostStreaks(dt){
 boostStreakMaterial.opacity=boostEffectIntensity*.72;
 boostStreaks.visible=boostEffectIntensity>.02;
 if(!boostStreaks.visible)return;
 const travel=(42+state.speed*.72)*dt;
 for(let i=0;i<boostStreakCount;i++){
  const streak=boostStreakLocal[i];streak.z+=travel;
  if(streak.z>-7){streak.z=-78-Math.random()*12;streak.x=(Math.random()-.5)*34;streak.y=(Math.random()-.5)*21;}
  const a=camera.localToWorld(new THREE.Vector3(streak.x,streak.y,streak.z));
  const b=camera.localToWorld(new THREE.Vector3(streak.x,streak.y,streak.z+streak.len));
  const k=i*6;
  boostStreakPositions[k]=a.x;boostStreakPositions[k+1]=a.y;boostStreakPositions[k+2]=a.z;
  boostStreakPositions[k+3]=b.x;boostStreakPositions[k+4]=b.y;boostStreakPositions[k+5]=b.z;
 }
 boostStreakGeo.attributes.position.needsUpdate=true;
}

// Self-hosted CC0 PBR maps from ambientCG (see ASSETS.md). No runtime fetch
// to third-party servers: color, normal and roughness maps ship in public/.
async function loadPBR(id,target){
 try{
  const base=import.meta.env.BASE_URL+'assets/pbr/'+id+'_1K-JPG_';
  const loader=new THREE.TextureLoader();
  const load=(url)=>new Promise((resolve,reject)=>loader.load(url,resolve,undefined,reject));
  const [color,normal,rough]=await Promise.all([load(base+'Color.jpg'),load(base+'NormalGL.jpg'),load(base+'Roughness.jpg')]);
  const tint=target.color.clone();target.map=color;target.color.copy(tint);target.map.colorSpace=THREE.SRGBColorSpace;target.map.wrapS=target.map.wrapT=THREE.RepeatWrapping;target.map.repeat.set(3,3);
  target.normalMap=normal;target.normalMap.wrapS=target.normalMap.wrapT=THREE.RepeatWrapping;target.normalScale.set(.65,.65);
  target.roughnessMap=rough;target.roughnessMap.wrapS=target.roughnessMap.wrapT=THREE.RepeatWrapping;
  target.needsUpdate=true;
  $('loading-note').textContent='TEXTURES PBR CC0 CHARGÉES · '+id.toUpperCase();
 }catch(err){console.warn('PBR '+id+' unavailable, procedural material kept',err);$('loading-note').textContent='TEXTURES PBR INDISPONIBLES · '+id.toUpperCase();}
}
const rockPBR=islandMat;const roadPBR=materials.road.clone();
loadPBR('Rock054',rockPBR);
/* v0.5.0: road stays glossy orange toy plastic; concrete PBR no longer overrides it. */
const metalPBR=materials.rail.clone();loadPBR('Metal052A',metalPBR).then(()=>{materials.rail.map=metalPBR.map;materials.rail.normalMap=metalPBR.normalMap;materials.rail.roughnessMap=metalPBR.roughnessMap;materials.rail.needsUpdate=true;});

// WebAudio sound design. Music decks are routed through WebAudio gain
// nodes: iOS Safari ignores HTMLAudioElement.volume, so the v0.2.2
// volume-based fades were inaudible on iPhone. Gain ramps are audible
// everywhere and give a true overlapping crossfade between stages.
let audioCtx=null, master=null, musicBus=null, muted=false;
/* v0.6.0 pause settings — music / SFX volumes, persisted locally. */
let musicVolume=.78, sfxVolume=1;
try{const savedAudio=JSON.parse(localStorage.getItem('azure-rush-audio')||'null');if(savedAudio){musicVolume=Math.min(1,Math.max(0,Number(savedAudio.music)));if(!Number.isFinite(musicVolume))musicVolume=.78;sfxVolume=Math.min(1,Math.max(0,Number(savedAudio.sfx)));if(!Number.isFinite(sfxVolume))sfxVolume=1;muted=!!savedAudio.muted;}}catch(e){}
function saveAudioPrefs(){try{localStorage.setItem('azure-rush-audio',JSON.stringify({music:musicVolume,sfx:sfxVolume,muted}));}catch(e){}}
let engineOsc=null, engineSub=null, engineGain=null, windGain=null, windFilter=null, noiseBuffer=null;
let musicLevel='azure', musicPlaying=false, musicDeck=0, musicToken=0;
const MUSIC={
 azure:{title:'Powers Rising',file:'assets/audio/powers-rising.mp3',start:0},
 neon:{title:'Synthwave Love',file:'assets/audio/synthwave-love.mp3',start:29},
 frost:{title:'Vinterlands',file:'assets/audio/vinterlands.mp3',start:10},
 canyon:{title:'Embers of Triumph',file:'assets/audio/embers-of-triumph.mp3',start:11},
 emerald:{title:'Earth',file:'assets/audio/earth.mp3',start:22}
};
const MUSIC_FADE_IN=1.8, MUSIC_FADE_OUT=1.4;
const musicDecks=[new Audio(),new Audio()];
const deckGains=[null,null];
for(const deck of musicDecks){deck.preload='auto';deck.volume=1;deck.addEventListener('ended',()=>{const cfg=MUSIC[deck.dataset.level];if(cfg&&musicPlaying&&musicDecks[musicDeck]===deck){deck.currentTime=cfg.start;deck.play().catch(()=>{});}});}
function rampDeckGain(index,to,seconds){
 const gain=deckGains[index];
 if(gain&&audioCtx){
  const now=audioCtx.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value,now);
  gain.gain.linearRampToValueAtTime(to,now+Math.max(.05,seconds));
 }else{
  // Fallback only if the WebAudio graph could not be built.
  const deck=musicDecks[index],from=deck.volume,t0=performance.now();
  const step=()=>{const k=Math.min(1,(performance.now()-t0)/(seconds*1000));deck.volume=Math.max(0,Math.min(1,from+(to-from)*(k*k*(3-2*k))));if(k<1)deck._fade=requestAnimationFrame(step);};
  cancelAnimationFrame(deck._fade);step();
 }
}
function fadeDeck(index,to,seconds,done){
 rampDeckGain(index,to,seconds);
 clearTimeout(musicDecks[index]._timer);
 if(done)musicDecks[index]._timer=setTimeout(done,seconds*1000+60);
}
function preloadNextStage(idleIndex,currentTarget){
 const order=Object.keys(MUSIC),nextLevel=order[order.indexOf(currentTarget)+1];
 if(!nextLevel)return;
 const idle=musicDecks[idleIndex];
 if(idle.dataset.level===nextLevel)return;
 clearTimeout(idle._timer);
 idle.src=MUSIC[nextLevel].file;idle.dataset.level=nextLevel;idle.load();
 if(deckGains[idleIndex]&&audioCtx){deckGains[idleIndex].gain.cancelScheduledValues(audioCtx.currentTime);deckGains[idleIndex].gain.setValueAtTime(0,audioCtx.currentTime);}
}

// Fallback soundtrack (WebAudio synth) used only when the recorded MP3
// cannot load/play, so the game is never silent. Stops automatically
// when a real deck starts successfully.
let fallbackTimer=null,fallbackStep=0,fallbackGain=null;
const FALLBACK_ROOTS={azure:110,neon:98,frost:87.31,canyon:82.41,emerald:92.5};
function stopFallbackMusic(){
 if(fallbackTimer){clearInterval(fallbackTimer);fallbackTimer=null;}
 if(fallbackGain&&audioCtx){fallbackGain.gain.setTargetAtTime(0,audioCtx.currentTime,.1);}
}
function startFallbackMusic(level){
 audioInit();if(!audioCtx||muted)return;
 audioCtx.resume();
 if(fallbackTimer)return;
 if(!fallbackGain){fallbackGain=audioCtx.createGain();fallbackGain.gain.value=0;fallbackGain.connect(musicBus);}
 fallbackGain.gain.setTargetAtTime(musicVolume*.64,audioCtx.currentTime,.4);
 const root=FALLBACK_ROOTS[level]||110;
 const chords=[[0,3,7,12],[ -4,0,3,8],[-2,2,5,10],[0,3,7,14]];
 const playStep=()=>{
  if(!audioCtx||muted)return;
  const step=fallbackStep++,bar=Math.floor(step/8)%4,chord=chords[bar];
  const t=audioCtx.currentTime+.03;
  const note=(semi,dur,type,vol)=>{
   const o=audioCtx.createOscillator(),g=audioCtx.createGain();
   o.type=type;o.frequency.value=root*Math.pow(2,semi/12);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.02);
   g.gain.exponentialRampToValueAtTime(.001,t+dur);
   o.connect(g);g.connect(fallbackGain);o.start(t);o.stop(t+dur+.05);
  };
  if(step%8===0){chord.forEach(semi=>note(semi,2.6,'triangle',.05));note(chord[0]-12,2.6,'sine',.16);}
  if(step%2===0)note(chord[0]-12,0.32,'sawtooth',.045);
  note(chord[step%4]+12,0.34,'square',.028);
 };
 playStep();fallbackTimer=setInterval(playStep,240);
 try{showToast('♪ MUSIQUE DE SECOURS · PISTE AUDIO ABSENTE');}catch(e){}
}
function startMusic(level=selectedLevel,fadeIn=MUSIC_FADE_IN){
 const target=MUSIC[level]?level:'azure',cfg=MUSIC[target];
 audioInit();audioCtx?.resume();
 const oldIndex=musicDeck,oldDeck=musicDecks[oldIndex];
 if(musicPlaying&&musicLevel===target&&!oldDeck.paused){rampDeckGain(oldIndex,muted?0:musicVolume,.6);return;}
 musicToken++;
 const oldWasPlaying=!oldDeck.paused;
 let newIndex=musicDecks.findIndex(d=>d.dataset.level===target);
 if(newIndex<0)newIndex=1-oldIndex;
 const deck=musicDecks[newIndex];
 clearTimeout(deck._timer);cancelAnimationFrame(deck._fade);
 if(deck.dataset.level!==target){deck.src=cfg.file;deck.dataset.level=target;deck.load();}
 const seek=()=>{try{if(deck.currentTime<cfg.start||(deck.duration&&deck.currentTime>deck.duration-2))deck.currentTime=cfg.start;}catch(e){}};
 if(deck.readyState>=1)seek();else deck.addEventListener('loadedmetadata',seek,{once:true});
 // Start from silence, then a long, clearly audible fade-in.
 if(deckGains[newIndex]&&audioCtx){deckGains[newIndex].gain.cancelScheduledValues(audioCtx.currentTime);deckGains[newIndex].gain.setValueAtTime(0,audioCtx.currentTime);}
 else deck.volume=0;
 musicDeck=newIndex;musicLevel=target;musicPlaying=true;
 deck.play().then(()=>{stopFallbackMusic();if(musicPlaying&&musicDeck===newIndex)rampDeckGain(newIndex,muted?0:musicVolume,fadeIn);}).catch(()=>{if(musicPlaying&&musicDeck===newIndex)startFallbackMusic(target);});
 deck.onerror=()=>{if(musicPlaying&&musicDeck===newIndex)startFallbackMusic(target);};
 setTimeout(()=>{if(musicPlaying&&musicDeck===newIndex&&deck.readyState===0&&deck.networkState===3)startFallbackMusic(target);},3500);
 if(oldIndex!==newIndex&&oldWasPlaying){
  // True crossfade: the previous stage fades out under the new one.
  fadeDeck(oldIndex,0,MUSIC_FADE_OUT,()=>{oldDeck.pause();preloadNextStage(oldIndex,target);});
 }else if(oldIndex!==newIndex){
  preloadNextStage(oldIndex,target);
 }
}
function stopMusic(fade=1.2){
 musicPlaying=false;musicToken++;stopFallbackMusic();
 musicDecks.forEach((deck,index)=>{if(!deck.paused)fadeDeck(index,0,fade,()=>deck.pause());});
}
function audioInit(){
 if(audioCtx)return;
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC)return;
 audioCtx=new AC();
 const compressor=audioCtx.createDynamicsCompressor();
 compressor.threshold.value=-18;compressor.ratio.value=6;compressor.connect(audioCtx.destination);
 master=audioCtx.createGain();master.gain.value=muted?0:.9*sfxVolume;master.connect(compressor);
 musicBus=audioCtx.createGain();musicBus.gain.value=1;musicBus.connect(compressor);
 // Route both music decks through gain nodes (see header comment).
 musicDecks.forEach((deck,index)=>{
  try{
   const source=audioCtx.createMediaElementSource(deck);
   deckGains[index]=audioCtx.createGain();deckGains[index].gain.value=0;
   source.connect(deckGains[index]);deckGains[index].connect(musicBus);
  }catch(e){deckGains[index]=null;}
 });
 noiseBuffer=audioCtx.createBuffer(1,audioCtx.sampleRate*2,audioCtx.sampleRate);
 const noiseData=noiseBuffer.getChannelData(0);
 for(let i=0;i<noiseData.length;i++)noiseData[i]=Math.random()*2-1;
 // Wind / sea air: continuous, level follows speed in engineUpdate.
 const wind=audioCtx.createBufferSource();wind.buffer=noiseBuffer;wind.loop=true;
 windFilter=audioCtx.createBiquadFilter();windFilter.type='bandpass';windFilter.frequency.value=520;windFilter.Q.value=.6;
 windGain=audioCtx.createGain();windGain.gain.value=0;
 wind.connect(windFilter);windFilter.connect(windGain);windGain.connect(master);wind.start();
 // Engine: sawtooth + sub sine through a soft lowpass, discreet level.
 engineOsc=audioCtx.createOscillator();engineOsc.type='sawtooth';
 engineSub=audioCtx.createOscillator();engineSub.type='sine';
 engineGain=audioCtx.createGain();engineGain.gain.value=.0001;
 const filter=audioCtx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=540;
 engineOsc.connect(filter);engineSub.connect(filter);filter.connect(engineGain);engineGain.connect(master);
 engineOsc.start();engineSub.start();
}
// iOS unlock: create/resume the context on the first real gesture.
for(const eventName of ['pointerdown','touchend','keydown']){
 addEventListener(eventName,()=>{audioInit();if(audioCtx){if(audioCtx.state!=='running')audioCtx.resume();try{const b=audioCtx.createBuffer(1,1,22050),src=audioCtx.createBufferSource();src.buffer=b;src.connect(audioCtx.destination);src.start(0);}catch(e){}}},{capture:true,passive:true});
}
function tone(freq,duration=.12,type='sine',volume=.14,slide=0,delay=0){
 if(!audioCtx||muted)return;
 const t0=audioCtx.currentTime+delay,o=audioCtx.createOscillator(),g=audioCtx.createGain();
 o.type=type;o.frequency.setValueAtTime(freq,t0);
 if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),t0+duration);
 g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(volume,t0+.012);
 g.gain.exponentialRampToValueAtTime(.001,t0+duration);
 o.connect(g);g.connect(master);o.start(t0);o.stop(t0+duration+.02);
}
function noiseBurst(duration,type,f0,f1,volume,delay=0){
 if(!audioCtx||muted||!noiseBuffer)return;
 const t0=audioCtx.currentTime+delay,src=audioCtx.createBufferSource();
 src.buffer=noiseBuffer;src.loop=true;
 const filter=audioCtx.createBiquadFilter();filter.type=type;filter.Q.value=.8;
 filter.frequency.setValueAtTime(f0,t0);
 filter.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t0+duration);
 const gain=audioCtx.createGain();
 gain.gain.setValueAtTime(0,t0);gain.gain.linearRampToValueAtTime(volume,t0+.03);
 gain.gain.exponentialRampToValueAtTime(.001,t0+duration);
 src.connect(filter);filter.connect(gain);gain.connect(master);
 src.start(t0);src.stop(t0+duration+.02);
}
// Discreet SFX, audible under the soundtrack without covering it.
function sound(name){
 if(!audioCtx||muted)return;
 if(audioCtx.state!=='running')audioCtx.resume();
 if(name==='ui')tone(740,.05,'sine',.045,-120);
 if(name==='ring'){tone(988,.1,'sine',.13,420);tone(1568,.12,'sine',.08,0,.05);}
 if(name==='jump'){tone(300,.2,'triangle',.13,460);noiseBurst(.28,'bandpass',500,1500,.045);}
 if(name==='ramp'){tone(280,.3,'sine',.16,640);noiseBurst(.4,'bandpass',420,1900,.06);}
 if(name==='land'){tone(120,.14,'sine',.1,-55);noiseBurst(.12,'lowpass',700,220,.05);}
 if(name==='boost'){noiseBurst(.5,'bandpass',380,2600,.13);tone(130,.42,'sawtooth',.05,620);}
 if(name==='trick'){tone(660,.12,'triangle',.1,520);tone(1046,.14,'sine',.08,260,.07);}
 if(name==='power'){[523,784,1046].forEach((f,i)=>tone(f,.16,'sine',.09,0,i*.07));}
 if(name==='hit'){tone(150,.22,'sine',.2,-85);noiseBurst(.2,'lowpass',1600,240,.11);}
 if(name==='finish'){[523,659,784,1046].forEach((f,i)=>tone(f,.34,'triangle',.11,0,i*.11));}
 if(name==='firework'){
  tone(92,.48,'sine',.2,-58);tone(540,.16,'triangle',.1,-390);
  noiseBurst(.3,'lowpass',1900,260,.14);
 }
}
function engineUpdate(speed,boosting=false){
 if(!audioCtx||!engineGain)return;
 const now=audioCtx.currentTime,ratio=Math.min(1,speed/70);
 engineGain.gain.setTargetAtTime(speed>1?.022+ratio*.05:.0001,now,.12);
 engineOsc.frequency.setTargetAtTime(52+speed*2.6,now,.08);
 engineSub.frequency.setTargetAtTime(26+speed*1.3,now,.08);
 if(windGain){
  windGain.gain.setTargetAtTime(speed>1?.008+ratio*ratio*.07+(boosting?.035:0):0,now,.18);
  windFilter.frequency.setTargetAtTime(420+speed*14+(boosting?500:0),now,.18);
 }
}


/* Grand finale: GPU-friendly additive fireworks, triggered once at the finish. */
const FIREWORKS_PER_BURST=96,FIREWORK_COUNT=FIREWORKS_PER_BURST*7;
const fireworkPositions=new Float32Array(FIREWORK_COUNT*3);
const fireworkColors=new Float32Array(FIREWORK_COUNT*3);
const fireworkVelocity=Array.from({length:FIREWORK_COUNT},()=>new THREE.Vector3());
const fireworkLife=new Float32Array(FIREWORK_COUNT);
const fireworkGeometry=new THREE.BufferGeometry();
fireworkGeometry.setAttribute('position',new THREE.BufferAttribute(fireworkPositions,3));
fireworkGeometry.setAttribute('color',new THREE.BufferAttribute(fireworkColors,3));
fireworkGeometry.setDrawRange(0,0);
const fireworkMaterial=new THREE.PointsMaterial({size:8,vertexColors:true,transparent:true,opacity:.98,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,sizeAttenuation:false});
const fireworkPoints=new THREE.Points(fireworkGeometry,fireworkMaterial);fireworkPoints.frustumCulled=false;fireworkPoints.renderOrder=999;scene.add(camera);camera.add(fireworkPoints);
const fireworkPoints2=fireworkPoints.clone();camera2.add(fireworkPoints2);
const fireworkPalette=[0xff315f,0xffd84a,0x52f7ff,0xffffff,0xb66bff,0x63ff9c,0xff8a35];
let fireworkBursts=[],fireworksRunning=false,fireworkClock=0,fireworkCursor=0;
const MEDAL_FIREWORKS={1:[0xd98a4a,0xffb35e,0xfff1d0,0xb66bff],2:[0xe8f4ff,0x9fd8ff,0xffffff,0x52f7ff],3:[0xffd84a,0xffe27a,0xffffff,0xff8a35]};

/* v0.5.0 DOM fireworks overlay: independent of WebGL camera parenting and
   visible above the finish panel on iPhone. Medal colours, non-blocking. */
const fwCanvas=$('fireworks-overlay'),fwCtx=fwCanvas?fwCanvas.getContext('2d'):null;
let fwParticles=[],fwBursts=[],fwStart=0,fwRaf=0;
const FW_CSS={1:['#ffb35e','#fff1d0','#b66bff','#ff8a35'],2:['#e8f4ff','#9fd8ff','#ffffff','#52f7ff'],3:['#ffd84a','#ffe27a','#ffffff','#ff8a35']};
function launchDomFireworks(medal=3){
 if(!fwCanvas||!fwCtx)return;
 const dpr=Math.min(2,window.devicePixelRatio||1);
 fwCanvas.width=Math.floor(innerWidth*dpr);fwCanvas.height=Math.floor(innerHeight*dpr);
 fwCtx.setTransform(dpr,0,0,dpr,0,0);
 const palette=FW_CSS[medal]||FW_CSS[3];fwParticles=[];fwBursts=[];fwStart=performance.now();
 for(let b=0;b<10;b++){
  fwBursts.push({at:b*420,x:innerWidth*(.12+.76*((b*37)%10)/9),y:innerHeight*(.14+.34*((b*53)%5)/4),color:palette[b%palette.length],done:false});
 }
 cancelAnimationFrame(fwRaf);
 const step=(now)=>{
  const t=now-fwStart;fwCtx.clearRect(0,0,innerWidth,innerHeight);
  for(const burst of fwBursts){
   if(!burst.done&&t>=burst.at){burst.done=true;sound('firework');
    for(let i=0;i<90;i++){const a=Math.random()*Math.PI*2,sp=2.2+Math.random()*6.2;
     fwParticles.push({x:burst.x,y:burst.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-1.2,life:1,decay:.008+Math.random()*.008,color:burst.color,size:2+Math.random()*3});}}
  }
  fwParticles=fwParticles.filter(p=>p.life>0);
  for(const p of fwParticles){p.x+=p.vx;p.y+=p.vy;p.vy+=.055;p.vx*=.985;p.vy*=.992;p.life-=p.decay;
   fwCtx.globalAlpha=Math.max(0,p.life);fwCtx.fillStyle=p.color;fwCtx.beginPath();fwCtx.arc(p.x,p.y,p.size*p.life+0.6,0,Math.PI*2);fwCtx.fill();}
  fwCtx.globalAlpha=1;
  if(t<6500&&(fwParticles.length||fwBursts.some(b=>!b.done)))fwRaf=requestAnimationFrame(step);
  else fwCtx.clearRect(0,0,innerWidth,innerHeight);
 };
 fwRaf=requestAnimationFrame(step);
}
function launchFireworks(medal=3){
 launchDomFireworks(medal);
 // Medal-tinted, short and non-blocking: results buttons stay usable.
 fireworksRunning=true;fireworkClock=0;fireworkBursts=[];
 const palette=MEDAL_FIREWORKS[medal]||fireworkPalette;
 for(let b=0;b<7;b++){
  const center=new THREE.Vector3((b-3)*3.5,1.5+(b%2)*3,-19);
  fireworkBursts.push({at:.12+b*.26,center,color:new THREE.Color(palette[b%palette.length])});
 }
 fireworkCursor=0;fireworkLife.fill(0);fireworkGeometry.setDrawRange(0,FIREWORK_COUNT);
}
function updateFireworks(dt){
 if(!fireworksRunning)return;
 fireworkClock+=dt;
 while(fireworkCursor<fireworkBursts.length&&fireworkClock>=fireworkBursts[fireworkCursor].at){
  const burst=fireworkBursts[fireworkCursor++],start=(fireworkCursor-1)*FIREWORKS_PER_BURST;
  sound('firework');
  for(let j=0;j<FIREWORKS_PER_BURST;j++){
   const i=start+j;if(i>=FIREWORK_COUNT)break;
   const dir=new THREE.Vector3(Math.random()*2-1,Math.random()*2-1,Math.random()*2-1).normalize();
   const speed=7+Math.random()*13;
   fireworkVelocity[i].copy(dir).multiplyScalar(speed);
   fireworkPositions[i*3]=burst.center.x;fireworkPositions[i*3+1]=burst.center.y;fireworkPositions[i*3+2]=burst.center.z;
   const color=burst.color.clone().multiplyScalar(.78+Math.random()*.55);
   fireworkColors[i*3]=color.r;fireworkColors[i*3+1]=color.g;fireworkColors[i*3+2]=color.b;
   fireworkLife[i]=2.0+Math.random()*1.2;
  }
 }
 let alive=false;
 for(let i=0;i<FIREWORK_COUNT;i++){
  if(fireworkLife[i]<=0)continue;
  alive=true;fireworkLife[i]-=dt;
  fireworkVelocity[i].y-=12*dt;
  fireworkPositions[i*3]+=fireworkVelocity[i].x*dt;
  fireworkPositions[i*3+1]+=fireworkVelocity[i].y*dt;
  fireworkPositions[i*3+2]+=fireworkVelocity[i].z*dt;
 }
 fireworkGeometry.attributes.position.needsUpdate=true;
 fireworkGeometry.attributes.color.needsUpdate=true;
 fireworkMaterial.opacity=Math.max(.08,1-fireworkClock/5.1);
 if(fireworkClock>5.4||(!alive&&fireworkCursor>=fireworkBursts.length)){
  fireworksRunning=false;fireworkGeometry.setDrawRange(0,0);fireworkMaterial.opacity=.98;
 }
}
const state={mode:'intro',u:.012,prevU:.012,finishAnnounced:false,speed:0,lateral:0,velocity:0,jump:0,jumpV:0,boost:65,rings:0,score:0,elapsed:0,combo:0,comboTimer:0,bestCombo:0,collisions:0,shake:0,finished:false,collisionCooldown:0,jumpLatch:false,tumble:0,airTime:0,trickSpin:0,trickValue:0,trickCooldown:0,activePower:null,powerTimer:0};
const state2={u:.012,prevU:.012,finishAnnounced:false,speed:0,lateral:0,velocity:0,jump:0,jumpV:0,boost:65,rings:0,score:0,elapsed:0,combo:0,comboTimer:0,bestCombo:0,collisions:0,shake:0,finished:false,collisionCooldown:0,tumble:0,airTime:0,trickSpin:0,trickValue:0,trickCooldown:0,activePower:null,powerTimer:0};
const keys={left:false,right:false,boost:false,jump:false};
const keys2={left:false,right:false,boost:false,jump:false};
let analogX=0;
/* v0.6.0 pause settings — steering sensitivity / inversion (player 1). */
let steerSensitivity=1, steerInvert=false;
try{const savedControls=JSON.parse(localStorage.getItem('azure-rush-controls')||'null');if(savedControls){steerSensitivity=Math.min(1.5,Math.max(.5,Number(savedControls.sensitivity)||1));steerInvert=!!savedControls.invert;}}catch(e){}
function saveControlPrefs(){try{localStorage.setItem('azure-rush-controls',JSON.stringify({sensitivity:steerSensitivity,invert:steerInvert}));}catch(e){}}
let gameMode='solo',selectedLevel='azure',selectedChallenge='classic';
const CAMPAIGN=['azure','neon','frost','canyon','emerald'];
/* v0.3.0 challenge — ghost (best time per level, local), medals, combos.
   Combo: rings, turbo pads/orbs, ramps and trick landings chained within
   4 s raise the multiplier (x2 at 4, x3 at 7, x4 at 10, x5 at 13);
   an unshielded collision breaks the chain. Medals per level, persisted:
   bronze = finish, silver = 18 rings or under 175 s, gold = 25 rings
   and under 170 s. */
const COMBO_WINDOW=4;
const comboMultiplier=st=>Math.min(5,1+Math.floor(Math.max(0,(st.combo||0)-1)/3));
function awardCombo(st,base){
 const before=comboMultiplier(st);
 st.combo=(st.combo||0)+1;st.comboTimer=COMBO_WINDOW;st.bestCombo=Math.max(st.bestCombo||0,st.combo);
 const mult=comboMultiplier(st),award=Math.round(base*mult);st.score+=award;
 if(mult>before)showToast('COMBO ×'+mult+' · '+st.combo+' ENCHAÎNÉS');
 return award;
}
function breakCombo(st){
 if((st.combo||0)>=4)showToast('💥 COMBO PERDU · ×'+comboMultiplier(st));
 st.combo=0;st.comboTimer=0;
}
const MEDALS=[{icon:'○',name:'AUCUNE MÉDAILLE'},{icon:'🥉',name:'BRONZE'},{icon:'🥈',name:'ARGENT'},{icon:'🥇',name:'OR'}];
function medalFor(elapsed,rings){return rings>=25&&elapsed<170?3:(rings>=18||elapsed<175)?2:1;}
function storedMedal(level){try{return Math.min(3,Math.max(0,Number(localStorage.getItem('azure-rush-medal-'+level))||0));}catch(e){return 0;}}
function refreshMedalMenu(){document.querySelectorAll('[data-medal]').forEach(el=>{const m=storedMedal(el.dataset.medal);el.textContent=MEDALS[m].icon+' '+(m?MEDALS[m].name:'Aucune médaille');});}
/* v0.3.2 identity — pseudo + vehicle name, zero friction: shown at first
   launch, Passer always visible, editable later from the menu, carried to
   results, the ghost record and the finish postcard. Local only. */
const VEHICLE_LABELS={pip:'PIP',car:'TOY RACER',neon:'NEON GT',frost:'FROST BUGGY'};
let identity={pseudo:'',vehicle:'',skipped:false};
try{const savedIdentity=JSON.parse(localStorage.getItem('azure-rush-identity')||'null');if(savedIdentity)identity={pseudo:String(savedIdentity.pseudo||'').slice(0,18),vehicle:String(savedIdentity.vehicle||'').slice(0,22),skipped:!!savedIdentity.skipped};}catch(e){}
const pilotName=()=>identity.pseudo.trim()||'PILOTE';
const vehicleName=()=>identity.vehicle.trim()||VEHICLE_LABELS[selectedVehicle]||'PIP';
const identityLabel=()=>pilotName()+' · '+vehicleName();
function refreshIdentityUI(openForm=false){
 $('identity-summary').textContent='👤 '+identityLabel();
 $('identity-pseudo').value=identity.pseudo;$('identity-vehicle').value=identity.vehicle;
 const show=openForm||(!identity.pseudo&&!identity.vehicle&&!identity.skipped);
 $('identity-form').classList.toggle('hidden',!show);
 $('identity-edit').classList.toggle('hidden',show);
}
function saveIdentity(skipped=false){
 identity={pseudo:$('identity-pseudo').value.trim().slice(0,18),vehicle:$('identity-vehicle').value.trim().slice(0,22),skipped};
 try{localStorage.setItem('azure-rush-identity',JSON.stringify(identity));}catch(e){}
 refreshIdentityUI(false);showToast('👤 '+identityLabel());
}
$('identity-save').addEventListener('click',()=>saveIdentity(false));
$('identity-skip').addEventListener('click',()=>saveIdentity(true));
$('identity-edit').addEventListener('click',()=>{refreshIdentityUI(true);$('identity-pseudo').focus();});
for(const id of ['identity-pseudo','identity-vehicle'])$(id).addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')saveIdentity(false);});
refreshIdentityUI(false);
let ghostIdentity='';
function ghostDeltaSeconds(){
 if(!ghostPlayback.length)return null;
 // Time at which the ghost reached the player's current progress (binary
 // search, samples are monotonic in u); positive = player ahead.
 let lo=0,hi=ghostPlayback.length-1;
 if(state.u<=ghostPlayback[0][0])return 0-state.elapsed;
 if(state.u>=ghostPlayback[hi][0])return ghostBestTime-state.elapsed;
 while(lo<hi){const mid=(lo+hi)>>1;if(ghostPlayback[mid][0]<state.u)lo=mid+1;else hi=mid;}
 const a=ghostPlayback[Math.max(0,lo-1)],b=ghostPlayback[lo];
 const span=Math.max(1e-9,b[0]-a[0]),frac=clamp((state.u-a[0])/span,0,1);
 return (Math.max(0,lo-1)+frac)*GHOST_SAMPLE_STEP-state.elapsed;
}
const levelThemes={
 azure:{name:'AZURE COAST',sky:[0x8fd8e8,0x147fc4],fog:0x6fc7dc,fogDensity:.00135,water:[0x043f50,0x14c7c1],road:0x263e48,rail:0xffb35e,rock:0x547f78,foliage:0x32a98d,leaf:0x78d5a5,coral:0xff765f,gold:0xffc64f,cyan:0x61ffe7,sun:0xffe6a1,sunLight:0xfff1d0,fill:0x5de9e2},
 neon:{name:'NEON BAY',sky:[0x301b66,0x090d2b],fog:0x211c55,fogDensity:.0019,water:[0x081b4c,0x1745a8],road:0x141d3c,rail:0xff3dcb,rock:0x252a58,foliage:0x452a83,leaf:0x7d35ba,coral:0xff3dcb,gold:0x47f5ff,cyan:0x76fff2,sun:0xff4bc8,sunLight:0x9d68ff,fill:0x3e9bff},
 frost:{name:'FROSTLINE',sky:[0xd9efff,0x72a9d8],fog:0xc7e4f6,fogDensity:.0022,water:[0x174a70,0x79c6e8],road:0x526a7c,rail:0xb8edff,rock:0x7896ac,foliage:0x9bc7d7,leaf:0xe1f6ff,coral:0xe7f7ff,gold:0xffdca1,cyan:0x9bfff8,sun:0xf8fcff,sunLight:0xd9efff,fill:0x8bc9ff},
 canyon:{name:'RED CANYON',sky:[0xf6b17c,0x9e3f43],fog:0xd98b69,fogDensity:.00175,water:[0x663c36,0xc06c48],road:0x4c3434,rail:0xffc06a,rock:0x9a5140,foliage:0xa75a35,leaf:0xe39a55,coral:0xff8058,gold:0xffd26e,cyan:0xffd39b,sun:0xffb15c,sunLight:0xffc18c,fill:0xff8b63},
 emerald:{name:'EMERALD RUINS',sky:[0x8ed4a6,0x176b62],fog:0x6bb99a,fogDensity:.0024,water:[0x073f3b,0x3aa77d],road:0x293f36,rail:0xe0c078,rock:0x3e6850,foliage:0x167b4f,leaf:0x83c66a,coral:0xb5d86b,gold:0xffd16a,cyan:0x91ffe0,sun:0xffe6a1,sunLight:0xffe6b5,fill:0x52c99b}
};
 const biomeSets={};
function buildBiomeSet(id){
 const group=new THREE.Group(),glow=new THREE.MeshStandardMaterial({color:0x54f5ef,emissive:0x168fbd,emissiveIntensity:1.6,metalness:.35});
 for(let i=0;i<18;i++){
  const u=.065+i*.049,side=i%2?1:-1,f=at(u),anchor=f.p.clone().addScaledVector(f.b,side*(id==='neon'?25:id==='frost'?24:id==='canyon'?29:26));let obj;
  if(id==='neon'){obj=new THREE.Group();const height=9+(i%5)*5,tower=new THREE.Mesh(new THREE.BoxGeometry(5,height,5),new THREE.MeshStandardMaterial({color:i%2?0x302a75:0x172b52,metalness:.45,roughness:.3}));tower.position.y=height/2;obj.add(tower);for(let y=2;y<height;y+=3){const strip=new THREE.Mesh(new THREE.BoxGeometry(5.1,.12,5.1),glow);strip.position.y=y;obj.add(strip);}}
  else if(id==='frost'){obj=new THREE.Mesh(new THREE.ConeGeometry(2.4+(i%3),11+(i%4)*4,6),new THREE.MeshStandardMaterial({color:0x9bdcf5,roughness:.22,metalness:.18,transparent:true,opacity:.88}));obj.position.y=5;}
  else if(id==='canyon'){obj=new THREE.Group();const arch=new THREE.Mesh(new THREE.TorusGeometry(7+(i%3),1.5,8,18,Math.PI),new THREE.MeshStandardMaterial({color:0xa75a3b,roughness:.92}));arch.rotation.z=Math.PI;arch.position.y=7;obj.add(arch);const base=new THREE.Mesh(new THREE.CylinderGeometry(2.8,4,8,6),new THREE.MeshStandardMaterial({color:0x9a5140}));base.position.set(-6,2,0);obj.add(base);}
  else{obj=new THREE.Group();const pillar=new THREE.Mesh(new THREE.CylinderGeometry(1.7,2.4,11+(i%4)*2,6),new THREE.MeshStandardMaterial({color:0x8eaa76,roughness:.9}));pillar.position.y=5;obj.add(pillar);const cap=new THREE.Mesh(new THREE.BoxGeometry(5,.9,5),new THREE.MeshStandardMaterial({color:0xc2a66c,roughness:.8}));cap.position.y=11+(i%4)*2;obj.add(cap);}
  obj.position.copy(anchor);obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.b,f.n,f.t.clone().negate()));group.add(obj);
 }
 scene.add(group);biomeSets[id]=group;
}
for(const id of ['neon','frost','canyon','emerald'])buildBiomeSet(id);
function applyLevel(id,save=true){const t=levelThemes[id]||levelThemes.azure;selectedLevel=id;for(const [key,group] of Object.entries(biomeSets))group.visible=key===id;scene.fog.color.setHex(t.fog);scene.fog.density=t.fogDensity;skyMat.uniforms.horizon.value.setHex(t.sky[0]);skyMat.uniforms.zenith.value.setHex(t.sky[1]);waterMat.uniforms.waterA.value.setHex(t.water[0]);waterMat.uniforms.waterB.value.setHex(t.water[1]);materials.road.color.setHex(0xf45f00);materials.rail.color.setHex(0xf45f00);materials.rock.color.setHex(t.rock);materials.rockDark.color.setHex(t.rock);materials.foliage.color.setHex(t.foliage);materials.leaf.color.setHex(t.leaf);materials.coral.color.setHex(t.coral);materials.gold.color.setHex(t.gold);materials.cyan.color.setHex(t.cyan);sunBall.material.color.setHex(t.sun);sun.color.setHex(t.sunLight);fill.color.setHex(t.fill);document.querySelectorAll('[data-level]').forEach(b=>b.classList.toggle('active',b.dataset.level===id));document.querySelector('.intro .eyebrow').innerHTML='<span></span> '+t.name+' · STAGE 0'+(Object.keys(levelThemes).indexOf(id)+1);if(save){try{localStorage.setItem('azure-rush-level',id);}catch(e){}}if(audioCtx&&musicPlaying&&musicLevel!==id)startMusic(id);}
try{const savedLevel=localStorage.getItem('azure-rush-level');if(levelThemes[savedLevel])selectedLevel=savedLevel;}catch(e){}
applyLevel(selectedLevel,false);refreshMedalMenu();
document.querySelectorAll('[data-level]').forEach(b=>b.addEventListener('click',()=>applyLevel(b.dataset.level)));
document.querySelectorAll('[data-challenge]').forEach(b=>b.addEventListener('click',()=>{selectedChallenge=b.dataset.challenge;document.querySelectorAll('[data-challenge]').forEach(x=>x.classList.toggle('active',x===b));showToast('DÉFI : '+b.textContent.trim());}));

function showToast(t){ui.toast.textContent=t;ui.toast.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>ui.toast.classList.remove('show'),1050);}
let gamepads=[];
const gamepadStartHeld=new Map();
function pollGamepads(){
 gamepads=Array.from(navigator.getGamepads?.()||[]);
 for(let i=0;i<gamepads.length;i++){
  const pad=gamepads[i];if(!pad)continue;
  // Standard Gamepad mapping: Xbox 360 START is button 9.
  const button=pad.buttons?.[9];
  const held=!!button&&(button.pressed||(button.value||0)>.45);
  const wasHeld=gamepadStartHeld.get(pad.index)||false;
  if(held&&!wasHeld&&(state.mode==='playing'||state.mode==='paused'))pause();
  gamepadStartHeld.set(pad.index,held);
 }
}
function readControls(player){
 const keyboard=player===0?keys:keys2;
 const pad=gamepads[player];
 const buttons=pad?.buttons||[],axes=pad?.axes||[];
 const pressed=i=>!!buttons[i]&&(buttons[i].pressed||(buttons[i].value||0)>.45);
 const steer=Number.isFinite(axes[0])?axes[0]:0;
 const dead=.2;
 // The on-screen analog stick is player one's steering input, even without a physical gamepad.
 const touchSteer=player===0?analogX*steerSensitivity:0;
 let steerLeft=keyboard.left||steer< -dead||pressed(14)||touchSteer<-.16;
 let steerRight=keyboard.right||steer>dead||pressed(15)||touchSteer>.16;
 if(player===0&&steerInvert){const swap=steerLeft;steerLeft=steerRight;steerRight=swap;}
 return {
  left:steerLeft,
  right:steerRight,
  boost:keyboard.boost||pressed(1)||pressed(2)||pressed(7)||pressed(5),
  jump:keyboard.jump||pressed(0)||pressed(3)
 };
}
addEventListener('gamepadconnected',e=>showToast('MANETTE CONNECTÉE · '+(e.gamepad.id||'GAMEPAD')));
addEventListener('gamepaddisconnected',()=>showToast('MANETTE DÉCONNECTÉE'));

function reset(mode=gameMode){finishCelebration.timer=-1;finishCelebration.shown=false;fireworksRunning=false;fireworkGeometry.setDrawRange(0,0);fireworkBursts=[];fireworkCursor=0;fireworkClock=0;fireworkMaterial.opacity=.98;gameMode=mode;ghostSamples=[];ghostSampleClock=0;ghostPlayback=[];ghostBestTime=Infinity;ghostActor.visible=false;if(gameMode==='solo'){try{const saved=JSON.parse(localStorage.getItem('azure-rush-ghost-'+selectedLevel)||localStorage.getItem('azure-rush-ghost-'+selectedLevel+'-'+selectedVehicle)||'null');if(saved&&Array.isArray(saved.samples)){ghostPlayback=saved.samples;ghostBestTime=Number(saved.elapsed)||Infinity;ghostIdentity=[saved.pilot,saved.vehicleName].filter(Boolean).join(' · ');}}catch(e){}}state.mode='playing';for(const st of [state,state2]){st.visualJump=0;st.visualRoll=0;st.visualPitch=0;st.visualLean=0;st.u=.012;st.prevU=.012;st.finishAnnounced=false;st.speed=0;st.lateral=0;st.velocity=0;st.jump=0;st.jumpV=0;st.boost=65;st.rings=0;st.score=0;st.elapsed=0;st.combo=0;st.comboTimer=0;st.bestCombo=0;st.collisions=0;st.shake=0;st.finished=false;st.collisionCooldown=0;st.jumpLatch=false;st.tumble=0;st.airTime=0;st.trickSpin=0;st.trickValue=0;st.trickCooldown=0;st.activePower=null;st.powerTimer=0;}if(gameMode==='duo'){state.lateral=-1.55;state2.lateral=1.55;}syncVehicleVisibility(true,gameMode==='duo');keys.left=keys.right=keys.boost=keys.jump=false;keys2.left=keys2.right=keys2.boost=keys2.jump=false;rings.forEach(r=>{r.active=true;r.mesh.visible=true;});obstacles.forEach(o=>{o.hit=o.hit1=o.hit2=false;o.mesh.visible=true;});boosts.forEach(b=>{b.used=b.used1=b.used2=false;b.mesh.visible=true;});ramps.forEach(r=>{r.used=r.used1=r.used2=false;r.mesh.visible=true;});powerups.forEach(p=>{p.used=p.used1=p.used2=false;p.mesh.visible=true;});ui.rings.textContent='000';ui.speed.textContent='000';ui.boost.style.width='65%';ui.intro.classList.add('hidden');$('touch-controls').classList.remove('hidden');$('pause-game').classList.remove('hidden');ui.finish.classList.add('hidden');ui.pause.classList.add('hidden');ui.duoHud.classList.toggle('hidden',gameMode!=='duo');ui.splitDivider.classList.toggle('hidden',gameMode!=='duo');ui.challengeHud.classList.toggle('hidden',gameMode!=='solo');$('objective-arrow').classList.add('hidden');audioInit();audioCtx?.resume();if(!muted)startMusic(selectedLevel);showToast(gameMode==='duo'?'P1 : MANETTE 1 / A-D-W · P2 : MANETTE 2 / FLÈCHES':(ghostPlayback.length?'👻 FANTÔME'+(ghostIdentity?' DE '+ghostIdentity:'')+' · RECORD '+ghostBestTime.toFixed(2)+' S À BATTRE':'👻 PREMIÈRE COURSE · CRÉE TON FANTÔME, '+pilotName()));}
/* v0.6.0 full-screen pause menu (original layout, toy-orange identity):
   frozen scene behind, Course / Contrôles / Réglages / Sortie tabs,
   permanent bottom actions with Reprendre first. */
const CHALLENGE_LABELS={classic:'CLASSIQUE',time:'TIME ATTACK',ringhunt:'RING HUNT · 25 RINGS'};
function selectPauseTab(name){
 document.querySelectorAll('[data-pause-tab]').forEach(b=>{const on=b.dataset.pauseTab===name;b.classList.toggle('active',on);b.setAttribute('aria-selected',String(on));});
 document.querySelectorAll('[data-pause-page]').forEach(p=>p.classList.toggle('hidden',p.dataset.pausePage!==name));
 resetExitConfirm();
}
function refreshPauseSummary(){
 const stage=CAMPAIGN.indexOf(selectedLevel)+1;
 $('pause-level').textContent=levelThemes[selectedLevel].name+' · STAGE '+stage+'/'+CAMPAIGN.length+(gameMode==='duo'?' · 2 JOUEURS':'');
 $('pause-identity').textContent='👤 '+identityLabel();
 const progress=Math.min(1,Math.max(0,state.u/FINISH_U));
 $('pause-progress-fill').style.width=(progress*100).toFixed(1)+'%';
 $('pause-progress-car').style.left=(progress*100).toFixed(1)+'%';
 $('pause-progress-label').textContent=Math.round(progress*100)+' %';
 $('pause-challenge').textContent=gameMode==='duo'?'DUO':(CHALLENGE_LABELS[selectedChallenge]||'CLASSIQUE');
 $('pause-time').textContent=state.elapsed.toFixed(2)+' S';
 $('pause-score').textContent=state.score.toLocaleString('fr-FR')+' PTS';
 $('pause-rings').textContent=String(state.rings);
 $('pause-combo').textContent='×'+comboMultiplier({combo:state.bestCombo})+' ('+state.bestCombo+')';
 let storedBest=0;try{storedBest=Number(localStorage.getItem('azure-rush-best-'+selectedLevel+'-'+selectedChallenge))||0;}catch(e){}
 const recordCandidates=[ghostBestTime,storedBest].filter(v=>Number.isFinite(v)&&v>0);
 $('pause-record').textContent=gameMode==='duo'?'— · mode 2 joueurs':(recordCandidates.length?Math.min(...recordCandidates).toFixed(2)+' S':'— · à établir');
 const medal=storedMedal(selectedLevel);
 const medalGoal=medal>=3?' · médaille max':medal===2?' · objectif OR : 25 rings + < 170 s':medal===1?' · objectif ARGENT : 18 rings ou < 175 s':' · termine la course pour le BRONZE';
 $('pause-medal').textContent=MEDALS[medal].icon+' '+(medal?MEDALS[medal].name:'Aucune médaille')+medalGoal;
 if(gameMode==='duo'){$('pause-ghost').textContent='👥 Mode 2 joueurs : pas de fantôme, que le duel.';}
 else if(!ghostPlayback.length){$('pause-ghost').textContent='👻 Fantôme à créer : termine cette course pour enregistrer ton premier fantôme.';}
 else{const gd=ghostDeltaSeconds();const who=ghostIdentity?' de '+ghostIdentity:'';
  $('pause-ghost').textContent='👻 Fantôme'+who+' · record '+ghostBestTime.toFixed(2)+' s'+(gd===null?'':' · '+(gd>=0?'en avance de '+gd.toFixed(2)+' s ✅':'en retard de '+Math.abs(gd).toFixed(2)+' s'));}
}
function refreshPauseSettings(){
 $('pause-music-volume').value=Math.round(musicVolume*100);
 $('pause-music-value').textContent=Math.round(musicVolume*100)+' %';
 $('pause-sfx-volume').value=Math.round(sfxVolume*100);
 $('pause-sfx-value').textContent=Math.round(sfxVolume*100)+' %';
 $('pause-mute').textContent=muted?'♪ SON OFF':'♪ SON ON';
 ui.sound.textContent=muted?'♪ SON OFF':'♪ SON ON';
 $('pause-sensitivity').value=Math.round(steerSensitivity*100);
 $('pause-sensitivity-value').textContent=Math.round(steerSensitivity*100)+' %';
 $('pause-invert').textContent='↔ DIRECTION INVERSÉE : '+(steerInvert?'OUI':'NON');
 $('pause-invert').setAttribute('aria-pressed',String(steerInvert));
}
function clearHeldControls(){
 keys.left=keys.right=keys.boost=keys.jump=false;
 keys2.left=keys2.right=keys2.boost=keys2.jump=false;
 analogX=0;const knobEl=$('analog-knob');if(knobEl)knobEl.style.transform='translate(-50%,-50%)';
}
function pause(){
 if(state.mode==='playing'){
  state.mode='paused';stopMusic(.35);engineUpdate(0);clearHeldControls();
  selectPauseTab('course');refreshPauseSummary();refreshPauseSettings();
  ui.pause.classList.remove('hidden');$('pause-game').classList.add('hidden');
  try{ui.resume.focus({preventScroll:true});}catch(e){}
 }else if(state.mode==='paused'){
  state.mode='playing';clearHeldControls();
  if(!muted)startMusic(selectedLevel,.7);
  ui.pause.classList.add('hidden');$('pause-game').classList.remove('hidden');
 }
}
let exitConfirmTimer=null;
function resetExitConfirm(){
 clearTimeout(exitConfirmTimer);
 const r=$('exit-restart'),mm=$('exit-menu');
 if(r){r.dataset.armed='';r.textContent='↻ RECOMMENCER LA COURSE';r.classList.remove('armed');}
 if(mm){mm.dataset.armed='';mm.textContent='⌂ MENU PRINCIPAL';mm.classList.remove('armed');}
}
function armOrRun(button,confirmLabel,action){
 if(button.dataset.armed==='1'){resetExitConfirm();action();return;}
 resetExitConfirm();button.dataset.armed='1';button.textContent=confirmLabel;button.classList.add('armed');
 exitConfirmTimer=setTimeout(resetExitConfirm,3500);
}
function returnToMainMenu(){state.mode='intro';state2.mode='intro';for(const st of [state,state2]){st.u=.012;st.speed=0;st.lateral=0;st.velocity=0;st.jump=0;st.jumpV=0;st.finished=false;st.jumpLatch=false;st.shake=0;st.tumble=0;st.activePower=null;st.powerTimer=0;}keys.left=keys.right=keys.boost=keys.jump=false;keys2.left=keys2.right=keys2.boost=keys2.jump=false;stopMusic(.8);engineUpdate(0);resetExitConfirm();ui.pause.classList.add('hidden');ui.finish.classList.add('hidden');ui.settings.classList.add('hidden');ui.intro.classList.remove('hidden');ui.challengeHud.classList.add('hidden');$('objective-arrow').classList.add('hidden');refreshMedalMenu();refreshIdentityUI(false);$('touch-controls').classList.add('hidden');$('pause-game').classList.add('hidden');ui.duoHud.classList.add('hidden');ui.splitDivider.classList.add('hidden');syncVehicleVisibility(true,false);}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.hasAttribute('data-control')&&b.id!=='sound-toggle'&&b.id!=='analog-stick'){audioInit();sound('ui');}});
$('pause-game').addEventListener('click',pause);ui.start.addEventListener('click',()=>reset('solo'));ui.duoStart.addEventListener('click',()=>{if(deviceInfo.pc)reset('duo');else showToast('MODE 2 JOUEURS DISPONIBLE SUR PC');});ui.resume.addEventListener('click',pause);$('pause-main-menu').addEventListener('click',returnToMainMenu);$('pause-restart').addEventListener('click',()=>reset(gameMode));$('again').addEventListener('click',()=>reset(gameMode));$('restart').addEventListener('click',()=>reset(gameMode));
document.querySelectorAll('[data-pause-tab]').forEach(b=>b.addEventListener('click',()=>{selectPauseTab(b.dataset.pauseTab);if(b.dataset.pauseTab==='course')refreshPauseSummary();if(b.dataset.pauseTab==='settings')refreshPauseSettings();}));
$('exit-restart').addEventListener('click',e=>armOrRun(e.currentTarget,'↻ CONFIRMER : RECOMMENCER ?',()=>reset(gameMode)));
$('exit-menu').addEventListener('click',e=>armOrRun(e.currentTarget,'⌂ CONFIRMER : QUITTER ?',returnToMainMenu));
$('pause-music-volume').addEventListener('input',e=>{musicVolume=Math.min(1,Math.max(0,Number(e.target.value)/100));saveAudioPrefs();refreshPauseSettings();if(musicPlaying&&!muted)rampDeckGain(musicDeck,musicVolume,.15);if(fallbackGain&&audioCtx)fallbackGain.gain.setTargetAtTime(musicVolume*.64,audioCtx.currentTime,.1);});
$('pause-sfx-volume').addEventListener('input',e=>{sfxVolume=Math.min(1,Math.max(0,Number(e.target.value)/100));saveAudioPrefs();refreshPauseSettings();audioInit();if(master&&audioCtx)master.gain.setTargetAtTime(muted?0:.9*sfxVolume,audioCtx.currentTime,.03);});
$('pause-sfx-volume').addEventListener('change',()=>{audioInit();sound('ring');});
$('pause-mute').addEventListener('click',()=>{muted=!muted;saveAudioPrefs();refreshPauseSettings();if(master&&audioCtx)master.gain.setTargetAtTime(muted?0:.9*sfxVolume,audioCtx.currentTime,.05);if(muted)stopMusic(.3);});
$('pause-sensitivity').addEventListener('input',e=>{steerSensitivity=Math.min(1.5,Math.max(.5,Number(e.target.value)/100));saveControlPrefs();refreshPauseSettings();});
$('pause-invert').addEventListener('click',()=>{steerInvert=!steerInvert;saveControlPrefs();refreshPauseSettings();showToast('DIRECTION '+(steerInvert?'INVERSÉE':'NORMALE'));});
$('pause-settings-reset').addEventListener('click',()=>{musicVolume=.78;sfxVolume=1;muted=false;steerSensitivity=1;steerInvert=false;saveAudioPrefs();saveControlPrefs();applyQuality('auto');refreshPauseSettings();if(master&&audioCtx)master.gain.setTargetAtTime(.9,audioCtx.currentTime,.05);showToast('RÉGLAGES RÉINITIALISÉS');});
refreshPauseSettings();
$('next-level').addEventListener('click',()=>{const next=CAMPAIGN[CAMPAIGN.indexOf(selectedLevel)+1];if(next){applyLevel(next);reset(gameMode);}else returnToMainMenu();});
$('finish-menu').addEventListener('click',returnToMainMenu);
ui.sound.addEventListener('click',()=>{muted=!muted;ui.sound.textContent=muted?'♪ SON OFF':'♪ SON ON';if(master&&audioCtx)master.gain.setTargetAtTime(muted?0:.9*sfxVolume,audioCtx.currentTime,.05);saveAudioPrefs();refreshPauseSettings();if(muted)stopMusic(.3);else if(state.mode==='playing')startMusic(selectedLevel,.7);});
addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault();if(e.key==='Escape'){pause();return;}if(e.key==='Enter'&&state.mode==='intro'){reset('solo');return;}if(gameMode==='duo'&&state.mode==='playing'){if(e.key==='a'||e.key==='A')keys.left=true;if(e.key==='d'||e.key==='D')keys.right=true;if(e.key==='Shift')keys.boost=true;if(e.key==='w'||e.key==='W')keys.jump=true;if(e.key==='ArrowLeft')keys2.left=true;if(e.key==='ArrowRight')keys2.right=true;if(e.key==='Enter')keys2.boost=true;if(e.key==='ArrowUp')keys2.jump=true;}else{if(e.key==='ArrowLeft'||e.key==='a'||e.key==='A')keys.left=true;if(e.key==='ArrowRight'||e.key==='d'||e.key==='D')keys.right=true;if(e.key==='Shift'||e.key==='x'||e.key==='X')keys.boost=true;if(e.key===' '&&state.mode==='playing')keys.jump=true;}});
addEventListener('keyup',e=>{if(e.key==='ArrowLeft'||e.key==='a'||e.key==='A')keys.left=false;if(e.key==='ArrowRight'||e.key==='d'||e.key==='D')keys.right=false;if(e.key==='Shift'||e.key==='x'||e.key==='X')keys.boost=false;if(e.key===' '||e.key==='w'||e.key==='W')keys.jump=false;if(e.key==='ArrowLeft')keys2.left=false;if(e.key==='ArrowRight')keys2.right=false;if(e.key==='Enter')keys2.boost=false;if(e.key==='ArrowUp')keys2.jump=false;});
document.querySelectorAll('[data-control]').forEach(btn=>{const c=btn.dataset.control;const down=e=>{e.preventDefault();if(c==='jump'){if(state.mode==='playing'&&state.jump<=.02){state.jumpV=12.8;sound('jump');}}else keys[c]=true;};const up=e=>{e.preventDefault();if(c!=='jump')keys[c]=false;};btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointerleave',up);btn.addEventListener('pointercancel',up);});
const analog=document.getElementById('analog-stick'),knob=document.getElementById('analog-knob');
if(analog&&knob){
 let activePointer=null;
 const move=e=>{
  if(activePointer!==e.pointerId)return;
  const r=analog.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  const max=r.width*.34,dx=e.clientX-cx,dy=e.clientY-cy,dist=Math.hypot(dx,dy),scale=dist>max?max/dist:1;
  const x=dx*scale,y=dy*scale;analogX=Math.max(-1,Math.min(1,x/max));
  knob.style.transform=`translate(calc(-50% + ${x}px),calc(-50% + ${y}px))`;
  analog.classList.toggle('active',Math.abs(analogX)>.12);
 };
 const release=e=>{
  if(activePointer!==e.pointerId)return;
  activePointer=null;analogX=0;knob.style.transform='translate(-50%,-50%)';analog.classList.remove('active');
  try{analog.releasePointerCapture(e.pointerId)}catch{}
 };
 const updateFromPoint=(x,y)=>{
  const r=analog.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  const max=r.width*.34,dx=x-cx,dy=y-cy,dist=Math.hypot(dx,dy),scale=dist>max?max/dist:1;
  const px=dx*scale,py=dy*scale;analogX=Math.max(-1,Math.min(1,px/max));
  knob.style.transform=`translate(calc(-50% + ${px}px),calc(-50% + ${py}px))`;
  analog.classList.toggle('active',Math.abs(analogX)>.12);
 };
 analog.addEventListener('pointerdown',e=>{e.preventDefault();activePointer=e.pointerId;try{analog.setPointerCapture(e.pointerId)}catch{}move(e);});
 analog.addEventListener('pointermove',move);analog.addEventListener('pointerup',release);analog.addEventListener('pointercancel',release);
 // iOS Safari fallback: touch events keep steering active if pointer capture is interrupted.
 analog.addEventListener('touchstart',e=>{e.preventDefault();const t=e.changedTouches[0];if(t)updateFromPoint(t.clientX,t.clientY);},{passive:false});
 analog.addEventListener('touchmove',e=>{e.preventDefault();const t=e.changedTouches[0];if(t)updateFromPoint(t.clientX,t.clientY);},{passive:false});
 const endTouch=e=>{e.preventDefault();analogX=0;knob.style.transform='translate(-50%,-50%)';analog.classList.remove('active');};
 analog.addEventListener('touchend',endTouch,{passive:false});analog.addEventListener('touchcancel',endTouch,{passive:false});
}

// Device-aware graphics presets. Auto mode chooses a safe profile, with manual override.
const deviceInfo=(()=>{const ua=navigator.userAgent||'';const touch=('ontouchstart'in window)||navigator.maxTouchPoints>1;const tablet=/iPad|Tablet|PlayBook|Silk/i.test(ua)||(touch&&Math.min(innerWidth,innerHeight)>=700);const phone=touch&&!tablet;const kind=phone?'téléphone':tablet?'tablette':'PC';const cores=navigator.hardwareConcurrency||4;const memory=navigator.deviceMemory||4;const pc=!phone&&!tablet;ui.duoStart.classList.toggle('hidden',!pc);return {kind,phone,tablet,pc,cores,memory};})();
let qualityMode='auto',activeProfile='balanced',activePixelRatio=1.5;
const qualityProfiles={
 eco:{phone:.9,tablet:1.0,pc:1.1,shadows:false,shadowSize:512,particles:260,fog:.00205,clouds:false,bloom:0,blur:0,description:'Priorité à la fluidité : résolution réduite, ombres et post-traitement désactivés.'},
 balanced:{phone:1.0,tablet:1.2,pc:1.4,shadows:true,shadowSize:1024,particles:560,fog:.0017,clouds:true,bloom:.12,blur:.34,description:'PBR, ombres douces, bloom subtil et anticrénelage SMAA.'},
 high:{phone:1.1,tablet:1.4,pc:1.75,shadows:true,shadowSize:1536,particles:850,fog:.00155,clouds:true,bloom:.18,blur:.52,description:'HDRI, PBR complet, bloom cinématique, flou de vitesse et SMAA.'}
};
function autoProfile(){if(deviceInfo.phone)return deviceInfo.cores>=8&&deviceInfo.memory>=6?'balanced':'eco';if(deviceInfo.tablet)return deviceInfo.cores>=8?'high':'balanced';return deviceInfo.cores>=8&&deviceInfo.memory>=8?'high':'balanced';}
function applyQuality(mode,save=true){
 qualityMode=mode;activeProfile=mode==='auto'?autoProfile():mode;
 const p=qualityProfiles[activeProfile];activePixelRatio=p[deviceInfo.phone?'phone':deviceInfo.tablet?'tablet':'pc'];
 renderer.setPixelRatio(Math.min(devicePixelRatio,activePixelRatio));renderer.setSize(innerWidth,innerHeight);
 renderer.shadowMap.enabled=p.shadows;sun.castShadow=p.shadows;sun.shadow.mapSize.set(p.shadowSize,p.shadowSize);sun.shadow.radius=activeProfile==='high'?5:activeProfile==='balanced'?3:1;sun.shadow.needsUpdate=true;
 bloomPass.strength=p.bloom;velocityBlurPass.uniforms.strength.value=p.blur;postEnabled=activeProfile!=='eco';
 composer.setPixelRatio(Math.min(devicePixelRatio,activePixelRatio));composer.setSize(innerWidth,innerHeight);
 particleGeo.setDrawRange(0,p.particles);waterMat.uniforms.time.needsUpdate=true;clouds.visible=p.clouds;scene.fog.density=p.fog;
 document.querySelectorAll('[data-quality]').forEach(btn=>btn.classList.toggle('active',btn.dataset.quality===mode));
 const cycleBtn=$('quality-cycle');if(cycleBtn)cycleBtn.textContent='QUALITÉ · '+({auto:'AUTO',eco:'FLUIDITÉ',high:'BEAUTÉ'}[mode]||'AUTO');
 ui.settingsDevice.textContent='APPAREIL DÉTECTÉ : '+deviceInfo.kind.toUpperCase()+' · '+deviceInfo.cores+' CŒURS';
 ui.settingsDescription.textContent=(mode==='auto'?'Automatique · ':mode==='eco'?'Fluidité · ':'Beauté · ')+p.description;const pauseQualityNote=$('pause-quality-note');if(pauseQualityNote)pauseQualityNote.textContent=ui.settingsDescription.textContent;
 if(save){try{localStorage.setItem('azure-rush-quality',mode);}catch(e){}}
}
try{const saved=localStorage.getItem('azure-rush-quality');if(['auto','eco','high'].includes(saved))qualityMode=saved;else if(saved==='balanced')qualityMode='auto';}catch(e){}
applyQuality(qualityMode,false);
document.querySelectorAll('[data-quality]').forEach(btn=>btn.addEventListener('click',()=>applyQuality(btn.dataset.quality)));
const QUALITY_ORDER=['auto','eco','high'];
$('quality-cycle').addEventListener('click',()=>{const next=QUALITY_ORDER[(QUALITY_ORDER.indexOf(qualityMode)+1)%QUALITY_ORDER.length];applyQuality(next);showToast('QUALITÉ · '+({auto:'AUTO',eco:'FLUIDITÉ',high:'BEAUTÉ'}[next]));});
function openSettings(){if(state.mode==='playing')pause();ui.settings.classList.remove('hidden');}
function closeSettings(){ui.settings.classList.add('hidden');}
$('settings-open').addEventListener('click',openSettings);$('settings-close').addEventListener('click',closeSettings);$('settings-reset').addEventListener('click',()=>applyQuality('auto'));
const clock=new THREE.Clock();
let lastTime=performance.now(), fpsFrames=0,fpsTime=0;
let finishCelebration={timer:-1,shown:false};
function advanceRacer(st,k,dt){
 st.prevU=st.u;
 if(st.finished){
  // Roll-out: keep rolling and decelerate past the gantry instead of
  // freezing on the line; the chrono stays frozen at the crossing.
  st.speed*=Math.exp(-dt*1.15);st.u=Math.min(.997,st.u+st.speed*dt/trackLength);
  st.jumpV-=29*dt;st.jump=Math.max(0,st.jump+st.jumpV*dt);if(st.jump===0)st.jumpV=0;
  return;
 }
 st.elapsed+=dt;if(st.comboTimer>0){st.comboTimer-=dt;if(st.comboTimer<=0)st.combo=0;}st.powerTimer=Math.max(0,st.powerTimer-dt);if(st.powerTimer===0)st.activePower=null;st.trickCooldown=Math.max(0,st.trickCooldown-dt);
 const boosting=k.boost&&st.boost>0;boostEffectIntensity=Math.max(boostEffectIntensity,boosting?1:0);const target=st.activePower==='turbo'?70:(boosting?58:42);
 if(boosting){st.boost=Math.max(0,st.boost-20*dt);st.speed=lerp(st.speed,st.activePower==='turbo'?76:62,dt*2.2);}else{st.boost=Math.min(100,st.boost+9*dt);st.speed=lerp(st.speed,target,dt*1.35);}
 st.velocity+=((k.right?1:0)-(k.left?1:0))*25*(st===state?steerSensitivity:1)*dt;st.velocity*=Math.exp(-dt*5.8);st.lateral+=st.velocity*dt;const edge=lateralLimitAt(st.u);if(Math.abs(st.lateral)>edge){st.lateral=Math.sign(st.lateral)*edge;st.velocity*=.18;}st.u+=st.speed*dt/trackLength;
 const wasAirborne=st.jump>.05;st.jumpV-=29*dt;st.jump=Math.max(0,st.jump+st.jumpV*dt);if(st.jump===0)st.jumpV=0;
 if(k.jump&&!st.jumpLatch&&st.jump<=.02){st.jumpV=12.8;st.jump=.01;sound('jump');}
 if(st.jump>.25){st.airTime+=dt;if((k.left||k.right)&&st.trickCooldown<=0){st.trickSpin+=(k.left?-1:1)*Math.PI*1.5;st.trickValue+=150;st.trickCooldown=.42;showToast('FIGURE AÉRIENNE +150');sound('trick');}}
 if(wasAirborne&&st.jump<=.02){if(st.airTime>.25)sound('land');if(st.trickValue){const award=awardCombo(st,st.trickValue+Math.round(st.airTime*120));showToast('ATTERRISSAGE PARFAIT · +'+award+(comboMultiplier(st)>1?' · COMBO ×'+comboMultiplier(st):''));sound('trick');}st.airTime=0;st.trickSpin=0;st.trickValue=0;}
 st.jumpLatch=!!k.jump;st.score+=Math.round(st.speed*dt*2);
 if(!st.finishAnnounced&&st.prevU<.95&&st.u>=.95){st.finishAnnounced=true;showToast('DERNIER SPRINT · ARRIVÉE EN VUE');}
 if(st.prevU<FINISH_U&&st.u>=FINISH_U){st.finished=true;st.score+=500;showToast('🏁 ARRIVÉE · +500');sound('finish');}
}
function resolvePipCollision(dt){
 state.collisionCooldown=Math.max(0,state.collisionCooldown-dt);state2.collisionCooldown=Math.max(0,state2.collisionCooldown-dt);
 if(state.finished||state2.finished||state.collisionCooldown>0||state2.collisionCooldown>0)return;
 const longitudinal=Math.abs(state.u-state2.u)*trackLength;
 const lateral=state2.lateral-state.lateral;
 if(longitudinal>2.65||Math.abs(lateral)>1.78||Math.abs(state.jump-state2.jump)>2.1)return;
 const direction=Math.abs(lateral)>.05?Math.sign(lateral):(state.velocity<=state2.velocity?1:-1);
 const midpoint=(state.lateral+state2.lateral)*.5;
 state.lateral=clamp(midpoint-direction*.94,-lateralLimitAt(state.u),lateralLimitAt(state.u));
 state2.lateral=clamp(midpoint+direction*.94,-lateralLimitAt(state2.u),lateralLimitAt(state2.u));
 state.velocity-=direction*5.2;state2.velocity+=direction*5.2;
 state.speed=Math.max(16,state.speed*.94);state2.speed=Math.max(16,state2.speed*.94);
 state.shake=state2.shake=.28;state.collisionCooldown=state2.collisionCooldown=.34;breakCombo(state);breakCombo(state2);
 sound('hit');
}
const contactShadowTexture=(()=>{const size=96,data=new Uint8Array(size*size*4);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const d=Math.hypot((x-size/2)/(size/2),(y-size/2)/(size/2));const a=Math.max(0,1-d*d);const k=(y*size+x)*4;data[k]=8;data[k+1]=20;data[k+2]=28;data[k+3]=Math.round(150*a*a);}const tex=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);tex.needsUpdate=true;return tex;})();
function makeContactShadow(){const mesh=new THREE.Mesh(new THREE.PlaneGeometry(4.6,2.8),new THREE.MeshBasicMaterial({map:contactShadowTexture,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));mesh.renderOrder=2;scene.add(mesh);return mesh;}
const contactShadows=[makeContactShadow(),makeContactShadow()];
function poseRacer(st,player,cam,dt,time,playerIndex=0){const u=clamp(st.u,0,.999),f=at(u);st.visualJump=lerp(st.visualJump??st.jump,st.jump,1-Math.exp(-dt*(st.jump>(st.visualJump??0)?10:7)));const pos=f.p.clone().addScaledVector(f.b,st.lateral).addScaledVector(f.n,.14+st.visualJump);player.position.copy(pos);const shadow=contactShadows[playerIndex];shadow.position.copy(f.p).addScaledVector(f.b,st.lateral).addScaledVector(f.n,.075);shadow.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),f.n);shadow.material.opacity=clamp(1-st.jump/8,.16,.9);shadow.scale.setScalar(1+st.jump*.1);shadow.visible=st.jump<9;const basis=new THREE.Matrix4().makeBasis(f.b,f.n,f.t.clone().negate());player.quaternion.setFromRotationMatrix(basis);const spinTarget=st.tumble>0?(1-Math.pow(st.tumble/.78,2))*Math.PI*2:0;
 st.visualRoll=lerp(st.visualRoll??0,spinTarget+(st.jump>.25?st.trickSpin:0),1-Math.exp(-dt*7.5));
 st.visualLean=lerp(st.visualLean??0,clamp(-st.velocity*.018,-.22,.22),1-Math.exp(-dt*6));
 st.visualPitch=lerp(st.visualPitch??0,clamp(-st.jumpV*.012,-.24,.28),1-Math.exp(-dt*6.5));
 player.rotateY(st.visualRoll);player.rotateZ(st.visualLean);player.rotateX(st.visualPitch);const target=f.p.clone().addScaledVector(f.n,4.5).addScaledVector(f.t,-10.5).addScaledVector(f.b,st.lateral*.42);cam.position.lerp(target,1-Math.exp(-dt*3.6));cam.up.lerp(f.n,1-Math.exp(-dt*4));const look=f.p.clone().addScaledVector(f.t,19+st.speed*.12).addScaledVector(f.n,2.3);cam.lookAt(look);cam.up.normalize();cam.fov=lerp(cam.fov,62+Math.min(18,Math.max(0,st.speed-30)*.48),1-Math.exp(-dt*2.8));cam.updateProjectionMatrix();return f;}
function updateObjectiveArrow(){
 const el=$('objective-arrow');
 if(gameMode!=='solo'||state.mode!=='playing'||state.finished){el.classList.add('hidden');return;}
 let targetU=FINISH_U,targetLateral=0,label='🏁';
 if(selectedChallenge==='ringhunt'&&state.rings<25){
  const next=rings.filter(r=>r.active&&r.u>state.u+.001).sort((a,b)=>a.u-b.u)[0];
  if(next){targetU=next.u;targetLateral=next.lateral;label='◇';}
 }
 const f=at(targetU),world=f.p.clone().addScaledVector(f.b,targetLateral).addScaledVector(f.n,2.5);
 const projected=world.clone().project(camera);
 const behind=projected.z>1;
 let x=(projected.x*.5+.5)*innerWidth,y=(-projected.y*.5+.5)*innerHeight;
 if(behind){x=innerWidth-x;y=innerHeight;}
 const marginX=64,topY=118,bottomY=Math.max(topY+40,innerHeight-150);
 if(!behind&&x>marginX&&x<innerWidth-marginX&&y>topY&&y<bottomY){el.classList.add('hidden');return;}
 const cx=clamp(x,marginX,innerWidth-marginX),cy=clamp(y,topY,bottomY);
 const angle=Math.atan2(y-innerHeight/2,x-innerWidth/2);
 el.classList.remove('hidden');
 el.style.left=cx+'px';el.style.top=cy+'px';
 $('objective-icon').style.transform='rotate('+angle+'rad)';
 const meters=Math.max(0,Math.round((targetU-state.u)*trackLength));
 $('objective-distance').textContent=label+' '+meters+' M';
}
function update(dt,time){
 boostEffectIntensity=0;
 pollGamepads();
 /* v0.6.0: the scene is truly frozen behind the pause menu — no water,
    rings, particles, camera drift or chrono advance while paused. */
 if(state.mode==='paused')return;
 updateFireworks(dt);
 waterMat.uniforms.time.value=time;
 if(state.mode==='playing'){
  advanceRacer(state,readControls(0),dt);if(gameMode==='solo'){ghostSampleClock+=dt;if(ghostSampleClock>=GHOST_SAMPLE_STEP){ghostSampleClock-=GHOST_SAMPLE_STEP;ghostSamples.push([state.u,state.lateral,state.jump]);}}if(gameMode==='duo'){advanceRacer(state2,readControls(1),dt);resolvePipCollision(dt);}
  for(const r of rings){if(!r.active)continue;const racers=gameMode==='duo'?[state,state2]:[state];let winner=null,best=.007;for(const st of racers){const du=Math.abs(r.u-st.u);if(du<.00028&&Math.abs(r.lateral-st.lateral)<(st.activePower==='magnet'?5.2:1.35)&&(!r.elevated||st.jump>0.8)){best=du;winner=st;}}if(winner){r.active=false;r.mesh.visible=false;winner.rings++;awardCombo(winner,100);winner.boost=Math.min(100,winner.boost+2.2);sound('ring');}}
  for(const o of obstacles){for(let pi=0;pi<(gameMode==='duo'?2:1);pi++){const st=pi===0?state:state2,flag=pi===0?'hit1':'hit2';if(gameMode==='solo'?o.hit:o[flag])continue;if(Math.abs(o.u-st.u)<.00032&&Math.abs(o.lane-st.lateral)<1.55&&st.jump<1.6){if(gameMode==='solo')o.hit=true;else o[flag]=true;o.mesh.visible=gameMode==='solo'||(o.hit1&&o.hit2)?false:true;if(st.activePower==='shield'){st.activePower=null;st.powerTimer=0;showToast('BOUCLIER · IMPACT ABSORBÉ');sound('power');}else{st.speed=Math.max(13,st.speed*.56);st.shake=.45;st.tumble=.78;st.score=Math.max(0,st.score-100);st.collisions++;breakCombo(st);sound('hit');}}}}
  for(const b of boosts){for(let pi=0;pi<(gameMode==='duo'?2:1);pi++){const st=pi===0?state:state2,flag=pi===0?'used1':'used2';if(gameMode==='solo'?b.used:b[flag])continue;if(st.prevU<b.u&&st.u>=b.u&&Math.abs(st.lateral)<2.6&&st.jump<2.2){if(gameMode==='solo')b.used=true;else b[flag]=true;b.mesh.visible=gameMode==='solo'||(b.used1&&b.used2)?false:true;st.boost=Math.min(100,st.boost+28);st.speed=Math.min(68,st.speed+16);awardCombo(st,50);sound('boost');}}}
  // Keep all ramps visible: hiding by a small progress threshold made them vanish while still in view.
  for(const p of powerups){p.mesh.rotation.y+=dt*1.8;for(let pi=0;pi<(gameMode==='duo'?2:1);pi++){const st=pi===0?state:state2,flag=pi===0?'used1':'used2';if(gameMode==='solo'?p.used:p[flag])continue;if(Math.abs(p.u-st.u)<.00032&&Math.abs(p.lane-st.lateral)<2.5){if(gameMode==='solo')p.used=true;else p[flag]=true;p.mesh.visible=gameMode==='solo'||(p.used1&&p.used2)?false:true;st.activePower=p.type;st.powerTimer=p.type==='turbo'?5.5:8;if(p.type==='turbo')awardCombo(st,50);st.boost=Math.min(100,st.boost+18);showToast(({shield:'BOUCLIER',magnet:'AIMANT À RINGS',turbo:'TURBO'}[p.type])+' · '+Math.ceil(st.powerTimer)+' S');sound('power');}}}
  // Swept crossing (prevU -> u) so a frame can never jump over the ramp,
  // and lateral tolerance matching the ramp's full visual width: driving
  // over any part of the 11.45-wide ramp launches, as it looks like it should.
  for(const r of ramps){for(let pi=0;pi<(gameMode==='duo'?2:1);pi++){const st=pi===0?state:state2,flag=pi===0?'used1':'used2';if(gameMode==='solo'?r.used:r[flag])continue;if(st.prevU<r.u&&st.u>=r.u&&Math.abs(r.lane-st.lateral)<5.5&&st.jump<2.2){if(gameMode==='solo')r.used=true;else r[flag]=true;st.jumpV=Math.max(st.jumpV,Math.min(18,15+st.speed*.045));st.jump=Math.max(st.jump,.04);const rampAward=awardCombo(st,75);showToast('TREMPLIN · FIGURE +'+rampAward+(comboMultiplier(st)>1?' · COMBO ×'+comboMultiplier(st):''));sound('ramp');}}}
  state.shake=Math.max(0,state.shake-dt*1.8);state2.shake=Math.max(0,state2.shake-dt*1.8);state.tumble=Math.max(0,state.tumble-dt);state2.tumble=Math.max(0,state2.tumble-dt);
  if(state.finished&&(gameMode==='solo'||state2.finished)){
   if(finishCelebration.timer<0){finishCelebration.timer=1.2;launchFireworks(gameMode==='solo'?medalFor(state.elapsed,state.rings):3);}
   else if(!finishCelebration.shown){
    finishCelebration.timer-=dt;
    if(finishCelebration.timer<=0){
     finishCelebration.shown=true;launchFireworks(gameMode==='solo'?medalFor(state.elapsed,state.rings):3);state.mode='finished';stopMusic(1.6);engineUpdate(0);ui.finish.classList.remove('hidden');
     const winner=gameMode==='duo'?(state.score>=state2.score?'JOUEUR 1':'JOUEUR 2'):'PIP';
     const stageIndex=CAMPAIGN.indexOf(selectedLevel),nextLevel=CAMPAIGN[stageIndex+1]||null;
     try{const done=Number(localStorage.getItem('azure-rush-campaign'))||0;if(stageIndex+1>done)localStorage.setItem('azure-rush-campaign',String(stageIndex+1));}catch(e){}
     $('campaign-progress').textContent='CAMPAGNE · STAGE '+(stageIndex+1)+'/'+CAMPAIGN.length+' · '+levelThemes[selectedLevel].name+(nextLevel?' → '+levelThemes[nextLevel].name:' · TERMINÉE 🏆');
     $('next-level').textContent=nextLevel?('NIVEAU SUIVANT · '+levelThemes[nextLevel].name+' ↗'):'CAMPAGNE TERMINÉE · MENU ↗';
     if(gameMode==='solo'){
      const previousGhostTime=ghostBestTime,newRecord=state.elapsed<previousGhostTime;try{if(newRecord&&ghostSamples.length>2)localStorage.setItem('azure-rush-ghost-'+selectedLevel,JSON.stringify({elapsed:state.elapsed,samples:ghostSamples,pilot:pilotName(),vehicleName:vehicleName()}));}catch(e){}
      const key='azure-rush-best-'+selectedLevel+'-'+selectedChallenge;let best=0;try{best=Number(localStorage.getItem(key))||0;if(!best||state.elapsed<best){localStorage.setItem(key,String(state.elapsed));best=state.elapsed;}}catch(e){}
      const objective=selectedChallenge==='ringhunt'?(state.rings>=25?'OBJECTIF ATTEINT':'OBJECTIF : 25 RINGS · '+state.rings+'/25'):selectedChallenge==='time'?'CHRONO · '+state.elapsed.toFixed(2)+' S':'RECORD · '+best.toFixed(2)+' S';
      const rank=state.rings>=25&&state.elapsed<170?'S':state.rings>=18?'A':state.rings>=10?'B':'C';
      const medal=medalFor(state.elapsed,state.rings),previousMedal=storedMedal(selectedLevel);
      try{if(medal>previousMedal)localStorage.setItem('azure-rush-medal-'+selectedLevel,String(medal));}catch(e){}
      refreshMedalMenu();
      const ghostText=!Number.isFinite(previousGhostTime)?'👻 FANTÔME CRÉÉ · '+state.elapsed.toFixed(2)+' S':newRecord?'👻 NOUVEAU RECORD · −'+(previousGhostTime-state.elapsed).toFixed(2)+' S SUR TON FANTÔME':'👻 FANTÔME DEVANT · +'+(state.elapsed-previousGhostTime).toFixed(2)+' S';
      const nextMedal=medal===1?' · PROCHAIN ARGENT : 18 RINGS OU < 175 S':medal===2?' · PROCHAIN OR : 25 RINGS + < 170 S':'';
      $('medal-result').textContent=MEDALS[medal].icon+' MÉDAILLE '+MEDALS[medal].name+(medal>previousMedal?' · NOUVELLE !':'')+nextMedal;
      $('finish-identity').textContent='👤 '+identityLabel();lastPostcardResult={pilot:pilotName(),vehicleName:vehicleName(),level:selectedLevel,levelName:levelThemes[selectedLevel].name,stage:stageIndex+1,score:state.score,rings:state.rings,elapsed:state.elapsed,rank,medal:MEDALS[medal].name,medalIcon:MEDALS[medal].icon,bestCombo:state.bestCombo,comboMultiplier:comboMultiplier({combo:state.bestCombo}),ghostText};ui.final.textContent='RANG '+rank+' · '+state.score.toLocaleString('fr-FR')+' PTS · '+state.rings+' RINGS · '+state.elapsed.toFixed(2)+' S · '+objective+' · MEILLEUR COMBO ×'+comboMultiplier({combo:state.bestCombo})+' ('+state.bestCombo+') · '+ghostText;
     }else{$('medal-result').textContent='';$('finish-identity').textContent='👤 '+identityLabel();lastPostcardResult={pilot:pilotName(),vehicleName:vehicleName(),level:selectedLevel,levelName:levelThemes[selectedLevel].name,stage:stageIndex+1,score:Math.max(state.score,state2.score),rings:Math.max(state.rings,state2.rings),elapsed:Math.max(state.elapsed,state2.elapsed),rank:winner,medal:'DUO',medalIcon:'🏁',bestCombo:Math.max(state.bestCombo,state2.bestCombo),comboMultiplier:comboMultiplier({combo:Math.max(state.bestCombo,state2.bestCombo)}),ghostText:winner+' GAGNE · '+state.score+' / '+state2.score+' PTS'};ui.final.textContent=winner+' GAGNE · '+state.score+' / '+state2.score+' PTS';}
    }
   }
  }
  if(gameMode==='duo'&&state2.finished&&state.finished){} 
  engineUpdate(Math.max(state.speed,state2.speed),boostEffectIntensity>0);
 }
 const f=poseRacer(state,vehicleFor(0),camera,dt,time,0);
 updateBoostStreaks(dt);
 if(gameMode==='solo'&&state.mode==='playing'&&ghostPlayback.length){const sample=ghostPlayback[Math.min(ghostPlayback.length-1,Math.floor(state.elapsed/GHOST_SAMPLE_STEP))];if(sample){const gf=at(sample[0]);ghostActor.position.copy(gf.p).addScaledVector(gf.b,sample[1]).addScaledVector(gf.n,.16+sample[2]);ghostActor.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(gf.b,gf.n,gf.t.clone().negate()));ghostActor.visible=true;}}else ghostActor.visible=false;
 if(gameMode==='duo'){const f2=poseRacer(state2,vehicleFor(1),camera2,dt,time,1);antenna.rotation.z=Math.sin(time*8)*.12;scarf.rotation.y=-.3+Math.sin(time*9)*.35;scarf.rotation.z=Math.sin(time*8)*.16;treads.forEach((t,i)=>{t.rotation.x=time*state.speed*.08*(i?1:-1);});}
 for(const b of boosts)if(b.mesh.visible)b.mesh.scale.setScalar(1+Math.sin(time*6+b.u*240)*.07);
 for(const w of boosterWheels)w.rotation.x+=dt*7;
 for(const r of rings)if(r.active){
 // Spin around the upright diameter, like classic arcade collectibles.
 r.mesh.rotateY(dt*3.8);
 r.mesh.scale.setScalar(1+Math.sin(time*2+r.phase)*.035);
}
 sky.position.copy(camera.position);
 updateObjectiveArrow();
 ui.rings.textContent=String(state.rings).padStart(3,'0');ui.speed.textContent=String(Math.round(state.speed*3.6)).padStart(3,'0');ui.boost.style.width=state.boost+'%';
 ui.p1Speed.textContent=Math.round(state.speed*3.6)+' KM/H';ui.p2Speed.textContent=Math.round(state2.speed*3.6)+' KM/H';ui.p1Rings.textContent=state.rings+' RINGS';ui.p2Rings.textContent=state2.rings+' RINGS';
 if(gameMode==='solo'){const mult=comboMultiplier(state);ui.comboMeter.textContent=state.combo>0?'COMBO ×'+mult+' · '+state.combo+' · '+Math.max(0,state.comboTimer).toFixed(1)+' S':'COMBO ×1';ui.comboMeter.classList.toggle('hot',mult>=3);const gd=state.mode==='playing'?ghostDeltaSeconds():null;if(gd===null){ui.ghostDelta.textContent='👻 FANTÔME À CRÉER';ui.ghostDelta.className='';}else{ui.ghostDelta.textContent='👻 '+(gd>=0?'+':'−')+Math.abs(gd).toFixed(2)+' S';ui.ghostDelta.className=gd>=0?'ahead':'behind';}}
 ui.status.textContent=gameMode==='duo'?'P1 '+Math.round(state.speed*3.6)+' · P2 '+Math.round(state2.speed*3.6):(state.activePower?state.activePower.toUpperCase()+' · '+Math.ceil(state.powerTimer)+'S':'AZURE RUSH · FULL THROTTLE');
 const a=particleGeo.attributes.position;for(let i=0;i<particleGeo.drawRange.count;i++){const z=a.getZ(i);if(z>f.p.z+25)a.setZ(i,z-1180);if(z<f.p.z-1250)a.setZ(i,z+1180);a.setZ(i,a.getZ(i)-Math.max(state.speed,state2.speed)*dt*1.7);}a.needsUpdate=true;
}

/* v0.3.1 finish postcard — original canvas art + live scene capture,
   inspired by the save-a-postcard idea, no third-party asset copied.
   Export is a 1200x630 PNG, shareable through the native share sheet
   (iPhone) with a download fallback. */
let lastPostcardResult=null,lastPostcardBlob=null,lastPostcardUrl='';
const POSTCARD_THEMES={azure:['#8fe8f2','#1689c9','#ff765f'],neon:['#3b1d78','#090d2b','#ff3dcb'],frost:['#e8f7ff','#5d9fd0','#ffb35e'],canyon:['#ffc38a','#8f3b43','#ffd26e'],emerald:['#9fe8b8','#0d5c52','#ffd16a']};
function postcardData(){
 if(lastPostcardResult)return lastPostcardResult;
 const medal=medalFor(state.elapsed,state.rings);
 return {pilot:pilotName(),vehicleName:vehicleName(),level:selectedLevel,levelName:levelThemes[selectedLevel].name,stage:CAMPAIGN.indexOf(selectedLevel)+1,score:state.score,rings:state.rings,elapsed:state.elapsed,rank:'—',medal:MEDALS[medal].name,medalIcon:MEDALS[medal].icon,bestCombo:state.bestCombo,comboMultiplier:comboMultiplier({combo:state.bestCombo}),ghostText:''};
}
function drawPostcard(){
 const d=postcardData(),canvas=document.createElement('canvas');canvas.width=1200;canvas.height=630;
 const ctx=canvas.getContext('2d'),colors=POSTCARD_THEMES[d.level]||POSTCARD_THEMES.azure;
 const grad=ctx.createLinearGradient(0,0,1200,630);grad.addColorStop(0,colors[0]);grad.addColorStop(.58,colors[1]);grad.addColorStop(1,'#041826');ctx.fillStyle=grad;ctx.fillRect(0,0,1200,630);
 // Live scene capture when the WebGL buffer can be read in the same frame.
 try{
  syncVehicleVisibility(true,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  if(postEnabled)composer.render(.016);else renderer.render(scene,camera);
  const src=renderer.domElement,scale=Math.max(1200/src.width,630/src.height),w=src.width*scale,h=src.height*scale;
  ctx.globalAlpha=.88;ctx.drawImage(src,(1200-w)/2,(630-h)/2,w,h);ctx.globalAlpha=1;
 }catch(e){}
 const shade=ctx.createLinearGradient(0,250,0,630);shade.addColorStop(0,'rgba(2,19,28,0)');shade.addColorStop(.55,'rgba(2,19,28,.58)');shade.addColorStop(1,'rgba(2,19,28,.94)');ctx.fillStyle=shade;ctx.fillRect(0,0,1200,630);
 ctx.strokeStyle='rgba(255,255,255,.92)';ctx.lineWidth=18;ctx.strokeRect(9,9,1182,612);
 ctx.strokeStyle=colors[2];ctx.lineWidth=4;ctx.strokeRect(34,34,1132,562);
 // Stamp
 ctx.save();ctx.translate(1018,58);ctx.rotate(.06);ctx.fillStyle='#fff8e8';ctx.fillRect(0,0,126,150);ctx.strokeStyle=colors[2];ctx.setLineDash([7,6]);ctx.lineWidth=3;ctx.strokeRect(8,8,110,134);ctx.setLineDash([]);ctx.fillStyle=colors[1];ctx.font='900 58px system-ui,sans-serif';ctx.textAlign='center';ctx.fillText('A',63,76);ctx.font='800 17px system-ui,sans-serif';ctx.fillText('AZURE',63,106);ctx.fillText('RUSH',63,128);ctx.restore();
 ctx.textAlign='left';ctx.fillStyle='#ffffff';ctx.font='900 34px system-ui,sans-serif';ctx.fillText('AZURE RUSH',64,92);
 ctx.font='800 19px system-ui,sans-serif';ctx.fillStyle='#c9f7ff';ctx.fillText('CARTE POSTALE · STAGE '+d.stage+'/5',64,124);
 ctx.font='800 24px system-ui,sans-serif';ctx.fillStyle='#ffffff';ctx.fillText('👤 '+(d.pilot||'PILOTE')+' · '+(d.vehicleName||'PIP'),64,162);
 ctx.font='900 82px system-ui,sans-serif';ctx.fillStyle='#ffffff';ctx.fillText(d.levelName,60,438);
 ctx.font='900 38px system-ui,sans-serif';ctx.fillStyle='#ffe27a';ctx.fillText(d.medalIcon+' MÉDAILLE '+d.medal+' · RANG '+d.rank,64,492);
 ctx.font='800 30px system-ui,sans-serif';ctx.fillStyle='#ffffff';
 ctx.fillText(d.score.toLocaleString('fr-FR')+' PTS · '+d.rings+' RINGS · '+d.elapsed.toFixed(2)+' S · COMBO ×'+d.comboMultiplier+' ('+d.bestCombo+')',64,542);
 ctx.font='700 22px system-ui,sans-serif';ctx.fillStyle='#bff5ff';
 const date=new Date().toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
 ctx.fillText((d.ghostText?d.ghostText+' · ':'')+date,64,582);
 ctx.font='700 19px system-ui,sans-serif';ctx.fillStyle='#ffe9c9';
 ctx.fillText('Jouer : fff3347.github.io/AZURE-RUSH · Portail : fff3347.github.io/GAME-DOCK',64,612);
 return canvas;
}
/* v0.3.3 postcard share fix — Outlook iOS turned the shared PNG into an
   empty "no_name" attachment when files were shared together with title+text.
   The File is now prebuilt and validated (non-empty PNG, explicit ASCII
   filename) as soon as the preview is ready, shared files-only inside the
   tap gesture, with an automatic download fallback. */
let lastPostcardFile=null;
function postcardFileName(d){const level=String((d&&d.level)||'azure').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'azure';return 'azure-rush-'+level+'-carte-postale.png';}
function canvasPngBlob(canvas){
 return new Promise(resolve=>{
  const fallback=()=>{try{const bin=atob(canvas.toDataURL('image/png').split(',')[1]||'');const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);resolve(bytes.length>1024?new Blob([bytes],{type:'image/png'}):null);}catch(e){resolve(null);}};
  try{canvas.toBlob(blob=>{if(blob&&blob.size>1024)resolve(blob.type==='image/png'?blob:new Blob([blob],{type:'image/png'}));else fallback();},'image/png');}catch(e){fallback();}
 });
}
async function refreshPostcard(){
 let blob=await canvasPngBlob(drawPostcard());
 if(!blob)blob=await canvasPngBlob(drawPostcard());
 lastPostcardBlob=blob;
 lastPostcardFile=blob?new File([blob],postcardFileName(postcardData()),{type:'image/png',lastModified:Date.now()}):null;
 if(lastPostcardUrl&&lastPostcardUrl.startsWith('blob:'))URL.revokeObjectURL(lastPostcardUrl);
 lastPostcardUrl=blob?URL.createObjectURL(blob):'';
 if(lastPostcardUrl)$('postcard-preview').src=lastPostcardUrl;
 $('postcard-status').textContent=blob?'Prête à partager · '+lastPostcardFile.name+' · '+Math.max(1,Math.round(blob.size/1024))+' Ko.':'Génération impossible ici · réessaie ou ferme puis rouvre la carte postale.';
 return blob;
}
const POSTCARD_SUBJECT='Regarde mon record !';
const GAME_URL='https://fff3347.github.io/AZURE-RUSH/';
const PORTAL_URL='https://fff3347.github.io/GAME-DOCK/';
function postcardMailText(d){
 return 'Objet : '+POSTCARD_SUBJECT+'\n\nAZURE RUSH · '+(d.pilot||'PILOTE')+' · '+(d.vehicleName||'PIP')+' · '+d.levelName+' · '+d.score.toLocaleString('fr-FR')+' pts · médaille '+d.medal+'\n\nJouer à AZURE RUSH : '+GAME_URL+'\nPortail GAME-DOCK : '+PORTAL_URL;
}
function postcardBody(d){
 return 'AZURE RUSH · '+(d.pilot||'PILOTE')+' · '+(d.vehicleName||'PIP')+' · '+d.levelName+' · '+d.score.toLocaleString('fr-FR')+' pts · médaille '+d.medal+'\n\nJouer à AZURE RUSH : '+GAME_URL+'\nPortail GAME-DOCK : '+PORTAL_URL;
}
async function sharePostcardMail(){
 const d=postcardData(),body=postcardBody(d);
 const file=(lastPostcardFile&&lastPostcardFile.size>1024)?lastPostcardFile:null;
 // File share: title is meant to become the subject, text carries the
 // result + both links, files carries the validated PNG attachment.
 // Some mail apps (seen in Gmail on iOS) drop the title when a file is
 // attached, so copy the subject alone for a one-paste fix. The primary
 // MAIL button uses mailto, which guarantees the subject field.
 try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(POSTCARD_SUBJECT).catch(()=>{});}catch(e){}
 try{
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})){
   await navigator.share({title:POSTCARD_SUBJECT,text:body,files:[file]});
   $('postcard-status').textContent='Mail + PNG prêt. Si l’objet reste vide, colle-le : « '+POSTCARD_SUBJECT+' » est copié.';
   return;
  }
  throw new Error('file share unavailable');
 }catch(e){
  if(e&&e.name==='AbortError')return;
  $('postcard-status').textContent='Partage mail indisponible ici · mail texte ouvert, PNG téléchargé à joindre.';
  await downloadPostcard();
  openPostcardMailText();
 }
}
async function sharePostcard(){
 const d=postcardData();
 try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(postcardMailText(d)).catch(()=>{});}catch(e){}
 const file=(lastPostcardFile&&lastPostcardFile.size>1024)?lastPostcardFile:null;
 try{
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file]});$('postcard-status').textContent='PNG partagé · objet, résultat et liens copiés : colle-les dans le mail.';return;}
  throw new Error('file share unavailable');
 }catch(e){
  if(e&&e.name==='AbortError')return;
  $('postcard-status').textContent='Partage du fichier indisponible ici · téléchargement du PNG lancé.';
  await downloadPostcard();
 }
}
async function downloadPostcard(){
 const blob=(lastPostcardBlob&&lastPostcardBlob.size>1024)?lastPostcardBlob:await refreshPostcard();
 if(!blob){$('postcard-status').textContent='PNG impossible à générer ici · réessaie.';return;}
 const url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download=postcardFileName(postcardData());document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),4000);
 $('postcard-status').textContent='PNG téléchargé · '+a.download+' · '+Math.max(1,Math.round(blob.size/1024))+' Ko.';
}
function openPostcardMailText(){
 const d=postcardData();
 const body=postcardBody(d);
 const href='mailto:?subject='+encodeURIComponent(POSTCARD_SUBJECT)+'&body='+encodeURIComponent(body);
 const a=document.createElement('a');a.href=href;a.rel='noopener';document.body.appendChild(a);a.click();a.remove();
 $('postcard-status').textContent='Mail ouvert : objet « '+POSTCARD_SUBJECT+' » + liens jeu et GAME-DOCK.';
}
$('postcard-open').addEventListener('click',async()=>{sound('click');$('postcard-panel').classList.remove('hidden');await refreshPostcard();});
$('postcard-close').addEventListener('click',()=>$('postcard-panel').classList.add('hidden'));
$('postcard-share').addEventListener('click',sharePostcard);
$('postcard-mail').addEventListener('click',sharePostcardMail);
$('postcard-mail-text').addEventListener('click',openPostcardMailText);
$('postcard-download').addEventListener('click',downloadPostcard);
function animate(now){requestAnimationFrame(animate);const dt=Math.min(.04,(now-lastTime)/1000);lastTime=now;fpsFrames++;fpsTime+=dt;if(fpsTime>2){const fps=Math.round(fpsFrames/fpsTime);if(fps<30){const next=Math.max(.78,renderer.getPixelRatio()*.92);renderer.setPixelRatio(next);composer.setPixelRatio(next);composer.setSize(innerWidth,innerHeight);}fpsFrames=0;fpsTime=0;}update(dt,now/1000);if(gameMode==='duo'&&state.mode!=='intro'){const w=Math.floor(innerWidth/2),h=innerHeight;camera.aspect=w/h;camera.updateProjectionMatrix();camera2.aspect=w/h;camera2.updateProjectionMatrix();renderer.setScissorTest(true);syncVehicleVisibility(true,false);renderer.setViewport(0,0,w,h);renderer.setScissor(0,0,w,h);renderer.render(scene,camera);syncVehicleVisibility(false,true);renderer.setViewport(w,0,innerWidth-w,h);renderer.setScissor(w,0,w,h);renderer.render(scene,camera2);syncVehicleVisibility(true,true);renderer.setScissorTest(false);}else{syncVehicleVisibility(true,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();const elapsed=Math.max(.001,(now-previousCameraTime)/1000),dx=camera.position.x-previousCameraPosition.x,dy=camera.position.y-previousCameraPosition.y,dz=camera.position.z-previousCameraPosition.z;velocityBlurPass.uniforms.velocity.value.set(clamp(dx*.0025,-.012,.012),clamp((-dz*.00011+dy*.0012),-.014,.014));previousCameraPosition.copy(camera.position);previousCameraTime=now;renderer.setViewport(0,0,innerWidth,innerHeight);if(postEnabled){composer.render(dt);}else renderer.render(scene,camera);}}
requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();camera2.aspect=Math.max(.5,innerWidth/2)/innerHeight;camera2.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,activePixelRatio));renderer.setSize(innerWidth,innerHeight);composer.setPixelRatio(Math.min(devicePixelRatio,activePixelRatio));composer.setSize(innerWidth,innerHeight);});
// Procedural tangent-space normal and roughness maps are shared across the
// existing mesh materials; this adds surface breakup without extra draw calls.
function makeProceduralPBRMaps(seed=1,size=128){
 const normal=new Uint8Array(size*size*4),rough=new Uint8Array(size*size*4);
 const height=(x,y)=>Math.sin((x+seed*17)*.19)*.42+Math.cos((y-seed*11)*.23)*.34+Math.sin((x+y)*.11+seed)*.24;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const dx=(height(x+1,y)-height(x-1,y))*.72,dy=(height(x,y+1)-height(x,y-1))*.72;
  const nx=-dx,ny=-dy,nz=1,len=Math.hypot(nx,ny,nz),i=(y*size+x)*4;
  normal[i]=Math.round((nx/len*.5+.5)*255);normal[i+1]=Math.round((ny/len*.5+.5)*255);normal[i+2]=Math.round((nz/len*.5+.5)*255);normal[i+3]=255;
  const grain=(Math.sin(x*12.9898+y*78.233+seed*31.7)*43758.5453)%1;
  const rv=clamp(.72+grain*.12+height(x,y)*.07,.42,.98)*255;rough[i]=rough[i+1]=rough[i+2]=rv;rough[i+3]=255;
 }
 const make=(data)=>{const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(5,5);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;};
 return {normal:make(normal),roughness:make(rough)};
}
const pbrMaps=makeProceduralPBRMaps(7);
scene.traverse(o=>{if(!o.isMesh)return;const list=Array.isArray(o.material)?o.material:[o.material];for(const m of list){if(m&&m.isMeshStandardMaterial){m.normalMap=pbrMaps.normal;m.normalScale.set(.16,.16);m.roughnessMap=pbrMaps.roughness;m.envMapIntensity=m.metalness>.35?.75:.38;m.needsUpdate=true;}}});
renderer.toneMappingExposure=.9;materials.road.envMapIntensity=.3;
ui.loading.textContent='V0.6.2 · SOUTIEN PAYPAL · READY';
