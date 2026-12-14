import * as THREE from 'three';

// Model faces +Z. One shared ellipsoid for the coat, paws, face and leather lead.
export function gardenDog(){
  const dog=new THREE.Group();
  dog.name='Garden / terrier';
  const parts=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,7),new THREE.MeshStandardMaterial({roughness:.88}),64);
  parts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  parts.castShadow=parts.receiveShadow=true;
  parts.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.5,0),2.6);
  dog.add(parts);
  const shade=new THREE.CircleGeometry(1,16).rotateX(-Math.PI/2);
  const tint=new Float32Array(shade.attributes.position.count*4);
  tint.set([.024,.016,.009,.63]);shade.setAttribute('color',new THREE.BufferAttribute(tint,4));
  const contact=new THREE.Mesh(shade,new THREE.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false}));
  contact.position.y=.006;contact.scale.set(.29,1,.54);dog.add(contact);

  const fur=0xb65c29,cream=0xffe6bc,ear=0x613720,ink=0x241e1d,red=0xb43528;
  const matrix=new THREE.Matrix4(),head=new THREE.Matrix4(),axis=new THREE.Vector3(0,1,0);
  const rotation=new THREE.Quaternion(),scale=new THREE.Vector3(),vector=new THREE.Vector3(),color=new THREE.Color();
  let n=0,paint=true;
  function stamp(c:number){
    if(paint)parts.setColorAt(n,color.setHex(c));
    parts.setMatrixAt(n++,matrix);
  }
  function oval(c:number,x:number,y:number,z:number,w:number,h:number,d:number,face=false){
    matrix.makeScale(w,h,d).setPosition(x,y,z);
    if(face)matrix.premultiply(head);
    stamp(c);
  }
  function link(c:number,x:number,y:number,z:number,u:number,v:number,w:number,r:number){
    vector.set(u-x,v-y,w-z);
    scale.set(r,.54*vector.length(),r);
    rotation.setFromUnitVectors(axis,vector.normalize());
    matrix.compose(vector.set((x+u)/2,(y+v)/2,(z+w)/2),rotation,scale);
    stamp(c);
  }
  const angles=new THREE.Euler(0,0,0,'YXZ');
  function animate(seconds:number,distance:number,motion:number,sniff:number,shake:number,hand:THREE.Vector3){
    n=0;
    const phase=distance*Math.PI/.26;
    const y=.326+.014*Math.cos(2*phase)*motion+.006*Math.sin(seconds*3)-sniff*.03;
    oval(fur,0,y,0,.137,.143,.305);
    oval(cream,0,y-.044,.175,.132,.138,.135);
    oval(fur,0,y,-.217,.139,.148,.142);
    for(const side of [-1,1])for(const end of [-1,1]){
      const stride=phase+(side===end?0:Math.PI);
      const pawY=.04+.068*Math.max(0,Math.sin(stride))*motion;
      const pawZ=end*.193-.13*Math.cos(stride)*motion;
      const kneeZ=(end*.19+pawZ)*.5-end*.042;
      const x=side*.081;
      link(fur,x,y,end*.188,x,.156+pawY*.45,kneeZ,.061);
      link(cream,x,.18+pawY*.45,kneeZ,x,pawY,pawZ,.039);
      oval(cream,x,pawY,pawZ+.021,.047,.04,.067);
    }
    const wag=Math.sin(seconds*8.2)*.13;
    link(fur,0,y+.045,-.265,wag*.56,y+.163,-.392,.041);
    link(cream,wag*.56,y+.163,-.392,wag,y+.26,-.414,.032);
    const hy=y+.146-sniff*.22,hz=.26+sniff*.11;
    link(fur,0,y,.145,0,hy,hz,.119);
    oval(red,0,(y+hy)*.5,(hz+.15)*.5,.131,.047,.118);
    oval(0xffc14b,0,y+.008,.307,.027,.039,.018);
    head.makeRotationFromEuler(angles.set(.08+sniff*.59,.16*Math.sin(seconds*3.1)+shake*.48,.07+shake*.45)).setPosition(0,hy,hz);
    oval(fur,0,0,0,.145,.143,.149,true);
    oval(cream,0,.045,.112,.035,.086,.036,true);
    oval(cream,0,-.045,.139,.092,.065,.105,true);
    oval(ink,0,-.01,.229,.048,.031,.034,true);
    for(const side of [-1,1]){
      oval(ear,.139*side,.006+side*shake*.057,-.012,.051,.131,.093,true);
      oval(ink,.066*side,.031,.124,.021,.025,.018,true);
      oval(0xfff9df,.066*side-.004,.04,.14,.006,.007,.005,true);
    }
    // A slack lead links the moving collar to the walker's free hand.
    let x=0,h=y+.145,z=.155;
    const startH=h,startZ=z;
    for(let i=1;i<=12;i++){
      const t=i/12,u=t*hand.x,v=startH+(hand.y-startH)*t-.065*Math.sin(Math.PI*t),w=startZ+(hand.z-startZ)*t;
      link(red,x,h,z,u,v,w,.009);x=u;h=v;z=w;
    }
    parts.count=n;parts.instanceMatrix.needsUpdate=true;
    if(paint){parts.instanceColor!.needsUpdate=true;paint=false;}
  }
  return {dog,animate};
}
