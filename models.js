'use strict';
const Models=(()=>{
 const T=window.THREE;if(!T)return null;
 let gl;
 try{gl=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})}catch{return null}
 const layer=gl.domElement;layer.id='models';const board=document.getElementById('board');
 board.after(layer);const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,9000);
 cam.position.z=4800;const sun=new T.DirectionalLight(0xfff3d8,2.14);sun.position.set(-4,7,5);
 const edge=new T.DirectionalLight(0xffeffa,2.1);edge.position.set(3,5,-4);scene.add(sun,edge,new T.HemisphereLight(0xfffaff,0xc2ceff,1.82));
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.6});
 const sphere=new T.SphereGeometry(1,32,20),orb=new T.SphereGeometry(1,18,12),box=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,32);
 const group=(parent,x=0,y=0,z=0)=>{let a=new T.Group();a.position.set(x,y,z);parent.add(a);return a};
 function put(parent,geo,col,x,y,z,w,h,d,rz=0,rx=0,ry=0){
  let m=new T.Mesh(geo,mat);m.userData.col=col;m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,ry,rz);parent.add(m);return m
 }
 const E=(p,c,x,y,z,w,h,d,...rot)=>put(p,Math.max(w,h,d)>.148?sphere:orb,c,x,y,z,w,h,d,...rot);
 const B=(p,c,...args)=>put(p,box,c,...args),C=(p,c,x,y,z,r,h,...rot)=>put(p,tube,c,x,y,z,r,h,r,...rot);
 // Bake rigid components into indexed meshes once; joints remain independent.
 function pack(node){
  let v=[],normal=[],colors=[],indices=[];
  for(let m of [...node.children]){
   if(!m.isMesh){pack(m);continue}
   m.updateMatrix();let geom=m.geometry,attr=geom.attributes,offset=v.length/3,tint=new T.Color(m.userData.col),nm=new T.Matrix3().getNormalMatrix(m.matrix),a=new T.Vector3();
   for(let j=0;j<attr.position.count;j++){
    a.fromBufferAttribute(attr.position,j).applyMatrix4(m.matrix);v.push(a.x,a.y,a.z);
    a.fromBufferAttribute(attr.normal,j).applyNormalMatrix(nm);normal.push(a.x,a.y,a.z);colors.push(tint.r,tint.g,tint.b)
   }
   if(geom.index)for(let j of geom.index.array)indices.push(offset+j);else for(let j=0;j<attr.position.count;j++)indices.push(offset+j);
   node.remove(m)
  }
  if(!v.length)return;
  let geo=new T.BufferGeometry();
  for(let [k,l] of [['position',v],['normal',normal],['color',colors]])geo.setAttribute(k,new T.Float32BufferAttribute(l,3));
  geo.setIndex(indices);node.add(new T.Mesh(geo,mat))
 }
 const navy=0x172448,black=0x211927,white=0xfffbee,gold=0xffbc1c,pink=0xff8c9f,cream=0xffebc2;
 const people=new Map(),properties=new Map();
 function make(i){
  const root=group(scene),body=group(root),head=group(body,0,1.22,.028),eyes=group(head),legs=[],arms=[];
  const fur=[0xf28929,0xfaf4f1,0x5ccb4b,0x494281,white,white,0xff8e22,0x9eb4cd,0xffa0a8,0xee6828][i],coat=[0x1371e7,0xe73056,0x14345a,0x5622b3,0xffad12,0x00b8be,0x273856,0x866144,0x2b4766,0x008760][i];
  E(body,coat,0,.57,0,.351,.407,.253);E(body,white,0,.64,.177,.181,.286,.105);
  C(body,navy,0,.315,0,.25,.115);
  for(let d of [-1,1]){
   const leg=group(body,d*.16,.31,0),arm=group(body,d*.317,.711,0);legs.push(leg);arms.push(arm);
   E(leg,navy,0,-.085,0,.127,.156,.147);E(leg,i===3?gold:black,0,-.214,.05,.144,.095,.195);
   E(leg,0x54425a,0,-.171,.137,.108,.049,.085);
   E(arm,coat,d*.058,-.116,0,.118,.211,.128,d*.31);
   E(arm,white,d*.109,-.24,.02,.104,.067,.108);
   E(arm,fur,d*.13,-.305,.04,.121,.117,.132);
   E(body,coat,d*.171,.635,.174,.107,.25,.084,d*-.31);
  }
  if(i===2){
   for(let j=0;j<11;j++){let a=(j-5)*.23;E(body,gold,Math.sin(a)*.288,.47+.21*(1-Math.cos(a)),.294-.12*(1-Math.cos(a)),.045,.05,.049)}
   E(body,gold,0,.395,.325,.095,.1,.026)
  }else if([1,3,7].includes(i)){
   for(let d of [-1,1])E(body,i===1?0xff1742:gold,d*.097,.686,.292,.103,.087,.063,d*.18);
   E(body,0xc62d38,0,.684,.344,.057,.061,.042)
  }else{
   E(body,0xe12836,0,.545,.279,.055,.139,.033);E(body,0xff4842,0,.694,.29,.064,.069,.052);
  }
  E(head,fur,0,0,0,.526,.489,.453);
  E(head,fur,0,-.127,.027,.552,.344,.438);
  for(let d of [-1,1]){
   if([0,1,9].includes(i)){
    let ear=group(head,d*.347,.298,-.035);ear.rotation.z=-d*.37;
    for(let k=0;k<2;k++){
     let shape=new T.Shape(),r=k?.113:.198;shape.moveTo(-r,0);shape.bezierCurveTo(-r,.18,-.052,r*2,0,r*2);shape.bezierCurveTo(.052,r*2,r,.154,r,0);shape.closePath();
     let geo=new T.ExtrudeGeometry(shape,{depth:k?.018:.102,bevelThickness:k?.012:.058,bevelSize:k?.012:.044,bevelSegments:5,curveSegments:16});
     put(ear,geo,k?pink:fur,0,k?.051:0,k?.137:-.02,1,1,1)
    }
   }else if(i===5){
    E(head,white,d*.25,.508,0,.123,.36,.102,-d*.23);E(head,pink,d*.26,.541,.065,.076,.268,.05,-d*.23)
   }else if(![2,3].includes(i)){
    E(head,i===4?black:fur,d*.385,.31,-.062,.194,.19,.126);E(head,pink,d*.397,.344,.02,.122,.12,.05)
   }
   if(i===3)E(head,white,d*.138,-.045,.289,.286,.355,.16);
   if(i===4)E(head,black,d*.224,.02,.376,.164,.174,.06,d*-.53);
   if(i===6)for(let j=0;j<3;j++)E(head,black,d*(.417+j*.021),.07-j*.097,.253,.104,.027,.058,d*.34);
   if([0,6,9].includes(i))E(head,cream,d*.21,-.194,.307,.263,.166,.115,d*.41);
   if(i===2){
    E(head,black,d*.247,.079,.423,.245,.175,.085,d*.11);
    E(head,0x334473,d*.247,.084,.458,.204,.148,.064,d*.11);
    E(head,0x72daff,d*.246,.133,.524,.018,.103,.009,-.55);
    B(head,black,0,.128,.46,.162,.044,.044)
   }else{
    E(eyes,black,d*.201,.02,.44,.077,.098,.043);
    E(eyes,white,d*.18,.064,.48,.025,.029,.012);
    E(eyes,white,d*.227,-.015,.479,.011,.012,.008);
    E(head,i===0?cream:i===1?0x996370:black,d*.205,.182,.403,.081,.029,.031,d*.19)
   }
   if([1,5,8].includes(i))E(head,pink,d*.344,-.106,.365,.078,.034,.027)
  }
  if(i===3){
   E(head,0xf47914,0,-.12,.45,.152,.108,.144);E(head,0xffc932,0,-.079,.473,.162,.086,.146)
  }else if(i===2){
   E(head,cream,0,-.236,.405,.438,.163,.267);
   E(head,fur,0,-.108,.459,.454,.172,.261);
   for(let d of [-1,1]){E(head,0x166942,d*.162,-.028,.643,.032,.024,.031);E(head,white,d*.299,-.245,.617,.045,.066,.044)}
  }else{
   E(head,0x512035,0,-.238,.441,.134,.103,.04);E(head,0xff6681,0,-.287,.468,.084,.061,.028);
   for(let d of [-1,1])E(head,[0,9,6].includes(i)?cream:white,d*.085,-.148,.43,.139,.101,.099);
   if(i===8){E(head,0xf07087,0,-.121,.527,.159,.11,.061);for(let d of [-1,1])E(head,0x753346,d*.055,-.118,.582,.022,.044,.015)}
   else E(head,[1,5].includes(i)?pink:black,0,-.073,.519,.074,.052,.051)
  }
  if([3,7].includes(i)){
   const hat=group(head,-.045,.419,0);hat.rotation.z=.18;
   C(hat,i===3?black:0x68402e,0,.035,0,.415,.073);C(hat,black,0,.222,0,.285,.34);C(hat,i===3?0xdf2d52:gold,0,.142,0,.296,.079)
  }
  if(i===1){
   for(let d of [-1,1])E(head,0xf4234c,.284+d*.127,.372,.258,.158,.13,.072,d*.38);
   E(head,0xde0e43,.28,.37,.35,.088,.077,.06)
  }
  if(i===9){C(head,coat,0,.343,0,.416,.122);E(head,coat,0,.29,.375,.393,.032,.246)}
  let tail=group(body,0,.387,-.19);
  E(tail,fur,0,.065,-.155,.122,.118,.26,0,.38);E(tail,cream,0,.155,-.325,.113,.127,.118);
  pack(root);
  const rig={root,body,head,eyes,legs,arms,tail,yaw:0};people.set(i,rig);return rig
 }

 function animate(r,t,direction,walking,pose=false){
  r.yaw+=Math.atan2(Math.sin(direction-r.yaw),Math.cos(direction-r.yaw))*.29;
  r.body.rotation.y=pose?direction:r.yaw;
  let wave=Math.sin(16*t),bob=Math.sin(t*3);
  r.body.position.y=walking?Math.abs(wave)*.092:.018*bob;
  r.head.rotation.z=.042*Math.sin(t*2.3);r.head.rotation.y=.12*Math.sin(t*1.7);r.head.rotation.x=-.07+.027*bob;
  r.eyes.scale.y=Math.max(.09,Math.min(1,Math.abs(Math.sin(t*.94))*16));
  r.tail.rotation.y=Math.sin(t*5)*.55;
  for(let i=0;i<2;i++){
    let v=i===0?-1:1;
    r.legs[i].rotation.x=walking?v*wave*.79:0;
    r.arms[i].rotation.x=walking?-v*wave*.83:-.16-.08*bob;
    r.arms[i].rotation.z=(pose&&i===1?1.6:.05+.06*bob)*v
  }
 }
 const lots=new Map(),ghost=mat.clone();ghost.transparent=true;ghost.opacity=.24;ghost.depthWrite=false;
 function property(index,t,level,col){
  const a=group(scene),b=group(a),k=t.sector;
  const floor=City.colors[k],size=.68;
  B(b,0x3d5c78,0,.064,0,.82,.128,.82);B(b,col,0,.143,0,.8,.052,.8);
  for(let f=0;f<=level;f++){
    let y=.17+f*.22;
    B(b,white,0,y+.108,0,size,.225,size);
    B(b,k===4?0x1c3457:0x3780aa,0,y+.111,0,.692,.15,.692);
    for(let d of [-1,0,1]){
     B(b,white,d*.274,y+.111,0,.032,.185,.697);
     B(b,white,0,y+.111,d*.274,.697,.19,.032)
    }
  }
  let top=.412+level*.22;
  B(b,floor,0,top,0,.746,.077,.746);
  if(k===0||k===5){
   put(b,new T.CylinderGeometry(.17,.54,.227,4),floor,0,top+.124,0,1,1,1,0,0,Math.PI/4);
   for(let j=0;j<7;j++)B(b,j%2?white:floor,.09*j-.27,.35,.397,.09,.058,.172,0,.24);
  }else if(k===1){
   C(b,0x665599,0,top+.068,0,.21,.09);E(b,0xffd637,0,top+.192,0,.166,.166,.166)
  }else if(k===2){
   C(b,white,0,top+.086,0,.2,.13);C(b,navy,0,top+.203,0,.021,.235);E(b,0xff3153,0,top+.33,0,.056,.056,.056)
  }else if(k===3){
   for(let d of [1,-1]){C(b,white,d*.154,top+.128,-.084,.088,.208);C(b,0xff6741,d*.154,top+.22,-.084,.09,.066)}
  }else{
   B(b,white,0,top+.095,0,.54,.107,.48);B(b,gold,0,top+.176,0,.37,.057,.36)
  }
  C(b,navy,.32,top+.15,.32,.015,.366);B(b,col,.215,top+.301,.32,.229,.148,.024);
  pack(a);a.rotation.x=Math.asin(.625);b.rotation.y=-Math.PI/4;
  const obj={a,b,key:level+col,at:performance.now()};lots.set(index,obj);return obj
 }
 let parent=null,rotation=0,last=0,angle=.22,anchor=null;
 layer.onpointerdown=e=>{if(parent===board)return;layer.setPointerCapture(e.pointerId);anchor=[e.clientX,angle]};
 layer.onpointermove=e=>{if(anchor)angle=anchor[1]+(e.clientX-anchor[0])*.022};
 layer.onpointerup=layer.onpointercancel=()=>anchor=null;
 function draw(t,tokens,parcels){
  const portrait=document.querySelector('#cover:not([hidden]) #portrait'),host=portrait||board;
  let w=portrait?portrait.clientWidth:innerWidth,h=portrait?portrait.clientHeight:innerHeight;
  if(w<1||h<1)return;
  if(host!==parent||w!==last||h!==rotation){
   if(portrait)host.append(layer);else board.after(layer);
   layer.className=portrait?'viewer':'';
   parent=host;last=w;rotation=h;angle=.23;
   gl.setPixelRatio(Math.min(portrait?2:1.55,devicePixelRatio||1));gl.setSize(w,h,false);
   Object.assign(cam,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});cam.updateProjectionMatrix()
  }
  people.forEach(o=>o.root.visible=false);lots.forEach(o=>o.a.visible=false);
  if(portrait){
   let i=Number(portrait.dataset.avatar),r=people.get(i)||make(i);r.root.visible=true;
   r.root.position.set(0,-h*.426,0);r.root.rotation.x=.101;r.root.scale.setScalar(h*.404);animate(r,t,angle+Math.sin(t*.94)*.15,false,true)
  }else{
   for(let [idx,info,X,Y,u,lv,col] of parcels){
    let obj=lots.get(idx);
    if(obj&&obj.key!==lv+col){scene.remove(obj.a);obj.a.traverse(m=>m.geometry?.dispose());obj=null}
    if(!obj)obj=property(idx,info,lv,col);
    let overlap=tokens.some(([,a,b,size])=>Math.abs(a-X)<u*.64&&Y>b+u*.09&&Y-b<(lv*.18+.9)*u);
    obj.b.children[0].material=overlap?ghost:mat;
    obj.a.visible=true;obj.a.position.set(X-w/2,h/2-Y,Y*2-125);obj.a.scale.setScalar(u);
    const k=Math.min(1,(performance.now()-obj.at)/430);
    obj.b.scale.y=k*(1+.3*Math.sin(k*Math.PI))
   }
   for(let [i,X,Y,size,yaw,walk] of tokens){
    let r=people.get(i)||make(i);r.root.visible=true;r.root.position.set(X-w/2,h/2-Y,Y*2+700);
    r.root.rotation.x=.245;r.root.scale.setScalar(size);animate(r,t+i*.52,yaw,walk)
   }
  }
  gl.render(scene,cam)
 }
 return {draw,people,lots}
})();
