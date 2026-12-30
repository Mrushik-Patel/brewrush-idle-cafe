import * as THREE from 'three';

// Original proportioned adult silhouettes with articulated shoulders, hips,
// knees, shoes and carried items. Geometry is still intentionally mobile-safe.
export function makeStreetCharacter({shirt=0x8d5b46,apron=null,hat=false,skin=0xd9a986,hair=0x47352e,pants=0x363b40}={},makeCup){
  const g=new THREE.Group();
  const mats={
    skin:new THREE.MeshStandardMaterial({color:skin,roughness:.76}),
    shirt:new THREE.MeshStandardMaterial({color:shirt,roughness:.86}),
    pants:new THREE.MeshStandardMaterial({color:pants,roughness:.91}),
    shoe:new THREE.MeshStandardMaterial({color:0x27272a,roughness:.65}),
    hair:new THREE.MeshStandardMaterial({color:hair,roughness:.94}),
    eye:new THREE.MeshStandardMaterial({color:0x252525,roughness:.6}),
    trim:new THREE.MeshStandardMaterial({color:0xe8dfce,roughness:.86})
  };
  const mesh=(parent,geometry,material,x,y,z,sx=1,sy=1,sz=1)=>{
    const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  };
  const sphere=(p,r,mat,x,y,z,sx=1,sy=1,sz=1)=>mesh(p,new THREE.SphereGeometry(r,10,8),mat,x,y,z,sx,sy,sz);
  const legGroups=[];
  for(const x of [-.097,.097]){
    const leg=new THREE.Group();leg.position.set(x,.77,0);g.add(leg);legGroups.push(leg);
    mesh(leg,new THREE.CapsuleGeometry(.082,.26,3,10),mats.pants,0,-.19,0,.95,1,.92);
    const knee=new THREE.Group();knee.position.set(0,-.39,0);leg.add(knee);leg.userData.knee=knee;
    mesh(knee,new THREE.CapsuleGeometry(.066,.22,3,10),mats.pants,0,-.15,0,.9,1,.9);
    sphere(knee,.11,mats.shoe,0,-.329,.054,.70,.43,1.30);
  }
  sphere(g,.19,mats.pants,0,.81,0,.95,.65,.69);
  // Tapered waist and shoulders; thinner adult profile than the old mascot.
  const torso=new THREE.LatheGeometry([new THREE.Vector2(.10,0),new THREE.Vector2(.157,.05),new THREE.Vector2(.168,.19),new THREE.Vector2(.202,.38),new THREE.Vector2(.152,.48),new THREE.Vector2(.075,.53)],14);
  mesh(g,torso,mats.shirt,0,.80,0,1,1,.65);
  mesh(g,new THREE.CylinderGeometry(.062,.077,.10,12),mats.skin,0,1.35,0);
  for(const sign of [-1,1]){
    const collar=mesh(g,new THREE.BoxGeometry(.10,.045,.025),mats.trim,sign*.055,1.30,.105);collar.rotation.z=sign*.36;
  }
  let apronMat;
  if(apron!==null){
    apronMat=new THREE.MeshStandardMaterial({color:apron,roughness:.92});
    const shape=new THREE.Shape();shape.moveTo(-.145,0);shape.lineTo(.145,0);shape.lineTo(.13,.42);shape.lineTo(.082,.52);shape.lineTo(-.082,.52);shape.lineTo(-.13,.42);shape.closePath();
    const apronMesh=new THREE.Mesh(new THREE.ShapeGeometry(shape),apronMat);apronMesh.position.set(0,.66,.124);apronMesh.castShadow=true;g.add(apronMesh);
    mesh(g,new THREE.BoxGeometry(.24,.10,.018),apronMat,0,.83,.142);
    mesh(g,new THREE.BoxGeometry(.14,.021,.020),mats.trim,0,.93,.145);
    for(const x of [-.082,.082])mesh(g,new THREE.BoxGeometry(.025,.20,.02),apronMat,x,1.21,.105);
  }
  const arms=[];
  for(const side of [-1,1]){
    const arm=new THREE.Group();arm.position.set(side*.194,1.26,0);arm.rotation.z=side*.11;g.add(arm);arms.push(arm);
    mesh(arm,new THREE.CapsuleGeometry(.056,.19,3,10),mats.shirt,0,-.13,0,.98,1,.98);
    const elbow=new THREE.Group();elbow.position.set(0,-.25,0);arm.add(elbow);arm.userData.elbow=elbow;
    mesh(elbow,new THREE.CapsuleGeometry(.044,.16,3,9),mats.skin,0,-.08,.025,.90,1,.95);
    sphere(elbow,.044,mats.skin,0,-.21,.035,.76,1,.90);
  }
  const head=sphere(g,.123,mats.skin,0,1.49,0,.92,1.16,.95);
  sphere(g,.033,mats.skin,0,1.48,.116,.67,1.1,.91);
  for(const x of [-.113,.113])sphere(g,.029,mats.skin,x,1.48,-.004,.57,1.1,.77);
  for(const x of [-.044,.044])sphere(g,.011,mats.eye,x,1.515,.111,1.2,.82,.42);
  const hairMesh=mesh(g,new THREE.SphereGeometry(.129,12,10,0,Math.PI*2,0,Math.PI*.56),mats.hair,0,1.504,-.01,.95,1.12,.99);
  sphere(g,.092,mats.hair,0,1.49,-.064,1.05,1.15,.64);
  if(hat){
    const capMat=new THREE.MeshStandardMaterial({color:apron??shirt,roughness:.85});
    sphere(g,.128,capMat,0,1.574,-.006,1.03,.53,1.04);
    mesh(g,new THREE.BoxGeometry(.21,.021,.12),capMat,0,1.55,.12);
  }
  const cup=makeCup(0xfff3e0,0x946b50);cup.scale.setScalar(.83);cup.position.set(0,-.18,.095);cup.visible=false;arms[1].userData.elbow.add(cup);
  g.userData={cup,leftArm:arms[0],rightArm:arms[1],legs:legGroups,realistic:true};return g;
}
