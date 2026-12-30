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
 const wood=0x80351a,red=0xed263e,navy=0x172448,black=0x211927,white=0xfffbee,gold=0xffbc1c,pink=0xff8c9f,cream=0xffebc2;
 const people=new Map(),properties=new Map();
 // The first seven seats use their own sculpt and share the animation joints.
 function cast(i,body,head,eyes,legs,arms,tail){
  const skin=[0xffe7dd,0xffceab,0x8753be,0x627197,0xffd52d,0x292339,0x276bc2][i],
   coat=[0x253977,0xffbc91,skin,skin,skin,0x211e2e,0x6ed9ed][i],
   hair=i?0xffb930:0x171d43, dark=0x111327;
  function blade(node,c,x,y,z,w,h,angle=0,depth=.072){
   let sh=new T.Shape();sh.moveTo(-w,0);sh.quadraticCurveTo(-w,-h*.43,w*.25,-h);
   sh.quadraticCurveTo(w*.75,-h*.32,w,0);sh.quadraticCurveTo(0,h*.22,-w,0);
   return put(node,new T.ExtrudeGeometry(sh,{depth,bevelSize:.014,bevelThickness:.017,bevelSegments:3,curveSegments:9}),c,x,y,z,1,1,1,angle)
  }
  function line(p,c,r,points){
   put(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),16,r,8,false),c,0,0,0,1,1,1)
  }
  const thick=i===2||i===4||i===6;
  E(body,coat,0,.532,0,thick?.386:.298,.414,.254);
  if(i===3||i===5||i===6)E(body,i===3?0xd5c3c9:white,0,.536,.153,.233,.31,.119);
  for(let d of [-1,1]){
   let leg=group(body,d*.156,.329,0),arm=group(body,d*.282,.71,0);legs.push(leg);arms.push(arm);
   let shoe=i===1?skin:i===4||i===6?0xff8c14:i===3?white:i===5?red:i===2?skin:black;
   E(leg,i===1?skin:i===0?navy:coat,0,-.102,0,.108,.194,.113);
   E(leg,shoe,0,-.239,.054,.145,.091,.194);
   if(i===0||i===5)E(leg,white,0,-.293,.045,.148,.038,.188);
   E(arm,coat,d*.066,-.135,0,.109,.221,.119,d*.328);
   if(i!==6&&i!==4){
    E(arm,i===5?gold:i===0?navy:coat,d*.108,-.23,.023,.122,.078,.134);
    E(arm,i===3||i===5?white:skin,d*.118,-.291,.059,i===5?.155:.117,.125,.134)
   }else E(arm,coat,d*.119,-.236,.075,.112,.18,.117,d*.29);
  }
  E(head,skin,0,0,0,.557,.52,.497);if(i===2||i===3||i===5)E(head,skin,0,-.139,.024,.532,.345,.466);
  if(i<=1){
   E(head,hair,0,.103,-.072,.598,.508,.516);
   E(head,hair,0,.266,.08,.56,.341,.401);
   for(let d of [-1,1]){
    if(i===1)blade(head,skin,d*.444,-.039,.026,.108,.385,d*2.04,.085);
    else E(head,skin,d*.501,-.065,.119,.092,.134,.082);
    E(head,hair,d*.479,.116,.133,.113,.339,.157,d*.16);
    blade(head,hair,d*.45,.241,.274,.098,i?.536:.664,d*.085);
    if(!i){
     blade(head,0x38447e,d*.485,.011,.201,.088,.471,-d*.11);
     blade(head,hair,d*.462,.12,-.028,.135,.619,d*.036);
     E(eyes,white,d*.216,-.029,.449,.14,.097,.034,d*.214);
     E(eyes,0x5869d2,d*.21,-.012,.476,.077,.088,.026);
     E(eyes,dark,d*.21,-.007,.5,.032,.049,.013);
     E(eyes,white,d*.186,.015,.512,.019,.022,.009);
     E(eyes,dark,d*.222,.043,.487,.165,.026,.018,d*.191);
     E(head,dark,d*.233,.136,.435,.114,.016,.015,d*.135);
     B(body,0x5869bc,d*.143,.592,.239,.112,.455,.066,d*-.348);
    }else E(eyes,dark,d*.182,-.061,.467,.042,.053,.036);
   }
   if(!i){
    blade(head,hair,-.051,.45,.479,.116,.683,.221,.049);
    blade(head,0x262e64,-.17,.466,.466,.088,.605,.11,.034);
    blade(head,hair,.069,.424,.408,.174,.452,.751);
    blade(head,hair,-.311,.363,.376,.105,.374,-.343);
    C(body,dark,0,.763,0,.288,.202);B(body,dark,0,.566,.236,.144,.4,.043);
    for(let j=0;j<3;j++)E(body,cream,0,.429+j*.104,.273,.018,.019,.013);
    B(body,gold,.177,.617,.31,.019,.102,.018);B(body,gold,.177,.636,.31,.073,.019,.018)
   }else{
    for(let j=0;j<3;j++)blade(head,hair,-.287+j*.237,.402,.397,.158,.299+j*.039,.573);
    E(head,hair,-.429,.015,-.427,.167,.134,.219);
    blade(head,hair,-.443,.032,-.474,.129,.414,-.7);
    C(body,dark,0,.32,0,.282,.157);B(body,wood,0,.595,.239,.073,.543,.04,-.604);E(body,gold,.018,.608,.274,.058,.061,.029)
   }
   E(head,navy,0,-.212,.457,.071,.014,.018,i?.17:-.088);
   return
  }
  if(i===2){
   E(head,skin,0,-.221,.068,.572,.329,.462);
   for(let d of [-1,1]){
    blade(head,skin,d*.359,.227,.007,.184,.47,d*2.48,.139);
    E(eyes,0xff3564,d*.231,.04,.435,.176,.099,.044,d*.426);
    E(eyes,0x421539,d*.217,.044,.473,.026,.089,.027,d*.18);
   }
   for(let j=-2;j<=2;j++)blade(head,skin,j*.129,.396,-.209,.113,.305-.042*Math.abs(j),Math.PI-.39,.145);
   E(head,0x351241,0,-.224,.45,.451,.176,.087);
   for(let j=-4;j<=4;j++){
    let u=j*.088;B(head,white,u,-.267+.88*u*u,.542-.207*u*u,.083,.151-.257*u*u,.018,1.43*u,0,u*.42)
   }
   for(let j=-1;j<=1;j++)E(tail,skin,j*.127,.146,-.208,.134,.145,.21);return
  }
  if(i===3||i===5){
   for(let d of [-1,1]){
    blade(head,skin,d*.344,.26,-.082,.178,.407,2.528*d,.121);
    blade(head,i===3?0xd9918d:red,d*.366,.31,.054,.117,.267,2.518*d,.02);
    E(eyes,i===3?0xffdc79:white,d*.179,.073,.427,.131,.207,.087,d*-.218);
    E(eyes,i===3?0x65943a:0xad1435,d*.153,.062,.489,.063,.123,.052,d*-.105);
    E(eyes,black,d*.15,.053,.526,.039,.089,.024);
    E(eyes,white,d*.134,.096,.552,.019,.031,.009);
    E(head,dark,d*.201,.263,.389,.16,.037,.036,d*(i===3?.214:.36));
    E(head,i===3?white:0xffc274,d*(i===3?.247:.128),-.158,.37,i===3?.333:.254,i===3?.226:.187,.166);
    if(i===3){
     for(let j=0;j<3;j++)line(head,black,.008,[[d*.27,-.133,.552],[d*.49,-.092-j*.053,.524],[d*.729,.003-j*.116,.458]]);
    }else{
     const x=d*.218;
     line(head,black,.029,[[x-.202,.206,.567],[x+.192,.221,.567],[x+.165,-.073,.567],[x-.145,-.091,.567],[x-.202,.206,.567]]);
     B(head,black,d*.445,.159,.318,.04,.046,.471)
    }
   }
   E(head,dark,0,-.064,.558,.102,.061,.06);E(head,white,-.021,-.041,.61,.04,.011,.011);
   line(head,dark,.013,[[-.163,-.219,.548],[0,i===3?-.277:-.202,.544],[.181,-.221,.548]]);
   if(i===3){
    for(let j=-1;j<=1;j++)blade(head,skin,j*.06,.421,.119,.049,.168,3+j*.452);
    line(tail,skin,.049,[[0,0,0],[.207,.04,-.166],[.468,.205,-.29],[.521,.371,-.322]]);
    E(tail,white,.526,.382,-.322,.064,.117,.065);
    let spoon=arms[0];C(spoon,0xb1c6e0,-.195,-.078,.168,.019,.577,.17);
    E(spoon,0xb1c6e0,-.257,.244,.168,.087,.13,.032,.174)
   }else{
    B(head,black,0,.101,.559,.098,.032,.05);
    E(head,0x514b57,0,.424,-.045,.624,.339,.57);C(head,0x645f64,0,.318,0,.62,.154);
    for(let j=0;j<42;j++){let a=j*.1496;E(head,j%2?0xa29e98:0x38343e,.613*Math.cos(a),.318,.613*Math.sin(a),.042,.101,.042,.104)}
    E(head,0x464048,0,.77,-.078,.126,.115,.123)
   }
   return
  }
  for(let d of [-1,1]){
   if(i===6)E(head,white,d*.198,-.072,.287,.297,.345,.215,d*-.25);
   E(eyes,dark,d*(i===6?.247:.179),i===6?.016:.058,i===6?.477:.465,i===6?.078:.033,i===6?.128:.043,.047);
   if(i===6){E(eyes,white,d*.234,.077,.521,.032,.044,.011);E(body,skin,d*.142,.735,.23,.192,.116,.112,d*.269)}
  }
  E(head,i===6?gold:0xee6513,0,-.109,.491,i===6?.139:.229,.116,.132);
  E(head,i===6?0xf19113:0xc83e0b,0,-.153,.512,i===6?.132:.208,.062,.103);
  if(i===6){
   blade(head,skin,0,.312,.462,.152,.332,0,.033);
   for(let s of [-1,1])E(body,white,s*.11,.487,.281,.055,.055,.036)
  }else{
   line(head,black,.019,[[0,.474,0],[0,.569,0],[.046,.62,0]]);
   const umbrella=group(body,-.434,.412,.015);umbrella.rotation.z=.255;
   C(umbrella,black,0,.564,0,.018,1.21);
   put(umbrella,new T.SphereGeometry(1,24,12,0,Math.PI*2,0,Math.PI/2),dark,0,1.123,0,.368,.252,.368);
   E(umbrella,black,0,1.393,0,.026,.068,.026);
   E(body,cream,.313,.267,.243,.157,.144,.143);
   for(let d of [-1,1])E(body,dark,.313+d*.062,.291,.371,.013,.019,.018);
   E(body,gold,.313,.246,.384,.033,.023,.018)
  }
 }
 function make(i){
  const root=group(scene),body=group(root),head=group(body,0,1.22,.028),eyes=group(head),legs=[],arms=[];
  let tail=group(body,0,.387,-.19);
  if(i<7)cast(i,body,head,eyes,legs,arms,tail);
  else{
   const fur=[0x9eb4cd,0xffa0a8,0xee6828][i-7],coat=[0x866144,0x2b4766,0x008760][i-7];
   E(body,coat,0,.57,0,.351,.407,.253);E(body,white,0,.64,.177,.181,.286,.105);
   C(body,navy,0,.315,0,.25,.115);
   E(head,fur,0,0,0,.526,.489,.453);E(head,fur,0,-.127,.027,.552,.344,.438);
   for(let d of [-1,1]){
    const leg=group(body,d*.16,.31,0),arm=group(body,d*.317,.711,0);legs.push(leg);arms.push(arm);
    E(leg,navy,0,-.085,0,.127,.156,.147);E(leg,black,0,-.214,.05,.144,.095,.195);
    E(arm,coat,d*.058,-.116,0,.118,.211,.128,d*.31);
    E(arm,white,d*.109,-.24,.02,.104,.067,.108);E(arm,fur,d*.13,-.305,.04,.121,.117,.132);
    E(body,coat,d*.171,.635,.174,.107,.25,.084,d*-.31);
    if(i===9){
     let ear=group(head,d*.347,.298,-.035);ear.rotation.z=-d*.37;
     for(let k=0;k<2;k++){
      let shape=new T.Shape(),r=k?.113:.198;shape.moveTo(-r,0);shape.bezierCurveTo(-r,.18,-.052,r*2,0,r*2);shape.bezierCurveTo(.052,r*2,r,.154,r,0);shape.closePath();
      put(ear,new T.ExtrudeGeometry(shape,{depth:k?.018:.102,bevelThickness:k?.012:.058,bevelSize:k?.012:.044,bevelSegments:5,curveSegments:16}),k?pink:fur,0,k?.051:0,k?.137:-.02,1,1,1)
     }
     E(head,cream,d*.21,-.194,.307,.263,.166,.115,d*.41)
    }else{E(head,fur,d*.385,.31,-.062,.194,.19,.126);E(head,pink,d*.397,.344,.02,.122,.12,.05)}
    E(eyes,black,d*.201,.02,.44,.077,.098,.043);E(eyes,white,d*.18,.064,.48,.025,.029,.012);
    E(eyes,white,d*.227,-.015,.479,.011,.012,.008);E(head,black,d*.205,.182,.403,.081,.029,.031,d*.19);
    E(head,i===9?cream:white,d*.085,-.148,.43,.139,.101,.099);
    if(i===7)E(body,gold,d*.097,.686,.292,.103,.087,.063,d*.18)
   }
   E(body,0xe12836,0,.545,.279,.055,.139,.033);E(body,0xff4842,0,.694,.29,.064,.069,.052);
   E(head,0x512035,0,-.238,.441,.134,.103,.04);E(head,0xff6681,0,-.287,.468,.084,.061,.028);
   if(i===8){E(head,0xf07087,0,-.121,.527,.159,.11,.061);for(let d of [-1,1])E(head,0x753346,d*.055,-.118,.582,.022,.044,.015)}
   else E(head,black,0,-.073,.519,.074,.052,.051);
   if(i===7){const hat=group(head,-.045,.419,0);hat.rotation.z=.18;C(hat,0x68402e,0,.035,0,.415,.073);C(hat,black,0,.222,0,.285,.34);C(hat,gold,0,.142,0,.296,.079)}
   if(i===9){C(head,coat,0,.343,0,.416,.122);C(head,coat,0,.29,.375,.393,.032,.246)}
   E(tail,fur,0,.065,-.155,.122,.145,.26,0,.38);E(tail,cream,0,.155,-.325,.113,.127,.118);
  }
  pack(root);
  const rig={root,body,head,eyes,legs,arms,tail,yaw:0};people.set(i,rig);return rig
 }

 function animate(r,t,direction,walking,pose=false){
  r.yaw+=Math.atan2(Math.sin(direction-r.yaw),Math.cos(direction-r.yaw))*.29;
  r.body.rotation.y=pose?direction:r.yaw;
  let wave=Math.sin(2*Math.PI*walking),bob=Math.sin(t*3);
  r.body.rotation.order='YXZ';r.body.rotation.x=walking?.148:0;r.body.rotation.z=walking?.079*wave:0;
  r.body.position.y=walking?Math.abs(wave)*.092:.018*bob;
  r.head.rotation.z=walking?-.11*wave:.042*Math.sin(t*2.3);r.head.rotation.y=.12*Math.sin(t*1.7);r.head.rotation.x=-.07+.027*bob;
  r.eyes.scale.y=Math.max(.09,Math.min(1,Math.abs(Math.sin(t*.94))*16));
  r.tail.rotation.y=walking?wave*.92:Math.sin(t*5)*.55;
  for(let i=0;i<2;i++){
    let v=i===0?-1:1;
    r.legs[i].rotation.x=walking?v*wave*.79:0;
    r.arms[i].rotation.x=walking?-v*wave*.83:-.16-.08*bob;
    r.arms[i].rotation.z=(pose&&i===1?1.6:.05+.06*bob)*v
  }
 }
 const lots=new Map(),ghost=mat.clone();ghost.transparent=true;ghost.opacity=.24;ghost.depthWrite=false;
 function property(index,t,level,col){
  const a=group(scene),b=group(a);
  Architecture({put,B},b,t,level,col);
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
  if(portrait?.dataset.lot!=null){
   const idx=Number(portrait.dataset.lot),lv=Number(portrait.dataset.level),col=portrait.dataset.color;
   const key=idx+'-'+lv+col;let obj=lots.get(-1);
   if(!obj||obj.key!==key){
    if(obj){scene.remove(obj.a);obj.b.children[0].geometry.dispose()}
    obj=property(-1,City.tiles[idx],lv,col);obj.key=key;
    const geo=obj.b.children[0].geometry;geo.computeBoundingBox();obj.height=geo.boundingBox.max.y;
   }
   obj.a.visible=true;obj.a.rotation.x=.414;obj.b.rotation.y=angle-.86+Math.sin(t*.67)*.19;
   const size=Math.min(w*.71,h*.91/(.92*obj.height+.477));
   obj.a.position.set(0,-.456*obj.height*size,0);obj.a.scale.setScalar(size)
  }else if(portrait){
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
